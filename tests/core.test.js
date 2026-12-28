import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, symlink, realpath, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pickSize, settings, files, timeline } from '../src/config.js';
import { parseSrt } from '../src/captions.js';
import { mediaArgs } from '../src/media.js';
import { localAsset } from '../src/browser.js';
import { outputName } from '../src/studio.js';

test('wide, portrait, square and custom dimensions', () => {
  assert.deepEqual(pickSize(720, 'wide'), [1280, 720]);
  assert.deepEqual(pickSize(1080, 'tall'), [1080, 1920]);
  assert.deepEqual(pickSize(2160, 'square'), [2160, 2160]);
  assert.deepEqual(pickSize('320x180', 'tall'), [180, 320]);
  assert.deepEqual(pickSize(2160, 'wide'), [3840, 2160]);
});
test('rejects odd, oversized and unknown dimensions and options', () => {
  for (const size of ['1081x721', '0x30', '4096x4096', '80000', 'toString'])
    assert.throws(() => settings({ size }));
  assert.throws(() => settings({ aspect: 'portrait' }));
  assert.throws(() => settings({ preset: '__proto__' }));
  assert.throws(() => settings({ resolution: 720 }), /Unknown/);
});
test('validates time, gain, fps and voice matching', () => {
  for (const fps of [0, 61, 24.5, 'abc', null, Infinity, true])
    assert.throws(() => settings({ fps }));
  for (const duration of ['auto', -1, 0, 3601]) assert.throws(() => settings({ duration }));
  assert.throws(() => settings({ voiceGain: 201 }));
  assert.throws(() => settings({ sfxAt: -1 }));
  assert.throws(() =>
    timeline(settings({ duration: 'auto', voice: 'audio.wav', voiceAt: 30 }), 3590)
  );
});
test('rounds up once at frame boundaries and accounts for voice offsets', () => {
  const match = timeline(settings({ voice: 'x', duration: 'auto', voiceAt: 0.15, fps: 30 }), 0.22);
  assert.equal(match.frames, 12);
  assert.equal(match.duration, 0.4);
  assert.equal(timeline(settings({ duration: 0.1 + 0.2, fps: 30 })).frames, 9);
  assert.equal(timeline(settings({ duration: 0.01, fps: 1 })).frames, 1);
});
test('parses UTF-8 subtitles, Windows line endings and optional indices', () => {
  const text =
    '\uFEFF2\r\n00:00:02,010 --> 00:00:04,000\r\n<i>Huling linya</i>\r\n\r\n00:00:00.000 --> 00:00:02.010\nUna\nang buwan';
  assert.deepEqual(parseSrt(text), [
    { start: 0, end: 2.01, text: 'Una\nang buwan' },
    { start: 2.01, end: 4, text: 'Huling linya' },
  ]);
});
test('flags broken or backwards subtitle cues', () => {
  for (const text of [
    '',
    'hello',
    '00:00:03,000 --> 00:00:02,000\nHello',
    '00:77:00,100 --> 00:00:01,000\nTest',
  ])
    assert.throws(() => parseSrt(text));
});
test('mix uses distinct tracks, gain, delay and looping only for music', () => {
  const args = mediaArgs(
    timeline(settings({ duration: 3, voice: 'a.wav', music: 'b.wav', sfx: 'c.wav', sfxAt: 1.1 })),
    'test.mp4'
  );
  const mix = args[args.indexOf('-filter_complex') + 1];
  assert.match(mix, /volume=0\.2,/);
  assert.match(mix, /adelay=1100:all=1/);
  assert.match(mix, /amix=inputs=3/);
  assert.equal(args.filter((arg) => arg === '-stream_loop').length, 1);
  assert.equal(args[args.indexOf('-stream_loop') + 5], 'b.wav');
  assert.ok(args.includes('libx264') && args.includes('aac') && args.includes('-n'));
});
test('silent jobs omit the audio stream and draft sends JPEG', () => {
  const args = mediaArgs(timeline(settings({ preset: 'draft' })), 'silent.mp4');
  assert.ok(args.includes('-an') && args.includes('mjpeg') && !args.includes('-filter_complex'));
});
test('Studio keeps export names inside renders on Windows and Unix', () => {
  assert.equal(outputName('Buwan 01.MP4'), 'Buwan 01.mp4');
  for (const bad of ['', '..', '..\\x', '../unsafe', 'A:foo', 'CON', 'nul.txt', 'X.', 'x\0y'])
    assert.throws(() => outputName(bad));
});
test('paths are resolved against a job list, and source is checked', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'renderlite-paths-'));
  try {
    await writeFile(path.join(dir, 'test scene.html'), 'hello');
    const job = await files({ input: 'test scene.html', out: 'result.mp4' }, dir);
    assert.equal(job.out, path.join(dir, 'result.mp4'));
    await assert.rejects(files({ input: 'absent.html' }, dir), /not found/);
    await assert.rejects(files({ input: 'test scene.html', out: 'result.mov' }, dir), /mp4/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
test('scene assets stay local and inside the scene directory', async () => {
  const dir = await realpath(await mkdtemp(path.join(tmpdir(), 'renderlite-assets-')));
  const base = path.join(dir, 'scene');
  const url = 'https://scene.renderlite.invalid/';
  try {
    await mkdir(base);
    await writeFile(path.join(base, 'hello world.js'), '');
    await writeFile(path.join(dir, 'secret.txt'), '');
    assert.equal(
      await localAsset(base, url + 'hello%20world.js?v=1'),
      path.join(base, 'hello world.js')
    );
    await assert.rejects(localAsset(base, 'https://example.com/hello.js'), /External/);
    for (const key of ['.env', '..%2fsecret.txt', '..%5csecret.txt', '%2fsecret.txt'])
      await assert.rejects(localAsset(base, url + key));
    if (process.platform !== 'win32') {
      await symlink(path.join(dir, 'secret.txt'), path.join(base, 'outside.txt'));
      await assert.rejects(localAsset(base, url + 'outside.txt'), /outside/);
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
