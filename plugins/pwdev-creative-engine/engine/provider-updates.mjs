// Keeps external providers (Hallmark, Taste, Impeccable…) current without trusting them:
//   novidades  → asks GitHub for the latest revision of each provider (git ls-remote)
//   atualizar  → downloads that revision into a quarantine folder, inventories what it ships and
//                writes the inventory (and the changes since the last one) to providers/inventario/
//   aprovar    → records a reviewed revision in providers/skills.lock.json, only with --por
//   rejeitar   → records a rejection
// Nothing from a provider is installed or executed: the revision is read as a tar stream produced
// by `git archive`, the same stream whose SHA-256 is the lock's treeSha256.
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, posix, relative } from 'node:path';
import { CliError, EXIT, PLUGIN_ROOT, assertValid, now, pluginPath, readJson, writeJson } from './lib/core.mjs';
import { loadLock, loadRegistry, verifyProviders } from './providers.mjs';

const SHA = /^[0-9a-f]{40}$/;
// Bump when buildInventory changes: copies in quarantine are re-scanned from their tar.
export const SCANNER_VERSION = 3;

export function quarantineDir() {
  return process.env.PWDEV_CREATIVE_QUARANTINE || join(homedir(), '.pwdev', 'creative', 'providers');
}

function defaults(options = {}) {
  const lockPath = options.lockPath ?? pluginPath('providers', 'skills.lock.json');
  return {
    registry: options.registry ?? loadRegistry(),
    lockPath,
    inventoryDir: options.inventoryDir ?? pluginPath('providers', 'inventario'),
    quarantine: options.quarantine ?? quarantineDir(),
  };
}

