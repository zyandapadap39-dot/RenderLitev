"""Shared helpers for the tools: word timings, marker times, fonts, Blender and ffmpeg lookup.
Every tool imports this file from the same folder, so keep it next to them."""
import glob, json, os, re, shutil, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
CODE = os.path.dirname(TOOLS)


def norm(s):
    """lowercase letters and digits only: 'GROUND,' -> 'ground', '8,400' -> '8400'"""
    return re.sub(r'[^a-z0-9]', '', s.lower())


def load_words(project):
    p = os.path.join(project, 'audio', 'vo_words.json')
    if not os.path.exists(p):
        sys.exit(f'Missing {p}. Make the voice first (references/05_VOICE_SOUND.md).')
    return json.load(open(p, encoding='utf-8'))


class Timeline:
    """Word-time lookups for one voice take.
    T['p1']          start of the first word tagged [p1]
    w('p1', 'Pero')  start of the 1st 'Pero' inside [p1]; nth=1 is the 2nd one; end=True gives its end time
    END              last word's end + 0.5 s (the video length)"""

    def __init__(self, words):
        self.words = words
        self.T = {}
        for x in words:
            self.T.setdefault(x['shot'], x['s'])
        self.END = words[-1]['e'] + 0.5

    def w(self, shot, word, nth=0, end=False):
        m = [x for x in self.words if x['shot'] == shot and norm(x['w']) == norm(word)]
        if len(m) <= nth:
            have = ' '.join(x['w'] for x in self.words if x['shot'] == shot)
            raise KeyError(f"word '{word}' #{nth} not found in [{shot}]: {have}")
        return m[nth]['e'] if end else m[nth]['s']


FONT_CANDIDATES = {
    'black': [r'C:/Windows/Fonts/seguibl.ttf', r'C:/Windows/Fonts/ariblk.ttf',
              '/System/Library/Fonts/Supplemental/Arial Black.ttf', '/Library/Fonts/Arial Black.ttf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
    'semibold': [r'C:/Windows/Fonts/seguisb.ttf', r'C:/Windows/Fonts/arialbd.ttf',
                 '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/Library/Fonts/Arial Bold.ttf',
                 '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'],
}


def find_font(kind='black'):
    """A heavy font for captions ('black') or labels ('semibold'). Put your own .ttf in code/fonts/<kind>.ttf to override."""
    own = os.path.join(CODE, 'fonts', f'{kind}.ttf')
    for p in [own] + FONT_CANDIDATES[kind]:
        if os.path.exists(p):
            return p
    sys.exit(f'No {kind} font found. Copy any heavy .ttf font to {own}')


def find_blender():
    """Blender path: env BLENDER, then code/blender_path.txt (written by check_setup.py), then PATH, then the usual install folders."""
    cands = [os.environ.get('BLENDER', '')]
    saved = os.path.join(CODE, 'blender_path.txt')
    if os.path.exists(saved):
        cands.append(open(saved, encoding='utf-8').read().strip())
    cands.append(shutil.which('blender') or '')
    found = sorted(glob.glob(r'C:/Program Files/Blender Foundation/Blender */blender.exe'), reverse=True)
    found += ['/Applications/Blender.app/Contents/MacOS/Blender']
    found += sorted(glob.glob('/snap/bin/blender') + glob.glob('/usr/bin/blender') + glob.glob(os.path.expanduser('~/blender*/blender')), reverse=True)
    for p in cands + found:
        if p and os.path.exists(p):
            return p
    return None


def need_ffmpeg():
    for exe in ('ffmpeg', 'ffprobe'):
        if not shutil.which(exe):
            sys.exit(f'{exe} not found. Install ffmpeg (references/08_INSTALL.md) and open a new terminal.')


def project_name(project):
    return os.path.basename(os.path.normpath(project))
