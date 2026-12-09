// Asset manifest: plan, per-stage approval, versions, choice and lint. Ledger of generations.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { CliError, EXIT, appendJsonLine, assertValid, now, projectPaths, readJson, writeJson } from './lib/core.mjs';

export function emptyManifest() {
  return { schemaVersion: 1, approvals: [], assets: [] };
}

export function loadManifest(projectDir) {
  const { manifest } = projectPaths(projectDir);
  if (!existsSync(manifest)) return emptyManifest();
  return assertValid('asset-manifest', readJson(manifest), 'manifesto de ativos');
}

export function saveManifest(projectDir, manifest) {
  assertValid('asset-manifest', manifest, 'manifesto de ativos');
  writeJson(projectPaths(projectDir).manifest, manifest);
  return manifest;
}

export function findAsset(manifest, id) {
  const asset = manifest.assets.find((a) => a.id === id);
  if (!asset) throw new CliError(`ativo não está no manifesto: ${id}`, EXIT.USAGE);
  return asset;
}

// gpt-image-2 size constraints, as documented by the Codex imagegen skill.
export function checkSize(size) {
  const match = /^([0-9]+)x([0-9]+)$/.exec(size ?? '');
  if (!match) return { ok: false, reason: 'tamanho ausente ou fora do formato LxA' };
  const width = Number(match[1]);
  const height = Number(match[2]);
  const problems = [];
  if (Math.max(width, height) > 3840) problems.push('borda maior que 3840 px');
  if (width % 16 || height % 16) problems.push('lados precisam ser múltiplos de 16');
  if (Math.max(width, height) / Math.min(width, height) > 3) problems.push('proporção acima de 3:1');
  const pixels = width * height;
  if (pixels < 655360 || pixels > 8294400) problems.push('total de pixels fora de 655.360 a 8.294.400');
  return problems.length ? { ok: false, reason: problems.join('; '), width, height } : { ok: true, width, height };
}

// Merges a plan (list of assets) into the manifest. Existing generated versions are never dropped.
export function planAssets(manifest, planned) {
  if (!Array.isArray(planned) || planned.length === 0) throw new CliError('o plano precisa ser uma lista com pelo menos um ativo', EXIT.USAGE);
  const next = structuredClone(manifest);
  for (const item of planned) {
    const existing = next.assets.find((a) => a.id === item.id);
    if (existing) {
      if (existing.status === 'final') throw new CliError(`o ativo ${item.id} já é final; crie outro id para uma nova versão`, EXIT.USAGE);
      Object.assign(existing, { ...item, versions: existing.versions ?? [], status: existing.status });
    } else {
      next.assets.push({ status: 'planned', versions: [], chosen: null, ...item });
    }
  }
  for (const asset of next.assets) {
    if (asset.source === 'generated') {
      asset.aiGenerated = true;
      const size = checkSize(asset.size);
      if (!size.ok) throw new CliError(`ativo ${asset.id}: ${size.reason}`, EXIT.USAGE);
      if (!asset.subject) throw new CliError(`ativo ${asset.id}: falta o assunto aprovado (subject)`, EXIT.USAGE);
      for (const field of ['subject', 'invariants']) {
        const value = asset[field];
        if (value == null) continue;
        if (typeof value !== 'string' || /<<<|>>>/.test(value)) {
          throw new CliError(`ativo ${asset.id}: ${field} precisa ser texto sem os delimitadores <<< e >>>, que cercam os dados no prompt do Codex`, EXIT.USAGE);
        }
      }
    }
  }
  return next;
}

export function approve(manifest, { stage = 'assets', by, assetIds }) {
  if (!by) throw new CliError('a aprovação exige o nome de quem aprovou (--por)', EXIT.APPROVAL_REQUIRED);
  const generated = manifest.assets.filter((a) => a.source === 'generated' && a.status !== 'final').map((a) => a.id);
  const ids = assetIds?.length ? assetIds : generated;
  if (ids.length === 0) throw new CliError('não há ativos gerados pendentes para aprovar', EXIT.USAGE);
  for (const id of ids) findAsset(manifest, id);
  const next = structuredClone(manifest);
  const fingerprints = Object.fromEntries(ids.map((id) => [id, assetFingerprint(findAsset(next, id))]));
  next.approvals.push({ stage, by, at: now(), assetIds: ids, fingerprints });
  return next;
}

