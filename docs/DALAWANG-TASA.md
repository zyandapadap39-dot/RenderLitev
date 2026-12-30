# Unang video mo sa Pinoy Sad Story Shorts

**“Ma, bakit dalawa pa rin?”** Sa tutorial na ito, gagawa ka ng *Dalawang Tasa*, isang 10-segundong kuwento tungkol sa dalawang kape at isang bakanteng upuan. Pagkatapos, gagamitin mo ang Pinoy Sad Story Shorts sa Codex o Claude Code para gumawa ng sarili mong kuwento.

![Tatlong kuha mula sa MP4. Dalawang tasa ng kape, ang tasang may pangalang Tatay at ang bakanteng upuan na may nakasabit na sumbrero.](media/dalawang-tasa.jpg)

**Piliin kung saan ka magsisimula**

- **Unang gamit ng RenderLite** → [Ihanda ang PC](#1-ihanda-ang-pc).
- **Gusto ko munang makakita ng MP4** → [I-render ang sample](#2-i-render-ang-sample). Puwede kahit wala pang AI agent o recording.
- **May RenderLite na ako** → [Gamitin ang skill sa AI chat](#3-gamitin-ang-skill-sa-ai-chat).
- **May sarili na akong boses** → [Idagdag ang recording](#4-idagdag-ang-recording).

> **Saan ko ito ita-type?** Ang mga linyang nagsisimula sa `npm` o `npx` ay sa **Command Prompt**. Ang mga prompt na nagsisimula sa `$pinoy-sad-story-shorts` o `/pinoy-sad-story-shorts` ay sa **chat ng coding agent**. Ang **Studio** ang window na may preview at mga button para sa export.

## 1. Ihanda ang PC

1. [I-download ang latest source ZIP](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip). Sa GitHub, puwede ring piliin ang branch na **main**, saka **Code → Download ZIP**. Wala pa ang tutorial at skill sa release na v0.3.0.
2. Sa Windows, i-right-click ang ZIP at piliin ang **Extract All**. Buksan ang folder hanggang makita ang `package.json`, `examples`, `skills` at `Setup-Windows.cmd`.
3. I-double-click ang **Setup-Windows.cmd**. Kapag may kulang, basahin ang listahan at pindutin ang **Y** kung gusto mong i-install ang mga iyon. Isara ang setup pagkatapos. Para sa manual setup, tingnan ang [Windows guide](WINDOWS.md#unang-setup) o [terminal guide para sa ibang OS](../README.md#quick-start).
4. Sa folder na may `package.json`, i-click ang address bar ng File Explorer, i-type ang `cmd` at pindutin ang Enter. Dito mo patatakbuhin ang lahat ng command sa tutorial. Kailangan ng internet sa unang setup.

**Sa Command Prompt**, isa-isang patakbuhin ang sumusunod. Hintaying matapos ang bawat linya.

```bat
npm ci --ignore-scripts
npm run doctor
```

Hanapin ang **WebGL 2: available** at **Ready to render.** Kailangan ng WebGL 2 para sa 3D sample. Kung walang ma-launch na browser, patakbuhin ang `npx playwright install chromium`, saka ulitin ang `npm run doctor`. Panatilihing naka-enable ang browser sandbox.

## 2. I-render ang sample

Pumili ng isang paraan. Pareho silang gagawa ng vertical na MP4 na may Tagalog captions. Tahimik ang unang export para makapagdagdag ka ng sarili mong boses sa [hakbang 4](#4-idagdag-ang-recording).

### Paraan A gamit ang isang command

```bat
npm run project -- examples/dalawang-tasa/draft.json
```

Kapag lumabas ang **Saved**, buksan ang **renders → dalawang-tasa.mp4**. Dapat makita mo ang dalawang tasa, kasunod ang malapitang kuha sa tasang may pangalang *Tatay*, at ang bakanteng upuan sa huli.

Kung gusto mong i-check ang file, patakbuhin ito.

```bat
npm run verify -- renders/dalawang-tasa.mp4 --size 360x640 --fps 15 --frames 150
```

Dapat **10 segundo**, **150 frames**, **360×640**, **15 fps** at **audio = none** ang resulta.

### Paraan B gamit ang Studio

Buksan ang **Start-RenderLite.cmd** o patakbuhin ang `npm start`. Iwanang bukas ang terminal habang nasa Studio ka. Kung gagamit ka ulit ng command, magbukas ng pangalawang Command Prompt sa parehong folder.

![RenderLite Studio na may Dalawang Tasa. Nasa itaas ang Open HTML, nasa kanan ang 9:16 at Quick draft, at nasa ibaba ang Voiceover at Subtitles.](media/tasa-studio.jpg)

1. I-click ang **Open HTML**. Piliin ang `examples/dalawang-tasa/index.html`. Sa Studio, HTML ang bubuksan. Para sa command sa Paraan A ang `draft.json`.
2. Sa **Export settings**, piliin ang **9:16**. Ilagay ang **10** sa **Duration**, saka pindutin ang **Quick draft**. Tingnan kung **360 × 640** at **150 frames** ang nakalagay sa kanan.
3. Sa **Audio & captions**, i-click ang **Subtitles** at piliin ang `examples/dalawang-tasa/kape.srt`. Iwan sa **SRT · Video time** at pindutin ang **Done**.
4. I-play ang preview. Sa **File name**, ilagay ang `tasa-studio`. Pindutin ang **Export MP4**. Kapag **Done** na sa **Queue**, i-click ang **Open renders**. Ang file mo ay `tasa-studio.mp4`.

<details>
<summary>Subukan mong baguhin ang kulay ng tasa at ang unang caption</summary>

1. Gumawa ng folder na `work` sa tabi ng `package.json` kung wala pa. Kopyahin ang buong [folder ng sample](../examples/dalawang-tasa/) sa loob nito at pangalanang `tasa-v2` ang kopya.
2. Buksan ang `work/tasa-v2/kusina.js` sa text editor. Palitan ang `const tatay = 0x5ac1bd;` ng `const tatay = 0x96b8ff;` para gawing asul ang tasa.
3. Sa kopya ng `kape.srt`, palitan ang “Dalawang tasa pa rin ang tinitimpla ni Nanay.” ng “Dalawa pa rin ang kape sa mesa.” Panatilihin ang numero at oras ng caption. I-save ang dalawang file.
4. Sa Studio, buksan ang kinopyang HTML at SRT at gumamit ng bagong **File name**. Kung sa terminal ka magre-render, palitan ang `out` sa kinopyang `draft.json` ng `../../renders/tasa-v2.mp4` at patakbuhin ang `npm run project -- work/tasa-v2/draft.json`.

</details>

## 3. Gamitin ang skill sa AI chat

Ang sample sa itaas ay handa nang i-render. Para sa **sarili mong kuwento**, ang coding agent ang tutulong gumawa ng script, shot list at scene code. Kailangan mo ng hiwalay na [Codex o Claude Code](AI-SKILL.md#3-open-the-folder-in-your-agent). Mag-sign in sa napili mong agent. I-install ang skill sa mismong folder ng RenderLite.

**Sa Command Prompt**, piliin ang linya para sa agent mo.

| Agent | I-install | I-check |
| --- | --- | --- |
| Codex | `npm run skill:story -- codex` | `npm run skill:story -- codex --check` |
| Claude Code | `npm run skill:story -- claude` | `npm run skill:story -- claude --check` |
| Pareho | `npm run skill:story -- both` | `npm run skill:story -- both --check` |

Kapag **Verified** ang lumabas, tugma ang mga file. Buksan ang parehong RenderLite folder sa agent at magsimula ng bagong chat. Pumili ng **isang** prompt sa ibaba.

**Sa Codex**

```text
$pinoy-sad-story-shorts Bigyan mo ako ng 5 orihinal na kuwentong Pinoy tungkol sa isang bagay na iniiwan ni Tatay sa mesa bago siya pumasok sa trabaho. Isang pangungusap bawat ideya. Gusto ko ng twist sa huling linya. Ideya lang muna.
```

**Sa Claude Code**

```text
/pinoy-sad-story-shorts Bigyan mo ako ng 5 orihinal na kuwentong Pinoy tungkol sa isang bagay na iniiwan ni Tatay sa mesa bago siya pumasok sa trabaho. Isang pangungusap bawat ideya. Gusto ko ng twist sa huling linya. Ideya lang muna.
```

**Ituloy ang usapan sa parehong chat.** Isa-isang ipadala ang mga mensahe. Palitan ang numero ng napili mong ideya.

**A. Pumili ng kuwento**

```text
Pipiliin ko ang #2. Gumawa ng dalawang minutong script sa natural na Tagalog. Ibigay ang bersyong may [shot] markers at malinis na kopya na babasahin ko. Hintayin ang OK ko.
```

**B. Kapag aprubado na ang script**

```text
OK na ang script. Ipakita ang cast at shot list. Itapat sa bawat linya ang lugar, galaw ng camera at makikitang kilos. Ilista ang mga sound effect na kailangan. Plano muna bago gumawa ng code.
```

**C. Kapag aprubado na ang plano**

```text
OK ang plano. Gumawa ng mga orihinal na 3D scene sa work/kuwento-v1/ at isang RenderLite project sa work/kuwento-v1.json. Unang 10 segundo muna. I-render sa 9:16, 360p, 15 fps at eco mode. Wala pang boses o music. I-save sa renders/kuwento-v1.mp4 at ipakita ang dalawang contact sheet. Hintayin ang feedback ko bago ituloy.
```

Bago payagang mag-render, tingnan ang mga file at command na iminungkahi ng agent. Kung may sarili ka nang script, puwede mong simulan sa plano. Para sa mas detalyadong direksiyon, kopyahin ang [master prompt](../skills/pinoy-sad-story-shorts/MASTER_PROMPT.md).

## 4. Idagdag ang recording

**Para subukan sa Dalawang Tasa**, basahin ang [tatlong linya ng sample](../examples/dalawang-tasa/basahin.txt). Magpahinga nang sandali sa pagitan ng bawat linya.

> Dalawang tasa pa rin ang tinitimpla ni Nanay.
>
> Ma, bakit dalawa pa rin?
>
> Unang umaga pa lang, anak, na wala ang tatay mo.

1. Gumawa ng folder na `media` sa tabi ng `package.json`. Ilagay doon ang MP3 recording mo bilang `boses.mp3`. Kung WAV o M4A ang file, gamitin ang tunay na pangalan at extension nito sa command.
2. Kung Studio ang gamit mo, buksan ang sample gaya sa [Paraan B](#paraan-b-gamit-ang-studio) o bumalik sa **Studio** mula sa **Queue**. Piliin ang **Voiceover → Add audio**. Piliin ang recording at pindutin ang **Done**. Lagyan ng check ang **Match voice**.
3. Sa Studio, pindutin ang **Subtitles**. Gamitin ang **Replace** kung may nauna nang SRT. Piliin ang `examples/dalawang-tasa/basahin.txt`, pagkatapos ay **Auto · Match narration pauses → Done**. Pakinggan kung tugma ang tatlong linya. I-export sa bagong pangalan.

**Kung terminal ang gamit mo**, patakbuhin ang dalawang command sa ibaba. Isara muna ang Studio kung ang dati mong terminal ang gagamitin mo.

```bat
npm run render -- examples/dalawang-tasa/index.html --voice media/boses.mp3 --duration auto --subs examples/dalawang-tasa/basahin.txt --caption-sync auto --aspect tall --size 360 --fps 15 --preset draft --eco --out renders/tasa-boses.mp4
npm run verify -- renders/tasa-boses.mp4 --size 360x640 --fps 15 --audio
```

Susunod sa haba ng recording ang video. Tantiya kada parirala ang **Auto**. Para sa eksaktong timing, gumawa ng SRT na may oras sa bawat linya o salita at piliin ang **SRT · Follow voice start**. Tingnan ang [halimbawa ng SRT](../examples/dalawang-tasa/kape.srt).

**Para sa sarili mong kuwento**, i-record ang malinis na script mula sa hakbang 3 at gamitin ang buong recording sa halip na ang tatlong linya ng sample. Pagkatapos, ipadala ito sa parehong AI chat.

```text
Nasa media/boses.mp3 ang recording ko para sa buong kuwento. Gamitin ang aprubadong script at shot list. Sundin ang haba ng recording at panatilihin ang orihinal na boses. Gumawa ng bagong bersyon sa work/kuwento-v2.json at renders/kuwento-v2.mp4. Gamitin ang eksaktong transcript at itugma ang captions. I-check ang bawat cut. Sabihin kung alin ang tantiyang timing. Ipakita ang 360p preview at review bago ang final.
```

Iwasang i-commit sa GitHub ang recording. Suriin kung aling lokal na file ang puwedeng basahin o ipadala ng napili mong agent.

## 5. I-review bago mag-upload

Para sa sample mula sa **Paraan A**, gamitin ang sumusunod. Kung **Paraan B** ang pinili mo, palitan ang `dalawang-tasa.mp4` ng `tasa-studio.mp4`.

```bat
npm run story:review -- renders/dalawang-tasa.mp4 tasa-review-v1
```

![Dalawang contact sheet mula sa sample, tig-12 frame mula sa unang kuha hanggang sa bakanteng upuan.](media/tasa-review.jpg)

Buksan ang `work/tasa-review-v1/`. Nasa `sheet-1.jpg` at `sheet-2.jpg` ang 24 na kuha. Nasa `review.md` ang oras ng bawat isa, posibleng black frame o freeze, at loudness kung may audio. Sa sarili mong video, palitan ang MP4 at gumamit ng bagong folder name kada review.

- **Larawan** — Buo ba ang mga salita at props? May natatakpan bang mahalagang detalye?
- **Boses** — Tugma ba ang captions sa unang linya, bawat lipat ng eksena at huling salita?
- **Kuwento** — Lumabas ba nang masyadong maaga ang twist? Panoorin ang buong MP4 bago magdesisyon.

Kung kailangan ng pagbabago, sabihin sa agent ang eksaktong oras, halimbawa, “Sa 00:06, ilipat ang cut pagkatapos ng tanong.” Kapag pasado na ang buong preview, ipadala ang huling prompt.

```text
Aprubado na ang buong preview. Panatilihin ang timing at captions. Gumawa ng hiwalay na 720×1280, 30 fps, balanced na MP4 sa renders/kuwento-final-v1.mp4. I-verify ang resolution, fps at audio at ibigay ang eksaktong path ng output. Panatilihin ang mga naunang bersyon.
```

Sa mas mabagal na PC, subukan muna ang maikling bahagi bago ang buong export. Para sa 1080p, 60 fps at paghahati sa mga segment, tingnan ang [gabay para sa final render](../skills/pinoy-sad-story-shorts/references/renderlite.md#final-at-checkpoints).

## Kapag may problema

| Nakikita mo | Unang susubukan |
| --- | --- |
| `npm` is not recognized | Patakbuhin ang `Setup-Windows.cmd`, saka magbukas ng bagong Command Prompt. |
| `package.json` not found o `Missing script: skill:story` | Buksan ang folder na may `package.json` at `examples/dalawang-tasa`. Tingnan kung ZIP ng **main** ang nakuha mo. |
| Hindi lumalabas ang skill | Patakbuhin ang `--check` para sa client mo. Magbukas ng bagong session sa project o ipabasa ang `skills/pinoy-sad-story-shorts/SKILL.md`. |
| `WebGL 2: unavailable` | Tingnan ang [browser setup](CLI.md#executable-locations). Puwede mo pa ring gawin ang script at shot list habang inaayos ang 3D support. |
| Itim ang preview o hindi ma-load ang Three.js | Buksan ang HTML mula sa **Open HTML** sa Studio. Kailangan ang RenderLite para ma-load ang local modules. |
| Walang boses ang unang MP4 | Tahimik ang sample. Sundin ang [hakbang 4](#4-idagdag-ang-recording) para magdagdag ng recording. |
| `Output already exists` o `Review folder already exists` | Ilipat o palitan ang pangalan ng dating output. Gumamit ng bagong pangalan para sa susunod na review. |

[Balik sa RenderLite](../README.md) · [Tungkol sa skill](PINOY-SAD-STORY.md) · [I-report ang problema](https://github.com/zyandapadap39-dot/RenderLitev/issues/new/choose)
