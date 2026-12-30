# RenderLite command line

Run commands from the project directory. Arguments after `npm run render --` are passed to RenderLite.

| Command | Action |
| --- | --- |
| `npm start` | Launch Studio in a dedicated browser window |
| `npm run doctor` | Check Node, FFmpeg encoders, ffprobe, browser launch and WebGL 2 |
| `npm run demo` | Generate an original soundtrack and render the Orbit scene |
| `node src/cli.js --help` | Show command options |
| `npm run render -- scene.html` | Render one scene to `renders/scene.mp4` |
| `npm run project -- examples/timeline.json` | Render one [timeline](TIMELINE.md) from a JSON object |
| `npm run demo:timeline` | Render and verify a 720p three-scene MP4 with a generated score and effects |
| `npm run batch -- examples/jobs.json` | Run a job list sequentially |

| Additional command | Action |
| --- | --- |
| `npm run demo:stickman` | Render and verify [Isang Butil](STICKMAN.md) with music and effects. Append `-- --hd` for 720×1280 at 30 fps. |
| `npm run skill:story -- both` | Install [Pinoy Sad Story Shorts](PINOY-SAD-STORY.md) for `codex`, `claude` or `both`. Append `--dry-run` or `--check` as needed. |
| `npm run story:review -- renders/kuwento-v1.mp4 review-v1` | Verify a RenderLite MP4 with at least 24 frames. Write two 12-frame sheets, timestamps, possible freeze and black intervals, and loudness for videos with audio to a fresh `work/review-v1/` folder. |
| `npm run scene -- stickman pond` | Copy the five editable scene files to a fresh `work/pond/` folder |
| `npm run demo:court` | Render the [Midnight Court draft](../examples/court/draft.json) from `main` to `renders/court.mp4` at 360×360 and 15 fps |
| `npm run demo:gears` | Generate the Gear Lab soundtrack, export a captioned portrait clip and verify it |
| `npm run skill:install -- both --check` | Check both project copies. See the [installer](AI-SKILL.md) for targets and modes. |
| `npm run scene -- canvas sunrise` | Create a fresh `work/sunrise/index.html` from a `css`, `canvas` or `three` starter |
| `npm run batch -- examples/drafts.json` | Queue three short drafts, one per aspect ratio |

## Quick drafts

The scripts below call `render` with fixed aspect, size, fps and preset arguments. Supply the HTML path and optional timing, audio, captions and output flags after `--`. Use `npm run render` when changing fixed settings.

| Command | Equivalent arguments | Video |
| --- | --- | --- |
| `npm run draft:vertical --` | `--aspect tall --size 360 --fps 15 --preset draft` | 360×640 |
| `npm run draft:landscape --` | `--aspect wide --size 360 --fps 15 --preset draft` | 640×360 |
| `npm run draft:square --` | `--aspect square --size 360 --fps 15 --preset draft` | 360×360 |

```sh
npm run draft:vertical -- examples/gears/index.html --duration 8 --subs examples/gears/labels.srt --out renders/gears-test.mp4
npm run verify -- renders/gears-test.mp4 --size 360x640 --fps 15 --frames 120
```

## Verify a file

The separate `verify` command checks the MP4 header and video timeline, decodes the file with FFmpeg and compares the decoded frame count. It expects H.264 4:2:0 and checks for 48 kHz stereo AAC when an audio stream is present. Use `--audio` to require audio. Audio and video durations must differ by less than 100 ms. These checks cannot establish visual quality, intelligibility or caption accuracy.

```sh
npm run demo:gears
npm run verify -- renders/gear-lab.mp4 --size 720x1280 --fps 24 --frames 192 --audio
```

For verification, `--size` is the exact output width and height. All four expectations are optional. The flags `--frames` and `--audio` belong to `verify` only.

## Options

