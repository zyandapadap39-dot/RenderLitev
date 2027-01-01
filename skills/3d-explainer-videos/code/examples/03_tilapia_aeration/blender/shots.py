"""03 - Tilapia aeration: build the set, key all 30 shots to the voice word timings, set up render.
blender -b -y --python shots.py -- <project_dir> [--preview] [--stills t1,t2,...] [--save]
  --preview : 360x640, 8 samples, no depth of field (same timing + camera)
  --stills  : render only these times (seconds) to out/stills[_preview]/
  --save    : save out/scene_preview.blend or out/scene.blend (render it with `blender -b file -a`)"""
import bpy, sys, os, math, json, re, random
sys.path.insert(0, os.path.dirname(__file__))
import importlib, set_build as SB; importlib.reload(SB)
from mathutils import Vector
V = Vector

argv = sys.argv[sys.argv.index('--') + 1:]
PROJ = os.path.abspath(argv[0])
PREVIEW = '--preview' in argv
os.makedirs(os.path.join(PROJ, 'out'), exist_ok=True)
STILLS = [float(x) for x in argv[argv.index('--stills') + 1].split(',')] if '--stills' in argv else None
FPS = 30
WORDS = json.load(open(os.path.join(PROJ, 'audio', 'vo_words.json'), encoding='utf-8'))
DUR = WORDS[-1]['e'] + 0.5
LAST = int(round(DUR * FPS))
random.seed(5)

def F(t): return int(round(t * FPS)) + 1
def norm(s): return re.sub(r'[^a-z0-9]', '', s.lower())
def W(shot, word, nth=1, end=False):
    k = 0
    for w in WORDS:
        if w['shot'] == shot and norm(w['w']) == norm(word):
            k += 1
            if k == nth: return w['e'] if end else w['s']
    raise KeyError((shot, word, nth))
def start(tag): return next(w['s'] for w in WORDS if w['shot'] == tag)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
S = SB.build_all()
O = bpy.data.objects; MAT = bpy.data.materials

# ---------------- render settings ----------------
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = (360, 640) if PREVIEW else (720, 1280)
sc.render.resolution_percentage = 100
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, LAST
sc.eevee.taa_render_samples = 8 if PREVIEW else 20
for k, v in (('use_shadows', True), ('use_raytracing', True), ('ray_tracing_method', 'SCREEN')):
    try: setattr(sc.eevee, k, v)
    except Exception as e: print('eevee', k, e)
sc.view_settings.view_transform = 'Standard'
try: sc.view_settings.look = 'Medium High Contrast'
except Exception: pass
sc.view_settings.exposure = -0.15
sc.render.image_settings.file_format = 'PNG'
sc.render.use_overwrite = False; sc.render.use_placeholder = True       # re-running -a resumes
FRAMES_DIR = os.path.join(PROJ, 'out', 'frames_preview' if PREVIEW else 'frames', '')
sc.render.filepath = FRAMES_DIR

# ---------------- keyframe helpers ----------------
PREF = bpy.context.preferences.edit

def _k(owner, path, fr, v, index=-1):
    cur = getattr(owner, path)
    if hasattr(cur, '__len__') and not isinstance(v, (int, float, bool)):
        setattr(owner, path, v); owner.keyframe_insert(path, frame=fr)
    elif hasattr(cur, '__len__'):
        cur[index] = v; owner.keyframe_insert(path, frame=fr, index=index)
    else:
        setattr(owner, path, v); owner.keyframe_insert(path, frame=fr)

def track(owner, path, events, index=-1):
    """events: [(t, value, 'cut'|'lin')], sorted.  'cut' jumps at t (holds the old value until the frame before),
    'lin' ramps from the previous key to this one.  The first event should be at t=0."""
    cur = None
    for t, v, kind in events:
        fr = F(t)
        if cur is not None and kind == 'cut' and fr > 1:
            _k(owner, path, fr - 1, cur, index)
        _k(owner, path, fr, v, index)
        cur = v

def sock(mname, node):
    return MAT[mname].node_tree.nodes[node].outputs[0]

