import { chmodSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Executable bits do not survive every checkout or mount, so the fake Codex is reached through a
// small shell wrapper written to the temp folder.
const FAKE_CODEX_SCRIPT = fileURLToPath(new URL('./fixtures/fake-codex.mjs', import.meta.url));
const binDir = mkdtempSync(join(tmpdir(), 'pwdev-creative-bin-'));
export const FAKE_CODEX = join(binDir, 'codex');
writeFileSync(FAKE_CODEX, `#!/bin/sh\nexec "${process.execPath}" "${FAKE_CODEX_SCRIPT}" "$@"\n`);
chmodSync(FAKE_CODEX, 0o755);

// Command authorizations go to a throwaway file, never to the person's ~/.pwdev.
process.env.PWDEV_CREATIVE_TRUST = join(mkdtempSync(join(tmpdir(), 'pwdev-creative-trust-')), 'trusted-commands.json');

export function tempProject(config = null) {
  const dir = mkdtempSync(join(tmpdir(), 'pwdev-creative-test-'));
  if (config !== null) {
    mkdirSync(join(dir, '.pwdev'), { recursive: true });
    writeFileSync(join(dir, '.pwdev', 'creative.yaml'), config);
  }
  return dir;
}

export function fakeNpm(dir, version) {
  const path = join(mkdtempSync(join(tmpdir(), 'pwdev-creative-npm-')), 'npm');
  writeFileSync(path, `#!/bin/sh\n${version ? `echo '${version}'` : 'exit 1'}\n`);
  chmodSync(path, 0o755);
  return path;
}

export const MINIMAL_CONFIG = 'schemaVersion: 1\nprofile: institutional\nmode: create\n';

export const HERO = {
  id: 'home-hero',
  role: 'hero',
  page: 'home',
  source: 'generated',
  size: '1536x1024',
  subject: 'Balcão de atendimento iluminado, ilustração em tons de azul',
  alt: 'Balcão de atendimento iluminado',
};
