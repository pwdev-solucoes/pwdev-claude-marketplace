import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pluginPath, readJson, readYaml } from '../engine/lib/core.mjs';
import { loadManifest, planAssets } from '../engine/assets.mjs';
import { tempProject } from './helpers.mjs';

const SKILLS = readdirSync(pluginPath('skills')).filter((name) => existsSync(pluginPath('skills', name, 'SKILL.md')));

function frontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, 'SKILL.md sem frontmatter');
  const name = /^name: (.+)$/m.exec(match[1])?.[1];
  const description = /^description: >\n((?: {2}.+\n?)+)/m.exec(`${match[1]}\n`)?.[1].replace(/\s+/g, ' ').trim();
  return { name, description, body: text.slice(match[0].length) };
}

test('three manifests agree on name, version and license', () => {
  const claude = readJson(pluginPath('.claude-plugin', 'plugin.json'));
  const codex = readJson(pluginPath('.codex-plugin', 'plugin.json'));
  const hermes = Object.fromEntries(readFileSync(pluginPath('.hermes-plugin', 'plugin.yaml'), 'utf8').split('\n').map((l) => /^(\w+): (.+)$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2]]));
  const pkg = readJson(pluginPath('package.json'));
  assert.equal(claude.name, 'pwdev-creative-engine');
  for (const other of [codex.name, hermes.name, pkg.name]) assert.equal(other, claude.name);
  for (const other of [codex.version, hermes.version, pkg.version]) assert.equal(other, claude.version);
  assert.equal(claude.license, 'Apache-2.0');
  assert.equal(codex.license, 'Apache-2.0');
  assert.equal(codex.skills, './skills/');
  for (const field of ['displayName', 'shortDescription', 'longDescription', 'defaultPrompt']) assert.ok(codex.interface[field], field);
  assert.equal(pkg.dependencies, undefined, 'the engine has no runtime dependencies');
});

test('eleven skills, each with a pwdev- name matching its folder, a description and a Codex interface', () => {
  assert.equal(SKILLS.length, 11);
  for (const dir of SKILLS) {
    const { name, description, body } = frontmatter(readFileSync(pluginPath('skills', dir, 'SKILL.md'), 'utf8'));
    assert.equal(name, dir);
    assert.match(name, /^pwdev-[a-z-]+$/);
    assert.ok(description && description.length > 120 && description.length < 1024, `${dir}: description`);
    assert.match(description, /^Use /, `${dir}: description starts with "Use"`);
    assert.match(description, /Não use/, `${dir}: says when not to use it`);
    for (const forbidden of ['CLAUDE.md', 'AGENTS.md']) assert.ok(!body.includes(forbidden), `${dir} names ${forbidden}; Hermes would drop it`);
    const openai = readFileSync(pluginPath('skills', dir, 'agents', 'openai.yaml'), 'utf8');
    assert.match(openai, /display_name:/);
    assert.ok(openai.includes(`$${dir}`), `${dir}: default prompt names the skill`);
  }
});

test('every plugin-relative path cited by skills, commands and references exists', () => {
  const files = [
    ...SKILLS.map((dir) => pluginPath('skills', dir, 'SKILL.md')),
    ...readdirSync(pluginPath('references')).filter((f) => f.endsWith('.md')).map((f) => pluginPath('references', f)),
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const [, rel] of text.matchAll(/<plugin-root>\/([A-Za-z0-9_./-]+[A-Za-z0-9_-])/g)) {
      if (rel.includes('<')) continue;
      assert.ok(existsSync(pluginPath(rel)), `${file} cites missing ${rel}`);
    }
  }
});

test('commands route to shipped skills only', () => {
  const commands = readdirSync(pluginPath('commands')).filter((f) => f.endsWith('.md'));
  assert.equal(commands.length, 9);
  for (const file of commands) {
    const text = readFileSync(pluginPath('commands', file), 'utf8');
    const skill = /skills\/(pwdev-[a-z-]+)\/SKILL\.md/.exec(text)?.[1];
    assert.ok(skill && SKILLS.includes(skill), `${file} routes to ${skill}`);
    assert.match(text, /^description: .+/m);
  }
});

test('the example asset plan and the provider registry are accepted', () => {
  const example = readJson(pluginPath('templates', 'asset-plan.example.json'));
  const manifest = planAssets(loadManifest(tempProject()), example.assets);
  assert.equal(manifest.assets.length, 3);
  assert.ok(manifest.assets.every((a) => a.status === 'planned'));
  assert.equal(readYaml(pluginPath('providers', 'registry.yaml')).providers.length, 8);
});

test('no skill body or reference mentions an OpenAI API route or an image cap', () => {
  for (const dir of SKILLS) {
    const body = readFileSync(pluginPath('skills', dir, 'SKILL.md'), 'utf8');
    assert.ok(!/OPENAI_API_KEY|maxGeneratedPerRun|codex_imagens_mes/.test(body), dir);
  }
  const config = readFileSync(pluginPath('schemas', 'config.schema.json'), 'utf8');
  assert.ok(!config.includes('maxGeneratedPerRun'));
  assert.ok(existsSync(join(pluginPath('docs', 'adr'), '0002-codex-motor-unico-de-imagem.md')));
});