def bsdf(mname):
    return next(n for n in MAT[mname].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def fcurves_of(idb):
    ad = idb.animation_data
    if not ad or not ad.action: return []
    act = ad.action
    try:
        return list(act.fcurves)
    except AttributeError:
        pass
    try:
        from bpy_extras import anim_utils
        cb = anim_utils.action_get_channelbag_for_slot(act, ad.action_slot)
        return list(cb.fcurves) if cb else []
    except Exception:
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out.extend(cb.fcurves)
        return out

def vis(o, pts, recursive=True):
    """pts: [(time, visible)], first at t=0.  Applies to children too."""
    stack = [o]
    while stack:
        ob = stack.pop()
        for t, on in pts:
            fr = F(t)
            ob.hide_render = not on; ob.hide_viewport = not on
            ob.keyframe_insert('hide_render', frame=fr); ob.keyframe_insert('hide_viewport', frame=fr)
        if recursive: stack.extend(ob.children)

def onoff(intervals, initial=False):
    pts = [(0.0, initial)]
    for a, b in intervals:
        pts += [(a, True), (b, False)]
    return pts

def inside(t, iv): return any(a <= t < b for a, b in iv)

# ---------------- important times ----------------
TAGS = ('hook', 'p1', 'f1', 't1', 'p2', 'f2', 't2', 'p3', 'f3', 't3', 'p4', 'f4', 't4', 'p5', 'f5', 't5', 'payoff', 'cta', 'outro')
T = {tag: start(tag) for tag in TAGS}
END = DUR
t_hindi = W('hook', 'hindi')
t_sagabi = W('p1', 'sa', 2); t_walang = W('p1', 'walang'); t_pero2 = W('p1', 'pero', 2)
t_isda2 = W('p1', 'isda', 2); t_lumot2 = W('p1', 'lumot', 2); t_bact = W('p1', 'bacteria'); t_pagd = W('p1', 'Pagdating')
t_paddle = W('f1', 'paddlewheel'); t_tumat = W('f1', 'Tumatalsik'); t_sumasama = W('f1', 'sumasama'); t_parang1 = W('f1', 'Parang')
t_8400 = W('p2', '8')
t_mula = W('f2', 'mula'); t_umaga = W('f2', 'umaga'); t_saaraw = W('f2', 'Sa'); t_libreng = W('f2', 'Libreng')
t_sulok = W('p3', 'sulok')
t_gitna = W('f3', 'gitna'); t_pinak = W('f3', 'pinakamahabang'); t_nakah = W('f3', 'nakaharap'); t_iikot = W('f3', 'Iikot')
t_dinag = W('p4', 'dinagdagan'); t_kulang = W('p4', 'Kulang')
t_tatlo = W('f4', 'tatlo'); t_tilapia4 = W('f4', 'tilapia'); t_lima = W('f4', 'Lima'); t_sampu = W('f4', 'sampu'); t_malakas = W('f4', 'malakas')
t_brown = W('p5', 'brown')
t_kapag5 = W('f5', 'Kapag'); t_magpasok = W('f5', 'magpasok'); t_huwag = W('f5', 'huwag'); t_at5 = W('f5', 'at')
t_gen = W('f5', 'generator'); t_paand5 = W('f5', 'paanda')
t_oxy = W('payoff', 'oxygen'); t_lagpas = W('payoff', 'lagpas'); t_tatlo_p = W('payoff', 'tatlo'); t_5 = W('payoff', '5')
t_at_p = W('payoff', 'At'); t_2800 = W('payoff', '2'); t_8400b = W('payoff', '8')
t_ito = W('cta', 'ito'); t_sigur = W('cta', 'siguraduhin'); t_naka = W('cta', 'naka'); t_ground = W('cta', 'GROUND')
t_at_c = W('cta', 'at'); t_takip = W('cta', 'takip'); t_dahil = W('cta', 'dahil'); t_dito = W('cta', 'dito'); t_kury = W('cta', 'kuryente')

# x-ray windows (front of the ground cut hidden, pond seen like a glass tank)
XR = [(t_hindi, T['p1']), (t_sagabi, t_pagd), (t_tumat, t_parang1), (t_saaraw, T['p3']), (t_kulang, T['f4'])]

# ---------------- camera ----------------
tgt = bpy.data.objects.new('CamTarget', None); sc.collection.objects.link(tgt)
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam)
sc.camera = cam
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam_d.dof.use_dof = not PREVIEW; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 5.6
cam_d.clip_start = 0.02

SHOTS = []   # (t0, t1, [(t, cam, tgt)], lens, fstop)
def shot(t0, t1, c0, c1, g0, g1, lens=30, fstop=5.6):
    SHOTS.append((t0, t1, [(t0, V(c0), V(g0)), (None, V(c1), V(g1))], lens, fstop))
def shotw(t0, t1, way, lens=30, fstop=5.6):
    """way: [(t, cam, tgt)] - first t = t0; last key lands on the shot's last frame when t is None."""
    SHOTS.append((t0, t1, [(t, V(cl), V(gl)) for t, cl, gl in way], lens, fstop))

