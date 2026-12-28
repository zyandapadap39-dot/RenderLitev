import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { binary } from '../src/media.js';
export const exec = promisify(execFile);

export async function tempScene(t) {
  const dir = await mkdtemp(path.join(tmpdir(), 'renderlite test '));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const input = path.join(dir, 'demo scene.html'),
    audio = path.join(dir, 'ping.wav'),
    subs = path.join(dir, 'words.srt');
  await writeFile(
    input,
    '<!doctype html><body style="background:#0d2040"><script src="./color.js"></script></body>'
  );
  await writeFile(
    path.join(dir, 'color.js'),
    'window.renderFrame=(time)=>{document.body.style.backgroundColor=time<.2?"#062044":"#ff5d07"};'
  );
  await writeFile(subs, '1\n00:00:00,050 --> 00:00:00,180\nNandito ang buwan\n');
  await exec(binary('ffmpeg'), [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=450:duration=0.3:sample_rate=48000',
    audio,
  ]);
  return { dir, input, audio, subs };
}
export async function info(out) {
  const data = await exec(binary('ffprobe'), [
    '-v',
    'error',
    '-show_streams',
    '-show_format',
    '-of',
    'json',
    out,
  ]);
  return JSON.parse(data.stdout);
}