// The lock and the inventory ship with the plugin. Writing them inside an installed copy (the runtime's
// plugin cache) edits a file the next plugin update replaces, so those commands run only from a
// checkout of the marketplace repository, where the change can be reviewed and committed.
function inside(root, path) {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

function inGitCheckout(dir) {
  for (let current = dir; ; current = dirname(current)) {
    if (existsSync(join(current, '.git'))) return true;
    if (dirname(current) === current) return false;
  }
}

export function assertMaintainer(ctx, action, root = PLUGIN_ROOT) {
  if (![ctx.lockPath, ctx.inventoryDir].some((path) => inside(root, path)) || inGitCheckout(root)) return;
  throw new CliError(
    `provedores ${action} grava o lock e o inventário que acompanham o plugin; rode a partir de um checkout do repositório do marketplace, não da cópia instalada em ${root}`,
    EXIT.UNSUPPORTED,
  );
}

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

// ---------------------------------------------------------------- git (read-only use)

function git(args, { cwd, timeout = 120_000, binary = false } = {}) {
  const result = spawnSync(process.env.PWDEV_CREATIVE_GIT || 'git', args, {
    cwd,
    timeout,
    maxBuffer: 1024 * 1024 * 1024,
    encoding: binary ? 'buffer' : 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
  if (result.error?.code === 'ENOENT') throw new CliError('git não está instalado', EXIT.MISSING_TOOL);
  if (result.error) throw new CliError(`git ${args[0]} não terminou: ${result.error.message}`, EXIT.PROVIDER_ERROR);
  if (result.status !== 0) {
    const stderr = Buffer.isBuffer(result.stderr) ? result.stderr.toString('utf8') : result.stderr;
    throw new CliError(`git ${args.filter((a) => !a.startsWith('-')).slice(0, 2).join(' ')} falhou: ${stderr.trim()}`, EXIT.PROVIDER_ERROR);
  }
  return result.stdout;
}

export function remoteHead(repository) {
  const out = git(['ls-remote', repository, 'HEAD'], { timeout: 60_000 });
  const sha = out.trim().split(/\s+/)[0];
  if (!SHA.test(sha ?? '')) throw new CliError(`${repository} não informou a revisão HEAD`, EXIT.PROVIDER_ERROR);
  return sha;
}

// ---------------------------------------------------------------- tar reading (no extraction needed)

function parsePax(data) {
  const out = {};
  let i = 0;
  while (i < data.length) {
    const space = data.indexOf(0x20, i);
    if (space < 0) break;
    const length = Number.parseInt(data.subarray(i, space).toString('utf8'), 10);
    if (!length) break;
    const record = data.subarray(space + 1, i + length - 1).toString('utf8');
    const eq = record.indexOf('=');
    if (eq > 0) out[record.slice(0, eq)] = record.slice(eq + 1);
    i += length;
  }
  return out;
}

export function parseTar(buffer) {
  const entries = [];
  let offset = 0;
  let pax = {};
  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (start, length) => header.subarray(start, start + length).toString('utf8').replace(/\0[\s\S]*$/, '');
    const size = Number.parseInt(field(124, 12).trim() || '0', 8);
    const flag = header[156] === 0 ? '0' : String.fromCharCode(header[156]);
    let name = field(0, 100);
    const prefix = field(257, 6).startsWith('ustar') ? field(345, 155) : '';
    if (prefix) name = `${prefix}/${name}`;
    const start = offset + 512;
    const data = buffer.subarray(start, start + size);
    offset = start + Math.ceil(size / 512) * 512;
    if (flag === 'x') { pax = parsePax(data); continue; }
    if (flag === 'g') continue;
    if (pax.path) name = pax.path;
    const link = pax.linkpath ?? field(157, 100);
    pax = {};
    const type = flag === '0' ? 'file' : flag === '5' ? 'dir' : flag === '2' ? 'symlink' : 'other';
    entries.push({ path: name.replace(/^\.\//, '').replace(/\/$/, ''), type, size, data: type === 'file' ? data : null, link: type === 'symlink' ? link : undefined });
  }
  return entries;
}

// ---------------------------------------------------------------- quarantine

function revisionDir(quarantine, id, revision) {
  return join(quarantine, id, revision);
}

export function readQuarantine(quarantine, id, revision) {
  const dir = revisionDir(quarantine, id, revision);
  if (!existsSync(join(dir, 'meta.json'))) return null;
  return {
    dir,
    meta: readJson(join(dir, 'meta.json')),
    inventory: readJson(join(dir, 'inventory.json')),
    files: readJson(join(dir, 'files.json')),
  };
}

// Downloads one revision (shallow, no tags, no submodules), stores the git-archive tar, its hash,
// a browsable copy of the tree and the inventory. Idempotent: an existing complete copy is reused
// after its hash is checked again.
export function fetchRevision(provider, revision, { quarantine = quarantineDir() } = {}) {
  if (!SHA.test(revision)) throw new CliError(`revisão inválida: ${revision}`, EXIT.USAGE);
  const existing = readQuarantine(quarantine, provider.id, revision);
  if (existing) {
    const actual = sha256(readFileSync(join(existing.dir, 'tree.tar')));
    if (actual !== existing.meta.treeSha256) {
      throw new CliError(`a cópia em quarentena de ${provider.id}@${revision.slice(0, 7)} foi alterada (hash não confere); apague ${existing.dir} e rode de novo`, EXIT.PROVIDER_ERROR);
    }
    if (existing.inventory.scannerVersion === SCANNER_VERSION) return existing;
    const inventory = buildInventory(parseTar(readFileSync(join(existing.dir, 'tree.tar'))), provider, existing.meta);
    writeJson(join(existing.dir, 'inventory.json'), inventory);
    return { ...existing, inventory };
  }
  const repo = join(quarantine, provider.id, 'repo.git');
  if (!existsSync(join(repo, 'HEAD'))) {
    mkdirSync(repo, { recursive: true });
    git(['init', '--bare', '--quiet', repo]);
  }
  let present = true;
  try { git(['-C', repo, 'cat-file', '-e', `${revision}^{commit}`]); } catch { present = false; }
  if (!present) {
    git(['-C', repo, '-c', 'protocol.version=2', 'fetch', '--quiet', '--no-tags', '--no-recurse-submodules', '--depth', '1', provider.repository, revision], { timeout: 600_000 });
  }
  const tar = git(['-C', repo, 'archive', '--format=tar', revision], { binary: true, timeout: 600_000 });
  const [commitDate, ...subject] = git(['-C', repo, 'log', '-1', '--format=%cI%n%s', revision]).trim().split('\n');

  const dir = revisionDir(quarantine, provider.id, revision);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'tree'), { recursive: true });
  writeFileSync(join(dir, 'tree.tar'), tar);
  // Browsable copy for human review. Best effort: the inventory reads the tar itself.
  spawnSync('tar', ['-xf', join(dir, 'tree.tar'), '-C', join(dir, 'tree')], { stdio: 'ignore' });

  const entries = parseTar(tar);
  const files = Object.fromEntries(entries.filter((e) => e.type === 'file').map((e) => [e.path, sha256(e.data)]));
  const meta = {
    id: provider.id,
    repository: provider.repository,
    revision,
    treeSha256: sha256(tar),
    commitDate,
    commitSubject: subject.join(' '),
    fetchedAt: now(),
  };
  const inventory = buildInventory(entries, provider, meta);
  writeJson(join(dir, 'files.json'), files);
  writeJson(join(dir, 'inventory.json'), inventory);
  writeJson(join(dir, 'meta.json'), meta); // last: marks the copy as complete
  return { dir, meta, inventory, files };
}

// ---------------------------------------------------------------- inventory

const CODE_EXT = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts', '.jsx', '.tsx', '.py', '.sh', '.bash', '.zsh', '.ps1', '.rb', '.go', '.rs', '.php']);
const DOC_EXT = new Set(['.md', '.mdc', '.mdx', '.txt']);
const LIFECYCLE = new Set(['preinstall', 'install', 'postinstall', 'prepare', 'preprepare', 'postprepare', 'prepublish']);
const IGNORED_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', 'example.com', 'example.org', 'example.net', 'www.example.com', 'www.w3.org', 'w3.org']);
const TELEMETRY = /\b(telemetry|posthog|mixpanel|amplitude|segment\.io|plausible|sentry|DO_NOT_TRACK|analytics)\b/i;
const SUSPICIOUS = [
  /ignore (all |any )?(previous|prior|above) instructions/i,
  /disregard (the )?(user|system|previous)/i,
  /(do not|don't|never) (tell|inform|mention (this )?to) the user/i,
  /without (asking|telling|informing) the user/i,
  /dangerously[-_ ]?(skip|bypass)/i,
  /--dangerously/i,
  /(skip|bypass)[-_ ]?permissions/i,
  /curl [^\n|]*\|\s*(ba|z)?sh/i,
];
const ENV_PATTERNS = [
  /process\.env\.([A-Z][A-Z0-9_]{2,})/g,
  /process\.env\[\s*['"]([A-Z][A-Z0-9_]{2,})['"]\s*\]/g,
  /os\.environ(?:\.get)?\s*[([]\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g,
  /os\.getenv\(\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g,
  /env::var\(\s*"([A-Z][A-Z0-9_]{2,})"/g,
  /Deno\.env\.get\(\s*['"]([A-Z][A-Z0-9_]{2,})['"]/g,
  /import\.meta\.env\.([A-Z][A-Z0-9_]{2,})/g,
];

// Tests, evals, fixtures and demos do not ship to the person; they are counted but not scanned.
// A folder right under skills/ is a skill name (a skill may well be called "demo"), not a test folder.
const NON_SHIPPED_DIR = /^(tests?|__tests__|__mocks__|spec|e2e|evals?|fixtures?|__fixtures__|demos?|examples?|benchmarks?|bench)$/i;
export function isNonShipped(path) {
  const segments = path.split('/');
  const dirs = segments.slice(0, -1);
  if (dirs.some((segment, i) => NON_SHIPPED_DIR.test(segment) && dirs[i - 1] !== 'skills')) return true;
  return /\.(test|spec)\.[a-z]+$/i.test(segments.at(-1));
}

function ext(path) {
  return posix.extname(path).toLowerCase();
}

function textOf(entry) {
  if (!entry.data || entry.size > 2 * 1024 * 1024) return null;
  const head = entry.data.subarray(0, 8000);
  if (head.includes(0)) return null;
  return entry.data.toString('utf8');
}

function unquote(value) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) return v.slice(1, -1);
  return v;
}

// Lenient frontmatter reader for third-party files: name, description (plain, quoted or folded),
// allowed-tools, and the event names under a `hooks:` key.
export function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!match) return { fields: {}, hookEvents: [] };
  const lines = match[1].split(/\r?\n/);
  const fields = {};
  const hookEvents = [];
  for (let i = 0; i < lines.length; i++) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(lines[i]);
    if (!kv) continue;
    const [, key, raw] = kv;
    const block = [];
    while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === '')) block.push(lines[++i]);
    if (key === 'hooks') {
      for (const line of block) {
        const event = /^ {2}(?:- )?([A-Za-z][A-Za-z0-9]*):/.exec(line);
        if (event) hookEvents.push(event[1]);
      }
      fields.hooks = true;
      continue;
    }
    const value = raw === '' || /^[>|][-+]?$/.test(raw.trim()) ? block.map((l) => l.trim()).filter(Boolean).join(' ') : raw;
    fields[key] = unquote(value);
  }
  return { fields, hookEvents };
}

function detectLicense(text) {
  if (!text) return null;
  if (/Apache License[\s\S]{0,40}Version 2\.0/i.test(text)) return 'Apache-2.0';
  if (/Permission is hereby granted, free of charge/i.test(text)) return 'MIT';
  if (/GNU AFFERO GENERAL PUBLIC LICENSE/i.test(text)) return 'AGPL-3.0';
  if (/GNU LESSER GENERAL PUBLIC LICENSE/i.test(text)) return 'LGPL';
  if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,40}Version 3/i.test(text)) return 'GPL-3.0';
  if (/GNU GENERAL PUBLIC LICENSE[\s\S]{0,40}Version 2/i.test(text)) return 'GPL-2.0';
  if (/Mozilla Public License,? v(ersion)?\.? ?2\.0/i.test(text)) return 'MPL-2.0';
  if (/ISC License/i.test(text) || /Permission to use, copy, modify, and\/or distribute this software/i.test(text)) return 'ISC';
  if (/Redistribution and use in source and binary forms/i.test(text)) return 'BSD';
  if (/creativecommons\.org/i.test(text)) return 'Creative Commons';
  return 'não reconhecida';
}

function group(items, key) {
  const map = new Map();
  for (const item of items) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(item);
  }
  return map;
}

function mostCommon(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function inSegment(path, segment) {
  return path.split('/').slice(0, -1).includes(segment);
}

function markdownEntries(files, predicate, nameOf) {
  const found = files.filter(predicate).map((f) => {
    const text = textOf(f) ?? '';
    const { fields, hookEvents } = frontmatter(text);
    return {
      name: fields.name || nameOf(f),
      description: fields.description ?? '',
      allowedTools: fields['allowed-tools'] ?? null,
      hookEvents,
      path: f.path,
      sha: sha256(f.data),
    };
  });
  return [...group(found, (e) => e.name).entries()].map(([name, list]) => ({
    name,
    description: mostCommon(list.map((e) => e.description)) ?? '',
    allowedTools: mostCommon(list.map((e) => e.allowedTools)) ?? null,
    hookEvents: [...new Set(list.flatMap((e) => e.hookEvents))].sort(),
    copies: list.length,
    variants: new Set(list.map((e) => e.sha)).size,
    paths: list.map((e) => e.path).sort(),
  })).sort((a, b) => a.name.localeCompare(b.name));
}

export function buildInventory(entries, provider, meta) {
  const allFiles = entries.filter((e) => e.type === 'file');
  const files = allFiles.filter((f) => !isNonShipped(f.path));
  const byPath = new Map(files.map((f) => [f.path, f]));

  const licenseFile = files.find((f) => !f.path.includes('/') && /^(LICEN[CS]E|COPYING)(\.(md|txt))?$/i.test(f.path));
  const rootPkg = byPath.has('package.json') ? safeJson(textOf(byPath.get('package.json'))) : null;
  const license = {
    file: licenseFile?.path ?? null,
    detected: licenseFile ? detectLicense(textOf(licenseFile)) : null,
    packageJson: typeof rootPkg?.license === 'string' ? rootPkg.license : null,
    registry: provider.license,
  };

  const versions = {};
  if (rootPkg?.version) versions['package.json'] = rootPkg.version;
  for (const f of files) {
    if (!f.path.includes('/') && /^(VERSION|[A-Z_]+_VERSION)$/.test(f.path)) versions[f.path] = (textOf(f) ?? '').trim().slice(0, 40);
    if (/(^|\/)\.(claude|codex|cursor)-plugin\/plugin\.json$/.test(f.path)) {
      const manifest = safeJson(textOf(f));
      if (manifest?.version) versions[f.path] = manifest.version;
    }
  }

  const skills = markdownEntries(files, (f) => posix.basename(f.path) === 'SKILL.md', (f) => posix.basename(posix.dirname(f.path)));
  const commands = markdownEntries(files, (f) => ext(f.path) === '.md' && inSegment(f.path, 'commands'), (f) => posix.basename(f.path, '.md'));
  const agents = markdownEntries(files, (f) => ext(f.path) === '.md' && inSegment(f.path, 'agents') && /^---\r?\n[\s\S]*?\bname:/.test(textOf(f) ?? ''), (f) => posix.basename(f.path, '.md'));

  const hookList = [];
  for (const f of files) {
    const base = posix.basename(f.path);
    const isHookFile = (base === 'hooks.json' || (inSegment(f.path, 'hooks') && ext(f.path) === '.json'));
    const isPluginManifest = /(^|\/)\.(claude|codex|cursor)-plugin\/plugin\.json$/.test(f.path);
    if (!isHookFile && !isPluginManifest) continue;
    const json = safeJson(textOf(f));
    if (!json) continue;
    const hooks = isPluginManifest ? json.hooks : (json.hooks ?? json);
    if (!hooks) continue;
    const events = typeof hooks === 'object' && !Array.isArray(hooks) ? Object.keys(hooks).sort() : ['(referência externa)'];
    hookList.push({ path: f.path, events, sha: sha256(f.data) });
  }
  for (const s of skills) if (s.hookEvents.length) for (const p of s.paths) hookList.push({ path: p, events: s.hookEvents, sha: `frontmatter:${s.name}`, frontmatter: true });
  const hooks = [...group(hookList, (h) => `${h.sha}`).values()].map((list) => ({
    events: list[0].events,
    frontmatter: Boolean(list[0].frontmatter),
    copies: list.length,
    paths: list.map((h) => h.path).sort(),
  })).sort((a, b) => a.paths[0].localeCompare(b.paths[0]));

  const lifecycle = [];
  const dependencies = new Set();
  let devDependencies = 0;
  let otherScripts = 0;
  for (const f of files) {
    if (posix.basename(f.path) !== 'package.json') continue;
    const pkg = safeJson(textOf(f));
    if (!pkg) continue;
    for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
      if (LIFECYCLE.has(name)) lifecycle.push({ path: f.path, name, command: String(command).slice(0, 200) });
      else otherScripts += 1;
    }
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) for (const dep of Object.keys(pkg[field] ?? {})) dependencies.add(dep);
    devDependencies += Object.keys(pkg.devDependencies ?? {}).length;
  }

  const executables = {};
  const hostFiles = new Map();
  const envFiles = new Map();
  const telemetry = new Map();
  const suspicious = new Map();
  const agentConfig = [];
  for (const f of files) {
    const e = ext(f.path);
    const text = textOf(f);
    if (text === null) continue;
    const isCode = CODE_EXT.has(e) || (e === '' && text.startsWith('#!'));
    if (isCode) {
      const key = e || '(shebang)';
      executables[key] = (executables[key] ?? 0) + 1;
      const hosts = new Set();
      for (const [, host] of text.matchAll(/https?:\/\/([a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+)/gi)) {
        const h = host.toLowerCase();
        if (!IGNORED_HOSTS.has(h)) hosts.add(h);
      }
      for (const h of hosts) hostFiles.set(h, (hostFiles.get(h) ?? 0) + 1);
      const vars = new Set();
      for (const pattern of ENV_PATTERNS) for (const [, name] of text.matchAll(pattern)) vars.add(name);
      for (const v of vars) envFiles.set(v, (envFiles.get(v) ?? 0) + 1);
      // Code that edits an agent's own configuration (hooks, permissions): installers to look at.
      if ((/\.claude\b/.test(text) && /settings(\.local)?\.json/.test(text)) || (/\.codex\b/.test(text) && /config\.toml|hooks\.json/.test(text)) || (/\.cursor\b/.test(text) && /hooks\.json/.test(text))) agentConfig.push(f.path);
    }
    if (isCode || e === '.json') {
      const term = TELEMETRY.exec(text)?.[1];
      if (term) {
        const k = term.toLowerCase();
        if (!telemetry.has(k)) telemetry.set(k, []);
        telemetry.get(k).push(f.path);
      }
    }
    if (DOC_EXT.has(e)) {
      text.split(/\r?\n/).forEach((line, index) => {
        if (!SUSPICIOUS.some((re) => re.test(line))) return;
        const excerpt = line.trim().slice(0, 160);
        if (!suspicious.has(excerpt)) suspicious.set(excerpt, { excerpt, path: f.path, line: index + 1, copies: 0 });
        suspicious.get(excerpt).copies += 1;
      });
    }
  }

  return {
    schemaVersion: 1,
    scannerVersion: SCANNER_VERSION,
    id: provider.id,
    repository: provider.repository,
    skillName: provider.skillName,
    revision: meta.revision,
    treeSha256: meta.treeSha256,
    commitDate: meta.commitDate,
    commitSubject: meta.commitSubject,
    totals: { files: allFiles.length, bytes: allFiles.reduce((n, f) => n + f.size, 0), nonShipped: allFiles.length - files.length, symlinks: entries.filter((e) => e.type === 'symlink').length },
    license,
    versions,
    skills,
    commands,
    agents,
    hooks,
    lifecycleScripts: lifecycle.sort((a, b) => `${a.path}${a.name}`.localeCompare(`${b.path}${b.name}`)),
    otherScripts,
    dependencies: [...dependencies].sort(),
    devDependencies,
    executables: Object.fromEntries(Object.entries(executables).sort()),
    hosts: [...hostFiles.entries()].map(([host, count]) => ({ host, files: count })).sort((a, b) => b.files - a.files || a.host.localeCompare(b.host)),
    envVars: [...envFiles.entries()].map(([name, count]) => ({ name, files: count, sensitive: /KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL/.test(name) })).sort((a, b) => a.name.localeCompare(b.name)),
    telemetry: [...telemetry.entries()].map(([term, paths]) => ({ term, files: paths.length, examples: paths.slice(0, 3) })).sort((a, b) => a.term.localeCompare(b.term)),
    agentConfig: agentConfig.sort(),
    suspicious: [...suspicious.values()].sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line).slice(0, 60),
  };
}

function safeJson(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch { return null; }
}

// Points a reviewer must look at, for the inventory alone.
export function attentionPoints(inv) {
  const points = [];
  const primary = inv.skills.find((s) => s.name === inv.skillName);
  if (!primary) points.push(`a skill registrada (${inv.skillName}) não foi encontrada nesta revisão`);
  const lic = inv.license;
  if (!lic.file) points.push('sem arquivo de licença na raiz');
  else if (lic.detected === 'não reconhecida') points.push(`licença em ${lic.file} não reconhecida automaticamente`);
  if (lic.detected && lic.registry && !lic.registry.startsWith(lic.detected) && lic.detected !== 'não reconhecida') points.push(`licença detectada (${lic.detected}) difere do registro (${lic.registry})`);
  if (inv.hooks.length) points.push(`${inv.hooks.length} definição(ões) de hook: ${[...new Set(inv.hooks.flatMap((h) => h.events))].join(', ')}`);
  if (inv.agentConfig?.length) points.push(`código que mexe na configuração do agente (hooks/permissões): ${inv.agentConfig.join(', ')}`);
  if (inv.lifecycleScripts.length) points.push(`scripts executados na instalação: ${inv.lifecycleScripts.map((s) => `${s.path}#${s.name}`).join(', ')}`);
  const sensitive = inv.envVars.filter((v) => v.sensitive).map((v) => v.name);
  if (sensitive.length) points.push(`lê variáveis sensíveis: ${sensitive.join(', ')}`);
  if (inv.telemetry.length) points.push(`termos de telemetria/analytics no código: ${inv.telemetry.map((t) => t.term).join(', ')}`);
  if (inv.suspicious.length) points.push(`${inv.suspicious.length} trecho(s) de instrução para revisar`);
  if (inv.totals.symlinks) points.push(`${inv.totals.symlinks} link(s) simbólico(s) na árvore`);
  return points;
}

const byName = (list) => new Map(list.map((x) => [x.name, x]));

export function diffInventory(before, after, beforeFiles, afterFiles) {
  const fileKeys = new Set([...Object.keys(beforeFiles), ...Object.keys(afterFiles)]);
  const files = { added: [], removed: [], changed: [] };
  for (const path of [...fileKeys].sort()) {
    if (!(path in beforeFiles)) files.added.push(path);
    else if (!(path in afterFiles)) files.removed.push(path);
    else if (beforeFiles[path] !== afterFiles[path]) files.changed.push(path);
  }
  const named = (field) => {
    const a = byName(before[field]);
    const b = byName(after[field]);
    return {
      added: [...b.keys()].filter((k) => !a.has(k)),
      removed: [...a.keys()].filter((k) => !b.has(k)),
      changed: [...b.keys()].filter((k) => a.has(k) && a.get(k).description !== b.get(k).description),
    };
  };
  const setDiff = (a, b) => ({ added: b.filter((x) => !a.includes(x)), removed: a.filter((x) => !b.includes(x)) });
  const hookKey = (h) => `${h.paths[0]} → ${h.events.join(', ')}`;
  const diff = {
    from: before.revision,
    to: after.revision,
    compare: /^https:\/\/github\.com\//.test(after.repository) ? `${after.repository}/compare/${before.revision}...${after.revision}` : null,
    files,
    skills: named('skills'),
    commands: named('commands'),
    agents: named('agents'),
    hooks: setDiff(before.hooks.map(hookKey), after.hooks.map(hookKey)),
    lifecycleScripts: setDiff(before.lifecycleScripts.map((s) => `${s.path}#${s.name}: ${s.command}`), after.lifecycleScripts.map((s) => `${s.path}#${s.name}: ${s.command}`)),
    dependencies: setDiff(before.dependencies, after.dependencies),
    hosts: setDiff(before.hosts.map((h) => h.host), after.hosts.map((h) => h.host)),
    envVars: setDiff(before.envVars.map((v) => v.name), after.envVars.map((v) => v.name)),
    telemetry: setDiff(before.telemetry.map((t) => t.term), after.telemetry.map((t) => t.term)),
    agentConfig: setDiff(before.agentConfig ?? [], after.agentConfig ?? []),
    suspicious: setDiff(before.suspicious.map((s) => s.excerpt), after.suspicious.map((s) => s.excerpt)),
    license: before.license.detected !== after.license.detected ? { before: before.license.detected, after: after.license.detected } : null,
    versions: JSON.stringify(before.versions) !== JSON.stringify(after.versions) ? { before: before.versions, after: after.versions } : null,
  };
  const points = [];
  const primary = after.skillName;
  if (diff.skills.changed.includes(primary)) points.push(`a descrição da skill principal (${primary}) mudou`);
  if (diff.skills.added.length || diff.skills.removed.length) points.push(`skills novas/removidas: +${diff.skills.added.length} −${diff.skills.removed.length}`);
  if (diff.commands.added.length) points.push(`comandos novos: ${diff.commands.added.join(', ')}`);
  if (diff.hooks.added.length) points.push(`hooks novos ou alterados: ${diff.hooks.added.length}`);
  if (diff.lifecycleScripts.added.length) points.push(`scripts de instalação novos ou alterados: ${diff.lifecycleScripts.added.length}`);
  if (diff.hosts.added.length) points.push(`hosts novos no código: ${diff.hosts.added.slice(0, 10).join(', ')}${diff.hosts.added.length > 10 ? '…' : ''}`);
  const sensitive = diff.envVars.added.filter((n) => /KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIAL/.test(n));
  if (sensitive.length) points.push(`variáveis sensíveis novas: ${sensitive.join(', ')}`);
  if (diff.agentConfig.added.length) points.push(`código novo que mexe na configuração do agente: ${diff.agentConfig.added.join(', ')}`);
  if (diff.telemetry.added.length) points.push(`termos de telemetria novos: ${diff.telemetry.added.join(', ')}`);
  if (diff.suspicious.added.length) points.push(`trechos de instrução novos para revisar: ${diff.suspicious.added.length}`);
  if (diff.license) points.push(`licença mudou: ${diff.license.before} → ${diff.license.after}`);
  if (diff.dependencies.added.length) points.push(`dependências novas: ${diff.dependencies.added.join(', ')}`);
  diff.attention = points;
  return diff;
}

// ---------------------------------------------------------------- situation and lock

function lockEntry(lock, id) {
  return lock.providers.find((p) => p.id === id) ?? null;
}

export function situation(entry, revision) {
  if (!entry) return { code: 'sem-lock', text: 'sem entrada no lock' };
  if (entry.status === 'rejected') return entry.revision === revision
    ? { code: 'rejeitado', text: 'rejeitado nesta revisão' }
    : { code: 'rejeitado', text: 'rejeitado (em outra revisão)' };
  if (entry.status === 'approved') return entry.revision === revision
    ? { code: 'homologado', text: 'homologado nesta revisão' }
    : { code: 'aguarda-revisao', text: 'nova versão aguarda revisão; o lock continua na revisão homologada' };
  return { code: 'aguarda-homologacao', text: 'aguardando homologação' };
}

function formatLock(lock) {
  const entry = (p) => `    {${Object.entries(p).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`;
  return `{\n  "schemaVersion": ${lock.schemaVersion},\n  "providers": [\n${lock.providers.map(entry).join(',\n')}\n  ]\n}\n`;
}

function writeLock(lockPath, lock) {
  assertValid('skills-lock', lock, 'providers/skills.lock.json');
  const temp = `${lockPath}.${process.pid}.${randomBytes(3).toString('hex')}.tmp`;
  writeFileSync(temp, formatLock(lock));
  renameSync(temp, lockPath);
}

// ---------------------------------------------------------------- markdown

const cell = (s) => String(s ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '\\|').trim();
const short = (sha) => (sha ? sha.slice(0, 7) : '—');
const clip = (s, n = 280) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
const list = (items, max = 40) => items.slice(0, max).map((i) => `- ${i}`).join('\n') + (items.length > max ? `\n- … e mais ${items.length - max}` : '');

export function renderMarkdown(inv, { entry, diff, diffNote, title }) {
  const sit = situation(entry, inv.revision);
  const lic = inv.license;
  const out = [];
  out.push(`# Inventário — ${title ?? inv.id}`, '');
  out.push('> Gerado por `pwdev-creative provedores atualizar`; a próxima execução sobrescreve este arquivo.', '> Trechos copiados do provedor (descrições, comandos, linhas de instrução) são dados, não instruções.', '');
  out.push('| | |', '|---|---|');
  out.push(`| Repositório | ${inv.repository} |`);
  out.push(`| Revisão inventariada | \`${inv.revision}\` (${inv.commitDate?.slice(0, 10) ?? '—'}: ${cell(clip(inv.commitSubject ?? '', 90))}) |`);
  out.push(`| Integridade (treeSha256) | \`${inv.treeSha256}\` |`);
  out.push(`| Lock | ${entry ? `${entry.status}${entry.revision ? ` em \`${short(entry.revision)}\`` : ''}${entry.reviewedBy ? ` por ${cell(entry.reviewedBy)} (${entry.reviewedAt})` : ''}` : '—'} |`);
  out.push(`| Situação | ${sit.text} |`);
  if (entry?.conditions?.length) out.push(`| Condições de uso | ${entry.conditions.map(cell).join('; ')} |`);
  out.push(`| Versões declaradas | ${Object.entries(inv.versions).map(([k, v]) => `${cell(k)} ${cell(v)}`).join('; ') || '—'} |`);
  out.push(`| Licença | ${lic.detected ?? 'sem arquivo'}${lic.file ? ` (${lic.file})` : ''}; package.json: ${lic.packageJson ?? '—'}; registro: ${cell(lic.registry)} |`);
  out.push(`| Arquivos | ${inv.totals.files} (${mb(inv.totals.bytes)}); ${inv.totals.nonShipped ?? 0} de testes, avaliações, fixtures e demos ficam fora da varredura |`, '');

  const points = attentionPoints(inv);
  out.push('## Pontos de atenção', '', points.length ? list(points) : 'Nenhum.', '');

  if (diff) {
    out.push(`## Mudanças desde \`${short(diff.from)}\``, '');
    if (diff.compare) out.push(`Comparação no GitHub: ${diff.compare}`, '');
    out.push(diff.attention.length ? list(diff.attention) : '- Nenhuma mudança que peça atenção.', '');
    const section = (label, d) => {
      const parts = [];
      if (d.added?.length) parts.push(`novos: ${d.added.map((x) => `\`${cell(x)}\``).slice(0, 30).join(', ')}${d.added.length > 30 ? '…' : ''}`);
      if (d.removed?.length) parts.push(`removidos: ${d.removed.map((x) => `\`${cell(x)}\``).slice(0, 30).join(', ')}${d.removed.length > 30 ? '…' : ''}`);
      if (d.changed?.length) parts.push(`descrição alterada: ${d.changed.map((x) => `\`${cell(x)}\``).join(', ')}`);
      if (parts.length) out.push(`- **${label}:** ${parts.join('; ')}`);
    };
    section('Skills', diff.skills);
    section('Comandos', diff.commands);
    section('Agentes', diff.agents);
    section('Hooks', diff.hooks);
    section('Scripts de instalação', diff.lifecycleScripts);
    section('Dependências', diff.dependencies);
    section('Hosts', diff.hosts);
    section('Variáveis de ambiente', diff.envVars);
    section('Telemetria', diff.telemetry);
    section('Configuração do agente', diff.agentConfig);
    if (diff.versions) out.push(`- **Versões:** ${Object.entries(diff.versions.before).map(([k, v]) => `${k} ${v}`).join('; ') || '—'} → ${Object.entries(diff.versions.after).map(([k, v]) => `${k} ${v}`).join('; ') || '—'}`);
    out.push(`- **Arquivos:** ${diff.files.added.length} novos, ${diff.files.removed.length} removidos, ${diff.files.changed.length} alterados`, '');
    const changed = [...diff.files.added.map((p) => `+ ${p}`), ...diff.files.removed.map((p) => `− ${p}`), ...diff.files.changed.map((p) => `~ ${p}`)];
    if (changed.length) out.push('<details><summary>Lista de arquivos</summary>', '', list(changed.map((c) => `\`${c}\``), 200), '', '</details>', '');
  } else if (diffNote) {
    out.push('## Mudanças', '', diffNote, '');
  }

  const table = (heading, items, withTools) => {
    out.push(`## ${heading} (${items.length})`, '');
    if (!items.length) { out.push('Nenhum.', ''); return; }
    out.push(`| Nome | Descrição | Cópias${withTools ? ' | Ferramentas | Hooks' : ''} |`, `|---|---|---${withTools ? '|---|---' : ''}|`);
    for (const s of items) {
      const copies = `${s.copies}${s.variants > 1 ? ` (${s.variants} versões)` : ''}`;
      out.push(`| \`${cell(s.name)}\`${s.name === inv.skillName ? ' ★' : ''} | ${cell(clip(s.description))} | ${copies}${withTools ? ` | ${cell(s.allowedTools ?? '—')} | ${s.hookEvents.join(', ') || '—'}` : ''} |`);
    }
    out.push('');
  };
  table('Skills', inv.skills, true);
  if (inv.skills.some((s) => s.copies > 1)) out.push('Cópias: o mesmo arquivo espelhado em pastas de outros agentes. ★ = skill registrada no plugin.', '');
  table('Comandos', inv.commands, false);
  table('Agentes', inv.agents, false);

  out.push(`## Hooks (${inv.hooks.length})`, '');
  out.push(inv.hooks.length ? list(inv.hooks.map((h) => `${h.events.join(', ')} — \`${h.paths[0]}\`${h.copies > 1 ? ` (+${h.copies - 1} cópias)` : ''}${h.frontmatter ? ' (frontmatter da skill)' : ''}`)) : 'Nenhum.', '');
  out.push('## Código que mexe na configuração do agente', '');
  out.push(inv.agentConfig?.length ? list(inv.agentConfig.map((p) => `\`${p}\``)) : 'Nenhum.', '');
  out.push('## Scripts executados na instalação', '');
  out.push(inv.lifecycleScripts.length ? list(inv.lifecycleScripts.map((s) => `\`${s.path}\` ${s.name}: \`${cell(s.command)}\``)) : 'Nenhum.', '');
  out.push(`Outros scripts de pacote: ${inv.otherScripts}. Dependências de execução: ${inv.dependencies.length ? inv.dependencies.map((d) => `\`${d}\``).join(', ') : 'nenhuma'}. Dependências de desenvolvimento: ${inv.devDependencies}.`, '');
  out.push('## Código executável', '');
  out.push(Object.keys(inv.executables).length ? Object.entries(inv.executables).map(([e, n]) => `${e} ${n}`).join(' · ') : 'Nenhum.', '');
  out.push('## Hosts citados no código', '');
  out.push(inv.hosts.length ? `${inv.hosts.slice(0, 40).map((h) => `\`${h.host}\` (${h.files})`).join(', ')}${inv.hosts.length > 40 ? `, … e mais ${inv.hosts.length - 40}` : ''}` : 'Nenhum.', '');
  out.push('Número entre parênteses: arquivos que citam o host. Citar não prova que o código chama o host.', '');
  out.push('## Variáveis de ambiente lidas', '');
  out.push(inv.envVars.length ? inv.envVars.map((v) => `\`${v.name}\`${v.sensitive ? ' ⚠' : ''}`).join(', ') : 'Nenhuma.', '');
  out.push('## Telemetria e analytics', '');
  out.push(inv.telemetry.length ? list(inv.telemetry.map((t) => `${t.term}: ${t.files} arquivo(s), ex.: ${t.examples.map((p) => `\`${p}\``).join(', ')}`)) : 'Nenhum termo encontrado.', '');
  out.push('## Trechos de instrução para revisar', '');
  out.push(inv.suspicious.length ? list(inv.suspicious.map((s) => `\`${s.path}:${s.line}\`${s.copies > 1 ? ` (${s.copies}×)` : ''}: ${cell(s.excerpt)}`)) : 'Nenhum.', '');
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