AER = SB.AER; CT = SB.CTRL; DOM = SB.DOM
WIDE0 = ((7.0, -17.0, 7.4), (0.0, 1.0, -0.2))
WIDE1 = ((5.6, -14.6, 5.8), (0.0, 1.0, -0.15))
# hook
shot(0.0, t_hindi, WIDE0[0], WIDE1[0], WIDE0[1], WIDE1[1], 26)                                           # 1 dawn wide push-in
shot(t_hindi, T['p1'], (1.1, -2.8, -0.22), (0.8, -2.0, -0.28), (0.3, 1.2, -0.55), (0.3, 1.25, -0.55), 22)    # 2 x-ray under the splash
# p1
shot(T['p1'], t_sagabi, (0.35, -0.6, 0.15), (-0.35, -0.5, 0.14), (-0.3, 0.6, -0.02), (-0.7, 0.65, -0.02), 30, 4.0)  # 3 water surface, gasping
shot(t_sagabi, t_pero2, (1.7, -4.6, 1.9), (0.3, -4.5, 1.85), (0.1, 1.3, -0.75), (0.0, 1.3, -0.75), 22)   # 4 night x-ray truck
shot(t_pero2, t_pagd, (0.5, -3.7, 1.25), (0.35, -2.9, 0.7), (0.1, 1.2, -0.8), (0.1, 1.2, -0.8), 22)      # 5 dots vanish
shot(t_pagd, T['f1'], (2.5, -4.75, 1.15), (2.45, -4.45, 1.08), (2.2, -3.45, 0.98), (2.2, -3.45, 0.98), 40, 2.8)   # 6 DO meter drops
# f1
shot(T['f1'], t_tumat, (2.9, -0.6, 1.5), (1.9, -1.5, 1.05), (0.0, 1.55, 0.35), (0.0, 1.55, 0.3), 30, 4.0)       # 7 aerator lowered
shot(t_tumat, t_parang1, (1.35, -0.95, 0.06), (1.15, -0.7, 0.04), (0.55, 1.3, 0.05), (0.55, 1.35, 0.05), 26)     # 8 slow-mo paddles x-ray
shot(t_parang1, T['p2'], (1.5, -0.5, 0.8), (3.2, -3.0, 1.7), (0.0, 1.5, 0.3), (0.0, 1.5, 0.3), 30)               # 9 pull back (AERATION)
# p2
shot(T['p2'], t_8400, (4.2, 0.4, 2.1), (2.5, 2.45, 1.85), (3.9, 4.6, 2.8), (2.6, 3.5, 1.72), 28)              # 10 noon, pole -> meter
shot(t_8400, T['f2'], (2.4, 1.95, 1.3), (2.45, 2.15, 1.25), (2.6, 3.3, 1.15), (2.6, 3.3, 1.15), 35, 2.8)      # 11 bill
# f2
shot(T['f2'], t_saaraw, (2.48, 2.7, 1.24), (2.52, 2.85, 1.22), (2.6, 3.42, 1.2), (2.6, 3.42, 1.2), 40, 2.8)  # 12 timer dial
shot(t_saaraw, t_libreng, (1.2, -3.9, -0.15), (0.9, -2.9, -0.25), (0.2, 1.2, -0.55), (0.2, 1.2, -0.55), 22)        # 13 x-ray day, algae
shot(t_libreng, T['p3'], (0.85, -2.85, -0.25), (0.8, -2.75, -0.1), (0.2, 1.2, -0.55), (0.2, 1.4, 0.15), 22)          # 14 tilt up (PHOTOSYNTHESIS)
# p3 / f3
shot(T['p3'], T['f3'], (-2.0, 0.0, 13.6), (-1.8, 0.0, 12.6), (0.1, 0.0, 0.0), (0.1, 0.0, 0.0), 30)             # 15 top: aerator in corner
shot(T['f3'], t_iikot, (-1.8, 0.0, 12.6), (-1.75, 0.0, 12.3), (0.1, 0.0, 0.0), (0.1, 0.0, 0.0), 30)             # 16 slides to the middle
shot(t_iikot, T['p4'], (7.0, -9.5, 8.5), (-3.5, -10.5, 8.0), (0.0, 0.0, -0.3), (0.0, 0.0, -0.3), 28)           # 17 orbit (WATER CIRCULATION)
# p4
shot(T['p4'], t_kulang, (2.1, -5.5, 1.3), (1.8, -5.1, 1.2), (0.5, -1.7, 0.15), (0.5, -1.6, 0.1), 30)           # 18 fingerlings poured
shot(t_kulang, T['f4'], (1.0, -2.6, -0.25), (0.8, -2.1, -0.3), (0.3, 1.2, -0.5), (0.3, 1.2, -0.5), 22)         # 19 x-ray, dots gone
# f4
shot(T['f4'], t_lima, (-0.75, -1.0, 4.9), (-0.7, -1.0, 4.5), (0.0, -1.0, -0.05), (0.0, -1.0, -0.05), 30)            # 20 grid 3-4 per m2
shot(t_lima, T['p5'], (-0.7, -1.0, 4.5), (-1.8, 0.0, 12.8), (0.0, -1.0, -0.05), (0.1, 0.0, 0.0), 30)             # 21 zoom out (STOCKING DENSITY)
# p5
shot(T['p5'], T['f5'], (6.8, -12.8, 4.9), (6.2, -12.2, 4.6), (-1.0, 3.0, 0.4), (-1.0, 3.0, 0.4), 26)           # 22 night, brownout
# f5
shot(T['f5'], t_kapag5, (-0.6, -1.4, 0.95), (-0.3, -1.2, 0.85), (-0.4, 0.75, -0.1), (-0.2, 0.75, -0.1), 30)     # 23 flashlight
shot(t_kapag5, t_at5, (-1.5, -5.7, 1.45), (-1.8, -5.3, 1.3), (-2.8, -2.7, 0.3), (-2.8, -2.6, 0.25), 30)        # 24 pump + sack
shotw(t_at5, T['payoff'], [(t_at5, (4.05, 4.15, 0.72), (4.3, 5.0, 0.36)), (t_paand5 - 0.3, (4.1, 4.05, 0.75), (4.3, 5.0, 0.36)),
                           (t_paand5 + 0.7, (4.3, 3.7, 1.25), (0.2, 1.6, 0.35)), (None, (4.6, 3.3, 1.45), (0.2, 1.6, 0.35))], 32)   # 25 generator -> aerator
# payoff
shot(T['payoff'], t_at_p, (2.5, -4.75, 1.15), (2.45, -4.4, 1.07), (2.2, -3.45, 0.98), (2.2, -3.45, 0.98), 40, 2.8)   # 26 DO meter rises
shotw(t_at_p, T['cta'], [(t_at_p, (6.0, -8.5, 3.6), (1.5, 3.0, 0.8)), (t_2800 + 0.4, (4.2, -1.0, 2.4), (2.6, 3.3, 1.1)),
                         (None, (2.4, 2.0, 1.22), (2.6, 3.3, 1.12))], 35, 4.0)                                  # 27 sunrise -> bills
# cta
shot(T['cta'], t_at_c, (2.5, 1.45, 1.15), (2.5, 1.6, 1.05), (2.5, 3.4, 0.75), (2.55, 3.4, 0.5), 28)          # 28a ground rod
shot(t_at_c, t_dahil, (1.65, 0.05, 1.35), (1.45, 0.25, 1.25), (0.0, 1.65, 0.55), (0.0, 1.65, 0.55), 35, 4.0)     # 28b motor cover
shot(t_dahil, T['outro'], (2.42, 2.5, 1.32), (2.47, 2.62, 1.28), (2.65, 3.45, 1.18), (2.65, 3.45, 1.18), 32, 2.8)   # 29 lid + breaker
# outro: ends exactly on the first frame's camera so the video loops
shot(T['outro'], END, WIDE1[0], WIDE0[0], WIDE1[1], WIDE0[1], 26)                                              # 30

