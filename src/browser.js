import { chromium } from 'playwright';
import path from 'node:path';
import { readFile, realpath, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { root, presets } from './config.js';
import { readCaptions } from './captions.js';
import { installClock } from './clock.js';

const origin = 'https://scene.renderlite.invalid';
const engineDir = path.join(root, 'node_modules', 'three', 'build');
const font = path.join(
  root,
  'node_modules',
  '@fontsource-variable',
  'manrope',
  'files',
  'manrope-latin-wght-normal.woff2'
);

export function launchOptions(headless = true) {
  const args = headless ? ['--use-angle=swiftshader'] : ['--window-size=1360,880'];
  return {
    headless,
    args,
    chromiumSandbox: true,
    ignoreDefaultArgs: headless ? [] : ['--enable-automation'],
  };
}

export async function openBrowser(headless = true) {
  const options = launchOptions(headless);
  const custom = process.env.RENDERLITE_BROWSER;
  const installed = chromium.executablePath();
  const candidates = custom
    ? [{ executablePath: custom }]
    : [
        ...(existsSync(installed) ? [{ executablePath: installed }] : []),
        ...(process.platform === 'win32' ? [{ channel: 'msedge' }] : []),
        { channel: 'chrome' },
        {},
      ];
  let firstError;
  for (const choice of candidates) {
    try {
      return await chromium.launch({ ...options, ...choice });
    } catch (e) {
      firstError ??= e;
    }
  }
  throw new Error(
    'Could not launch a browser. Install Chromium with "npx playwright install chromium" or set RENDERLITE_BROWSER to a browser executable.\n' +
      firstError.message.slice(0, 750)
  );
}

const types = {
  '.html': 'text/html',
  '.htm': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export async function localAsset(base, url) {
  const address = new URL(url);
  if (address.origin !== origin)
    throw new Error('External resource blocked. Bundle assets locally: ' + address.origin);
  const key = decodeURIComponent(address.pathname).slice(1);
  if (key === '@renderlite/motion.js') return path.join(root, 'src', 'motion.js');
  if (key === '@renderlite/manrope.woff2') return font;
  if (/^@renderlite\/three\.(core|module)(\.min)?\.js$/.test(key))
    return path.join(engineDir, path.basename(key));
  if (
    key.includes('\\') ||
    key.includes(':') ||
    key.includes('\0') ||
    key.split('/').some((p) => p.startsWith('.'))
  ) {
    throw new Error('Invalid asset path: ' + key);
  }
  const requested = path.resolve(base, key);
  const relative = path.relative(base, requested);
  if (path.isAbsolute(relative) || relative === '..' || relative.startsWith('..' + path.sep))
    throw new Error('Asset outside scene folder: ' + key);
  const target = await realpath(requested);
  const rel = path.relative(base, target);
  if (
    path.isAbsolute(rel) ||
    rel.split(path.sep).some((part) => part.startsWith('.')) ||
    !(await stat(target)).isFile()
  ) {
    throw new Error('Asset outside scene folder: ' + key);
  }
  return target;
}

async function withTimeout(task, ms, label) {
  let timer;
  try {
    return await Promise.race([
      task,
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(new Error(label + ' timed out. Check the scene and its renderReady promise.')),
          ms
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function scene(browser, job, { preview = false, signal } = {}) {
  const base = await realpath(path.dirname(job.input));
  const cues = job.cues ?? (await readCaptions(job.subs));
  const { width, height, fps, frames, duration } = job;
  const draft = job.preset === 'draft';
  const scale = preview
    ? Math.min(
        1,
        (job.eco ? 480 : draft ? 640 : 1000) / width,
        (job.eco ? 320 : draft ? 480 : 720) / height
      )
    : 1;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    serviceWorkers: 'block',
    acceptDownloads: false,
    locale: 'en-US',
    timezoneId: 'UTC',
  });
  const close = async () => {
    signal?.removeEventListener('abort', close);
    await context.close().catch(() => {});
  };
  signal?.addEventListener('abort', close, { once: true });
  let problem;
  try {
    signal?.throwIfAborted();
    const page = await context.newPage();
    page.on('pageerror', (e) => {
      problem ??= new Error('Scene error: ' + e.message);
    });
    context.on('page', (p) => {
      if (p !== page) p.close().catch(() => {});
    });
    page.on('dialog', (dialog) => {
      problem ??= new Error('Remove interactive dialogs before rendering.');
      dialog.dismiss().catch(() => {});
    });
    await context.routeWebSocket('**/*', (ws) => ws.close());
    await context.route('**/*', async (route) => {
      const req = route.request();
      try {
        if (req.method() !== 'GET') throw new Error('Only local GET requests are supported.');
        if (new URL(req.url()).pathname === '/favicon.ico')
          return await route.fulfill({ status: 204 });
        const file = await localAsset(base, req.url());
        const mime = types[path.extname(file).toLowerCase()] || 'application/octet-stream';
        await route.fulfill({
          body: await readFile(file),
          contentType: mime,
          headers: {
            'Content-Security-Policy':
              "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; worker-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'self'; form-action 'none'",
          },
        });
      } catch (e) {
        problem ??= new Error('Could not load scene asset: ' + e.message);
        await route.abort().catch(() => {});
      }
    });
    await page.addInitScript(installClock, {
      fps,
      frames,
      duration,
      cues,
      hasCaptions: Boolean(job.subs || cues.length),
      eco: job.eco,
      draft,
      preview,
      startFrame: job.startFrame,
      sceneIndex: job.sceneIndex,
    });
    await page
      .goto(origin + '/' + encodeURIComponent(path.basename(job.input)), {
        waitUntil: 'load',
        timeout: 30000,
      })
      .catch((e) => {
        throw problem || e;
      });
    await withTimeout(
      page.evaluate(async () => {
        await window.renderReady;
        await document.fonts.ready;
        await Promise.all(
          [...document.images]
            .filter((img) => img.currentSrc || img.src)
            .map(async (img) => {
              try {
                img.loading = 'eager';
                await img.decode();
              } catch {
                throw new Error('An image could not be decoded. Check the scene assets.');
              }
            })
        );
      }),
      20000,
      'Loading'
    );
    if (problem) throw problem;
    const cdp = await context.newCDPSession(page);
    const { format, quality } = preview
      ? { format: 'jpeg', quality: job.eco ? 74 : 87 }
      : presets[job.preset];
    let current = -1;
    async function capture(index) {
      if (index > current) {
        const blocked = await page.evaluate(async (i) => {
          await window.__renderliteStep(i);
          return window.__rlBlocked;
        }, index);
        if (blocked) throw new Error('External resource blocked. Use local assets: ' + blocked);
        current = index;
      }
      if (problem) throw problem;
      const { data } = await cdp.send('Page.captureScreenshot', {
        format,
        quality,
        optimizeForSpeed: true,
      });
      if (problem) throw problem;
      return Buffer.from(data, 'base64');
    }
    return {
      close,
      get frame() {
        return current;
      },
      async grab(index) {
        signal?.throwIfAborted();
        if (!Number.isInteger(index) || index < current || index >= frames)
          throw new Error('Frame is outside the timeline.');
        return withTimeout(capture(index), 30000, 'Frame ' + index);
      },
    };
  } catch (e) {
    await close();
    throw e;
  }
}
