import { readCaptions } from '../src/captions.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { writeFile, readdir, readFile, cp } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { openBrowser, scene } from '../src/browser.js';
import { files, timeline, root } from '../src/config.js';
import { render } from '../src/engine.js';
import { binary } from '../src/media.js';
import { tempScene, info, exec } from './fixtures.js';

let browser;
before(async () => {
  browser = await openBrowser();
});
after(async () => {
  await browser?.close();
});

test('renders a local script, captions and three audio layers, with automatic duration', async (t) => {
  const { dir, input, subs, audio } = await tempScene(t);
  const out = path.join(dir, 'mixed.mp4');
  const job = {
    input,
    subs,
    voice: audio,
    music: audio,
    sfx: audio,
    sfxAt: 0.22,
    voiceAt: 0.1,
    duration: 'auto',
    out,
    size: '320x180',
    aspect: 'tall',
    fps: 10,
    preset: 'draft',
  };
  const result = await render(job, { browser });
  assert.equal(result.frames, 4);
  const { streams, format } = await info(out);
  assert.deepEqual(
    streams.map((s) => s.codec_name),
    ['h264', 'aac']
  );
  assert.equal(streams[0].width, 180);
  assert.equal(streams[0].height, 320);
  assert.equal(streams[0].nb_frames, '4');
  assert.ok(Math.abs(Number(format.duration) - 0.4) < 0.05);
  const { stdout } = await exec(
    binary('ffmpeg'),
    ['-v', 'error', '-i', out, '-vf', 'scale=1:1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
    { encoding: 'buffer' }
  );
  assert.equal(stdout.length, 12);
  assert.ok(
    stdout[0] < stdout[2] && stdout[9] > stdout[11],
    'Timeline must change from blue to orange'
  );
  await assert.rejects(render(job, { browser }), /already exists/);
});

test('captions appear only while their cue is active', async (t) => {
  const { input, subs } = await tempScene(t);
  const job = timeline(await files({ input, subs, duration: 1, fps: 10, size: '320x180' }));
  const s = await scene(browser, job);
  try {
    const a = await s.grab(0),
      b = await s.grab(1);
    assert.ok(b.length > a.length + 100, 'caption draws visible text on a flat background');
  } finally {
    await s.close();
  }
});

test('CSS animations, animation callbacks, timers and virtual time advance together', async (t) => {
  const { input } = await tempScene(t);
  await writeFile(
    input,
    `<!doctype html><style>body{animation:fade 1s linear both}@keyframes fade{from{background:black}to{background:white}}</style>
  <body><script>let step=0,late=false;const start=Date.now();
  setTimeout(()=>late=true,230);
  function tick(t){if(Math.abs(t-performance.now())>.01)throw Error('clock mismatch');step++;requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
  window.renderFrame=(time,m)=>{
    if(step!==m.frame+1||late!==(time>=.23)||Math.abs(Date.now()-start-time*1000)>1)throw Error('timer drift');
  };</script>`
  );
  const s = await scene(
    browser,
    timeline(await files({ input, duration: 1, fps: 10, size: '160x90' }))
  );
  try {
    const a = await s.grab(0),
      b = await s.grab(5);
    assert.notDeepEqual(a, b);
  } finally {
    await s.close();
  }
});

test('Three.js draws distinct WebGL frames without a CDN', async () => {
  const input = path.join(root, 'examples/helix/index.html');
  const s = await scene(
    browser,
    timeline(await files({ input, duration: 1, fps: 4, size: '320x180' }))
  );
  try {
    const a = await s.grab(0),
      b = await s.grab(1);
    assert.ok(a.length > 1000);
    assert.notDeepEqual(a, b);
  } finally {
    await s.close();
  }
});

test('cancel removes temporary output, leaves the input alone', async (t) => {
  const { dir, input } = await tempScene(t);
  const controller = new AbortController(),
    out = path.join(dir, 'cancelled.mp4');
  await assert.rejects(
    render(
      { input, out, size: '160x90' },
      {
        browser,
        signal: controller.signal,
        progress: ({ frame }) => {
          if (frame === 1) controller.abort();
        },
      }
    ),
    { name: 'AbortError' }
  );
  assert.equal(
    (await readdir(dir)).some((name) => name.endsWith('.mp4')),
    false
  );
  assert.match(await readFile(input, 'utf8'), /color.js/);
});

test('reports a scene error and leaves no partial MP4', async (t) => {
  const { dir, input } = await tempScene(t);
  await writeFile(input, '<script>window.renderFrame=()=>{throw Error("scene exploded")}</script>');
  await assert.rejects(
    render({ input, out: path.join(dir, 'bad.mp4'), size: '160x90' }, { browser }),
    /scene exploded/
  );
  assert.equal(
    (await readdir(dir)).some((n) => n.endsWith('.mp4')),
    false
  );
});

test('batch accepts relative paths, continues after a bad job and exits nonzero', async (t) => {
  const { dir, input } = await tempScene(t),
    file = path.join(dir, 'jobs.json');
  const good = {
    input: path.basename(input),
    out: 'ok.mp4',
    size: '160x90',
    fps: 4,
    duration: 0.5,
  };
  await writeFile(file, JSON.stringify([{ ...good, input: 'missing.html' }, good]));
  await assert.rejects(
    exec(process.execPath, [path.join(root, 'src/cli.js'), 'batch', file]),
    (e) => e.code === 1 && e.stderr.includes('missing.html')
  );
  const data = await info(path.join(dir, 'ok.mp4'));
  assert.equal(data.streams.length, 1);
  assert.equal(data.streams[0].nb_frames, '2');
});

test('blocks remote scripts and explains how to load local dependencies', async (t) => {
  const { input } = await tempScene(t);
  await writeFile(
    input,
    '<!DOCTYPE html><script src="https://example.invalid/cartoon.js"></script>'
  );
  const s = await scene(browser, timeline(await files({ input, size: '160x90' })));
  try {
    await assert.rejects(s.grab(0), /External resource blocked/);
  } finally {
    await s.close();
  }
});

test('Midnight Court draft has 45 frames and redraws across the loop', async () => {
  const base = path.join(root, 'examples', 'court');
  const config = JSON.parse(await readFile(path.join(base, 'draft.json'), 'utf8'));
  const job = timeline(await files(config, base));
  assert.deepEqual([job.width, job.height, job.frames, job.eco], [360, 360, 45, true]);
  const court = await scene(browser, job);
  try {
    const first = await court.grab(0);
    const impact = await court.grab(7);
    const last = await court.grab(44);
    assert.notDeepEqual(first, impact);
    assert.notDeepEqual(last, impact);
  } finally {
    await court.close();
  }
});

test('the court editor downloads a local scene with the chosen settings and literal title', async (t) => {
  const { dir } = await tempScene(t);
  const page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });
  t.after(() => page.close());
  const pathToEditor = path.join(root, 'examples/court/playground.html');
  await page.goto(pathToFileURL(pathToEditor).href);
  assert.equal(await page.getAttribute('#play', 'aria-label'), 'Play');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.check('[value=sunset]');
  await page.check('[value=ice]');
  await page.check('[value=tall]');
  const title = 'A </script> & "B"';
  await page.fill('#title', title);
  assert.match(await page.textContent('#command'), /draft:vertical/);
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  assert.equal(download.suggestedFilename(), 'court.html');
  const input = path.join(dir, 'court.html');
  await download.saveAs(input);
  const notice = await readFile(path.join(root, 'LICENSE'), 'utf8');
  assert.ok((await readFile(input, 'utf8')).includes(notice.trim()));
  await page.click('#reset');
  assert.equal(await page.inputValue('#title'), 'Bounce Back');
  assert.ok(await page.isChecked('[value=square]'));
  await page.goto(pathToFileURL(input).href);
  assert.equal(await page.locator('script').count(), 1);
  assert.equal(await page.getAttribute('canvas', 'width'), '720');
  assert.equal(await page.getAttribute('canvas', 'height'), '1280');
  assert.ok((await page.getAttribute('canvas', 'aria-label')).includes(title));
  const job = timeline(await files({ input, duration: 3, fps: 15, size: 360, aspect: 'tall' }));
  const sceneFromDownload = await scene(browser, job);
  try {
    assert.notDeepEqual(await sceneFromDownload.grab(0), await sceneFromDownload.grab(7));
  } finally {
    await sceneFromDownload.close();
  }
});

