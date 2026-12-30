import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, writeFile, readdir, realpath, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { root } from '../src/config.js';
import { installSkill, stickmanFiles } from '../scripts/install-skill.js';
import { newScene } from '../scripts/new-scene.js';
import { action } from '../examples/stickman/actions.js';

const name = 'renderlite-stickman';
async function setup(t) {
  const dir = await realpath(await mkdtemp(path.join(tmpdir(), 'renderlite stickman ')));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  for (const sub of ['skills', 'examples/stickman'])
    await cp(path.join(root, sub), path.join(dir, sub), { recursive: true });
  return dir;
}
test('stickman install is independent, verifiable and preserves edited skills', async (t) => {
  const dir = await setup(t);
  const folder = path.join(dir, '.claude', 'skills');
  await installSkill(dir, 'both');
  await installSkill(dir, 'both', '--dry-run', name);
  await assert.rejects(installSkill(dir, 'both', '--check', name), /not installed/);
  await installSkill(dir, 'claude', 'install', name);
  await installSkill(dir, 'claude', '--check', name);
  const doc = await readFile(path.join(folder, name, 'SKILL.md'), 'utf8');
  assert.match(doc, /^---\r?\nname: renderlite-stickman\r?\ndescription: [^\r\n]{1,1024}\r?\n---/);
  for (const [, file] of doc.matchAll(/\]\(([^)]+)\)/g)) assert.ok(stickmanFiles.includes(file));
  assert.match(
    await readFile(path.join(folder, name, 'agents/openai.yaml'), 'utf8'),
    /\$renderlite-stickman/
  );
  await writeFile(path.join(folder, name, 'SKILL.md'), 'keep');
  await assert.rejects(installSkill(dir, 'both', 'install', name), /Move it aside/);
  await assert.rejects(stat(path.join(dir, '.agents', 'skills', name)), { code: 'ENOENT' });
  assert.equal(await readFile(path.join(folder, name, 'SKILL.md'), 'utf8'), 'keep');
  await installSkill(dir, 'both', '--check');
  await assert.rejects(installSkill(dir, 'both', 'install', '../foo'), /Unknown/);
});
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
