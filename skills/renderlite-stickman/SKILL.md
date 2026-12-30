---
name: renderlite-stickman
description: Create, animate, revise and render original 3D stickman stories or explainers in a RenderLite checkout with Three.js. Use for articulated stick figures, expressive faces, camera cuts, Filipino shorts, animated word captions or timing gestures to supplied narration and sound effects.
---

# RenderLite 3D Stickman

Work in the RenderLite folder containing `package.json`, `src/cli.js` and `examples/stickman/`. Use the checkout's renderer and keep the editable scene. If only the instructions were copied, locate the matching project before running anything.

## Direct a short

1. Identify the requested action, place, audience, language, format and deliverables. Use 9:16 and eight seconds for an unspecified short. Keep the requested script intact. For a reference video, extract the acting, shot scale, pacing and caption style. Create new characters and scenery. Keep private footage, recordings and work files out of version control.
2. Break the script into timed beats. Write one visible cause, reaction and camera choice per beat. Show the cause before cutting to the result. In a long story, use multiple short scenes with consistent costumes and screen direction. Inspect supplied audio and cues before deciding cut times.
3. Run `npm run doctor`. Require WebGL 2 and a working sandbox. See `docs/AI-SKILL.md` for setup. Use trusted local files only. Do not disable browser protections or fetch remote scripts.
4. Create a fresh scene using an unused lowercase slug. Never overwrite user edits or the example. Read the [directing guide](references/directing.md) and the copied files.

```sh
npm run scene -- stickman pond-story
```

5. In `work/pond-story/story.js`, edit the costume, set, gestures, object trajectories, captions and camera to tell the requested story. The sample is an eight-second fishpond gag. Replace its logic and scenery for new topics. A change of title alone is insufficient. For every cut check gaze, planted feet, hand contact, face visibility and the safe area for captions. Use the absolute RenderLite clock.
6. Preview in Studio or export a small draft. Run from the checkout root and choose fresh output paths. An unchanged starter includes short Filipino words. Set `words = []` for a clean version. External subtitles suppress the sample words.

```sh
npm run draft:vertical -- work/pond-story/index.html --duration 8 --eco --out renders/pond-story.mp4
npm run verify -- renders/pond-story.mp4 --size 360x640 --fps 15 --frames 120
```

7. Inspect the opening, both sides of each cut, contact frames and the final reaction. Check sound by listening when possible. Correct clipping, floating feet, unreadable words or duplicate captions. Use the requested resolution for the final, after a successful draft.

```sh
npm run render -- work/pond-story/index.html --duration 8 --aspect tall --size 720 --fps 30 --preset balanced --out renders/pond-final.mp4
npm run verify -- renders/pond-final.mp4 --size 720x1280 --fps 30 --frames 240
```

For supplied audio use the guide's narration command in place of the silent final. Return the MP4, editable file location, exact settings and verification results. State what is silent, estimated or untested. Never claim the sample music or voice is included in a plain scene export.
