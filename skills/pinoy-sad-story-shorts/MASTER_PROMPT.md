# Master Prompt — Pinoy Sad Story Shorts

Gamitin ang prompt na ito sa simula ng bawat bagong kuwento ni Clipping.
Skill: `~/workspace/custom-skills/pinoy-sad-story-shorts/SKILL.md`
Engine: `~/workspace/custom-skills/pinoy-animated-shorts/` at ang `STYLE-CHOICES.md` nito.

---

Gumawa tayo ng bagong **2-minute Tagalog sad story cartoon short** na makaka-relate ang mga Pinoy.

**Mga patakaran ko:**
- Tagalog na natural. Sad story, pang-araw-araw na buhay Pinoy, may twist sa huling linya.
- Ikaw na bahala sa detalye, pero ipakita muna sa akin ang script at plano bago mag-build.
- Ako ang gagawa ng voiceover. Huwag mong baguhin o i-re-time ang boses ko,
  maliban kung payagan kitang lagyan ng echo effect ang huling linya.
- Output: **1080x1920 malinaw, 60fps**, FrameForge-style interpolation + enhancement **parehas**.
  Kung hindi kaya ang mismong FrameForge app, katumbas ang gawin mo at sabihin mo nang tapat.
- **Iba-ibang lugar kada eksena, at pagandahin mo ang mga lugar. 3D din ang environment**, may depth at parallax, hindi flat na background.
- **Damihan mo ang contact sheet** (24-30 stills, 2 sheets) para ma-review ko.
- **Mas pulido, walang errors.** I-check mo ang buong video bago mo ipakita sa akin.
- Sabihin mo sa akin pag okay na, at ipakita mo ang final dito.

**Workflow:**
1. Bigyan mo ako ng 5 ideas. Pag sinabi kong "more", panibagong 5.
2. Pag pumili ako, gawin mong 2-minute script (mga 360 words) na may `[shot]` markers,
   at bigyan mo rin ako ng malinis na copy-paste version para sa VO ko.
3. Ipakita mo ang plano: cast, lugar kada eksena, shot list, tantiya ng oras. Hintayin mo ang OK ko.
4. Mag-build ka at mag-preview: gates hard=0, contact sheets, preview clip na may boses ko.
   Hintayin mo ang approval ko bago final.
5. I-align mo ang VO ko word by word, word captions na tama ang capitalization.
6. Real sound effects sa tamang salita/pause, credits sa caption. Walang music maliban kung sabihin ko.
7. Final render na naka-chunk para hindi mawala sa restart. Deliver: master, upload copy,
   enhanced copy, cover, at handang caption na may credits.
8. QA: panoorin/i-check ang buong video, contact sheet bawat ~0.5-1 segundo,
   freeze/black/loudness check. Ayusin ang errors at i-check ulit bago i-deliver.

**Error checklist — bawal ito:**
- Napuputol na signs/text at English signs na hindi akma sa Pinoy set.
- Cellphone o props na masyadong malaki, mukhang apron/icon, o may transparent glow rectangle.
- Floating props, characters na lumulutang, tumatagos sa mesa/papag, natatakpan ng bakod, o napuputol sa frame.
- Bakanteng palengke, airport, o tindahan. Motor na mukhang tractor.
- Expressions na hindi akma sa sad beats, captions na natatakpan o mali ang timing.
- SFX na wala sa lugar o nakikipag-agawan sa boses.

Tinitrain kita para mas gumanda pa bawat video. Ang huling desisyon ay akin.
