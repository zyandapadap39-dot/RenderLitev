import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { root, files, exists, planCuts, tracks } from './config.js';
import { checkMedia, probe, completeTiming, detectSpeech } from './media.js';
import { composition } from './composition.js';
import { openBrowser } from './browser.js';
import { render } from './engine.js';

const ui = pathToFileURL(path.join(root, 'studio', 'index.html')).href;
const sources = ['input', 'subs', ...tracks];
export function outputName(value) {
  const name = String(value || '')
    .trim()
    .replace(/\.mp4$/i, '');
  if (
    !name ||
    name.length > 100 ||
    /[\\/:*?"<>|\x00-\x1f]/.test(name) ||
    /[. ]$/.test(name) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)
  )
    throw new Error('Choose a simple output name of 1–100 characters.');
  return name + '.mp4';
}

async function openFolder(dir) {
  await mkdir(dir, { recursive: true });
  const program =
    process.platform === 'win32'
      ? 'explorer.exe'
      : process.platform === 'darwin'
        ? 'open'
        : 'xdg-open';
  return new Promise((resolve, reject) => {
    const child = spawn(program, [dir], { detached: true, stdio: 'ignore' });
    child.once('error', reject);
    child.once('spawn', () => {
      child.unref();
      resolve();
    });
  });
}

export async function studio({
  headless = false,
  onReady,
  signal,
  outputDir = path.join(root, 'renders'),
} = {}) {
  const shell = await openBrowser(headless);
  let worker,
    stage,
    previewId,
    active,
    closing = false,
    stopRequested = false;
  const allow = new Map();
  const examples = [
    'orbit',
    'kinetic',
    'helix',
    'gears',
    'rebound',
    'court',
    'stickman',
    'turbine',
    'saturn',
  ];
  for (const name of examples)
    allow.set(name, { kind: 'input', file: path.join(root, 'examples', name, 'index.html') });
  const ff = await checkMedia().then(
    () => null,
    (e) => e.message
  );
  let done;
  const closed = new Promise((resolve) => {
    done = resolve;
  });
  const stop = () => {
    closing = true;
    active?.abort();
    done();
  };
  let current = Promise.resolve();
  const sequence = (fn) => {
    const task = current.then(fn);
    current = task.catch(() => {});
    return task;
  };
  const dropPreview = async () => {
    await stage?.close();
    stage = undefined;
    previewId = undefined;
  };
  try {
    const page = await shell.newPage({ viewport: headless ? { width: 1366, height: 830 } : null });
    shell.on('disconnected', stop);
    page.on('close', stop);
    signal?.addEventListener('abort', stop, { once: true });
    const cdp = await page.context().newCDPSession(page);
    async function selected(kind) {
      if (!sources.includes(kind)) throw new Error('Unknown input type.');
      // Resolve only the user's selection from this Studio window. No path prompt is exposed to a scene.
      const { result } = await cdp.send('Runtime.evaluate', {
        expression: `document.getElementById('pick-${kind}').files[0]`,
      });
      if (!result.objectId) throw new Error('Select a local file first.');
      try {
        const { path: file } = await cdp.send('DOM.getFileInfo', { objectId: result.objectId });
        if (kind === 'input' && !/\.html?$/i.test(file))
          throw new Error('Choose an HTML document.');
        if (kind === 'subs' && !/\.(srt|txt)$/i.test(file))
          throw new Error('Choose UTF-8 SRT or TXT.');
        const seconds = tracks.includes(kind) ? await probe(file) : 0;
        const id = randomUUID();
        allow.set(id, { kind, file, seconds });
        return { id, seconds, name: path.basename(file) };
      } finally {
        await cdp.send('Runtime.releaseObject', { objectId: result.objectId });
      }
    }
    function resolveJob(raw) {
      const job = { ...raw };
      function resolve(id, kind) {
        const picked = allow.get(id);
        if (picked?.kind !== kind) throw new Error('Choose a valid ' + kind + ' file.');
        return picked.file;
      }
      // Nested inputs also require Studio file picker IDs.
      for (const key of sources) if (job[key]) job[key] = resolve(job[key], key);
      if (job.scenes)
        job.scenes = job.scenes.map((c) => ({ ...c, input: resolve(c.input, 'input') }));
      if (job.effects)
        job.effects = job.effects.map((e) => ({ ...e, file: resolve(e.file, 'sfx') }));
      job.out = path.join(outputDir, outputName(raw.out));
      return job;
    }
    async function draw({ job, frame, refresh }) {
      if (closing || active) return null;
      const key = JSON.stringify(job);
      if (refresh || previewId !== key || !stage) {
        await dropPreview();
        const request = await files(resolveJob(job));
        const voice = allow.get(job.voice);
        if (request.captionSync === 'auto' && (refresh || !voice.regions))
          voice.regions = await detectSpeech(voice.file, voice.seconds, signal);
        const ready = await completeTiming(request, signal, {
          preview: true,
          voiceSeconds: voice?.seconds,
          regions: voice?.regions,
        });
        worker ??= await openBrowser();
        stage = composition(worker, ready, { preview: true, signal });
        previewId = key;
      }
      try {
        return 'data:image/jpeg;base64,' + (await stage.grab(frame)).toString('base64');
      } catch (e) {
        await dropPreview();
        throw e;
      }
    }
    async function encode(job) {
      if (closing || stopRequested) throw new Error('Cancelled.');
      active = new AbortController();
      try {
        await dropPreview();
        if (ff) throw new Error(ff);
        const ready = resolveJob(job);
        const stem = ready.out.slice(0, -4);
        for (let i = 2; await exists(ready.out); i++) ready.out = stem + '-' + i + '.mp4';
        worker ??= await openBrowser();
        let then = 0;
        const finished = await render(ready, {
          browser: worker,
          signal: active.signal,
          progress(data) {
            if (Date.now() - then > 180 || data.frame === data.total) {
              then = Date.now();
              page.evaluate((info) => window.progress(info), data).catch(() => {});
            }
          },
        });
        return path.basename(finished.out);
      } finally {
        active = null;
      }
    }
    await page.exposeBinding('rl', async ({ frame }, cmd, data) => {
      if (frame !== page.mainFrame() || frame.url() !== ui)
        throw new Error('Only Studio can use this function.');
      switch (cmd) {
        case 'info':
          return { ff, outputDir };
        case 'pick':
          return selected(data);
        case 'folder':
          return openFolder(outputDir);
        case 'preview':
          return sequence(() => draw(data));
        case 'cancel':
          stopRequested = true;
          active?.abort();
          return;
        case 'export':
          stopRequested = false;
          return sequence(() => encode(data));
        default:
          throw new Error('Unknown Studio command.');
      }
    });
    await page.addInitScript({ content: 'window.planCuts = ' + planCuts.toString() });
    await page.goto(ui);
    console.log('RenderLite Studio is open. Close its tab to quit.');
    if (signal?.aborted) stop();
    if (onReady) await onReady(page);
    else await closed;
  } finally {
    stop();
    signal?.removeEventListener('abort', stop);
    await current;
    await dropPreview();
    await worker?.close().catch(() => {});
    await shell.close().catch(() => {});
  }
}
