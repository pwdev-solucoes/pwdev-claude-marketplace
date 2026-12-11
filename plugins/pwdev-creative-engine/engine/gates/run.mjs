// Quality gate runner. Writes qa.json (schemas/quality-report.schema.json) and evidence files.
// Exit contract: 0 passed, 1 a gate failed or a required gate did not run, 2 configuration or infrastructure.
import { createServer } from 'node:net';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative as relativePath, resolve } from 'node:path';
import { CliError, EXIT, assertValid, now, projectPaths, writeJson } from '../lib/core.mjs';
import { lintManifest, loadManifest } from '../assets.mjs';
import { importTool, launchChromium, resolveTool } from '../tools.mjs';
import { commandGate, detectCommands, isTrusted, trustCommands } from './commands.mjs';
import { judgeContent, judgeImages, judgeLayout, judgeMotion, judgeSeo, probes } from './page-checks.mjs';

export const GATES = Object.freeze([
  { id: 'Q01', title: 'Build e lint', kind: 'command' },
  { id: 'Q02', title: 'Testes unitários e E2E', kind: 'command' },
  { id: 'Q03', title: 'Responsividade', kind: 'browser' },
  { id: 'Q04', title: 'axe-core', kind: 'browser' },
  { id: 'Q05', title: 'Acessibilidade manual', kind: 'manual' },
  { id: 'Q06', title: 'Lighthouse', kind: 'lighthouse' },
  { id: 'Q07', title: 'SEO', kind: 'browser' },
  { id: 'Q08', title: 'Segurança', kind: 'manual' },
  { id: 'Q09', title: 'Regressão visual', kind: 'manual' },
  { id: 'Q10', title: 'Conteúdo', kind: 'browser' },
  { id: 'Q11', title: 'Design system', kind: 'manual' },
  { id: 'Q12', title: 'Crítica criativa', kind: 'manual' },
  { id: 'Q13', title: 'Motion', kind: 'browser' },
  { id: 'Q14', title: 'Ativos', kind: 'browser' },
]);

export const AUTOMATIC = Object.freeze(GATES.filter((g) => g.kind !== 'manual').map((g) => g.id));

export function isBlocking(id, profile) {
  if (id === 'Q07' || id === 'Q11') return profile.gates?.[id] !== 'profile-dependent';
  if (id === 'Q09') return false; // blocking only once a visual baseline exists; baselines arrive later
  if (id === 'Q12') return false; // qualitative score, never deterministic proof
  return true;
}

// Only local development hosts unless the configuration lists more. Never metadata services.
export function checkBaseUrl(url, allowedHosts = []) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new CliError(`URL inválida: ${url}`, EXIT.USAGE);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new CliError('a URL precisa ser http ou https', EXIT.USAGE);
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  if (/^169\.254\./.test(host) || host === 'metadata.google.internal') throw new CliError('host de metadata não é permitido', EXIT.USAGE);
  const local = ['localhost', '127.0.0.1', '::1'].includes(host) || host.endsWith('.localhost') || host.endsWith('.test');
  if (!local && !allowedHosts.includes(host)) {
    throw new CliError(`host ${host} fora da lista permitida; os gates rodam em servidor local ou em hosts de quality.allowedHosts`, EXIT.USAGE);
  }
  return parsed;
}

// A page is a path on the checked base: '//host', '/\\host' or a full URL would leave the allowed origin.
export function pageUrl(baseUrl, path) {
  const base = new URL(baseUrl);
  if (typeof path !== 'string' || !path.startsWith('/') || /^\/[\/\\]/.test(path)) {
    throw new CliError(`página inválida: ${path} (use um caminho que começa com uma única "/")`, EXIT.USAGE);
  }
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new CliError(`a página ${path} sai do host verificado (${base.origin})`, EXIT.USAGE);
  return url.href;
}

export function aggregate(results, selected) {
  const considered = results.filter((r) => selected.includes(r.id));
  const blocking = considered.filter((r) => r.blocking);
  if (blocking.some((r) => r.status === 'failed')) return 'failed';
  if (blocking.some((r) => r.status === 'blocked')) return 'blocked';
  if (blocking.some((r) => r.status === 'not_run')) return 'not_run';
  return 'passed';
}

export function exitCodeFor(status) {
  return { passed: EXIT.OK, failed: EXIT.CHECK_FAILED, not_run: EXIT.CHECK_FAILED, blocked: EXIT.USAGE }[status];
}