PREF.keyframe_new_interpolation_type = 'BEZIER'
for (t0, t1, way, lens, fs) in SHOTS:
    f0, f1 = F(t0), max(F(t0), F(t1) - 1)
    for (t, cl, gl) in way:
        fr = f1 if t is None else max(f0, min(f1, F(t)))
        cam.location = cl; cam.keyframe_insert('location', frame=fr)
        tgt.location = gl; tgt.keyframe_insert('location', frame=fr)
    for fr in (f0, f1):
        cam_d.lens = lens; cam_d.keyframe_insert('lens', frame=fr)
        cam_d.dof.aperture_fstop = fs; cam_d.dof.keyframe_insert('aperture_fstop', frame=fr)
for ob in (cam, tgt, cam_d):
    for fc in fcurves_of(ob):
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'; kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'
# handheld flashlight shot
for ob, amp in ((cam, 0.025), (tgt, 0.04)):
    for fc in fcurves_of(ob):
        if fc.data_path != 'location': continue
        m = fc.modifiers.new('NOISE'); m.scale = 14; m.strength = amp; m.phase = random.uniform(0, 50)
        m.use_restricted_range = True; m.frame_start = F(T['f5']); m.frame_end = F(t_kapag5) - 1; m.blend_in = 3; m.blend_out = 3

# camera fill + flashlight (both ride on the camera)
bpy.ops.object.light_add(type='AREA', location=(0, 0, 0))
fill = bpy.context.object; fill.name = 'CamFill'; fill.parent = cam; fill.location = (0.35, 0.3, 0.0)
fill.data.size = 1.5; fill.data.color = (0.85, 0.9, 1.0); fill.data.energy = 0.0
track(fill.data, 'energy', [(0, 0.0, 'cut'), (T['p1'], 40.0, 'cut'), (t_sagabi, 0.0, 'cut'), (t_pagd, 25.0, 'cut'), (T['f1'], 60.0, 'cut'),
                            (t_tumat, 0.0, 'cut'), (t_parang1, 60.0, 'cut'), (T['p2'], 0.0, 'cut'), (t_kapag5, 80.0, 'cut'),
                            (T['payoff'], 10.0, 'cut'), (t_at_p, 0.0, 'cut')])
bpy.ops.object.light_add(type='SPOT', location=(0, 0, 0))
torch = bpy.context.object; torch.name = 'Flashlight'; torch.parent = cam; torch.location = (0.12, -0.08, 0.0)
torch.data.spot_size = math.radians(30); torch.data.spot_blend = 0.45; torch.data.color = (1.0, 0.93, 0.78)
track(torch.data, 'energy', [(0, 0.0, 'cut'), (T['f5'], 450.0, 'cut'), (t_kapag5, 0.0, 'cut')])

# ---------------- sky / time of day ----------------
bg = S['bg']; sun = S['sun']
R = math.radians
LOOK = {   # sun energy, sun colour, sun rotation, sky colour, sky strength
    'dawn':    (2.4, (1.0, 0.70, 0.48), (R(72), R(8), R(-70)), (0.62, 0.58, 0.72), 0.6),
    'predawn': (0.7, (0.55, 0.68, 1.0), (R(60), R(10), R(-30)), (0.10, 0.15, 0.30), 0.55),
    'night':   (0.35, (0.6, 0.7, 1.0), (R(48), R(12), R(-38)), (0.03, 0.05, 0.12), 0.5),
    'noon':    (4.6, (1.0, 0.96, 0.88), (R(20), R(8), R(-38)), (0.36, 0.62, 0.98), 0.8),
    'day':     (4.2, (1.0, 0.93, 0.80), (R(48), R(12), R(-38)), (0.36, 0.62, 0.98), 0.75),
    'sunrise': (2.8, (1.0, 0.76, 0.52), (R(70), R(6), R(-100)), (0.70, 0.62, 0.66), 0.65),
}
SKY = [(0.0, 'dawn'), (T['p1'], 'predawn'), (t_sagabi, 'night'), (T['f1'], 'predawn'), (t_parang1, 'dawn'), (T['p2'], 'noon'),
       (t_saaraw, 'day'), (T['p5'], 'night'), (T['payoff'], 'sunrise'), (T['cta'], 'day'), (T['outro'], 'dawn')]
for i, (path, owner) in enumerate((('energy', sun.data), ('color', sun.data), ('rotation_euler', sun))):
    track(owner, path, [(t, LOOK[k][i], 'cut') for t, k in SKY])
track(bg.inputs['Color'], 'default_value', [(t, (*LOOK[k][3], 1.0), 'cut') for t, k in SKY])
track(bg.inputs['Strength'], 'default_value', [(t, LOOK[k][4], 'cut') for t, k in SKY])
MOON = [(T['p1'], t_parang1), (T['p5'], T['payoff'])]
vis(S['moon'], onoff(MOON))
track(sock('housewin', 'Lit'), 'default_value', [(0, 0.5, 'cut'), (T['p1'], 1.0, 'cut'), (t_parang1, 0.4, 'cut'), (T['p2'], 0.0, 'cut'),
                                                 (T['p5'], 1.0, 'cut'), (t_brown, 0.0, 'cut'), (T['outro'], 0.5, 'cut')])
