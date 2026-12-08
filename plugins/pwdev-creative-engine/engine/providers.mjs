// External providers: registry (what may be used) and lock (what was reviewed). Never executes them.
import { CliError, EXIT, assertValid, pluginPath, readJson, readYaml } from './lib/core.mjs';

export function loadRegistry(path = pluginPath('providers', 'registry.yaml')) {
  return assertValid('provider-registry', readYaml(path), 'providers/registry.yaml');
}

export function loadLock(path = pluginPath('providers', 'skills.lock.json')) {
  return assertValid('skills-lock', readJson(path), 'providers/skills.lock.json');
}

// Returns one entry per provider with its effective availability:
//   approved  → may be used
//   blocked   → not reviewed (pending-review), rejected, or the lock is inconsistent
// A tool with versionPolicy "latest" (Codex) is approved without a pinned revision, by decision.
export function verifyProviders(registry = loadRegistry(), lock = loadLock()) {
  const problems = [];
  const lockById = new Map();
  for (const entry of lock.providers) {
    if (lockById.has(entry.id)) problems.push(`lock: id repetido ${entry.id}`);
    lockById.set(entry.id, entry);
  }
  const registryIds = new Set(registry.providers.map((p) => p.id));
  for (const id of lockById.keys()) if (!registryIds.has(id)) problems.push(`lock: ${id} não está no registro`);

  const entries = registry.providers.map((provider) => {
    const locked = lockById.get(provider.id);
    if (!locked) {
      problems.push(`registro: ${provider.id} não tem entrada no lock`);
      return { id: provider.id, kind: provider.kind, availability: 'blocked', reason: 'sem entrada no lock' };
    }
    if (locked.status !== 'approved') {
      return { id: provider.id, kind: provider.kind, availability: 'blocked', reason: locked.status };
    }
    const pinned = provider.versionPolicy === 'latest';
    const missing = [];
    if (!pinned && !locked.revision) missing.push('revision (SHA do commit)');
    if (!pinned && !locked.treeSha256) missing.push('treeSha256');
    if (!locked.licenseReviewed) missing.push('licenseReviewed');
    if (!locked.reviewedBy || !locked.reviewedAt) missing.push('reviewedBy/reviewedAt');
    if (missing.length) {
      problems.push(`lock: ${provider.id} está approved sem ${missing.join(', ')}`);
      return { id: provider.id, kind: provider.kind, availability: 'blocked', reason: `approved incompleto: ${missing.join(', ')}` };
    }
    return { id: provider.id, kind: provider.kind, availability: 'approved', revision: locked.revision ?? 'latest' };
  });
  return { entries, problems };
}

export function providerAvailability(id, report = verifyProviders()) {
  const entry = report.entries.find((e) => e.id === id);
  if (!entry) throw new CliError(`provedor desconhecido: ${id}`, EXIT.USAGE);
  return entry;
}
