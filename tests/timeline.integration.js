import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { writeFile, readdir } from 'node:fs/promises';
import { exec, info, tempScene } from './fixtures.js';
import { root, files } from '../src/config.js';
import { binary, completeTiming } from '../src/media.js';
import { openBrowser } from '../src/browser.js';
import { composition } from '../src/composition.js';
import { render } from '../src/engine.js';
import { studio } from '../src/studio.js';

let browser;
before(async () => {
  browser = await openBrowser();
});
after(async () => {
  await browser?.close();
});
const cli = path.join(root, 'src', 'cli.js');
const draft = { size: '192x108', preset: 'draft', fps: 10, eco: true };
const ffmpeg = (args, options) => exec(binary('ffmpeg'), ['-v', 'error', ...args], options);

test('CLI project resets each clock and encodes overlapping, independently timed effects', async (t) => {
  const { dir, input, audio } = await tempScene(t);
  const out = path.join(dir, 'two.mp4');
  const scene = { input: path.basename(input), duration: 0.5 };
  await ffmpeg([
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=1200:duration=0.3:sample_rate=48000',
    path.join(dir, 'second.wav'),
  ]);
  await writeFile(
    path.join(dir, 'movie.json'),
    JSON.stringify({
      ...draft,
      scenes: [scene, scene],
      out: 'two.mp4',
      effects: [
        { file: path.basename(audio), at: 0.1, gain: 100 },
        { file: 'second.wav', at: 0.3, gain: 60 },
      ],
    })
  );
  await exec(process.execPath, [cli, 'project', path.join(dir, 'movie.json')], { timeout: 60000 });
  const { streams } = await info(out);
  assert.equal(streams[0].nb_frames, '10');
  assert.equal(streams[1].codec_name, 'aac');
  const { stdout: pixels } = await ffmpeg(
    ['-i', out, '-vf', 'scale=1:1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
    { encoding: 'buffer' }
  );
  assert.equal(pixels.length, 30);
  assert.deepEqual(
    Array.from({ length: 10 }, (_, i) => pixels[3 * i] > 150),
    [false, false, true, true, true, false, false, true, true, true]
  );
  const { stdout: audioBytes } = await ffmpeg(
    ['-i', out, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'],
    { encoding: 'buffer' }
  );
  function strength(at, hz) {
    let x = 0,
      y = 0;
    for (let i = 0; i < 2400; i++) {
      const s = audioBytes.readFloatLE(4 * (Math.round(at * 48000) + i));
      const a = (2 * Math.PI * hz * i) / 48000;
      x += s * Math.sin(a);
      y += s * Math.cos(a);
    }
    return Math.hypot(x, y) / 1200;
  }
  assert.ok(strength(0.02, 450) < 0.005 && strength(0.14, 450) > 0.04);
  assert.ok(
    strength(0.14, 1200) < 0.005 && strength(0.32, 1200) > 0.025 && strength(0.32, 450) > 0.04
  );
  assert.ok(
    strength(0.48, 450) < 0.005 && strength(0.48, 1200) > 0.025 && strength(0.72, 1200) < 0.005
  );
});

test('auto captions follow audio bursts, survive a cut and scrub backwards with one active context', async (t) => {
  const { dir, input, subs } = await tempScene(t);
  const voice = path.join(dir, 'voice.wav'),
    txt = path.join(dir, 'lines.txt');
  await ffmpeg([
    '-f',
    'lavfi',
    '-i',
    'sine=duration=1.4:sample_rate=48000',
    '-af',
    "volume='if(between(t,0.25,0.5)+between(t,0.8,1.1),1,0)':eval=frame",
    voice,
  ]);
  await writeFile(txt, 'Una\r\n\r\nPangalawa\n');
  await writeFile(
    input,
    `<!doctype html><body style="background:#102233"><script>
 window.renderFrame=(s,m)=>{
   if(s!==m.frame/10 || Math.abs(m.timelineTime-s-m.sceneIndex*.6)>.00001) throw Error('bad clock');
   if(!m.eco||!m.preview||!m.draft||!Object.isFrozen(window.renderSettings))throw Error('missing settings');
 };
 </script></body>`
  );
  const options = {
    ...draft,
    voice,
    voiceAt: 0.2,
    duration: 'auto',
    scenes: [
      { input, duration: 0.6 },
      { input, duration: 1 },
    ],
  };
  const job = await completeTiming(await files({ ...options, subs: txt, captionSync: 'auto' }));
  assert.equal(job.frames, 16);
  assert.equal(job.cuts[1].start, 6);
  for (const [i, expected] of [0.45, 0.7, 1, 1.3].entries()) {
    const actual = job.cues[Math.floor(i / 2)][i % 2 ? 'end' : 'start'];
    assert.ok(Math.abs(actual - expected) < 0.04, String(actual));
  }
  const stage = composition(browser, job, { preview: true });
  try {
    const blank = await stage.grab(1);
    const first = await stage.grab(5);
    assert.ok(!first.equals(blank));
    assert.ok(first.equals(await stage.grab(6)));
    assert.ok(blank.equals(await stage.grab(8)));
    const second = await stage.grab(11);
    assert.ok(!second.equals(first) && !second.equals(blank));
    assert.ok(first.equals(await stage.grab(5)));
    assert.equal(browser.contexts().length, 1);
  } finally {
    await stage.close();
  }
  const shifted = await completeTiming(await files({ ...options, subs, captionSync: 'voice' }));
  const original = await completeTiming(await files({ ...options, subs }));
  assert.equal(shifted.cues[0].start, 0.25);
  assert.equal(original.cues[0].start, 0.05);
});

test('render flags accept transcript auto-sync and reject silent narration without publishing output', async (t) => {
  const { dir, input, audio } = await tempScene(t);
  const txt = path.join(dir, 'lines.txt'),
    quiet = path.join(dir, 'silent.wav');
  await writeFile(txt, 'Sample caption');
  await ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:d=0.5', quiet]);
  const args = [
    cli,
    'render',
    input,
    '--duration',
    'auto',
    '--caption-sync',
    'auto',
    '--subs',
    txt,
    '--eco',
    '--size',
    '192x108',
    '--fps',
    '10',
    '--out',
    'voice.mp4',
    '--voice',
  ];
  await assert.rejects(exec(process.execPath, [...args, quiet], { cwd: dir }), /No speech/);
  await exec(process.execPath, [...args, audio], { cwd: dir });
  assert.equal((await info(path.join(dir, 'voice.mp4'))).streams[0].nb_frames, '3');
});

test('turbine example uses offline WebGL and a seekable camera track', async () => {
  const input = path.join(root, 'examples/turbine/index.html');
  const job = await completeTiming(await files({ ...draft, input, duration: 1 }));
  const stage = composition(browser, job);
  try {
    const start = await stage.grab(0);
    const middle = await stage.grab(5);
    assert.ok(!middle.equals(start));
    const page = browser.contexts()[0].pages()[0];
    assert.equal(await page.locator('#phase').textContent(), '02   EXPLODED VIEW');
    assert.equal(
      await page.evaluate(() => !!document.querySelector('canvas').getContext('webgl2')),
      true
    );
  } finally {
    await stage.close();
  }
});

test('a broken second scene identifies its index and cleans up the whole export', async (t) => {
  const { dir, input } = await tempScene(t);
  const bad = path.join(dir, 'bad.html');
  await writeFile(bad, '<script>window.renderFrame=()=>{throw Error("shot failed")}</script>');
  await assert.rejects(
    render(
      {
        ...draft,
        scenes: [
          { input, duration: 0.2 },
          { input: bad, duration: 0.2 },
        ],
        out: 'error.mp4',
      },
      { browser, base: dir }
    ),
    /Scene 2: .*shot failed/
  );
  assert.ok(!(await readdir(dir)).some((n) => n.endsWith('.mp4')));
  assert.equal(browser.contexts().length, 0);
});

test('Studio edits, reorders and exports two scenes with auto subtitles and two effects', async (t) => {
  const { dir, input, audio } = await tempScene(t);
  const txt = path.join(dir, 'lines.txt');
  await writeFile(txt, 'A short caption');
  const errors = [];
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      page.on('pageerror', (e) => errors.push(e.message));
      page.setDefaultTimeout(20000);
      await page.locator('#preview').waitFor();
      for (const [job, pattern] of [
        [{ scenes: [{ input, duration: 1 }] }, /valid input/],
        [{ input: 'orbit', effects: [{ file: audio }] }, /valid sfx/],
      ]) {
        await assert.rejects(
          page.evaluate((job) => window.rl('preview', { job, frame: 0 }), job),
          pattern
        );
      }
      await page.click('#quickDraft');
      assert.ok(await page.isChecked('#eco'));
      async function length() {
        await page.fill('#duration', '0.4');
        await page.press('#duration', 'Tab');
      }
      await length();
      for (const source of ['kinetic', 'copy']) {
        await page.click('#addClip');
        await page.selectOption('#clipSource', source);
        await page.click('#insertClip');
      }
      await page.click('#deleteClip');
      await length();
      assert.equal(await page.locator('#clips button').count(), 2);
      await page.click('#earlier');
      assert.match(await page.locator('#clips button').first().innerText(), /kinetic/i);
      await page.click('#later');
      await page.locator('#preview').waitFor();
      assert.equal(await page.inputValue('#scrub'), '6');
      await page.locator('#clips button').first().click();
      await page.locator('#preview').waitFor();
      assert.equal(await page.inputValue('#scrub'), '0');
      for (const [key, file, at] of [
        ['voice', audio, '0.1'],
        ['subs', txt],
        ['sfx', audio, '0.2'],
        ['sfx', audio, '0.4'],
      ]) {
        await page.setInputFiles('#pick-' + key, file);
        await page.locator('#mixer[open]').waitFor();
        if (key === 'subs') assert.equal(await page.inputValue('#captionSync'), 'auto');
        else await page.fill('#offset', at);
        await page.click('#mixForm .primary');
      }
      assert.equal(await page.locator('#effects .cue').count(), 2);
      await page.locator('#effectLane button').last().click();
      assert.equal(await page.inputValue('#scrub'), '6');
      await page.fill('#name', 'combined');
      await page.click('#add');
      // Editing after queueing must not alter the saved job.
      await page.locator('#effects .cue').first().click();
      await page.click('#remove');
      await page.click('#deleteClip');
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
  const { streams } = await info(path.join(dir, 'combined.mp4'));
  assert.deepEqual(
    [streams[0].width, streams[0].height, streams[0].nb_frames, streams[1].codec_name],
    [640, 360, '12', 'aac']
  );
});
