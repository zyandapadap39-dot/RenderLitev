"""12-frame contact sheet (4x3) from a finished MP4, time stamped, to check the whole video at a glance.
usage: python tools/contact_sheet.py <video.mp4> <out.jpg> <project_dir>
Frames: from <project_dir>/sheet.py if it exists (TIMES = [('label', seconds), ...], with T / w() available),
otherwise 1 s after the start of 12 evenly spread [markers]."""
import os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import Timeline, find_font, load_words, need_ffmpeg, norm

src, out, P = sys.argv[1], sys.argv[2], sys.argv[3]
need_ffmpeg()
TL = Timeline(load_words(P))
cfg = dict(T=TL.T, w=TL.w, END=TL.END, norm=norm, TIMES=None)
sp = os.path.join(P, 'sheet.py')
if os.path.exists(sp):
    exec(compile(open(sp, encoding='utf-8').read(), sp, 'exec'), cfg)
TIMES = cfg['TIMES']
if not TIMES:
    tags = list(TL.T.items())
    pick = [tags[round(i * (len(tags) - 1) / 11)] for i in range(12)] if len(tags) >= 12 else tags
    TIMES = [(k.upper(), min(v + 1.0, TL.END - 0.2)) for k, v in pick]
tw, th = 270, 480
rows = (len(TIMES) + 3) // 4
sheet = Image.new('RGB', (tw * 4, th * rows), (18, 20, 24))
f = ImageFont.truetype(find_font('semibold'), 18)
with tempfile.TemporaryDirectory() as td:
    for i, (lab, t) in enumerate(TIMES):
        fn = os.path.join(td, f'{i}.png')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', src, '-frames:v', '1', '-vf', f'scale={tw}:{th}', fn], check=True)
        im = Image.open(fn).convert('RGB'); d = ImageDraw.Draw(im)
        d.rectangle((0, th - 30, tw, th), fill=(0, 0, 0)); d.text((8, th - 27), f'{t:5.1f}s  {lab}', font=f, fill=(255, 255, 255))
        sheet.paste(im, ((i % 4) * tw, (i // 4) * th))
sheet.save(out, quality=88)
print('WROTE', out)
