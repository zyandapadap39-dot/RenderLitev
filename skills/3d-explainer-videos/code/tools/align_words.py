"""Tag whisper words with the script's [markers], fix spellings from the script, trim + normalise the take.
usage: python tools/align_words.py <take.wav> <take_words.json> <script_marked.txt> <out.wav> <out_words.json>"""
import json, re, sys, subprocess, difflib
src, wj, sj, out, outj = sys.argv[1:6]
W = json.load(open(wj, encoding='utf-8'))
S = []                                   # (word, tag)
for line in open(sj, encoding='utf-8'):
    m = re.match(r'\[(\w+)\]\s*(.*)', line.strip())
    if m:
        for w in m.group(2).split(): S.append((w, m.group(1)))
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower())
a = [norm(w['w']) for w in W]; b = [norm(w) for w, _ in S]
sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
tags = [None] * len(W); disp = [w['w'] for w in W]
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op == 'equal' or (op == 'replace' and i2 - i1 == j2 - j1):
        for k in range(i2 - i1):
            tags[i1 + k] = S[j1 + k][1]
            if not re.search(r'\d', W[i1 + k]['w']):      # keep whisper's digits (184 km), else script spelling
                disp[i1 + k] = S[j1 + k][0]
    elif op == 'replace':
        for k in range(i1, i2): tags[k] = S[min(j1, len(S) - 1)][1]
for k in range(len(tags)):
    if tags[k] is None: tags[k] = tags[k - 1] if k else 'hook'
t0 = max(0.0, W[0]['s'] - 0.08); t1 = W[-1]['e'] + 0.5
words = [{'w': disp[i], 's': round(W[i]['s'] - t0, 3), 'e': round(W[i]['e'] - t0, 3), 'shot': tags[i]} for i in range(len(W))]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', f'atrim={t0}:{t1},asetpts=PTS-STARTPTS,afade=t=out:st={t1 - t0 - 0.3:.3f}:d=0.3,loudnorm=I=-16:TP=-1.5:LRA=11',
                '-ar', '44100', '-ac', '1', out], check=True)
json.dump(words, open(outj, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
seen = []
for w in words:
    if not seen or seen[-1][0] != w['shot']: seen.append([w['shot'], w['s'], w['e'], []])
    seen[-1][2] = w['e']; seen[-1][3].append(w['w'])
for tag, s, e, ws in seen:
    print(f"{tag:7s} {s:7.2f} - {e:7.2f}  {' '.join(ws)[:110]}")
print('total', round(t1 - t0, 2), 's')