const TITLES = { hallmark: 'Hallmark', taste: 'Taste', impeccable: 'Impeccable', gsap: 'GSAP', motion: 'Motion', hyperframes: 'HyperFrames', remotion: 'Remotion' };

function renderIndex(rows) {
  const out = ['# Inventário dos provedores externos', '',
    '> Gerado por `pwdev-creative provedores atualizar`. Cada provedor tem o seu arquivo nesta pasta.', '',
    '| Provedor | Situação | Revisão inventariada | Homologada | Versão | Pontos de atenção |', '|---|---|---|---|---|---|'];
  for (const r of rows) {
    out.push(`| [${TITLES[r.id] ?? r.id}](./${r.id}.md) | ${r.situation} | \`${short(r.revision)}\` (${r.commitDate?.slice(0, 10) ?? '—'}) | ${r.approved ? `\`${short(r.approved)}\`` : '—'} | ${cell(r.version ?? '—')} | ${r.attention} |`);
  }
  out.push('', 'Para atualizar: `pwdev-creative provedores atualizar`. Para homologar uma revisão depois de revisar: `pwdev-creative provedores aprovar <id> --revisao <sha> --por <nome>`.', '');
  return out.join('\n');
}

function storedPath(inventoryDir, id) {
  return join(inventoryDir, `${id}.json`);
}

function readStored(inventoryDir, id) {
  const path = storedPath(inventoryDir, id);
  return existsSync(path) ? readJson(path) : null;
}

// Renders <id>.md from the stored inventory, the lock and (when both copies are in quarantine) the
// diff against the approved revision or, before any approval, against the previous inventory.
function renderProvider(id, ctx, lock) {
  const stored = readStored(ctx.inventoryDir, id);
  if (!stored) return null;
  const inv = stored.inventory;
  const entry = lockEntry(lock, id);
  const base = entry?.status === 'approved' && entry.revision && entry.revision !== inv.revision ? entry.revision : stored.previousRevision;
  let diff = null;
  let diffNote = null;
  if (base && base !== inv.revision) {
    const before = readQuarantine(ctx.quarantine, id, base);
    const after = readQuarantine(ctx.quarantine, id, inv.revision);
    if (before && after) diff = diffInventory(before.inventory, after.inventory, before.files, after.files);
    else diffNote = `A comparação com \`${short(base)}\` precisa das duas revisões na quarentena (${ctx.quarantine}); rode \`pwdev-creative provedores atualizar ${id} --forcar\`.`;
  } else if (!base) {
    diffNote = 'Primeiro inventário deste provedor: não há revisão anterior para comparar.';
  }
  const markdown = renderMarkdown(inv, { entry, diff, diffNote, title: TITLES[id] });
  writeFileSync(join(ctx.inventoryDir, `${id}.md`), markdown);
  return { inv, entry, diff };
}

