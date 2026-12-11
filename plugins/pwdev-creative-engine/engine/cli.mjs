#!/usr/bin/env node
// pwdev-creative — CLI of the PWDEV Creative Engine. Output in pt-BR; --json for machines.
// Exit codes: references/exit-codes.md.
import { copyFileSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { CliError, EXIT, pluginPath, projectPaths, readJson } from './lib/core.mjs';
import { loadConfig } from './config.mjs';
import { plan } from './router.mjs';
import { createRun, listRuns, loadRun, transition } from './state.mjs';
import { verifyProviders } from './providers.mjs';
import { approveRevision, checkUpdates, rejectRevision, updateProviders } from './provider-updates.mjs';
import { approve, choose, isApproved, lintManifest, loadManifest, planAssets, saveManifest, findAsset } from './assets.mjs';
import { buildPrompt, generate, registerHostImage, withChosenDraft } from './codex-image.mjs';
import { doctor } from './doctor.mjs';
import { runGates } from './gates/run.mjs';
import { installTools, toolStatus, toolsDir } from './tools.mjs';

const VERSION = readJson(pluginPath('package.json')).version;

// Switches: never take the next token as their value (`--forcar hallmark` keeps hallmark positional).
const BOOLEAN_FLAGS = new Set(['json', 'forcar', 'estrito', 'confirmar', 'instalar', 'sem-codex']);

export function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const [name, inline] = arg.slice(2).split(/=(.*)/s);
      if (inline !== undefined) flags[name] = inline;
      else if (!BOOLEAN_FLAGS.has(name) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) flags[name] = argv[++i];
      else flags[name] = true;
    } else positional.push(arg);
  }
  return { positional, flags };
}

const QUALITY = { rascunho: 'draft', final: 'final', draft: 'draft' };

function project(flags) {
  return resolve(flags.projeto ?? process.cwd());
}

function requireFlag(flags, name) {
  if (flags[name] === undefined || flags[name] === true) throw new CliError(`falta --${name}`, EXIT.USAGE);
  return flags[name];
}

const HELP = `pwdev-creative ${VERSION}

  doctor                              ambiente, Codex, configuração e provedores
  config validar | config iniciar --perfil <p> --modo <m>
  plano                               etapas do modo com skill, provedor e políticas do perfil
  run criar | run listar | run status <id>
  run transicao <id> <estado> [--etapa --skill --provedor --nota --codigo --por]
  provedores verificar [--estrito]
  provedores novidades [<id>...]      revisão mais recente no GitHub de cada provedor (só leitura)
  provedores atualizar [<id>...] [--forcar]
                                      baixa a revisão nova em quarentena e regera providers/inventario/
  provedores aprovar <id> --revisao <sha> --por <nome> [--condicoes 'a; b']
  provedores rejeitar <id> --por <nome> [--revisao <sha>] [--motivo <texto>]
  imagem planejar --arquivo <plano.json>
  imagem aprovar --por <nome> [--ativos a,b] [--etapa assets|polish|redesign]
  imagem prompt --ativo <id> [--qualidade rascunho|final]
  imagem gerar --ativo <id> [--qualidade rascunho|final] [--variacoes N]
  imagem registrar --ativo <id> --arquivo <png> [--qualidade rascunho|final]
  imagem escolher --ativo <id> --versao <arquivo>
  imagem conferir
  gates rodar --url <http://localhost:porta> [--run <id>] [--somente Q03,Q04] [--paginas /,/servicos] [--confirmar]
              [--manual Q05=passed:<evidência>] [--dispensar Q06 --justificativa '<texto>' --por <nome>]
  gates ferramentas [--instalar --confirmar]

  Opções gerais: --projeto <dir> (padrão: pasta atual), --json`;