function slug(path) {
  return path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'page';
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolvePort(port));
    });
  });
}

async function visit(context, url) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 45000 });
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
  return page;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(200, window.innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}

function blockedAll(ids, reason) {
  return ids.map((id) => ({ id, status: 'blocked', reason }));
}

async function browserGates(ctx, wanted) {
  const ids = wanted.filter((id) => ['Q03', 'Q04', 'Q07', 'Q10', 'Q13', 'Q14'].includes(id));
  if (ids.length === 0) return [];
  const playwright = resolveTool('playwright', ctx.dir);
  if (!playwright) return blockedAll(ids, 'Playwright não encontrado no projeto nem na pasta de ferramentas; rode "gates ferramentas" e instale com aprovação');
  const axe = ids.includes('Q04') ? resolveTool('axe-core', ctx.dir) : null;
  const pw = await importTool(playwright);
  let browser;
  try {
    browser = await launchChromium(pw);
  } catch (error) {
    return blockedAll(ids, error.message.split('\n')[0]);
  }
  const findings = Object.fromEntries(ids.map((id) => [id, []]));
  const evidence = {};
  try {
    const axeSource = axe ? readFileSync(join(axe.dir, 'axe.min.js'), 'utf8') : null;
    for (const path of ctx.pages) {
      const url = pageUrl(ctx.baseUrl, path);
      const name = slug(path);
      try {
        if (ids.includes('Q03')) {
          const shots = [];
          for (const width of ctx.viewports) {
            const context = await browser.newContext({ viewport: { width, height: 900 } });
            const page = await visit(context, url);
            const result = await page.evaluate(probes.layout);
            findings.Q03.push(...judgeLayout(result).map((p) => `${path} @${width}: ${p}`));
            const shot = join(ctx.evidenceDir, `q03-${name}-${width}.png`);
            await page.screenshot({ path: shot, fullPage: true });
            shots.push(shot);
            await context.close();
          }
          evidence.Q03 ??= shots[0];
        }

        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await visit(context, url);
        if (ids.includes('Q04')) {
          if (!axeSource) findings.Q04.push('blocked:axe-core não encontrado no projeto nem na pasta de ferramentas');
          else {
            await page.addScriptTag({ content: axeSource });
            const results = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
            const file = join(ctx.evidenceDir, `q04-${name}.json`);
            writeFileSync(file, JSON.stringify({ url, violations: results.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 10) })) }, null, 2));
            evidence.Q04 ??= file;
            for (const v of results.violations.filter((x) => ['critical', 'serious'].includes(x.impact))) {
              findings.Q04.push(`${path}: ${v.id} (${v.impact}) em ${v.nodes.length} elemento(s)`);
            }
          }
        }
        if (ids.includes('Q07')) findings.Q07.push(...judgeSeo(await page.evaluate(probes.seo)).map((p) => `${path}: ${p}`));
        const content = ids.includes('Q10') || ids.includes('Q14') ? await page.evaluate(probes.content) : null;
        if (ids.includes('Q10')) findings.Q10.push(...judgeContent(content).map((p) => `${path}: ${p}`));
        if (ids.includes('Q14')) findings.Q14.push(...judgeImages(content).map((p) => `${path}: ${p}`));
        if (ids.includes('Q13')) {
          await scrollThrough(page);
          const normal = await page.evaluate(probes.motion);
          const reducedContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
          const reducedPage = await visit(reducedContext, url);
          await scrollThrough(reducedPage);
          await reducedPage.waitForTimeout(300);
          const reduced = await reducedPage.evaluate(probes.motion);
          await reducedContext.close();
          const file = join(ctx.evidenceDir, `q13-${name}.json`);
          writeFileSync(file, JSON.stringify({ url, normal, reduced }, null, 2));
          evidence.Q13 ??= file;
          findings.Q13.push(...judgeMotion({ normal, reduced }, { autoplayMaxSeconds: ctx.config.motion.autoplayMaxSeconds, autoplayVideo: ctx.config.profileData.motion.autoplayVideo }).map((p) => `${path}: ${p}`));
        }
        await context.close();
      } catch (error) {
        // A page that does not load proves nothing either way: the browser gates are blocked, not failed.
        const reason = `${path} não abriu: ${String(error.message).split('\n')[0]}`;
        for (const id of ids) findings[id].push(`blocked:${reason}`);
      }
    }
  } finally {
    await browser.close();
  }

  if (ids.includes('Q10') || ids.includes('Q14')) {
    const manifestProblems = lintManifest(loadManifest(ctx.dir));
    if (ids.includes('Q10')) findings.Q10.push(...manifestProblems.filter((p) => /licença|URL de origem|aprovação/.test(p)).map((p) => `manifesto: ${p}`));
    if (ids.includes('Q14')) findings.Q14.push(...manifestProblems.map((p) => `manifesto: ${p}`));
  }

  return ids.map((id) => {
    const list = findings[id];
    const blocked = list.find((p) => p.startsWith('blocked:'));
    if (blocked) return { id, status: 'blocked', reason: blocked.slice(8) };
    const file = evidence[id] ?? join(ctx.evidenceDir, `${id.toLowerCase()}-findings.json`);
    if (!evidence[id]) writeFileSync(file, JSON.stringify({ findings: list }, null, 2));
    return {
      id,
      status: list.length ? 'failed' : 'passed',
      evidence: ctx.relative(file),
      reason: list.length ? list.slice(0, 8).join('; ') + (list.length > 8 ? `; +${list.length - 8}` : '') : `${ctx.pages.length} página(s) sem problemas`,
    };
  });
}

