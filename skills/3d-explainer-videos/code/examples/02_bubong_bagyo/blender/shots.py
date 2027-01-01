"""02 - Bubong: build the set, key every shot to the voice word timings, set up render.
blender -b -y --python shots.py -- <project_dir> [--preview] [--stills t1,t2,...] [--save]
  --preview : 360x640, 8 samples, no depth of field (same timing + camera)
  --stills  : render only these times (seconds) to out/stills[_preview]/
  --save    : save out/scene_preview.blend or out/scene.blend (render it with `blender -b file -a`)"""
import bpy, sys, os, math, json, re, random
sys.path.insert(0, os.path.dirname(__file__))
import importlib, set_build as SB; importlib.reload(SB)
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
PROJ = os.path.abspath(argv[0])
PREVIEW = '--preview' in argv
os.makedirs(os.path.join(PROJ, 'out'), exist_ok=True)
STILLS = [float(x) for x in argv[argv.index('--stills') + 1].split(',')] if '--stills' in argv else None
FPS = 30
WORDS = json.load(open(os.path.join(PROJ, 'audio', 'vo_words.json'), encoding='utf-8'))
DUR = WORDS[-1]['e'] + 0.5
LAST = int(round(DUR * FPS))
random.seed(3)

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
sc.render.filepath = os.path.join(PROJ, 'out', 'frames_preview' if PREVIEW else 'frames', '')

# ---------------- keyframe helpers ----------------
PREF = bpy.context.preferences.edit
def key(owner, path, pts, interp='BEZIER', index=-1):
    """pts: list of (time_s or ('f', frame), value)."""
    PREF.keyframe_new_interpolation_type = interp
    for t, v in pts:
        fr = t[1] if isinstance(t, tuple) else F(t)
        cur = getattr(owner, path)
        if hasattr(cur, '__len__') and not isinstance(v, (int, float, bool)):
            setattr(owner, path, v)
        elif hasattr(cur, '__len__'):
            cur[index] = v
        else:
            setattr(owner, path, v)
        owner.keyframe_insert(path, frame=fr, index=index)
        _set_interp(owner, path, fr, interp, index)

def _set_interp(owner, path, fr, interp, index):
    """the preference is not honoured for every datablock in 5.x: set the new key's interpolation explicitly"""
    try: dp = owner.path_from_id(path)
    except Exception: return
    for fc in fcurves_of(owner.id_data):
        if fc.data_path == dp and (index < 0 or fc.array_index == index):
            for kp in fc.keyframe_points:
                if abs(kp.co[0] - fr) < 0.5: kp.interpolation = interp

def cut(t): return ('f', F(t) - 1)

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
    """pts: [(time, visible)] ; frame 1 state must be given first. Applies to children too."""
    stack = [o]
    while stack:
        ob = stack.pop()
        PREF.keyframe_new_interpolation_type = 'CONSTANT'
        for t, on in pts:
            fr = t[1] if isinstance(t, tuple) else F(t)
            ob.hide_render = not on; ob.hide_viewport = not on
            ob.keyframe_insert('hide_render', frame=fr); ob.keyframe_insert('hide_viewport', frame=fr)
        if recursive: stack.extend(ob.children)

def bsdf(mname):
    return next(n for n in MAT[mname].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def alpha_keys(mnames, pts):
    for m in mnames:
        key(bsdf(m).inputs['Alpha'], 'default_value', pts, 'LINEAR')

def ramp(t0, t1, a, b):
    """value goes a->b between t0 and t1 (2 keys)"""
    return [(t0, a), (t1, b)]

# ---------------- important times ----------------
T = {tag: start(tag) for tag in ('hook', 'p1', 'f1', 't1', 'p2', 'f2', 't2', 'p3', 'f3', 't3', 'p4', 'f4', 't4', 'p5', 'f5', 't5', 'payoff', 'cta', 'outro')}
END = DUR

# ---------------- camera ----------------
tgt = bpy.data.objects.new('CamTarget', None); sc.collection.objects.link(tgt)
cam_d = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam)
sc.camera = cam
c = cam.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
cam_d.dof.use_dof = not PREVIEW; cam_d.dof.focus_object = tgt; cam_d.dof.aperture_fstop = 5.6
cam_d.clip_start = 0.02

def hero_screw_world():
    bpy.context.view_layer.update()
    return O['ScrewHero'].matrix_world.translation.copy()
HS = hero_screw_world()
V = Vector

SHOTS = []   # (t0, t1, cam0, cam1, tgt0, tgt1, lens, fstop)
def shot(t0, t1, c0, c1, g0, g1, lens=30, fstop=5.6):
    SHOTS.append((t0, t1, V(c0), V(c1), V(g0), V(g1), lens, fstop))

