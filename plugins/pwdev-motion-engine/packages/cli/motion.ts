#!/usr/bin/env node
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync, rmdirSync, statfsSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {config, hash, localPath, media, MotionError, motionDirectory, profiles, read, requireThat, storyboard, subtitles, write} from '../core/project.ts';
import {gates, State} from '../core/state.ts';
import {run} from '../media/process.ts';
import {composition, render} from '../render-remotion/renderer.ts';
import {audit} from '../qa/audit.ts';

function main() {
  const {values, positionals} = parseArgs({allowPositionals: true, options: {
    profile: {type: 'string'}, brief: {type: 'string'}, 'artifact-hash': {type: 'string'},
    engine: {type: 'string'}, target: {type: 'string'}, 'dry-run': {type: 'boolean'}, json: {type: 'boolean'}
  }});
  const [command = 'help', subject] = positionals;
  const commands = ['init', 'doctor', 'plan', 'storyboard', 'approve', 'animatic', 'build', 'preview', 'audit', 'render', 'export', 'resume'];
  if (command === 'help') return {commands};
  requireThat(commands.includes(command) && positionals.length <= (command === 'approve' ? 2 : 1), 'Comando inválido.');
  for (const [key, allowed] of Object.entries({profile: 'init', brief: 'plan', 'artifact-hash': 'approve',
    engine: 'build', target: 'render export'})) {
    requireThat(!(key in values) || allowed.split(' ').includes(command), 'Opção inválida para ' + command + ': ' + key);
  }
  if (values['dry-run']) return {command, subject, dryRun: true, options: values};
  if (command === 'doctor') {
    const disk = statfsSync('.');
    const inspect = (bin: string) => {
      try { return run(bin, ['-version']).split('\n')[0]; } catch { return null; }
    };
    return {node: process.version, freeBytes: disk.bavail * disk.bsize, ffmpeg: inspect('ffmpeg'),
      ffprobe: inspect('ffprobe'), remotionInstalled: existsSync('node_modules/.bin/remotion'),
      browserConfigured: Boolean(process.env.PWDEV_MOTION_BROWSER && existsSync(process.env.PWDEV_MOTION_BROWSER)),
      licenseDeclared: existsSync('motion.json') && config().remotionLicenseAccepted};
  }
  motionDirectory(command === 'init');
  if (command === 'resume') {
    const state = new State();
    return {stage: state.stage, valid: state.valid, approvals: state.approvals};
  }

  const lock = '.motion/lock';
  try { mkdirSync(lock); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    throw new MotionError('Projeto em uso. Verifique processos ativos antes de remover um lock abandonado.', 5);
  }
  try {
    if (command === 'init') {
      const profile = values.profile ?? 'product';
      requireThat(profiles.includes(profile), 'Perfil inválido.');
      requireThat(!existsSync('motion.json'), 'O projeto já existe.', 5);
      writeFileSync('motion.json', JSON.stringify({schemaVersion: 1, profile, fps: 30, width: 1920,
        height: 1080, durationSeconds: 30, remotionLicenseAccepted: false}, null, 2) + '\n', {flag: 'wx'});
      return {stage: 'DRAFT', config: 'motion.json'};
    }

    const c = config();
    const state = new State();
    if (command === 'plan') return state.record('BRIEFED', values.brief ?? 'BRIEF.md', ['motion.json', 'SCRIPT.md']);
    if (command === 'storyboard') {
      storyboard(c);
      return state.record('STORYBOARDED', 'STORYBOARD.json', []);
    }
    if (command === 'approve') {
      requireThat(subject && Object.hasOwn(gates, subject) && values['artifact-hash'], 'Informe a etapa e --artifact-hash.');
      return state.approve(subject as keyof typeof gates, values['artifact-hash']);
    }

    state.requireApproval('storyboard');
    const board = storyboard(c);
    if (command === 'animatic') {
      state.next('ANIMATIC');
      render(c, board, '.motion/animatic.mp4', 'animatic');
      return state.record('ANIMATIC', '.motion/animatic.mp4', []);
    }
    state.requireApproval('animatic');
    const sources = media(board);
    const mediaFiles = ['ASSET-MANIFEST.json', 'AUDIO-MAP.json', ...sources.assets.map(a => a.path)];
    if (command === 'build') {
      requireThat(!values.engine || values.engine === 'remotion', 'Motor indisponível.', 3);
      state.next('COMPOSED');
      if (!existsSync('motion-entry.tsx')) copyFileSync(composition, 'motion-entry.tsx');
      write('.motion/build.json', {engine: 'remotion', scenes: board.scenes.length, durationFrames: board.durationFrames});
      const entryFiles = ['motion-entry.tsx'];
      if (existsSync('COMPOSITION-FILES.json')) {
        const manifest = read('COMPOSITION-FILES.json');
        requireThat(Array.isArray(manifest) && manifest.every(path => typeof path === 'string'),
          'COMPOSITION-FILES.json precisa ser uma lista de caminhos relativos.');
        for (const path of manifest) localPath(path);
        entryFiles.push('COMPOSITION-FILES.json', ...manifest);
      }
      return state.record('COMPOSED', '.motion/build.json', [...mediaFiles, ...entryFiles]);
    }
    if (command === 'preview') {
      state.next('PREVIEWED');
      render(c, board, '.motion/preview.mp4', 'preview', sources, 'motion-entry.tsx');
      return state.record('PREVIEWED', '.motion/preview.mp4', []);
    }
    if (command === 'audit') {
      state.next('QA_PASSED');
      audit('.motion/preview.mp4', '.motion/QA-REPORT.json', c, false);
      return state.record('QA_PASSED', '.motion/QA-REPORT.json', []);
    }
    if (command === 'render') {
      requireThat(!values.target || values.target === 'master', 'Alvo indisponível.');
      state.next('MASTERED');
      state.requireApproval('preview');
      render(c, board, '.motion/master.mp4', 'master', sources, 'motion-entry.tsx');
      audit('.motion/master.mp4', '.motion/QA-MASTER.json', c, true);
      return state.record('MASTERED', '.motion/master.mp4', ['.motion/QA-MASTER.json']);
    }

    requireThat(!values.target || values.target === 'master', 'Para social, crie uma revisão com composição vertical.');
    state.requireApproval('master');
    state.next('DELIVERED');
    requireThat(!existsSync('dist'), 'Mova a entrega existente antes de exportar novamente.', 5);
    const job = mkdtempSync('.motion/export-');
    try {
      const compositionFiles = Object.keys(state.valid.find(entry => entry.stage === 'COMPOSED')!.files)
        .filter(path => path !== '.motion/build.json');
      const files = new Set(['motion.json', 'STORYBOARD.json', ...compositionFiles,
        ...Object.keys(state.valid[0].files), '.motion/QA-REPORT.json', '.motion/QA-MASTER.json', '.motion/master.mp4']);
      const basenames = new Set(['captions.srt', 'captions.vtt', 'checksums.json']);
      const checksums: Record<string, string> = Object.create(null);
      for (const file of files) {
        const source = localPath(file);
        const name = file.startsWith('.motion/') ? file.slice('.motion/'.length) : file.replace(/^\.\//, '');
        requireThat(!basenames.has(name) && !name.startsWith('.motion/') && !name.split('/').includes('..'), 'Conflito no pacote de entrega.');
        basenames.add(name);
        const output = join(job, name);
        mkdirSync(join(output, '..'), {recursive: true});
        copyFileSync(source, output);
        checksums[name] = hash(output);
      }
      for (const ext of ['srt', 'vtt']) {
        const name = 'captions.' + ext;
        const output = join(job, name);
        writeFileSync(output, subtitles(sources.captions, c.fps, ext === 'vtt'));
        checksums[name] = hash(output);
      }
      write(join(job, 'checksums.json'), checksums);
      renameSync(job, 'dist');
      return state.record('DELIVERED', 'dist/checksums.json', Object.keys(checksums).map(name => 'dist/' + name));
    } finally {
      rmSync(job, {recursive: true, force: true});
    }
  } finally {
    rmdirSync(lock);
  }
}

try {
  console.log(JSON.stringify(main(), null, 2));
} catch (error) {
  const code = error instanceof MotionError ? error.code : 2;
  console.error(JSON.stringify({error: error instanceof Error ? error.message : String(error), code}));
  process.exitCode = code;
}