async function lighthouseGate(ctx) {
  const lighthouse = resolveTool('lighthouse', ctx.dir);
  const playwright = resolveTool('playwright', ctx.dir);
  if (!lighthouse || !playwright) return { id: 'Q06', status: 'blocked', reason: 'Lighthouse ou Playwright ausente; rode "gates ferramentas" e instale com aprovação' };
  const pw = await importTool(playwright);
  const { default: run } = await importTool(lighthouse);
  const threshold = ctx.config.quality.lighthousePerformance;
  const problems = [];
  const summary = [];
  for (const path of ctx.pages) {
    const port = await freePort();
    let browser;
    try {
      browser = await launchChromium(pw, [`--remote-debugging-port=${port}`]);
    } catch (error) {
      return { id: 'Q06', status: 'blocked', reason: error.message.split('\n')[0] };
    }
    try {
      const url = pageUrl(ctx.baseUrl, path);
      const result = await run(url, { port, output: 'json', logLevel: 'error', onlyCategories: ['performance'] });
      const lhr = result.lhr;
      const score = Math.round((lhr.categories.performance.score ?? 0) * 100);
      const audit = (key) => lhr.audits[key]?.displayValue ?? null;
      summary.push({ url, score, lcp: audit('largest-contentful-paint'), cls: audit('cumulative-layout-shift'), tbt: audit('total-blocking-time'), lighthouse: lhr.lighthouseVersion, formFactor: lhr.configSettings.formFactor });
      if (score < threshold) problems.push(`${path}: performance ${score} < ${threshold}`);
    } finally {
      await browser.close();
    }
  }
  const file = join(ctx.evidenceDir, 'q06-lighthouse.json');
  writeFileSync(file, JSON.stringify({ threshold, note: 'medição de laboratório; não comprova INP de campo', pages: summary }, null, 2));
  return {
    id: 'Q06',
    status: problems.length ? 'failed' : 'passed',
    evidence: ctx.relative(file),
    reason: problems.length ? problems.join('; ') : `performance ≥ ${threshold} em ${summary.length} página(s): ${summary.map((s) => s.score).join(', ')}`,
  };
}

const MANUAL_REASON = {
  Q05: 'revisão manual pendente: teclado, foco, leitor de tela, contraste, formulários e movimento reduzido',
  Q08: 'revisão de segurança pendente',
  Q09: 'sem baseline visual aprovada',
  Q11: 'revisão de consistência do design system pendente',
  Q12: 'crítica criativa pendente (rubrica com evidência)',
};

function parseManual(entries, dir) {
  const result = {};
  for (const entry of entries) {
    const match = /^(Q\d\d)=(passed|failed):(.+)$/.exec(entry.trim());
    if (!match) throw new CliError(`--manual espera Qnn=passed|failed:caminho-da-evidencia, veio "${entry}"`, EXIT.USAGE);
    const [, id, status, file] = match;
    if (!existsSync(resolve(dir, file))) throw new CliError(`evidência não encontrada para ${id}: ${file}`, EXIT.USAGE);
    result[id] = { status, evidence: file };
  }
  return result;
}