track(sock('algae', 'Glow'), 'default_value', [(0, 0.7, 'cut'), (T['p1'], 0.3, 'cut'), (t_sagabi, 0.7, 'cut'), (t_walang, 0.7, 'cut'),
                                               (t_walang + 0.6, 0.0, 'lin'), (T['f1'], 0.1, 'cut'), (t_parang1, 0.6, 'cut'),
                                               (T['p2'], 1.0, 'cut'), (T['p5'], 0.0, 'cut'), (T['payoff'], 0.7, 'cut'),
                                               (T['cta'], 1.0, 'cut'), (T['outro'], 0.7, 'cut')])

# ---------------- x-ray ----------------
SB.set_xray(S, False, 1)
for k in ('o2', 'algae', 'bacteria'): SB.show(S['life'][k], False, 1)
for a, b in XR:
    SB.set_xray(S, True, F(a)); SB.set_xray(S, False, F(b))
    for k in ('o2', 'algae', 'bacteria'):
        SB.show(S['life'][k], True, F(a)); SB.show(S['life'][k], False, F(b))
# O2 dots: share of dots still there
track(sock('o2dot', 'Level'), 'default_value', [
    (0, 0.7, 'cut'), (t_hindi + 0.3, 1.0, 'lin'), (t_sagabi, 0.6, 'cut'), (t_isda2 - 0.1, 0.6, 'lin'), (t_isda2 + 0.4, 0.42, 'lin'),
    (t_lumot2 - 0.1, 0.42, 'lin'), (t_lumot2 + 0.4, 0.26, 'lin'), (t_bact, 0.26, 'lin'), (t_bact + 0.6, 0.1, 'lin'),
    (t_tumat, 0.12, 'cut'), (t_sumasama, 0.12, 'lin'), (t_parang1 - 0.1, 0.85, 'lin'),
    (t_saaraw, 0.3, 'cut'), (W('f2', 'lumot'), 0.3, 'lin'), (T['t2'], 0.85, 'lin'), (T['p3'] - 0.1, 1.0, 'lin'),
    (t_kulang, 0.85, 'cut'), (T['f4'] - 0.2, 0.15, 'lin'), (T['f4'], 1.0, 'cut')])

# ---------------- water / spray / wheels ----------------
wt = sock('water', 'WaveT')
track(wt, 'default_value', [(0, 0.0, 'lin'), (END, END * 0.25, 'lin')])
track(sock('foam', 'T'), 'default_value', [(0, 0.0, 'lin'), (END, END * 0.9, 'lin')])
# see the fish through the water where the shot needs it
track(sock('water', 'Alpha'), 'default_value', [(0, 0.92, 'cut'), (T['p4'], 0.55, 'cut'), (t_kulang, 0.92, 'cut'),
                                                (T['f4'], 0.22, 'cut'), (T['p5'], 0.92, 'cut')])

ON = [(0.0, 1.0, 'cut'), (T['p1'], 0.0, 'cut'), (t_paddle, 1.0, ('ramp', 0.8)), (t_saaraw, 0.0, 'cut'), (T['p3'], 1.0, 'cut'),
      (t_brown, 0.0, ('ramp', 1.2)), (t_paand5, 1.0, ('ramp', 1.0))]
SLOW = (t_tumat, t_parang1)

def pw(events):
    def f(t):
        v = events[0][1]
        for (te, ve, kind) in events[1:]:
            if t < te: break
            if kind == 'cut': v = ve
            else: v = v + (ve - v) * min(1.0, (t - te) / kind[1])
        return v
    return f
on_f = pw(ON)
def speed(t): return on_f(t) * (0.3 if SLOW[0] <= t < SLOW[1] else 1.0)

def integrate(owner, path, rate, index=-1, step=2):
    acc = 0.0; dt = 1.0 / FPS
    for fr in range(1, LAST + 2):
        t = (fr - 1) * dt
        if (fr - 1) % step == 0 or fr == LAST + 1:
            _k(owner, path, fr, acc, index)
        acc += rate * speed(t) * dt

WHEEL_W = -2 * math.pi * 1.5        # rad/s, negative = bottom blades push toward -y
for w in S['aer']['wheels'] + S['aer2']['wheels']:
    integrate(w, 'rotation_euler', WHEEL_W, index=0)
integrate(sock('spray', 'T'), 'default_value', 1.6)
spray_on = []
for (t, v, kind) in ON:
    if kind == 'cut': spray_on.append((t, v, 'cut'))
    else: spray_on += [(t, 1.0 - v, 'cut'), (t + kind[1] * 0.6, v, 'lin')]
track(sock('spray', 'On'), 'default_value', spray_on)
FOAM_OFF = [(T['p1'], t_paddle + 0.4), (t_saaraw, T['p3']), (t_brown + 0.6, t_paand5 + 0.5)]
for f in S['aer']['foams'] + S['aer2']['foams']:
    vis(f, [(0.0, True)] + [p for a, b in FOAM_OFF for p in ((a, False), (b, True))], recursive=False)

# aerator: hidden while the pond has no aerator (p1), lowered in on "paddlewheel", moved to the corner in p3
aer = S['aer']['root']; cable = S['power']['cable']
vis(aer, [(0.0, True), (T['p1'], False), (T['f1'], True)])
vis(cable, [(0.0, True), (T['p1'], False), (T['f1'], True), (T['p3'], False), (t_nakah, True)])
AERC = SB.AER_CORNER
track(aer, 'location', [(0, AER, 'cut'), (T['f1'], AER + V((0, 0, 1.1)), 'cut'), (T['f1'] + 0.25, AER + V((0, 0, 1.1)), 'lin'),
                        (t_paddle, AER, 'lin'), (T['p3'], AERC, 'cut'), (t_gitna, AERC, 'lin'), (t_pinak + 0.8, AER, 'lin')])
