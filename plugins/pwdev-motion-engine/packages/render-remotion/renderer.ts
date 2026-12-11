import {copyFileSync, existsSync, mkdtempSync, mkdirSync, renameSync, rmSync} from 'node:fs';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {localPath, requireThat, write, type Board, type Config, type media} from '../core/project.ts';
import {run} from '../media/process.ts';

export const composition = fileURLToPath(new URL('../../templates/entry.tsx', import.meta.url));
export function render(c: Config, board: Board, output: string, mode: 'animatic' | 'preview' | 'master',
  sources?: ReturnType<typeof media>, source = composition) {
  requireThat(c.remotionLicenseAccepted, 'Declare o aceite da licença em motion.json antes do render.', 5);
  const bin = './node_modules/.bin/remotion';
  const browser = process.env.PWDEV_MOTION_BROWSER;
  requireThat(existsSync(bin) && browser && existsSync(browser), 'Remotion local e PWDEV_MOTION_BROWSER são necessários.', 3);
  const job = mkdtempSync('.motion/render-');
  try {
    const publicDir = join(job, 'public');
    mkdirSync(publicDir);
    const names = Object.fromEntries((sources?.assets ?? []).map((asset, index) => {
      const name = String(index) + extname(asset.path).toLowerCase();
      copyFileSync(localPath(asset.path), join(publicDir, name));
      return [asset.id, name];
    }));
    const props = join(job, 'props.json');
    const media = sources ?? {tracks: []};
    const scale = mode === 'master' ? 1 : Math.min(1, 720 / Math.max(c.width, c.height));
    write(props, {board, tracks: media.tracks, names,
      width: Math.round(c.width * scale / 2) * 2, height: Math.round(c.height * scale / 2) * 2});
    const entry = source === composition ? join(job, 'entry.tsx') : localPath(source);
    if (source === composition) copyFileSync(composition, entry);
    const video = join(job, 'output.mp4');
    run(bin, ['render', entry, 'Motion', video, '--props=' + props, '--public-dir=' + publicDir,
      '--browser-executable=' + browser, '--codec=h264', '--audio-codec=aac', '--enforce-audio-track',
      '--concurrency=2', '--log=error'], 6, 900_000);
    renameSync(video, output);
  } finally {
    rmSync(job, {recursive: true, force: true});
  }
}
