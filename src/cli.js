#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { openBrowser } from './browser.js';
import { render } from './engine.js';
import { checkMedia } from './media.js';

const help = `RenderLite · local HTML animation renderer

  npm start
  npm run doctor
  npm run render -- scene/index.html --out renders/demo.mp4
  npm run batch -- jobs.json
  npm run project -- movie.json       Combine scenes and effects in one MP4

Render options
  --out PATH                       MP4 destination (will not overwrite)
  --size 360|720|1080|2160|WIDTHxHEIGHT
  --aspect wide|tall|square        Tall swaps the width and height
  --fps 1..60                      Integer, default 30
  --duration SECONDS|auto          Default 8. Auto follows the voice track
  --preset draft|balanced|master   Default balanced
  --voice FILE --voice-gain 100 --voice-at 0
  --music FILE --music-gain 20     Loops to the end of the video
  --sfx FILE --sfx-gain 65 --sfx-at 0
  --subs FILE                      UTF-8 SRT or a .txt transcript in auto mode
  --caption-sync video|voice|auto   Video clock, voice offset or narration pauses
  --eco                            Low-memory encoding and scene hints

Gains are percentages (0..200). Offsets are seconds. Use trusted HTML only.`;

const controller = new AbortController();
process.once('SIGINT', () => controller.abort(new Error('Cancelled.')));
const { signal } = controller;

async function runJobs(jobs, base) {
  const browser = await openBrowser();
  let failed = 0;
  try {
    for (const [i, raw] of jobs.entries()) {
      signal.throwIfAborted();
      const name = typeof raw?.input === 'string' ? path.basename(raw.input) : 'scene';
      const label = '[' + (i + 1) + '/' + jobs.length + '] ' + name;
      let last = -1;
      try {
        const result = await render(raw, {
          base,
          signal,
          browser,
          progress({ frame, total }) {
            const percent = Math.floor((100 * frame) / total);
            if (process.stdout.isTTY)
              process.stdout.write('\r' + label + '  ' + percent + '%  ' + frame + '/' + total);
            else if (Math.floor(percent / 25) !== last) {
              last = Math.floor(percent / 25);
              console.log(label, percent + '%');
            }
          },
        });
        console.log(
          '\nSaved ' +
            result.out +
            '  (' +
            result.width +
            '×' +
            result.height +
            ', ' +
            result.frames +
            ' frames)'
        );
      } catch (e) {
        signal.throwIfAborted();
        failed++;
        console.error('\n' + label + ' failed: ' + e.message);
      }
    }
  } finally {
    await browser.close();
  }
  if (failed) process.exitCode = 1;
}

async function main() {
  const [, , command, ...args] = process.argv;
  if (!command || ['help', '-h', '--help'].includes(command) || args.includes('--help'))
    return console.log(help);
  if (command === 'studio') {
    const { studio } = await import('./studio.js');
    await studio({ signal });
  } else if (command === 'doctor') {
    console.log('Node', process.version);
    console.log((await checkMedia()).join('\n'));
    const b = await openBrowser();
    try {
      const p = await b.newPage();
      const webgl = await p.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
      console.log(
        'Chromium',
        b.version(),
        '· WebGL 2:',
        webgl ? 'available' : 'unavailable (Three.js requires WebGL 2)'
      );
    } finally {
      await b.close();
    }
    console.log('Ready to render.');
  } else if (command === 'batch' || command === 'project') {
    if (args.length !== 1) throw new Error('Provide one JSON file.');
    const file = path.resolve(args[0]);
    const text = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '');
    let jobs;
    try {
      jobs = JSON.parse(text);
    } catch (e) {
      throw new Error('Invalid ' + command + ' JSON in ' + path.basename(file) + '. ' + e.message);
    }
    if (command === 'project') {
      if (!jobs || Array.isArray(jobs) || typeof jobs !== 'object')
        throw new Error('A project must be a single JSON object.');
      return runJobs([jobs], path.dirname(file));
    }
    if (!Array.isArray(jobs) || !jobs.length)
      throw new Error('Batch file must be a non-empty array.');
    await runJobs(jobs, path.dirname(file));
  } else if (command === 'render') {
    const keys = [
      'out',
      'size',
      'aspect',
      'fps',
      'duration',
      'preset',
      'voice',
      'voice-gain',
      'voice-at',
      'music',
      'music-gain',
      'sfx',
      'sfx-gain',
      'sfx-at',
      'subs',
      'caption-sync',
    ];
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        ...Object.fromEntries(keys.map((k) => [k, { type: 'string' }])),
        eco: { type: 'boolean' },
      },
    });
    if (positionals.length !== 1)
      throw new Error('Provide one HTML file. Run with --help for options.');
    const job = { input: positionals[0] };
    for (const [k, v] of Object.entries(values))
      job[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
    await runJobs([job], process.cwd());
  } else throw new Error('Unknown command. Run with --help for instructions.');
}

main().catch((e) => {
  console.error('RenderLite:', e.message);
  process.exitCode = signal.aborted ? 130 : 1;
});