# hook
S1 = ((8.6, -12.2, 3.6), (0, 0, 2.3))
shot(0.0, 2.6, S1[0], (7.6, -10.6, 3.4), S1[1], (0, 0, 2.4), 30)
shot(2.6, T['p1'], (6.2, -9.5, 1.0), (4.8, -9.9, 0.95), (0.3, -0.3, 3.0), (0.2, -0.3, 3.1), 28)
# p1
t_hin = W('p1', 'Hinihila')
shot(T['p1'], 8.25, (10.8, -0.4, 3.7), (9.2, -0.4, 3.8), (0, -0.4, 3.4), (0, -0.4, 3.5), 35)
shot(8.25, T['f1'], (2.9, -4.6, 3.5), (2.6, -4.3, 3.45), (1.4, -2.2, 3.1), (1.4, -2.1, 3.15), 35)
# f1
t_dir = W('f1', 'diretso'); t_parang1 = W('f1', 'Parang')
shot(T['f1'], 15.6, HS + V((0.38, -0.14, 0.13)), HS + V((0.30, -0.11, 0.10)), HS, HS + V((0, 0, -0.01)), 50, 11)
shot(15.6, t_parang1, HS + V((0.42, -0.5, 0.22)), HS + V((0.35, -0.42, 0.18)), HS + V((0, 0, -0.05)), HS + V((0, 0, -0.06)), 35, 8)
shot(t_parang1, T['t1'], (-13.0, -2.4, 3.2), (-12.3, -2.3, 3.15), (-6.2, -2.6, 2.5), (-6.2, -2.6, 2.55), 30)
# t1
shot(T['t1'], T['p2'], (7.5, -8.5, 5.0), (7.9, -9.0, 5.2), (0, 0, 3.4), (0, 0, 3.4), 30)
# p2
t_doon = W('p2', 'Doon')
shot(T['p2'], 30.3, (3.5, -7.5, 12.0), (6.5, -5.5, 11.5), (0, 0, 3.2), (0, 0, 3.2), 32)
shot(30.3, T['f2'], (4.7, -4.4, 3.25), (4.4, -4.1, 3.2), (2.9, -2.4, 2.95), (2.9, -2.4, 3.0), 35)
# f2
t_parang2 = W('f2', 'Parang')
shot(T['f2'], t_parang2, (4.2, -5.8, 4.3), (0.0, -6.0, 4.4), (3.0, -2.3, 3.2), (-0.6, -2.3, 3.4), 30)
shot(t_parang2, T['t2'], (7.6, -6.6, 2.0), (7.4, -6.3, 2.0), (5.4, -3.6, 1.9), (5.4, -3.6, 1.9), 35)
# t2
shot(T['t2'], T['p3'], (4.5, -6.8, 11.5), (4.8, -7.0, 11.8), (0, 0, 3.2), (0, 0, 3.2), 32)
# p3
t_bub = W('p3', 'bubunutin'); t_pako = W('p3', 'pako')
shot(T['p3'], 50.2, (2.62, -2.12, 3.66), (2.52, -2.02, 3.63), (2.1, -1.62, 3.42), (2.1, -1.62, 3.42), 35, 8)
shot(50.2, T['f3'], (6.2, -6.8, 4.7), (6.0, -6.5, 4.6), (1.0, -1.2, 3.6), (1.0, -1.2, 3.6), 30)
# f3
t_clip = W('f3', 'clip'); t_bawat3 = W('f3', 'bawat'); t_kung = W('f3', 'Kung'); t_pangk = W('f3', 'pangkahoy')
shot(T['f3'], t_kung, (2.62, -2.0, 3.70), (2.45, -2.15, 3.72), (2.1, -1.62, 3.42), (2.1, -1.62, 3.42), 35, 8)
shot(t_kung, T['t3'], (6.25, -2.25, 0.72), (6.15, -2.15, 0.7), (5.6, -1.2, 0.55), (5.6, -1.2, 0.56), 40, 8)
# t3
shot(T['t3'], T['p4'], (4.6, -4.6, 5.4), (5.4, -5.6, 5.9), (1.0, -1.0, 3.6), (1.0, -1.0, 3.6), 30)
# p4
t_hih = W('p4', 'hihilahin'); t_mula = W('p4', 'mula')
shot(T['p4'], 67.6, (4.5, -6.5, 3.2), (4.2, -6.2, 3.1), (2.1, -2.25, 2.9), (2.1, -2.25, 2.95), 30)
shot(67.6, T['f4'], (2.6, -2.78, 2.38), (2.55, -2.74, 2.4), (2.1, -2.3, 2.85), (2.1, -2.3, 2.85), 24, 6)
# f4
t_strap = W('f4', 'strap'); t_bawat4 = W('f4', 'bawat'); t_pababa = W('f4', 'pababa'); t_ipako = W('f4', 'ipako'); t_ibolt = W('f4', 'ibolt')
shot(T['f4'], t_pababa, (2.52, -2.72, 2.40), (2.48, -2.68, 2.42), (2.1, -2.33, 2.78), (2.1, -2.33, 2.76), 24, 6)
shot(t_pababa, T['t4'], (2.36, -2.78, 2.55), (2.32, -2.68, 2.6), (2.11, -2.35, 2.68), (2.11, -2.35, 2.68), 40, 8)
# t4
shot(T['t4'], T['p5'], (5.5, -6.0, 2.3), (3.0, -6.6, 2.4), (0.8, -2.3, 2.9), (0.6, -2.3, 2.9), 30)
# p5
t_pader = W('p5', 'pader'); t_aang = W('p5', 'aangat')
shot(T['p5'], T['f5'], (7.0, -8.2, 1.4), (6.6, -7.8, 1.4), (0.5, -1.0, 1.6), (0.5, -1.0, 1.6), 28)
# f5 (load path)
t_yero5 = W('f5', 'yero'); t_purlin5 = W('f5', 'purlin'); t_truss5 = W('f5', 'truss'); t_beam5 = W('f5', 'beam')
t_poste5 = W('f5', 'poste'); t_pund = W('f5', 'pundasyon'); t_parang5 = W('f5', 'Parang'); t_pinak = W('f5', 'pinakamahinang')
SHOTS.append((T['f5'], t_parang5, None, None, None, None, 28, 5.6))      # special: keyed below
shot(t_parang5, T['t5'], (-7.1, -6.4, 1.25), (-6.9, -6.2, 1.2), (-5.6, -4.2, 1.15), (-5.6, -4.2, 1.1), 40, 8)
# t5
shot(T['t5'], T['payoff'], (7.5, -9.5, 3.4), (9.0, -11.5, 4.0), (0, 0, 1.8), (0, 0, 1.9), 30)
# payoff
t_kaya_pay = W('payoff', 'Kaya'); t_45 = W('payoff', '45')
shot(T['payoff'], t_kaya_pay, (8.0, -9.0, 3.0), (3.0, -11.0, 3.2), (0, 0, 2.2), (0, 0, 2.3), 30)
shot(t_kaya_pay, T['cta'], (5.2, -4.6, 2.3), (4.7, -4.0, 2.4), (3.3, -1.2, 2.45), (3.3, -1.2, 2.45), 35)
# cta
t_huwag = W('cta', 'huwag')
shot(T['cta'], T['outro'], (5.0, -7.5, 1.8), (5.8, -8.4, 2.1), (1.8, -2.4, 1.9), (1.6, -2.2, 2.0), 30)
# outro: ends exactly on the first frame's camera so the video loops
shot(T['outro'], END, (6.6, -9.4, 3.2), S1[0], (0, 0, 2.4), S1[1], 30)