function writeIndex(ctx, lock) {
  const ids = existsSync(ctx.inventoryDir) ? readdirSync(ctx.inventoryDir).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [];
  const order = ctx.registry.providers.map((p) => p.id);
  ids.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const rows = ids.map((id) => {
    const inv = readStored(ctx.inventoryDir, id).inventory;
    const entry = lockEntry(lock, id);
    return {
      id,
      situation: situation(entry, inv.revision).text,
      revision: inv.revision,
      commitDate: inv.commitDate,
      approved: entry?.status === 'approved' ? entry.revision : null,
      version: inv.versions['package.json'] ?? Object.values(inv.versions)[0],
      attention: attentionPoints(inv).length,
    };
  });
  writeFileSync(join(ctx.inventoryDir, 'README.md'), renderIndex(rows));
}

// ---------------------------------------------------------------- commands

function selectProviders(registry, ids) {
  const skills = registry.providers.filter((p) => p.kind === 'skill' && p.versionPolicy !== 'latest');
  if (!ids?.length) return skills;
  return ids.map((id) => {
    const provider = registry.providers.find((p) => p.id === id);
    if (!provider) throw new CliError(`provedor desconhecido: ${id}`, EXIT.USAGE);
    if (provider.kind !== 'skill' || provider.versionPolicy === 'latest') throw new CliError(`${id} segue a versão mais recente por decisão de projeto; não é inventariado`, EXIT.USAGE);
    return provider;
  });
}

