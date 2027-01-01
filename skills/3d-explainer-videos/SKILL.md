---
name: 3d-explainer-videos
description: Make Taglish 3D "Kapag... Pero... Kaya..." explainer shorts (YouTube Shorts, TikTok, Reels; 30 s to 3 min) for ANY niche - house, water, electricity, machines, farming, animals, cooking, gadgets, body, science, money, safety - rendered in Blender EEVEE from Python scripts (no clicking, no downloaded models), with x-ray cutaways, the channel name on props, word-timed animation, one-word captions, label pills, AI or own voice, sound effects and a measured mix. Preview first, HD only after the user's OK. Use when someone pastes the 3D Explainer Videos master prompt, or wants to plan, script, build, render, fix or improve a 3D problem-to-fix explainer video in Blender.
---

# 3D Explainer Videos (Blender)

A complete studio for vertical 3D explainer shorts: a real problem, then the fix, shown in a bright low-poly world,
narrated in Taglish. Every picture is built and animated by Python scripts that Blender runs headless; captions,
labels and sound are added by small Python + ffmpeg tools. Two finished videos are included as working examples.

## What is inside
| Path | What | Read it when |
|---|---|---|
| `MASTER_PROMPT.md` | The prompt the user pastes to start (STEP 0-15) | Start |
| `references/01_WORKFLOW.md` | The whole process with every command, folder layout, versions | Always first |
| `references/02_SCRIPT.md` | Script formula, word counts, markers, the seamless-loop ending | Writing the script |
| `references/03_TOPICS.md` | Topic ideas for 13 niches, with the English term each one teaches | Offering topics |
| `references/04_BLENDER_WORLD.md` | Building the set from code: look settings, materials, kit functions, x-ray, brand, settings per niche | Building the picture |
| `references/05_VOICE_SOUND.md` | AI or own voice, word timing, sound effects, mix levels | After the script is OK |
| `references/06_RENDER_FINISH.md` | shots.py (animation keyed to words), stills, preview, captions, contact sheet, HD, titles | Animating + finishing |
| `references/07_STYLE.md` | Captions, pills, colours, camera grammar; how to make the look your own | Overlays, restyling |
| `references/08_INSTALL.md` | Installing the skill, Blender, Python, ffmpeg, the ElevenLabs plugin | STEP 0 |
| `code/tools/` | check_setup, blender launcher, new_project, transcribe, align_words, cut_voice, composite, make_sfx, mix_sfx, contact_sheet | Every step |
| `code/examples/03_tilapia_aeration/` | Finished 2-min video: pond, aerator, day/night sky, x-ray water, 30 shots | Template for outdoor / machine / water topics |
| `code/examples/02_bubong_bagyo/` | Finished 2-min video: house roof in a typhoon, structural x-ray, wind | Template for house / structure topics |
| `code/projects/` | Where new videos go (one folder each) | Building |

## How to work with the user
Follow `MASTER_PROMPT.md`. In short:
1. Answer in the user's language (Taglish if they write Taglish). Short answers, ONE question at a time.
2. Run `python tools/check_setup.py` from `code/` before building anything; `--time` measures the render speed.
3. Topic -> length -> channel name -> facts (labelled RULE / COMMON PRACTICE / ROUGH GUIDE / MY ESTIMATE) -> script
   with markers and a seamless loop ending -> shot plan. Wait for the user's OK after the script and after the shot plan.
4. `python tools/new_project.py NN_topic <example>` -> write set_build.py -> test stills (look at them yourself) ->
   voice -> word timings -> shots.py -> key stills -> PREVIEW render -> composite -> sound -> preview MP4 + contact sheet.
5. HD only after the user says the preview is okay. Never delete a version.

## Rules that matter most
- Things happen ON the word that names them (all times come from `audio/vo_words.json`).
- The last line flows straight into the hook and the last frame matches the first, so the loop is invisible.
- The channel name sits on props in the world, never as a floating watermark.
- Never invent a number; mark your own estimates ("Tantiya") on screen.
- You cannot hear audio: measure it (LUFS, dB under voice) and tell the user which moments to listen to.
- Look at every still and contact sheet yourself before showing the user; fix what is dark, tiny, hidden or confusing.
- Rendering takes long (Blender HD on a laptop: about 2-4 s per frame). Always preview first, run long renders in the
  background, and tell the user the time before starting.
- Health, money and legal topics: general information only, with a "consult a professional" line.
