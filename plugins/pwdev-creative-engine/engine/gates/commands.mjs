// Q01 (build, lint) and Q02 (tests): the project's own commands, with timeout and a log per command.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

const NPM_PLACEHOLDER = /no test specified/;

function packageManager(dir) {
  if (existsSync(join(dir, 'pnpm-lock.yaml'))) return 'pnpm';
  if (existsSync(join(dir, 'yarn.lock'))) return 'yarn';
  if (existsSync(join(dir, 'bun.lockb')) || existsSync(join(dir, 'bun.lock'))) return 'bun';
  return 'npm';
}

// Configured commands win; otherwise package.json scripts, then Laravel conventions.
export function detectCommands(dir, configured = {}) {
  const found = {};
  let scripts = {};
  try {
    scripts = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts ?? {};
  } catch {
    scripts = {};
  }
  const pm = packageManager(dir);
  const run = (name) => `${pm} run ${name}`;
  if (scripts.build) found.build = run('build');
  if (scripts.lint) found.lint = run('lint');
  if (scripts.test && !NPM_PLACEHOLDER.test(scripts.test)) found.test = run('test');
  for (const name of ['test:e2e', 'e2e']) if (scripts[name] && !found.e2e) found.e2e = run(name);
  if (existsSync(join(dir, 'artisan'))) {
    if (!found.test) found.test = 'php artisan test';
    if (!found.lint && existsSync(join(dir, 'vendor', 'bin', 'pint'))) found.lint = 'vendor/bin/pint --test';
  }
  return { ...found, ...configured };
}

export function runCommand(command, { cwd, timeoutSeconds, logPath }) {
  const started = Date.now();
  const result = spawnSync(command, { cwd, shell: true, encoding: 'utf8', timeout: timeoutSeconds * 1000, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, CI: process.env.CI ?? '1' } });
  const timedOut = result.error?.code === 'ETIMEDOUT' || result.signal === 'SIGTERM';
  const log = [
    `$ ${command}`,
    `# cwd: ${cwd}`,
    `# exit: ${result.status ?? 'none'}${timedOut ? ` (timeout de ${timeoutSeconds} s)` : ''}`,
    `# duração: ${Date.now() - started} ms`,
    '',
    result.stdout ?? '',
    result.stderr ?? '',
  ].join('\n');
  writeFileSync(logPath, log);
  return { command, exitCode: result.status, timedOut, ok: result.status === 0 && !timedOut };
}

// Runs the given kinds (e.g. ['build', 'lint']) and folds them into one gate result.
export function commandGate(id, kinds, { dir, commands, timeoutSeconds, evidenceDir, relative }) {
  const present = kinds.filter((kind) => commands[kind]);
  if (present.length === 0) {
    return { id, status: 'not_run', reason: `nenhum comando de ${kinds.join(' ou ')} encontrado; configure quality.commands em .pwdev/creative.yaml` };
  }
  const runs = present.map((kind) => ({ kind, ...runCommand(commands[kind], { cwd: dir, timeoutSeconds, logPath: join(evidenceDir, `${id.toLowerCase()}-${kind}.log`) }) }));
  const failed = runs.filter((r) => !r.ok);
  const missing = kinds.filter((kind) => !commands[kind]);
  const notes = missing.length ? `; sem comando de ${missing.join(', ')}` : '';
  return {
    id,
    status: failed.length ? 'failed' : 'passed',
    evidence: relative(join(evidenceDir, `${id.toLowerCase()}-${present[0]}.log`)),
    reason: failed.length
      ? `${failed.map((r) => `${r.kind} ${r.timedOut ? 'passou do tempo' : `saiu com ${r.exitCode}`}`).join('; ')}${notes}`
      : `${present.join(' e ')} ok${notes}`,
  };
}

// ---------------------------------------------------------------- trust
// Q01/Q02 run code the project ships, so the project cannot vouch for itself: neither its mode nor its
// config decides. The person authorizes with `gates rodar --confirmar`, and the authorization is kept
// outside the project, bound to the commands and to the package.json scripts. Any change to either asks
// again. No record, unreadable record or different fingerprint: the commands do not run.

export function trustFile() {
  return process.env.PWDEV_CREATIVE_TRUST || join(homedir(), '.pwdev', 'creative', 'trusted-commands.json');
}

const sorted = (object) => Object.fromEntries(Object.entries(object ?? {}).sort(([a], [b]) => a.localeCompare(b)));

export function commandsFingerprint(dir, commands) {
  let scripts = {};
  try {
    scripts = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).scripts ?? {};
  } catch {
    scripts = {};
  }
  return createHash('sha256').update(JSON.stringify({ commands: sorted(commands), scripts: sorted(scripts) })).digest('hex');
}

function readTrust(file) {
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    return data && typeof data.projects === 'object' && data.projects ? data : { schemaVersion: 1, projects: {} };
  } catch {
    return { schemaVersion: 1, projects: {} };
  }
}

export function isTrusted(dir, commands, file = trustFile()) {
  return readTrust(file).projects[realpathSync(dir)]?.fingerprint === commandsFingerprint(dir, commands);
}

export function trustCommands(dir, commands, file = trustFile()) {
  const data = readTrust(file);
  data.projects[realpathSync(dir)] = { fingerprint: commandsFingerprint(dir, commands), commands: sorted(commands), at: new Date().toISOString() };
  mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(tmp, file);
}
