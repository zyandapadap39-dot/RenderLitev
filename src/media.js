import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { readCaptions, speechRegions, alignCaptions } from './captions.js';
import { root, tracks, presets, timeline } from './config.js';

const exec = promisify(execFile);
export function binary(name) {
  const override = process.env['RENDERLITE_' + name.toUpperCase()];
  const portable = path.join(root, 'tools', name + (process.platform === 'win32' ? '.exe' : ''));
  return override || (existsSync(portable) ? portable : name);
}

async function run(name, args, signal, timeout = 20000) {
  try {
    const { stdout } = await exec(binary(name), args, {
      windowsHide: true,
      timeout,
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

export async function detectSpeech(file, seconds, signal) {
  const data = await run(
    'ffmpeg',
    [
      '-v',
      'error',
      '-nostdin',
      '-protocol_whitelist',
      'file,pipe',
      '-threads',
      '1',
      '-i',
      file,
      '-map',
      '0:a:0',
      '-vn',
      '-filter_threads',
      '1',
      '-af',
      'asetpts=PTS-STARTPTS,silencedetect=noise=-35dB:d=0.18,ametadata=mode=print:file=-',
      '-f',
      'null',
      '-',
    ],
    signal,
    120000
  );
  return speechRegions(data, seconds);
}

export async function completeTiming(job, signal, { preview = false, voiceSeconds, regions } = {}) {
  const lengths = new Map();
  if (job.voice && voiceSeconds) lengths.set(job.voice, voiceSeconds);
  const sources = preview
    ? [job.voice]
    : [...tracks.map((k) => job[k]), ...job.effects.map((e) => e.file)];
  for (const source of sources)
    if (source && !lengths.has(source)) lengths.set(source, await probe(source, signal));
  const seconds = lengths.get(job.voice);
  const ready = timeline(job, seconds);
  const cues = await readCaptions(job.subs);
  if (job.captionSync === 'auto')
    ready.cues = alignCaptions(
      cues,
      regions ?? (await detectSpeech(job.voice, seconds, signal)),
      job.voiceAt
    );
  else if (job.captionSync === 'voice')
    ready.cues = cues.map((c) => ({
      ...c,
      start: c.start + job.voiceAt,
      end: c.end + job.voiceAt,
    }));
  else ready.cues = cues;
  return ready;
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
    ...(job.eco || job.preset === 'draft'
      ? ['-filter_threads', '1', '-filter_complex_threads', '1']
      : []),
    '-f',
    'image2pipe',
    '-framerate',
    String(job.fps),
    '-threads',
    job.eco || job.preset === 'draft' ? '1' : '2',
    '-c:v',
    preset.format === 'png' ? 'png' : 'mjpeg',
    '-i',
    'pipe:0',
  ];
  const filters = [],
    labels = [];
  let index = 0;
  const inputs = tracks
    .filter((k) => job[k])
    .map((k) => ({
      file: job[k],
      at: job[k + 'At'] || 0,
      gain: job[k + 'Gain'],
      loop: k === 'music',
    }));
  for (const { file, at, gain, loop } of [...inputs, ...job.effects]) {
    if (job.eco) args.push('-threads', '1');
    if (loop) args.push('-stream_loop', '-1');
    args.push('-protocol_whitelist', 'file,pipe', '-i', file);
    const delay = Math.round(1000 * at);
    // amix consumes samples. With short inputs adelay can advance timestamps
    // without filling the entire gap. Convert that gap to real silence first.
    const sync = delay ? ',aresample=48000:async=1:first_pts=0:min_hard_comp=0.00002' : '';
    const label = '[a' + ++index + ']';
    filters.push(
      `[${index}:a:0]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS,volume=${gain / 100},adelay=${delay}:all=1${sync},apad,atrim=duration=${job.duration}${label}`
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
    String(job.eco ? 1 : preset.threads),
    ...(job.eco ? ['-tune', 'zerolatency', '-refs', '1'] : []),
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
