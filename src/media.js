import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { root, tracks, presets, timeline } from './config.js';

const exec = promisify(execFile);
export function binary(name) {
  const override = process.env['RENDERLITE_' + name.toUpperCase()];
  const portable = path.join(root, 'tools', name + (process.platform === 'win32' ? '.exe' : ''));
  return override || (existsSync(portable) ? portable : name);
}

async function run(name, args, signal) {
  try {
    const { stdout } = await exec(binary(name), args, {
      windowsHide: true,
      timeout: 20000,
      maxBuffer: 4 * 1024 * 1024,
      signal,
    });
    return stdout.trim();
  } catch (e) {
    if (e.code === 'ENOENT')
      throw new Error(
        `Cannot find ${name}. Install FFmpeg with ffprobe or put both programs in the tools folder.`
      );
    throw new Error(e.stderr?.trim() || e.message);
  }
}

export async function checkMedia() {
  const [encoders, ffmpeg, ffprobe] = await Promise.all([
    run('ffmpeg', ['-hide_banner', '-encoders']),
    run('ffmpeg', ['-version']),
    run('ffprobe', ['-version']),
  ]);
  for (const name of ['libx264', 'aac']) {
    if (!new RegExp('\\s' + name + '\\s').test(encoders))
      throw new Error('Missing FFmpeg encoder: ' + name);
  }
  return [ffmpeg.split('\n')[0], ffprobe.split('\n')[0]];
}

export async function probe(file, signal) {
  const details = JSON.parse(
    await run(
      'ffprobe',
      [
        '-v',
        'error',
        '-protocol_whitelist',
        'file,pipe',
        '-select_streams',
        'a:0',
        '-show_entries',
        'stream=index,duration:format=duration',
        '-of',
        'json',
        file,
      ],
      signal
    )
  );
  const duration = Number(details.streams?.[0]?.duration ?? details.format?.duration);
  if (!details.streams?.length || !Number.isFinite(duration) || !(duration > 0))
    throw new Error('No measurable audio in ' + path.basename(file));
  return duration;
}

export async function completeTiming(job, signal) {
  const lengths = {};
  for (const k of tracks) if (job[k]) lengths[k] = await probe(job[k], signal);
  return timeline(job, lengths.voice);
}

// All offsets refer to video time. Only the music bed loops.
export function mediaArgs(job, target) {
  const preset = presets[job.preset];
  const args = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-nostdin',
    '-n',
    ...(job.preset === 'draft' ? ['-filter_threads', '1', '-filter_complex_threads', '1'] : []),
    '-f',
    'image2pipe',
    '-framerate',
    String(job.fps),
    '-threads',
    job.preset === 'draft' ? '1' : '2',
    '-c:v',
    preset.format === 'png' ? 'png' : 'mjpeg',
    '-i',
    'pipe:0',
  ];
  const filters = [],
    labels = [];
  let index = 0;
  for (const key of tracks)
    if (job[key]) {
      if (key === 'music') args.push('-stream_loop', '-1');
      args.push('-protocol_whitelist', 'file,pipe', '-i', job[key]);
      const delay = Math.round(1000 * (job[key + 'At'] || 0));
      // amix consumes samples. With short inputs adelay can advance timestamps
      // without filling the entire gap. Convert that gap to real silence first.
      const sync = delay ? ',aresample=48000:async=1:first_pts=0:min_hard_comp=0.00002' : '';
      const label = '[a' + ++index + ']';
      filters.push(
        `[${index}:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,volume=${job[key + 'Gain'] / 100},adelay=${delay}:all=1${sync},apad,atrim=duration=${job.duration}${label}`
      );
      labels.push(label);
    }
  if (labels.length) {
    filters.push(
      labels.join('') +
        `amix=inputs=${index}:normalize=0:duration=longest,alimiter=limit=0.96:latency=1[mix]`
    );
    args.push(
      '-filter_complex',
      filters.join(';'),
      '-map',
      '0:v:0',
      '-map',
      '[mix]',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-ar',
      '48000'
    );
  } else args.push('-map', '0:v:0', '-an');
  // Chromium JPEGs carry full-range samples. Tag and convert them explicitly for MP4 players.
  if (preset.format === 'jpeg')
    args.push('-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-color_range', 'tv');
  return args.concat([
    '-c:v',
    'libx264',
    '-preset',
    preset.speed,
    '-crf',
    String(preset.crf),
    '-threads',
    String(preset.threads),
    '-pix_fmt',
    'yuv420p',
    '-t',
    String(job.duration),
    '-movflags',
    '+faststart',
    target,
  ]);
}

export function encoder(job, target, signal) {
  const child = spawn(binary('ffmpeg'), mediaArgs(job, target), {
    stdio: ['pipe', 'ignore', 'pipe'],
    windowsHide: true,
  });
  let log = '',
    failure;
  const stop = () => {
    if (child.exitCode === null && child.signalCode === null && child.pid) child.kill('SIGKILL');
  };
  signal?.addEventListener('abort', stop, { once: true });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (s) => {
    log = (log + s).slice(-3000);
  });
  child.stdin.on('error', (e) => {
    failure ??= e;
  });
  const exit = new Promise((resolve) => {
    child.on('error', (e) => {
      failure = e;
    });
    child.on('close', (code) => {
      signal?.removeEventListener('abort', stop);
      resolve(code);
    });
  });
  // Detect a stalled encoder even if it never drains the frame pipe.
  async function guarded(work) {
    let timer;
    try {
      return await Promise.race([
        work,
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            stop();
            reject(new Error('FFmpeg stalled for 120 seconds. Check disk space and media inputs.'));
          }, 120000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  async function check() {
    const code = await guarded(exit);
    signal?.throwIfAborted();
    if (code !== 0 || failure)
      throw new Error(
        log.trim() ||
          (failure?.code === 'ENOENT'
            ? 'FFmpeg was not found. Run npm run doctor.'
            : failure?.message) ||
          'FFmpeg stopped before encoding finished.'
      );
  }
  return {
    async write(bytes) {
      signal?.throwIfAborted();
      if (failure || child.stdin.destroyed) {
        await check();
        throw new Error('FFmpeg input closed.');
      }
      const err = await guarded(new Promise((resolve) => child.stdin.write(bytes, resolve)));
      if (err) {
        await check();
        throw err;
      }
    },
    async finish() {
      child.stdin.end();
      await check();
    },
    async cancel() {
      stop();
      await exit;
    },
  };
}