// What the person approved: the fields that shape the image. Re-planning any of them voids the approval.
export function assetFingerprint(asset) {
  const planned = {
    role: asset.role ?? null,
    subject: asset.subject ?? null,
    size: asset.size ?? null,
    background: asset.background ?? 'opaque',
    invariants: asset.invariants ?? null,
    references: (asset.references ?? []).map((ref) => ({ file: ref.file, role: ref.role, sha256: ref.sha256 ?? null })),
  };
  return createHash('sha256').update(JSON.stringify(planned)).digest('hex');
}

// Why an asset is or is not approved. Approvals recorded before fingerprints existed (0.3.0) do not
// count: the plan must be shown and approved again. The reason comes from the latest approval of the asset.
//   approved — an approval carries the current plan fingerprint
//   never    — no approval names the asset
//   legacy   — the latest approval has no fingerprint (recorded before 0.3.1)
//   changed  — the plan changed after the latest approval
export function approvalStatus(manifest, assetId) {
  const asset = manifest.assets.find((a) => a.id === assetId);
  if (!asset) return { approved: false, reason: 'never' };
  const current = assetFingerprint(asset);
  const mine = manifest.approvals.filter((approval) => approval.assetIds.includes(assetId));
  if (mine.some((approval) => approval.fingerprints?.[assetId] === current)) return { approved: true, reason: 'approved' };
  if (mine.length === 0) return { approved: false, reason: 'never' };
  return { approved: false, reason: mine.at(-1).fingerprints?.[assetId] ? 'changed' : 'legacy' };
}

export function isApproved(manifest, assetId) {
  return approvalStatus(manifest, assetId).approved;
}

const RENEW = (id) => `imagem aprovar --por <nome> --ativos ${id}`;
const APPROVAL_PROBLEM = {
  never: (id) => `${id}: ativo gerado sem aprovação registrada; mostre o plano e registre o "sim" com: ${RENEW(id)}`,
  legacy: (id) => `${id}: aprovação anterior à 0.3.1, sem impressão digital do plano; confirme o plano com quem aprova e renove com: ${RENEW(id)}`,
  changed: (id) => `${id}: o plano mudou depois da aprovação (assunto, tamanho, fundo, papel, invariantes ou referências); mostre o plano novo e renove com: ${RENEW(id)}`,
};

export function approvalProblem(manifest, assetId) {
  const { approved, reason } = approvalStatus(manifest, assetId);
  return approved ? null : APPROVAL_PROBLEM[reason](assetId);
}

export function nextVariation(asset) {
  return (asset.versions ?? []).reduce((max, v) => Math.max(max, v.variation), 0) + 1;
}

export function choose(manifest, assetId, file) {
  const next = structuredClone(manifest);
  const asset = findAsset(next, assetId);
  if (!(asset.versions ?? []).some((v) => v.file === file)) throw new CliError(`versão não encontrada para ${assetId}: ${file}`, EXIT.USAGE);
  asset.chosen = file;
  if (asset.status !== 'final') asset.status = 'chosen';
  return next;
}

// Cross-field rules the JSON Schema cannot express. Used by the assets gate (Q14) and by `imagem conferir`.
export function lintManifest(manifest) {
  const problems = [];
  for (const asset of manifest.assets) {
    if (['provided', 'stock'].includes(asset.source)) {
      if (!asset.license) problems.push(`${asset.id}: ativo ${asset.source} sem licença registrada`);
      if (asset.source === 'stock' && !asset.sourceUrl) problems.push(`${asset.id}: ativo de banco sem URL de origem`);
    }
    if (asset.source === 'generated') {
      if (asset.aiGenerated !== true) problems.push(`${asset.id}: ativo gerado sem aiGenerated: true`);
      if (['chosen', 'final'].includes(asset.status)) {
        const problem = approvalProblem(manifest, asset.id);
        if (problem) problems.push(problem);
      }
    }
    if (asset.chosen && !(asset.versions ?? []).some((v) => v.file === asset.chosen)) problems.push(`${asset.id}: chosen aponta para versão inexistente`);
    if (['chosen', 'final'].includes(asset.status) && asset.alt === undefined) problems.push(`${asset.id}: falta texto alternativo (use "" só para decorativos)`);
  }
  return problems;
}

export function recordLedger(projectDir, entry) {
  appendJsonLine(projectPaths(projectDir).ledger, { at: now(), ...entry });
}
