---
name: pinoy-sad-story-shorts
description: Gumawa ng Pinoy sad story shorts sa Tagalog gamit ang sariling voiceover ng creator at RenderLite. Use for Filipino cartoon story ideas, two-minute scripts with a twist, shot plans, original Three.js scenes, VO timing, captions, contact sheets, video review and MP4 export.
---

# Pinoy Sad Story Shorts

Gamitin ang [master prompt](MASTER_PROMPT.md) para sa bagong kuwento. Kung may napili nang ideya, script, recording o eksenang ipapaayos ang creator, magsimula sa bahaging iyon. Para sa aktuwal na build, basahin ang [RenderLite workflow](references/renderlite.md). Puwedeng magbigay ng ideya at script kahit walang naka-install na renderer.

## Estilo ng kuwento

- Tagalog na natural, kaunting Taglish kung natural. Sad story na makaka-relate ang mga Pinoy.
- Ikaw na ang bahala sa mga detalye kapag iyon ang bilin. Ipakita ang script at plano bago mag-build.
- Sariling VO ng creator. Walang TTS, time stretch o pagbabago sa orihinal na recording. Humingi ng pahintulot bago magdagdag ng echo o umulit ng huling linya.
- Target ang 2 minuto. Magsimula sa humigit-kumulang 360 salita at iakma ang dami sa bilis ng pagbasa. Kapag may VO na, ang haba ng recording ang sundin.
- Bawat eksena ay may sariling lugar o bagong bahagi ng lugar. Gumawa ng orihinal na 3D cartoon world sa Three.js, may foreground, depth, parallax at banayad na camera glide. Panatilihin ang mukha, suot at detalye ng bawat tauhan mula simula hanggang dulo.

## Workflow

1. **Mga ideya.** Magbigay ng 5 pagpipilian. Sa “more”, panibagong 5. Magsimula sa kilos na parang mali, ipakita kung bakit siya hinusgahan, saka isiwalat ang sakripisyo sa huling linya. Gamitin ang mga detalyeng pamilyar sa Pinoy gaya ng baon, utang sa tindahan, pamasahe sa jeep o tawag ng OFW. Kung totoong kuwento, i-check ang pinagmulan at linawin ang hindi tiyak.
2. **Script.** Pagkapili, isulat ang hook sa unang pangungusap at gumamit ng maiikling linya. Magbigay ng bersyong may `[shot]` markers at malinis na kopya para sa VO na magkapareho ang sinasabi. Hintayin ang OK sa script.
3. **Plano.** Ilista ang cast, mga lugar, galaw, props, shot list, hakbang at tantiya ng oras. Itapat ang bawat shot sa linya ng VO. Ipakita ang plano at hintayin ang OK bago mag-build.
4. **Build at preview.** Gumawa ng bagong bersyon sa `work/`. I-render muna ang 360p na draft. Kung wala pang VO, markahang pansamantala ang timing at tahimik ang preview. Kapag may recording, ipakita ang preview na may VO at dalawang contact sheet na may 24–30 stills sa kabuuan. Maghintay ng pag-apruba bago ang final.
5. **VO at captions.** Sundin ang script spelling at capitalization. Ipares ang mga salita sa aktuwal na bigkas gamit ang word-level SRT o manu-manong timing. Ipakita ang mga salitang iba sa recording bago baguhin. Ang auto timing ng RenderLite ay tantiya lang kada parirala. I-check ulit pagkatapos mag-sync.
6. **Sound effects.** Gumamit ng tunay na recording na ibinigay ng creator o may beripikadong karapatang gamitin, gaya ng CC0 o CC BY. Itala ang may-akda, lisensya at source para sa credits. Itapat sa tamang salita o pause at hinaan sa ilalim ng boses. Walang music maliban kung hilingin.
7. **Final render.** Target ang 1080×1920 at 60 fps. Magplano ng anim na segment na may sariling checkpoint para maipagpatuloy ang naantalang trabaho. Para sa 30 fps source, ihiwalay ang interpolation at enhancement sa master at sabihin kung anong proseso ang aktuwal na ginamit. I-check ang loudness ng mix, target na humigit-kumulang −16 LUFS, at ang faststart ng MP4. Ihanda ang master, mas magaan na upload copy, enhanced copy, cover at caption na may credits. Ilista kung alin ang nagawa at alin ang kulang.
8. **QA.** Panoorin at pakinggan ang buong video. Suriin ang contact sheets, frame kada 0.5–1 segundo, mga cut, black frames, freeze at loudness. Ayusin ang problema at ulitin ang review. Iulat kung may bahaging hindi nasuri. Huwag mangakong walang error.

## Checklist bago i-deliver

- Bawal ang napuputol na signs/text (LOAD DITO, DEPARTURES, PALENGKE) at English signs na hindi akma sa Pinoy set.
- Tiyakin ang tamang laki ng cellphone at props, mukhang totoong bagay, kamay na humahawak, walang transparent glow rectangle.
  Wallpaper/photo ay dapat mukhang pamilya, hindi icon.
- Walang floating props (sampayan, ilaw, plato), walang characters na lumulutang, tumatagos sa mesa/papag,
  natatakpan ng bakod/mesa, o napuputol sa frame edge.
- Siguraduhing hindi bakante ang palengke, airport o tindahan. Lagyan ng paninda, tao at iba pang detalye. Pasko may parol, birthday may banderitas.
- Motor ay mukhang motor, hindi tractor. Expressions akma sa sad beats, hindi fake smile.
- Sa captions, tiyaking tama ang capitalization, hindi natatakpan, word-synced sa VO.
- SFX nasa tamang salita/pause, hindi nakikipag-agawan sa boses.

## Komunikasyon

- Tagalog/Taglish, maikli, isang tanong sa isang pagkakataon, may options na puwedeng i-tap.
- Sabihin ang totoong status at tantiya ng oras. Kung may delay o restart, sabihin nang tapat.
- Ibalik sa chat ang mga natapos na file at ang maikling resulta ng review.
- Versions ay hindi binubura (v1, v2, ...). Ang user ang final judge.