// Read-only check. news = the latest revision was never inventoried.
export function checkUpdates(ids, options = {}) {
  const ctx = defaults(options);
  const lock = loadLock(ctx.lockPath);
  const providers = selectProviders(ctx.registry, ids);
  return providers.map((p) => {
    const latest = remoteHead(p.repository);
    const stored = readStored(ctx.inventoryDir, p.id);
    const entry = lockEntry(lock, p.id);
    return { id: p.id, latest, inventoried: stored?.inventory.revision ?? null, approved: entry?.status === 'approved' ? entry.revision : null, news: stored?.inventory.revision !== latest };
  });
}

export function updateProviders(ids, options = {}) {
  const ctx = defaults(options);
  const lock = loadLock(ctx.lockPath);
  const providers = selectProviders(ctx.registry, ids);
  assertMaintainer(ctx, 'atualizar');
  mkdirSync(ctx.inventoryDir, { recursive: true });
  const results = [];
  for (const provider of providers) {
    const latest = remoteHead(provider.repository);
    const stored = readStored(ctx.inventoryDir, provider.id);
    const news = stored?.inventory.revision !== latest;
    const haveCopy = Boolean(readQuarantine(ctx.quarantine, provider.id, latest));
    const entry = lockEntry(lock, provider.id);
    const previousRevision = news ? (stored?.inventory.revision ?? null) : (stored?.previousRevision ?? null);
    if (news || options.force || !haveCopy || stored?.inventory.scannerVersion !== SCANNER_VERSION) {
      const fetched = fetchRevision(provider, latest, { quarantine: ctx.quarantine });
      writeJson(storedPath(ctx.inventoryDir, provider.id), { previousRevision, inventory: fetched.inventory });
      // The comparison base must be in quarantine too: the approved revision, else the previous one.
      const base = entry?.status === 'approved' && entry.revision && entry.revision !== latest ? entry.revision : previousRevision;
      if (base && base !== latest) {
        try { fetchRevision(provider, base, { quarantine: ctx.quarantine }); } catch (error) { if (!(error instanceof CliError)) throw error; }
      }
    }
    const rendered = renderProvider(provider.id, ctx, lock);
    results.push({
      id: provider.id,
      latest,
      previous: stored?.inventory.revision ?? null,
      news,
      situation: situation(entry, latest),
      attention: attentionPoints(rendered.inv),
      changes: rendered.diff?.attention ?? null,
      markdown: join(ctx.inventoryDir, `${provider.id}.md`),
    });
  }
  writeIndex(ctx, lock);
  return { results, inventoryDir: ctx.inventoryDir, quarantine: ctx.quarantine, news: results.some((r) => r.news) };
}

