import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { pluginPath } from '../engine/lib/core.mjs';
import { resolveConfig } from '../engine/config.mjs';
import { plan, resolveConflict, WORKFLOWS, READ_ONLY_MODES, PRECEDENCE } from '../engine/router.mjs';
import { verifyProviders, loadRegistry, loadLock } from '../engine/providers.mjs';
import { createRun, transition, loadRun, checkTransition } from '../engine/state.mjs';
import { tempProject } from './helpers.mjs';

const approvedAll = {
  entries: ['hallmark', 'taste', 'impeccable', 'codex', 'gsap', 'motion', 'hyperframes', 'remotion'].map((id) => ({ id, availability: 'approved' })),
  problems: [],
};

test('precedence: higher level wins and ties escalate', () => {
  const result = resolveConflict([
    { level: 'external-skill', says: 'seções altas' },
    { level: 'profile', says: 'densidade informacional' },
  ]);
  assert.equal(result.winner.level, 'profile');
  assert.equal(resolveConflict([{ level: 'aesthetic' }, { level: 'security' }, { level: 'requirements' }]).winner.level, 'security');
  assert.equal(resolveConflict([{ level: 'requirements' }, { level: 'design-system' }]).winner.level, 'requirements');
  assert.equal(resolveConflict([{ level: 'profile', a: 1 }, { level: 'profile', b: 2 }]).escalate, true);
  assert.throws(() => resolveConflict([{ level: 'whim' }]));
  assert.deepEqual(PRECEDENCE.slice(0, 2), ['security', 'requirements']);
});

test('router: every stage points to a shipped skill', () => {
  for (const stages of Object.values(WORKFLOWS)) {
    for (const stage of stages) assert.ok(existsSync(pluginPath('skills', stage.skill, 'SKILL.md')), stage.skill);
  }
});

test('router: read modes never write code nor consume quota', () => {
  for (const mode of READ_ONLY_MODES) {
    const result = plan(resolveConfig({ schemaVersion: 1, profile: 'institutional', mode }), { report: approvedAll });
    assert.equal(result.readOnly, true);
    assert.ok(result.stages.every((s) => !s.writesCode && !s.consumesQuota), mode);
    assert.ok(result.stages.every((s) => s.id !== 'assets'), mode);
  }
});

test('router: create has 14 stages; only the assets stage consumes quota', () => {
  const result = plan(resolveConfig({ schemaVersion: 1, profile: 'saas', mode: 'create' }), { report: approvedAll });
  assert.equal(result.stages.length, 14);
  assert.deepEqual(result.stages.filter((s) => s.consumesQuota).map((s) => s.id), ['assets']);
  assert.deepEqual(result.blocked, []);
});

test('router: unreviewed providers block their stages; "none" disables without blocking', () => {
  const pending = { entries: approvedAll.entries.map((e) => (e.id === 'taste' ? { id: 'taste', availability: 'blocked', reason: 'pending-review' } : e)), problems: [] };
  const blocked = plan(resolveConfig({ schemaVersion: 1, profile: 'saas', mode: 'create' }), { report: pending });
  assert.deepEqual(blocked.blocked, [{ stage: 'conception', provider: 'taste', reason: 'pending-review' }]);
  const disabled = plan(resolveConfig({ schemaVersion: 1, profile: 'saas', mode: 'create', providers: { conception: 'none' } }), { report: pending });
  assert.deepEqual(disabled.blocked, []);
  assert.equal(disabled.stages.find((s) => s.id === 'conception').providerAvailability, 'disabled');
});

test('router: profile policies reach the stages they govern', () => {
  const gov = plan(resolveConfig({ schemaVersion: 1, profile: 'govtech', mode: 'create' }), { report: approvedAll });
  const by = (id) => gov.stages.find((s) => s.id === id).policies.join(' ');
  assert.match(by('structural-review'), /mesma estrutura/);
  assert.match(by('conception'), /Densidade informacional/);
  assert.match(by('motion'), /rolagem none/);
  assert.match(by('assets'), /Pessoas geradas: forbidden/);
  const landing = plan(resolveConfig({ schemaVersion: 1, profile: 'landing-page', mode: 'create' }), { report: approvedAll });
  assert.equal(landing.stages.find((s) => s.id === 'conception').policies.length, 0);
});

