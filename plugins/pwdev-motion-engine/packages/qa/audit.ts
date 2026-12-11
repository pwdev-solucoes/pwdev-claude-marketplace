import {hash, localPath, requireThat, write, type Config} from '../core/project.ts';
import {run} from '../media/process.ts';

export function audit(file: string, report: string, c: Config, master: boolean) {
  const input = localPath(file);
  const sha256 = hash(file);
  try {
    const probe = JSON.parse(run('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-of', 'json', input], 4));
    const video = probe.streams.find(s => s.codec_type === 'video');
    const audio = probe.streams.find(s => s.codec_type === 'audio');
    const [numerator, denominator] = (video?.avg_frame_rate ?? '0/1').split('/').map(Number);
    const scale = master ? 1 : Math.min(1, 720 / Math.max(c.width, c.height));
    requireThat(video?.codec_name === 'h264' && audio?.codec_name === 'aac'
      && numerator / denominator === c.fps && Number(video.nb_read_frames) === c.fps * c.durationSeconds
      && video.width === Math.round(c.width * scale / 2) * 2
      && video.height === Math.round(c.height * scale / 2) * 2, 'Codec, resolução, FPS ou frames fora da especificação.', 4);
    run('ffmpeg', ['-v', 'error', '-xerror', '-i', input, '-f', 'null', '-'], 4);
    run('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', 'fps=1,scale=240:-2,tile=6x5',
      report.replace(/\.json$/, '-contact-%02d.png')], 4);
    requireThat(hash(file) === sha256, 'Vídeo alterado durante o QA.', 4);
    write(report, {schemaVersion: 1, file, sha256, passed: true, automatedGates: ['Q03', 'Q04'],
      humanReview: 'pending', streams: {video, audio}});
  } catch (error) {
    write(report, {schemaVersion: 1, file, sha256, passed: false, error: String(error)});
    throw error;
  }
}
