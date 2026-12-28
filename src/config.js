import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const presets = {
  draft: { crf: 23, speed: 'ultrafast', threads: 2, format: 'jpeg', quality: 84 },
  balanced: { crf: 18, speed: 'veryfast', threads: 4, format: 'png' },
  master: { crf: 15, speed: 'medium', threads: 6, format: 'png' },
};

export const formats = {
  360: [640, 360],
  720: [1280, 720],
  1080: [1920, 1080],
  2160: [3840, 2160],
};
export const tracks = ['voice', 'music', 'sfx'];
export const defaults = Object.freeze({
  size: '720',
  aspect: 'wide',
  fps: 30,
  duration: 8,
  preset: 'balanced',
  captionSync: 'video',
  eco: false,
  voiceGain: 100,
  musicGain: 20,
  sfxGain: 65,
  sfxAt: 0,
  voiceAt: 0,
});

export function pickSize(size, aspect) {
  if (!['string', 'number'].includes(typeof size)) throw new Error('Invalid size.');
  const value = String(size);
  const pair = /^(\d{2,4})x(\d{2,4})$/.exec(value);
  const dims = pair ? [Number(pair[1]), Number(pair[2])] : formats[value];
  if (
    !Array.isArray(dims) ||
    dims.some((n) => n < 64 || n > 4096 || n % 2) ||
    dims[0] * dims[1] > 3840 * 2160
  ) {
    throw new Error(
      'Choose 360, 720, 1080, 2160 or even WIDTHxHEIGHT from 64 to 4096 (up to 4K pixels).'
    );
  }
  const [width, height] = dims;
  if (aspect === 'tall') return [height, width];
  if (aspect === 'square') return [Math.min(width, height), Math.min(width, height)];
  if (aspect !== 'wide') throw new Error('Aspect must be wide, tall or square.');
  return [width, height];
}

function numberIn(value, min, max, name, integer = false) {
  const number = Number(value);
  if (
    !['number', 'string'].includes(typeof value) ||
    String(value).trim() === '' ||
    !Number.isFinite(number) ||
    number < min ||
    number > max ||
    (integer && !Number.isInteger(number))
  ) {
    throw new Error(`${name} must be ${integer ? 'an integer ' : ''}between ${min} and ${max}.`);
  }
  return number;
}

function list(value, name, max, keys, fn) {
  if (!Array.isArray(value) || value.length > max)
    throw new Error(name + ' must be a list with at most ' + max + ' entries.');
  return value.map((entry, i) => {
    const label = name + ' #' + (i + 1);
    if (
      !entry ||
      typeof entry !== 'object' ||
      Array.isArray(entry) ||
      Object.keys(entry).some((k) => !keys.includes(k))
    )
      throw new Error('Invalid fields in ' + label);
    return fn(entry, label);
  });
}

export function settings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw))
    throw new Error('Each job must be an object.');
  const keys = [...Object.keys(defaults), ...tracks, 'input', 'out', 'subs', 'scenes', 'effects'];
  for (const key of Object.keys(raw))
    if (!keys.includes(key)) throw new Error('Unknown setting: ' + key);
  const job = { ...defaults, ...raw };
  if (typeof job.eco !== 'boolean') throw new Error('eco must be true or false.');
  if (!['video', 'voice', 'auto'].includes(job.captionSync))
    throw new Error('Caption sync must be video, voice or auto.');
  if (job.captionSync !== 'video' && (!job.voice || !job.subs))
    throw new Error('Add a voice track and subtitles for caption sync.');
  if (raw.scenes !== undefined) {
    if (raw.input !== undefined) throw new Error('Use either input or scenes.');
    job.scenes = list(raw.scenes, 'Scenes', 100, ['input', 'duration'], (clip, label) => ({
      input: clip.input,
      duration: numberIn(clip.duration, 0.01, 3600, label + ' duration'),
    }));
    if (!job.scenes.length) throw new Error('Add at least one scene.');
    if (raw.duration !== undefined && raw.duration !== 'auto')
      throw new Error('Set duration on each scene or use auto with a voice track.');
    if (raw.duration !== 'auto') job.duration = job.scenes.reduce((sum, c) => sum + c.duration, 0);
  }
  job.effects = list(
    raw.effects === undefined ? [] : raw.effects,
    'Effects',
    job.sfx ? 15 : 16,
    ['file', 'at', 'gain'],
    ({ file, at = 0, gain = 65 }, label) => ({
      file,
      at: numberIn(at, 0, 3600, label + ' start'),
      gain: numberIn(gain, 0, 200, label + ' gain'),
    })
  );
  [job.width, job.height] = pickSize(job.size, job.aspect);
  if (typeof job.preset !== 'string' || !Object.hasOwn(presets, job.preset))
    throw new Error('Preset must be draft, balanced or master.');
  job.fps = numberIn(job.fps, 1, 60, 'FPS', true);
  if (job.duration !== 'auto')
    job.duration = numberIn(job.duration, 0.01, 3600, 'Duration (seconds)');
  if (job.duration === 'auto' && !job.voice)
    throw new Error('Add a voice track to match its duration.');
  for (const key of tracks)
    job[key + 'Gain'] = numberIn(job[key + 'Gain'], 0, 200, key + ' volume');
  for (const key of ['sfxAt', 'voiceAt']) job[key] = numberIn(job[key], 0, 3600, key);
  return job;
}

