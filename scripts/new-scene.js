import { pathToFileURL } from 'node:url';
import { root } from '../src/config.js';
import { directory, plainFile, writeNew, validSlug } from './project-files.js';

export async function newScene(project, type, slug) {
  if (!['css', 'canvas', 'three', 'stickman'].includes(type) || !validSlug(slug))
    throw new Error('Usage: npm run scene -- css|canvas|three|stickman lowercase-name');
  const contents = {};
  if (type === 'stickman') {
    for (const file of ['index.html', 'rig.js', 'actions.js', 'island.js', 'story.js'])
      contents[file] = await plainFile(project, 'examples/stickman/' + file);
  } else
    contents['index.html'] = await plainFile(project, 'skills/renderlite/assets/' + type + '.html');
  const work = await directory(project, ['work'], true);
  try {
    await writeNew(work, slug, contents);
  } catch (e) {
    if (e.code === 'EEXIST') throw new Error('Scene already exists. Choose an unused name.');
    throw e;
  }
  return 'work/' + slug + '/index.html';
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4)
      throw new Error('Usage: npm run scene -- css|canvas|three|stickman lowercase-name');
    console.log('Created', await newScene(root, process.argv[2], process.argv[3]));
  } catch (e) {
    console.error('RenderLite:', e.message);
    process.exitCode = 1;
  }
}
