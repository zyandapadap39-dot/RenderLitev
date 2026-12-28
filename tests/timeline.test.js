import { test } from 'node:test';
import assert from 'node:assert/strict';
import { settings, timeline } from '../src/config.js';
import { speechRegions, alignCaptions } from '../src/captions.js';
import { mediaArgs } from '../src/media.js';
import { keyframes, animateObject } from '../src/motion.js';
import { PerspectiveCamera } from 'three';
const clip = { input: 'demo.html', duration: 0.1 },
  fx = { file: 'ping.wav' };

test('cumulative rounding keeps frame totals exact across 100 short scenes', () => {
  const j = timeline(settings({ scenes: Array(100).fill(clip), fps: 15 }));
  assert.equal(j.frames, 150);
  assert.deepEqual(
    j.cuts.slice(0, 4).map((c) => [c.start, c.frames]),
    [
      [0, 2],
      [2, 1],
      [3, 2],
      [5, 1],
    ]
  );
  assert.equal(j.cuts.at(-1).start + j.cuts.at(-1).frames, 150);
});
test('auto duration scales scene weights to voice plus offset and reserves each scene a frame', () => {
  const scenes = [clip, { ...clip, duration: 0.3 }];
  const options = { scenes, voice: 'n.wav', voiceAt: 0.1, duration: 'auto', fps: 10 };
  assert.deepEqual(
    timeline(settings(options), 0.7).cuts.map((c) => c.frames),
    [2, 6]
  );
  assert.deepEqual(
    timeline(settings(options), 0.1).cuts.map((c) => c.frames),
    [1, 1]
  );
  assert.throws(() => timeline(settings({ scenes, fps: 1 })), /one frame/);
});
test('rejects conflicting inputs, invalid counts and nested settings', () => {
  for (const raw of [
    { input: 'a.html', scenes: [clip] },
    { scenes: [] },
    { scenes: [null] },
    { scenes: Array(101).fill(clip) },
    { scenes: [{ ...clip, out: 'bad' }] },
    { scenes: [clip], duration: 3 },
    { scenes: [{ ...clip, duration: 0 }] },
    { scenes: [{ ...clip, duration: 3600 }, clip] },
    { eco: 'false' },
    { captionSync: 'auto', subs: 'text.txt' },
    { captionSync: 'voice', voice: 'a.wav' },
    { captionSync: 'fast' },
  ])
    assert.throws(() => settings(raw));
});
test('legacy and extra effects share a budget and validate timing and gain', () => {
  assert.deepEqual(
    settings({ sfx: 'a.wav', effects: [fx, { ...fx, gain: 0 }] }).effects.map((e) => e.gain),
    [65, 0]
  );
  assert.equal(settings({ effects: Array(16).fill(fx) }).effects.length, 16);
  assert.throws(() => settings({ sfx: 'a.wav', effects: Array(16).fill(fx) }), /at most/);
  for (const entry of [{ at: -1 }, { at: null }, { gain: 201 }, { gain: NaN }, { path: 'a.wav' }])
    assert.throws(() => settings({ effects: [{ ...fx, ...entry }] }));
  assert.throws(() => timeline(settings({ effects: [{ ...fx, at: 8 }] })), /outside/);
});
test('low memory caps encoder threads and preserves output size', () => {
  const job = timeline(
    settings({ eco: true, aspect: 'tall', effects: [fx, { ...fx, at: 0.2, gain: 75 }] })
  );
  const args = mediaArgs(job, 'demo.mp4');
  assert.deepEqual([job.width, job.height, job.frames], [720, 1280, 240]);
  assert.ok(args.includes('zerolatency'));
  args.forEach((v, i) => {
    if (v === '-threads') assert.equal(args[i + 1], '1');
  });
  const mix = args[args.indexOf('-filter_complex') + 1];
  assert.match(mix, /amix=inputs=2/);
  assert.match(mix, /volume=0.75,adelay=200/);
});
test('speech detection handles trailing silence, continuous audio and missing speech', () => {
  const data = ['start=0', 'end=0.1', 'start=0.3', 'end=0.7', 'start=0.9']
    .map((n) => 'lavfi.silence_' + n)
    .join('\r\n');
  assert.deepEqual(speechRegions(data, 1), [
    { start: 0.1, end: 0.3 },
    { start: 0.7, end: 0.9 },
  ]);
  assert.deepEqual(speechRegions('', 1), [{ start: 0, end: 1 }]);
  assert.throws(() => speechRegions('lavfi.silence_start=0', 1), /No speech/);
  assert.throws(() => speechRegions('lavfi.silence_end=NaN', 1), /Invalid/);
});
test('auto alignment uses pauses then proportional voiced time for mismatched counts', () => {
  const phrases = [{ text: 'one' }, { text: 'two three four' }];
  assert.deepEqual(
    alignCaptions(
      phrases,
      [
        { start: 1, end: 3 },
        { start: 5, end: 7 },
      ],
      1
    ),
    [
      { text: 'one', start: 2, end: 4 },
      { text: 'two three four', start: 6, end: 8 },
    ]
  );
  assert.equal(alignCaptions(phrases, [{ start: 1, end: 5 }])[1].start, 2);
  const srt = [
    { text: 'a', start: 0, end: 2 },
    { text: 'b', start: 2, end: 3 },
    { text: 'c', start: 3, end: 4 },
  ];
  assert.deepEqual(
    alignCaptions(srt, [
      { start: 0, end: 2 },
      { start: 4, end: 6 },
    ]).map((c) => [c.start, c.end]),
    [
      [0, 2],
      [4, 5],
      [5, 6],
    ]
  );
});
test('camera tracks clamp, interpolate and repeat after seeking backwards', () => {
  const sample = keyframes([
    { time: 1, intensity: 0, ease: 'hold' },
    { time: 2, intensity: 4, ease: 'linear' },
    { time: 3, intensity: 6 },
  ]);
  assert.deepEqual(
    [0, 1.9, 2, 2.5, 4, 1].map((t) => sample(t).intensity),
    [0, 0, 4, 5, 6, 0]
  );
  const camera = new PerspectiveCamera();
  const move = animateObject(camera, [
    { time: 0, position: [0, 0, 5], target: [0, 0, 0], roll: 0, fov: 40 },
    { time: 1, position: [2, 2, 7], target: [0, 0, 0], roll: 0.5, fov: 50 },
  ]);
  const q = move(0.5).quaternion.clone();
  move(1);
  move(0.5);
  assert.deepEqual(camera.position.toArray(), [1, 1, 6]);
  assert.ok(q.equals(camera.quaternion));
  assert.equal(camera.fov, 45);
});
test('invalid keyframes or easing curves fail early', () => {
  const start = { time: 0, position: [0, 0, 0] };
  for (const end of [
    start,
    null,
    { time: 1 },
    { time: 1, position: [1, 2] },
    { ...start, time: 1, ease: 'constructor' },
    { ...start, time: 1, position: [1, 2, NaN] },
  ])
    assert.throws(() => keyframes([start, end]), /keyframe|easing/i);
});
