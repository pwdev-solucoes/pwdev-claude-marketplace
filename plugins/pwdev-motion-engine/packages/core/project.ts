import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, renameSync, realpathSync, lstatSync, mkdirSync} from 'node:fs';
import {isAbsolute, relative, resolve, sep} from 'node:path';

export class MotionError extends Error {
  code: number;
  constructor(message: string, code = 2) { super(message); this.code = code; }
}
export function requireThat(condition: unknown, message: string, code = 2): asserts condition {
  if (!condition) throw new MotionError(message, code);
}
export function localPath(path: string) {
  requireThat(typeof path === 'string' && path.length && !isAbsolute(path), 'Use um caminho relativo.');
  const actual = realpathSync(path);
  const fromRoot = relative(realpathSync('.'), actual);
  requireThat(fromRoot && fromRoot !== '..' && !fromRoot.startsWith('..' + sep) && !isAbsolute(fromRoot)
    && lstatSync(actual).isFile(), 'Arquivo fora do projeto ou inválido: ' + path);
  return actual;
}
export function read(path: string) { return JSON.parse(readFileSync(localPath(path), 'utf8')); }
export function hash(path: string) { return createHash('sha256').update(readFileSync(localPath(path))).digest('hex'); }
export function write(path: string, data: unknown) {
  const tmp = path + '.' + process.pid + '.tmp';
  writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', {flag: 'wx'});
  renameSync(tmp, path);
}
export function motionDirectory(create = false) {
  const path = resolve('.motion');
  if (create) mkdirSync(path, {recursive: true});
  requireThat(lstatSync(path).isDirectory(), '.motion precisa ser um diretório local.');
  return path;
}

export type Config = {
  schemaVersion: 1; profile: string; fps: number; width: number; height: number;
  durationSeconds: number; remotionLicenseAccepted: boolean;
};
export type Scene = {
  id: string; startFrame: number; durationFrames: number; text: string; intent: string;
  assets: string[]; transitionOut?: {type: 'cut'; overlapFrames: 0};
};
export type Board = {schemaVersion: 1; fps: number; durationFrames: number; scenes: Scene[]};
export const profiles = ['product', 'institutional', 'data', 'typography', 'social'];
export function config(): Config {
  const c = read('motion.json');
  requireThat(c?.schemaVersion === 1 && profiles.includes(c.profile) && Number.isInteger(c.fps)
    && c.fps >= 1 && c.fps <= 60 && Number.isInteger(c.durationSeconds)
    && c.durationSeconds >= 10 && c.durationSeconds <= 60
    && [c.width, c.height].every(n => Number.isInteger(n) && n >= 240 && n <= 3840 && n % 2 === 0)
    && typeof c.remotionLicenseAccepted === 'boolean', 'motion.json inválido.');
  return c;
}
export function storyboard(c: Config): Board {
  const b = read('STORYBOARD.json') as Board;
  requireThat(b?.schemaVersion === 1 && b.fps === c.fps && b.durationFrames === c.fps * c.durationSeconds
    && Array.isArray(b.scenes) && b.scenes.length, 'Cabeçalho do storyboard inválido.');
  const ids = new Set<string>();
  let end = 0;
  for (const s of b.scenes) {
    requireThat(s && typeof s.id === 'string' && s.id.trim() && !ids.has(s.id)
      && s.startFrame === end && Number.isInteger(s.durationFrames) && s.durationFrames > 0
      && typeof s.intent === 'string' && s.intent.trim() && typeof s.text === 'string'
      && Array.isArray(s.assets) && s.assets.every(a => typeof a === 'string' && a.trim())
      && (!s.transitionOut || (s.transitionOut.type === 'cut' && s.transitionOut.overlapFrames === 0)),
      'Cena inválida, lacuna ou sobreposição no frame ' + end + '.');
    end += s.durationFrames;
    ids.add(s.id);
  }
  requireThat(end === b.durationFrames, 'A timeline precisa cobrir todos os frames.');
  return b;
}

export type Asset = {id: string; path: string; sha256: string; author: string; license: string; origin: string; permittedUse: string; kind: 'image' | 'audio'};
export type Cue = {startFrame: number; endFrame: number; text: string};
export type Track = {asset: string; startFrame: number; volume: number};
export function media(board: Board) {
  const manifest = read('ASSET-MANIFEST.json');
  const audio = read('AUDIO-MAP.json');
  requireThat(manifest?.schemaVersion === 1 && Array.isArray(manifest.assets) && audio?.schemaVersion === 1
    && Array.isArray(audio.tracks) && Array.isArray(audio.captions), 'Manifesto ou mapa de áudio inválido.');
  const assets = new Map<string, Asset>();
  for (const a of manifest.assets as Asset[]) {
    requireThat(a && [a.id, a.author, a.license, a.origin, a.permittedUse].every(s => typeof s === 'string' && s.trim())
      && !assets.has(a.id) && (a.kind === 'image' ? /\.(png|jpe?g|webp)$/i : /\.(wav|mp3|m4a)$/i).test(a.path)
      && ['image', 'audio'].includes(a.kind) && hash(a.path) === a.sha256, 'Asset ausente, inválido ou com hash divergente.');
    assets.set(a.id, a);
  }
  for (const scene of board.scenes) {
    for (const id of scene.assets) requireThat(assets.get(id)?.kind === 'image', 'Imagem ausente: ' + id);
  }
  for (const track of audio.tracks as Track[]) {
    requireThat(track && assets.get(track.asset)?.kind === 'audio' && Number.isInteger(track.startFrame)
      && track.startFrame >= 0 && track.startFrame < board.durationFrames
      && Number.isFinite(track.volume) && track.volume >= 0 && track.volume <= 1, 'Faixa de áudio inválida.');
  }
  let end = 0;
  for (const cue of audio.captions as Cue[]) {
    requireThat(cue && Number.isInteger(cue.startFrame) && Number.isInteger(cue.endFrame)
      && cue.startFrame >= end && cue.endFrame > cue.startFrame && cue.endFrame <= board.durationFrames
      && typeof cue.text === 'string' && cue.text.trim() && !/[\r\n]/.test(cue.text), 'Cue inválido.');
    end = cue.endFrame;
  }
  return {assets: [...assets.values()], tracks: audio.tracks as Track[], captions: audio.captions as Cue[]};
}

export function subtitles(cues: Cue[], fps: number, vtt: boolean) {
  function time(frame: number) {
    const ms = Math.round(frame * 1000 / fps);
    const parts = [Math.floor(ms / 3600000), Math.floor(ms / 60000) % 60, Math.floor(ms / 1000) % 60];
    return parts.map(n => String(n).padStart(2, '0')).join(':') + (vtt ? '.' : ',') + String(ms % 1000).padStart(3, '0');
  }
  return (vtt ? 'WEBVTT\n\n' : '') + cues.map((c, i) => [
    String(i + 1), time(c.startFrame) + ' --> ' + time(c.endFrame), c.text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  ].join('\n')).join('\n\n') + '\n';
}
