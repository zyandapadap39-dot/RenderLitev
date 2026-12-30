// RenderLite MP4 review. Never publish a partial review or merge it into an existing folder.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { inputFile, root } from '../src/config.js';
import { binary } from '../src/media.js';
import { directory, writeNew, validSlug } from './project-files.js';
import { verifyVideo } from './verify-video.js';

const run = promisify(execFile);
export function reviewFrames(total) {
  if (!Number.isSafeInteger(total) || total < 24)
    throw new Error('The review needs at least 24 frames.');
  return Array.from({ length: 24 }, (_, i) => Math.round((i * (total - 1)) / 23));
}

export async function reviewStory(project, file, name) {
  if (!validSlug(name)) throw new Error('Choose an unused lowercase review name.');
  if (await directory(project, ['work', name])) throw new Error('Review folder already exists.');
  const input = await inputFile(project, file, 'MP4');
  const video = await verifyVideo(input);
  const frames = reviewFrames(video.frames);
  const select = frames.map((n) => 'eq(n,' + n + ')').join('+');
  const tmp = await mkdtemp(path.join(tmpdir(), 'renderlite-review-'));
  const withAudio = video.audio !== 'none';
  try {
    const filters = [
      'blackdetect=d=0.2:pix_th=0.1',
      'freezedetect=n=-50dB:d=1',
      "select='" + select + "'",
      'scale=180:320:force_original_aspect_ratio=decrease',
      'pad=180:320:(ow-iw)/2:(oh-ih)/2:color=0x0d1420',
      'setsar=1',
      'tile=4x3:padding=4:margin=4:color=0x0d1420',
    ];
    const { stderr } = await run(
      binary('ffmpeg'),
      [
        '-hide_banner',
        '-nostats',
        '-nostdin',
        '-n',
        '-filter_threads',
        '1',
        '-protocol_whitelist',
        'file,pipe',
        '-threads',
        '2',
        '-i',
        input,
        '-map',
        '0:v:0',
        '-vf',
        filters.join(','),
        '-fps_mode',
        'passthrough',
        '-q:v',
        '2',
        '-threads',
        '1',
        '-start_number',
        '1',
        path.join(tmp, 'sheet-%d.jpg'),
        ...(withAudio
          ? ['-map', '0:a:0', '-af', 'ebur128=framelog=verbose', '-f', 'null', '-']
          : []),
      ],
      { windowsHide: true, maxBuffer: 4 * 1024 * 1024 }
    );
    const marks = stderr.split(/\r?\n/).flatMap((line) => {
      const hit = line.match(/(?:black_start:|lavfi\.freezedetect\.freeze_start:)[^\r\n]+/);
      return hit ? [hit[0]] : [];
    });
    const loudness = stderr.match(/Integrated loudness:\s+I:\s+(-?[\d.]+) LUFS/)?.[1];
    const report = [
      '# Review notes',
      '',
      video.size + ' · ' + video.fps + ' fps · ' + video.frames + ' frames · ' + video.audio,
      withAudio ? 'Integrated loudness in LUFS — ' + (loudness ?? 'unavailable') : 'Silent video',
      '',
      '## Frames to inspect',
      '',
      'Read across each row. Times are in seconds from the beginning of the video.',
      '',
      ...[0, 1].flatMap((index) => [
        '![Sheet ' + (index + 1) + '](sheet-' + (index + 1) + '.jpg)',
        '',
        ...Array.from({ length: 3 }, (_, row) => {
          const offset = index * 12 + row * 4;
          return (
            '- ' +
            frames
              .slice(offset, offset + 4)
              .map((n) => (n / video.fps).toFixed(3))
              .join(' · ')
          );
        }),
        '',
      ]),
      '## Possible black or frozen intervals',
      '',
      'Review dark sequences of at least 0.2 s and still frames of at least 1 s. Fades and deliberate holds can trigger these checks. Watch the full video and listen to the mix.',
      '',
      ...(marks.length ? marks.map((x) => '- ' + x) : ['No intervals flagged.']),
      '',
    ].join('\n');
    const output = {
      'sheet-1.jpg': await readFile(path.join(tmp, 'sheet-1.jpg')),
      'sheet-2.jpg': await readFile(path.join(tmp, 'sheet-2.jpg')),
      'review.md': report,
    };
    return await writeNew(await directory(project, ['work'], true), name, output);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4)
      throw new Error('Usage: npm run story:review -- renders/story.mp4 review-v1');
    console.log(await reviewStory(root, process.argv[2], process.argv[3]));
  } catch (error) {
    console.error('RenderLite:', error.message);
    process.exitCode = 1;
  }
}
