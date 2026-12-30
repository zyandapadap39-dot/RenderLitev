import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readdir, writeFile, readFile } from 'node:fs/promises';
import { studio } from '../src/studio.js';
import { tempScene, info } from './fixtures.js';

test('Studio picks local files, matches voice duration, exports and protects existing output', async (t) => {
  const { dir, input, audio, subs } = await tempScene(t);
  const original = path.join(dir, 'video.mp4');
  await writeFile(original, 'keep');
  const errors = [];
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(20000);
      await page.locator('#preview').waitFor({ state: 'visible' });
      await page.locator('#next').click();
      assert.equal(await page.locator('#scrub').inputValue(), '1');
      await page.locator('#pick-input').setInputFiles(input);
      await page.waitForFunction(
        () => document.getElementById('sourceName').textContent === 'demo scene.html'
      );
      for (const [key, file] of [
        ['subs', subs],
        ['voice', audio],
      ]) {
        await page.locator('#pick-' + key).setInputFiles(file);
        await page.locator('#mixer[open] .primary').click();
      }
      await page.locator('#auto').check();
      await page.locator('[data-aspect=tall]').click();
      await page.selectOption('#preset', 'draft');
      await page.fill('#name', 'video');
      await page.click('#add');
      await page.click('#queueTab');
      await page.click('#run');
      await page.locator('.job .done, .job .failed').waitFor({ timeout: 45000 });
      assert.equal(
        await page.locator('.job .failed').count(),
        0,
        await page.locator('.job').innerText()
      );
      assert.deepEqual(errors, []);
    },
  });
  assert.equal(await readFile(original, 'utf8'), 'keep');
  assert.ok((await readdir(dir)).includes('video-2.mp4'));
  const { streams } = await info(path.join(dir, 'video-2.mp4'));
  assert.deepEqual([streams[0].width, streams[0].height, streams[0].nb_frames], [720, 1280, '9']);
  assert.equal(streams[1].codec_name, 'aac');
});

test('Studio stops queued work without leaving temporary files', async (t) => {
  const { dir } = await tempScene(t);
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      page.setDefaultTimeout(20000);
      await page.locator('#preview').waitFor({ state: 'visible' });
      await page.click('#export');
      await page.waitForFunction(() => document.querySelector('#progress')?.value > 0);
      await page.click('#run');
      await page.locator('.job .cancelled').waitFor();
      await page.click('#backToStudio');
      await page.locator('#preview').waitFor();
    },
  });
  assert.equal(
    (await readdir(dir)).some((name) => name.endsWith('.mp4')),
    false
  );
});

test('Studio can preview Saturn in 3D and seek to a different frame', async (t) => {
  const { dir } = await tempScene(t);
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      await page.selectOption('#examples', 'saturn');
      await page.locator('#preview').waitFor();
      assert.equal(await page.textContent('#sourceName'), 'saturn / index.html');
      const first = await page.getAttribute('#preview', 'src');
      await page.fill('#scrub', '30');
      await page.waitForFunction((src) => {
        const img = document.getElementById('preview');
        return !img.hidden && img.src !== src && img.naturalWidth > 0;
      }, first);
    },
  });
});

test('Midnight Court is available for both replacement and insertion in Studio', async (t) => {
  const { dir } = await tempScene(t);
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      await page.selectOption('#examples', 'court');
      await page.locator('#preview').waitFor();
      assert.equal(await page.textContent('#sourceName'), 'court / index.html');
      await page.click('#addClip');
      await page.selectOption('#clipSource', 'court');
      await page.click('#insertClip');
      assert.equal(await page.textContent('#cutCount'), '2 scenes');
      await page.locator('#preview').waitFor();
    },
  });
});
