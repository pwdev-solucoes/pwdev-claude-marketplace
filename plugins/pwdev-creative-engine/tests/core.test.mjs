import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { parseYaml, YamlError } from '../engine/lib/yaml.mjs';
import { validate } from '../engine/lib/schema.mjs';
import { inspectPng, solidPng, PngError } from '../engine/lib/png.mjs';
import { pluginPath, readYaml, loadSchema } from '../engine/lib/core.mjs';
import { resolveConfig, loadProfile, PROFILES } from '../engine/config.mjs';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('yaml: maps, lists, inline lists, scalars and comments', () => {
  const value = parseYaml(`
# comment
schemaVersion: 1
name: "quoted # not a comment"
plain: texto com espaço # comentário
flag: true
nothing: ~
ratio: 0.5
list: [320, 'a b', x]
nested:
  child: valor
items:
  - id: one
    tags: [a, b]
  - id: two
  - solto
compact:
- a
- b
url: https://github.com/x/y
`);
  assert.deepEqual(value, {
    schemaVersion: 1,
    name: 'quoted # not a comment',
    plain: 'texto com espaço',
    flag: true,
    nothing: null,
    ratio: 0.5,
    list: [320, 'a b', 'x'],
    nested: { child: 'valor' },
    items: [{ id: 'one', tags: ['a', 'b'] }, { id: 'two' }, 'solto'],
    compact: ['a', 'b'],
    url: 'https://github.com/x/y',
  });
});

test('yaml: rejects what the subset does not support, with the line', () => {
  assert.throws(() => parseYaml('a: &anchor 1'), YamlError);
  assert.throws(() => parseYaml('a: {b: 1}'), /linha 1/);
  assert.throws(() => parseYaml('a: 1\na: 2'), /chave repetida/);
  assert.throws(() => parseYaml('a:\n\t- x'), /tabulação/);
  assert.throws(() => parseYaml('a: 1\n    b: 2'), /indentação/);
  assert.throws(() => parseYaml('a: |\n  texto'), /não aceito/);
});

test('schema: types, enums, required, additionalProperties, refs and patterns', () => {
  const schema = {
    type: 'object', required: ['id'], additionalProperties: false,
    properties: { id: { $ref: '#/$defs/id' }, n: { type: 'integer', minimum: 1 }, list: { type: 'array', uniqueItems: true, items: { enum: ['a', 'b'] } } },
    $defs: { id: { type: 'string', pattern: '^[a-z]+$' } },
  };
  assert.deepEqual(validate(schema, { id: 'abc', n: 2, list: ['a'] }), []);
  const errors = validate(schema, { id: 'A1', n: 0, list: ['a', 'a', 'c'], extra: 1 });
  const paths = errors.map((e) => e.path).sort();
  assert.deepEqual(paths, ['/extra', '/id', '/list', '/list/2', '/n']);
  assert.equal(validate(schema, {})[0].path, '/id');
});

test('png: inspects size and alpha, rejects truncated and foreign files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'png-'));
  const good = join(dir, 'a.png');
  writeFileSync(good, solidPng(32, 16));
  assert.deepEqual({ ...inspectPng(good), bytes: 0 }, { width: 32, height: 16, bitDepth: 8, colorType: 6, hasAlpha: true, bytes: 0 });
  const cut = join(dir, 'cut.png');
  writeFileSync(cut, solidPng(32, 16).subarray(0, 50));
  assert.throws(() => inspectPng(cut), PngError);
  const text = join(dir, 'b.png');
  writeFileSync(text, 'hello world, not an image at all.....');
  assert.throws(() => inspectPng(text), /não é um arquivo PNG/);
});

test('config: every shipped schema is valid JSON and every profile validates', () => {
  for (const file of readdirSync(pluginPath('schemas'))) loadSchema(file.replace('.schema.json', ''));
  for (const id of PROFILES) assert.equal(loadProfile(id).id, id);
});

test('config: the template is valid and defaults fill omitted fields', () => {
  const template = readYaml(pluginPath('templates', 'creative.yaml'));
  const config = resolveConfig(template);
  assert.equal(config.assets.imageEngine, 'codex-image');
  const minimal = resolveConfig({ schemaVersion: 1, profile: 'govtech', mode: 'audit' });
  assert.deepEqual(minimal.quality.viewports, [320, 390, 768, 1024, 1440]);
  assert.equal(minimal.profileData.motion.scroll, 'none');
  assert.equal(minimal.assets.codexVersion, 'latest');
});

test('config: invalid configurations are rejected', () => {
  const base = { schemaVersion: 1, profile: 'saas', mode: 'create' };
  const invalid = [
    { ...base, schemaVersion: 2 },
    { ...base, profile: 'banking' },
    { ...base, mode: 'deploy' },
    { ...base, unknown: true },
    { ...base, permissions: { deployment: true } },
    { ...base, quality: { maxCorrectionCycles: 5 } },
    { ...base, assets: { imageEngine: 'openai-api' } },
    { ...base, assets: { maxGeneratedPerRun: 10 } },
    { schemaVersion: 1, profile: 'saas' },
  ];
  for (const raw of invalid) assert.throws(() => resolveConfig(raw), (error) => error.code === 2, JSON.stringify(raw));
});
