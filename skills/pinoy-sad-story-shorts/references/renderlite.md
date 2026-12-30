# RenderLite workflow para sa Pinoy Sad Story Shorts

Sa root ng RenderLite gawin ang mga command. Kung kulang ang checkout, hanapin ang folder na may `package.json`, `src/cli.js` at `scripts/review-story.js`. Sundin ang setup sa `docs/PINOY-SAD-STORY.md`. Kailangan ang WebGL 2 para sa Three.js. Panatilihin ang browser sandbox. Huwag mag-upload ng pribadong recording sa ibang serbisyo nang walang pahintulot.

## Gawing eksena ang script

Sa bawat shot, itala ang oras ng simula, eksaktong linya, lokasyon, nakikitang kilos, camera, props at sound cue. Halimbawa, sa unang shot ay may dalawang baso ng kape sa kusina. Pagdating sa terminal, isang baso lang ang hawak ng anak. Sa huling shot, lumalamig pa rin ang kape sa tapat ng bakanteng upuan. Ipakita lamang ang detalyeng magpapabago sa kahulugan ng unang shot kapag oras na ng reveal.

Pagkatapos aprubahan ang script at plano, gumawa ng bagong folder para sa bawat lokasyon. Puwedeng palitan ang mga pangalan sa halimbawa. Panatilihin ang mga naunang bersyon.

```sh
npm run doctor
npm run scene -- three kusina-v1
npm run scene -- three terminal-v1
```

Mga teknikal na panimula ang mga ito. Palitan ang geometry ng demo sa bawat `work/<pangalan>/index.html`. Bumuo ng sariling cartoon cast, lugar, props at ilaw. Huwag i-export ang umiikot na demo bilang kuwento. Sa `window.renderFrame(seconds, { duration })`, kontrolin ang galaw gamit ang oras mula sa simula ng shot. Gumamit ng hiwalay na malapit, gitna at malayong geometry para sa parallax. Ilagay ang mukha at mahahalagang props sa loob ng frame. Tingnan ang `docs/SCENES.md` para sa lokal na Three.js at camera keyframes.

## Preview na may sariling boses

Gamitin ang totoong filenames ng creator. Para sa isang shot, patakbuhin ang sumusunod kung may recording at SRT. Iba ang output name sa multi-shot example.

```sh
npm run render -- work/kusina-v1/index.html --voice media/boses.wav --duration auto --subs media/salita.srt --caption-sync voice --aspect tall --size 360 --preset draft --fps 15 --eco --out renders/kusina-v1.mp4
```

Para sa maraming eksena, i-save ang halimbawa sa `work/kuwento-v1.json`. Palitan ang mga tagal ayon sa approved na shot list. Relative sa JSON ang paths. Ang `auto` na duration ay nagsasaayos ng proporsyon ng mga eksena ayon sa haba ng boses. Para sa eksaktong cuts, itakda ang tagal ng bawat eksena na katumbas ng oras sa recording at i-check ang hangganan sa pinakamalapit na frame.

```json
{
  "scenes": [
    { "input": "kusina-v1/index.html", "duration": 3 },
    { "input": "terminal-v1/index.html", "duration": 5 }
  ],
  "voice": "../media/boses.wav",
  "duration": "auto",
  "subs": "../media/salita.srt",
  "captionSync": "voice",
  "aspect": "tall",
  "size": 360,
  "preset": "draft",
  "fps": 15,
  "eco": true,
  "out": "../renders/kuwento-v1.mp4"
}
```

- Kung walang recording, alisin ang `voice`, `duration` sa labas ng `scenes`, `subs` at `captionSync`. Mananatili ang tagal sa bawat shot. Markahan ang draft na tahimik.
- Kung walang SRT, alisin ang `subs` at `captionSync`. Kung may transcript lang, gamitin ang UTF-8 TXT na may isang parirala sa bawat linya at `"captionSync": "auto"` para sa tantiya. Ang eksaktong word captions ay nangangailangan ng timed SRT na may isang cue bawat salita. Pakinggan at itama ang timing. Walang kasamang transcription o forced alignment model.
- Para sa SFX, magdagdag ng `"effects": [{ "file": "../media/pinto.wav", "at": 1.4, "gain": 25 }]` sa project kung may totoong file. Ang `at` ay segundo mula sa simula ng video. I-adjust ang gain o ihanda ang effect nang mas mahina sa mga bahaging may VO. Itala ang credits. Tingnan ang `docs/TIMELINE.md` para sa iba pang track.

