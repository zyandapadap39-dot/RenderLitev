"""Overlay one-word captions + top label pills on the Blender frames and encode (video only; mix_sfx.py adds the sound).
usage: python tools/composite.py <project_dir> preview|hd
  preview: out/frames_preview (360x640) -> out/comp_preview.mp4 540x960 crf 23 + small PREVIEW tag
  hd:      out/frames (720x1280)        -> out/comp_hd.mp4      1080x1920 crf 17
Per-video settings live in <project_dir>/overlays.py (HI words, JOIN fixes, PILLS). See examples/*/overlays.py.
Overlays are drawn on a 720x1280 canvas (frames are scaled to it), so preview and HD look the same.
Quick test on a few frames:  TEST_FRAMES=0120,0240 python tools/composite.py <project_dir> preview  -> out/comp_test_*.png"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import Timeline, find_font, load_words, need_ffmpeg, norm

P = sys.argv[1]; MODE = sys.argv[2] if len(sys.argv) > 2 else 'preview'
need_ffmpeg()
FPS = 30
W_, H_ = 720, 1280
FONT_CAP = find_font('black')
FONT_PILL = find_font('semibold')
YELLOW = (255, 210, 30)
words = load_words(P)
TL = Timeline(words)
frames_dir = os.path.join(P, 'out', 'frames_preview' if MODE == 'preview' else 'frames')
out_mp4 = os.path.join(P, 'out', 'comp_preview.mp4' if MODE == 'preview' else 'comp_hd.mp4')
OUT_W, OUT_H, CRF = (540, 960, 23) if MODE == 'preview' else (1080, 1920, 17)

# ---- per-video settings ----
cfg = dict(T=TL.T, w=TL.w, END=TL.END, words=words, norm=norm, HI=set(), JOIN=[], PILLS=[])
ov = os.path.join(P, 'overlays.py')
if os.path.exists(ov):
    exec(compile(open(ov, encoding='utf-8').read(), ov, 'exec'), cfg)
else:
    print('note: no overlays.py in the project: captions only, no pills')
HI = {norm(x) for x in cfg['HI']}
JOIN = [(tuple(norm(p) for p in pat), rep) for pat, rep in cfg['JOIN']]
PILLS = cfg['PILLS']

# ---- caption timeline: one word at a time, shown until the next word (hidden in long pauses) ----
merged = []; i = 0
while i < len(words):
    for pat, rep in JOIN:                       # whisper split a word ('8', ',400'): join it back as the script writes it
        k = len(pat)
        if tuple(norm(x['w']) for x in words[i:i + k]) == pat:
            last = words[i + k - 1]['w']
            tail = last[-1] if last[-1] in ',.:?' else ''
            merged.append({'w': rep + tail, 's': words[i]['s'], 'e': words[i + k - 1]['e'], 'shot': words[i]['shot']}); i += k
            break
    else:
        x = words[i]
        if not (merged and abs(x['s'] - merged[-1]['s']) < 0.01):   # whisper sometimes repeats a word at the same time
            merged.append(x)
        i += 1
cap = []
for i, x in enumerate(merged):
    nxt = merged[i + 1]['s'] if i + 1 < len(merged) else x['e'] + 0.4
    end = nxt if nxt - x['e'] < 0.35 else x['e'] + 0.2
    txt = x['w'] if x['w'].endswith('...') else x['w'].rstrip(',.:;?')
    cap.append((x['s'], end, txt, norm(txt) in HI))

f_cache = {}
def font(path, size):
    k = (path, size)
    if k not in f_cache: f_cache[k] = ImageFont.truetype(path, size)
    return f_cache[k]

cap_cache = {}
def caption_img(txt, hi, scale):
    key = (txt, hi, round(scale, 3))
    if key in cap_cache: return cap_cache[key]
    base = 64
    if font(FONT_CAP, base).getlength(txt) > 620: base = int(base * 620 / font(FONT_CAP, base).getlength(txt))
    f = font(FONT_CAP, int(base * scale))
    pad = 30
    bb = f.getbbox(txt, stroke_width=7)
    w, h = bb[2] - bb[0] + 2 * pad, bb[3] - bb[1] + 2 * pad
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((pad - bb[0], pad - bb[1] + 6), txt, font=f, fill=(0, 0, 0, 150), stroke_width=9, stroke_fill=(0, 0, 0, 150))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(img).text((pad - bb[0], pad - bb[1]), txt, font=f, fill=YELLOW if hi else (255, 255, 255),
                             stroke_width=7, stroke_fill=(20, 22, 26))
    cap_cache[key] = img
    return img

def pill_img(txt, icon):
    """white rounded pill, dark text, small icon on the left.
    icons: bar (yellow bar, for terms) | warn | clock | moon | sun | wind | cal | peso | money (generic coin)"""
    size = 38
    while size > 24 and font(FONT_PILL, size).getlength(txt) > 560: size -= 2
    f = font(FONT_PILL, size)
    bb = f.getbbox(txt)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    lead = 58
    w, h = tw + lead + 30, 66
    img = Image.new('RGBA', (w + 20, h + 24), (0, 0, 0, 0))
    sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((10, 15, 10 + w, 15 + h), radius=h // 2, fill=(0, 0, 0, 90))
    img.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((10, 10, 10 + w, 10 + h), radius=h // 2, fill=(255, 255, 255, 245))
    cx, cy, r = 10 + 33, 10 + h // 2, 17
    if icon == 'wind':
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(40, 150, 230))
        for dy, ln in ((-6, 18), (1, 22), (8, 14)):
            d.line((cx - 11, cy + dy, cx - 11 + ln, cy + dy), fill=(255, 255, 255), width=3)
    elif icon == 'warn':
        d.polygon(((cx, cy - r), (cx + r, cy + r - 2), (cx - r, cy + r - 2)), fill=(225, 50, 40))
        d.line((cx, cy - 6, cx, cy + 5), fill=(255, 255, 255), width=4)
        d.ellipse((cx - 2, cy + 8, cx + 2, cy + 12), fill=(255, 255, 255))
    elif icon == 'cal':
        d.rounded_rectangle((cx - r, cy - r + 3, cx + r, cy + r), radius=4, fill=(40, 150, 230))
        d.rectangle((cx - r, cy - r + 3, cx + r, cy - r + 11), fill=(225, 50, 40))
        for gx in (-8, 0, 8):
            d.rectangle((cx + gx - 2, cy + 2, cx + gx + 2, cy + 6), fill=(255, 255, 255))
    elif icon == 'clock':
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(40, 150, 230))
        d.line((cx, cy, cx, cy - 11), fill=(255, 255, 255), width=3); d.line((cx, cy, cx + 8, cy + 3), fill=(255, 255, 255), width=3)
    elif icon == 'moon':
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(60, 70, 140))
        d.ellipse((cx - 10, cy - 11, cx + 8, cy + 9), fill=(250, 225, 120)); d.ellipse((cx - 4, cy - 15, cx + 14, cy + 5), fill=(60, 70, 140))
    elif icon == 'sun':
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 190, 30)); d.ellipse((cx - 8, cy - 8, cx + 8, cy + 8), fill=(255, 240, 160))
    elif icon in ('peso', 'money'):
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(40, 160, 90))
        sym = '₱' if icon == 'peso' else '$'
        pf = font(FONT_CAP, 24); pb = pf.getbbox(sym)
        d.text((cx - (pb[2] + pb[0]) // 2, cy - (pb[3] + pb[1]) // 2), sym, font=pf, fill=(255, 255, 255))
    else:
        d.rounded_rectangle((cx - 4, cy - r, cx + 4, cy + r), radius=3, fill=YELLOW)
    d.text((10 + lead - bb[0], 10 + (h - th) // 2 - bb[1]), txt, font=f, fill=(24, 30, 38))
    return img

def ease(u): u = max(0.0, min(1.0, u)); return 1 - (1 - u) ** 3

tag = None
if MODE == 'preview':
    tag = Image.new('RGBA', (150, 40), (0, 0, 0, 0))
    td = ImageDraw.Draw(tag)
    td.rounded_rectangle((0, 0, 149, 39), radius=8, fill=(0, 0, 0, 120))
    tf = font(FONT_PILL, 22); tb = tf.getbbox('PREVIEW')
    td.text(((150 - (tb[2] - tb[0])) // 2 - tb[0], (40 - (tb[3] - tb[1])) // 2 - tb[1]), 'PREVIEW', font=tf, fill=(255, 255, 255, 230))

if not os.path.isdir(frames_dir):
    sys.exit(f'No frames in {frames_dir}: render first (references/06_RENDER_FINISH.md).')
files = sorted(x for x in os.listdir(frames_dir) if x.endswith('.png'))
TEST = os.environ.get('TEST_FRAMES')          # e.g. TEST_FRAMES=0181,0300 -> writes out/comp_test_<n>.png only
if TEST:
    files = [f'{n}.png' for n in TEST.split(',')]
    ff = None
else:
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W_}x{H_}', '-r', str(FPS), '-i', '-',
                           '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos', '-c:v', 'libx264', '-crf', str(CRF),
                           '-preset', 'medium' if MODE == 'preview' else 'slow', '-pix_fmt', 'yuv420p', out_mp4], stdin=subprocess.PIPE)
pill_cache = {}
for i, fn in enumerate(files):
    t = (int(os.path.splitext(fn)[0]) - 1) / FPS
    im = Image.open(os.path.join(frames_dir, fn)).convert('RGBA')
    if im.size != (W_, H_): im = im.resize((W_, H_), Image.LANCZOS)
    for (a, b, txt, hi) in cap:
        if a <= t < b:
            sc = 1.0 + 0.14 * (1 - ease((t - a) * FPS / 4.0))      # pop-in 1.14x -> 1.0 over 4 frames
            c = caption_img(txt, hi, sc)
            im.alpha_composite(c, (W_ // 2 - c.width // 2, int(H_ * 0.66) - c.height // 2))
            break
    for (a, b, txt, icon) in PILLS:
        if a <= t < b:
            if txt not in pill_cache: pill_cache[txt] = pill_img(txt, icon)
            pimg = pill_cache[txt]
            k = min(ease((t - a) * FPS / 7.0), ease((b - t) * FPS / 5.0))
            layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
            layer.alpha_composite(pimg, (W_ // 2 - pimg.width // 2, int(118 - 26 * (1 - k))))
            if k < 1: layer.putalpha(layer.getchannel('A').point(lambda v: int(v * k)))
            im.alpha_composite(layer)
            break
    if tag is not None: im.alpha_composite(tag, (W_ - 150 - 18, 18))
    if ff is None:
        im.convert('RGB').save(os.path.join(P, 'out', f'comp_test_{os.path.splitext(fn)[0]}.png'))
        continue
    ff.stdin.write(im.convert('RGB').tobytes())
    if i % 300 == 0: print('comp', i, '/', len(files), flush=True)
if ff is not None:
    ff.stdin.close(); ff.wait()
    print('WROTE', out_mp4, len(files), 'frames')
else:
    print('WROTE test frames in', os.path.join(P, 'out'))
