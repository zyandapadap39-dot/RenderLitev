# Midnight Court

[![A basketball bouncing between sunset and night](../../docs/media/court.jpg)](https://zyandapadap39-dot.github.io/RenderLitev/play/)

**[Open the editor](https://zyandapadap39-dot.github.io/RenderLitev/play/)** · [Filipino tutorial](../../docs/WINDOWS.md#midnight-court) · [AI prompt](../../docs/AI-SKILL.md#remix-the-basketball-court)

Switch the lighting, ball color, title or aspect ratio. Pause to compare the same frame under the two skies. The editor draws locally and works without an agent. Changes stay in the tab until you download a copy.

## Run offline

Download the [source ZIP](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip) and extract it first. Open [playground.html](playground.html) in a browser with the other files beside it. Use **Download HTML** to save your custom animation as a single file. Open the downloaded file in Studio to render your changes.

| File | Use |
| --- | --- |
| [index.html](index.html) | Default night scene for the Studio picker and CLI |
| [court.js](court.js) | Canvas artwork, motion and playback |
| [draft.json](draft.json) | Reproducible 3-second square draft of the default scene |
| [playground.html](playground.html), [CSS](playground.css), [controls](playground.js) | The browser editor. Keep these controls out of the MP4 by rendering the downloaded file. |

## Export a draft

After [setup](../../README.md#quick-start), run these commands in the RenderLite folder on `main`. Use a new output name or move the previous file before re-running.

```sh
npm run demo:court
npm run verify -- renders/court.mp4 --size 360x360 --fps 15 --frames 45
```

For a personalized scene, save the downloaded file as `work/court/court.html`. Use the command under **Use the command line** in the editor. For a vertical short, use the following commands.

```sh
npm run draft:vertical -- work/court/court.html --duration 3 --eco --out renders/my-court.mp4
npm run verify -- renders/my-court.mp4 --size 360x640 --fps 15 --frames 45
```

In Studio, choose **Open HTML** and pick the downloaded file. Select the matching aspect, set the duration to 3 seconds, choose **Quick draft** and then **Export MP4**. With the default example, you can also use **Examples → Midnight Court** on `main`.

The saved aspect controls standalone browser playback. During export the renderer supplies the actual viewport, so match the aspect in Studio or on the CLI. There are always three bounces over the selected duration. The sample is silent. Add a separate audio track to include sound.

## Maintain the editor

The GitHub Pages branch serves this example from `play/`. Copy `court.js`, `playground.css` and `playground.js` there, and copy `playground.html` as `play/index.html`. The standard integration tests include a narrow-screen preview, downloading a custom scene and loading it into the renderer. The exported file embeds the two drawing functions, so keep them independent of the editor DOM and external assets.

Adapted from [Bounce Back](../rebound/index.html). The example is covered by the [RenderLite MIT license](../../LICENSE).
