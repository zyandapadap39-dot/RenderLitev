# 06 - Animate, render and finish

## shots.py (start from the example's)
It builds the set (`SB.build_all()`), reads `audio/vo_words.json`, keys everything, and sets up the render.
```
python tools/blender.py -b -y --python projects/<p>/blender/shots.py -- projects/<p> [--preview] [--stills 1.5,8,14.2] [--save]
```
`--preview` 360x640, 8 samples, no DOF | `--stills` renders only those times to out/stills[_preview]/ |
`--save` writes out/scene_preview.blend or out/scene.blend for `-a` rendering. It also writes out/timeline.json.

### Helpers in the examples
| Helper | Use |
|---|---|
| `W(shot, word, nth=1, end=False)` | time of a word inside a marker (nth counts from 1 here) |
| `start(tag)` / `T[tag]` | time the marker starts |
| `F(t)` | seconds -> frame number |
| `track(owner, 'location', [(t, value, 'cut' or 'lin'), ...])` | key a property: 'cut' jumps, 'lin' ramps from the previous key |
| `shot(t0, t1, cam_from, cam_to, tgt_from, tgt_to, lens)` | one camera move (smooth push-in/orbit) between two times |
| `shotw(t0, t1, [(t, cam, tgt), ...], lens)` | a camera move with several waypoints inside one shot |
| `vis(obj, [(t, True/False), ...])` / `onoff([(a, b), ...])` | show/hide with keys (children too) |
| `sock(material, 'NodeName')` | animate a material value (glow, level, wave time, on/off) |
| `set_xray(S, on, frame)` (from set_build) | switch the x-ray cut |

### Rules
- Things happen ON the word that names them: `track(lid, 'rotation_euler', [(0, open, 'cut'), (W('cta', 'kuryente'), open, 'cut'), (W('cta', 'kuryente') + 0.3, closed, 'lin')])`.
- One camera move per shot, 3-6 s; slow push-in or orbit; cut on a marker or a key word.
- Show the failure clearly (it breaks, floods, gasps, sparks), then the fix being built step by step.
- The outro ends with the camera, sky and props back on the first frame (seamless loop).
- At the end of shots.py, set non-camera keys to LINEAR and hide_* keys to CONSTANT (the examples do this).

### Check stills before rendering the video
Render the key moments (`--preview --stills ...`, one per shot) and LOOK at them: framing, what is visible, x-ray
state, brand readable, nothing floating or hidden. Fix the camera numbers and render those stills again.

## Preview render
```
python tools/blender.py -b -y --python projects/<p>/blender/shots.py -- projects/<p> --preview --save
python tools/blender.py -b projects/<p>/out/scene_preview.blend -a        (run in the background; it resumes if stopped)
```
Time = frames x seconds per frame (2 min = 3,600 frames; at 1.2 s/frame about 72 min).

## Captions + pills (overlays.py -> tools/composite.py)
```python
HI = {'aeration', 'oxygen', '5', '8,400'}                      # yellow caption words (English terms + key numbers)
JOIN = [(('8', '400'), '8,400'), (('naka', 'ground'), 'naka-ground')]   # whisper splits -> one caption
PILLS = [(T['t1'] - 0.05, T['p2'] - 0.05, 'AERATION', 'bar'),           # (start, end, text, icon)
         (w('p1', 'alas') - 0.05, T['f1'] - 0.05, 'Alas-5 ng umaga', 'clock')]
```
Icons: bar (terms) | warn (safety) | clock | moon | sun | wind | cal | peso | money. Your own estimates start with
"Tantiya:". Test on 2 frames first (`TEST_FRAMES=...`), then `python tools/composite.py projects/<p> preview`.

## Sound + preview MP4 + contact sheet
```
python tools/mix_sfx.py projects/<p> preview preview_v1
python tools/contact_sheet.py projects/<p>/versions/preview_v1/<p>_preview_540x960.mp4 projects/<p>/versions/preview_v1/contact_sheet.jpg projects/<p>
```
Look at the contact sheet yourself, then give the user the MP4 + sheet + the levels + moments to listen to, and ask:
"Okay na ba ang preview, o may babaguhin?"

## HD (only after the user's OK)
```
python tools/blender.py -b -y --python projects/<p>/blender/shots.py -- projects/<p> --save
python tools/blender.py -b projects/<p>/out/scene.blend -a                (background; hours on a laptop)
python tools/composite.py projects/<p> hd
python tools/mix_sfx.py projects/<p> hd v1
```
Before the full HD render, render 2 HD test frames (`-f 1200 -f 2900`) and compare them with the preview.
Then deliver: the HD MP4 (1080x1920, crf 17), 10 titles (top 3 with why), a short Taglish description with
hashtags + the safety line, and NOTES.md with the exact rebuild commands.
