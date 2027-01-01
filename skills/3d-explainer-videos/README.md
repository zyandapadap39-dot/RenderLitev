# 3D Explainer Videos - Blender shorts kasama si Claude

Gumawa ng 3D explainer videos (YouTube Shorts, TikTok, Reels, 30 seg hanggang 3 min) para sa KAHIT ANONG NICHE
kasama si Claude: topic -> fact-check -> Taglish script -> 3D world sa Blender (gawa sa code) -> boses -> captions,
labels at sound effects -> preview -> HD. Format: "Kapag... Pero... Kaya... Yan ang tinatawag na...".

Make Taglish 3D "problem -> fix" explainer shorts for any niche with Claude and Blender, built entirely from Python scripts.

## Ano ang laman / What is inside
- `SKILL.md` - ang skill (binabasa ni Claude). Skill ID: `3d-explainer-videos`
- `MASTER_PROMPT.md` - i-copy at i-paste sa bagong Claude chat para magsimula
- `references/` - workflow, script formula (may seamless loop ending), 13 niches ng topics, Blender world, boses at
  sound, render at captions, style, at install guide
- `code/tools/` - check_setup (tinitingnan kung kumpleto), blender launcher, new_project, transcribe + align_words
  (word timing), cut_voice, composite (captions + pills), make_sfx (sariling sound effects), mix_sfx (mix + levels),
  contact_sheet
- `code/examples/03_tilapia_aeration/` - tapos na 2-min example: "Bakit Hinihingal ang Tilapia Tuwing Madaling-Araw?"
  (palaisdaan, aerator, araw at gabi, x-ray sa tubig, 30 shots)
- `code/examples/02_bubong_bagyo/` - tapos na 2-min example: "Bubong na Hindi Tinatangay ng Bagyo" (bahay, bagyo, x-ray ng bubong)
  Kasama ang script, word timing, captions at sound cues, at contact sheet. WALANG kasamang voice at sound files:
  gumawa ng sarili (references/05_VOICE_SOUND.md).

## Paano i-install / How to install (detalye: references/08_INSTALL.md)
1. I-unzip. Ilagay ang folder na `3d-explainer-videos` sa `~/.claude/skills/`
   (Windows: `C:\Users\<pangalan mo>\.claude\skills\3d-explainer-videos\SKILL.md`), tapos i-restart ang Claude.
   Kailangan ang **Claude Code** o ang **Code tab ng Claude desktop app**, kasi sa computer mo mismo nire-render ang video.
2. I-install: **Blender 4.2+** (libre, blender.org), **Python 3.10+**, **ffmpeg**.
3. Sa `code/` folder: `pip install -r requirements.txt`, tapos `python tools/check_setup.py` -> dapat "READY".
4. Optional: **ElevenLabs plugin** para sa AI voice at AI sound effects:
   `/plugin marketplace add elevenlabs/plugin` -> `/plugin install elevenlabs@elevenlabs` -> `/mcp` (sign in).
5. Buksan ang `MASTER_PROMPT.md`, i-copy lahat, i-paste sa bagong chat. Si Claude na ang gagabay, isang tanong bawat hakbang.

## Gaano katagal / How long
Ang Blender render ay mabigat. Sa laptop na Intel Iris Xe: preview mga 1.2 s bawat frame, HD mga 2-4 s bawat frame.
Ang 2-minutong video (3,600 frames) = mga 1 oras na preview, at 2-4 oras na HD. Kaya laging PREVIEW muna.
`python tools/check_setup.py --time` ang magsasabi kung gaano kabilis ang computer mo.

## Gawing sa'yo ang look / Make it your own
Ilagay ang pangalan ng channel mo sa `BRAND` (sa set_build.py; si Claude ang magtatanong). Palitan ang kulay ng
captions at pills sa `code/tools/composite.py`, ang fonts sa `code/fonts/`, at ang kulay ng mundo sa `build_materials()`.
Tingnan ang `references/07_STYLE.md`.

## Paalala / Note
General information lang ang laman ng mga video. Sa totoong gawain (kuryente, bahay, kalusugan, pera),
sundin ang lisensyadong propesyonal. Ilagay ang safety line sa description ng video.