```sh
npm run project -- work/kuwento-v1.json
npm run verify -- renders/kuwento-v1.mp4 --size 360x640 --fps 15 --audio
npm run story:review -- renders/kuwento-v1.mp4 review-v1
```

Alisin ang `--audio` sa verification kung tahimik ang draft. Sa `work/review-v1/`, buksan ang `review.md`, `sheet-1.jpg` at `sheet-2.jpg`. May 12 larawan bawat sheet, mula sa una hanggang huling frame. Kailangan ng 24 frames o higit pa. Ipakita ang preview at dalawang sheet. Humingi ng OK bago ang final.

## Final at checkpoints

1. Gumawa ng kopya ng project gamit ang bagong output path. Para sa master, itakda ang `size` sa 1080, `aspect` sa `tall`, `preset` sa `master` at `fps` sa 30 o 60. Ang 60 fps sa dalawang minuto ay 7,200 frames. I-test muna ang isang maikling shot. Puwedeng manatiling naka-on ang `eco` kung kulang ang RAM. I-check kung binabawasan nito ang detalye ng scene.
2. Para sa anim na checkpoint, hatiin sa shot boundaries. Gumawa ng anim na project file na magkakapareho ang sukat, fps at encoder settings. I-render ang bawat segment sa sariling pangalan. I-log ang eksaktong start frame, frame count at source version. I-verify ang bawat MP4. Ulitin lang ang segment na may problema. Walang awtomatikong resume sa gitna ng render.
3. Para sa tuloy-tuloy na boses, gawing silent ang mga segment. I-offset ang mga oras ng subtitle ayon sa start frame ng bawat segment at hatiin ang cue kung tumatawid sa cut. Pagsamahin ang video sa FFmpeg concat demuxer gamit ang lokal na listahan ng mga file. I-mix nang isang beses ang buong VO at mga timed effect pagkatapos magdugtong. I-check ang unang salita, bawat dugtungan at huling linya. Kung direktang multi-scene render ang pinili, ang RenderLite ang bahala sa iisang audio timeline.
4. Kung 30 fps ang master at kailangan ng interpolated copy, subukan ang FFmpeg `minterpolate` sa bawat shot bago magdugtong. I-check ang bilang ng frames, tagal, kamay, mata at mga letra. Maaaring magkaroon ng artefact o mabawasan ang huling frames. Mas mainam na idagdag ang captions pagkatapos ng interpolation. Para sa hiwalay na enhanced copy, subukan ang banayad na `unsharp` at gumamit lang ng Lanczos kung nagre-resize. Sabihin kung native, interpolated o upscaled ang output. Huwag i-claim na ginamit ang FrameForge kung FFmpeg ang ginawa.
5. Mag-export ng mas maliit na upload copy, pumili ng malinaw na cover na hindi nagbubunyag ng twist at ihanda ang caption at credits. I-check ang buong export at audio. Gamitin ang `story:review` sa bagong folder para sa bawat bersyon. Tantiya ang automated warnings. Puwedeng sadyang tahimik o madilim ang isang eksena.

Para sa mas masinsing visual check, patakbuhin ito sa bagong filename pattern. Naglalabas ito ng sheet kada 24 segundo, isang still bawat segundo. Palitan ang `fps=1` ng `fps=2` para sa kalahating segundo. Ang `-n` ay pumipigil sa pag-overwrite.

```sh
ffmpeg -n -i renders/kuwento-v1.mp4 -vf "fps=1,scale=180:-2,tile=6x4:padding=4" -q:v 2 work/review-v1/detail-%03d.jpg
```

Ang hiwalay na `pinoy-animated-shorts` engine, Remotion kits, `align_words.py`, private assets at FrameForge ay wala sa package. Kung may ibinigay na ibang engine, basahin muna ang dokumentasyon at alamin kung ano ang na-install bago ito gamitin. Iulat nang tapat ang mga hindi nasubukang hakbang.
