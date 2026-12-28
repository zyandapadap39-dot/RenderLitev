# Animation recipes

## Pick a drawing method

| Goal | Starter command | Approach |
| --- | --- | --- |
| Type, title cards, icons | `npm run scene -- css titles` | Use semantic HTML and CSS keyframes. Use fixed timing for a specified duration. |
| Diagrams and motion paths | `npm run scene -- canvas transit` | Redraw each frame from a time variable. Cache static artwork and use seeded positions. |
| Depth, perspective and lighting | `npm run scene -- three spindle` | Build geometry once. Animate transforms, camera and lights. Set the renderer size from the viewport. |

Look at the project's `examples/kinetic`, `examples/orbit`, `examples/helix` and `examples/gears`. Keep the sample files unchanged. Make the subject, motion and composition specific to the prompt.

For loops, use `phase = 2 * Math.PI * seconds / duration`. For a transition with a hold, clamp `u = (seconds - start) / length` to 0…1 and ease with `u*u*(3-2*u)`. The last frame occurs one frame interval before the nominal end. Allow at least one full frame to display the final state. The built-in font path is `/@renderlite/manrope.woff2`. Use a local font with the right glyphs for other scripts.

## Narrated portrait example

Use this command only after creating the indicated scene and finding the supplied files. Adapt the paths. Use the same duration and offsets in the draft when synchronizing the whole story.

```sh
npm run render -- work/transit/index.html --aspect tall --size 720 --fps 24 --preset balanced --voice "media/voice.wav" --voice-at 0.25 --voice-gain 100 --duration auto --music "media/bed.mp3" --music-gain 15 --sfx "media/bell.wav" --sfx-at 1.4 --sfx-gain 55 --subs "media/transit.srt" --out renders/transit.mp4
npm run verify -- renders/transit.mp4 --size 720x1280 --fps 24 --audio
```

Use seconds for offsets and percentages from 0 to 200 for gains. Voice matching includes leading silence and the start offset. Use `--caption-sync voice` for narration-relative captions. Leave video-relative captions untouched. Never pass both fixed duration and auto. For several effects, use a project with an `effects` array. HTML audio is excluded from the final mix.

## Review

For a 2-second, 15 fps draft, sample frames 0, 15 and 29 in the following order. Adapt indices and the file name to the real clip. Use a fresh output name to preserve earlier checks.

```sh
ffmpeg -v error -n -i renders/orbit-check.mp4 -vf "select='eq(n,0)+eq(n,15)+eq(n,29)',scale=300:-2,tile=3x1" -frames:v 1 renders/review.jpg
```

The verification script checks the stream and decodes it. A valid stream can still show an empty scene. Inspect the image, subtitle lines and motion. If the frame is blank, check local script paths and console errors. For a static frame, remove click dependencies and check the render hook. For a slow job, reduce draft resolution, sample count, geometry and dynamic shadows. Preserve the user's final quality target.

## Multi-scene timing

Start from `examples/timeline.json`. Use a single JSON object. Place one `input` and a positive `duration` in each scene. Omit the top-level duration for fixed cuts or set it to `"auto"` with a voice track to scale all clips proportionally. Scene time restarts at zero. Use `info.timelineTime` for video time. Set sound cues against the full timeline, for example `"effects": [{"file":"../media/hit.wav","at":1.2,"gain":55}]`. The combined effect limit is 16.

```sh
npm run project -- examples/timeline.json
npm run verify -- renders/timeline.mp4 --size 640x360 --fps 15 --frames 150
```

For auto captions supply `voice`, `subs` and `"captionSync":"auto"`. Use a clean voice recording and one phrase per nonempty TXT line. Check the output against the spoken phrases. Preserve supplied exact SRT timing by default.
