// Environment check. Reports; never installs or updates anything by itself.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { EXIT, projectPaths } from './lib/core.mjs';
import { loadConfig } from './config.mjs';
import { codexVersion } from './codex-image.mjs';
import { verifyProviders } from './providers.mjs';

function run(command, args, timeout = 15000) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout });
  if (result.error) return { ok: false, missing: result.error.code === 'ENOENT', text: '' };
  return { ok: result.status === 0, missing: false, text: `${result.stdout ?? ''}${result.stderr ?? ''}`.trim() };
}

export function compareVersions(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

// `codex features list` output is not a documented contract: accept a line naming image_generation
// unless it says false/disabled/off; anything else is reported as "a confirmar".
export function imageFeatureState(text) {
  const line = text.split('\n').find((l) => /image_generation/.test(l));
  if (!line) return 'absent';
  if (/\b(false|disabled|off)\b/i.test(line)) return 'disabled';
  if (/\b(true|enabled|on|stable)\b/i.test(line)) return 'enabled';
  return 'unknown';
}

export function doctor({ projectDir = process.cwd(), codexBin = process.env.PWDEV_CREATIVE_CODEX ?? 'codex', npmBin = process.env.PWDEV_CREATIVE_NPM ?? 'npm', needCodex = true } = {}) {
  const checks = [];
  const add = (id, status, message, code = EXIT.OK) => checks.push({ id, status, message, code });

  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 22) add('node', 'ok', `Node ${process.versions.node}`);
  else add('node', 'fail', `Node ${process.versions.node}; o plugin exige Node 22 ou mais novo`, EXIT.MISSING_TOOL);

  const installed = codexVersion(codexBin);
  const codexCode = (code) => (needCodex ? code : EXIT.OK);
  const codexStatus = needCodex ? 'fail' : 'warn';
  if (!installed) {
    add('codex', codexStatus, 'Codex CLI não encontrado. Instalação: npm i -g @openai/codex@latest (só com aprovação da pessoa)', codexCode(EXIT.MISSING_TOOL));
  } else {
    const latest = run(npmBin, ['view', '@openai/codex', 'version']);
    const latestVersion = /(\d+\.\d+\.\d+)/.exec(latest.text)?.[1];
    if (!latestVersion) add('codex-version', 'warn', `Codex ${installed}; sem acesso ao registro npm para conferir a versão mais recente`);
    else if (compareVersions(installed, latestVersion) < 0) add('codex-version', codexStatus, `Codex ${installed}; a versão mais recente é ${latestVersion}. Atualize com aprovação: npm i -g @openai/codex@latest`, codexCode(EXIT.UNSUPPORTED));
    else add('codex-version', 'ok', `Codex ${installed} (mais recente)`);

    const login = run(codexBin, ['login', 'status']);
    if (login.ok) add('codex-login', 'ok', 'login no Codex ativo');
    else add('codex-login', codexStatus, 'Codex sem login. Peça à pessoa para rodar: codex login', codexCode(EXIT.MISSING_TOOL));

    const features = run(codexBin, ['features', 'list']);
    const state = features.ok ? imageFeatureState(features.text) : 'absent';
    if (state === 'enabled') add('codex-image', 'ok', 'geração de imagens habilitada no Codex');
    else if (state === 'unknown') add('codex-image', 'warn', 'image_generation listado sem estado claro; confirme com uma geração de teste');
    else add('codex-image', codexStatus, `geração de imagens ${state === 'disabled' ? 'desabilitada' : 'não listada'} em codex features list`, codexCode(EXIT.UNSUPPORTED));
  }

  const ffmpeg = run('ffmpeg', ['-version']);
  add('ffmpeg', ffmpeg.ok ? 'ok' : 'warn', ffmpeg.ok ? 'FFmpeg disponível' : 'FFmpeg ausente: só necessário para vídeos de apoio (etapa Motion)');

  const { config } = projectPaths(projectDir);
  if (!existsSync(config)) add('config', 'warn', 'projeto sem .pwdev/creative.yaml (o comando de criação escreve um)');
  else {
    try {
      const loaded = loadConfig(projectDir);
      add('config', 'ok', `configuração válida: perfil ${loaded.profile}, modo ${loaded.mode}`);
    } catch (error) {
      add('config', 'fail', error.message, EXIT.USAGE);
    }
  }

  const providers = verifyProviders();
  for (const problem of providers.problems) add('providers', 'fail', problem, EXIT.CHECK_FAILED);
  const blocked = providers.entries.filter((e) => e.availability === 'blocked').map((e) => e.id);
  if (blocked.length) add('providers', 'warn', `provedores ainda sem revisão homologada: ${blocked.join(', ')}`);

  const code = checks.reduce((worst, check) => Math.max(worst, check.code), EXIT.OK);
  return { code, checks };
}
