"""Place the sound effects under the voice, mix, measure, and put the sound on the composited picture.
usage: python tools/mix_sfx.py <project_dir> preview|hd <version>      e.g.  preview preview_v1   |   hd v1
needs  audio/vo.wav, audio/vo_words.json, audio/sfx/*, <project_dir>/sfx_cues.py, out/comp_preview.mp4 (or out/comp_hd.mp4)
writes versions/<version>/<project>_preview_540x960.mp4 (or _1080x1920.mp4), mix.wav, sfx_track.wav, and prints the levels.

Levels: every sound file is first measured and normalised to -20 LUFS, then the cue's gain (dB) is applied,
the SFX are ducked lightly under the voice, and the whole mix is set to -14.5 LUFS, true peak -1.5 dBFS.
A cue whose file is missing from audio/sfx is skipped with a warning (make it, or remove the cue)."""
import os, re, subprocess, sys
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import Timeline, load_words, need_ffmpeg, norm, project_name

P = sys.argv[1]; MODE = sys.argv[2]; VER = sys.argv[3]
need_ffmpeg()
words = load_words(P)
TL = Timeline(words)
DUR = TL.END
vo = os.path.join(P, 'audio', 'vo.wav')
if not os.path.exists(vo):
    sys.exit(f'Missing {vo}: make the voice first (references/05_VOICE_SOUND.md).')

C = []          # (file, at, length or None, gain dB, fade_in, fade_out, loop)
def cue(f, at, ln=None, g=-8, fi=0.0, fo=0.05, loop=False):
    """one sound at time `at` (s). ln cuts it to that length; g = gain in dB after normalising to -20 LUFS."""
    C.append((f, at, ln, g, fi, fo, loop))
def bed(f, a, b, g, fi=0.3, fo=0.5):
    """a looping background (ambience, motor, rain) from a to b"""
    cue(f, max(0, a - 0.1), b - a + 0.2, g, fi, fo, True)

cfg = dict(T=TL.T, w=TL.w, END=DUR, DUR=DUR, words=words, norm=norm, cue=cue, bed=bed)
cf = os.path.join(P, 'sfx_cues.py')
if not os.path.exists(cf):
    sys.exit(f'Missing {cf}: write the cue list (see examples/*/sfx_cues.py).')
exec(compile(open(cf, encoding='utf-8').read(), cf, 'exec'), cfg)

sfx_dir = os.path.join(P, 'audio', 'sfx')
missing = sorted({c[0] for c in C if not os.path.exists(os.path.join(sfx_dir, c[0]))})
for m in missing: print(f'WARNING: audio/sfx/{m} not found, its cues are skipped')
C = [c for c in C if c[0] not in missing]

def meter(path, pad=False):
    af = ('apad=whole_dur=1.5,' if pad else '') + 'ebur128=peak=true'     # pad so clips under 0.4 s still fill a block
    out = subprocess.run(['ffmpeg', '-nostats', '-i', path, '-af', af, '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[0-9.]+) LUFS', out)[-1])
    pk = re.findall(r'Peak:\s+(-?[0-9.inf]+) dBFS', out)
    return I, (float(pk[-1]) if pk else None)

vdir = os.path.join(P, 'versions', VER); os.makedirs(vdir, exist_ok=True)
mix_wav = os.path.join(vdir, 'mix.wav'); sfx_wav = os.path.join(vdir, 'sfx_track.wav'); vo_wav = os.path.join(vdir, '_vo_ref.wav')
if C:
    NORM = {f: -20.0 - meter(os.path.join(sfx_dir, f), pad=True)[0] for f in {c[0] for c in C}}
    inputs, chains = [], []
    for i, (f, at, ln, g, fi, fo, loop) in enumerate(C):
        inputs += (['-stream_loop', '-1'] if loop else []) + ['-i', os.path.join(sfx_dir, f)]
        c = f"[{i + 1}:a]aformat=sample_rates=48000:channel_layouts=stereo"
        if ln: c += f",atrim=0:{ln:.3f},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, ln - fo):.3f}:d={fo}"
        if fi: c += f",afade=t=in:d={fi}"
        c += f",volume={g + NORM[f]:.2f}dB,adelay={int(at * 1000)}|{int(at * 1000)}[s{i}]"
        chains.append(c)
    n = len(C)
    fc = ';'.join(chains)
    fc += ';' + ''.join(f'[s{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0:duration=longest,atrim=0:{DUR:.3f},asplit=2[sfx][sfx2]'
    fc += f';[0:a]aformat=sample_rates=48000:channel_layouts=stereo,apad,atrim=0:{DUR:.3f},asplit=3[vo][key][vo2]'
    fc += ';[sfx][key]sidechaincompress=threshold=0.05:ratio=2.5:attack=20:release=300[duck]'     # light duck under the voice
    fc += ';[vo][duck]amix=inputs=2:normalize=0:duration=first,loudnorm=I=-14.5:TP=-1.5:LRA=11[mix]'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vo, *inputs, '-filter_complex', fc,
                    '-map', '[mix]', '-ar', '48000', mix_wav, '-map', '[sfx2]', '-ar', '48000', sfx_wav,
                    '-map', '[vo2]', '-ar', '48000', vo_wav], check=True)
else:
    print('WARNING: no sound effects at all, voice only')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vo, '-af', f'apad,atrim=0:{DUR:.3f},loudnorm=I=-14.5:TP=-1.5:LRA=11',
                    '-ar', '48000', '-ac', '2', mix_wav], check=True)

src = os.path.join(P, 'out', 'comp_preview.mp4' if MODE == 'preview' else 'comp_hd.mp4')
out = os.path.join(vdir, project_name(P) + ('_preview_540x960' if MODE == 'preview' else '_1080x1920') + '.mp4')
if os.path.exists(src):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-i', mix_wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], check=True)
    print('WROTE', out)
else:
    print(f'note: {src} not found yet, wrote only the audio (run composite.py, then this again)')
mI, mP = meter(mix_wav)
if C:
    vI, _ = meter(vo_wav); sI, _ = meter(sfx_wav); os.remove(vo_wav)
    print(f'LEVELS mix {mI:.1f} LUFS, true peak {mP} dBFS | voice (pre-mix) {vI:.1f} LUFS | sfx bed (pre-mix) {sI:.1f} LUFS -> {vI - sI:.1f} dB under voice')
    for c in C: print(f'  {c[0]:22s} at {c[1]:7.2f}s  len {"-" if c[2] is None else round(c[2], 2)}  {c[3]} dB')
else:
    print(f'LEVELS mix {mI:.1f} LUFS, true peak {mP} dBFS (voice only)')