PREF.keyframe_new_interpolation_type = 'BEZIER'
for (t0, t1, c0, c1, g0, g1, lens, fs) in SHOTS:
    if c0 is None: continue
    for (t, cl, gl) in (((('f', F(t0))), c0, g0), ((('f', max(F(t0), F(t1) - 1))), c1, g1)):
        key(cam, 'location', [(t, cl)])
        key(tgt, 'location', [(t, gl)])
    key(cam_d, 'lens', [(('f', F(t0)), lens), (('f', max(F(t0), F(t1) - 1)), lens)])
    key(cam_d.dof, 'aperture_fstop', [(('f', F(t0)), fs), (('f', max(F(t0), F(t1) - 1)), fs)])
# load path: hold on the roof, then tilt down to the footings word by word
lp = [(T['f5'], (6.2, -7.0, 4.8), (1.6, -1.6, 3.5)), (t_truss5, (6.0, -6.9, 4.2), (1.6, -1.8, 3.1)),
      (t_beam5, (5.9, -6.8, 3.2), (1.4, -2.0, 2.6)), (t_poste5, (5.8, -7.2, 1.8), (1.0, -1.8, 1.0)),
      (t_pund, (5.6, -6.2, 1.6), (2.4, -2.25, -0.3)), (t_parang5 - 0.04, (5.5, -6.1, 1.55), (2.4, -2.25, -0.35))]
for t, cl, gl in lp:
    key(cam, 'location', [(t, V(cl))]); key(tgt, 'location', [(t, V(gl))])
key(cam_d, 'lens', [(T['f5'], 28), (('f', F(t_parang5) - 1), 28)])
key(cam_d.dof, 'aperture_fstop', [(T['f5'], 5.6), (('f', F(t_parang5) - 1), 5.6)])
# hard cuts: constant interpolation on the key pair that spans each cut (1-frame jumps stay crisp)
for ob in (cam, tgt, cam_d):
    for fc in fcurves_of(ob):
        for kp in fc.keyframe_points:
            kp.interpolation = 'BEZIER'; kp.handle_left_type = kp.handle_right_type = 'AUTO_CLAMPED'

