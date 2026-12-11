// Shared pieces: exit codes, errors, paths, JSON/YAML IO, clock and ids.
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseYaml } from './yaml.mjs';
import { formatErrors, validate } from './schema.mjs';

// Contract documented in references/exit-codes.md. Never reuse a number for another meaning.
export const EXIT = Object.freeze({
  OK: 0,
  CHECK_FAILED: 1, // a gate or check ran and failed
  USAGE: 2, // wrong arguments, invalid configuration or file
  APPROVAL_REQUIRED: 3, // an action needs a human approval that is not recorded
  PROVIDER_ERROR: 5, // Codex or an external provider failed, or produced nothing usable
  MISSING_TOOL: 6, // a required tool is not installed or not logged in
  UNSUPPORTED: 7, // feature disabled, version outdated or capability absent
});

export class CliError extends Error {
  constructor(message, code = EXIT.USAGE, details = undefined) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

export const PLUGIN_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function pluginPath(...parts) {
  return join(PLUGIN_ROOT, ...parts);
}

// Project-side layout. Everything the plugin writes lives under .pwdev/.
export function projectPaths(projectDir = process.cwd()) {
  const base = resolve(projectDir);
  const state = join(base, '.pwdev', 'creative');
  return {
    project: base,
    config: join(base, '.pwdev', 'creative.yaml'),
    state,
    runs: join(state, 'runs'),
    assetsDir: join(state, 'assets'),
    manifest: join(state, 'assets', 'manifest.json'),
    originals: join(state, 'assets', 'original'),
    prompts: join(state, 'assets', 'prompts'),
    ledger: join(state, 'ledger.jsonl'),
  };
}

export function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new CliError(`não foi possível ler o JSON ${path}: ${error.message}`, EXIT.USAGE);
  }
}

export function readYaml(path) {
  try {
    return parseYaml(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new CliError(`YAML inválido em ${path}: ${error.message}`, EXIT.USAGE);
  }
}

// Atomic write: a crash never leaves half a state file behind.
export function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const temp = `${path}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(temp, path);
}

export function appendJsonLine(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, `${JSON.stringify(value)}\n`);
}

const schemaCache = new Map();
export function loadSchema(name) {
  if (!schemaCache.has(name)) schemaCache.set(name, readJson(pluginPath('schemas', `${name}.schema.json`)));
  return schemaCache.get(name);
}

export function assertValid(schemaName, value, label) {
  const errors = validate(loadSchema(schemaName), value);
  if (errors.length) throw new CliError(`${label} não segue o schema ${schemaName}:\n${formatErrors(errors)}`, EXIT.USAGE, errors);
  return value;
}

export function now() {
  return process.env.PWDEV_CREATIVE_NOW ?? new Date().toISOString();
}

export function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

export function newId(prefix) {
  const stamp = now().replace(/[-:TZ.]/g, '').slice(0, 14);
  return `${prefix}-${stamp}-${randomBytes(2).toString('hex')}`;
}

export function ensureDir(path) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
  return path;
}
