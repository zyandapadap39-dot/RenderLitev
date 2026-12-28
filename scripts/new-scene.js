import { pathToFileURL } from 'node:url';
import { root } from '../src/config.js';
import { directory, plainFile, writeNew } from './project-files.js';

export async function newScene(project, type, slug) {
  if (
    !['css', 'canvas', 'three'].includes(type) ||
    !slug ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    slug.length > 60 ||
    /^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)
  )
    throw new Error('Usage: npm run scene -- css|canvas|three lowercase-name');
  const source = await plainFile(project, 'skills/renderlite/assets/' + type + '.html');
  const work = await directory(project, ['work'], true);
  try {
    await writeNew(work, slug, { 'index.html': source });
  } catch (e) {
    if (e.code === 'EEXIST') throw new Error('Scene already exists. Choose an unused name.');
    throw e;
  }
  return 'work/' + slug + '/index.html';
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4)
      throw new Error('Usage: npm run scene -- css|canvas|three lowercase-name');
    console.log('Created', await newScene(root, process.argv[2], process.argv[3]));
  } catch (e) {
    console.error('RenderLite:', e.message);
    process.exitCode = 1;
  }
}