# ---------------- weather: wind ribbons, storm light, swaying trees ----------------
STORM = [(2.66, T['p1']), (T['p1'], T['f1']), (T['p2'], T['f2']), (t_parang2, T['t2']), (T['p3'], T['f3']),
         (T['p4'], T['f4']), (T['p5'], T['f5']), (T['payoff'], T['cta'])]
def merged(iv):
    iv = sorted(iv); out = []
    for a, b in iv:
        if out and a <= out[-1][1] + 0.05: out[-1][1] = max(out[-1][1], b)
        else: out.append([a, b])
    return out
STORM = merged(STORM)
RIBBON_ON = [iv for iv in STORM if not (iv[0] >= t_parang2 - 0.01 and iv[1] <= T['t2'] + 0.01)]   # no ribbons on umbrella shot
def onoff(intervals):
    pts = [(('f', 1), False)]
    for a, b in intervals:
        pts += [(a, True), (b, False)]
    return pts

PREF.keyframe_new_interpolation_type = 'LINEAR'
for i, rib in enumerate(S['wind']):
    cu = rib.data; P = 42 + (i % 3) * 6; a = -random.randint(0, P)
    for path, pts in (('bevel_factor_start', [(0, 0.0), (0.35, 0.0), (1.0, 1.0)]),
                      ('bevel_factor_end', [(0, 0.0), (0.65, 1.0), (1.0, 1.0)])):
        for f, v in pts:
            setattr(cu, path, v); cu.keyframe_insert(path, frame=a + int(f * P))
    for fc in fcurves_of(cu):
        fc.modifiers.new('CYCLES')
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    vis(rib, onoff(RIBBON_ON))

sun = S['sun']; bg = S['bg']
calm_c, storm_c = (0.36, 0.62, 0.98, 1), (0.42, 0.50, 0.62, 1)
sun_pts, bg_pts = [(('f', 1), 4.2)], [(('f', 1), calm_c)]
for a, b in STORM:
    sun_pts += [(a - 0.2, 4.2), (a + 0.3, 2.7), (b - 0.3, 2.7), (b, 4.2)]
    bg_pts += [(a - 0.2, calm_c), (a + 0.3, storm_c), (b - 0.3, storm_c), (b, calm_c)]
key(sun.data, 'energy', sun_pts, 'LINEAR')
for t, v in bg_pts: key(bg.inputs['Color'], 'default_value', [(t, v)], 'LINEAR')

def sway(ob, amp, speed):
    ob.rotation_mode = 'XYZ'
    for idx in (0, 1):
        ob.keyframe_insert('rotation_euler', frame=1, index=idx)
        fc = next(c for c in fcurves_of(ob) if c.data_path == 'rotation_euler' and c.array_index == idx)
        ph = random.uniform(0, 100)
        for (t0, t1) in STORM:                    # one noise modifier per storm window (influence is not animatable)
            m = fc.modifiers.new('NOISE'); m.scale = speed; m.strength = amp; m.phase = ph
            m.use_restricted_range = True
            m.frame_start = F(t0); m.frame_end = F(t1); m.blend_in = 12; m.blend_out = 9
for co in S['cocos']:
    cr = next(ch for ch in co.children if ch.name.startswith('CocoCrown'))
    sway(cr, 0.35, 9)
for bt in S['trees']:
    sway(bt, 0.12, 7)

# ---------------- heat overlay ----------------
fade = MAT['heat'].node_tree.nodes['Fade'].outputs[0]
key(fade, 'default_value', [(('f', 1), 0.0), (W('p2', 'bibigay') - 0.3, 0.0), (W('p2', 'bibigay') + 0.2, 1.0), (30.3 - 0.04, 1.0),
                            (30.3, 0.0), (T['t2'] - 0.04, 0.0), (T['t2'], 1.0), (T['p3'] - 0.04, 1.0), (T['p3'], 0.0)], 'LINEAR')
for h in S['heat']:
    vis(h, [(('f', 1), False), (T['p2'], True), (30.3, False), (T['t2'], True), (T['p3'], False)])

# ---------------- see-through (x-ray) windows ----------------
roof_m = ['roof', 'cap']; wall_m = ['wall', 'trim', 'door', 'glass']
XR = []   # (t0, t1, roof_alpha, wall_alpha)
XR.append((15.6, t_parang1, 0.30, 1.0))
XR.append((T['t3'], T['p4'], 0.15, 1.0))
XR.append((T['p4'], T['f4'], 0.35, 1.0))
XR.append((T['t4'], T['p5'], 0.30, 1.0))
XR.append((T['f5'], t_parang5, 0.12, 0.15))
XR.append((T['t5'], T['payoff'], 0.12, 0.15))
def xr_keys(idx):
    pts = [(('f', 1), 1.0)]; prev_b = None
    for a, b, ra, wa in sorted(XR):
        v = (ra, wa)[idx]
        if prev_b is None or F(a) != F(prev_b):
            pts.append((('f', F(a) - 1), 1.0))
        pts += [(a, v), (('f', F(b) - 1), v)]
        pts.append((b, 1.0)); prev_b = b
    return pts