track(aer, 'rotation_euler', [(0, (0, 0, 0), 'cut'), (T['p3'], (0, 0, 0.55), 'cut'), (t_nakah, (0, 0, 0.55), 'lin'),
                              (t_nakah + 0.7, (0, 0, 0), 'lin')])
# second aerator for the high-density pond
aer2 = S['aer2']['root']
vis(aer2, onoff([(t_malakas, T['p5'])]))
track(aer2, 'scale', [(0, (1, 1, 1), 'cut'), (t_malakas, (0.05, 0.05, 0.05), 'cut'), (t_malakas + 0.35, (1, 1, 1), 'lin')])
# motor cover drops on in the safety line
hood = SB.cyl('MotorHood', 0.205, 0.5, (0, 0.05, 1.3), SB.M['grey'], verts=24, rot=(math.pi / 2, 0, 0), parent=aer)
vis(hood, onoff([(t_takip - 0.1, T['outro'])]), recursive=False)
track(hood, 'location', [(0, V((0, 0.05, 1.3)), 'cut'), (t_takip, V((0, 0.05, 1.3)), 'lin'), (t_takip + 0.3, V((0, 0.05, 0.62)), 'lin')])

# ---------------- overlays: flow loops, dead zone, grid ----------------
OV = S['ov']
for i, o in enumerate(OV['flow_corner']):
    vis(o, onoff([(t_sulok, T['f3'])]))
    track(o.data, 'bevel_factor_end', [(0, 0.0, 'cut'), (t_sulok + 0.15 * i, 0.0, 'lin'), (t_sulok + 0.9 + 0.15 * i, 1.0, 'lin')])
vis(OV['dead'], onoff([(T['p3'], t_iikot)]))
for i, o in enumerate(OV['flow_full']):
    vis(o, onoff([(t_iikot, T['p4'])]))
    track(o.data, 'bevel_factor_end', [(0, 0.0, 'cut'), (t_iikot + 0.25 * i, 0.0, 'lin'), (t_iikot + 1.3 + 0.25 * i, 1.0, 'lin')])
vis(OV['grid'], onoff([(T['f4'], T['p5'])]))

# ---------------- fish ----------------
L = S['life']
for f in L['fish']:            # idle sway
    f.rotation_mode = 'XYZ'; f.keyframe_insert('rotation_euler', frame=1, index=2)
    fc = next(c for c in fcurves_of(f) if c.data_path == 'rotation_euler' and c.array_index == 2)
    m = fc.modifiers.new('NOISE'); m.scale = 40; m.strength = 0.5; m.phase = random.uniform(0, 99)
vis(L['school'], [(0.0, True), (T['f4'], False), (T['p5'], True)])
# gasping fish: bob at the surface, ripples pulse
PIPE = [(T['p1'], t_sagabi), (T['p3'], T['f3']), (t_kulang, T['f4']), (T['f5'], t_kapag5)]
FAR = {2, 3, 5, 7}             # the ones that sit at the far end in the corner-aerator shot
for i, f in enumerate(L['pipe_fish']):
    iv = [iv for iv in PIPE if iv != (T['p3'], T['f3']) or i in FAR]
    vis(f, onoff(iv))
    rp = O[f'Ripple_{i}']; vis(rp, onoff(iv))
    f.keyframe_insert('location', frame=1, index=2); f.keyframe_insert('rotation_euler', frame=1, index=1)
    for fc in fcurves_of(f):
        if (fc.data_path, fc.array_index) in (('location', 2), ('rotation_euler', 1)):
            m = fc.modifiers.new('NOISE'); m.scale = 7; m.strength = 0.025 if fc.data_path == 'location' else 0.12
            m.phase = random.uniform(0, 99)
    ph = random.randint(0, 17)
    for fr, s in ((1 + ph, 0.55), (19 + ph, 1.35)):
        rp.scale = (s, s, 1); rp.keyframe_insert('scale', frame=fr)
    for fc in fcurves_of(rp):
        fc.modifiers.new('CYCLES')
track(L['piping'], 'location', [(0, V((0, 0, 0.07)), 'cut'), (T['p3'], V((1.0, -2.0, 0.07)), 'cut'), (T['f3'], V((0, 0, 0.07)), 'cut')])
# extra fish after stocking more: visible in the pour + the crowded x-ray (front-of-cut ones hidden in x-ray)
for f in L['extra_fish']:
    vis(f, onoff([(t_dinag, t_kulang if f.location.y < 0.15 else T['f4'])]))

# density fish on the 1 m grid: one merged mesh per row and per wave
src = L['fish_src'].data
def merged_fish(name, places, scale=0.62):
    Vv, Ff, MI = [], [], []
    for (x, y, rz) in places:
        cz, sz = math.cos(rz), math.sin(rz); b = len(Vv)
        for v in src.vertices:
            p = v.co * scale
            Vv.append((x + p.x * cz - p.y * sz, y + p.x * sz + p.y * cz, SB.WZ - 0.055 + p.z))
        for p in src.polygons:
            Ff.append(tuple(b + i for i in p.vertices)); MI.append(p.material_index)
    o = SB.mesh_obj(name, Vv, Ff, [SB.M['fish'], SB.M['fin'], SB.M['eye'], SB.M['eyering']], smooth=True)
    for p, mi in zip(o.data.polygons, MI): p.material_index = mi
    return o