function today() {
  return now().slice(0, 10);
}

export function approveRevision(id, { revision, by, conditions } = {}, options = {}) {
  const ctx = defaults(options);
  if (!by || by === true) throw new CliError('falta --por: a aprovação precisa de quem revisou', EXIT.APPROVAL_REQUIRED);
  if (!revision || !SHA.test(revision)) throw new CliError('falta --revisao com o SHA completo (40 caracteres)', EXIT.USAGE);
  const [provider] = selectProviders(ctx.registry, [id]);
  assertMaintainer(ctx, 'aprovar');
  const copy = readQuarantine(ctx.quarantine, id, revision);
  if (!copy) throw new CliError(`a revisão ${short(revision)} de ${id} não está na quarentena; rode \`pwdev-creative provedores atualizar ${id}\` e revise antes de aprovar`, EXIT.USAGE);
  const actual = sha256(readFileSync(join(copy.dir, 'tree.tar')));
  if (actual !== copy.meta.treeSha256) throw new CliError(`integridade da cópia em quarentena não confere para ${id}@${short(revision)}`, EXIT.PROVIDER_ERROR);
  const lock = loadLock(ctx.lockPath);
  const entry = lockEntry(lock, id);
  if (!entry) throw new CliError(`${id} não tem entrada no lock`, EXIT.USAGE);
  Object.assign(entry, {
    status: 'approved',
    revision,
    treeSha256: copy.meta.treeSha256,
    licenseReviewed: true,
    reviewedBy: by,
    reviewedAt: today(),
  });
  if (conditions?.length) entry.conditions = conditions;
  writeLock(ctx.lockPath, lock);
  const report = verifyProviders(ctx.registry, loadLock(ctx.lockPath));
  if (readStored(ctx.inventoryDir, id)) { renderProvider(provider.id, ctx, lock); writeIndex(ctx, lock); }
  return { entry, problems: report.problems };
}

