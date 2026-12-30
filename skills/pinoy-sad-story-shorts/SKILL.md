---
name: pinoy-sad-story-shorts
description: Gumawa ng 2-minute Tagalog sad story cartoon shorts na makaka-relate ang mga Pinoy, gamit ang sariling VO ng user, pinoy-animated-shorts engine, iba-ibang lugar kada eksena, maraming contact sheet, at mas pulidong QA na walang errors. Use when the user wants a new Pinoy story video, story ideas, script, VO timing, build, preview, final render, or fixes.
---

# Pinoy Sad Story Shorts

Workflow ni Clipping at Muse, natutunan sa "Ang Plastic ni Nanay" at "Ang Cellphone ni Nanay".
Engine: `~/workspace/custom-skills/pinoy-animated-shorts/` (Three.js + Remotion, barrio/grocery/downtown kits,
Filipino cast, gates, align_words.py). Style choices at aral: `STYLE-CHOICES.md` ng engine skill.

## Gusto ng user (huwag kalimutan)
- Tagalog na natural, kaunting Taglish kung natural. Sad story na makaka-relate ang mga Pinoy.
- Okay lang na si Muse ang magdesisyon sa detalye ("ikaw na bahala"), pero ipakita ang script at plano bago build.
- Sariling VO ng user, hindi TTS. Huwag baguhin o i-re-time ang boses, maliban sa pinayagang echo effect sa huling linya.
- Haba: 2 minuto ang default niya (mga 360 words, ~2:00-2:05 sa bilis niya), kahit 45-65s ang kit default.
- Output: 1080x1920 malinaw, 60fps output, FrameForge-style interpolation + enhancement PAREHAS.
  Hindi mapapatakbo ang mismong FrameForge Windows/GPU app dito; katumbas ay FFmpeg minterpolate + unsharp/lanczos,
  at sabihin ito nang tapat. Ang 60fps ay interpolated mula 30fps unique frames kung hindi kaya ang true 60.
- Iba-ibang lugar kada eksena, at pagandahin ang mga lugar. 3D din ang environment: tunay na 3D toon world na may depth, layers, parallax at camera glide, hindi flat na background. Maraming contact sheet (24-30 stills, 2 sheets).
- Mas pulido, walang errors. Tini-train ng user si Muse para mas gumanda pa bawat video.

## Workflow
1. **Ideas:** Bigyan ng 5 ideas, "more" = panibagong 5. Formula: mukhang mali/tanga ang ginagawa ->
   pinagtatawanan o hindi naiintindihan -> siya pala ang tama -> masakit na twist sa huling linya.
   Original na pang-araw-araw na buhay Pinoy (Nanay, Tatay, OFW, jeep, sari-sari store, brownout, baon, lista).
   Kung totoong kuwento, fact-check at sabihin kung mahina ang source.
2. **Script:** 2-min version muna kung hilingin, may `[shot]` markers, hook sa unang pangungusap,
   maiikling pangungusap, twist/echo sa dulo. Ipakita at hintayin ang OK. Bigyan din ng malinis na
   copy-paste version na walang shot markers para sa VO recording.
3. **Plano:** Cast, sets/lugar kada beat, shot list, build steps, tantiya ng oras. Hintayin ang OK.
4. **Build + preview:** Bagong video folder sa engine `code/src/videos/`, placeholder o totoong VO timing,
   gates hard=0, preview stills 24-30 at contact sheets, preview clip na may boses ng user.
   Ipakita ang preview at hintayin ang approval bago final.
5. **VO:** User ang magre-record. I-align word by word (align_words.py, Tagalog, script spelling sa captions),
   timeline.py, gates ulit. Kung may inulit na huling linya, tanungin kung echo ending; kung wala sa recording
   ang ulit, tanungin bago lagyan ng echo effect.
6. **SFX:** Real recordings (Openverse/Wikimedia/kit library, CC0/CC BY + credits sa caption),
   cues sa eksaktong salita/pause, levels sa ilalim ng boses, ducking. Music wala maliban kung hilingin.
7. **Final render:** Naka-chunk (6 segments, checkpoint kada segment) para hindi mawala sa restart.
   1080x1920 30fps unique frames -> minterpolate 60fps -> enhancement -> loudness ~-16 LUFS, faststart.
   Deliver: master, mas magaan na upload copy, enhanced upscale copy, cover, handang caption na may credits.
8. **QA bago i-deliver:** Panoorin/i-check ang BUONG video, contact sheet bawat ~0.5-1s, freeze/black detect,
   loudness, gates. Ayusin ang errors at i-check ulit. Huwag i-claim na zero errors kung hindi pa nabe-verify.

## Error checklist (mula sa training ng user)
- Bawal ang napuputol na signs/text (LOAD DITO, DEPARTURES, PALENGKE) at English signs na hindi akma sa Pinoy set.
- Cellphone/props: tamang laki, mukhang totoong bagay, kamay na humahawak, walang transparent glow rectangle.
  Wallpaper/photo ay dapat mukhang pamilya, hindi icon.
- Walang floating props (sampayan, ilaw, plato), walang characters na lumulutang, tumatagos sa mesa/papag,
  natatakpan ng bakod/mesa, o napuputol sa frame edge.
- Lugar: hindi bakante ang palengke/airport/tindahan; may paninda, tao, detalye. Pasko may parol, birthday may banderitas.
- Motor ay mukhang motor, hindi tractor. Expressions akma sa sad beats, hindi fake smile.
- Captions: tama ang capitalization, hindi natatakpan, word-synced sa VO.
- SFX nasa tamang salita/pause, hindi nakikipag-agawan sa boses.

## Komunikasyon
- Tagalog/Taglish, maikli, isang tanong sa isang pagkakataon, may options na puwedeng i-tap.
- Sabihin ang totoong status at tantiya ng oras; kung may delay o restart, sabihin nang tapat.
- "Sabihin mo pag okay na" = i-notify ang user dito pag tapos, kasama ang final file.
- Versions ay hindi binubura (v1, v2, ...). Ang user ang final judge.