def blocked(x, y):
    a1 = abs(x - AER.x) < 1.65 and abs(y - AER.y) < 0.95
    a2 = abs(x - 2.6) < 1.65 and abs(y - (-SB.PY + 1.4)) < 0.95
    return a1 or a2
rowsA, rowsB = {}, {}
for j in range(-2, 2):
    for i in range(-4, 4):
        nA = random.choice((3, 4)); nT = random.randint(6, 9)
        slots = [(i + 0.2 + 0.3 * a + random.uniform(-0.05, 0.05), j + 0.2 + 0.3 * b + random.uniform(-0.05, 0.05)) for a in range(3) for b in range(3)]
        random.shuffle(slots)
        slots = [s for s in slots if not blocked(*s)]
        for k, (x, y) in enumerate(slots[:nT]):
            (rowsA if k < nA else rowsB).setdefault(j, []).append((x, y, random.uniform(0, 6.28)))
for j in range(-2, 2):
    a = merged_fish(f'DensA_{j}', rowsA.get(j, [])); b = merged_fish(f'DensB_{j}', rowsB.get(j, []))
    ta = t_tatlo + (t_tilapia4 - t_tatlo) * (j + 2) / 3
    tb = t_lima + (t_sampu + 0.3 - t_lima) * (j + 2) / 3
    vis(a, onoff([(ta, T['p5'])])); vis(b, onoff([(tb, T['p5'])]))

# ---------------- pail of fingerlings, feed sack, pump ----------------
P = S['props']
pail = P['pail']; p0 = pail.location.copy()
track(pail, 'location', [(0, p0, 'cut'), (t_dinag - 0.7, p0, 'lin'), (t_dinag - 0.2, p0 + V((0, 0.3, 0.3)), 'lin'), (t_kulang, p0, 'cut')])
track(pail, 'rotation_euler', [(0, (0, 0, 0), 'cut'), (t_dinag - 0.2, (0, 0, 0), 'lin'), (t_dinag + 0.3, (-1.25, 0, 0), 'lin'),
                               (t_kulang, (0, 0, 0), 'cut')])
sack = P['sack']; s0 = sack.location.copy()
track(sack, 'location', [(0, s0, 'cut'), (t_huwag, s0, 'lin'), (t_huwag + 0.6, s0 + V((0.15, -0.55, 0)), 'lin'), (t_at5, s0, 'cut')])
track(sack, 'rotation_euler', [(0, (0, 0, 0), 'cut'), (t_huwag, (0, 0, 0), 'lin'), (t_huwag + 0.6, (0, 0, 0.5), 'lin'), (t_at5, (0, 0, 0), 'cut')])
stream = P['pump_stream']
pm = MAT['spray'].copy(); pm.name = 'spray_pump'; stream.data.materials[0] = pm
pm.node_tree.animation_data_clear()
pm.node_tree.nodes['On'].outputs[0].default_value = 1.0
track(pm.node_tree.nodes['T'].outputs[0], 'default_value', [(0, 0.0, 'lin'), (END, END * 2.2, 'lin')])
vis(stream, onoff([(t_magpasok, t_at5)]))

# ---------------- DO meter ----------------
DOV = P['do_vals']
DO_EV = [(0.0, '5.0'), (t_pagd + 0.38, '4.0'), (W('p1', 'araw', 2), '3.0'), (W('p1', 'halos') - 0.3, '2.0'), (W('p1', 'ubos'), '1.0'),
         (T['f1'], '5.0'), (T['payoff'], '1.0'), (t_oxy, '2.0'), (t_lagpas, '3.0'), (t_tatlo_p, '4.0'), (t_5, '5.0')]
cuts = sorted(set([t for t, _ in DO_EV] + [p for iv in XR for p in iv]))
def do_at(t):
    v = DO_EV[0][1]
    for te, ve in DO_EV:
        if t >= te: v = ve
    return v
for val, obj in DOV.items():
    pts = [(t, (do_at(t) == val) and not inside(t, XR)) for t in cuts]
    vis(obj, pts)

# ---------------- meter disc, timer dial, bills, breaker, lid ----------------
PW = S['power']
disc = PW['meter_disc']; disc.rotation_mode = 'ZYX'
track(disc, 'rotation_euler', [(0, 0.0, 'lin'), (END, -2 * math.pi * 1.3 * END, 'lin')], index=2)
dial = PW['timer_dial']; dial.rotation_mode = 'ZYX'
track(dial, 'rotation_euler', [(0, 0.0, 'cut'), (T['f2'], -1.6, 'cut'), (t_mula, -1.6, 'lin'), (t_umaga, 0.0, 'lin')], index=2)
b84, b28 = PW['Bill8400'], PW['Bill2800']
strike = SB.box('Bill8400Strike', (0.62, 0.004, 0.03), (0, -0.016, 0), SB.M['red'], rot=(0, 0.16, 0), parent=b84)
vis(b84, onoff([(t_8400, T['f2']), (t_at_p, T['cta'])]), recursive=False)
for ch in b84.children:
    if ch != strike: vis(ch, onoff([(t_8400, T['f2']), (t_at_p, T['cta'])]))
