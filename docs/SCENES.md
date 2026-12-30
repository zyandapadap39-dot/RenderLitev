# Scene API

## Start an editable scene

From the toolkit root, run `npm run scene -- canvas sunrise`, then edit `work/sunrise/index.html`. The other starter types are `css` and `three`. Open the HTML in Studio or run `npm run draft:vertical -- work/sunrise/index.html --duration 2 --out renders/sunrise.mp4`. See the [AI Skill workflow](AI-SKILL.md) for a narrated export.

## Source layout

Open one trusted HTML file. The directory containing that file becomes the scene root. A reference like `./assets/cloud.png` resolves inside that directory. Use `/assets/cloud.png` for a root-relative path. Parent directories, hidden paths, remote origins, nested frames and worker scripts are unavailable. Local files load through Playwright request routing. A separate browser context handles each scene and has no Studio control bindings.

RenderLite provides these local assets.

| Path | Purpose |
| --- | --- |
| `/@renderlite/three.module.js` | Local Three.js ES module |
| `/@renderlite/three.module.min.js` | Minified version of the module |
| `/@renderlite/motion.js` | Keyframes for objects, lights and cameras |
| `/@renderlite/manrope.woff2` | Manrope variable font, Latin subset |

These paths are available inside the renderer. Use RenderLite to open the examples. If you bundle additional libraries, keep their licenses and local assets together.

## The frame clock

At 24 fps, frame 0 is sampled at 0 seconds and frame 1 at 1/24 second. A 2-second clip contains 48 frames. The final sample is 47/24, so loops can return directly to frame 0. Fractional durations round up to the next whole frame.

```js
window.renderFrame = async (seconds, {frame, fps, frames, duration, width, height}) => {
  // Calculate and draw the whole frame. A returned promise is awaited.
  scene.rotation.y = 2 * Math.PI * seconds / duration;
  renderer.render(scene, camera);
};
```

| Field | Meaning |
| --- | --- |
| `seconds` | Time on the video timeline |
| `frame` | Zero-based frame index |
| `frames` | Total number of frames |
| `fps` | Integer samples per second |
| `duration` | Actual length in seconds after frame rounding |
| `width`, `height` | Selected output viewport in CSS pixels |

Set `window.renderFrame.seekable = true` **only** if a frame can be reconstructed directly from its timestamp. This lets Studio jump past intermediate updates during preview when no timers or animation callbacks are pending. By default, a seek replays earlier updates. Backward seeks start a fresh scene.

## Readiness

RenderLite waits for the load event, `window.renderReady`, document fonts and initial images. Expose an optional promise synchronously during setup for extra assets.

```js
const picture = new Image();
picture.src = './assets/sky.png';
window.renderReady = picture.decode();
window.renderFrame = () => context.drawImage(picture, 0, 0);
```

The clock is paused while waiting. A promise that needs a future timer, animation frame or click will time out. Use asset loading promises. The readiness timeout is 20 seconds after load. A single render step has 30 seconds.

## Existing HTML

- For simple CSS animations no custom hook is needed. Keep animations running in CSS so the renderer can pause and sample them. Explicitly paused animations remain under your control.
- The clock drives `requestAnimationFrame`, function-based timeouts and intervals, `Date.now()`, `new Date()` and `performance.now()`. Each output frame processes due timers, scheduled callbacks and then the optional render hook.
- Use one animation driver per object. Calling an existing animation loop from both a callback and the hook can double the motion.
- For WebGL use explicit draws and enable `preserveDrawingBuffer` when necessary. See [Helix](../examples/helix/index.html). A responsive canvas should use the supplied viewport size. A 9:16 layout may need different framing from 16:9.
- The clock does not control embedded audio, video decoding, worker clocks, user input or every browser API. CSS transitions and scripts that start new animations partway through a scene may require explicit timing.
- For consistent results, use local fonts and seeded random values. A preview may use a reduced device pixel ratio. Test at final resolution to check one-pixel lines and text.

## Audio and captions

The MP4 uses separate media inputs. Voice and effects start at their selected offsets. Music loops. RenderLite trims or pads the mix to the video length. Automatic duration uses the voice file's measured length including leading and trailing silence, plus its start offset.

By default, captions use video time. See [voice and automatic timing](TIMELINE.md#set-subtitle-timing) for narration. SRT may use commas or periods for milliseconds. Put a blank line between cues. Italic, bold and underline tags are removed. Other markup is displayed as plain text. The position and font size are set by the renderer. For different styling, draw text in the scene and omit the SRT track.

Use `window.renderSettings.hasCaptions` to hide built-in scene text when an external caption track is supplied. The [stickman scene](../examples/stickman/story.js) checks this once before the first frame so words stay hidden between cues.

## Scene time and 3D keyframes

In a [project](TIMELINE.md), `seconds`, `frame`, `frames` and `duration` refer to the current scene. The hook also receives `timelineTime` in seconds, zero-based `sceneIndex` and the boolean flags `eco`, `draft` and `preview`. Before the first frame, `window.renderSettings` supplies the flags, `fps`, `frames`, `duration`, `sceneIndex` and the global `startFrame`. Use them when choosing a mesh resolution.

The [Turbine example](../examples/turbine/fan.js) uses an instanced blade mesh, a traveling perspective camera and animated lighting. In a module with a Three.js scene, renderer and perspective camera, try this camera move.

```js
import { animateObject } from '/@renderlite/motion.js';
const travel = animateObject(camera, [
  { time: 0, position: [0, 1, 8], target: [0, 0, 0], fov: 38, roll: 0, ease: 'smoother' },
  { time: 1, position: [4, 2, 5], target: [0, 0, 0], fov: 44, roll: -0.1 }
]);
window.renderFrame = (seconds, { duration }) => {
  travel(seconds / duration);
  renderer.render(scene, camera);
};
window.renderFrame.seekable = true;
```

Use at least two keys with increasing, nonnegative times. Use the same channels in every key. The example uses normalized time. You can also write keys in seconds and call `travel(seconds)`. Values clamp at both ends. The departing key sets the curve with `smooth` (default), `smoother`, `linear` or `hold`.

Vector channels are `position`, Euler `rotation`, `scale` and look-at `target`. Choose rotation or target. Roll requires a target. Rotation and roll use radians, perspective `fov` uses degrees and lights take `intensity`. Import `keyframes` from the same module to sample plain values without changing an object.
