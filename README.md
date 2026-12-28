# RenderLite

Turn local HTML, CSS, Canvas and Three.js animations into H.264 MP4s. RenderLite Studio and the RenderLite AI Skill share the same renderer. Start a scene with a coding agent, open its HTML in Studio for a manual review and use the CLI for repeatable exports.

**[Official website](https://zyandapadap39-dot.github.io/RenderLitev/)** · [Timeline guide](docs/TIMELINE.md) · [Install the AI Skill](docs/AI-SKILL.md) · [Windows guide in Filipino](docs/WINDOWS.md) · [Scene API](docs/SCENES.md) · [CLI reference](docs/CLI.md) · [Contributing](CONTRIBUTING.md)

![RenderLite Studio editing a 3D fan between Gear Lab and Orbit in a ten-second timeline](docs/studio.png)

| Start here | What to do after [setup](#quick-start) |
| --- | --- |
| **Studio** | Run `npm start` to arrange scenes and effects, preview captions and export a queue. |
| **AI Skill** | Run `npm run skill:install -- both` to make the project instructions available to Codex and Claude Code. [Choose one client or try a prompt](docs/AI-SKILL.md). |
| **CLI** | Run `npm run demo:timeline` for a ten-second 720p video with music and two effects. |

## What you can render

| Source or task | How RenderLite handles it |
| --- | --- |
| HTML and CSS | Samples CSS animations, including their delays and keyframes |
| JavaScript and Canvas | Advances animation callbacks and timers on a frame clock |
| Three.js | Renders WebGL 2 locally with [camera, object and light keyframes](docs/SCENES.md#scene-time-and-3d-keyframes) |
| Timeline | Combines up to 100 local scenes into one MP4 with frame-aligned cuts |
| Narration | Sets the duration from a voice track, including its start offset |
| Music and effects | Loops a music bed and mixes up to 16 individually timed sound effects |
| Captions | Burns in SRT or estimates phrase timing from supplied text and narration pauses |
| Batch work | Processes queued projects in order, with one MP4 per job |

Video export supports landscape, portrait and square formats. Choose 360p, 720p, 1080p or UHD 4K, or set even custom dimensions in the CLI. Draft mode uses JPEG input frames and two video encoder threads. The encoder streams frames through a pipe, so there is no folder of frame images to clean up.

## Quick start

Use Node.js 22 or 24 with npm, a recent FFmpeg build with ffprobe, libx264 and AAC (6 or newer recommended), and a compatible Chromium browser. The first setup needs internet access. Rendering is local and requires no API key.

**Windows** — Extract the project first. Run `Setup-Windows.cmd` to check for Node and FFmpeg. It offers to install missing tools through WinGet. Then open `Start-RenderLite.cmd`. Studio can use an installed Microsoft Edge or Chrome. See the [Windows instructions](docs/WINDOWS.md) for manual setup.

**Terminal** — From the folder containing `package.json`, with Node and FFmpeg installed, run the following commands.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run doctor
npm start
```

On Linux, `npx playwright install --with-deps chromium` can also install the system libraries Chromium needs. A graphical desktop is required for Studio. CLI renders work headlessly.

1. Launch Studio. The Orbit example opens automatically.
2. Pick **Examples** to try CSS or Three.js, or choose **Open HTML** to load a trusted scene.
3. For multiple clips, use **+ Scene**. Select a block to adjust its duration, move it with the arrows or replace it. Choose an aspect ratio, resolution, frame rate, duration and preset. Use **Quick draft** on slower hardware. It selects 360p, 15 fps, Draft and Low memory while keeping your aspect and timing.
4. Add voice, music and sound effects. **Match voice** scales the timeline to the narration. For captions, load a timed SRT or use **Auto** with clean narration and a UTF-8 transcript. [Check phrase timing](docs/TIMELINE.md#set-subtitle-timing) before export.
5. Use **Export MP4** to render all waiting jobs. **Add to queue** saves the current settings for later in this session.
6. Open **renders/** to see the results. Leave the app and terminal open until rendering finishes.

Studio adds a numeric suffix to avoid overwriting previous exports. The CLI reports an error if the target already exists.

## Try three scenes in one MP4

This [sample project](examples/timeline.json) moves from a pair of gears to an exploded 3D fan and then to Saturn. It requires WebGL 2. Try the silent draft first or render the scored version. The two commands use different filenames.

```sh
npm run project -- examples/timeline.json
npm run demo:timeline
```

See [Edit a timeline](docs/TIMELINE.md) for a narrated project with multiple sound effects. Automatic captions require supplied text. The renderer estimates timing from pauses and does not transcribe speech.

## RenderLite AI Skill

Install from the same project folder. Choose `codex`, `claude` or `both`. For both clients, run the following commands.

```sh
npm run skill:install -- both
npm run skill:install -- both --check
```

Open this folder in your agent. Try this request in Codex, or replace `$renderlite` with `/renderlite` in Claude Code.

> $renderlite Create a vertical six-second animation showing a paper plane completing a loop over a city. Draw it in Canvas, render a 360p draft, check the first and last frames, then export a silent 720p MP4. Keep the editable HTML.

The installer copies [the skill](skills/renderlite/SKILL.md) into this checkout only. Your agent supplies the AI and needs permission to write files and run local commands. Studio and the CLI work independently. See the [step-by-step guide](docs/AI-SKILL.md) for discovery checks, privacy, supported workflows, sample prompts and updates.

> $renderlite Create a three-scene explainer about a bicycle drivetrain. Start with a Canvas diagram, use a Three.js camera move to reveal the chain, then animate the gear ratio in CSS. Keep a project JSON and render a 360p low-memory draft. Check both cuts.

## Command line

Render the sample, export a portrait video with captions, or queue two jobs.

```sh
npm run demo
npm run render -- examples/orbit/index.html --aspect tall --size 720 --fps 24 --duration 8 --preset draft --subs examples/orbit/labels.srt --out renders/portrait.mp4
npm run batch -- examples/jobs.json
```

To use a voiceover and music, replace the sample filenames in this command with your own files.

```sh
npm run render -- examples/kinetic/index.html --voice narration.wav --duration auto --music bed.mp3 --music-gain 15 --out renders/clip.mp4
```

## Drafts for slower computers

Append `--eco` to a render or draft command to limit buffering and use one encoder thread. Studio’s Quick draft enables this automatically. The following shortcuts use 15 fps, a 360-pixel short side and Draft encoding. The first example uses the supplied SRT. Run `npm run batch -- examples/drafts.json` to queue all three with their own output names.

```sh
npm run draft:vertical -- examples/gears/index.html --duration 8 --subs examples/gears/labels.srt --out renders/gears.mp4
npm run draft:landscape -- examples/orbit/index.html --duration 8 --out renders/landscape.mp4
npm run draft:square -- examples/rebound/index.html --duration 3 --out renders/rebound.mp4
npm run verify -- renders/rebound.mp4 --size 360x360 --fps 15 --frames 45
```

Compared with 720p at 30 fps, these drafts process one eighth as many output pixels per second. Browser startup, scene logic, audio and 3D drawing still take time. On a machine with 8 GB of RAM or an older GPU, start with a two-second CSS or Canvas test. Close other heavy apps and run a single queue. The headless renderer requests software graphics and x264 uses the CPU. Three.js needs WebGL 2. Complex geometry, shadows, high frame rates or 4K may be impractical. Preview can skip frames. Check the exported file, then try 720p, 24 fps and Balanced for a final pass.

## Examples

![Saturn and its rings in the built-in Orbit animation](docs/orbit.jpg)

*The Orbit example uses a procedural Canvas scene. Run `npm run demo` to render the eight-second animation with its original synthesized score.*

| Scene | What to explore |
| --- | --- |
| [Orbit](examples/orbit/orbit.js) | Procedural lighting, rings and orbital motion |
| [Kinetic](examples/kinetic/index.html) | Animated typography in HTML and CSS |
| [Turbine](examples/turbine/fan.js) | Twisted blades, an exploded assembly and camera keyframes |
| [Helix](examples/helix/index.html) | WebGL 2 using the local Three.js module |
| [Bounce Back](examples/rebound/index.html) | A three-second square basketball animation created through the skill workflow |
| [Gear Lab](examples/gears/gears.js) | A 36-tooth gear turns a 12-tooth gear. The [timed labels](examples/gears/labels.srt) follow the demonstration. |

Studio opens the visual portion of each example. Use the demo commands for the generated music, or choose your own files in Studio.

## Author a scene

For an editable starter, run `npm run scene -- canvas sunrise` and open `work/sunrise/index.html`. Other starter types are `css` and `three`.

For a minimal example, save this as `index.html` in its own folder. The renderer calls `renderFrame` with time in seconds, starting at zero. The dot completes one orbit in the selected duration.

```html
<!doctype html>
<style>
  body { margin: 0; background: #10121c; }
  #dot { position: fixed; width: 12vmin; height: 12vmin; border-radius: 50%; background: coral; }
</style>
<div id="dot"></div>
<script>
  const dot = document.querySelector('#dot');
  window.renderFrame = (seconds, { duration }) => {
    const angle = 2 * Math.PI * seconds / duration;
    dot.style.left = `calc(50% - 6vmin + ${32 * Math.cos(angle)}vmin)`;
    dot.style.top = `calc(50% - 6vmin + ${32 * Math.sin(angle)}vmin)`;
  };
</script>
```

The [scene guide](docs/SCENES.md) covers loading assets and controlling time.

## Limits and trust

- Use HTML and media you trust. Both preview and export execute JavaScript. Put each project in a dedicated folder without credentials or private files.
- Bundle assets under the entry file's folder. Remote resources, workers and embedded frames are blocked. A project that depends on a CDN, a login or a development server needs adaptation.
- Audio comes from the selected tracks. Embedded media, user interactions, native video playback, Web Audio and arbitrary animation libraries may need a custom `renderFrame` hook.
- Preview can skip frames and may downscale the scene. Export renders every frame. Machine speed, fonts and WebGL support affect time and appearance. Large scenes can exceed available memory.
- The queue lives in memory. Keep source files in place until export finishes. Save repeatable jobs as [JSON](examples/jobs.json).

## Development

```sh
npm test
npm run test:integration
```

Unit tests run with Node after `npm ci --ignore-scripts`. Integration tests exercise Chromium, FFmpeg, local file selection, actual MP4 output, cancellation, starter animations and audio timing. CI is configured for Windows and Linux unit checks plus a Linux render run. See [contributing](CONTRIBUTING.md), [security](SECURITY.md) and the [change log](CHANGELOG.md).

RenderLite code and original examples use the [MIT license](LICENSE). Third-party software has its [own licenses](NOTICE.md).