vis(strike, onoff([(t_8400b, T['cta'])]), recursive=False)
vis(b28, onoff([(t_2800, T['cta'])]))
track(b84, 'scale', [(0, (1, 1, 1), 'cut'), (t_8400, (0.3, 0.3, 0.3), 'cut'), (t_8400 + 0.5, (1, 1, 1), 'lin')])
track(b84, 'location', [(0, V((0, -0.25, 0.85)), 'cut'), (t_at_p, V((0, -0.25, 1.0)), 'cut')])
track(b28, 'location', [(0, V((0, -0.27, 0.70)), 'cut')])
track(b28, 'scale', [(0, (1, 1, 1), 'cut'), (t_2800, (0.3, 0.3, 0.3), 'cut'), (t_2800 + 0.4, (1, 1, 1), 'lin')])
lever = PW['breaker']; lever.rotation_mode = 'XYZ'
track(lever, 'rotation_euler', [(0, (-0.6, 0, 0), 'cut'), (t_dahil, (0.6, 0, 0), 'cut'), (t_dito, (0.6, 0, 0), 'lin'), (t_dito + 0.08, (-0.6, 0, 0), 'lin')])
tb = O['TimerBox']
piv = SB.empty('TimerLidHinge', (-0.205, -0.098, 0.0), tb)
lid = SB.box('TimerLid', (0.41, 0.012, 0.47), (0.205, 0, 0), SB.M['grey'], parent=piv)
vis(lid, onoff([(t_dahil, T['outro'])]), recursive=False)
track(piv, 'rotation_euler', [(0, (0, 0, -1.75), 'cut'), (t_kury, (0, 0, -1.75), 'lin'), (t_kury + 0.35, (0, 0, 0), 'lin')])

# ---------------- ground rod driven in, see-through dike ----------------
rod = PW['ground_rod']; r0 = rod.location.copy()
track(rod, 'location', [(0, r0, 'cut'), (T['cta'], r0 + V((0, 0, 1.0)), 'cut'), (t_ito, r0 + V((0, 0, 1.0)), 'lin'), (t_ito + 0.12, r0 + V((0, 0, 0.7)), 'lin'),
                        (t_sigur, r0 + V((0, 0, 0.7)), 'lin'), (t_sigur + 0.12, r0 + V((0, 0, 0.4)), 'lin'),
                        (t_naka, r0 + V((0, 0, 0.4)), 'lin'), (t_naka + 0.12, r0 + V((0, 0, 0.15)), 'lin'),
                        (t_ground, r0 + V((0, 0, 0.15)), 'lin'), (t_ground + 0.12, r0, 'lin')])

# ---------------- generator: shake + smoke ----------------
gen = P['generator']; gm = O['GenMesh']
gm.keyframe_insert('location', frame=1)
for fc in fcurves_of(gm):
    if fc.data_path != 'location': continue
    m = fc.modifiers.new('NOISE'); m.scale = 1.5; m.strength = 0.012; m.phase = random.uniform(0, 50)
    m.use_restricted_range = True; m.frame_start = F(t_paand5) - 4; m.frame_end = F(T['payoff']); m.blend_in = 4
smoke_m = SB.mat('smoke', (0.55, 0.55, 0.56), 0.9, alpha=0.55, dithered=True)
for k in range(6):
    s = SB.sphere(f'Smoke_{k}', 0.05, (-0.3, -0.1, 0.42), smoke_m, parent=gen, seg=10)
    vis(s, onoff([(t_paand5, T['payoff'])]), recursive=False)
    off = k * 7
    for fr, z, sc_ in ((1 + off, 0.42, 0.5), (43 + off, 1.25, 2.4)):
        s.location = (-0.3 - 0.1 * (fr > 1 + off), -0.1, z); s.keyframe_insert('location', frame=fr)
        s.scale = (sc_,) * 3; s.keyframe_insert('scale', frame=fr)
    for fc in fcurves_of(s):
        fc.modifiers.new('CYCLES')

# the grass-tuft source mesh sits at the origin (middle of the pond): hide it
O['Tuft'].hide_render = True; O['Tuft'].hide_viewport = True

# ---------------- final interpolation pass ----------------
CAMS = {cam.name, tgt.name}
def anim_ids():
    for coll in (bpy.data.objects, bpy.data.lights, bpy.data.curves, bpy.data.materials):
        for idb in coll: yield idb
    for m in bpy.data.materials:
        if m.node_tree: yield m.node_tree
    for w in bpy.data.worlds:
        if w.node_tree: yield w.node_tree
for idb in anim_ids():
    if getattr(idb, 'name', '') in CAMS and isinstance(idb, bpy.types.Object): continue
    for fc in fcurves_of(idb):
        if fc.data_path.startswith('hide_'):
            for kp in fc.keyframe_points: kp.interpolation = 'CONSTANT'
        elif any(m.type == 'CYCLES' for m in fc.modifiers) and fc.data_path in ('scale',):
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
        else:
            for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'

def save_blend():
    name = 'scene_preview.blend' if PREVIEW else 'scene.blend'
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PROJ, 'out', name))
    print('SAVED', name, 'frames', LAST)

json.dump({'fps': FPS, 'frames': LAST, 'duration': DUR, 'T': T, 'xray': XR}, open(os.path.join(PROJ, 'out', 'timeline.json'), 'w'), indent=1)
if STILLS:
    od = os.path.join(PROJ, 'out', 'stills_preview' if PREVIEW else 'stills')
    os.makedirs(od, exist_ok=True)
    for t in STILLS:
        sc.frame_set(F(t))
        sc.render.filepath = os.path.join(od, f't{t:06.2f}.png')
        _t0 = __import__('time').time()
        bpy.ops.render.render(write_still=True)
        print('STILL', t, 'render_s', round(__import__('time').time() - _t0, 2), flush=True)
    sc.render.filepath = FRAMES_DIR
if '--save' in argv:
    save_blend()
