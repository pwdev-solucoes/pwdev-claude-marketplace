import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const cli = fileURLToPath(new URL('../packages/cli/motion.ts', import.meta.url));
test('validates a 900-frame timeline and requires a current storyboard approval', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'motion-'));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {cwd, encoding: 'utf8'});
  const ok = (...args) => {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    return JSON.parse(result.stdout);
  };
  try {
    ok('init', '--profile', 'product');
    writeFileSync(join(cwd, 'BRIEF.md'), '# Brief');
    writeFileSync(join(cwd, 'SCRIPT.md'), '# Script');
    ok('plan', '--brief', 'BRIEF.md');
    const board = {schemaVersion: 1, fps: 30, durationFrames: 900, scenes: [
      {id: 'hook', startFrame: 0, durationFrames: 120, intent: 'Hook', text: 'Olá', assets: []},
      {id: 'end', startFrame: 119, durationFrames: 780, intent: 'End', text: 'Fim', assets: []}
    ]};
    const writeBoard = () => writeFileSync(join(cwd, 'STORYBOARD.json'), JSON.stringify(board));
    writeBoard();
    assert.equal(run('storyboard').status, 2);
    board.scenes[1].startFrame = 120;
    writeBoard();
    const {hash} = ok('storyboard');
    assert.equal(run('approve', 'storyboard', '--artifact-hash', '0'.repeat(64)).status, 5);
    ok('approve', 'storyboard', '--artifact-hash', hash);
    assert.equal(ok('resume').stage, 'STORYBOARDED');
    writeFileSync(join(cwd, 'SCRIPT.md'), '# Revision');
    assert.equal(ok('resume').stage, 'DRAFT');
    assert.equal(run('animatic').status, 5);
  } finally {
    rmSync(cwd, {recursive: true, force: true});
  }
});

test('requires QA and fresh human approval for each preview revision', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'motion-preview-'));
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {cwd, encoding: 'utf8'});
  function setup(source) {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], {cwd, encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  const stateModule = new URL('../packages/core/state.ts', import.meta.url).href;
  const state = "import { State } from " + JSON.stringify(stateModule) + "; const state = new State(); ";
  try {
    assert.equal(run('init').status, 0);
    const previewHash = setup(state + `
      import {writeFileSync} from 'node:fs';
      for (const stage of ['BRIEFED','STORYBOARDED','ANIMATIC','COMPOSED','PREVIEWED']) {
        writeFileSync(stage, stage);
        state.record(stage, stage, []);
      }
      console.log(state.gate('preview').hash);
    `);
    assert.equal(run('approve', 'preview', '--artifact-hash', previewHash).status, 5);
    setup(state + "state.record('QA_PASSED', 'PREVIEWED', []);");
    assert.equal(run('approve', 'preview', '--artifact-hash', '0'.repeat(64)).status, 5);
    assert.match(setup(state + "try { state.requireApproval('preview'); } catch (error) { console.log(error.code); }"), /^5$/);
    assert.equal(run('approve', 'preview', '--artifact-hash', previewHash).status, 0);
    setup(state + "state.requireApproval('preview');");
    setup(state + `
      import {writeFileSync} from 'node:fs';
      writeFileSync('PREVIEWED', 'new preview');
      state.record('PREVIEWED', 'PREVIEWED', []);
      state.record('QA_PASSED', 'PREVIEWED', []);
    `);
    assert.match(setup(state + "try { state.requireApproval('preview'); } catch (error) { console.log(error.code); }"), /^5$/);
  } finally {
    rmSync(cwd, {recursive: true, force: true});
  }
});
