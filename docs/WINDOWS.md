# RenderLite sa Windows

## Unang setup

1. I-extract ang ZIP sa folder na puwede mong sulatan, gaya ng Documents. Buksan ang folder na may `package.json`.
2. I-double-click ang **Setup-Windows.cmd**. Iche-check nito ang Node.js at FFmpeg. Kung may kulang at may WinGet, ipapakita nito ang mga ii-install. Pindutin ang **Y** kung gusto mong ituloy.
3. Isara ang setup pagkatapos ng installation. Buksan ang **Start-RenderLite.cmd**. Kailangan ng internet sa unang bukas para makuha ang mga dependency.
4. Hintaying magbukas ang Studio. Panatilihing bukas ang terminal habang nagre-render. Sa Windows, susubukan ng app ang Chromium, Microsoft Edge o Chrome.
5. Kung walang browser na magamit, sa folder ng project, i-click ang address bar ng File Explorer, i-type ang `cmd`, at pindutin ang Enter. Patakbuhin ang tatlong command sa ibaba.

```bat
npm ci --ignore-scripts
npx playwright install chromium
npm run doctor
```

Kapag lumabas ang **Ready to render**, buksan ulit ang **Start-RenderLite.cmd**.

## Unang video

1. Sa Orbit sample, piliin ang **Quick draft** para sa 360p, 15 fps at Draft. Hayaang 8 segundo muna. Para sa Reels o Shorts, piliin ang **9:16**.
2. Pindutin ang **Export MP4**. Sa **Queue**, hintayin ang **Done**.
3. Pindutin ang **Open renders**. Nasa loob ng folder na ito ang MP4.

Para sa sample na may sariling music, buksan ang Command Prompt sa project folder at gamitin ang `npm run demo`. Ang output ay `renders\orbit.mp4`. Ilipat o palitan ang pangalan ng lumang demo bago ulitin ang command.

Para sa vertical na demo na may captions at music, gamitin ang `npm run demo:gears`. Nasa `renders\gear-lab.mp4` ang resulta. Kapag maayos na ang draft, subukan ang 720p, 24 fps at Balanced para sa final video.

## Paggamit sa Codex o Claude Code

1. I-install muna ang napili mong AI coding agent. Buksan ang Command Prompt sa folder ng RenderLite na may `package.json`. Patakbuhin ang `npm run doctor`.
2. Para sa Codex, gamitin ang `npm run skill:install -- codex`. Para sa Claude Code, gamitin ang `npm run skill:install -- claude`. Kung pareho, gamitin ang `npm run skill:install -- both`.
3. Buksan ang parehong folder sa AI agent. Sa loob ng Codex, simulan ang prompt sa `$renderlite`. Sa Claude Code, gamitin ang `/renderlite`.
4. Halimbawa, puwede mong i-type sa Codex ang nasa ibaba.

> $renderlite Gumawa ng tatlong segundong square animation ng tumatalbog na basketball gamit ang Canvas. I-export muna sa 360×360, 15 fps. I-check ang 45 frames at ibigay ang HTML at MP4.

Puwede mong buksan sa Studio ang HTML mula sa `work` gamit ang **Open HTML**. I-backup ang sarili mong gawa. Hindi kasama sa Git ang `work`, `media` at `renders`. May iba pang halimbawa at paliwanag sa [AI Skill guide](AI-SKILL.md).

## Pagsamahin ang mga scene sa isang MP4

1. Sa **Examples**, piliin ang Gear Lab. Itakda sa 3 segundo ang duration.
2. Pindutin ang **+ Scene**, piliin ang Turbine at pindutin ang **Add scene**. Panatilihin ang 4 na segundo. Idagdag ang Orbit at gawing 3 segundo.
3. I-click ang isang bloke para baguhin ang haba o ilipat gamit ang mga arrow. Ang **Open HTML** ay papalit sa napiling scene. Para magdagdag ng sariling file, gamitin ang **+ Scene → Open local HTML**.
4. Sa PC na may 8 GB RAM, unahin ang **Quick draft**. Awtomatiko nitong pipiliin ang 360p, 15 fps at **Low memory**. Kailangan pa rin ng WebGL 2 para sa Turbine. Kung wala, gamitin ang Kinetic.
5. Pindutin ang **Export MP4**. Sa terminal, puwede rin ang `npm run project -- examples/timeline.json` para sa tahimik na draft o `npm run demo:timeline` para sa 720p demo na may tunog.

## Sariling animation

- Piliin ang **Open HTML**. Siguraduhing mapagkakatiwalaan ang file. Ilagay ang CSS, JavaScript, font at mga larawan sa folder ng HTML o sa loob ng mga subfolder nito.
- Piliin ang **Voiceover** at ang audio file. I-set ang volume at kung kailan ito magsisimula. I-check ang **Match voice** para sumunod ang haba ng video sa dulo ng narration.
- Gamitin ang **Music** para sa background. Uulit ito hanggang matapos ang video. Puwede ang hanggang 16 na **Sound FX**. Ilipat ang playhead sa gustong oras, idagdag ang tunog at ayusin ang volume. I-click ang file sa ibaba para baguhin ang oras o alisin ito.
- Sa **Subtitles**, gamitin ang **Video time** kung tama na ang SRT. Piliin ang **Follow voice start** kung nakabatay sa simula ng boses ang oras. Para sa **Auto**, magbigay ng malinaw na voiceover at SRT o UTF-8 TXT na may isang parirala bawat linya. Tinatantiya nito ang timing mula sa mga paghinto ng boses. Ikaw ang magbibigay ng mismong mga salita. I-preview muna ang captions.
- Ang **Add to queue** ay nagtatabi ng settings habang bukas ang app. Pindutin ang **Start queue** para simulan. Isang job ang tumatakbo sa bawat pagkakataon.

## Kapag may problema

| Nakikita sa screen | Puwedeng gawin |
| --- | --- |
| Hindi mahanap ang Node o npm | I-install ang [Node.js LTS](https://nodejs.org/) na version 22 o mas bago, pagkatapos ay magbukas ng bagong terminal. |
| Hindi mahanap ang FFmpeg o ffprobe | I-download ang Windows build mula sa [FFmpeg](https://ffmpeg.org/download.html). Ilagay ang parehong EXE sa `tools` o idagdag ang folder ng mga ito sa PATH. |
| Walang WinGet | Gamitin ang dalawang manual download sa itaas. |
| Hindi gumana ang pag-install ng dependencies | I-check ang internet at patakbuhin ang `npm ci --ignore-scripts` sa folder na may `package-lock.json`. |
| Naka-block ang external resource | Gumamit ng local copy na may pahintulot kang gamitin. May built-in Three.js module ang [Helix](../examples/helix/index.html). |
| Hindi gumagalaw ang animation | Kung kailangan ng play button, baguhin ang code upang gumana ito gamit ang [renderFrame](SCENES.md). |
| Mabagal o putol-putol ang preview | Piliin ang Quick draft at subukang mag-render ng dalawang segundo. Hayaang matapos ang export bago suriin ang MP4. |
| Walang audio sa MP4 | Magdagdag ng hiwalay na audio file sa Studio. Ang tunog na galing sa HTML mismo ay hindi kasama. |

Kapag may error pa rin, patakbuhin ang `npm run doctor` at isama ang resulta sa bug report. Alisin ang personal na file paths bago mag-post.
