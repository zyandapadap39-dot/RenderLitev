// Reuse the draft project, adding a generated score and two timed accents.
import path from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { render } from '../src/engine.js';
import { binary } from '../src/media.js';
import { root } from '../src/config.js';
import { score } from './score.js';
import { verifyVideo } from './verify-video.js';

const exec = promisify(execFile);
const base = path.join(root, 'examples');
const project = JSON.parse(await readFile(path.join(base, 'timeline.json'), 'utf8'));
const tmp = await mkdtemp(path.join(tmpdir(), 'renderlite-timeline-'));
const controller = new AbortController();
const { signal } = controller;
const cancel = () => controller.abort(new Error('Cancelled.'));
process.once('SIGINT', cancel);
try {
  const theme = path.join(tmp, 'theme.wav'),
    music = path.join(tmp, 'score.wav');
  const air = path.join(tmp, 'air.wav'),
    bell = path.join(tmp, 'bell.wav');
  await writeFile(theme, score());
  async function audio(args) {
    await exec(binary('ffmpeg'), ['-nostdin', '-v', 'error', ...args], {
      signal,
      windowsHide: true,
    });
  }
  await audio(['-i', theme, '-af', 'atempo=0.8,apad,atrim=duration=10', music]);
  await audio([
    '-f',
    'lavfi',
    '-i',
    'anoisesrc=color=pink:duration=0.8:seed=7:sample_rate=48000',
    '-af',
    'highpass=f=500,lowpass=f=4800,afade=t=in:d=0.28,afade=t=out:st=0.28:d=0.52',
    air,
  ]);
  await audio([
    '-f',
    'lavfi',
    '-i',
    'aevalsrc=(0.24*sin(2*PI*880*t)+0.1*sin(2*PI*1320*t))*exp(-4*t):s=48000:d=1.4',
    '-af',
    'afade=t=in:d=0.012',
    bell,
  ]);
  const result = await render(
    {
      ...project,
      size: 720,
      fps: 24,
      preset: 'balanced',
      eco: false,
      out: '../renders/timeline-demo.mp4',
      music,
      musicGain: 64,
      effects: [
        { file: air, at: 2.72, gain: 58 },
        { file: bell, at: 7, gain: 50 },
      ],
    },
    {
      base,
      signal,
      progress: ({ frame, total }) => {
        if (frame % 24 === 0) console.log(frame + ' / ' + total + ' frames');
      },
    }
  );
  console.log(
    result.out,
    await verifyVideo(result.out, { size: '1280x720', fps: 24, frames: 240, audio: true })
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = signal.aborted ? 130 : 1;
} finally {
  process.removeListener('SIGINT', cancel);
  await rm(tmp, { recursive: true, force: true });
}
