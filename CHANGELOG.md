# Change log

## Unreleased

- Added a [Filipino tutorial](docs/DALAWANG-TASA.md) with an editable Three.js short, a recording script, timed subtitles, Studio and CLI instructions, and examples of reviewing a draft.
- Replaced the optional 3D Stickman agent skill with [Pinoy Sad Story Shorts](docs/PINOY-SAD-STORY.md). The installer includes a Tagalog master prompt and a RenderLite production guide. Existing local installations are left untouched.
- Added `npm run story:review` to sample 24 frames across two contact sheets and check for black frames, freezes and audio loudness. Added tests for both silent and narrated projects.
- Added *Isang Butil* to Studio and a verified 360p or 720p demo with generated music and water effects. The new `renderSettings.hasCaptions` flag lets scenes hide built-in words when subtitles are supplied.
- Added tests for installation alongside the original skill, protecting edited files, shot changes, captions and portrait exports from Studio.
- Added Midnight Court to Studio, a three-second low-memory draft command and an offline browser editor. Customized scenes download as a single HTML file compatible with the existing renderer.
- Added a linked scene gallery, a Filipino tutorial, a basketball remix prompt and a community showcase form.
- Added tests for sample discovery, Studio selection, the frame clock and downloaded scenes. The rendering engine and runtime dependencies are unchanged.

## 0.3.0 — Timelines and narration · 2026-12-29

- Added a Studio timeline to arrange, duplicate, replace and time up to 100 local scenes. The new `project` command renders a single JSON project to one MP4.
- Added up to 16 overlapping sound effects with independent gain and start controls. Kept the original single-scene and single-effect flags.
- Added voice-relative SRT and pause-based timing for supplied SRT or TXT. Timed SRT on the video clock remains the default.
- Added offline Three.js camera, object and light keyframes, an instanced axial fan example and a scored three-scene demo.
- Added Low memory mode and `--eco` to limit encoding threads and buffering. Preview and export use one active scene at a time.
- Prevented stale preview responses during clip changes. Preserved the browser sandbox and checked nested Studio file selections. Added tests for frame rounding, backwards seeking, audio overlap and cleanup after scene errors.
- Updated the AI Skill, starter, CLI reference and Filipino guide. No runtime dependency changes.

## 0.2.0 — Studio and AI Skill · 2026-12-29

- Added the project-local RenderLite AI Skill, a checked installer for Codex and Claude Code, editable CSS, Canvas and Three.js starters, and a prompt and setup guide.
- Added Studio's Quick draft control, three 360p / 15 fps CLI shortcuts and a lighter preview. Existing 720p, 30 fps, Balanced defaults remain unchanged.
- Added Gear Lab and Bounce Back to the example picker, a three-aspect batch, a captioned music demo and a full-decode MP4 verifier.
- Reduced draft JPEG quality from 90 to 84, bounded draft decoder and filter threads, converted JPEG color range for video and reused unchanged caption elements.
- Fixed timing of short delayed audio in mixed tracks. Added errors for invalid UTF-8, broken images, unexpected dialogs and stalled encoders. Bad batch entries no longer stop later valid work.
- Kept the Chromium sandbox enabled, tightened scene file checks and protected installation paths and existing work. No new runtime packages.
- Extended regression coverage and GitHub checks for Studio, CLI, agent instructions, dependency auditing and a draft export.

## 0.1.0 — Initial source package

- Added local Studio with frame preview, file selection, audio controls and a sequential queue.
- Added single-scene and batch commands with MP4 output, three presets and a dependency check.
- Added a virtual frame clock for CSS, Canvas, JavaScript and Three.js scenes.
- Added voice-based duration, music looping, effects offsets and SRT burn-in.
- Included three example scenes, a generated score, Windows launchers and automated tests.
