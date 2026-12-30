// Limit writes to known directories. Never follow pre-existing links or merge an installation.
import {
  lstat,
  mkdir,
  readFile,
  readdir,
  writeFile,
  unlink,
  rmdir,
  realpath,
} from 'node:fs/promises';
import path from 'node:path';

export function validSlug(slug) {
  return (
    typeof slug === 'string' &&
    slug.length <= 60 &&
    /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
    !/^(con|prn|aux|nul|com\d|lpt\d)$/.test(slug)
  );
}

async function inspect(file) {
  try {
    return await lstat(file);
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

export async function directory(base, components, create = false) {
  let cursor = await realpath(base);
  for (const component of components) {
    if (!/^[a-zA-Z0-9._-]+$/.test(component) || ['.', '..'].includes(component))
      throw new Error('Invalid directory component');
    cursor = path.join(cursor, component);
    let info = await inspect(cursor);
    if (!info && create) {
      await mkdir(cursor).catch((e) => {
        if (e.code !== 'EEXIST') throw e;
      });
      info = await lstat(cursor);
    }
    if (!info) return null;
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error('Expected an ordinary directory: ' + cursor);
  }
  return cursor;
}

export async function plainFile(base, key) {
  const parts = key.split('/');
  const name = parts.pop();
  const parent = await directory(base, parts);
  if (!parent || !name || name === '.' || name === '..' || name.includes('\\'))
    throw new Error('Missing source: ' + key);
  const file = path.join(parent, name);
  const info = await inspect(file);
  if (!info?.isFile() || info.isSymbolicLink())
    throw new Error('Expected an ordinary file: ' + file);
  return readFile(file);
}

export async function snapshot(base, expected) {
  const keys = Object.keys(expected);
  const pending = [''];
  while (pending.length) {
    const prefix = pending.pop();
    for (const entry of await readdir(path.join(base, prefix), { withFileTypes: true })) {
      const key = prefix + entry.name;
      if (entry.isDirectory() && keys.some((k) => k.startsWith(key + '/'))) pending.push(key + '/');
      else if (!entry.isFile() || !Object.hasOwn(expected, key)) return false;
    }
  }
  for (const key of keys) if (!(await plainFile(base, key)).equals(expected[key])) return false;
  return true;
}

export async function writeNew(parent, name, contents) {
  const dest = path.join(parent, name);
  await mkdir(dest); // Exclusive. A concurrent creator wins without any files changed.
  const written = [],
    dirs = new Set();
  try {
    for (const [key, data] of Object.entries(contents)) {
      const parts = key.split('/');
      const filename = parts.pop();
      const folder = await directory(dest, parts, true);
      if (parts.length) dirs.add(folder);
      const file = path.join(folder, filename);
      await writeFile(file, data, { flag: 'wx' });
      written.push(file);
    }
  } catch (e) {
    for (const file of written.reverse()) await unlink(file).catch(() => {});
    for (const dir of [...dirs].reverse()) await rmdir(dir).catch(() => {});
    await rmdir(dest).catch(() => {});
    throw e;
  }
  return dest;
}
