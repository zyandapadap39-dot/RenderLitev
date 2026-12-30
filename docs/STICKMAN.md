# RenderLite 3D Stickman

A farmer tosses a single pellet into a quiet pond. The camera dips below the surface, a fish leaps out and the farmer gets a surprise shower. **Isang Butil** is an eight-second short you can render, take apart or use as the starting point for another story.

![Four frames from Isang Butil showing the throw, the school of fish, the jump and the splash](media/stickman.jpg)

[Filipino guide](#gabay-sa-filipino) · [Scene source](../examples/stickman/) · [Poses, camera and sound](../examples/stickman/DIRECTING.md)

## 1. Set up once

Download the [latest source ZIP](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip) or update your checkout of `main`. The v0.3.0 release predates this example. Extract the ZIP. Open a terminal in the folder with `package.json`. Install Node.js 22 or 24 and FFmpeg with ffprobe, libx264 and AAC. See [Windows setup](WINDOWS.md) for the guided option.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run doctor
```

Keep the browser sandbox enabled. This scene needs WebGL 2. If the check fails, see [browser setup](AI-SKILL.md#1-set-up-the-renderer). On a slower PC, start with the 360p draft. Preview and Low memory mode reduce vegetation and pebbles and skip dynamic shadows and antialiasing. Software WebGL can take much longer than the video duration. Inspect the HD result separately.

## 2. Watch a first render

Both commands generate music and timed water effects locally, render the short and verify the MP4. Play the result from the indicated path. Move an earlier output before rerunning the same command.

| Command | Output | Size and timing |
| --- | --- | --- |
| `npm run demo:stickman` | `renders/stickman.mp4` | 360×640, 15 fps, 120 frames |
| `npm run demo:stickman -- --hd` | `renders/stickman-hd.mp4` | 720×1280, 30 fps, 240 frames |

**Prefer Studio?** Run `npm start`. Choose **Examples → Isang Butil · 3D Stickman**, set **9:16** and **8 seconds**, click **Quick draft**, then **Export MP4**. Use **+ Scene** to insert a second clip. Studio and direct HTML exports are silent until you add audio. Only the demo commands generate the [sample soundtrack](../scripts/stickman-demo.js).

## 3. Make it your own

You can also edit the scene directly. Choose an unused lowercase name.

```sh
npm run scene -- stickman my-story
```

Keep all five files under `work/my-story/` together. In `story.js`, change `costume.shirt` to `0x734fc8`, change the last caption in `words`, then open the copied `index.html` through **Open HTML** in Studio. RenderLite serves the local Three.js module and font. A double-click in File Explorer cannot load those modules.

For a different story, edit the gestures in `act`, the fish movement in `swim` and the cuts in `shots`. The sample scales eight seconds of action to the output duration. Use the [directing guide](../examples/stickman/DIRECTING.md) to add a second actor or replace the pond. The nine pose presets are **idle, wave, point, walk, jump, duck, surprise, laugh** and **speak**. The last one moves the mouth rhythmically. For dialogue, time mouth openings to the recording yourself.

```sh
npm run draft:vertical -- work/my-story/index.html --duration 8 --eco --out renders/my-story.mp4
npm run verify -- renders/my-story.mp4 --size 360x640 --fps 15 --frames 120
```

### Add a recording and captions

Put your own recording, timed SRT and effect in the ignored `media/` folder. Adjust the paths and the splash time to match your action. The following command uses the recording length for the video. Recheck the cut times when the recording is longer or shorter than eight seconds.

```sh
npm run render -- work/my-story/index.html --aspect tall --size 360 --fps 15 --preset draft --eco --voice media/voice.wav --duration auto --subs media/words.srt --caption-sync voice --sfx media/splash.wav --sfx-at 5.16 --out renders/my-voice.mp4
npm run verify -- renders/my-voice.mp4 --size 360x640 --fps 15 --audio
```

External subtitles hide the example words, including between cues. To remove all captions, set `const words = []` in place of the original declaration and omit `--subs`. RenderLite accepts an existing voice track and supplied text. See [caption timing](TIMELINE.md#set-subtitle-timing) for pause-based alignment and multi-scene narration.

## Gabay sa Filipino

1. I-download ang [pinakabagong ZIP ng main](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip), i-extract, at sundin ang [setup sa Windows](WINDOWS.md#unang-setup). Wala pa ang 3D Stickman sa v0.3.0.
2. Buksan ang folder na may `package.json`. Sa address bar ng File Explorer, i-type ang `cmd` at pindutin ang Enter. Patakbuhin ang `npm run demo:stickman`. Panoorin ang `renders/stickman.mp4`. May musika at tunog ng tubig ang demo.
3. Kung gusto mong mag-edit sa Studio, piliin ang **Examples → Isang Butil · 3D Stickman**. Itakda sa **9:16** at **8 seconds**. Idagdag ang sarili mong voice-over at SRT kung meron. Piliin ang **Quick draft**, saka **Export MP4**. Walang awtomatikong boses ang sample.
