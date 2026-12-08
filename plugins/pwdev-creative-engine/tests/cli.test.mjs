import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { main, parseArgs } from '../engine/cli.mjs';
import { loadManifest, planAssets, saveManifest } from '../engine/assets.mjs';
import { doctor, imageFeatureState, compareVersions } from '../engine/doctor.mjs';
import { pluginPath } from '../engine/lib/core.mjs';
import { FAKE_CODEX, HERO, MINIMAL_CONFIG, fakeNpm, tempProject } from './helpers.mjs';

async function cli(argv) {
  const out = [];
  const err = [];
  const code = await main(argv, { out: (s) => out.push(s), err: (s) => err.push(s) });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

test('args: flags with values, booleans and --key=value', () => {
  assert.deepEqual(parseArgs(['imagem', 'gerar', '--ativo', 'x', '--json', '--variacoes=2']), {
    positional: ['imagem', 'gerar'], flags: { ativo: 'x', json: true, variacoes: '2' },
  });
});

test('args: switches never swallow the next positional', () => {
  assert.deepEqual(parseArgs(['provedores', 'atualizar', '--forcar', 'hallmark']), {
    positional: ['provedores', 'atualizar', 'hallmark'], flags: { forcar: true },
  });
  assert.deepEqual(parseArgs(['--json', 'doctor', '--sem-codex', '--projeto', '/tmp/x']), {
    positional: ['doctor'], flags: { json: true, 'sem-codex': true, projeto: '/tmp/x' },
  });
});

test('cli: help, unknown command and JSON errors', async () => {
  assert.ok((await cli([])).out.startsWith(`pwdev-creative ${JSON.parse(readFileSync(pluginPath('package.json'), 'utf8')).version}`));
  const unknown = await cli(['voar']);
  assert.equal(unknown.code, 2);
  const missing = await cli(['config', 'validar', '--projeto', tempProject(), '--json']);
  assert.equal(missing.code, 2);
  assert.equal(JSON.parse(missing.out).code, 2);
});

test('cli: config iniciar, plano, run and image flow end to end', async () => {
  const dir = tempProject();
  assert.equal((await cli(['config', 'iniciar', '--perfil', 'healthtech', '--modo', 'create', '--projeto', dir])).code, 0);
  assert.equal((await cli(['config', 'iniciar', '--perfil', 'healthtech', '--modo', 'create', '--projeto', dir])).code, 2);
  const planned = await cli(['plano', '--projeto', dir, '--json']);
  assert.equal(JSON.parse(planned.out).profile, 'healthtech');

  const run = JSON.parse((await cli(['run', 'criar', '--projeto', dir, '--json'])).out);
  const moved = await cli(['run', 'transicao', run.runId, 'discovery', '--etapa', 'discovery', '--skill', 'pwdev-website-prd', '--projeto', dir]);
  assert.equal(moved.code, 0);
  assert.match(moved.out, /initialized → discovery/);

  writeFileSync(join(dir, 'plano.json'), JSON.stringify({ assets: [HERO] }));
  assert.equal((await cli(['imagem', 'planejar', '--arquivo', 'plano.json', '--projeto', dir])).code, 0);
  assert.equal((await cli(['imagem', 'aprovar', '--projeto', dir])).code, 3);
  assert.equal((await cli(['imagem', 'aprovar', '--por', 'Paulo Soares', '--projeto', dir])).code, 0);
  assert.match((await cli(['imagem', 'prompt', '--ativo', 'home-hero', '--projeto', dir])).out, /\$imagegen/);

  process.env.PWDEV_CREATIVE_CODEX = FAKE_CODEX;
  try {
    const generated = await cli(['imagem', 'gerar', '--ativo', 'home-hero', '--variacoes', '2', '--projeto', dir, '--json']);
    assert.equal(generated.code, 0, generated.err);
    assert.equal(JSON.parse(generated.out).results.length, 2);
  } finally {
    delete process.env.PWDEV_CREATIVE_CODEX;
  }
  assert.equal((await cli(['imagem', 'conferir', '--projeto', dir])).code, 0);
});

test('cli: runs as an executable script with exit codes', () => {
  const result = spawnSync(process.execPath, [pluginPath('engine', 'cli.mjs'), 'plano', '--projeto', tempProject()], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /configuração ausente/);
});

test('doctor: feature parsing and version comparison', () => {
  assert.equal(imageFeatureState('image_generation  stable  true'), 'enabled');
  assert.equal(imageFeatureState('image_generation  experimental  false'), 'disabled');
  assert.equal(imageFeatureState('image_generation'), 'unknown');
  assert.equal(imageFeatureState('web_search true'), 'absent');
  assert.ok(compareVersions('0.199.9', '0.200.0') < 0);
  assert.equal(compareVersions('1.2.3', '1.2.3'), 0);
});

test('doctor: latest Codex passes; outdated is 7; logged out is 6; audit-only does not need Codex', () => {
  const dir = tempProject(MINIMAL_CONFIG);
  const run = (env, npmVersion, needCodex = true) => {
    const saved = { ...process.env };
    Object.assign(process.env, env);
    try {
      return doctor({ projectDir: dir, codexBin: FAKE_CODEX, npmBin: fakeNpm(dir, npmVersion), needCodex });
    } finally {
      for (const key of Object.keys(env)) if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
    }
  };
  const ok = run({ FAKE_CODEX_VERSION: '0.200.0' }, '0.200.0');
  assert.equal(ok.checks.find((c) => c.id === 'codex-version').status, 'ok');
  assert.ok(ok.code === 0, JSON.stringify(ok.checks));
  assert.equal(run({ FAKE_CODEX_VERSION: '0.199.0' }, '0.200.0').code, 7);
  assert.equal(run({ FAKE_CODEX_LOGIN: 'out' }, '0.200.0').code, 6);
  assert.equal(run({ FAKE_CODEX_VERSION: '0.199.0' }, '0.200.0', false).code, 0);
  const offline = run({}, null);
  assert.equal(offline.checks.find((c) => c.id === 'codex-version').status, 'warn');
});

test('imagem conferir lists stale approvals with one combined renew command', async () => {
  const dir = tempProject();
  const manifest = planAssets(loadManifest(dir), [
    { ...HERO, id: 'a', status: 'final', alt: '' },
    { ...HERO, id: 'b', subject: 'Outra cena', status: 'chosen', alt: '' },
  ]);
  manifest.approvals.push({ stage: 'assets', by: 'Antiga', at: '2026-12-01T00:00:00Z', assetIds: ['a', 'b'] });
  saveManifest(dir, manifest);
  const { code, out } = await cli(['imagem', 'conferir', '--projeto', dir]);
  assert.equal(code, 1);
  assert.match(out, /a: aprovação anterior à 0\.3\.1/);
  assert.match(out, /imagem aprovar --por <nome> --ativos a,b$/);
});
