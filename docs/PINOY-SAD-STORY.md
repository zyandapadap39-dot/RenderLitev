# Pinoy Sad Story Shorts

**[Baguhan? Simulan ang tutorial sa Dalawang Tasa](DALAWANG-TASA.md)**

Gumawa muna ng 10-segundong MP4. May kasamang 3D scene, captions, mga larawan ng resulta at mga prompt na puwedeng kopyahin sa AI chat.

Magsimula sa limang ideya, pumili ng isang kuwento at i-record ang sarili mong boses. Tutulungan ka ng coding agent sa script, plano ng mga eksena at paggawa ng animasyon. Sa RenderLite mo ipi-preview at ie-export ang MP4.

[Master prompt](../skills/pinoy-sad-story-shorts/MASTER_PROMPT.md) · [Mga tagubilin sa agent](../skills/pinoy-sad-story-shorts/SKILL.md) · [Mga command para sa rendering](../skills/pinoy-sad-story-shorts/references/renderlite.md)

## 1. I-install sa PC

Kunin ang [latest source ZIP](https://github.com/zyandapadap39-dot/RenderLitev/archive/refs/heads/main.zip) at i-extract. Wala pa ito sa release na v0.3.0. Buksan ang folder na may `package.json`. Sa Windows, i-type ang `cmd` sa address bar ng File Explorer at pindutin ang Enter.

Para sa Codex at Claude Code, patakbuhin ang dalawang command.

```sh
npm run skill:story -- both
npm run skill:story -- both --check
```

Kailangan ng Node.js 22 o 24 at npm. Hiwalay ang pag-install ng napiling agent. Para sa iisang client, palitan ang `both` ng `codex` o `claude`. Gamitin ang `--dry-run` para makita muna ang mga folder na susulatan. Sa project na ito lang mai-install ang skill. Ikinukumpara ng `--check` ang mga file sa source.

| Agent | Folder sa loob ng project | Unang salita sa chat |
| --- | --- | --- |
| Codex | `.agents/skills/pinoy-sad-story-shorts/` | `$pinoy-sad-story-shorts` |
| Claude Code | `.claude/skills/pinoy-sad-story-shorts/` | `/pinoy-sad-story-shorts` |

Magbukas ng bagong session ng agent sa folder ng RenderLite. Kung hindi lumabas ang pangalan, ituro sa agent ang `skills/pinoy-sad-story-shorts/SKILL.md`. Suriin ang version, project permissions at settings ng client. Basahin ang gagawing pagbabago bago patakbuhin ang code.

**Kung may dati nang installation** — Magkasabay na puwedeng gamitin ang [general RenderLite skill](AI-SKILL.md) at Pinoy Sad Story Shorts. Kung na-install mo dati ang 3D Stickman, ilipat muna sa backup folder sa labas ng project ang `renderlite-stickman` sa ilalim ng `.agents/skills/` o `.claude/skills/` kung nais mo itong alisin. Walang awtomatikong binubura ang installer. Nasa Studio pa rin ang [Isang Butil](STICKMAN.md) para sa mga lumang project.

## 2. Simulan ang kuwento

Ipadala ito sa chat ng Codex. Sa Claude Code, gawing `/pinoy-sad-story-shorts` ang unang salita.

> $pinoy-sad-story-shorts Bigyan mo ako ng 5 bagong ideya tungkol sa mag-amang magkasabay laging sumasakay sa jeep. Gusto ko ng natural na Tagalog, isang bagay na paulit-ulit nating makikita sa mga eksena, at huling linyang magpapabago sa tingin natin sa tatay. Ideya muna, ako ang pipili.

Kung may sariling kuwento ka na, puwedeng magsimula rito.

> /pinoy-sad-story-shorts May dalawang baso ng kape sa mesa tuwing umaga kahit mag-isa na lang si Nanay. Gumawa ng dalawang minutong script. Ibigay ang may shot markers at ang malinis na babasahin ko. Hintayin ang OK ko bago mag-build.

| Hakbang | Makikita o maririnig mo |
| --- | --- |
| Pagpili | Limang kuwento. Sabihin ang “more” para sa panibagong lima. |
| Script at plano | Kopyang may `[shot]` markers, malinis na kopya para sa recording, cast, lugar, props at shot list |
| Draft | Sariling 3D scenes na gagawin ng agent, nakaayon sa haba ng recording. Walang music maliban kung hilingin. |
| Review | Dalawang sheet na may tig-12 frame, oras ng bawat kuha at mga posibleng problema |
| Pagkatapos ng approval | Master, mas maliit na upload copy, enhanced copy, cover at caption na may credits ayon sa napagkasunduan at mga available na tool |

## 3. Mag-render at mag-review

Para sa MP4, kailangan ng FFmpeg, ffprobe at sandboxed Chromium na may WebGL 2 para sa Three.js. Sundin ang [Windows setup](WINDOWS.md#unang-setup) o [terminal setup](../README.md#quick-start). Patakbuhin ang `npm run doctor`. Magsimula sa **360×640, 15 fps, Low memory**. Ang dalawang minutong 1080×1920 sa 60 fps ay 7,200 frame. Subukan muna ang maikling eksena sa PC mo.

Ilagay sa `media/` ang sariling voice-over at SRT. Huwag i-commit ang mga pribadong recording. Sundin ang [halimbawa para sa maraming eksena](../skills/pinoy-sad-story-shorts/references/renderlite.md) para gumawa ng project JSON. Para sa eksaktong salita, gumamit ng timed SRT na may isang cue bawat salita. [Tantiya kada parirala](TIMELINE.md#set-subtitle-timing) ang auto timing.

Kapag mayroon ka nang RenderLite MP4 na may 24 frame o higit pa, palitan ang filename dito ng sarili mong video.

```sh
npm run story:review -- renders/kuwento-v1.mp4 review-v1
```

Sa `work/review-v1/`, buksan ang `review.md`, `sheet-1.jpg` at `sheet-2.jpg`. Kasama ang unang frame at huli, loudness kung may audio, at mga posibleng black frame o freeze. Panoorin pa rin ang buong video. Puwedeng sadya ang madilim na kuha o tahimik na sandali. Sa susunod na bersyon, gumamit ng ibang pangalan gaya ng `review-v2`.

## Saklaw ng package

Ang kasama ay ang workflow sa Tagalog, master prompt, RenderLite CLI at review command. Ang agent ang susulat ng scene code para sa kuwento. Walang kasamang prebuilt Filipino cast, Remotion sets, `pinoy-animated-shorts` engine, `align_words.py` o FrameForge. Hiwalay ang paglalapat ng exact word timing, pagdugtong ng mga segment, interpolation at enhancement. Ipasabi sa agent kung anong mga hakbang ang aktuwal na natapos.
