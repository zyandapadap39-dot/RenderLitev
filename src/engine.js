import { mkdir, link, rm, copyFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { files, exists } from './config.js';
import { completeTiming, encoder } from './media.js';
import { composition } from './composition.js';
import { openBrowser } from './browser.js';

async function publish(tmp, out) {
  // Linking is atomic and never replaces a pre-existing render.
  try {
    await link(tmp, out);
  } catch (e) {
    if (!['EPERM', 'ENOSYS', 'EOPNOTSUPP', 'EXDEV'].includes(e.code)) throw e;
    await copyFile(tmp, out, constants.COPYFILE_EXCL);
  }
}

export async function render(raw, { base, signal, progress = () => {}, browser } = {}) {
  signal?.throwIfAborted();
  const job = await completeTiming(await files(raw, base), signal);
  if (await exists(job.out))
    throw new Error('Output already exists. Choose another name: ' + job.out);
  const dir = path.dirname(job.out);
  await mkdir(dir, { recursive: true });
  const tmp = path.join(dir, '.renderlite-' + randomUUID() + '.partial.mp4');
  const own = !browser;
  browser ??= await openBrowser();
  let stage, writer;
  try {
    progress({ frame: 0, total: job.frames });
    stage = composition(browser, job, { signal });
    writer = encoder(job, tmp, signal);
    for (let i = 0; i < job.frames; i++) {
      signal?.throwIfAborted();
      const image = await stage.grab(i);
      await writer.write(image);
      progress({ frame: i + 1, total: job.frames });
    }
    await writer.finish();
    signal?.throwIfAborted();
    await publish(tmp, job.out);
    return {
      out: job.out,
      frames: job.frames,
      duration: job.duration,
      width: job.width,
      height: job.height,
    };
  } catch (e) {
    signal?.throwIfAborted();
    throw e;
  } finally {
    await writer?.cancel();
    await stage?.close();
    if (own) await browser.close().catch(() => {});
    await rm(tmp, { force: true });
  }
}