PREF.keyframe_new_interpolation_type = 'CONSTANT'
for m in roof_m:
    for t, v in xr_keys(0): key(bsdf(m).inputs['Alpha'], 'default_value', [(t, v)], 'CONSTANT')
for m in wall_m:
    for t, v in xr_keys(1): key(bsdf(m).inputs['Alpha'], 'default_value', [(t, v)], 'CONSTANT')
# ground + soil block only for the load path
gx = MAT['soil'].node_tree.nodes['Xray'].outputs[0]
for t, v in ((('f', 1), 1.0), (T['f5'], 0.0), (t_parang5, 1.0), (T['t5'], 0.0), (T['payoff'], 1.0)):
    key(gx, 'default_value', [(t, v)], 'CONSTANT')
for t, v in ((('f', 1), 1.0), (T['f5'], 0.3), (t_parang5, 1.0), (T['t5'], 0.3), (T['payoff'], 1.0)):
    key(bsdf('concrete').inputs['Alpha'], 'default_value', [(t, v)], 'CONSTANT')
vis(O['SoilXray'], [(('f', 1), False), (T['f5'], True), (t_parang5, False), (T['t5'], True), (T['payoff'], False)])

# ---------------- glow copies for the load path ----------------
def glow_copy(ob, name):
    g = ob.copy(); g.name = name; sc.collection.objects.link(g)
    for slot in g.material_slots:
        slot.link = 'OBJECT'; slot.material = MAT['glow']
    dm = g.modifiers.new('grow', 'DISPLACE'); dm.strength = 0.008; dm.mid_level = 0.0   # sits just outside the original
    return g
hero_sheets = [S['sheets'][('front', i)]['sheet'] for i in (5, 6, 7)]
G = {
    'yero': [glow_copy(s, s.name + '_glow') for s in hero_sheets],
    'purlin': [glow_copy(S['purlins'][('front', 2)], 'PurlinGlow')],
    'truss': [glow_copy(S['trusses'][SB.HERO_TRUSS_X], 'TrussGlow')],
    'beam': [glow_copy(S['house']['beam'], 'BeamGlow')],
    'poste': [glow_copy(S['house']['columns'], 'ColumnsGlow')],
    'pund': [glow_copy(S['house']['footings'], 'FootingsGlow')],
}
glow_on = {'yero': t_yero5, 'purlin': t_purlin5, 'truss': t_truss5, 'beam': t_beam5, 'poste': t_poste5, 'pund': t_pund}
for k, objs in G.items():
    for g in objs:
        vis(g, [(('f', 1), False), (glow_on[k], True), (t_parang5, False), (T['t5'], True), (T['payoff'], False)], recursive=False)
# f1: the purlin under the hero screw glows on "diretso sa purlin"
pg = glow_copy(S['purlins'][('front', 2)], 'PurlinGlowF1')
vis(pg, [(('f', 1), False), (t_dir, True), (t_parang1, False)], recursive=False)

# ---------------- arrows (uplift) ----------------
def arrow(name, loc, length=0.8, r=0.05, parent=None):
    root = SB.empty(name, loc, parent)
    SB.cyl(name + '_shaft', r * 0.45, length * 0.65, (0, 0, 0), SB.M['alert'], verts=12, parent=root, base=True)
    SB.cyl(name + '_head', r * 1.4, length * 0.35, (0, 0, length * 0.65), SB.M['alert'], verts=16, r2=0.0, parent=root, base=True)
    return root
roof_arrows = [arrow(f'UpArrow_{i}', (x, y, SB.roof_top(x, y) + 0.25)) for i, (x, y) in enumerate([(-1.6, -1.2), (0.3, -0.8), (1.6, -1.6), (-0.4, 0.9)])]
hero_piv = S['sheets'][SB.HERO]['pivot']
hero_arrow = arrow('UpArrowHero', (1.5, -2.0, SB.roof_top(1.5, -2.0) + 0.22), 0.55, 0.04)
wing_arrows = [arrow(f'WingArrow_{i}', (x, -3.4, 2.55), 0.7, 0.05) for i, x in enumerate((-7.1, -5.7))]
for ar in roof_arrows:
    vis(ar, onoff([(t_hin, T['f1']), (W('f1', 'hangin'), T['p2'])]))
    key(ar, 'scale', [(('f', 1), (1, 1, 1))])
vis(hero_arrow, onoff([(t_hin, T['f1'])]))
for ar in wing_arrows:
    vis(ar, onoff([(W('f1', 'hangin'), T['t1'])]))

