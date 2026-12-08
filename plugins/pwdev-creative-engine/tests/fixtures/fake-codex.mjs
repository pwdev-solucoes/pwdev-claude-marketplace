#!/usr/bin/env node
// Stand-in for the Codex CLI in tests. Behaviour of `exec` by FAKE_CODEX_MODE:
// ok | ok-chatty | recover | recover-two | nothing | quota | invalid | opaque | flaky | wrong-size
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { solidPng } from '../../engine/lib/png.mjs';

const args = process.argv.slice(2);
const env = process.env;
if (env.FAKE_CODEX_LOG) appendFileSync(env.FAKE_CODEX_LOG, `${JSON.stringify(args)}\n`);

if (args[0] === '--version') { console.log(`codex-cli ${env.FAKE_CODEX_VERSION ?? '0.200.0'}`); process.exit(0); }
if (args[0] === 'login' && args[1] === 'status') {
  if (env.FAKE_CODEX_LOGIN === 'out') { console.error('Not logged in'); process.exit(1); }
  console.log('Logged in using ChatGPT');
  process.exit(0);
}
if (args[0] === 'features' && args[1] === 'list') {
  console.log(env.FAKE_CODEX_FEATURES ?? 'image_generation    stable    true');
  process.exit(0);
}
if (args[0] !== 'exec') { console.error('unexpected command'); process.exit(2); }

const value = (flag) => args[args.indexOf(flag) + 1];
const work = value('--cd');
const prompt = args.at(-1);
const id = /\.\/out\/([a-z0-9-]+)\.png/.exec(prompt)[1];
const [w, h] = /Size: (\d+)x(\d+)/.exec(prompt).slice(1).map(Number);
const transparent = /Background: transparent/.test(prompt);

let mode = env.FAKE_CODEX_MODE ?? 'ok';
if (mode === 'flaky') {
  const counter = env.FAKE_CODEX_STATE;
  const calls = existsSync(counter) ? Number(readFileSync(counter, 'utf8')) : 0;
  writeFileSync(counter, String(calls + 1));
  mode = calls === 0 ? 'nothing' : 'ok';
}

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}
// RGB PNG (color type 2): valid, but without an alpha channel.
function rgbPng(width, height) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const raw = Buffer.alloc((1 + width * 3) * height);
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = join(work, 'out', `${id}.png`);
switch (mode) {
  case 'quota':
    console.error("You've hit your usage limit. Try again later.");
    process.exit(1);
    break;
  case 'nothing':
    process.exit(0);
    break;
  case 'recover': {
    const dir = join(env.CODEX_HOME, 'generated_images', 'session-1');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'ig_0001.png'), solidPng(w, h));
    break;
  }
  case 'recover-two': {
    for (const session of ['session-1', 'session-2']) {
      const dir = join(env.CODEX_HOME, 'generated_images', session);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'ig_0001.png'), solidPng(w, h));
    }
    break;
  }
  case 'ok-chatty':
    // The real CLI echoes the prompt; a subject about quotas must not read as a quota stop.
    console.error(`user\n${prompt}\nNote: rate limit headers look fine.`);
    writeFileSync(out, solidPng(w, h));
    break;
  case 'invalid':
    writeFileSync(out, 'not a png');
    break;
  case 'opaque':
    writeFileSync(out, rgbPng(w, h));
    break;
  case 'wrong-size':
    writeFileSync(out, solidPng(w / 2, h / 2));
    break;
  default:
    writeFileSync(out, solidPng(w, h, transparent ? [0, 0, 0, 0] : [10, 20, 30, 255]));
}
writeFileSync(value('--output-last-message'), JSON.stringify({ files: [{ path: `out/${id}.png`, revisedPrompt: 'revised by fake' }], notes: '' }));
