# Dalawang Tasa

[Tutorial sa Filipino](../../docs/DALAWANG-TASA.md) · [Mga prompt para sa Codex at Claude Code](../../docs/DALAWANG-TASA.md#3-gamitin-ang-skill-sa-ai-chat)

![Dalawang tasa sa hapag, ang pangalan ni Tatay at ang bakanteng upuan](../../docs/media/dalawang-tasa.jpg)

Sa folder ng RenderLite na may `package.json`, patakbuhin ang mga command na ito pagkatapos ng [setup](../../docs/DALAWANG-TASA.md#1-ihanda-ang-pc).

```sh
npm run project -- examples/dalawang-tasa/draft.json
npm run verify -- renders/dalawang-tasa.mp4 --size 360x640 --fps 15 --frames 150
npm run story:review -- renders/dalawang-tasa.mp4 tasa-review-v1
```

| File | Gamit |
| --- | --- |
| [index.html](index.html) | Buksan gamit ang **Open HTML** sa Studio |
| [kusina.js](kusina.js) | Three.js scene, kulay ng tasa, usok ng kape at galaw ng camera |
| [draft.json](draft.json) | 10 segundong vertical draft na may SRT at walang audio |
| [kape.srt](kape.srt) | Tatlong caption na may oras para sa draft |
| [basahin.txt](basahin.txt) | Malinis na script para sa [sarili mong voice-over](../../docs/DALAWANG-TASA.md#4-idagdag-ang-recording) |

Kailangan ng WebGL 2. Nasa `renders/dalawang-tasa.mp4` ang video at nasa `work/tasa-review-v1/` ang mga larawan at oras ng kuha. Ilipat muna ang lumang output o pumili ng bagong filename bago ulitin ang export.
