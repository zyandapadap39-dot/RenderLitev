import { execFile } from 'node:child_process';
import { promisify, parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { inputFile } from '../src/config.js';
import { binary } from '../src/media.js';

const exec = promisify(execFile);
const common = ['-v', 'error', '-protocol_whitelist', 'file,pipe'];
export async function verifyVideo(name, expected = {}) {
  const file = await inputFile(process.cwd(), name, 'MP4');
  if (!/\.mp4$/i.test(file)) throw new Error('Choose an MP4 file.');
  const { stdout } = await exec(
    binary('ffprobe'),
    [...common, '-show_streams', '-show_format', '-of', 'json', file],
    { timeout: 20000, windowsHide: true }
  );
  const { streams, format } = JSON.parse(stdout);
  const v = streams.find((s) => s.codec_type === 'video');
  const a = streams.find((s) => s.codec_type === 'audio');
  if (
    !format.format_name.split(',').includes('mp4') ||
    v?.codec_name !== 'h264' ||
    !['yuv420p', 'yuvj420p'].includes(v.pix_fmt)
  )
    throw new Error('Expected a RenderLite H.264 yuv420p MP4.');
  if (expected.audio && !a) throw new Error('Missing audio stream.');
  if (a && (a.codec_name !== 'aac' || a.channels !== 2 || Number(a.sample_rate) !== 48000))
    throw new Error('Expected stereo AAC at 48 kHz.');
  const [num, den] = v.avg_frame_rate.split('/').map(Number);
  const fps = num / den,
    frames = Number(v.nb_frames),
    duration = Number(v.duration);
  if (
    !(duration > 0 && fps > 0 && Number.isInteger(frames) && frames > 0) ||
    Math.abs(duration * fps - frames) > 0.51
  )
    throw new Error('The video timeline is inconsistent.');
  if (a && !(Math.abs(Number(a.duration) - duration) < 0.1))
    throw new Error('Audio and video durations differ by 100 ms or more.');
  const size = v.width + 'x' + v.height;
  for (const [k, value] of Object.entries({ fps, frames, size })) {
    if (expected[k] !== undefined && String(expected[k]) !== String(value))
      throw new Error('Unexpected ' + k + '. Expected ' + expected[k] + ', got ' + value + '.');
  }
  // Decode both streams and count actual frames independently of container metadata.
  const { stdout: progress } = await exec(
    binary('ffmpeg'),
    [
      ...common,
      '-nostdin',
      '-xerror',
      '-threads',
      '2',
      '-i',
      file,
      '-map',
      '0:v:0',
      '-map',
      '0:a:0?',
      '-fps_mode',
      'passthrough',
      '-progress',
      'pipe:1',
      '-nostats',
      '-f',
      'null',
      '-',
    ],
    { windowsHide: true, maxBuffer: 16 * 1024 * 1024 }
  );
  const decoded = Number([...progress.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1]);
  if (decoded !== frames) throw new Error('Decoded frame count does not match the file header.');
  return {
    size,
    fps,
    frames: decoded,
    seconds: duration,
    video: v.codec_name,
    audio: a ? 'aac stereo 48 kHz' : 'none',
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        audio: { type: 'boolean' },
        size: { type: 'string' },
        fps: { type: 'string' },
        frames: { type: 'string' },
      },
    });
    if (positionals.length !== 1)
      throw new Error(
        'Usage: npm run verify -- FILE.mp4 [--audio] [--size WIDTHxHEIGHT] [--fps N] [--frames N]'
      );
    console.log(JSON.stringify(await verifyVideo(positionals[0], values), null, 2));
  } catch (e) {
    console.error('RenderLite:', e.message);
    process.exitCode = 1;
  }
}