# ---------------- props ----------------
P_ = S['props']
wing = P_['wing']
vis(wing, onoff([(t_parang1, T['t1'])]))
key(wing, 'location', [(('f', 1), wing.location.copy()), (W('f1', 'umaangat') - 0.1, wing.location.copy()),
                       (W('f1', 'umaangat') + 0.7, wing.location + V((0, 0, 0.45)))])
umb = P_['umbrella']; can = O['UmbCanopy']
vis(umb, onoff([(t_parang2, T['t2'])]))
t_flip = W('f2', 'bumabaliktad')
key(can, 'scale', [(('f', 1), (1, 1, 1)), (t_flip - 0.05, (1, 1, 1)), (t_flip + 0.35, (1.15, 1.15, -1.0))])
key(can, 'location', [(('f', 1), can.location.copy()), (t_flip - 0.05, can.location.copy()), (t_flip + 0.35, can.location + V((0, 0, 0.3)))])
key(umb, 'rotation_euler', [(('f', 1), (0, 0, 0)), (t_flip - 0.05, (0, 0, 0)), (t_flip + 0.4, (0.25, 0, 0))])

chain = P_['chain']
vis(chain, onoff([(t_parang5, T['t5'])]))
for j in range(6, 9):
    lk = O[f'ChainLink_{j}']
    key(lk, 'location', [(('f', 1), lk.location.copy()), (t_pinak + 0.25, lk.location.copy()),
                         (t_pinak + 0.85, lk.location + V((0.05 * (j - 6), 0, -1.6)))], 'LINEAR')
wk = O['ChainLink_5']
key(wk, 'scale', [(('f', 1), (1, 1, 1.45)), (t_pinak + 0.2, (1, 1, 1.45)), (t_pinak + 0.3, (1.25, 1, 1.9))])

lad = P_['ladder']
vis(lad, onoff([(T['cta'], T['outro'])]))
key(lad, 'location', [(('f', 1), (0, 0, 0)), (t_huwag, (0, 0, 0)), (t_huwag + 1.2, (0.9, -1.6, 0))])

dim = P_['dim45']
vis(dim, onoff([(t_45, T['cta'])]))

cmp_ = P_['compare']
vis(cmp_, onoff([(t_kung, T['t3'])]))
ms = O['MetalScrew']; ws = O['WoodScrew']
key(ms, 'location', [(('f', 1), ms.location.copy()), (W('f3', 'kahoy') - 0.1, ms.location.copy()),
                     (W('f3', 'kahoy') + 0.9, ms.location + V((0, 0, 0.22)))])
key(ms, 'rotation_euler', [(('f', 1), (0, 0, 0)), (W('f3', 'kahoy') + 0.3, (0, 0.15, 0)), (W('f3', 'kahoy') + 0.9, (0, -0.1, 0))])

# ---------------- roof sheets: nails, screws, flapping ----------------
def flap(piv, t0, t1, lo, hi, step=4):
    pts = [(('f', F(t0) - 1), 0.0)]
    f = F(t0)
    while f < F(t1) - 1:
        pts.append((('f', f), -math.radians(random.uniform(lo, hi))))
        f += step + random.randint(0, 2)
    pts.append((('f', F(t1) - 1), -math.radians(lo * 0.5)))
    pts.append((('f', F(t1)), 0.0))
    for t, v in pts: key(piv, 'rotation_euler', [(t, v)], 'BEZIER', index=0)

hero = S['sheets'][SB.HERO]
# p1: hero sheet has nails only, lifts on "Hinihila"
for nb in (5, 6, 7):
    sh = S['sheets'][('front', nb)]
    vis(sh['nails'], [(('f', 1), False), (8.25, True), (T['f1'], False)])
    vis(sh['field'], [(('f', 1), True), (8.25, False), (T['f1'], True)])
flap(hero['pivot'], t_hin, T['f1'], 6, 16)
# edge-zone screws are added in f2 (sheet by sheet along the eave)
pop0, pop1 = W('f2', 'Mas'), W('f2', 'purlin')
order = [('front', i) for i in range(9)]
for (k, i), sh in S['sheets'].items():
    if sh['edge'] is None: continue
    if (k, i) in order:
        tpop = pop0 + (pop1 - pop0) * order.index((k, i)) / 8
    else:
        tpop = pop1
    vis(sh['edge'], [(('f', 1), False), (tpop, True)])
# p2: the eave corner sheet flaps (screws ride along)
flap(S['sheets'][('front', 8)]['pivot'], t_doon, T['f2'], 4, 12)
# f1: hero screw drives in
hsr = O['ScrewHero']; hsr.rotation_mode = 'ZYX'
base = hsr.location.copy()
nrm = V((0, -math.sin(SB.PITCH), math.cos(SB.PITCH)))
t_tur = W('f1', 'turnilyong'); t_wash = W('f1', 'washer')
key(hsr, 'location', [(('f', 1), base + nrm * 0.12), (t_tur, base + nrm * 0.12), (t_wash + 0.4, base)])
key(hsr, 'rotation_euler', [(('f', 1), (SB.PITCH, 0, 0)), (t_tur, (SB.PITCH, 0, 0)), (t_wash + 0.4, (SB.PITCH, 0, math.radians(1440)))])
vis(hsr, [(('f', 1), False), (T['f1'], True)])

