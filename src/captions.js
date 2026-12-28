import { readFile } from 'node:fs/promises';

function seconds(value) {
  const m = /^(\d{1,3}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(value);
  if (!m) throw new Error('Invalid SRT timestamp: ' + value);
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

export function parseSrt(source) {
  const text = source
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (!text) throw new Error('The SRT file is empty.');
  return text
    .split(/\n[ \t]*\n+/)
    .map((block, i) => {
      const lines = block.trim().split('\n');
      if (/^\d+$/.test(lines[0].trim())) lines.shift();
      const range = lines
        .shift()
        .trim()
        .split(/\s*-->\s*/);
      if (range.length !== 2 || !lines.length) throw new Error(`Invalid SRT cue ${i + 1}.`);
      const start = seconds(range[0]),
        end = seconds(range[1]);
      if (end <= start) throw new Error(`SRT cue ${i + 1} must end after it starts.`);
      return { start, end, text: lines.join('\n').replace(/<\/?[ibu]>/gi, '') };
    })
    .sort((a, b) => a.start - b.start);
}

export async function readCaptions(file) {
  if (!file) return [];
  const bytes = await readFile(file);
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Subtitles must use UTF-8 encoding.');
  }
  if (/\.txt$/i.test(file)) {
    const lines = text
      .split(/\r\n?|\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.length) throw new Error('The transcript is empty.');
    return lines.map((text) => ({ text }));
  }
  return parseSrt(text);
}

// FFmpeg may omit a final silence_end at EOF.
export function speechRegions(metadata, duration) {
  const regions = [];
  let start = 0,
    silent = false;
  for (const [, event, seconds] of metadata.matchAll(/^lavfi\.silence_(start|end)=([^\s]+)/gm)) {
    const at = Math.min(duration, Math.max(0, Number(seconds)));
    if (!Number.isFinite(at)) throw new Error('Invalid pause timing in the voice track.');
    if (event === 'start') {
      if (!silent && at > start) regions.push({ start, end: at });
      silent = true;
    } else {
      start = at;
      silent = false;
    }
  }
  if (!silent && start < duration) regions.push({ start, end: duration });
  if (!regions.length)
    throw new Error('No speech detected. Check the voice level or use timed SRT.');
  return regions;
}

// Match phrases directly when possible. Otherwise divide voiced time by cue weights.
// At a boundary, close the old caption before the pause and open the next after it.
export function alignCaptions(cues, regions, offset = 0) {
  const weights = cues.map((c) =>
    c.end === undefined ? Math.max(1, c.text.split(/\s+/).length) : c.end - c.start
  );
  const total = weights.reduce((a, b) => a + b, 0);
  const span = regions.reduce((a, r) => a + r.end - r.start, 0);
  let sum = 0,
    index = 0,
    consumed = 0;
  function at(t, next) {
    while (index < regions.length - 1) {
      const edge = consumed + regions[index].end - regions[index].start;
      if (next ? t < edge - 1e-9 : t <= edge + 1e-9) break;
      consumed = edge;
      index++;
    }
    const { start, end } = regions[index];
    return Math.min(end, start + Math.max(0, t - consumed));
  }
  return cues.map(({ text }, i) => {
    if (regions.length === cues.length)
      return { text, start: offset + regions[i].start, end: offset + regions[i].end };
    const start = at((sum / total) * span, true);
    sum += weights[i];
    return { text, start: offset + start, end: offset + at((sum / total) * span, false) };
  });
}
