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
const locations = { codex: '.agents', claude: '.claude' };

export async function installSkill(project, agent, mode = 'install') {
  if (
    (!Object.hasOwn(locations, agent) && agent !== 'both') ||
    !['install', '--check', '--dry-run'].includes(mode)
  )
    throw new Error('Usage: npm run skill:install -- codex|claude|both [--check|--dry-run]');
  const source = await directory(project, ['skills', 'renderlite']);
  if (!source)
    throw new Error('Missing skills/renderlite. Run from the complete RenderLite project.');
  const contents = {};
  for (const key of skillFiles) contents[key] = await plainFile(source, key);
  if (
    !/^---\r?\nname: renderlite\r?\ndescription: [^\r\n]+\r?\n---\r?\n/.test(
      contents['SKILL.md'].toString()
    )
  )
    throw new Error('Invalid RenderLite skill metadata.');
  const requested = agent === 'both' ? Object.keys(locations) : [agent];
  const tasks = [];
  // Check both destinations first so a conflict at either location leaves the other alone.
  for (const target of requested) {
    const parents = [locations[target], 'skills'];
    const dest = await directory(project, [...parents, 'renderlite']);
    const label = parents.join('/') + '/renderlite';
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
      await writeNew(await directory(project, parents, true), 'renderlite', contents);
    result.push(
      (dest ? 'Verified' : mode === '--dry-run' ? 'Would install' : 'Installed') + ' ' + label
    );
  }
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length > 4) throw new Error('Too many arguments.');
    const messages = await installSkill(root, process.argv[2], process.argv[3]);
    console.log(messages.join('\n'));
  } catch (e) {
    console.error('RenderLite:', e.message);
    process.exitCode = 1;
  }
}