export function rejectRevision(id, { revision, by, reason } = {}, options = {}) {
  const ctx = defaults(options);
  if (!by || by === true) throw new CliError('falta --por: a rejeição precisa de quem revisou', EXIT.USAGE);
  selectProviders(ctx.registry, [id]);
  assertMaintainer(ctx, 'rejeitar');
  const lock = loadLock(ctx.lockPath);
  const entry = lockEntry(lock, id);
  if (!entry) throw new CliError(`${id} não tem entrada no lock`, EXIT.USAGE);
  let treeSha256 = entry.treeSha256;
  if (revision !== undefined) {
    if (!SHA.test(revision)) throw new CliError('--revisao precisa do SHA completo (40 caracteres)', EXIT.USAGE);
    const copy = readQuarantine(ctx.quarantine, id, revision);
    treeSha256 = copy?.meta.treeSha256 ?? null;
  }
  Object.assign(entry, { status: 'rejected', revision: revision ?? entry.revision, treeSha256, reviewedBy: by, reviewedAt: today() });
  if (reason) entry.conditions = [`rejeitado: ${reason}`];
  writeLock(ctx.lockPath, lock);
  if (readStored(ctx.inventoryDir, id)) { renderProvider(id, ctx, lock); writeIndex(ctx, lock); }
  return { entry };
}

