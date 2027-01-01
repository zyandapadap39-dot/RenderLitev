# 08 - Install (one step at a time)

Needed: Claude Code (the CLI, or the Code tab of the Claude desktop app), Blender 4.2+, Python 3.10+, ffmpeg.
Optional: the ElevenLabs plugin (AI voice + AI sound effects). Without it, use your own voice and tools/make_sfx.py.

## 1. The skill
Unzip `3D Explainer Videos.zip`. Put the folder `3d-explainer-videos` (the one with SKILL.md inside) here:
- Windows: `C:\Users\<your name>\.claude\skills\3d-explainer-videos\SKILL.md`
- Mac/Linux: `~/.claude/skills/3d-explainer-videos/SKILL.md`
Restart Claude Code / the desktop app. Videos are made inside `3d-explainer-videos/code/projects/`.
(Tip on Windows: type `%USERPROFILE%\.claude` in the File Explorer address bar; create the `skills` folder if missing.)

## 2. Blender (free)
- Windows: `winget install -e --id BlenderFoundation.Blender`  (or download from https://www.blender.org/download/)
- Mac: `brew install --cask blender`  (or the .dmg from blender.org, dragged to Applications)
- Linux: the blender.org tarball or `sudo snap install blender --classic`
Any version 4.2 or newer works (made and tested with 5.3). No add-ons needed.

## 3. Python 3.10+
- Windows: `winget install -e --id Python.Python.3.12`  (or python.org; tick "Add python.exe to PATH")
- Mac: `brew install python`
Then, in the `code` folder: `pip install -r requirements.txt`  (numpy, Pillow, faster-whisper)

## 4. ffmpeg
- Windows: `winget install -e --id Gyan.FFmpeg`
- Mac: `brew install ffmpeg`
- Linux: `sudo apt install ffmpeg`
Close and open the terminal (or restart the app) so `ffmpeg` is found.

## 5. Check everything
In the `code` folder: `python tools/check_setup.py`  -> every line [OK] and "READY".
`python tools/check_setup.py --time` renders one test frame of the example (preview + HD) and tells you how long a
1-minute and 2-minute video will take on this computer.

## 6. ElevenLabs plugin (optional: AI voice + AI sound effects)
Inside Claude Code:
```
/plugin marketplace add elevenlabs/plugin
/plugin install elevenlabs@elevenlabs
/mcp            (then sign in to your ElevenLabs account in the browser)
```
Or in a terminal that has the `claude` command:
```
claude plugin marketplace add elevenlabs/plugin
claude plugin install elevenlabs@elevenlabs
claude mcp login plugin:elevenlabs:elevenlabs
```
Then `/reload-plugins` or start a new session. No API key is needed: you sign in with your ElevenLabs account.
ElevenLabs uses credits (a free account gets some each month); a 2-minute voice uses about 1,900 credits, each sound
effect about 50. Check the ElevenLabs terms for commercial use of what you generate on your plan.

## 7. First test (no voice needed)
In the `code` folder:
```
python tools/blender.py -b -y --python examples/03_tilapia_aeration/blender/shots.py -- examples/03_tilapia_aeration --preview --stills 1.5,40,95
```
Three stills of the example appear in `examples/03_tilapia_aeration/out/stills_preview/`. The examples come without
their voice files: make your own voice to render them with sound (references/05_VOICE_SOUND.md).
