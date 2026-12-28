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
  return parseSrt(text);
}
