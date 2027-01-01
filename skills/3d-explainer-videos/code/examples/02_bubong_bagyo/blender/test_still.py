"""Look-dev: build the set, render a few stills from candidate camera spots.
blender -b -y --python test_still.py -- <outdir> [names,comma,separated]"""
import bpy, sys, os, math, time
sys.path.insert(0, os.path.dirname(__file__))
import importlib, set_build as SB; importlib.reload(SB)

argv = sys.argv[sys.argv.index('--') + 1:]
out = os.path.abspath(argv[0])
only = argv[1].split(',') if len(argv) > 1 else None
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
t0 = time.time(); S = SB.build_all(); print('BUILD', round(time.time() - t0, 1), 's')
O = bpy.data.objects

sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 720, 1280
sc.eevee.taa_render_samples = 16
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
cam_d.dof.use_dof = True; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 5.6
cam_d.clip_start = 0.02

def alpha(mname, a):
    b = next(n for n in bpy.data.materials[mname].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Alpha'].default_value = a

def render(name, cl, tl, lens, fstop=5.6):
    if only and name not in only: return
    cam.location = cl; tgt.location = tl; cam_d.lens = lens; cam_d.dof.aperture_fstop = fstop
    sc.render.filepath = os.path.join(out, f'still_{name}.png')
    t = time.time(); bpy.ops.render.render(write_still=True); print('RENDER', name, round(time.time() - t, 2), 's')

# wind ribbons partly drawn
for i, w in enumerate(S['wind']):
    w.data.bevel_factor_start = 0.25 + 0.03 * (i % 3); w.data.bevel_factor_end = 0.62 + 0.03 * (i % 4)

render('wide', (7.8, -11.0, 3.4), (0.0, 0.0, 2.3), 30)
render('corner', (4.9, -5.0, 5.0), (2.3, -1.8, 3.65), 35)
render('strap', (2.52, -2.72, 2.40), (2.10, -2.33, 2.78), 24, 4.0)
bpy.context.view_layer.update()
hs = O['ScrewHero'].matrix_world.translation.copy(); print('HERO SCREW', tuple(round(v, 3) for v in hs))
from mathutils import Vector
render('screw', tuple(hs + Vector((0.16, -0.30, 0.20))), tuple(hs), 70, 16.0)
cam_d.dof.use_dof = False
render('screwdbg', tuple(hs + Vector((0.8, -1.5, 1.0))), tuple(hs), 30, 8.0)
cam_d.dof.use_dof = True
render('screw2', tuple(hs + Vector((0.38, -0.14, 0.13))), tuple(hs), 50, 16.0)

for w in S['wind']: w.data.bevel_factor_end = 0.0
# heat overlay, top-down
bpy.data.materials['heat'].node_tree.nodes['Fade'].outputs[0].default_value = 1.0
render('heat', (3.5, -7.5, 12.0), (0.0, 0.0, 3.2), 32)
bpy.data.materials['heat'].node_tree.nodes['Fade'].outputs[0].default_value = 0.0

# x-ray: walls + roof sheets + ground see-through, soil block on
for m, a in (('wall', 0.12), ('trim', 0.12), ('door', 0.12), ('glass', 0.12), ('roof', 0.10), ('cap', 0.10)):
    alpha(m, a)
O['SoilXray'].hide_render = False
bpy.data.materials['soil'].node_tree.nodes['Xray'].outputs[0].default_value = 0.0
render('xray', (6.8, -8.6, 2.2), (0.4, 0.0, 1.2), 26)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'lookdev.blend'))