export async function runGates({ dir, config, baseUrl, runId = null, only = null, manual = [], waiver = null, pages = null, allowCommands = false }) {
  const wanted = only ?? GATES.map((g) => g.id);
  for (const id of wanted) if (!GATES.some((g) => g.id === id)) throw new CliError(`gate desconhecido: ${id}`, EXIT.USAGE);
  const needsUrl = wanted.some((id) => ['browser', 'lighthouse'].includes(GATES.find((g) => g.id === id).kind));
  const base = needsUrl ? checkBaseUrl(baseUrl ?? '', config.quality.allowedHosts) : null;
  const pageList = pages ?? config.quality.pages;
  if (base) for (const path of pageList) pageUrl(base.href, path);
  const manualResults = parseManual(manual, dir);
  const paths = projectPaths(dir);
  const stamp = now().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const outDir = runId ? join(paths.runs, runId) : join(paths.state, 'qa', stamp);
  if (runId && !existsSync(outDir)) throw new CliError(`execução não encontrada: ${runId}`, EXIT.USAGE);
  const evidenceDir = join(outDir, 'evidence');
  mkdirSync(evidenceDir, { recursive: true });
  const ctx = {
    dir,
    config,
    baseUrl: base?.href,
    pages: pageList,
    viewports: config.quality.viewports,
    evidenceDir,
    relative: (file) => relativePath(dir, file).split('\\').join('/'),
  };

  const results = [];
  const commands = detectCommands(dir, config.quality.commands);
  const commandOptions = { dir, commands, timeoutSeconds: config.quality.commandTimeoutSeconds, evidenceDir, relative: ctx.relative };
  // The project's commands run only with an authorization recorded outside the project (see commands.mjs).
  let commandsHeld = false;
  if ((wanted.includes('Q01') || wanted.includes('Q02')) && Object.keys(commands).length) {
    if (allowCommands) trustCommands(dir, commands);
    commandsHeld = !isTrusted(dir, commands);
  }
  const listed = Object.entries(commands).map(([kind, command]) => `${kind}: ${command}`).join('; ');
  const held = (id) => ({ id, status: 'not_run', reason: `comandos do projeto ainda não autorizados nesta máquina (${listed}); revise-os com a pessoa e rode com --confirmar. A autorização vale até os comandos ou os scripts do package.json mudarem` });
  if (wanted.includes('Q01')) results.push(commandsHeld ? held('Q01') : commandGate('Q01', ['build', 'lint'], commandOptions));
  if (wanted.includes('Q02')) results.push(commandsHeld ? held('Q02') : commandGate('Q02', ['test', 'e2e'], commandOptions));
  results.push(...(await browserGates(ctx, wanted)));
  if (wanted.includes('Q06')) results.push(await lighthouseGate(ctx));
  for (const id of wanted.filter((x) => GATES.find((g) => g.id === x).kind === 'manual')) {
    const recorded = manualResults[id];
    results.push(recorded ? { id, status: recorded.status, evidence: recorded.evidence, reason: 'registro manual' } : { id, status: 'not_run', reason: MANUAL_REASON[id] });
  }

  if (waiver) {
    const target = results.find((r) => r.id === waiver.id);
    if (!target) throw new CliError(`dispensa para gate não executado: ${waiver.id}`, EXIT.USAGE);
    if (!waiver.by || !waiver.justification || waiver.justification.length < 10) throw new CliError('dispensa exige --por e --justificativa com pelo menos 10 caracteres', EXIT.APPROVAL_REQUIRED);
    if (target.status === 'failed') {
      target.status = 'waived';
      target.waiver = { approvedBy: waiver.by, at: now(), justification: waiver.justification };
    } else {
      target.reason = `${target.reason ?? ''} (dispensa ignorada: o gate está ${target.status}, só um gate que falhou pode ser dispensado)`.trim();
    }
  }

  const ordered = GATES.map((g) => results.find((r) => r.id === g.id)).filter(Boolean)
    .map((r) => ({ ...r, blocking: isBlocking(r.id, config.profileData) }));
  const status = aggregate(ordered, wanted);
  const report = { schemaVersion: 1, runId: runId ?? `avulso-${stamp}`, status, gates: ordered, score: null, releaseApproved: false };
  assertValid('quality-report', report, 'qa.json');
  const file = join(outDir, 'qa.json');
  writeJson(file, report);
  return { report, file: ctx.relative(file), code: exitCodeFor(status) };
}