async function dispatch({ positional, flags }) {
  const [group, action, ...rest] = positional;
  const dir = project(flags);
  switch (group) {
    case undefined:
    case 'ajuda':
    case 'help':
      return { text: HELP };
    case 'versao':
      return { text: VERSION, data: { version: VERSION } };
    case 'doctor': {
      const report = doctor({ projectDir: dir, needCodex: !flags['sem-codex'] });
      const text = report.checks.map((c) => `${c.status.padEnd(4)} ${c.id}: ${c.message}`).join('\n');
      return { text, data: report, code: report.code };
    }
    case 'config': {
      if (action === 'validar') {
        const config = loadConfig(dir);
        const { profileData, ...rest2 } = config;
        return { text: `configuração válida: perfil ${config.profile}, modo ${config.mode}`, data: rest2 };
      }
      if (action === 'iniciar') {
        const { config } = projectPaths(dir);
        if (existsSync(config)) throw new CliError(`já existe ${config}; edite o arquivo em vez de sobrescrever`, EXIT.USAGE);
        mkdirSync(dirname(config), { recursive: true });
        copyFileSync(pluginPath('templates', 'creative.yaml'), config);
        const { replaceProfile } = await import('./lib/template.mjs');
        replaceProfile(config, requireFlag(flags, 'perfil'), requireFlag(flags, 'modo'));
        loadConfig(dir);
        return { text: `criado ${config}` };
      }
      break;
    }
    case 'plano': {
      const result = plan(loadConfig(dir));
      const lines = result.stages.map((s) => {
        const provider = s.provider ? ` + ${s.provider} (${s.providerAvailability})` : '';
        const flagsText = [s.writesCode && 'altera código', s.consumesQuota && 'consome cota', s.approval && 'pede aprovação'].filter(Boolean).join(', ');
        return `${String(s.order).padStart(2)}. ${s.title}: ${s.skill}${provider}${flagsText ? ` [${flagsText}]` : ''}`;
      });
      if (result.blocked.length) lines.push('', `Bloqueados até revisão do provedor: ${result.blocked.map((b) => `${b.stage} (${b.provider})`).join(', ')}`);
      return { text: lines.join('\n'), data: result };
    }
    case 'run': {
      if (action === 'criar') {
        const config = loadConfig(dir);
        const run = createRun(dir, config, { node: process.versions.node, plugin: VERSION });
        return { text: `execução ${run.runId} criada (${run.mode}, ${run.profile})`, data: run };
      }
      if (action === 'listar') {
        const runs = listRuns(dir);
        return { text: runs.join('\n') || 'nenhuma execução', data: runs };
      }
      if (action === 'status') {
        const run = loadRun(dir, rest[0] ?? requireFlag(flags, 'id'));
        return { text: `${run.runId}: ${run.status} (etapa ${run.stage ?? '—'}, ciclos ${run.correctionCycles})`, data: run };
      }
      if (action === 'transicao') {
        const [runId, to] = rest;
        if (!runId || !to) throw new CliError('uso: run transicao <id> <estado>', EXIT.USAGE);
        const config = loadConfig(dir);
        const record = {
          stage: flags.etapa, skill: flags.skill, provider: flags.provedor, providerVersion: flags['versao-provedor'],
          input: flags.entrada, output: flags.saida, tool: flags.ferramenta, note: flags.nota,
          exitCode: flags.codigo !== undefined ? Number(flags.codigo) : undefined,
        };
        const run = transition(dir, runId, to, record, { maxCorrectionCycles: config.quality.maxCorrectionCycles, approvedBy: flags.por });
        return { text: `${run.runId}: ${run.history.at(-2).to} → ${run.status}`, data: run };
      }
      break;
    }
    case 'provedores': {
      if (action === 'verificar') {
        const report = verifyProviders();
        const pending = report.entries.filter((e) => e.availability !== 'approved');
        const text = report.entries.map((e) => `${e.availability.padEnd(8)} ${e.id}${e.reason ? ` (${e.reason})` : ''}`).join('\n')
          + (report.problems.length ? `\n\nProblemas:\n${report.problems.join('\n')}` : '');
        const failed = report.problems.length > 0 || (flags.estrito && pending.length > 0);
        return { text, data: report, code: failed ? EXIT.CHECK_FAILED : EXIT.OK };
      }
      if (action === 'novidades') {
        const results = checkUpdates(rest);
        const text = results.map((r) => `${r.news ? 'NOVA   ' : 'igual  '} ${r.id.padEnd(12)} ${r.latest.slice(0, 7)}${r.inventoried && r.news ? ` (inventariada: ${r.inventoried.slice(0, 7)})` : ''}${r.approved ? ` · homologada: ${r.approved.slice(0, 7)}` : ''}`).join('\n');
        const news = results.some((r) => r.news);
        return { text: `${text}${news ? '\n\nHá revisão nova: rode `provedores atualizar` para baixar e inventariar.' : ''}`, data: results, code: news ? EXIT.APPROVAL_REQUIRED : EXIT.OK };
      }
      if (action === 'atualizar') {
        const report = updateProviders(rest, { force: Boolean(flags.forcar) });
        const lines = report.results.map((r) => {
          const head = r.news ? `nova versão ${r.latest.slice(0, 7)}${r.previous ? ` (antes ${r.previous.slice(0, 7)})` : ''}` : `sem novidade ${r.latest.slice(0, 7)}`;
          const extra = (r.changes ?? []).map((c) => `      · ${c}`);
          return [`${r.id.padEnd(12)} ${head} — ${r.situation.text}; ${r.attention.length} ponto(s) de atenção`, ...extra].join('\n');
        });
        lines.push('', `Inventário: ${report.inventoryDir}/README.md`, `Quarentena: ${report.quarantine}`);
        if (report.news) lines.push('', 'Revise o inventário antes de aprovar: `provedores aprovar <id> --revisao <sha> --por <nome>`. O lock não foi alterado.');
        return { text: lines.join('\n'), data: report, code: report.news ? EXIT.APPROVAL_REQUIRED : EXIT.OK };
      }
      if (action === 'aprovar') {
        const id = rest[0];
        if (!id) throw new CliError('uso: provedores aprovar <id> --revisao <sha> --por <nome>', EXIT.USAGE);
        const conditions = typeof flags.condicoes === 'string' ? flags.condicoes.split(';').map((c) => c.trim()).filter(Boolean) : undefined;
        const result = approveRevision(id, { revision: flags.revisao === true ? undefined : flags.revisao, by: flags.por, conditions });
        const problems = result.problems.length ? `\n\nProblemas no lock:\n${result.problems.join('\n')}` : '';
        return { text: `${id} homologado em ${result.entry.revision.slice(0, 7)} por ${result.entry.reviewedBy}${problems}`, data: result, code: result.problems.length ? EXIT.CHECK_FAILED : EXIT.OK };
      }
      if (action === 'rejeitar') {
        const id = rest[0];
        if (!id) throw new CliError('uso: provedores rejeitar <id> --por <nome>', EXIT.USAGE);
        const result = rejectRevision(id, { revision: flags.revisao === true ? undefined : flags.revisao, by: flags.por, reason: flags.motivo === true ? undefined : flags.motivo });
        return { text: `${id} rejeitado por ${result.entry.reviewedBy}`, data: result };
      }
      break;
    }
    case 'imagem': {
      if (action === 'planejar') {
        const planned = readJson(resolve(dir, requireFlag(flags, 'arquivo')));
        const manifest = saveManifest(dir, planAssets(loadManifest(dir), planned.assets ?? planned));
        return { text: `${manifest.assets.length} ativos no manifesto`, data: manifest };
      }
      if (action === 'aprovar') {
        const ids = typeof flags.ativos === 'string' ? flags.ativos.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
        const manifest = saveManifest(dir, approve(loadManifest(dir), { stage: flags.etapa ?? 'assets', by: flags.por === true ? undefined : flags.por, assetIds: ids }));
        const last = manifest.approvals.at(-1);
        return { text: `plano aprovado por ${last.by}: ${last.assetIds.join(', ')}`, data: last };
      }
      if (action === 'prompt') {
        const quality = QUALITY[flags.qualidade ?? 'rascunho'];
        if (!quality) throw new CliError('--qualidade deve ser rascunho ou final', EXIT.USAGE);
        const asset = withChosenDraft(findAsset(loadManifest(dir), requireFlag(flags, 'ativo')), quality);
        const refs = asset.references ?? [];
        const header = refs.length ? `Anexe nesta ordem: ${refs.map((r, i) => `Image ${i + 1} = ${r.file}`).join('; ')}\n\n` : '';
        return { text: `${header}${buildPrompt(asset, { quality, references: refs })}`, data: { references: refs, prompt: buildPrompt(asset, { quality, references: refs }) } };
      }
      if (action === 'gerar') {
        const quality = QUALITY[flags.qualidade ?? 'rascunho'];
        if (!quality) throw new CliError('--qualidade deve ser rascunho ou final', EXIT.USAGE);
        const result = await generate(dir, requireFlag(flags, 'ativo'), { quality, variations: Number(flags.variacoes ?? 1) });
        const text = result.results.map((r) => `${r.version.file} (${r.version.width}x${r.version.height}${r.version.recovered ? ', recuperado' : ''})${r.warning ? `\n  aviso: ${r.warning}` : ''}`).join('\n');
        return { text, data: result };
      }
      if (action === 'registrar') {
        const quality = QUALITY[flags.qualidade ?? 'rascunho'];
        if (!quality) throw new CliError('--qualidade deve ser rascunho ou final', EXIT.USAGE);
        const result = registerHostImage(dir, requireFlag(flags, 'ativo'), requireFlag(flags, 'arquivo'), { quality, revisedPrompt: flags['prompt-revisado'] ?? null, codexVersion: flags['versao-codex'] ?? null });
        return { text: result.results.map((r) => r.version.file).join('\n'), data: result };
      }
      if (action === 'escolher') {
        const manifest = saveManifest(dir, choose(loadManifest(dir), requireFlag(flags, 'ativo'), requireFlag(flags, 'versao')));
        return { text: `escolhido: ${flags.versao}`, data: manifest };
      }
      if (action === 'conferir') {
        const manifest = loadManifest(dir);
        const problems = lintManifest(manifest);
        const renew = manifest.assets.filter((a) => a.source === 'generated' && ['chosen', 'final'].includes(a.status) && !isApproved(manifest, a.id)).map((a) => a.id);
        const hint = renew.length > 1 ? `\n\nrenove todas de uma vez, depois de mostrar os planos: imagem aprovar --por <nome> --ativos ${renew.join(',')}` : '';
        return { text: problems.length ? problems.join('\n') + hint : 'manifesto sem problemas', data: { problems, renew }, code: problems.length ? EXIT.CHECK_FAILED : EXIT.OK };
      }
      break;
    }
    case 'gates': {
      if (action === 'ferramentas') {
        if (flags.instalar) {
          const installed = installTools({ confirmed: Boolean(flags.confirmar) });
          return { text: `instalado em ${installed.dir}: ${installed.packages.join(', ')}`, data: installed };
        }
        const status = toolStatus(dir);
        const text = status.map((t) => `${t.tool.padEnd(11)} ${t.package ? `${t.package} ${t.version} (${t.source})` : 'ausente'}`).join('\n')
          + `\n\npasta de ferramentas do plugin: ${toolsDir()}`;
        return { text, data: { tools: status, toolsDir: toolsDir() } };
      }
      if (action === 'rodar') {
        const config = loadConfig(dir);
        const list = (value) => (typeof value === 'string' ? value.split(',').map((s) => s.trim()).filter(Boolean) : null);
        const waiver = typeof flags.dispensar === 'string'
          ? { id: flags.dispensar, justification: flags.justificativa === true ? '' : flags.justificativa, by: flags.por === true ? undefined : flags.por }
          : null;
        const result = await runGates({
          dir, config, baseUrl: flags.url === true ? undefined : flags.url, runId: flags.run === true ? null : flags.run ?? null,
          only: list(flags.somente), pages: list(flags.paginas), manual: list(flags.manual) ?? [], waiver,
          allowCommands: flags.confirmar === true,
        });
        const lines = result.report.gates.map((g) => `${g.status.padEnd(8)} ${g.id}${g.blocking ? '' : ' (não bloqueante)'}: ${g.reason ?? ''}`);
        lines.push('', `status: ${result.report.status} — ${result.file}`);
        return { text: lines.join('\n'), data: result.report, code: result.code };
      }
      break;
    }
    default:
      break;
  }
  throw new CliError(`comando desconhecido: ${positional.join(' ')}\n\n${HELP}`, EXIT.USAGE);
}

export async function main(argv = process.argv.slice(2), io = { out: (s) => process.stdout.write(`${s}\n`), err: (s) => process.stderr.write(`${s}\n`) }) {
  const args = parseArgs(argv);
  try {
    const result = await dispatch(args);
    if (args.flags.json) io.out(JSON.stringify(result.data ?? { text: result.text }, null, 2));
    else io.out(result.text);
    return result.code ?? EXIT.OK;
  } catch (error) {
    if (error instanceof CliError) {
      if (args.flags.json) io.out(JSON.stringify({ error: error.message, code: error.code, details: error.details ?? null }, null, 2));
      else io.err(`erro: ${error.message}`);
      return error.code;
    }
    io.err(`erro interno: ${error.stack ?? error}`);
    return EXIT.USAGE;
  }
}

function invokedDirectly() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(new URL(import.meta.url));
  } catch {
    return false;
  }
}
if (invokedDirectly()) {
  main().then((code) => { process.exitCode = code; });
}
