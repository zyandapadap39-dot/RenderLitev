import { reviewStory } from '../scripts/review-story.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, cp, readdir, stat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { root } from '../src/config.js';
import { binary } from '../src/media.js';
import { studio } from '../src/studio.js';
import { verifyVideo } from '../scripts/verify-video.js';
import { newScene } from '../scripts/new-scene.js';
import { installSkill } from '../scripts/install-skill.js';
import { exec, tempScene } from './fixtures.js';

function cli(args, options = {}) {
  return exec(process.execPath, [path.join(root, 'src', 'cli.js'), ...args], {
    timeout: 60000,
    ...options,
  });
}
test('skill examples use real CLI flags and both CLI quick-start commands run', async (t) => {
  const { dir } = await tempScene(t);
  await cp(path.join(root, 'skills'), path.join(dir, 'skills'), { recursive: true });
  await installSkill(dir, 'both');
  const installed = path.join(dir, '.agents', 'skills', 'renderlite');
  const text = await readFile(path.join(installed, 'SKILL.md'), 'utf8');
  const recipes = await readFile(path.join(installed, 'references/recipes.md'), 'utf8');
  await installSkill(dir, 'both', 'install', 'pinoy-sad-story-shorts');
  const story = path.join(dir, '.agents', 'skills', 'pinoy-sad-story-shorts');
  const directions = await readFile(path.join(story, 'references/renderlite.md'), 'utf8');
  const instructions = await readFile(path.join(story, 'SKILL.md'), 'utf8');
  const { stdout } = await cli(['--help']);
  for (const [, args] of [text, recipes, directions, instructions]
    .join('\n')
    .matchAll(/^npm run render -- (.*)$/gm)) {
    for (const flag of args.match(/--[a-z-]+/g))
      assert.ok(stdout.includes(flag), 'Unsupported render flag ' + flag);
  }
  const command = (name) =>
    text
      .match(new RegExp('^npm run ' + name + ' -- (.*)$', 'm'))[1]
      .trim()
      .split(/\s+/);
  const renderArgs = command('render');
  renderArgs[0] = path.join(root, renderArgs[0]);
  await cli(['render', ...renderArgs], { cwd: dir });
  const check = await exec(
    process.execPath,
    [path.join(root, 'scripts', 'verify-video.js'), ...command('verify')],
    { cwd: dir }
  );
  assert.deepEqual(JSON.parse(check.stdout), {
    size: '360x640',
    fps: 15,
    frames: 30,
    seconds: 2,
    video: 'h264',
    audio: 'none',
  });
  const out = path.join(dir, 'renders', 'orbit-check.mp4');
  await assert.rejects(verifyVideo(out, { audio: true }), /Missing audio/);
  await assert.rejects(verifyVideo(out, { frames: 9 }), /Unexpected frames/);
  await assert.rejects(verifyVideo(out, { size: '640x360' }), /Unexpected size/);
});
test('every starter renders with a draft shortcut and a distinct orientation', async (t) => {
  const { dir } = await tempScene(t);
  await cp(path.join(root, 'skills'), path.join(dir, 'skills'), { recursive: true });
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  await cp(path.join(root, 'examples/stickman'), path.join(dir, 'examples/stickman'), {
    recursive: true,
  });
  for (const [type, orientation, size] of [
    ['css', 'landscape', '640x360'],
    ['canvas', 'vertical', '360x640'],
    ['three', 'square', '360x360'],
    ['stickman', 'vertical', '360x640'],
  ]) {
    const scene = await newScene(dir, type, type + '-sample');
    const dest = path.join(dir, type + ' draft.mp4');
    const flags = pkg.scripts['draft:' + orientation].split(' ').slice(2);
    await cli([...flags, scene, '--duration', '0.4', '--out', dest], { cwd: dir });
    await verifyVideo(dest, { size, fps: 15, frames: 6 });
    const { stdout } = await exec(binary('ffmpeg'), [
      '-v',
      'error',
      '-i',
      dest,
      '-f',
      'framemd5',
      '-',
    ]);
    const hashes = stdout
      .trim()
      .split(/\r?\n/)
      .filter((s) => !s.startsWith('#'))
      .map((line) => line.split(',').at(-1));
    assert.ok(new Set(hashes).size >= 2, type + ' must animate');
  }
});
test('CLI aligns narration, looped music, delayed effects and SRT with video time', async (t) => {
  const { dir, input, audio, subs } = await tempScene(t);
  const out = path.join(dir, 'timed mix.mp4');
  for (const [name, hz, duration] of [
    ['bed', 810, 0.12],
    ['bell', 1470, 0.08],
  ]) {
    await exec(binary('ffmpeg'), [
      '-v',
      'error',
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=' + hz + ':duration=' + duration + ':sample_rate=48000',
      path.join(dir, name + '.wav'),
    ]);
  }
  await cli(
    [
      'render',
      input,
      '--duration',
      'auto',
      '--size',
      '320x180',
      '--aspect',
      'tall',
      '--fps',
      '20',
      '--voice',
      audio,
      '--voice-at',
      '0.2',
      '--voice-gain',
      '94',
      '--music',
      'bed.wav',
      '--music-gain',
      '30',
      '--sfx',
      'bell.wav',
      '--sfx-at',
      '0.09',
      '--sfx-gain',
      '70',
      '--subs',
      subs,
      '--out',
      out,
    ],
    { cwd: dir }
  );
  await verifyVideo(out, { audio: true, fps: 20, frames: 10, size: '180x320' });
  const { stdout: pcm } = await exec(
    binary('ffmpeg'),
    ['-v', 'error', '-i', out, '-vn', '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'],
    { encoding: 'buffer' }
  );
  // Measure the individual fixture tones in 40 ms windows to catch offset or looping regressions.
  function strength(start, hz) {
    let sin = 0,
      cos = 0;
    const n = 1920;
    for (let i = 0; i < n; i++) {
      const sample = pcm.readFloatLE((Math.round(start * 48000) + i) * 4),
        angle = (i * 2 * Math.PI * hz) / 48000;
      sin += sample * Math.sin(angle);
      cos += sample * Math.cos(angle);
    }
    return (2 * Math.hypot(sin, cos)) / n;
  }
  assert.ok(
    strength(0.02, 810) > 0.012 && strength(0.425, 810) > 0.012,
    'music repeats past the end of the input'
  );
  assert.ok(
    strength(0.02, 1470) < 0.005 && strength(0.11, 1470) > 0.04 && strength(0.3, 1470) < 0.005,
    'effect cue'
  );
  assert.ok(strength(0.12, 450) < 0.006 && strength(0.245, 450) > 0.06, 'voice offset');
});
test('Studio quick draft keeps duration and orientation, exporting the new example', async (t) => {
  const { dir } = await tempScene(t);
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      page.setDefaultTimeout(25000);
      await page.locator('#preview').waitFor();
      await page.selectOption('#examples', 'gears');
      await page.click('[data-aspect=square]');
      await page.fill('#duration', '0.4');
      await page.click('#quickDraft');
      assert.equal(await page.locator('#duration').inputValue(), '0.4');
      assert.equal(await page.locator('#dimensions').textContent(), '360 × 360');
      assert.equal(await page.locator('#frameCount').textContent(), '6 frames');
      await page.click('#export');
      await page.locator('.job .done, .job .failed').waitFor();
      assert.equal(
        await page.locator('.job .failed').count(),
        0,
        await page.locator('.job').innerText()
      );
    },
  });
  await verifyVideo(path.join(dir, 'gears.mp4'), { fps: 15, frames: 6, size: '360x360' });
});
test('malformed batch entries fail individually without losing later jobs', async (t) => {
  const { dir, input } = await tempScene(t);
  const file = path.join(dir, 'batch.json');
  await writeFile(
    file,
    JSON.stringify([null, [], { input, out: 'valid.mp4', size: '160x90', fps: 5, duration: 0.4 }])
  );
  await assert.rejects(
    cli(['batch', file]),
    (e) => e.code === 1 && e.stderr.includes('Each job must be an object')
  );
  await verifyVideo(path.join(dir, 'valid.mp4'), { frames: 2 });
});
test('broken media and a missing encoder leave no output or temporary files', async (t) => {
  const { dir, input } = await tempScene(t);
  const bad = path.join(dir, 'bad.wav');
  await writeFile(bad, 'broken');
  const args = [
    'render',
    input,
    '--duration',
    '.15',
    '--size',
    '160x90',
    '--out',
    path.join(dir, 'fail.mp4'),
  ];
  await assert.rejects(
    cli([...args, '--voice', bad]),
    (e) => e.code === 1 && e.stderr.includes('failed')
  );
  await assert.rejects(
    cli(args, { env: { ...process.env, RENDERLITE_FFMPEG: path.join(dir, 'missing-executable') } }),
    (e) => e.code === 1 && /FFmpeg was not found/.test(e.stderr)
  );
  assert.equal((await readdir(dir)).filter((n) => n.endsWith('.mp4')).length, 0);
});
test('a scene with a broken image fails before publishing', async (t) => {
  const { dir, input } = await tempScene(t);
  await writeFile(input, '<img src="./bad.png">');
  await writeFile(path.join(dir, 'bad.png'), 'invalid image');
  const out = path.join(dir, 'missing.mp4');
  await assert.rejects(
    cli(['render', input, '--out', out, '--size', '160x90', '--duration', '.1']),
    (e) => e.code === 1 && e.stderr.includes('image could not be decoded')
  );
  await assert.rejects(stat(out), { code: 'ENOENT' });
});

