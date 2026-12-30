// Reproducible sound design using local oscillators, seeded noise and RenderLite's score.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { render } from '../src/engine.js';
import { root } from '../src/config.js';
import { score } from './score.js';
import { verifyVideo } from './verify-video.js';

function pondSound() {
  const data = score();
  const rate = 48000;
  let seed = 475,
    smooth = 0;
  // Times follow the pellet, the two water impacts and the final reaction in story.js.
  for (let i = 0; i < 8 * rate; i++) {
    const t = i / rate;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    smooth += 0.24 * (noise - smooth);
    let fx = 0;
    const whistle = t - 1.33;
    if (whistle >= 0 && whistle < 0.67)
      fx +=
        0.078 *
        Math.sin((Math.PI * whistle) / 0.67) ** 2 *
        Math.sin(2 * Math.PI * (975 - 538 * whistle) * whistle);
    for (const [at, level] of [
      [2.09, 0.24],
      [4.19, 0.46],
      [5.16, 0.91],
    ]) {
      const age = t - at;
      if (age < 0 || age >= 1.03) continue;
      fx += level * 1.29 * (smooth + 0.095 * noise) * Math.min(1, age * 85) * Math.exp(-5.82 * age);
      for (let j = 0; j < 10; j++) {
        const u = age - 0.0063 * j * j;
        if (u < 0 || u > 0.135) continue;
        const phase = (274 + 87 * (j % 5) + 1497 * u) * u;
        fx += level * 0.215 * Math.sin(2 * Math.PI * phase) * Math.sin((Math.PI * u) / 0.135) ** 2;
      }
    }
    for (const [at, f] of [
      [6.32, 660],
      [6.51, 880],
      [6.71, 1318.51],
    ]) {
      const age = t - at;
      if (age >= 0)
        fx += 0.131 * Math.sin(2 * Math.PI * f * age) * Math.min(1, age * 150) * Math.exp(-6 * age);
    }
    for (const offset of [44 + 4 * i, 46 + 4 * i]) {
      const sample = 0.5 * data.readInt16LE(offset) + fx * 28800;
      data.writeInt16LE(Math.round(Math.tanh(sample / 32767) * 32767), offset);
    }
  }
  return data;
}

const hd = process.argv[2] === '--hd';
if (process.argv.length !== (hd ? 3 : 2)) throw new Error('Usage: npm run demo:stickman [-- --hd]');
const tmp = await mkdtemp(path.join(tmpdir(), 'renderlite-pond-'));
const controller = new AbortController();
const cancel = () => controller.abort(new Error('Cancelled.'));
process.once('SIGINT', cancel);
try {
  const music = path.join(tmp, 'pond.wav');
  await writeFile(music, pondSound());
  const fps = hd ? 30 : 15;
  const result = await render(
    {
      input: 'examples/stickman/index.html',
      duration: 8,
      aspect: 'tall',
      size: hd ? 720 : 360,
      fps,
      preset: hd ? 'balanced' : 'draft',
      eco: !hd,
      music,
      musicGain: 100,
      out: hd ? 'renders/stickman-hd.mp4' : 'renders/stickman.mp4',
    },
    {
      base: root,
      signal: controller.signal,
      progress: ({ frame, total }) => {
        if (frame % fps === 0) console.log(frame + ' / ' + total + ' frames');
      },
    }
  );
  console.log(
    result.out,
    await verifyVideo(result.out, {
      size: hd ? '720x1280' : '360x640',
      fps,
      frames: 8 * fps,
      audio: true,
    })
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = controller.signal.aborted ? 130 : 1;
} finally {
  process.removeListener('SIGINT', cancel);
  await rm(tmp, { recursive: true, force: true });
}
