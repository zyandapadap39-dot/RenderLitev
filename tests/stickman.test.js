import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, readdir, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { root } from '../src/config.js';
import { newScene } from '../scripts/new-scene.js';
import { action } from '../examples/stickman/actions.js';

async function setup(t) {
  const dir = await realpath(await mkdtemp(path.join(tmpdir(), 'renderlite stickman ')));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  await cp(path.join(root, 'examples/stickman'), path.join(dir, 'examples/stickman'), {
    recursive: true,
  });
  return dir;
}
test('stickman scene copies just the editable source and never overwrites a scene', async (t) => {
  const dir = await setup(t);
  const scene = path.dirname(path.join(dir, await newScene(dir, 'stickman', 'pond')));
  assert.deepEqual((await readdir(scene)).sort(), [
    'actions.js',
    'index.html',
    'island.js',
    'rig.js',
    'story.js',
  ]);
  for (const file of await readdir(scene))
    assert.deepEqual(
      await readFile(path.join(scene, file)),
      await readFile(path.join(root, 'examples/stickman', file))
    );
  await writeFile(path.join(scene, 'rig.js'), 'custom');
  await assert.rejects(newScene(dir, 'stickman', 'pond'), /already exists/);
  assert.equal(await readFile(path.join(scene, 'rig.js'), 'utf8'), 'custom');
});
test('stickman actions use absolute time, clamp motion and reject invalid poses', () => {
  for (const name of [
    'idle',
    'walk',
    'wave',
    'point',
    'duck',
    'jump',
    'speak',
    'laugh',
    'surprise',
  ]) {
    const a = action(name, 0.3);
    assert.deepEqual(action(name, 1.2), action(name, 1));
    assert.deepEqual(action(name, -1), action(name, 0));
    assert.deepEqual(action(name, 0.3), a);
  }
  assert.equal(action('jump', 0.5).jump, 0.52);
  assert.equal(action('surprise', 0.5).mood, 'shock');
  assert.throws(() => action('walk', NaN), /finite/);
  assert.throws(() => action('typo', 0), /Unknown/);
});
