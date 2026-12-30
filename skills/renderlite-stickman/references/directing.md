# Directing a 3D stickman

## Build the shot

Keep all five files in the scene folder. RenderLite resolves Three.js and Manrope locally. Open the HTML through Studio or the CLI. A raw file URL cannot resolve the virtual modules.

| File | What to change |
| --- | --- |
| `story.js` | Camera, cast, shot timing, words and prop choreography |
| `rig.js` | Body proportions, costume geometry and face drawing |
| `actions.js` | Pose presets for new actions |
| `island.js` | Landscape, home, water, fish and particles |
| `index.html` | Caption placement, type and layout |

Use a wide or medium setup, a revealing insert, an action shot and a held reaction. The sample shows a pellet leaving a hand at 1.35 s, hitting water at 2.09 s, a cross-section at 2.33 s, a jump at 4.19 s and a splash at 5.16 s. The camera cuts to the face at 6.14 s. The story clock maps every output duration onto eight story seconds. For precise voice timing switch to seconds directly and rewrite the cuts and action intervals, or multiply each cue in seconds by `8 / duration` before using it as a story time. For longer narratives use one copied scene per location and `docs/TIMELINE.md`.

## Pose and move

Import `action` from `./actions.js`. The function returns options for `actor.pose(t, options)`. Use progress from 0 to 1 for idle, wave, point, walk, jump, duck, surprise, laugh and speak. Clamp or repeat intentionally. A walk cycle moves the legs in place. Match root travel to the stride and check floor contact. The speak action is a rhythmic mouth cue. Time individual mouth openings yourself for dialogue.

Y points up, +Z points toward the initial camera. Coordinates are local to the actor. Its feet sit near y=0 and its hat peaks near y=2.55. Place objects on `leftHand` or `rightHand` with `oval(hand, color, x, y, z, rx, ry, rz)`. For a throw, compute the release position from the pose at the release time, then use a parabolic arc. Keep the trajectory independent of the previous frame.

```js
// Create once outside renderFrame. Import makeActor and oval from ./rig.js.
const visitor = makeActor(scene, { shirt: 0x6753ce, hat: 0xff8260 });
visitor.root.position.set(0.84, 0, -1.18);
oval(visitor.leftHand, 0xff4e28, 0, 0.1, 0, 0.1, 0.1, 0.1);

// Call from renderFrame before renderer.render. Widen the shot to fit both actors.
function greet(t) {
  const gesture = t < 2 ? action('wave', t / 2) : action('point', (t - 2) / 2);
  visitor.pose(t, { ...gesture, yaw: -0.26, look: -1 });
}
```

To change expression, set `mood` to smile, worry, shock or laugh. Use `talk` from 0 to 1, `look` from -1 to 1, head `nod` and `yaw` and body `lean` in radians. Hand goals are `left` and `right` XYZ arrays. Two rigid links reach up to 0.744 from a shoulder. Use small positive `squat` for anticipation, then `jump` for lift. Build objects outside the frame callback. Use deterministic inputs when seeking. Do not accumulate transforms or use wall time.

For a new location, keep the renderer, rig and camera, then replace the island builders, water, fish, particle setup and their frame callbacks together. Replace story-specific props, words and cuts. For an indoor example, build a floor and three walls, light a doorway and use the character's eyeline to introduce a second actor. Keep geometry local and avoid dynamic shadows for low-memory drafts.

## Narration, captions and sound

Copy authorized assets to an ignored media folder. Use actual file names and confirm duration. The following command uses voice-relative SRT and one timed effect. Update the offset for the new action.

```sh
npm run render -- work/pond-story/index.html --aspect tall --size 360 --fps 15 --preset draft --eco --voice media/voice.wav --duration auto --subs media/words.srt --caption-sync voice --sfx media/splash.wav --sfx-at 5.16 --out renders/pond-voice.mp4
npm run verify -- renders/pond-voice.mp4 --size 360x640 --fps 15 --audio
```

Only include tracks actually supplied. For a line-per-phrase transcript use `--subs media/phrases.txt --caption-sync auto`. RenderLite estimates pauses and does not transcribe audio. For stylized words use the `words` array of [time, text, highlight] with trusted timed data and omit `--subs`. Use an empty string to clear a line. External subtitles replace the sample words for the entire scene. Multiple effects belong in the project's `effects` array, in absolute video seconds. Do not repeat the CLI effect flag. Verify the decoded frame count and audio, then review timing by eye and ear.
