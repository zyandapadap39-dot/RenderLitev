"""Shorten a voice take by keeping only some parts, cut at sentence pauses, and remap the word timings.
usage: python tools/cut_voice.py <take.wav> <take_words.json> <cuts.json> <out.wav> <out_words.json>
cuts.json = [[start_s, end_s, "tag"], ...]  the parts to KEEP, in order, each cut in a silence between sentences
            (look at take_words.json: pick a start a little before a sentence's first word and an end just after its last).
Parts are joined with 0.28 s of silence; the result is normalised to -16 LUFS."""
import json, subprocess, sys

src, wj, cj, out, outj = sys.argv[1:6]
GAP = 0.28
SEGS = [tuple(x) for x in json.load(open(cj, encoding='utf-8'))]
W = json.load(open(wj, encoding='utf-8'))
parts, words, t0 = [], [], 0.0
for i, (a, b, tag) in enumerate(SEGS):
    parts.append(f"[0:a]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={b - a - 0.03:.3f}:d=0.03[s{i}]")
    for w in W:
        ov = min(b, w['e']) - max(a, w['s'])
        if ov >= 0.1 or (w['e'] > w['s'] and ov >= 0.4 * (w['e'] - w['s'])):
            words.append({'w': w['w'], 's': round(max(0, w['s'] - a) + t0, 3), 'e': round(min(b, w['e']) - a + t0, 3), 'shot': tag})
    t0 += (b - a) + GAP
chain = ''.join(f"[s{i}][z{i}]" if i < len(SEGS) - 1 else f"[s{i}]" for i in range(len(SEGS)))
sil = ';'.join(f"anullsrc=r=44100:cl=mono,atrim=0:{GAP}[z{i}]" for i in range(len(SEGS) - 1))
n = 2 * len(SEGS) - 1
fc = ';'.join(parts) + (';' + sil if sil else '') + ';' + chain + f"concat=n={n}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11[o]"
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', fc, '-map', '[o]', '-ar', '44100', '-ac', '1', out], check=True)
json.dump(words, open(outj, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('duration ~', round(t0 - GAP, 2), 's, words', len(words))
for tag in dict.fromkeys(s[2] for s in SEGS):
    ws = [w for w in words if w['shot'] == tag]
    if ws: print(f"{tag:7s} {ws[0]['s']:6.2f}-{ws[-1]['e']:6.2f}  {' '.join(w['w'] for w in ws)[:110]}")
