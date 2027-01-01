"""Check that everything is installed, and (optional) measure how fast this computer renders.
usage: python tools/check_setup.py            check Python, packages, ffmpeg, Blender, fonts
       python tools/check_setup.py --time     also render one test frame (preview + HD) of the example and report s/frame
Writes code/blender_path.txt so the other tools find Blender."""
import importlib, os, re, shutil, subprocess, sys, time
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import CODE, find_blender, find_font, FONT_CANDIDATES

ok = True
def line(good, what, fix=''):
    global ok
    ok &= good
    print(('[OK]   ' if good else '[KULANG] ') + what + ('' if good else f'\n         -> {fix}'))

v = sys.version_info
line(v >= (3, 10), f'Python {v.major}.{v.minor}', 'Install Python 3.10+ (references/08_INSTALL.md)')
for mod, pip in (('numpy', 'numpy'), ('PIL', 'Pillow'), ('faster_whisper', 'faster-whisper')):
    try:
        importlib.import_module(mod); line(True, f'python package {pip}')
    except Exception:
        line(False, f'python package {pip}', 'pip install -r requirements.txt')
for exe in ('ffmpeg', 'ffprobe'):
    line(bool(shutil.which(exe)), exe, 'Install ffmpeg (references/08_INSTALL.md), then open a NEW terminal')

bl = find_blender()
if bl:
    out = subprocess.run([bl, '-b', '--version'], capture_output=True, text=True).stdout
    m = re.search(r'Blender (\d+)\.(\d+)', out)
    ver = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
    line(ver >= (4, 2), f'Blender {ver[0]}.{ver[1]} at {bl}', 'Install Blender 4.2 or newer from blender.org')
    open(os.path.join(CODE, 'blender_path.txt'), 'w', encoding='utf-8').write(bl)
else:
    line(False, 'Blender', 'Install Blender 4.2+ from https://www.blender.org/download/ (or set env BLENDER to blender.exe)')

for kind in FONT_CANDIDATES:
    try:
        line(True, f'{kind} font: {find_font(kind)}')
    except SystemExit:
        line(False, f'{kind} font', f'copy a heavy .ttf font to code/fonts/{kind}.ttf')

if '--time' in sys.argv and bl:
    ex = os.path.join(CODE, 'examples', '03_tilapia_aeration')
    shots = os.path.join(ex, 'blender', 'shots.py')
    print('\nTiming the example (builds the set, renders 2 frames; the 1st one also compiles shaders, so the 2nd is measured)...')
    for label, extra in (('PREVIEW 360x640, 8 samples', ['--preview']), ('HD 720x1280, 20 samples', [])):
        r = subprocess.run([bl, '-b', '-y', '--python', shots, '--', ex, '--stills', '40,40.5', *extra], capture_output=True, text=True)
        m = re.findall(r'render_s ([0-9.]+)', r.stdout)
        if m:
            s = float(m[-1])
            print(f'  {label}: {s:.1f} s/frame  ->  1 min video = about {s * 1800 / 60:.0f} min, 2 min = about {s * 3600 / 60:.0f} min')
        else:
            print(f'  {label}: failed\n' + r.stdout[-1500:] + r.stderr[-1500:])
    print('  (busy scenes can be 2-3x slower; the test stills are in examples/03_tilapia_aeration/out/)')

print('\nREADY - lahat kumpleto.' if ok else '\nMay kulang pa: ayusin muna ang mga [KULANG] sa itaas.')