test('Studio exports a stickman Quick draft in portrait', async (t) => {
  const { dir } = await tempScene(t);
  await studio({
    headless: true,
    outputDir: dir,
    onReady: async (page) => {
      page.setDefaultTimeout(45000);
      await page.locator('#preview').waitFor();
      await page.selectOption('#examples', 'stickman');
      assert.equal(await page.textContent('#sourceName'), 'stickman / index.html');
      await page.click('[data-aspect=tall]');
      await page.fill('#duration', '0.4');
      await page.click('#quickDraft');
      await page.click('#export');
      await page.locator('.job .done, .job .failed').waitFor();
      assert.equal(
        await page.locator('.job .failed').count(),
        0,
        await page.locator('.job').innerText()
      );
    },
  });
  await verifyVideo(path.join(dir, 'stickman.mp4'), { fps: 15, frames: 6, size: '360x640' });
});

test('story review makes two sheets, reports black and frozen footage and preserves previous work', async (t) => {
  const { dir } = await tempScene(t);
  const input = path.join(dir, 'silent.mp4');
  await exec(binary('ffmpeg'), [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=black:s=90x160:r=15:d=2',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    input,
  ]);
  const folder = await reviewStory(dir, input, 'silent-v1');
  const report = await readFile(path.join(folder, 'review.md'), 'utf8');
  assert.match(report, /Silent video/);
  assert.match(report, /black_start:0/);
  assert.match(report, /freeze_start: 0/);
  assert.match(report, /1\.933/);
  assert.deepEqual((await readdir(folder)).sort(), ['review.md', 'sheet-1.jpg', 'sheet-2.jpg']);
  for (const sheet of ['sheet-1.jpg', 'sheet-2.jpg']) {
    const { stdout } = await exec(binary('ffprobe'), [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height',
      '-of',
      'csv=p=0',
      path.join(folder, sheet),
    ]);
    assert.equal(stdout.trim(), '740,976');
  }
  await assert.rejects(reviewStory(dir, input, 'silent-v1'), /already exists/);
  assert.equal(await readFile(path.join(folder, 'review.md'), 'utf8'), report);
});

