"""Run Blender without knowing where it is installed.
usage: python tools/blender.py <any blender arguments>
  python tools/blender.py -b -y --python projects/04_x/blender/shots.py -- projects/04_x --preview --save
  python tools/blender.py -b projects/04_x/out/scene_preview.blend -a
Same as typing the full path to blender.exe / Blender.app. Set the env var BLENDER to force a path."""
import subprocess, sys
import os as _os, sys as _sys
_sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from common import find_blender

exe = find_blender()
if not exe:
    sys.exit('Blender not found. Install Blender 4.2 or newer (references/08_INSTALL.md), then run: python tools/check_setup.py')
sys.exit(subprocess.call([exe] + sys.argv[1:]))