| CLI flag | JSON key | Default and accepted values |
| --- | --- | --- |
| Positional HTML path | `input` | Local HTML or HTM file, required for a single scene |
| `--out` | `out` | MP4 path, defaults to `renders/<source-name>.mp4` |
| `--size` | `size` | `720` by default, also `360`, `1080`, `2160` or `WIDTHxHEIGHT` |
| `--aspect` | `aspect` | `wide` preserves dimensions, `tall` swaps them, `square` takes the shorter side |
| `--fps` | `fps` | Integer 1 to 60, default 30 |
| `--duration` | `duration` | 0.01 to 3600 seconds, default 8. Use `auto` with a voice file |
| `--preset` | `preset` | `draft`, `balanced` (default) or `master` |
| `--voice` | `voice` | Optional audio file for narration |
| `--voice-gain` | `voiceGain` | 100 percent |
| `--voice-at` | `voiceAt` | 0 seconds |
| `--music` | `music` | Optional looping audio file |
| `--music-gain` | `musicGain` | 20 percent |
| `--sfx` | `sfx` | Optional effects file |
| `--sfx-gain` | `sfxGain` | 65 percent |
| `--sfx-at` | `sfxAt` | 0 seconds |
| `--subs` | `subs` | UTF-8 SRT or a .txt transcript in auto mode |
| `--caption-sync` | `captionSync` | `video` (default), `voice` or `auto`. The last two require narration and captions. |
| `--eco` | `eco` | Boolean, default false. Limit buffering and use one encoder thread. |
| Project or batch JSON | `scenes` | Array of 1–100 objects with `input` and `duration`. Replaces top-level `input`. |
| Project or batch JSON | `effects` | Array of `file`, `at` and `gain` objects. Up to 16 effects including `sfx`. |

Both dimensions must be even and between 64 and 4096 inclusive. The pixel budget is 3840 × 2160. The source HTML receives a viewport of the requested dimensions. The page controls the layout.

Track gains range from 0 to 200 percent. Offsets are nonnegative, up to 3600 seconds. Audio at or after the end of a fixed video is trimmed. Studio playback caps preview volume at 100 percent per track. The final mix uses the specified gain and a limiter.

The optional SRT uses video time. With `--duration auto --voice-at 0.25`, the video runs through the end of the voice plus its 0.25-second lead-in, rounded up to a frame boundary. Set `--caption-sync voice` to shift voice-relative cues. Set `--caption-sync auto` to estimate phrase timing from narration pauses. See [project limits and examples](TIMELINE.md). For an example with all audio flags, see [synchronization](AI-SKILL.md#5-synchronize-a-finished-scene).

## Encoding presets

| Preset | Frame transfer | H.264 preset | CRF | Encoder threads |
| --- | --- | --- | --- | --- |
| Draft | JPEG quality 84 | ultrafast | 23 | 2 |
| Balanced | PNG | veryfast | 18 | 4 |
| Master | PNG | medium | 15 | 6 |

The thread counts above apply with Low memory off. With `--eco`, x264 uses one thread and a single reference frame. All presets output H.264, 8-bit YUV 4:2:0 and a fast-start MP4 container. If a track is present, the output includes stereo AAC at 48 kHz. The thread setting applies to x264. Draft also uses one JPEG decoding thread and one thread per FFmpeg filter pool. Selecting `--preset draft` by itself preserves the configured dimensions and fps. Chromium and audio processing also consume resources.

## Batch files and output

Use a nonempty array of objects. Paths in a batch file are relative to the JSON file's own folder. A single render uses the current working directory. On Windows use forward slashes or escape backslashes in JSON. Quote command-line paths containing spaces.

```json
[
  {
    "input": "scenes/title.html",
    "out": "renders/title.mp4",
    "duration": "auto",
    "voice": "audio/voice.wav",
    "voiceAt": 0.25,
    "music": "audio/theme.wav",
    "musicGain": 18,
    "subs": "captions/title.srt",
    "aspect": "tall",
    "fps": 24
  }
]
```

A failed render is reported and subsequent valid jobs still run. A malformed JSON list stops the batch. The CLI exits with a nonzero code on failure. Use Ctrl+C for a normal cancellation. Outputs are encoded to a unique temporary file, then published without replacing an existing file. A write or finalization stall of 120 seconds stops FFmpeg. An interrupted process or power loss may leave a hidden `.partial.mp4` in the destination.

## Executable locations

Set `RENDERLITE_BROWSER` to the full path of a compatible Chromium executable if automatic discovery fails. Set `RENDERLITE_FFMPEG` and `RENDERLITE_FFPROBE` to override media tools. Otherwise local binaries in `tools/` take precedence over PATH. Use executable paths without command-line arguments.

## Troubleshooting

| Problem | Check |
| --- | --- |
| Browser launch fails | Install Chromium with `npx playwright install chromium`. On Linux use a regular user account with browser sandbox support. |
| WebGL 2 unavailable | Try another Chromium installation, or switch to a CSS or Canvas scene. |
| External resource blocked | Put a local copy in the scene directory and change the URL. |
| Blank or static video | Check [the scene guide](SCENES.md) and remove play-button dependencies. |
| Output already exists | Change the output name or move the old file. |
| FFmpeg errors | Run `npm run doctor` and check the media version, free disk space and write access. |