test('Pinoy story guide renders a two-shot voice-relative draft and measures audio', async (t) => {
  const { dir, input, subs } = await tempScene(t);
  await cp(path.join(root, 'skills'), path.join(dir, 'skills'), { recursive: true });
  await installSkill(dir, 'both', 'install', 'pinoy-sad-story-shorts');
  const guide = await readFile(
    path.join(dir, '.agents/skills/pinoy-sad-story-shorts/references/renderlite.md'),
    'utf8'
  );
  const plan = JSON.parse(guide.split('```json')[1].split('```')[0]);
  const work = path.join(dir, 'work');
  const media = path.join(dir, 'media');
  await mkdir(media);
  for (const shot of plan.scenes) {
    const target = path.join(work, shot.input);
    await mkdir(path.dirname(target), { recursive: true });
    await cp(input, target);
    await cp(path.join(dir, 'color.js'), path.join(path.dirname(target), 'color.js'));
  }
  await cp(subs, path.join(work, plan.subs));
  await exec(binary('ffmpeg'), [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=414:duration=2:sample_rate=48000',
    path.join(work, plan.voice),
  ]);
  const json = path.join(work, 'kuwento-v1.json');
  await writeFile(json, JSON.stringify(plan));
  await cli(['project', json], { cwd: dir });
  const video = path.join(work, plan.out);
  await verifyVideo(video, { size: '360x640', audio: true, frames: 30, fps: 15 });
  const review = await reviewStory(dir, video, 'review-v1');
  const notes = await readFile(path.join(review, 'review.md'), 'utf8');
  assert.match(notes, /Integrated loudness in LUFS — -\d+/);
  assert.notDeepEqual(
    await readFile(path.join(review, 'sheet-1.jpg')),
    await readFile(path.join(review, 'sheet-2.jpg'))
  );
});
