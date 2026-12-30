import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from '../src/config.js';
import { directory, plainFile, snapshot, writeNew } from './project-files.js';

export const skillFiles = [
  'SKILL.md',
  'agents/openai.yaml',
  'references/recipes.md',
  'assets/css.html',
  'assets/canvas.html',
  'assets/three.html',
];
export const storyFiles = [
  'SKILL.md',
  'MASTER_PROMPT.md',
  'agents/openai.yaml',
  'references/renderlite.md',
];
const packages = {
  renderlite: skillFiles,
  'pinoy-sad-story-shorts': storyFiles,
};
const locations = { codex: '.agents', claude: '.claude' };

export async function installSkill(project, agent, mode = 'install', name = 'renderlite') {
  if (!Object.hasOwn(packages, name)) throw new Error('Unknown RenderLite skill.');
  const script = name === 'renderlite' ? 'skill:install' : 'skill:story';
  if (
    (!Object.hasOwn(locations, agent) && agent !== 'both') ||
    !['install', '--check', '--dry-run'].includes(mode)
  )
    throw new Error('Usage: npm run ' + script + ' -- codex|claude|both [--check|--dry-run]');
  const source = await directory(project, ['skills', name]);
  if (!source)
    throw new Error('Missing skills/' + name + '. Run from the complete RenderLite project.');
  const contents = {};
  for (const key of packages[name]) contents[key] = await plainFile(source, key);
  const header = /^---\r?\nname: ([a-z-]+)\r?\ndescription: [^\r\n]+\r?\n---\r?\n/.exec(
    contents['SKILL.md'].toString()
  );
  if (header?.[1] !== name) throw new Error('Invalid RenderLite skill metadata.');
  const requested = agent === 'both' ? Object.keys(locations) : [agent];
  const tasks = [];
  // Check both destinations first so a conflict at either location leaves the other alone.
  for (const target of requested) {
    const parents = [locations[target], 'skills'];
    const dest = await directory(project, [...parents, name]);
    const label = parents.join('/') + '/' + name;
    if (dest) {
      const same = await snapshot(dest, contents).catch(() => false);
      if (!same)
        throw new Error(
          'Existing or edited skill at ' +
            label +
            '. Move it aside and review it before reinstalling.'
        );
    } else if (mode === '--check') throw new Error('Skill is not installed at ' + label);
    tasks.push({ label, parents, dest });
  }
  const result = [];
  for (const { label, parents, dest } of tasks) {
    if (!dest && mode === 'install')
      await writeNew(await directory(project, parents, true), name, contents);
    result.push(
      (dest ? 'Verified' : mode === '--dry-run' ? 'Would install' : 'Installed') + ' ' + label
    );
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    const name = args[0] === '--story' ? 'pinoy-sad-story-shorts' : 'renderlite';
    if (name === 'pinoy-sad-story-shorts') args.shift();
    if (args.length > 2) throw new Error('Too many arguments.');
    const messages = await installSkill(root, args[0], args[1], name);
    console.log(messages.join('\n'));
  } catch (e) {
    console.error('RenderLite:', e.message);
    process.exitCode = 1;
  }
}