export async function inputFile(base, value, label) {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Choose a file for ${label}.`);
  const file = path.resolve(base, value);
  if (!(await stat(file).catch(() => null))?.isFile())
    throw new Error(`${label} file not found: ${file}`);
  return file;
}

export async function files(raw, base = process.cwd()) {
  const job = settings(raw);
  async function html(value) {
    const input = await inputFile(base, value, 'HTML');
    if (!/\.html?$/i.test(input)) throw new Error('Input must be .html or .htm');
    return input;
  }
  if (job.scenes) for (const clip of job.scenes) clip.input = await html(clip.input);
  else job.input = await html(job.input);
  for (const fx of job.effects) fx.file = await inputFile(base, fx.file, 'Effect');
  for (const key of [...tracks, 'subs'])
    if (job[key]) job[key] = await inputFile(base, job[key], key);
  if (
    job.subs &&
    !/\.srt$/i.test(job.subs) &&
    !(job.captionSync === 'auto' && /\.txt$/i.test(job.subs))
  )
    throw new Error('Choose UTF-8 SRT, or use auto caption sync for a .txt transcript.');
  if (job.out && typeof job.out !== 'string') throw new Error('Output must be a file path.');
  job.out = path.resolve(
    base,
    job.out || path.join('renders', (job.scenes ? 'timeline' : path.parse(job.input).name) + '.mp4')
  );
  if (!/\.mp4$/i.test(job.out)) throw new Error('Output name must end in .mp4');
  return job;
}

export async function exists(file) {
  try {
    await access(file);
    return true;
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
}

export function timeline(job, seconds) {
  const duration = job.duration === 'auto' ? seconds + job.voiceAt : job.duration;
  if (!(duration > 0 && duration <= 3600))
    throw new Error('Duration must be positive and at most one hour.');
  const frames = Math.max(1, Math.ceil(duration * job.fps - 1e-8));
  const ready = { ...job, frames, duration: frames / job.fps };
  for (const [i, fx] of job.effects.entries())
    if (fx.at >= ready.duration)
      throw new Error('Effect #' + (i + 1) + ' starts outside the timeline.');
  if (job.scenes) {
    if (frames < job.scenes.length) throw new Error('Allow at least one frame per scene.');
    ready.cuts = planCuts(job.scenes, frames, job.fps, job.duration === 'auto');
  }
  return ready;
}

// Serialized into Studio. Rounding cumulative boundaries avoids drift.
export function planCuts(scenes, frames, fps, auto) {
  const weight = scenes.reduce((sum, c) => sum + c.duration, 0);
  let elapsed = 0,
    end = 0;
  return scenes.map((clip, i) => {
    const start = end;
    elapsed += clip.duration;
    const target = auto ? (elapsed / weight) * frames : elapsed * fps;
    const remaining = scenes.length - i - 1;
    end = remaining
      ? Math.min(frames - remaining, Math.max(start + 1, Math.round(target)))
      : frames;
    return { input: clip.input, start, frames: end - start };
  });
}
