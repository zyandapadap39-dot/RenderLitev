"""Word timings with faster-whisper (runs on the CPU, no account needed; the first run downloads the model, ~1.5 GB).
usage: python tools/transcribe.py <audio> <out.json> [script.txt] [--lang tl|en|...] [--model medium|small]
  script.txt is optional: it helps whisper spell the words. tl = Tagalog/Taglish (default)."""
import json, sys
from faster_whisper import WhisperModel
args = sys.argv[1:]
def opt(k, d):
    if k in args:
        i = args.index(k); v = args[i + 1]; del args[i:i + 2]; return v
    return d
LANG = opt('--lang', 'tl'); MODEL = opt('--model', 'medium')
src, out = args[0], args[1]
prompt = open(args[2], encoding='utf-8').read()[:800] if len(args) > 2 else None
m = WhisperModel(MODEL, device='cpu', compute_type='int8')
segs, info = m.transcribe(src, language=LANG, word_timestamps=True, initial_prompt=prompt, beam_size=5, vad_filter=False)
W = []
for s in segs:
    for w in s.words:
        W.append({'w': w.word.strip(), 's': round(w.start, 3), 'e': round(w.end, 3)})
json.dump(W, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(src, 'words', len(W), 'last end', W[-1]['e'])
