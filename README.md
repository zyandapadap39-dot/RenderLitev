<p align="center">
  <img src="docs/media/readme-banner.svg" width="100%" alt="RenderLite — From code to motion. Open-source animation toolkit.">
</p>

<p align="center">
  <a href="https://github.com/zyandapadap39-dot/RenderLitev/actions/workflows/ci.yml"><img src="https://github.com/zyandapadap39-dot/RenderLitev/actions/workflows/ci.yml/badge.svg?branch=main" alt="RenderLite checks on main"></a>
  <a href="https://github.com/zyandapadap39-dot/RenderLitev/releases/tag/v0.3.0"><img src="docs/badges/release.svg" alt="Release v0.3.0"></a>
  <a href="#quick-start"><img src="docs/badges/node.svg" alt="Node.js 22 or 24"></a>
  <a href="LICENSE"><img src="docs/badges/license.svg" alt="MIT license"></a>
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/sponsor/"><img src="docs/badges/sponsor.svg" alt="Sponsor this project"></a>
</p>

<p align="center">
  <a href="https://github.com/zyandapadap39-dot/RenderLitev/releases/download/v0.3.0/RenderLite-v0.3.0.zip"><img src="https://img.shields.io/badge/Download-v0.3.0-ff633f?style=for-the-badge&logo=github&logoColor=white" alt="Download v0.3.0"></a>
  &nbsp;
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/play/"><img src="https://img.shields.io/badge/Live_editor-try_a_scene-16181c?style=for-the-badge&logoColor=white" alt="Open the live editor"></a>
  &nbsp;
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/"><img src="https://img.shields.io/badge/Website-renderlite-16181c?style=for-the-badge" alt="Official website"></a>
  &nbsp;
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/media/showreel.mp4"><img src="https://img.shields.io/badge/Watch-showreel-16181c?style=for-the-badge" alt="Watch the 10-second demo"></a>
</p>

<p align="center">
  <strong>RenderLite turns web animations into MP4 videos on your computer.</strong><br>
  Write a scene in HTML, CSS, Canvas or Three.js — or ask a coding agent to create one.<br>
  Add narration, captions and sound in Studio, or render a batch from the command line.
</p>

<p align="center">
  <a href="#showcase">Showcase</a>
  &nbsp;·&nbsp;
  <a href="#zy-3d-stickman-skill">Zy 3D Stickman</a>
  &nbsp;·&nbsp;
  <a href="#pinoy-sad-story-shorts">Pinoy Shorts</a>
  &nbsp;·&nbsp;
  <a href="#3d-explainer-videos">3D Explainers</a>
  &nbsp;·&nbsp;
  <a href="#quick-start">Quick start</a>
  &nbsp;·&nbsp;
  <a href="#renderlite-ai-skill">AI Skill</a>
  &nbsp;·&nbsp;
  <a href="#examples">Examples</a>
  &nbsp;·&nbsp;
  <a href="docs/WINDOWS.md#midnight-court">Gabay sa Filipino</a>
</p>