# cutaway for the p3 / f3 junction close-ups: hide front sheets 4..8 (and their screws), keep nails hidden
CUT = [(T['p3'], 50.2), (T['f3'], t_kung)]
for i in range(4, 9):
    sh = S['sheets'][('front', i)]
    parts = [sh['sheet'], sh['field'], sh['edge']] + ([O['ScrewHero']] + list(O['ScrewHero'].children) if ('front', i) == SB.HERO else [])
    for ob in parts:
        if ob is None: continue
        pts = [(('f', 1), True)] if ob.name != 'ScrewHero' and not ob.name.startswith('ScrewHeroMesh') else [(('f', 1), False), (T['f1'], True)]
        if ob.name.startswith('ScrewsEdge'):
            continue
        pts += [(a, False) for a, b in CUT] + [(b, True) for a, b in CUT]
        pts.sort(key=lambda p: p[0][1] if isinstance(p[0], tuple) else F(p[0]))
        vis(ob, pts, recursive=False)
    if sh['edge'] is not None:
        tp = pop0 + (pop1 - pop0) * i / 8
        vis(sh['edge'], [(('f', 1), False), (tp, True)] + [(a, False) for a, b in CUT] + [(b, True) for a, b in CUT], recursive=False)

# ---------------- p3 / f3: purlin pulls up with the front sheets, then clips ----------------
front_lift = SB.empty('FrontLift', (0, 0, 0), S['roof_rig'])
for (k, i), sh in S['sheets'].items():
    if k == 'front': sh['pivot'].parent = front_lift
for (k, i), p in S['purlins'].items():
    if k == 'front': p.parent = front_lift
up = V((0, -math.sin(SB.PITCH), math.cos(SB.PITCH)))
lift_pts = [(('f', 1), V((0, 0, 0))), (t_bub - 0.1, V((0, 0, 0)))]
f = F(t_bub)
while f < F(T['f3']) - 2:
    a = random.uniform(0.10, 0.20)
    lift_pts.append((('f', f), up * a)); f += 4
lift_pts += [(('f', F(T['f3']) - 1), up * 0.12), (('f', F(T['f3'])), V((0, 0, 0)))]
for t, v in lift_pts: key(front_lift, 'location', [(t, v)])
# lone nail between purlin and truss at the hero junction (glows red in p3)
d2 = SB.purlin_rows('front')[2]
nail = SB.cyl('LoneNail', 0.010, 0.17, (SB.HERO_TRUSS_X, -d2, SB.P('front', d2) + 0.02), SB.M['alert'], verts=10, rot=(SB.PITCH, 0, 0))
nail.parent = front_lift
vis(nail, [(('f', 1), False), (T['p3'], True), (T['f3'], False)])
for k, cobj in S['clips'].items():
    vis(cobj, [(('f', 1), False), (t_bawat3, True)])
ch = S['clip_hero']
vis(ch, [(('f', 1), False), (T['f3'], True)])
key(ch, 'location', [(('f', 1), V((0, 0, 0.35))), (t_clip - 0.4, V((0, 0, 0.35))), (t_clip + 0.15, V((0, 0, 0)))])

# ---------------- p4 / f4: truss lifts off the wall, then straps ----------------
rr = S['roof_rig']
rl = [(('f', 1), V((0, 0, 0))), (t_hih - 0.1, V((0, 0, 0)))]
f = F(t_hih)
while f < F(T['f4']) - 2:
    rl.append((('f', f), V((0, 0, random.uniform(0.08, 0.16))))); f += 5
rl += [(('f', F(T['f4']) - 1), V((0, 0, 0.12))), (('f', F(T['f4'])), V((0, 0, 0)))]
for t, v in rl: key(rr, 'location', [(t, v)])
gap = SB.box('GapLine', (SB.W + 0.3, 0.03, 0.025), (0, -SB.DP / 2 - 0.115, SB.ZW + 0.015), SB.M['alert'])
vis(gap, [(('f', 1), False), (t_mula, True), (T['f4'], False)])
for (side, x), st in S['straps'].items():
    if side == 'F' and abs(x - SB.HERO_TRUSS_X) < 1e-6:
        vis(st, [(('f', 1), False), (t_strap - 0.3, True)])
        key(st, 'location', [(('f', 1), V((0, 0, 0.3))), (t_strap - 0.3, V((0, 0, 0.3))), (t_strap + 0.25, V((0, 0, 0)))])
    else:
        vis(st, [(('f', 1), False), (t_bawat4, True)])
