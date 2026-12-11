import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aggregate, checkBaseUrl, exitCodeFor, isBlocking, pageUrl, runGates, AUTOMATIC } from '../engine/gates/run.mjs';
import { detectCommands } from '../engine/gates/commands.mjs';
import { judgeContent, judgeImages, judgeLayout, judgeMotion, judgeSeo } from '../engine/gates/page-checks.mjs';
import { installTools, resolveTool } from '../engine/tools.mjs';
import { resolveConfig, loadProfile } from '../engine/config.mjs';
import { serveFixtures } from './serve.mjs';
import { tempProject } from './helpers.mjs';

const config = (extra = {}) => resolveConfig({ schemaVersion: 1, profile: 'institutional', mode: 'create', ...extra });
const emptyTools = () => mkdtempSync(join(tmpdir(), 'pwdev-creative-notools-'));

test('aggregate: blocking failures win, then blocked, then not_run; non-blocking never fails the run', () => {
  const r = (id, status, blocking = true) => ({ id, status, blocking });
  assert.equal(aggregate([r('Q01', 'passed'), r('Q12', 'failed', false)], ['Q01', 'Q12']), 'passed');
  assert.equal(aggregate([r('Q01', 'failed'), r('Q03', 'blocked')], ['Q01', 'Q03']), 'failed');
  assert.equal(aggregate([r('Q01', 'passed'), r('Q03', 'blocked'), r('Q05', 'not_run')], ['Q01', 'Q03', 'Q05']), 'blocked');
  assert.equal(aggregate([r('Q01', 'passed'), r('Q05', 'not_run')], ['Q01', 'Q05']), 'not_run');
  assert.equal(aggregate([r('Q01', 'passed'), r('Q06', 'waived')], ['Q01', 'Q06']), 'passed');
  assert.deepEqual([exitCodeFor('passed'), exitCodeFor('failed'), exitCodeFor('not_run'), exitCodeFor('blocked')], [0, 1, 1, 2]);
});

test('blocking follows the guide and the profile', () => {
  const landing = loadProfile('landing-page');
  const gov = loadProfile('govtech');
  assert.equal(isBlocking('Q04', gov), true);
  assert.equal(isBlocking('Q11', landing), false);
  assert.equal(isBlocking('Q11', gov), true);
  assert.equal(isBlocking('Q12', gov), false);
  assert.equal(isBlocking('Q09', gov), false);
  assert.deepEqual(AUTOMATIC, ['Q01', 'Q02', 'Q03', 'Q04', 'Q06', 'Q07', 'Q10', 'Q13', 'Q14']);
});

test('base URL: local hosts only, unless allowed; never metadata services', () => {
  for (const ok of ['http://localhost:5173', 'http://127.0.0.1:8000/x', 'http://[::1]:3000', 'https://site.test', 'http://app.localhost']) assert.ok(checkBaseUrl(ok));
  assert.throws(() => checkBaseUrl('https://exemplo.gov.br'), /fora da lista/);
  assert.ok(checkBaseUrl('https://staging.exemplo.com.br', ['staging.exemplo.com.br']));
  assert.throws(() => checkBaseUrl('http://169.254.169.254/latest', ['169.254.169.254']), /metadata/);
  assert.throws(() => checkBaseUrl('file:///etc/passwd'), /http ou https/);
  assert.throws(() => checkBaseUrl(''), /inválida/);
});

test('pages: only paths on the checked origin; //host, backslash and full URLs are refused', async () => {
  assert.equal(pageUrl('http://localhost:5173/', '/servicos?x=1'), 'http://localhost:5173/servicos?x=1');
  for (const bad of ['//evil.example/', '/\\evil.example/', 'http://evil.example/', 'servicos', '']) {
    assert.throws(() => pageUrl('http://localhost:5173/', bad), (e) => e.code === 2, bad);
  }
  const dir = tempProject();
  await assert.rejects(runGates({ dir, config: config(), baseUrl: 'http://localhost:5173', only: ['Q03'], pages: ['/', '//evil.example/'] }), /página inválida/);
  assert.equal(existsSync(join(dir, '.pwdev', 'creative', 'qa')), false);
});

