import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {audit} from '../packages/qa/audit.ts';
import {subtitles} from '../packages/core/project.ts';

test('exports subtitle cues using the frame timebase', () => {
  const cues = [{startFrame: 1, endFrame: 31, text: 'Olá'}];
  assert.match(subtitles(cues, 30, false), /00:00:00,033 --> 00:00:01,033/);
  assert.match(subtitles(cues, 30, true), /^WEBVTT[\s\S]*00:00:00\.033 --> 00:00:01\.033/);
});

const hasMediaTools = ['ffmpeg', 'ffprobe'].every(bin => spawnSync(bin, ['-version']).status === 0);
test('decodes a real MP4, then rejects the same clip against incompatible FPS', {skip: !hasMediaTools}, () => {
  const folder = mkdtempSync(join(tmpdir(), 'motion-qa-'));
  const original = process.cwd();
  try {
    process.chdir(folder);
    const result = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=320x240:r=30',
      '-f', 'lavfi', '-i', 'sine=frequency=440', '-t', '10', '-c:v', 'libx264', '-c:a', 'aac', 'clip.mp4'],
      {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    const spec = {width: 320, height: 240, fps: 30, durationSeconds: 10};
    audit('clip.mp4', 'QA.json', spec, true);
    assert.equal(JSON.parse(readFileSync('QA.json')).passed, true);
    assert.throws(() => audit('clip.mp4', 'QA-fail.json', {...spec, fps: 25}, true), {code: 4});
    assert.equal(JSON.parse(readFileSync('QA-fail.json')).passed, false);
  } finally {
    process.chdir(original);
    rmSync(folder, {recursive: true, force: true});
  }
});
