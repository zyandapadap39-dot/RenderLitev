# Contributing

A reproducible example is the most useful place to start. Use the issue templates for bugs and feature proposals. Only share code and assets that you have permission to publish.

## Local checks

1. Install Node 22 or later, FFmpeg and ffprobe. Run `npm ci --ignore-scripts` and `npx playwright install chromium`.
2. Run `npm run doctor` to verify the local media tools and browser.
3. Run `npm test` for file, timing, subtitle and encoder argument tests.
4. Run `npm run test:integration` to exercise the render pipeline and Studio.
5. Try `npm start`. Check a portrait and landscape scene, then inspect the result in a media player.
6. For skill changes, edit `skills/renderlite/`. Test both installation targets in a clean checkout. If you change the file set, update the installer manifest and tests. Try a prompt from [the guide](docs/AI-SKILL.md).
7. Run `npm audit --audit-level=high` and `npm run demo:gears`. Review the MP4 as well as its verification output. Move the previous output before rerunning.

## Contribute a scene

1. Start in `work/` with [an editable starter](docs/AI-SKILL.md#4-try-the-same-workflow-by-hand) and test a short draft. Keep your private files there.
2. Copy only the finished source files and redistributable assets into a new `examples/your-scene/` folder. Include an `index.html`, the recommended aspect and duration, and one reproducible command. Use relative paths and document any asset credits.
3. Check the first frame, a point in the middle and the last frame. Run [the MP4 verifier](docs/CLI.md) with your expected dimensions, frame rate and frame count.
4. Link a preview in your pull request. Keep rendered videos and personal audio out of Git. If you only want to share the finished animation, use the [showcase form](https://github.com/zyandapadap39-dot/RenderLitev/issues/new?template=showcase.yml).

## Code map

| Area | Files |
| --- | --- |
| Entry points | `src/cli.js`, `src/studio.js` |
| Configuration, SRT and time | `src/config.js`, `src/captions.js`, `src/clock.js` |
| Scene routing, cuts and motion | `src/browser.js`, `src/composition.js`, `src/motion.js` |
| Encoding and file publication | `src/media.js`, `src/engine.js` |
| Studio interface | `studio/` |
| Installation and scene creation | `skills/renderlite/`, `scripts/install-skill.js`, `scripts/new-scene.js`, `scripts/project-files.js` |
| Media checks | `scripts/verify-video.js` |
| Original scenes and music | `examples/`, `scripts/score.js` |

Keep changes focused. Include a test for behavior that can regress. For rendering changes, report the environment, resolution, frame count and test scene. Review the diff for credentials, media files, generated output and local paths before submitting. Contributions are offered under the MIT license.
