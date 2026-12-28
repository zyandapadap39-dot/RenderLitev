// Use the public CLI with the existing locally synthesized music and a new SRT.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { root } from '../src/config.js';
import { verifyVideo } from './verify-video.js';
import { score } from './score.js';

const temp = await mkdtemp(path.join(tmpdir(), 'renderlite-gears-'));
const music = path.join(temp, 'music.wav');
const output = path.join(root, 'renders', 'gear-lab.mp4');
try {
  await writeFile(music, score());
  const args = [
    'src/cli.js',
    'render',
    'examples/gears/index.html',
    '--fps',
    '24',
    '--duration',
    '8',
    '--size',
    '720',
    '--aspect',
    'tall',
    '--preset',
    'balanced',
    '--music',
    music,
    '--music-gain',
    '82',
    '--subs',
    'examples/gears/labels.srt',
    '--out',
    output,
  ];
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', windowsHide: true });
    const cancel = () => child.kill('SIGINT');
    process.once('SIGINT', cancel);
    child.once('error', reject);
    child.once('close', (exit) => {
      process.removeListener('SIGINT', cancel);
      resolve(exit);
    });
  });
  if (code !== 0) throw new Error('Gear Lab did not complete. See the render message above.');
  console.log(await verifyVideo(output, { size: '720x1280', fps: 24, frames: 192, audio: true }));
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await rm(temp, { recursive: true, force: true });
}