test('stickman draft renders all four shots and hides sample words when subtitles are loaded', async (t) => {
  const { dir, subs } = await tempScene(t);
  const input = path.join(dir, 'index.html');
  const source = path.join(root, 'examples', 'stickman');
  await cp(source, dir, { recursive: true });
  // Use the public renderFrame hook to check both caption modes, including an SRT gap.
  await writeFile(
    path.join(dir, 'story.js'),
    (await readFile(path.join(source, 'story.js'), 'utf8')) +
      `
 const draw=window.renderFrame;
 window.renderFrame=(t,meta)=>{
   draw(t,meta);
   const word=document.querySelector('#word').textContent;
   if(window.renderSettings.hasCaptions&&word)throw Error('Double captions');
   if(!window.renderSettings.hasCaptions&&t===0&&word!=='Isang')throw Error('Missing caption');
 };
 window.renderFrame.seekable=true;`
  );
  const base = {
    input,
    duration: 8,
    fps: 10,
    size: '320x180',
    aspect: 'tall',
    preset: 'draft',
    eco: true,
  };
  const first = await scene(browser, timeline(await files(base)));
  const frames = [];
  try {
    for (const i of [0, 32, 46, 72]) frames.push(await first.grab(i));
  } finally {
    await first.close();
  }
  assert.equal(new Set(frames.map((x) => x.toString('base64'))).size, 4);
  const second = await scene(browser, timeline(await files({ ...base, subs })));
  try {
    assert.notDeepEqual(await second.grab(0), frames[0]);
    await second.grab(1);
    assert.notDeepEqual(await second.grab(46), frames[2]);
  } finally {
    await second.close();
  }
});

test('Dalawang Tasa tutorial keeps the narration, subtitles and three camera shots in sync', async () => {
  const dir = path.join(root, 'examples/dalawang-tasa');
  const project = JSON.parse(await readFile(path.join(dir, 'draft.json'), 'utf8'));
  const job = timeline(await files(project, dir));
  assert.equal(job.out, path.join(root, 'renders/dalawang-tasa.mp4'));
  assert.deepEqual([job.width, job.height, job.fps, job.frames], [360, 640, 15, 150]);
  const srt = await readCaptions(job.subs);
  const script = await readCaptions(path.join(dir, 'basahin.txt'));
  assert.equal(srt.length, 3);
  assert.deepEqual(
    srt.map((c) => c.text.replace(/\s+/g, ' ')),
    script.map((c) => c.text)
  );
  const stage = await scene(browser, job);
  try {
    const images = new Set();
    for (const cue of srt) {
      assert.ok(cue.start >= 0 && cue.end <= job.duration);
      const frame = Math.floor(((cue.start + cue.end) / 2) * job.fps);
      images.add((await stage.grab(frame)).toString('base64'));
    }
    assert.equal(images.size, 3);
  } finally {
    await stage.close();
  }
});
