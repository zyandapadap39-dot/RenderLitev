# Edit a timeline

Combine up to 100 local HTML scenes in one MP4. Each scene starts at local time zero. The soundtrack and subtitles run across the cuts.

## Try a ten-second project

Run these after [setup](../README.md#quick-start). The [project file](../examples/timeline.json) cuts from Gear Lab to Turbine at 3 seconds and to Orbit at 7 seconds. Turbine needs WebGL 2. Run `npm run doctor` to check your browser first.

```sh
npm run project -- examples/timeline.json
npm run verify -- renders/timeline.mp4 --size 640x360 --fps 15 --frames 150
```

For a 720p version with locally generated music, a short rush of air and a bell, run `npm run demo:timeline`. This writes and verifies `renders/timeline-demo.mp4` at 24 fps. Move the output aside before rerunning a demo.

## Build it in Studio

1. Run `npm start`. Choose **Examples → Gear Lab** and set **Duration** to 3 seconds.
2. Click **+ Scene**, choose **Turbine** and confirm. Keep the 4-second length. Add **Orbit** next and change that block to 3 seconds.
3. Select a block to jump to its first frame. The arrows move the selected scene. **Open HTML** replaces it. To add a separate file, choose **+ Scene → Open local HTML**. You can also duplicate or remove a block.
4. Choose **Quick draft** on a slower PC. Scrub across the cuts or step one frame at a time. The white line shows playback time. The highlighted block is the one you are editing.
5. Add **Voiceover** and **Subtitles** if needed. Choose the timing mode below. **Match voice** fits the entire sequence to the voiceover end. Turn it off to edit individual lengths again.
6. For each **Sound FX** selection, set its volume and start in seconds. New effects start at the playhead. Click a numbered marker to seek there or the file row to edit, replace or remove a sound. Music loops from the beginning. Effects stay at their video times when you reorder clips.
7. Name the output and use **Export MP4**. **Add to queue** captures the current settings for this session. Keep the source files available. Studio does not save or reopen a project JSON file.

## Set subtitle timing

| Studio choice | JSON or CLI value | When to use it |
| --- | --- | --- |
| SRT · Video time | `video` | Existing SRT times already match the complete video. This is the default. |
| SRT · Follow voice start | `voice` | SRT starts relative to the narration. RenderLite adds the voice start once. |
| Auto · Match narration pauses | `auto` | Supply clean narration and UTF-8 text with one phrase per nonempty line, or an SRT you want to retime. |

Auto uses FFmpeg to detect silence below −35 dB lasting at least 180 ms. When the number of phrases matches the number of non-silent intervals, each phrase occupies one interval. Otherwise RenderLite allocates voiced time by word count for text or by original cue length for SRT. One long caption can span a pause. The voice offset applies automatically. A silent track can fail detection.

Auto estimates phrase timing. It cannot transcribe audio or identify individual words. Background music, breath noise and continuous speech can shift the result. Preview the first and last lines and both sides of every cut. Use a manually timed SRT for exact control. The renderer leaves the source file unchanged.

For one scene and a supplied transcript, run this from the project root with your own files in `media/`.

```sh
npm run render -- examples/gears/index.html --voice media/voice.wav --duration auto --subs media/lines.txt --caption-sync auto --size 360 --fps 15 --preset draft --eco --out renders/story.mp4
```

## Keep a repeatable project

Save the following example as `work/story.json` with your own recordings in `media/`. Use a voiceover longer than two seconds for these effect times. Paths resolve relative to the JSON file. Use forward slashes on Windows.

```json
{
  "scenes": [
    { "input": "../examples/kinetic/index.html", "duration": 2 },
    { "input": "../examples/gears/index.html", "duration": 4 }
  ],
  "voice": "../media/voice.wav",
  "voiceAt": 0.25,
  "duration": "auto",
  "subs": "../media/lines.txt",
  "captionSync": "auto",
  "effects": [
    { "file": "../media/click.wav", "at": 0.4, "gain": 55 },
    { "file": "../media/chime.wav", "at": 2, "gain": 40 }
  ],
  "aspect": "tall",
  "size": 360,
  "fps": 15,
  "preset": "draft",
  "eco": true,
  "out": "../renders/story-draft.mp4"
}
```

```sh
npm run project -- work/story.json
npm run verify -- renders/story-draft.mp4 --size 360x640 --fps 15 --audio
```

- Use either one `input` or a `scenes` array. Without top-level `duration`, scene seconds add up. The only top-level duration accepted with scenes is `"auto"`. It includes the voice start and scales the clip lengths proportionally. The example above gives the first scene one third of that total.
- The total rounds up to a whole frame. RenderLite rounds cumulative cut points and reserves one frame per scene. Give the project at least as many frames as scenes and keep it within one hour. All clips share the output settings. Cuts are immediate.
- Up to 16 effects may overlap, including the original `sfx` track. Each `effects` entry takes a `file`, an optional `at` in video seconds (default 0) and a `gain` from 0 to 200 percent (default 65). Start new cues before the video ends. Listen for speech clarity after mixing.
- `npm run batch -- jobs.json` takes an array of projects and makes a separate output for each. Choose unique output paths. A project error identifies the failing scene during rendering. A failed render leaves the previous output untouched.

## On an 8 GB computer

Start with the 360p, 15 fps draft. Low memory (`--eco`) uses one x264 thread, one decoding thread per input, one thread per filter pool, one reference frame and zero-latency tuning. Studio limits the preview raster to 480×320 while keeping the requested layout. A scene can also reduce detail using `window.renderSettings.eco`. Only the active scene has a renderer context.

These settings can trade speed and compression for lower buffering. Browser overhead, large textures and audio inputs still count against RAM. They impose no hard memory limit. Close other heavy apps and test a short section before trying a 720p final pass. Switch to CSS or Canvas if WebGL 2 is unavailable.
