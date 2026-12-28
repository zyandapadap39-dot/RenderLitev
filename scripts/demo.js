import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { score } from './score.js';
import { render } from '../src/engine.js';
import { root } from '../src/config.js';

const temp = await mkdtemp(path.join(tmpdir(), 'renderlite-score-'));
const music = path.join(temp, 'orbit.wav');
const controller = new AbortController();
process.once('SIGINT', () => controller.abort());
try {
  await writeFile(music, score());
  const result = await render(
    {
      input: 'examples/orbit/index.html',
      out: 'renders/orbit.mp4',
      duration: 8,
      fps: 24,
      music,
      musicGain: 82,
    },
    {
      base: root,
      signal: controller.signal,
      progress({ frame, total }) {
        if (frame % 24 === 0) console.log('Orbit · ' + frame + ' / ' + total);
      },
    }
  );
  console.log('Saved', result.out);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await rm(temp, { recursive: true, force: true });
}
