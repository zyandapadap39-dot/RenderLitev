# RenderLite AI Skill

Start with an idea, have a coding agent create an editable local scene, then preview it in Studio or render it with the CLI. Both routes use the same clock, browser and encoder. For a first run you can try the entire rendering path with the commands below.

For original Tagalog cartoons, install [Pinoy Sad Story Shorts](PINOY-SAD-STORY.md) with `npm run skill:story -- both`. It guides story selection, narration and scene review. Both skills can coexist in the same checkout. [Follow the Filipino tutorial](DALAWANG-TASA.md) to render a short, add your voice and review the result.

## 1. Set up the renderer

Extract the project or clone the repository. In a terminal, open the **renderlite** directory containing `package.json` and `src/cli.js`. Use Node.js 22 or 24 with npm. Install [FFmpeg](https://ffmpeg.org/download.html) and ffprobe with H.264 (libx264) and AAC support. Windows users can start with the [Filipino setup guide](WINDOWS.md).

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run doctor
```

If you already have a suitable Chromium installation you can skip the download and [select the executable](CLI.md#executable-locations). On Linux, use a regular account with Chromium sandbox support. Keep the sandbox enabled. If the check reports that WebGL 2 is unavailable, choose CSS or Canvas. Studio needs a graphical desktop. The CLI works headlessly.

## 2. Install for this project

Read the [instructions](../skills/renderlite/SKILL.md) and [recipes](../skills/renderlite/references/recipes.md) first. Install your agent separately and use your normal account and permissions. Pick one target.

| Agent | Install in this checkout | Invocation inside the agent |
| --- | --- | --- |
| Codex | `npm run skill:install -- codex` | `$renderlite` followed by the request |
| Claude Code | `npm run skill:install -- claude` | `/renderlite` followed by the request |
| Both | `npm run skill:install -- both` | Open either client in the same checkout |

To preview, install and check both copies, run these commands in order. Replace `both` with the selected client for a single installation.

```sh
npm run skill:install -- both --dry-run
npm run skill:install -- both
npm run skill:install -- both --check
```

The installer copies six files to `.agents/skills/renderlite/` for Codex and `.claude/skills/renderlite/` for Claude Code. It writes only inside this checkout and requires no API key. The check compares file contents. The renderer runs locally. Your chosen AI service may require sign-in and may process the prompts and files you allow it to access.

## 3. Open the folder in your agent

Start a new session at the project root. Trust only code you have reviewed. In Codex, type `$` and look for `renderlite`. In Claude Code, look for `/renderlite` in the command menu. Send one of the prompts below **inside the agent**. Review file changes and proposed shell commands. The agent needs permission to write its scene and launch local programs.

**Canvas short for Codex**

> $renderlite Make a three-second square animation of a basketball bouncing on a court. Compress the ball briefly on impact and move its shadow with the bounce. Put “BOUNCE BACK” above it. Keep it silent. Draft at 360×360 and 15 fps, check 45 frames, and give me the HTML and MP4.

**HTML and CSS title for Claude Code**

> /renderlite Build a four-second 16:9 HTML title card for a repair show called “Inside the Motor”. Slide three numbered CSS labels into place, hold the title for a second, and export at 720p and 24 fps. Use the local font. Check the first and last frames.

**Three.js animation**

> $renderlite Create a six-second landscape loop of a desk fan. Model a base, a tilting head, a wire guard and three blades. Keep the camera still and make the rotor complete six turns. Use the bundled Three.js module. Test a lightweight draft before the 720p export.

**Tagalog explainer with supplied media**

> /renderlite Gumawa ng vertical na Canvas animation tungkol sa pag-ikot ng dalawang gear. Gamitin ang media/boses.wav para sa haba ng video at media/linya.srt para sa captions. Itapat ang media/click.wav sa unang pagdikit ng gears sa 1.2 segundo. I-check ang audio at captions bago mag-export ng 720×1280 MP4.

The last prompt assumes those files exist. Use your own licensed files. Omit any absent input. RenderLite accepts a voice track, a looping music bed, up to 16 sound effects and UTF-8 SRT or TXT captions. It does not synthesize speech or transcribe audio.

### Remix the basketball court

The [original sunset example](../examples/rebound/index.html) ships with v0.3.0. Try this prompt after installing the skill in the RenderLite folder. For Claude Code, change the first word to `/renderlite`.

```text
$renderlite Kopyahin ang examples/rebound/index.html sa bagong folder sa work. Panatilihin ang tatlong talbog ng bola. Gawing gabi ang court, maglagay ng buwan at kumikislap na bituin, at panatilihing malinaw ang title. I-export ang 3 segundong square draft sa 360×360 at 15 fps. I-verify ang 45 frames at ibigay ang HTML at MP4.
```

For a manual comparison, open the [interactive court](https://zyandapadap39-dot.github.io/RenderLitev/play/) and switch between **Sunset** and **Night**. This editor draws a local Canvas scene with preset controls. The agent can make further changes to a saved HTML file. Review the generated code before running it.

## 4. Try the same workflow by hand

No agent account or external media is needed for this check. Pick an unused project name.

```sh
npm run scene -- canvas sunrise
npm run draft:vertical -- work/sunrise/index.html --duration 2 --out renders/sunrise-check.mp4
npm run verify -- renders/sunrise-check.mp4 --size 360x640 --fps 15 --frames 30
```

The starter is a working example. Edit `work/sunrise/index.html` to draw your scene or let the agent customize it. Run `npm start` and choose **Open HTML** to preview the same file. Match the aspect, timing and audio in Studio when switching from the CLI. Export settings live outside the HTML.

| Starter | Editable source | Completed example |
| --- | --- | --- |
| `npm run scene -- css opening` | HTML and CSS keyframes | [Kinetic](../examples/kinetic/index.html) |
| `npm run scene -- canvas orbit-study` | Canvas 2D with a time-based drawing function | [Gear Lab](../examples/gears/gears.js) |
| `npm run scene -- three sculpture` | Local Three.js module and camera | [Helix](../examples/helix/index.html) |

Use a short lowercase name with letters, digits and single hyphens. Existing scenes are never overwritten. Keep scene assets in its folder. Load Three.js from `/@renderlite/three.module.js`. For procedural animation, draw each frame from `window.renderFrame(seconds, info)` and use `info.duration` for the end time. See [the frame clock](SCENES.md#the-frame-clock) for seeking and readiness.

## 5. Synchronize a finished scene

For the following example, first create the scene in step 4 and supply your own files under `media/`. The voice starts 250 ms into the video. The effect starts 1.2 seconds into the video. The looping music starts at zero.

```sh
npm run render -- work/sunrise/index.html --aspect tall --size 720 --fps 24 --preset balanced --duration auto --voice "media/voice.wav" --voice-at 0.25 --voice-gain 100 --music "media/bed.mp3" --music-gain 15 --sfx "media/click.wav" --sfx-at 1.2 --sfx-gain 65 --subs "media/lines.srt" --out renders/sunrise-final.mp4
npm run verify -- renders/sunrise-final.mp4 --size 720x1280 --fps 24 --audio
```

- Automatic duration includes the voice offset and any silence in the file. The end rounds up to a whole frame. Use the same timing in the draft to check synchronization.
- Captions follow the video clock. For a cue starting 0.5 seconds into that voice, use `00:00:00,750` in the SRT. For a voice-relative SRT use `--caption-sync voice` and keep the original timestamps. See [sample cues](../examples/gears/labels.srt).
- For multiple effects or scenes, use a [project](TIMELINE.md) with an `effects` array. Keep gains moderate. Check that the voice stays clear when the music and effects overlap.
- Watch the start, middle and ending. Check motion, text placement and cue timing. The verifier decodes the streams but cannot judge the animation or mix. Choose a new filename for each revision.

## Try a narrated timeline

> $renderlite Gumawa ng dalawang scene tungkol sa pag-ikot ng electric fan. Gamitin ang media/voice.wav at media/lines.txt para sa auto captions. Itapat ang media/click.wav sa 0.5 segundo at media/wind.wav sa 2 segundo. I-save ang project sa work/fan.json. Mag-render ng 360p draft gamit ang low memory at i-check ang mga caption bago at pagkatapos ng cut.

Supply the four named inputs first. The agent can follow [the project example](TIMELINE.md#keep-a-repeatable-project). Review the text against the narration, especially where pauses are short.

## Troubleshooting and updates

| Symptom | Action |
| --- | --- |
| The skill is missing | Check the working folder and run the matching installer with `--check`. Restart the agent and check its project trust and skill settings. |
| Skill detected but rendering fails | Run `npm run doctor` in that agent's terminal. Check local file and process permissions, browser support and the [CLI guide](CLI.md#troubleshooting). |
| Installation conflict | Back up the existing `renderlite` skill folder outside the discovery paths. Compare edits, move the old copy aside and install again. The installer refuses edited copies. |
| Updating or removing | For an update, move the old copies aside first and rerun the installer. For removal, move only the installed `renderlite` folders out of the paths in step 2. Leave `skills/renderlite/` intact for the starter command. |

The project ignores `work/`, `media/`, `renders/` and installed copies in Git. Back up your own work separately. Review assets and permissions before publishing a new example.

For v0.2.0, local discovery was checked with Codex CLI 0.172.0-alpha.2 and Claude Code 2.1.358 on Linux. Hosted model sessions, other client versions and other platforms were not validated. See the client guides for [Codex](https://developers.openai.com/codex/skills/) and [Claude Code](https://code.claude.com/docs/en/skills), and the [Agent Skills format](https://agentskills.io/specification).
