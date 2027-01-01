"""Look-dev: build the set, render stills from candidate camera spots.
blender -b -y --python test_still.py -- <outdir> [names,comma,separated] [--fast]"""
import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(__file__))
import importlib, set_build as SB; importlib.reload(SB)
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
out = os.path.abspath(argv[0])
only = argv[1].split(',') if len(argv) > 1 and not argv[1].startswith('--') else None
FAST = '--fast' in argv
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
t0 = time.time(); S = SB.build_all(); print('BUILD', round(time.time() - t0, 1), 's')
O = bpy.data.objects

sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = (360, 640) if FAST else (720, 1280)
sc.eevee.taa_render_samples = 8 if FAST else 20
for k, v in (('use_shadows', True), ('use_raytracing', True), ('ray_tracing_method', 'SCREEN')):
    try: setattr(sc.eevee, k, v)
    except Exception as e: print('eevee', k, e)
sc.view_settings.view_transform = 'Standard'
try: sc.view_settings.look = 'Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = -0.15

tgt = bpy.data.objects.new('CamTarget', None); sc.collection.objects.link(tgt)
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam)
sc.camera = cam
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam_d.dof.use_dof = not FAST; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 5.6
cam_d.clip_start = 0.02

def node(m, n): return bpy.data.materials[m].node_tree.nodes[n].outputs[0]

def render(name, cl, tl, lens, fstop=5.6):
    if only and name not in only: return
    cam.location = cl; tgt.location = tl; cam_d.lens = lens; cam_d.dof.aperture_fstop = fstop
    sc.render.filepath = os.path.join(out, f'still_{name}.png')
    t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', name, round(time.time() - t, 2), 's')

def xray(on):
    SB.set_xray(S, on)
    for k in ('o2', 'algae', 'bacteria'): SB.show(S['life'][k], on)

node('spray', 'T').default_value = 0.3
# 1 wide establishing (day, aerator running)
render('wide', (6.0, -15.5, 6.2), (0.0, 1.0, -0.2), 26)
# 2 aerator close-up
render('aerator', (2.1, -1.4, 1.0), (0.0, 1.55, 0.25), 30, 4.0)
# 3 x-ray, night: algae dark, few O2 dots, piping fish
sc_bg = S['bg']; sun = S['sun']
xray(True)
render('xray_day', (1.2, -7.2, 0.6), (0.2, 1.0, -0.55), 24)
render('xray_hi', (0.9, -4.6, 1.9), (0.1, 1.3, -0.75), 22)
render('xray_close', (1.0, -2.6, -0.25), (0.3, 1.2, -0.55), 22)
SB.show(S['life']['piping'], True)
sc_bg.inputs['Color'].default_value = (0.03, 0.05, 0.12, 1); sc_bg.inputs['Strength'].default_value = 0.5
sun.data.energy = 0.35; sun.data.color = (0.6, 0.7, 1.0); SB.show(S['moon'], True)
node('algae', 'Glow').default_value = 0.0; node('o2dot', 'Level').default_value = 0.12
node('housewin', 'Lit').default_value = 1.0
node('spray', 'On').default_value = 0.0
for f in S['aer']['foams']: f.hide_render = True
render('xray_night', (0.9, -4.6, 1.9), (0.1, 1.3, -0.75), 22)
xray(False)
# 4 top-down with flow + grid (day)
sc_bg.inputs['Color'].default_value = (0.36, 0.62, 0.98, 1); sc_bg.inputs['Strength'].default_value = 0.75
sun.data.energy = 4.2; sun.data.color = (1.0, 0.93, 0.80); SB.show(S['moon'], False)
node('algae', 'Glow').default_value = 1.0; node('o2dot', 'Level').default_value = 1.0; node('housewin', 'Lit').default_value = 0.0
node('spray', 'On').default_value = 1.0
for f in S['aer']['foams']: f.hide_render = False
SB.show(S['life']['piping'], False)
for o in S['ov']['flow_full']: SB.show(o, True)
SB.show(S['ov']['grid'], True)
render('top', (0.0, -2.5, 17.0), (0.0, 0.2, 0.0), 30)
for o in S['ov']['flow_full']: SB.show(o, False)
SB.show(S['ov']['grid'], False)
# 5 DO meter + 6 control box close-ups
render('dometer', (2.5, -4.75, 1.15), (2.2, -3.45, 0.98), 40, 2.8)
S['power']['Bill8400'].hide_render = False
for ch in S['power']['Bill8400'].children: ch.hide_render = False
render('control', (2.15, 1.65, 1.45), (2.6, 3.55, 1.25), 32, 2.8)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'lookdev.blend'))