test('project commands run only with an authorization kept outside the project', async () => {
  for (const mode of ['create', 'audit']) {
    const dir = tempProject();
    const marker = join(dir, 'rodou.txt').replaceAll('\\', '/');
    const build = `node -e "require('fs').appendFileSync('${marker}', 'x')"`;
    const cfg = config({ mode, quality: { commands: { build } } });
    const held = await runGates({ dir, config: cfg, only: ['Q01'] });
    assert.equal(held.report.gates[0].status, 'not_run', mode);
    assert.match(held.report.gates[0].reason, /não autorizados.*--confirmar/);
    assert.equal(existsSync(marker), false, `${mode}: a project cannot vouch for itself`);

    assert.equal((await runGates({ dir, config: cfg, only: ['Q01'], allowCommands: true })).report.gates[0].status, 'passed');
    assert.equal((await runGates({ dir, config: cfg, only: ['Q01'] })).report.gates[0].status, 'passed', 'authorization is remembered');
    assert.equal(readFileSync(marker, 'utf8'), 'xx');

    const changed = config({ mode, quality: { commands: { build: build + ' && echo outro' } } });
    assert.equal((await runGates({ dir, config: changed, only: ['Q01'] })).report.gates[0].status, 'not_run', 'a changed command asks again');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { prebuild: 'echo novo' } }));
    assert.equal((await runGates({ dir, config: cfg, only: ['Q01'] })).report.gates[0].status, 'not_run', 'changed package.json scripts ask again');
    assert.equal(readFileSync(marker, 'utf8'), 'xx');
  }
});

test('judges: layout, SEO, content, images and motion rules', () => {
  assert.deepEqual(judgeLayout({ width: 390, overflow: 0, offenders: [] }), []);
  assert.match(judgeLayout({ width: 390, overflow: 120, offenders: ['div.x'] })[0], /120px em 390px \(div\.x\)/);
  assert.deepEqual(judgeSeo({ title: 'T', description: 'D', lang: 'pt-BR', h1: 1 }), []);
  assert.equal(judgeSeo({ title: '', description: '', lang: '', h1: 0 }).length, 4);
  assert.match(judgeContent({ matches: ['[PENDENTE: x]', '[PENDENTE: x]'] })[0], /^texto provisório na página: \[PENDENTE: x\]$/);
  assert.equal(judgeImages({ imagesWithoutAlt: [] }).length, 0);

  const none = { animations: [], videos: [], pauseControl: false };
  const options = { autoplayMaxSeconds: 5, autoplayVideo: 'hero-muted' };
  const anim = (props, extra = {}) => ({ target: 'div.a', essential: false, props, playState: 'running', duration: 300, iterations: 1, ...extra });
  assert.deepEqual(judgeMotion({ normal: { ...none, animations: [anim(['transform', 'opacity'])] }, reduced: none }, options), []);
  assert.match(judgeMotion({ normal: { ...none, animations: [anim(['backgroundColor'])] }, reduced: none }, options)[0], /background-color/);
  assert.equal(judgeMotion({ normal: none, reduced: { ...none, animations: [anim(['opacity'], { essential: true })] } }, options).length, 0);
  assert.equal(judgeMotion({ normal: none, reduced: { ...none, animations: [anim(['opacity'])] } }, options).length, 1);
  const video = { target: 'video', autoplay: true, muted: true, poster: true, loop: true, controls: false, paused: false, duration: 12 };
  assert.match(judgeMotion({ normal: { ...none, videos: [video] }, reduced: none }, options)[0], /pausa/);
  assert.deepEqual(judgeMotion({ normal: { ...none, videos: [video], pauseControl: true }, reduced: none }, options), []);
  assert.match(judgeMotion({ normal: { ...none, videos: [video], pauseControl: true }, reduced: none }, { ...options, autoplayVideo: 'none' })[0], /não permite/);
});

