import { reviewFrames, reviewStory } from '../scripts/review-story.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtemp,
  rm,
  readFile,
  writeFile,
  cp,
  symlink,
  realpath,
  stat,
  mkdir,
  readdir,
} from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { installSkill, skillFiles, storyFiles } from '../scripts/install-skill.js';
import { newScene } from '../scripts/new-scene.js';
import { pickSize, root, settings, timeline } from '../src/config.js';
import { readCaptions } from '../src/captions.js';
import { mediaArgs } from '../src/media.js';
import { localAsset, launchOptions } from '../src/browser.js';

async function project(t) {
  const dir = await realpath(await mkdtemp(path.join(tmpdir(), 'renderlite skills ')));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  await cp(path.join(root, 'skills'), path.join(dir, 'skills'), { recursive: true });
  return dir;
}
const source = path.join(root, 'skills', 'renderlite');
test('skill name, description, metadata and local references match this checkout', async () => {
  const text = await readFile(path.join(source, 'SKILL.md'), 'utf8');
  const header = text.match(
    /^---\r?\nname: ([a-z0-9-]{1,64})\r?\ndescription: (.{1,1024})\r?\n---/
  );
  assert.equal(header?.[1], path.basename(source));
  assert.match(header[2], /Three\.js/);
  assert.doesNotMatch(header[2], /[:#]\s|[<>]/);
  assert.match(
    await readFile(path.join(source, 'agents/openai.yaml'), 'utf8'),
    /default_prompt: ".*\$renderlite/
  );
  for (const link of text.matchAll(/\]\(([^)]+)\)/g))
    assert.ok((await stat(path.join(source, link[1]))).isFile());
  const contents = (await readdir(source, { recursive: true, withFileTypes: true }))
    .filter((e) => e.isFile())
    .map((e) => path.relative(source, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .sort();
  assert.deepEqual(contents, [...skillFiles].sort());
});
test('installer supports preview, idempotence and byte-for-byte checks for both clients', async (t) => {
  const dir = await project(t);
  const preview = await installSkill(dir, 'both', '--dry-run');
  assert.equal(preview.length, 2);
  assert.deepEqual(await readdir(dir), ['skills']);
  await assert.rejects(installSkill(dir, 'claude', '--check'), /not installed/);
  assert.ok((await installSkill(dir, 'both')).every((s) => s.startsWith('Installed')));
  assert.ok((await installSkill(dir, 'both')).every((s) => s.startsWith('Verified')));
  await installSkill(dir, 'both', '--check');
  for (const entry of skillFiles) {
    for (const folder of ['.agents', '.claude']) {
      assert.deepEqual(
        await readFile(path.join(dir, folder, 'skills', 'renderlite', entry)),
        await readFile(path.join(source, entry))
      );
    }
  }
});
test('installer preserves edited skills and prevents partial installation on a conflict', async (t) => {
  const dir = await project(t);
  await installSkill(dir, 'claude');
  const local = path.join(dir, '.claude/skills/renderlite/SKILL.md');
  await writeFile(local, 'keep this');
  await assert.rejects(installSkill(dir, 'both'), /Move it aside/);
  assert.equal(await readFile(local, 'utf8'), 'keep this');
  await assert.rejects(stat(path.join(dir, '.agents')), { code: 'ENOENT' });
  await assert.rejects(installSkill(dir, '../escape'), /Usage/);
});
test('installer and scene creation reject redirected directories', async (t) => {
  const dir = await project(t);
  const out = path.join(dir, 'unrelated');
  await mkdir(out);
  for (const item of ['.agents', 'work'])
    await symlink(out, path.join(dir, item), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(installSkill(dir, 'codex'), /ordinary directory/);
  await assert.rejects(newScene(dir, 'three', 'hello'), /ordinary directory/);
  assert.deepEqual(await readdir(out), []);
});
test('scene starter refuses traversal, reserved names and overwrites', async (t) => {
  const dir = await project(t);
  for (const invalid of ['a/b', 'aux', '..', 'back\\slash', 'C:abc', 'CON', 'agent;echo', '-', ''])
    await assert.rejects(newScene(dir, 'css', invalid), /Usage/);
  await assert.rejects(newScene(dir, 'unknown', 'test'), /Usage/);
  for (const type of ['canvas', 'css', 'three']) {
    const relative = await newScene(dir, type, 'demo-' + type);
    const output = path.join(dir, relative);
    assert.match(await readFile(output, 'utf8'), /<!doctype html>/i);
    await writeFile(output, 'hand edited');
    await assert.rejects(newScene(dir, type, 'demo-' + type), /already exists/);
    assert.equal(await readFile(output, 'utf8'), 'hand edited');
  }
});
test('draft presets reduce the raster size, frame count and filter work', () => {
  for (const [aspect, dims] of [
    ['tall', [360, 640]],
    ['wide', [640, 360]],
    ['square', [360, 360]],
  ])
    assert.deepEqual(pickSize(360, aspect), dims);
  const draft = timeline(settings({ size: 360, fps: 15, preset: 'draft' }));
  const normal = timeline(settings({}));
  assert.equal(
    draft.frames * draft.width * draft.height * 8,
    normal.frames * normal.width * normal.height
  );
  const args = mediaArgs(draft, 'preview.mp4');
  for (const key of ['-filter_threads', '-filter_complex_threads'])
    assert.equal(args[args.indexOf(key) + 1], '1');
  assert.equal(args[args.indexOf('-color_range') + 1], 'tv');
  assert.throws(() => settings({ size: [720] }));
  assert.throws(() => settings({ preset: ['master'] }));
  assert.throws(() => settings(null));
});
test('sandbox stays enabled in both launch configurations', () => {
  for (const headed of [true, false]) {
    const options = launchOptions(!headed);
    assert.equal(options.chromiumSandbox, true);
    assert.ok(
      !options.args.some((x) =>
        /no-sandbox|disable-(?:web-security|setuid-sandbox|site-isolation)/.test(x)
      )
    );
  }
});
test('invalid UTF-8 captions raise a useful error', async (t) => {
  const dir = await project(t);
  const file = path.join(dir, 'bad.srt');
  await writeFile(file, Buffer.from([255, 254, 1, 0]));
  await assert.rejects(readCaptions(file), /UTF-8/);
});
test('asset resolver rejects links to hidden local directories', async (t) => {
  const dir = await project(t);
  const target = path.join(dir, '.private');
  await mkdir(target);
  await writeFile(path.join(target, 'abc.txt'), 'local');
  await symlink(target, path.join(dir, 'media'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(
    localAsset(dir, 'https://scene.renderlite.invalid/media/abc.txt'),
    /outside/
  );
});

test('the documented Studio samples resolve to local HTML and the public court shortcut exists', async () => {
  const html = await readFile(path.join(root, 'studio/index.html'), 'utf8');
  const list = html.match(/<select id="examples"[\s\S]+?<\/select>/)?.[0];
  assert.ok(list);
  const samples = Array.from(list.matchAll(/<option value="([a-z-]+)"/g), (match) => match[1]);
  assert.ok(samples.includes('court'));
  assert.ok(samples.includes('stickman'));
  assert.ok(samples.includes('saturn'));
  for (const name of samples) {
    assert.ok((await stat(path.join(root, 'examples', name, 'index.html'))).isFile());
  }
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['demo:court'], 'node src/cli.js project examples/court/draft.json');
});

test('Zy 3D Stickman downloads as a ZIP with the original skill contents', async () => {
  const base = path.join(root, 'skills', 'zy-3d-stickman');
  const zip = await readFile(base + '.zip');
  assert.deepEqual(zip.subarray(0, 4), Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  assert.deepEqual(zip, await readFile(base + '.skill'));
  const readme = await readFile(path.join(root, 'README.md'), 'utf8');
  assert.match(readme, /href="https:\/\/[^"]+\/skills\/zy-3d-stickman\.zip"/);
  assert.doesNotMatch(readme, /href="[^"]*zy-3d-stickman\.skill"/);
});

test('Pinoy story install is independent, verifiable and preserves edited skills', async (t) => {
  const name = 'pinoy-sad-story-shorts';
  const dir = await project(t);
  const folder = path.join(dir, '.claude', 'skills');
  await installSkill(dir, 'both');
  await installSkill(dir, 'both', '--dry-run', name);
  await assert.rejects(installSkill(dir, 'both', '--check', name), /not installed/);
  await installSkill(dir, 'claude', 'install', name);
  await installSkill(dir, 'claude', '--check', name);
  const doc = await readFile(path.join(folder, name, 'SKILL.md'), 'utf8');
  assert.match(
    doc,
    /^---\r?\nname: pinoy-sad-story-shorts\r?\ndescription: [^\r\n]{1,1024}\r?\n---/
  );
  for (const [, file] of doc.matchAll(/\]\(([^)]+)\)/g)) assert.ok(storyFiles.includes(file));
  assert.match(
    await readFile(path.join(folder, name, 'agents/openai.yaml'), 'utf8'),
    /\$pinoy-sad-story-shorts/
  );
  const prompt = await readFile(path.join(folder, name, 'MASTER_PROMPT.md'), 'utf8');
  assert.match(prompt, /voiceover/i);
  assert.match(prompt, /5 ide/);
  // The original Markdown quotes these paths once each. Reject other workspace references.
  const enginePath = '`~/workspace/custom-skills/pinoy-animated-shorts/`';
  const documentedPaths = {
    'SKILL.md': [enginePath],
    'MASTER_PROMPT.md': ['`~/workspace/custom-skills/pinoy-sad-story-shorts/SKILL.md`', enginePath],
  };
  for (const file of storyFiles) {
    const original = await readFile(path.join(dir, 'skills', name, file));
    assert.deepEqual(await readFile(path.join(folder, name, file)), original);
    let text = original.toString();
    for (const ref of documentedPaths[file] ?? []) text = text.replace(ref, '');
    assert.doesNotMatch(text, /~\/workspace|custom-skills/, file);
  }
  await writeFile(path.join(folder, name, 'SKILL.md'), 'keep');
  await assert.rejects(installSkill(dir, 'both', 'install', name), /Move it aside/);
  await assert.rejects(stat(path.join(dir, '.agents', 'skills', name)), { code: 'ENOENT' });
  assert.equal(await readFile(path.join(folder, name, 'SKILL.md'), 'utf8'), 'keep');
  await installSkill(dir, 'both', '--check');
  await assert.rejects(installSkill(dir, 'both', 'install', '../foo'), /Unknown/);
});

test('story review spans both ends of the film and respects private work folders', async (t) => {
  const dir = await project(t);
  for (const length of [24, 25, 120, 7200]) {
    const selected = reviewFrames(length);
    assert.equal(selected[0], 0);
    assert.equal(selected.at(-1), length - 1);
    assert.equal(new Set(selected).size, 24);
  }
  assert.throws(() => reviewFrames(23), /at least 24/);
  for (const name of ['../movie', 'con', 'a/b', '', 'A']) {
    await assert.rejects(reviewStory(dir, 'missing.mp4', name), /lowercase/);
  }
  const other = path.join(dir, 'outside');
  await mkdir(other);
  await symlink(other, path.join(dir, 'work'), process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(reviewStory(dir, 'missing.mp4', 'review-v1'), /ordinary directory/);
  assert.deepEqual(await readdir(other), []);
});