# nails + bolt driven into the hero strap's beam face
hx, hy = SB.HERO_TRUSS_X + 0.012, -SB.DP / 2 - 0.1015
for j, (z, tt) in enumerate(((SB.ZW - 0.06, t_ipako), (SB.ZW - 0.16, t_ipako + 0.25), (SB.ZW - 0.26, t_ibolt))):
    bolt = (j == 2)
    nobj = SB.cyl(f'StrapFix_{j}', 0.008 if bolt else 0.0065, 0.008, (hx, hy - 0.004, z), SB.M['galv'] if bolt else SB.M['nail'],
                  verts=6 if bolt else 10, rot=(math.pi / 2, 0, 0))
    vis(nobj, [(('f', 1), False), (t_pababa, True)])
    key(nobj, 'location', [(('f', 1), V((hx, hy - 0.07, z))), (tt - 0.15, V((hx, hy - 0.07, z))), (tt + 0.15, V((hx, hy - 0.004, z)))])
    if bolt:
        key(nobj, 'rotation_euler', [(('f', 1), (math.pi / 2, 0, 0)), (tt, (math.pi / 2, 0, 0)), (tt + 0.4, (math.pi / 2, 0, math.radians(270)))])
# fill light under the eave for the strap close-ups
bpy.ops.object.light_add(type='AREA', location=(2.7, -3.2, 2.1))
fl = bpy.context.object; fl.name = 'StrapFill'; fl.data.size = 1.2; fl.data.color = (1.0, 0.95, 0.88)
fl.rotation_euler = (math.radians(65), 0, math.radians(25))
key(fl.data, 'energy', [(('f', 1), 0.0), (('f', F(T['p4']) - 1), 0.0), (T['p4'], 12.0), (('f', F(T['t4']) - 1), 12.0), (T['t4'], 0.0)], 'CONSTANT')

# ---------------- p5: the whole house lifts off the slab ----------------
hr = S['house_rig']
hl = [(('f', 1), V((0, 0, 0))), (t_pader - 0.05, V((0, 0, 0)))]
f = F(t_pader)
while f < F(T['f5']) - 2:
    hl.append((('f', f), V((0, 0, random.uniform(0.05, 0.12))))); f += 5
hl += [(('f', F(T['f5']) - 1), V((0, 0, 0.08))), (('f', F(T['f5'])), V((0, 0, 0)))]
for t, v in hl: key(hr, 'location', [(t, v)])
crack = SB.Boxes()
for (x, y, sx, sy) in ((0, -SB.DP / 2 - 0.09, SB.W + 0.2, 0.02), (0, SB.DP / 2 + 0.09, SB.W + 0.2, 0.02),
                       (-SB.W / 2 - 0.09, 0, 0.02, SB.DP + 0.2), (SB.W / 2 + 0.09, 0, 0.02, SB.DP + 0.2)):
    crack.add((x, y, SB.BASE + 0.012), (sx, sy, 0.02))
cr = crack.build('BaseCrack', [SB.M['alert']])
vis(cr, [(('f', 1), False), (t_aang - 0.3, True), (T['f5'], False)])

# ---------------- objects that only clutter some shots ----------------
# hide the far-away props' x-ray soil etc. handled above; keep fence sign always.

def save_blend():
    name = 'scene_preview.blend' if PREVIEW else 'scene.blend'
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(PROJ, 'out', name))
    print('SAVED', name, 'frames', LAST)

json.dump({'fps': FPS, 'frames': LAST, 'duration': DUR, 'T': T}, open(os.path.join(PROJ, 'out', 'timeline.json'), 'w'), indent=1)
if STILLS:
    od = os.path.join(PROJ, 'out', 'stills_preview' if PREVIEW else 'stills')
    os.makedirs(od, exist_ok=True)
    for t in STILLS:
        sc.frame_set(F(t))
        sc.render.filepath = os.path.join(od, f't{t:06.2f}.png')
        _t0 = __import__('time').time()
        bpy.ops.render.render(write_still=True)
        print('STILL', t, 'render_s', round(__import__('time').time() - _t0, 2), flush=True)
    sc.render.filepath = os.path.join(PROJ, 'out', 'frames_preview' if PREVIEW else 'frames', '')
if '--save' in argv:
    save_blend()

if '--debug' in argv:
    for t in (80.0, 92.8, 98.5):
        sc.frame_set(F(t))
        print('DBG', t, 'xray', round(gx.default_value, 3), 'concrete', round(bsdf('concrete').inputs['Alpha'].default_value, 3),
              'wall', round(bsdf('wall').inputs['Alpha'].default_value, 3), 'colglow hide', O['ColumnsGlow'].hide_render,
              'soilx hide', O['SoilXray'].hide_render)
    for k in ('soil', 'concrete'):
        ad = MAT[k].node_tree.animation_data
        print('DBG anim', k, ad.action.name if ad and ad.action else None, [fc.data_path for fc in fcurves_of(MAT[k].node_tree)])