test('providers: shipped registry and lock agree; only Codex is approved, by decision', () => {
  const report = verifyProviders(loadRegistry(), loadLock());
  assert.deepEqual(report.problems, []);
  assert.deepEqual(report.entries.filter((e) => e.availability === 'approved').map((e) => e.id), ['codex']);
});

test('providers: an approved skill without pinned revision is flagged and blocked', () => {
  const registry = { schemaVersion: 1, providers: [{ id: 'taste', kind: 'skill', repository: 'https://github.com/a/b', skillName: 's', license: 'MIT', capabilities: ['c'], stages: ['s'], requirements: [], install: null }] };
  const lock = { schemaVersion: 1, providers: [{ id: 'taste', status: 'approved', revision: null, treeSha256: null, licenseReviewed: true, adapterVersion: '0.1.0', reviewedBy: 'x', reviewedAt: '2026-12-07' }] };
  const report = verifyProviders(registry, lock);
  assert.equal(report.entries[0].availability, 'blocked');
  assert.match(report.problems[0], /revision/);
});

test('state: forward chain, no going back, release approval needs a name', () => {
  const dir = tempProject();
  const config = resolveConfig({ schemaVersion: 1, profile: 'institutional', mode: 'create' });
  const run = createRun(dir, config);
  for (const to of ['discovery', 'researched', 'directed', 'planned', 'implemented', 'validating', 'ready_for_review']) {
    transition(dir, run.runId, to, { stage: to, skill: 'pwdev-creative-director' });
  }
  assert.throws(() => transition(dir, run.runId, 'planned'), /para trás/);
  assert.throws(() => transition(dir, run.runId, 'approved'), (e) => e.code === 3);
  const done = transition(dir, run.runId, 'approved', {}, { approvedBy: 'Paulo Soares' });
  assert.equal(done.status, 'approved');
  assert.equal(done.history.length, 9);
  assert.throws(() => transition(dir, run.runId, 'cancelled'), /não muda mais/);
});

test('state: correction cycles stop at the configured limit', () => {
  const dir = tempProject();
  const run = createRun(dir, resolveConfig({ schemaVersion: 1, profile: 'saas', mode: 'create' }));
  transition(dir, run.runId, 'implemented');
  for (let cycle = 1; cycle <= 4; cycle++) {
    transition(dir, run.runId, 'validating');
    const back = transition(dir, run.runId, 'implemented', { note: `ciclo ${cycle}` });
    assert.equal(back.correctionCycles, cycle);
  }
  transition(dir, run.runId, 'validating');
  assert.throws(() => transition(dir, run.runId, 'implemented'), (e) => e.code === 1 && /escale/.test(e.message));
});

test('state: read-only modes cannot reach implemented; blocked resumes where it stopped', () => {
  const dir = tempProject();
  const run = createRun(dir, resolveConfig({ schemaVersion: 1, profile: 'govtech', mode: 'audit' }));
  transition(dir, run.runId, 'discovery');
  assert.throws(() => transition(dir, run.runId, 'implemented'), /somente leitura/);
  transition(dir, run.runId, 'blocked', { note: 'cota do Codex' });
  assert.equal(loadRun(dir, run.runId).resumeTo, 'discovery');
  assert.throws(() => transition(dir, run.runId, 'researched'), /só retoma/);
  assert.equal(transition(dir, run.runId, 'discovery').status, 'discovery');
  assert.doesNotThrow(() => checkTransition(loadRun(dir, run.runId), 'validating'));
});

test('state: blocking again while blocked keeps the original resume point', () => {
  const dir = tempProject();
  const run = createRun(dir, resolveConfig({ schemaVersion: 1, profile: 'institutional', mode: 'create' }));
  transition(dir, run.runId, 'discovery');
  transition(dir, run.runId, 'blocked', { note: 'cota do Codex' });
  assert.equal(transition(dir, run.runId, 'blocked', { note: 'cota ainda esgotada' }).resumeTo, 'discovery');
  assert.equal(transition(dir, run.runId, 'discovery').status, 'discovery');
});
