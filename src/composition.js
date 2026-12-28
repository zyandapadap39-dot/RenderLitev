import { scene } from './browser.js';

// Studio and export keep only the active scene's browser context.
export function composition(browser, job, options = {}) {
  const cuts = job.cuts ?? [{ input: job.input, start: 0, frames: job.frames }];
  let stage,
    current = -1,
    selected = -1;
  async function close() {
    await stage?.close();
    stage = undefined;
    selected = -1;
  }
  return {
    close,
    async grab(frame) {
      if (!Number.isInteger(frame) || frame < 0 || frame >= job.frames)
        throw new Error('Frame is outside the timeline.');
      const i = cuts.findLastIndex((c) => c.start <= frame);
      const { input, start, frames } = cuts[i];
      try {
        if (selected !== i || frame < current) {
          await close();
          options.signal?.throwIfAborted();
          const cues = job.cues?.filter(
            (c) => c.end > start / job.fps && c.start < (start + frames) / job.fps
          );
          stage = await scene(
            browser,
            {
              ...job,
              input,
              frames,
              duration: frames / job.fps,
              startFrame: start,
              sceneIndex: i,
              cues,
            },
            options
          );
          selected = i;
        }
        const data = await stage.grab(frame - start);
        current = frame;
        return data;
      } catch (error) {
        if (!job.cuts || options.signal?.aborted) throw error;
        throw new Error('Scene ' + (i + 1) + ': ' + error.message, { cause: error });
      }
    },
  };
}
