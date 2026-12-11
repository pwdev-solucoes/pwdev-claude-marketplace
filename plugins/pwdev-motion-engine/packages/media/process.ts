import {spawnSync} from 'node:child_process';
import {MotionError} from '../core/project.ts';

export function run(bin: string, args: string[], code = 3, timeout = 120_000) {
  const result = spawnSync(bin, args, {encoding: 'utf8', timeout, maxBuffer: 8 * 1024 * 1024});
  if (result.error || result.status !== 0) {
    const missing = (result.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT';
    throw new MotionError(bin.split('/').at(-1) + ' falhou (' + (result.error?.code ?? result.status) + ').', missing ? 3 : code);
  }
  return result.stdout;
}