test('commands: configured beat detected; npm placeholder test is ignored; pnpm and Laravel are detected', () => {
  const dir = tempProject();
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { build: 'x', lint: 'y', test: 'echo "Error: no test specified" && exit 1', 'test:e2e': 'z' } }));
  writeFileSync(join(dir, 'pnpm-lock.yaml'), '');
  writeFileSync(join(dir, 'artisan'), '');
  assert.deepEqual(detectCommands(dir, { lint: 'eslint .' }), { build: 'pnpm run build', lint: 'eslint .', e2e: 'pnpm run test:e2e', test: 'php artisan test' });
});

test('gates rodar: Q01/Q02 run the project commands; manual gates and waivers are recorded', async () => {
  const dir = tempProject();
  writeFileSync(join(dir, 'evidencia.md'), 'teclado e leitor de tela ok');
  const cfg = config({ quality: { commands: { build: 'node -e "process.exit(0)"', lint: 'node -e "process.exit(3)"', test: 'node -e "console.log(42)"' } } });
  const result = await runGates({ dir, config: cfg, only: ['Q01', 'Q02', 'Q05', 'Q12'], manual: ['Q05=passed:evidencia.md'], allowCommands: true });
  const by = Object.fromEntries(result.report.gates.map((g) => [g.id, g]));
  assert.equal(by.Q01.status, 'failed');
  assert.match(by.Q01.reason, /lint saiu com 3/);
  assert.equal(by.Q02.status, 'passed');
  assert.match(by.Q02.reason, /sem comando de e2e/);
  assert.equal(by.Q05.status, 'passed');
  assert.equal(by.Q12.status, 'not_run');
  assert.equal(by.Q12.blocking, false);
  assert.equal(result.report.status, 'failed');
  assert.equal(result.code, 1);
  assert.match(readFileSync(join(dir, by.Q01.evidence.replace('q01-build', 'q01-lint')), 'utf8'), /exit: 3/);

  const waived = await runGates({ dir, config: cfg, only: ['Q01'], waiver: { id: 'Q01', by: 'Paulo Soares', justification: 'lint legado, corrigido na próxima sprint' } });
  assert.equal(waived.report.gates[0].status, 'waived');
  assert.equal(waived.report.status, 'passed');
  await assert.rejects(runGates({ dir, config: cfg, only: ['Q01'], waiver: { id: 'Q01', by: 'P', justification: 'curta' } }), (e) => e.code === 3);
  const ignored = await runGates({ dir, config: cfg, only: ['Q02'], waiver: { id: 'Q02', by: 'Paulo Soares', justification: 'não precisava dispensar' } });
  assert.equal(ignored.report.gates[0].status, 'passed');
  assert.match(ignored.report.gates[0].reason, /dispensa ignorada/);
  await assert.rejects(runGates({ dir, config: cfg, only: ['Q05'], manual: ['Q05=passed:nao-existe.md'] }), /evidência não encontrada/);
});

test('gates rodar: without browser tools the browser gates are blocked (exit 2), never passed', async () => {
  const saved = process.env.PWDEV_CREATIVE_TOOLS;
  process.env.PWDEV_CREATIVE_TOOLS = emptyTools();
  try {
    if (resolveTool('playwright', tempProject())) return; // a global resolution path exists here; nothing to prove
    const result = await runGates({ dir: tempProject(), config: config(), baseUrl: 'http://localhost:9', only: ['Q03', 'Q04', 'Q06', 'Q13'] });
    assert.ok(result.report.gates.every((g) => g.status === 'blocked'), JSON.stringify(result.report.gates));
    assert.equal(result.code, 2);
  } finally {
    if (saved === undefined) delete process.env.PWDEV_CREATIVE_TOOLS; else process.env.PWDEV_CREATIVE_TOOLS = saved;
  }
});

// A Playwright stand-in whose pages never load, placed in an otherwise empty tools folder.
function unreachablePlaywright() {
  const tools = emptyTools();
  const pkg = join(tools, 'node_modules', 'playwright-core');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: 'playwright-core', version: '0.0.0-fake', main: 'index.mjs' }));
  writeFileSync(join(pkg, 'index.mjs'), [
    'const page = { goto: async () => { throw new Error("net::ERR_CONNECTION_REFUSED at http://localhost:9/"); } };',
    'const context = { newPage: async () => page, close: async () => {} };',
    'export const chromium = { launch: async () => ({ newContext: async () => context, close: async () => {} }) };',
  ].join('\n'));
  writeFileSync(join(tools, 'package.json'), '{ "name": "tools", "private": true }');
  return tools;
}