> [!TIP]
> **[Try the live editor](https://zyandapadap39-dot.github.io/RenderLitev/play/)** to remix a basketball scene in your browser. Save the HTML, then [export an MP4 in Studio](#your-first-studio-export).

---

## Three ways to render

Studio, the CLI and the AI Skill use the same renderer. Start a scene with a coding agent, review the HTML in Studio, and repeat the export from the terminal.

<table>
  <tr>
    <td width="33%" valign="top">
      <h3 align="center">Studio</h3>
      <p align="center">Arrange scenes, preview captions and queue exports on your desktop.</p>
      <p align="center"><a href="#quick-start"><code>npm start</code></a></p>
    </td>
    <td width="33%" valign="top">
      <h3 align="center">Command line</h3>
      <p align="center">Render one clip or a batch. Headless — no window required.</p>
      <p align="center"><a href="#command-line"><code>npm run demo</code></a></p>
    </td>
    <td width="33%" valign="top">
      <h3 align="center">AI Skill</h3>
      <p align="center">Hand Codex or Claude Code a prompt. It writes the scene and exports MP4.</p>
      <p align="center"><a href="#renderlite-ai-skill">Install the skill</a></p>
    </td>
  </tr>
</table>

<p align="center">
  <a href="docs/TIMELINE.md">Timeline</a>
  &nbsp;·&nbsp;
  <a href="docs/SCENES.md">Scene API</a>
  &nbsp;·&nbsp;
  <a href="docs/CLI.md">CLI reference</a>
  &nbsp;·&nbsp;
  <a href="docs/WINDOWS.md">Windows · Filipino</a>
  &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Contributing</a>
</p>

---

<a name="showcase"></a>

## Showcase

<p align="center">
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/media/saturn.mp4">
    <picture>
      <source media="(max-width: 540px) and (prefers-reduced-motion: reduce)" srcset="docs/media/renderlite-cover-mobile.webp">
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/renderlite-cover.webp">
      <source media="(max-width: 540px)" srcset="docs/media/renderlite-saturn-mobile.webp">
      <img src="docs/media/renderlite-saturn.webp" width="100%" alt="Play Saturn 3D. RenderLite Studio previews Saturn and its rings above a three-scene timeline.">
    </picture>
  </a>
  <br>
  <strong><a href="https://zyandapadap39-dot.github.io/RenderLitev/media/saturn.mp4">▶ Watch Saturn 3D · 0:06</a></strong>
  &nbsp;·&nbsp;
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/#showcase">Full gallery</a>
  &nbsp;·&nbsp;
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/media/showreel.mp4">Showreel with sound</a>
</p>

<table>
  <tr>
    <td width="43.2%" valign="top">
      <a href="https://zyandapadap39-dot.github.io/RenderLitev/media/palaisdaan.mp4">
        <picture>
          <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/palaisdaan-still.webp">
          <img src="docs/media/palaisdaan.webp" width="100%" alt="Watch Palaisdaan. A stickman digs a backyard pond and fills it with tilapia.">
        </picture>
      </a>
      <br>
      <strong><a href="https://zyandapadap39-dot.github.io/RenderLitev/media/palaisdaan.mp4">Palaisdaan · 1:25</a></strong><br>
      3D short with Tagalog audio and captions.
    </td>
    <td width="56.8%" valign="top">
      <a href="skills/pinoy-sad-story-shorts/SKILL.md">
        <img src="docs/media/pinoy-sad-story-shorts.webp" width="100%" alt="Mga eksena ng mag-ina sa bahay, sa tindahan at sa paliparan.">
      </a>
      <br>
      <strong><a href="#pinoy-sad-story-shorts">Pinoy Sad Story Shorts</a></strong><br>
      Vertical story scenes for an AI agent.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <a href="https://zyandapadap39-dot.github.io/RenderLitev/#showcase">
        <img src="docs/media/scenes.jpg" width="100%" alt="Six RenderLite scenes: Saturn, kinetic type, an exploded turbine, gears, a helix and a moonlit basketball court.">
      </a>
      <br>
      <strong><a href="#examples">Scene library</a></strong><br>
      Saturn, kinetic type, turbine, gears, helix and Midnight Court.
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <a href="https://zyandapadap39-dot.github.io/RenderLitev/play/">
        <img src="docs/media/court.jpg" width="100%" alt="The same basketball mid-bounce on a sunset court and under a starry sky.">
      </a>
      <br>
      <strong><a href="https://zyandapadap39-dot.github.io/RenderLitev/play/">Midnight Court · live editor</a></strong><br>
      Sunset or night, your title, three aspect ratios.
    </td>
  </tr>
</table>

---

<a name="3d-stickman"></a>

## Zy 3D Stickman Skill

<p align="center">
  <a href="https://raw.githubusercontent.com/zyandapadap39-dot/RenderLitev/refs/heads/main/skills/zy-3d-stickman.zip">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/badges/download-zy-3d-stickman.svg#still">
      <img src="docs/badges/download-zy-3d-stickman.svg" width="364" alt="Download Zy 3D Stickman Skill (ZIP)">
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://raw.githubusercontent.com/zyandapadap39-dot/RenderLitev/refs/heads/main/skills/zy-3d-stickman.zip"><strong>zy-3d-stickman.zip</strong></a> · 64 KiB<br>
  Vertical cartoon shorts with a moving 3D camera and captions timed to your voice-over.<br>
  On a phone or tablet, open the ZIP in <strong>Files</strong> and tap <strong>Extract</strong>.<br>
  Keep the <code>toon-canyon-shorts</code> folder together so your agent can use <code>SKILL.md</code> and its scripts.
</p>

<p align="center">
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/media/palaisdaan.mp4">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/palaisdaan-still.webp">
      <img src="docs/media/palaisdaan.webp" width="270" alt="Watch Palaisdaan. A stickman digs a backyard pond and fills it with tilapia.">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="https://zyandapadap39-dot.github.io/RenderLitev/media/palaisdaan.mp4">▶ Watch Palaisdaan · 1:25</a></strong><br>
  Reference video with Tagalog narration and captions
</p>

<details>
<summary>Explore the Saturn and Turbine examples</summary>

**Saturn · Three.js**

<p align="center">
  <a href="examples/saturn/">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/saturn-3d-still.webp">
      <img src="docs/media/saturn-3d.webp" width="100%" alt="A moon orbits Saturn as the camera tilts above its rings and cloud bands turn across the sunlit face.">
    </picture>
  </a>
</p>

After [setup](#quick-start) on the [latest main branch](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip), choose **Examples → Saturn · 3D** in Studio. You can also [edit the scene](examples/saturn/saturn.js) and render the six-second loop with WebGL 2.

```sh
npm run render -- examples/saturn/index.html --size 360 --fps 20 --duration 6 --preset balanced --out renders/saturn-3d.mp4
```

**Turbine · Three.js**

<p align="center">
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/#showcase">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/social-preview.png">
      <img src="docs/media/renderlite.gif" width="100%" alt="RenderLite demo gallery. A rotating Three.js turbine separates into the housing, rotor and nose, then reassembles.">
    </picture>
  </a>
</p>

[View the turbine animation source](examples/turbine/banner.html)

</details>

## Pinoy Sad Story Shorts

<p align="center">
  <a href="https://raw.githubusercontent.com/zyandapadap39-dot/RenderLitev/refs/heads/main/skills/pinoy-sad-story-shorts-skill.zip">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/badges/download-pinoy-sad-story.svg#still">
      <img src="docs/badges/download-pinoy-sad-story.svg" width="324" alt="Download original Pinoy Sad Story Shorts skill (ZIP)">
    </picture>
  </a>
</p>

**[SKILL.md](skills/pinoy-sad-story-shorts/SKILL.md)** · **[MASTER_PROMPT.md](skills/pinoy-sad-story-shorts/MASTER_PROMPT.md)**

I-extract ang ZIP, ipabasa sa AI agent ang `SKILL.md` at kopyahin sa chat ang `MASTER_PROMPT.md`. Hiwalay ang `pinoy-animated-shorts` engine na kailangan para sa animation.

<p align="center">
  <img src="docs/media/pinoy-sad-story-shorts.webp" width="620" alt="Pinoy Sad Story Shorts — mga eksena ng mag-ina sa bahay, sa tindahan at sa paliparan.">
</p>

## 3D Explainer Videos

Gumawa ng Taglish na 3D explainer sa Blender, mula 30 segundo hanggang 3 minuto. Sa bawat kuwento, ipakita kung ano ang nangyayari, bakit may problema at paano gumagana ang solusyon.

<p align="center">
  <a href="https://raw.githubusercontent.com/zyandapadap39-dot/RenderLitev/refs/heads/main/skills/3d-explainer-videos.zip">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/badges/download-3d-explainer.svg#still">
      <img src="docs/badges/download-3d-explainer.svg" width="324" alt="Download 3D Explainer Videos skill (ZIP)">
    </picture>
  </a>
</p>

<p align="center">
  <strong><a href="skills/3d-explainer-videos/SKILL.md">SKILL.md</a></strong>
  &nbsp;·&nbsp;
  <strong><a href="skills/3d-explainer-videos/MASTER_PROMPT.txt">MASTER_PROMPT.txt</a></strong>
  &nbsp;·&nbsp;
  <a href="skills/3d-explainer-videos/MASTER_PROMPT.md">Markdown</a>
  &nbsp;·&nbsp;
  <a href="skills/3d-explainer-videos/references/08_INSTALL.md">Installation guide</a>
</p>

I-extract ang ZIP at ilagay ang buong `3d-explainer-videos` folder sa `~/.claude/skills/`. Kailangan ang Blender 4.2+, Python 3.10+ at FFmpeg. Pagkatapos ng setup, kopyahin ang [master prompt](skills/3d-explainer-videos/MASTER_PROMPT.txt) sa bagong chat sa Claude Code o sa Code tab ng Claude desktop app.

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="skills/3d-explainer-videos/code/examples/02_bubong_bagyo/">
        <img src="skills/3d-explainer-videos/code/examples/02_bubong_bagyo/contact_sheet.jpg" width="100%" alt="Mga eksena ng hangin sa bubong at ng mga koneksiyon mula bubong hanggang pundasyon.">
      </a>
      <br>
      <strong><a href="skills/3d-explainer-videos/code/examples/02_bubong_bagyo/">Bubong na Hindi Tinatangay ng Bagyo</a></strong>
    </td>
    <td width="50%" valign="top">
      <a href="skills/3d-explainer-videos/code/examples/03_tilapia_aeration/">
        <img src="skills/3d-explainer-videos/code/examples/03_tilapia_aeration/contact_sheet.jpg" width="100%" alt="Mga eksena sa palaisdaan mula gabi hanggang madaling-araw at ang pag-andar ng aerator.">
      </a>
      <br>
      <strong><a href="skills/3d-explainer-videos/code/examples/03_tilapia_aeration/">Bakit Hinihingal ang Tilapia Tuwing Madaling-Araw?</a></strong>
    </td>
  </tr>
</table>

Kasama sa dalawang halimbawa ang Blender scripts, word timings, sound cues at mga preview. Sarili mong audio ang gagamitin sa pag-render.

## Try the basketball tutorial

1. **[Open Midnight Court](https://zyandapadap39-dot.github.io/RenderLitev/play/)** in your browser. Switch between sunset and night, choose a ball color and add your own title. No account or setup needed.
2. Pick **9:16** for Shorts, **1:1** for a square post or **16:9** for landscape. Choose **Download HTML** to save your editable scene.
3. On a computer with [RenderLite installed](#quick-start), choose **Open HTML** in Studio. Select the downloaded file, match the aspect ratio, set **3 seconds**, then choose **Quick draft** and **Export MP4**.

The browser saves a single HTML file. Studio or the CLI makes the video. The download works with v0.3.0. The built-in **Midnight Court** sample and `npm run demo:court` are available in the [latest source ZIP](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip).

[Follow the tutorial in Filipino](docs/WINDOWS.md#midnight-court) · [Copy an AI prompt](docs/AI-SKILL.md#remix-the-basketball-court) · [Open the example files](examples/court/)

## Quick start

Start with the [release ZIP](https://github.com/zyandapadap39-dot/RenderLitev/releases/download/v0.3.0/RenderLite-v0.3.0.zip) or a [checkout of main](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip) for the newest examples. Use Node.js 22 or 24 with npm, a recent FFmpeg build with ffprobe, libx264 and AAC (6 or newer recommended), and a compatible Chromium browser. The first setup needs internet access. Rendering is local and requires no API key.

**Windows** — Extract the project first. Run `Setup-Windows.cmd` to check for Node and FFmpeg. It offers to install missing tools through WinGet. Then open `Start-RenderLite.cmd`. Studio can use an installed Microsoft Edge or Chrome. See the [Windows instructions](docs/WINDOWS.md) for manual setup.

**Terminal** — From the folder containing `package.json`, with Node and FFmpeg installed:

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run doctor
npm start
```

On Linux, `npx playwright install --with-deps chromium` can also install the system libraries Chromium needs. A graphical desktop is required for Studio. CLI renders work headlessly.

### Your first Studio export

<p align="center">
  <img src="docs/studio.png" width="100%" alt="RenderLite Studio editing a 3D fan between Gear Lab and Orbit in a ten-second timeline">
</p>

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

The draft creates `renders/timeline.mp4`. The version with audio creates `renders/timeline-demo.mp4`. You can also [download the finished video](https://github.com/zyandapadap39-dot/RenderLitev/releases/download/v0.3.0/RenderLite-v0.3.0-Demo.mp4) without installing RenderLite.

See [Edit a timeline](docs/TIMELINE.md) for a narrated project with multiple sound effects. Automatic captions require supplied text. The renderer estimates timing from pauses and does not transcribe speech.

## RenderLite AI Skill

Install from the same project folder. Choose `codex`, `claude` or `both`.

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

Video export supports landscape, portrait and square formats. Choose 360p, 720p, 1080p or UHD 4K, or set even custom dimensions in the CLI. Draft mode uses JPEG input frames and two video encoder threads. The encoder streams frames through a pipe so you have no frame images to clean up.

## Drafts for slower computers

Append `--eco` to a render or draft command to limit buffering and use one encoder thread. Studio’s Quick draft enables this automatically. The following shortcuts use 15 fps, a 360-pixel short side and Draft encoding. The first example uses the supplied SRT. Run `npm run batch -- examples/drafts.json` to queue all three with their own output names.

```sh
npm run draft:vertical -- examples/gears/index.html --duration 8 --subs examples/gears/labels.srt --out renders/gears.mp4
npm run draft:landscape -- examples/orbit/index.html --duration 8 --out renders/landscape.mp4
npm run draft:square -- examples/rebound/index.html --duration 3 --out renders/rebound.mp4
npm run verify -- renders/rebound.mp4 --size 360x360 --fps 15 --frames 45
```

Compared with 720p at 30 fps, these drafts process one eighth as many output pixels per second. Browser startup, scene logic, audio and 3D drawing still take time. On a machine with 8 GB of RAM or an older GPU, start with a two-second CSS or Canvas test. Close other heavy apps and run a single queue. The headless renderer requests software graphics and x264 uses the CPU. Three.js needs WebGL 2. Complex geometry, shadows, high frame rates or 4K may be impractical. Preview can skip frames. Check the exported file, then try 720p, 24 fps and Balanced for a final pass.

<details>
<summary>Benchmark · 3 seconds of Canvas animation</summary>

We rendered [Bounce Back](examples/rebound/index.html) three times per setting with RenderLite v0.3.0. Each run started a fresh browser and encoded a silent H.264 MP4. All six files passed the frame count and decode checks.

| Settings | Output | Frames | Median time | Range |
| --- | --- | ---: | ---: | ---: |
| Draft with `--eco` | 360×360 at 15 fps | 45 | 9.9 s | 9.1–10.3 s |
| Balanced | 720×720 at 30 fps | 90 | 23.6 s | 19.4–84.0 s |

These timings include npm startup, capture and encoding. Verification ran separately. The test used a shared Debian 13 x64 environment with an AMD EPYC 9V74, Node.js 24.24, Chromium 158 and FFmpeg 7.1.6. The slowest run overlapped other work. The two settings change resolution, frame count and encoding quality together. Use these numbers as an example and time your own scene before planning a long export.

```sh
npm run draft:square -- examples/rebound/index.html --duration 3 --eco --out renders/eco.mp4
npm run render -- examples/rebound/index.html --aspect square --size 720 --fps 30 --duration 3 --preset balanced --out renders/balanced.mp4
```

</details>

## Examples

Choose a scene to see its code or play the result. Run `npm run demo` to render [Orbit](docs/orbit.jpg) with its original synthesized score.

| Scene | What to explore | Preview |
| --- | --- | --- |
| [Orbit](examples/orbit/orbit.js) | Procedural lighting, rings and orbital motion | [Play 3s](https://zyandapadap39-dot.github.io/RenderLitev/media/orbit.mp4) |
| [Saturn 3D](examples/saturn/saturn.js) | Rotating cloud bands, ring shadows and an orbiting moon in Three.js | [Play 6s](https://zyandapadap39-dot.github.io/RenderLitev/media/saturn.mp4) |
| [Kinetic](examples/kinetic/index.html) | Animated typography in HTML and CSS | [Play 5s](https://zyandapadap39-dot.github.io/RenderLitev/media/kinetic.mp4) |
| [Turbine](examples/turbine/fan.js) | Twisted blades, an exploded assembly and camera keyframes | [Play 4s](https://zyandapadap39-dot.github.io/RenderLitev/media/turbine.mp4) |
| [Helix](examples/helix/index.html) | WebGL 2 using the local Three.js module | [Play 6s](https://zyandapadap39-dot.github.io/RenderLitev/media/helix.mp4) |
| [Bounce Back](examples/rebound/index.html) | A three-second square basketball animation created through the skill workflow | [Play 3s](https://zyandapadap39-dot.github.io/RenderLitev/media/rebound.mp4) |
| [Dalawang Tasa](examples/dalawang-tasa/) | Three camera shots, a recording script and timed Tagalog captions | [Tutorial](docs/DALAWANG-TASA.md) |
| [Stickman](examples/stickman/) | Eight-second pond scene with `npm run demo:stickman` | [Guide](docs/STICKMAN.md) · [Filipino](docs/STICKMAN.md#gabay-sa-filipino) |
| [Midnight Court](examples/court/) | Day and night lighting, custom titles and three aspect ratios | [Edit live](https://zyandapadap39-dot.github.io/RenderLitev/play/) |
| [Gear Lab](examples/gears/gears.js) | A 36-tooth gear turns a 12-tooth gear. The [timed labels](examples/gears/labels.srt) follow the demonstration. | [Play 3s](https://zyandapadap39-dot.github.io/RenderLitev/media/gears.mp4) |

Studio opens the visual portion of each example. Use the demo commands for the generated music, or choose your own files in Studio.

<details>
<summary>Render the animated turbine banner</summary>

The [banner](examples/turbine/banner.html) uses the same Three.js model and camera as [Turbine](examples/turbine/fan.js). From a checkout of `main`, render and verify the four-second loop with WebGL 2.

```sh
npm run render -- examples/turbine/banner.html --size 1280x640 --duration 4 --fps 20 --preset balanced --out renders/banner.mp4
npm run verify -- renders/banner.mp4 --size 1280x640 --fps 20 --frames 80
```

The README shows a smaller GIF. The [still frame](docs/media/social-preview.png) is also the repository's social preview.

</details>

## Author a scene

For an editable starter, run `npm run scene -- canvas sunrise` and open `work/sunrise/index.html`. Other starter types are `css` and `three`.

<details>
<summary>Minimal HTML scene — one orbiting dot</summary>

Save this as `index.html` in its own folder. The renderer calls `renderFrame` with time in seconds, starting at zero. The dot completes one orbit in the selected duration.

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

</details>

The [scene guide](docs/SCENES.md) covers loading assets and controlling time.

## Limits and trust

- Use HTML and media you trust. Both preview and export execute JavaScript. Put each project in a dedicated folder without credentials or private files.
- Bundle assets under the entry file's folder. Remote resources, workers and embedded frames are blocked. A project that depends on a CDN, a login or a development server needs adaptation.
- Audio comes from the selected tracks. Embedded media, user interactions, native video playback, Web Audio and arbitrary animation libraries may need a custom `renderFrame` hook.
- Preview can skip frames and may downscale the scene. Export renders every frame. Machine speed, fonts and WebGL support affect time and appearance. Large scenes can exceed available memory.
- The queue lives in memory. Keep source files in place until export finishes. Save repeatable jobs as [JSON](examples/jobs.json).

## Feedback and contributions

Made a scene with RenderLite? [Share your animation](https://github.com/zyandapadap39-dot/RenderLitev/issues/new?template=showcase.yml) with a preview and one technique others can try. To contribute a reusable example, see [how to submit a scene](CONTRIBUTING.md#contribute-a-scene).

If RenderLite helped you make a video, **star the repository** to find it again.

[Sponsor this project](https://zyandapadap39-dot.github.io/RenderLitev/sponsor/) with a [one-time contribution](https://zyandapadap39-dot.github.io/RenderLitev/sponsor/?plan=one-time) from GCash or your bank, or view the [monthly card plans](https://zyandapadap39-dot.github.io/RenderLitev/sponsor/?plan=monthly).

To [report a bug](https://github.com/zyandapadap39-dot/RenderLitev/issues/new?template=bug.yml), include a small scene that reproduces it. To [request a feature](https://github.com/zyandapadap39-dot/RenderLitev/issues/new?template=feature.yml), describe the video you want to make. Remove personal paths and private media before sharing.

## Development

```sh
npm test
npm run test:integration
```

Unit tests run with Node after `npm ci --ignore-scripts`. Integration tests exercise Chromium, FFmpeg, local file selection, actual MP4 output, cancellation, starter animations and audio timing. CI is configured for Windows and Linux unit checks plus a Linux render run. See [contributing](CONTRIBUTING.md), [security](SECURITY.md) and the [change log](CHANGELOG.md).

<p align="center">
  RenderLite code and original examples use the <a href="LICENSE">MIT license</a>. Third-party software has its <a href="NOTICE.md">own licenses</a>.
  <br><br>
  <a href="https://zyandapadap39-dot.github.io/RenderLitev/"><strong>zyandapadap39-dot.github.io/RenderLitev</strong></a>
</p>
