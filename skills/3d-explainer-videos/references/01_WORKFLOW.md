# 01 - Workflow (every command)

All commands run from the `code/` folder. `python tools/blender.py` finds Blender by itself (it works like typing
the full path to blender.exe). On Mac/Linux use `python3` if `python` is not found.

## Folder of one video
```
code/projects/04_bakit_umiinit_ang_cellphone/
  NOTES.md              topic, length, channel name, facts + sources, every version and what changed
  script_marked.txt     the script, one line per marker:  [hook] Kapag ...   [p1] Pero ...   [f1] Kaya ...
  script_vo.txt         the same text without markers (what the voice reads)
  blender/set_build.py  builds the whole world from code (build_all() returns the important objects)
  blender/shots.py      keys the camera + every animation to the word times, render settings, --stills, --save
  blender/test_still.py look-dev stills from candidate camera spots (before the voice exists)
  overlays.py           yellow words, word joins, label pills          (read by tools/composite.py)
  sfx_cues.py           sound effects placed on words                   (read by tools/mix_sfx.py)
  sheet.py              optional: contact-sheet frames                  (read by tools/contact_sheet.py)
  audio/                take1.mp3, take1_words.json, vo.wav, vo_words.json, sfx/
  out/                  stills, frames_preview/, frames/, scene_preview.blend, comp_preview.mp4, timeline.json
  versions/             preview_v1/, preview_v2/, v1/ ... (never delete one)
```

## The steps
| # | Step | Command / what to do |
|---|---|---|
| 0 | Check the computer | `python tools/check_setup.py` (add `--time` to measure seconds per frame) |
| 1 | Topic, length, channel name, facts | talk; write NOTES.md |
| 2 | Script + loop join | `script_marked.txt` + `script_vo.txt` (02_SCRIPT.md); wait for OK |
| 3 | Shot plan | one shot per 3-6 s, each tied to a word; wait for OK |
| 4 | New project | `python tools/new_project.py 04_topic 03_tilapia_aeration` (or `02_bubong_bagyo`) |
| 5 | Build the world | edit `blender/set_build.py` (04_BLENDER_WORLD.md) |
| 6 | Look-dev stills | `python tools/blender.py -b -y --python projects/04_topic/blender/test_still.py -- projects/04_topic/out/look --fast` then LOOK at them |
| 7 | Voice | AI (ElevenLabs) or own recording -> `audio/take1.mp3` (05_VOICE_SOUND.md) |
| 8 | Word timings | `python tools/transcribe.py projects/04_topic/audio/take1.mp3 projects/04_topic/audio/take1_words.json projects/04_topic/script_vo.txt` |
| 9 | Markers + clean voice | `python tools/align_words.py projects/04_topic/audio/take1.mp3 projects/04_topic/audio/take1_words.json projects/04_topic/script_marked.txt projects/04_topic/audio/vo.wav projects/04_topic/audio/vo_words.json` |
| 10 | Animate | write `blender/shots.py` (06_RENDER_FINISH.md) |
| 11 | Key stills | `python tools/blender.py -b -y --python projects/04_topic/blender/shots.py -- projects/04_topic --preview --stills 1.5,8.2,14` |
| 12 | Save + render preview | `python tools/blender.py -b -y --python projects/04_topic/blender/shots.py -- projects/04_topic --preview --save` then (in the background) `python tools/blender.py -b projects/04_topic/out/scene_preview.blend -a` |
| 13 | Captions + pills | write `overlays.py`; test `TEST_FRAMES=0120,0240 python tools/composite.py projects/04_topic preview`; then `python tools/composite.py projects/04_topic preview` |
| 14 | Sound | `python tools/make_sfx.py projects/04_topic/audio/sfx` + ElevenLabs SFX; write `sfx_cues.py`; `python tools/mix_sfx.py projects/04_topic preview preview_v1` |
| 15 | Contact sheet | `python tools/contact_sheet.py projects/04_topic/versions/preview_v1/04_topic_preview_540x960.mp4 projects/04_topic/versions/preview_v1/contact_sheet.jpg projects/04_topic` |
| 16 | User checks the preview | "Okay na ba ang preview, o may babaguhin?" -> fixes -> preview_v2 ... |
| 17 | HD (after OK only) | `... shots.py -- projects/04_topic --save` -> `python tools/blender.py -b projects/04_topic/out/scene.blend -a` -> `python tools/composite.py projects/04_topic hd` -> `python tools/mix_sfx.py projects/04_topic hd v1` |
| 18 | Deliver | HD MP4, 10 titles (top 3), description + hashtags + safety line, NOTES.md with the rebuild commands |

On Windows PowerShell, set the test variable like this: `$env:TEST_FRAMES="0120,0240"; python tools/composite.py ...`
(then `Remove-Item Env:TEST_FRAMES`).

## Rendering tips
- The frame render keeps going where it stopped: `use_overwrite=False` + placeholders, so running `-a` again resumes.
- Two Blender processes on one laptop are not faster (the GPU is shared): one at a time.
- Long videos (3 min+): render in parts: `python tools/blender.py -b out/scene.blend -s 1 -e 1800 -a`, then `-s 1801 -e 3600 -a`.
- Run long renders in the background and tell the user the expected time (from `check_setup.py --time`).
- After a script/shot change, run `shots.py --save` again (it rebuilds the .blend), delete the frames that changed,
  and render again.

## Versions and the user
- `versions/preview_v1`, `preview_v2` ... until the user approves; then `versions/v1`, `v2` for HD. Never delete one.
- Compare versions with numbers: length, LUFS, dB under voice, which shots changed, render time.
- Offer to delete `out/frames*` only after the user approves the HD video (they are big: about 1-2 GB per minute in HD).
