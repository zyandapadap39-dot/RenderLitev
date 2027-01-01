"""Start a new video folder from the closest example.
usage: python tools/new_project.py <NN_short_name> [example]
  example: 03_tilapia_aeration (default: outdoor yard with a pond, water, machines, day/night sky)
           02_bubong_bagyo     (house + roof structure, storm wind, structural x-ray)
Creates projects/<NN_short_name>/ with blender/, tools-ready config files, audio/sfx/, out/, versions/.
The copied set_build.py / shots.py are a STARTING POINT: keep the helpers (materials, primitives, world, trees,
fence, house, keyframe helpers) and replace the topic props, story shots and cues with the new video's."""
import os, shutil, sys
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import CODE

if len(sys.argv) < 2: sys.exit(__doc__)
name = sys.argv[1]
ex = sys.argv[2] if len(sys.argv) > 2 else '03_tilapia_aeration'
src = os.path.join(CODE, 'examples', ex)
dst = os.path.join(CODE, 'projects', name)
if not os.path.isdir(src): sys.exit(f'No example {ex}. Choose from: ' + ', '.join(os.listdir(os.path.join(CODE, 'examples'))))
if os.path.exists(dst): sys.exit(f'{dst} already exists (never overwrite a project; pick a new name).')
for d in ('blender', 'audio/sfx', 'out', 'versions'):
    os.makedirs(os.path.join(dst, d), exist_ok=True)
for f in ('set_build.py', 'shots.py', 'test_still.py'):
    shutil.copy(os.path.join(src, 'blender', f), os.path.join(dst, 'blender', f))
for f in ('overlays.py', 'sfx_cues.py'):
    shutil.copy(os.path.join(src, f), os.path.join(dst, f + '.example'))
open(os.path.join(dst, 'NOTES.md'), 'w', encoding='utf-8').write(
    f'# {name}\n\nStarted from examples/{ex}. Topic, length, channel name, facts and every version go here.\n')
print('Created', dst)
print('Next: edit blender/set_build.py (BRAND + props), write script_marked.txt, then overlays.py and sfx_cues.py',
      '(the .example files show the format).')