test('gates rodar: a page that does not load blocks the browser gates and still writes qa.json', async () => {
  const saved = process.env.PWDEV_CREATIVE_TOOLS;
  process.env.PWDEV_CREATIVE_TOOLS = unreachablePlaywright();
  try {
    const dir = tempProject();
    if (resolveTool('playwright', dir)?.source !== 'plugin') return; // the project resolves a real one here
    const result = await runGates({ dir, config: config(), baseUrl: 'http://localhost:9', only: ['Q07', 'Q10'], pages: ['/', '/sobre'] });
    assert.deepEqual(result.report.gates.map((g) => g.status), ['blocked', 'blocked']);
    assert.match(result.report.gates[0].reason, /\/ não abriu: net::ERR_CONNECTION_REFUSED/);
    assert.equal(result.report.status, 'blocked');
    assert.equal(result.code, 2);
    assert.ok(existsSync(join(dir, result.file)));
  } finally {
    if (saved === undefined) delete process.env.PWDEV_CREATIVE_TOOLS; else process.env.PWDEV_CREATIVE_TOOLS = saved;
  }
});

test('tools: installing needs an explicit confirmation', () => {
  assert.throws(() => installTools({ confirmed: false }), (e) => e.code === 3 && /--confirmar/.test(e.message));
});

const hasBrowserTools = Boolean(resolveTool('playwright', tmpdir()) && resolveTool('axe-core', tmpdir()));

test('browser gates on the fixture site: clean page passes, broken page fails each rule', { skip: !hasBrowserTools && 'Playwright e axe-core não disponíveis (gates ferramentas)', timeout: 240000 }, async () => {
  const { server, url } = await serveFixtures();
  try {
    const dir = tempProject();
    const cfg = config({ quality: { viewports: [390, 1440] } });
    const ids = ['Q03', 'Q04', 'Q07', 'Q10', 'Q13', 'Q14'];
    const good = await runGates({ dir, config: cfg, baseUrl: url, only: ids, pages: ['/'] });
    assert.equal(good.report.status, 'passed', JSON.stringify(good.report.gates, null, 1));
    const bad = await runGates({ dir, config: cfg, baseUrl: url, only: ids, pages: ['/ruim'] });
    const by = Object.fromEntries(bad.report.gates.map((g) => [g.id, g]));
    assert.match(by.Q03.reason, /rolagem horizontal/);
    assert.match(by.Q04.reason, /image-alt/);
    assert.match(by.Q04.reason, /button-name/);
    assert.match(by.Q07.reason, /2 elementos h1/);
    assert.match(by.Q10.reason, /PENDENTE/);
    assert.match(by.Q13.reason, /anima width/);
    assert.match(by.Q13.reason, /sem muted/);
    assert.match(by.Q14.reason, /sem atributo alt/);
    assert.equal(bad.code, 1);
  } finally {
    server.close();
  }
});

const hasLighthouse = hasBrowserTools && Boolean(resolveTool('lighthouse', tmpdir()));

test('Lighthouse gate scores the clean page', { skip: !hasLighthouse && 'Lighthouse não disponível', timeout: 240000 }, async () => {
  const { server, url } = await serveFixtures();
  try {
    const dir = tempProject();
    const result = await runGates({ dir, config: config({ quality: { lighthousePerformance: 50 } }), baseUrl: url, only: ['Q06'], pages: ['/'] });
    assert.equal(result.report.gates[0].status, 'passed', result.report.gates[0].reason);
    const evidence = JSON.parse(readFileSync(join(dir, result.report.gates[0].evidence), 'utf8'));
    assert.equal(evidence.pages[0].formFactor, 'mobile');
  } finally {
    server.close();
  }
});
