"""02 - Bubong na Hindi Tinatangay ng Bagyo.
Builds the whole set from code: tropical yard, a small CHB house with a red corrugated-GI hip roof,
and every roof part the story needs (sheets, screws, purlins, step-down trusses, clips, hurricane straps,
ring beam, columns, footings), plus wind ribbons, an edge-zone heat overlay and the simile props.
No downloaded assets. Brand on props: the channel name (BRAND) (strap stamp + fence sign).

Hierarchy (all rigs sit at the origin with identity transforms, so children keep world positions):
  HouseRig  -> walls, ring beam, columns, door/window, RoofRig
  RoofRig   -> trusses, hip rafters, purlins, clips, sheet pivots (-> sheets, screws, nails), caps, straps' upper part
Shots lift RoofRig (p4) or HouseRig (p5) and pivot single sheets (p1, p2)."""
import bpy, math, random
from mathutils import Vector, Matrix

D = bpy.data
BRAND = '@YourChannel'     # <- your channel name; it is printed on props (never a floating watermark)
FONT = next((p for p in (r"C:/Windows/Fonts/seguibl.ttf", r"C:/Windows/Fonts/ariblk.ttf",
                         "/System/Library/Fonts/Supplemental/Arial Black.ttf", "/Library/Fonts/Arial Black.ttf",
                         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf") if __import__('os').path.exists(p)), None)
random.seed(11)

# ---------------- house + roof dimensions (metres, Z up, camera looks toward +Y) ----------------
W, DP = 6.0, 4.5              # wall-line footprint (x by y)
BASE = 0.25                   # floor slab top
ZW = 2.85                     # top of ring beam = truss seat
BEAM_H = 0.2
PITCH = math.radians(35)
T = math.tan(PITCH)
COSP = math.cos(PITCH)
OV = 0.45                     # horizontal overhang (script: max 45 cm)
HEEL = 0.12                   # top-chord top surface above ZW at the wall line
PD = 0.075                    # purlin depth
LAM, AMP = 0.10, 0.014        # corrugation pitch and depth
CH = 0.10                     # chord depth
TRUSS_X = [-2.7, -2.1, -1.5, -0.9, -0.3, 0.3, 0.9, 1.5, 2.1, 2.7]
HERO_TRUSS_X = 2.1

# roof planes: name -> (rz, h = wall-line distance, d_ridge, c so that |t| <= d + c)
PLANES = {
    'front': (0.0, DP / 2, 0.0, (W - DP) / 2),
    'right': (math.pi / 2, W / 2, (W - DP) / 2, (DP - W) / 2),
    'back': (math.pi, DP / 2, 0.0, (W - DP) / 2),
    'left': (-math.pi / 2, W / 2, (W - DP) / 2, (DP - W) / 2),
}
N_SHEETS = {'front': 9, 'back': 9, 'right': 7, 'left': 7}
HERO = ('front', 6)           # sheet used for close-ups (front plane, right of centre, clear of the hip cap)
EDGE_SHEETS = [('front', 8), ('front', 7)]


def P(k, d):
    """Top surface of truss chords / rafters for plane k at outward distance d."""
    return ZW + HEEL + (PLANES[k][1] - d) * T

def S(k, d):
    """Underside of the roof sheet (on top of the purlins)."""
    return P(k, d) + PD / COSP + 0.004

def lim(k, d):
    return d + PLANES[k][3]

def pw(k, t, d):
    """plane coords (t along eave, d outward) -> world (x, y)"""
    rz = PLANES[k][0]
    c, s = math.cos(rz), math.sin(rz)
    x, y = t, -d
    return (x * c - y * s, x * s + y * c)


# ---------------- materials ----------------
def _bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')

def mat(name, color, rough=0.6, metal=0.0, alpha=1.0, emit=None, emit_k=0.0, blended=False, dithered=False):
    m = D.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    b = _bsdf(m)
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    if blended or dithered or alpha < 1:
        try: m.surface_render_method = 'BLENDED' if blended else 'DITHERED'
        except Exception: pass
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_k
    m.diffuse_color = (*color, 1)
    return m

def noisy(m, c2, scale=8.0, detail=4.0):
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = b.inputs['Base Color'].default_value[:]
    ramp.color_ramp.elements[1].color = (*c2, 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.7
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m

M = {}
def build_materials():
    M['soil'] = noisy(mat('soil', (0.36, 0.22, 0.12), 0.95, dithered=True), (0.27, 0.16, 0.08), 3.0)
    M['soil_x'] = mat('soil_x', (0.33, 0.20, 0.11), 0.95, alpha=0.30, blended=True)
    M['grass'] = noisy(mat('grass', (0.22, 0.45, 0.10), 0.9), (0.30, 0.55, 0.14), 2.0)
    M['leaf'] = mat('leaf', (0.18, 0.52, 0.10), 0.7)
    M['leaf2'] = mat('leaf2', (0.28, 0.60, 0.14), 0.7)
    M['leaf_far'] = mat('leaf_far', (0.34, 0.52, 0.36), 0.9)
    M['trunk'] = noisy(mat('trunk', (0.42, 0.34, 0.22), 0.9), (0.32, 0.25, 0.16), 6.0)
    M['banana_trunk'] = mat('banana_trunk', (0.42, 0.55, 0.20), 0.8)
    M['fence'] = noisy(mat('fence', (0.50, 0.26, 0.14), 0.8), (0.40, 0.19, 0.10), 12.0)
    M['lumber'] = noisy(mat('lumber', (0.78, 0.58, 0.34), 0.75), (0.66, 0.46, 0.25), 14.0)   # trusses, purlins
    M['wall'] = noisy(mat('wall', (0.92, 0.85, 0.66), 0.9, dithered=True), (0.86, 0.78, 0.58), 20.0)
    M['trim'] = mat('trim', (0.96, 0.95, 0.90), 0.6, dithered=True)
    M['roof'] = mat('roof', (0.66, 0.13, 0.08), 0.42, 0.35, dithered=True)
    M['cap'] = mat('cap', (0.52, 0.10, 0.06), 0.45, 0.35, dithered=True)
    M['door'] = noisy(mat('door', (0.45, 0.22, 0.10), 0.6, dithered=True), (0.36, 0.17, 0.08), 15.0)
    M['glass'] = mat('glass', (0.10, 0.16, 0.20), 0.15, dithered=True)
    M['steel'] = mat('steel', (0.20, 0.22, 0.24), 0.45, 0.6)
    M['galv'] = mat('galv', (0.78, 0.80, 0.82), 0.32, 1.0)                     # straps, clips, screw heads
    M['epdm'] = mat('epdm', (0.03, 0.03, 0.03), 0.7)
    M['nail'] = mat('nail', (0.45, 0.45, 0.47), 0.4, 1.0)
    M['concrete'] = noisy(mat('concrete', (0.66, 0.65, 0.62), 0.95, dithered=True), (0.56, 0.55, 0.52), 14.0)
    M['rebar'] = mat('rebar', (0.42, 0.22, 0.12), 0.6, 0.6)
    M['white'] = mat('white', (0.95, 0.95, 0.95), 0.5)
    M['sign'] = mat('sign', (0.98, 0.96, 0.90), 0.6)
    M['brand'] = mat('brand', (0.08, 0.10, 0.12), 0.5)
    M['stamp'] = mat('stamp', (0.10, 0.12, 0.16), 0.6)
    M['hill'] = mat('hill', (0.46, 0.60, 0.52), 1.0)
    M['hill2'] = mat('hill2', (0.58, 0.69, 0.66), 1.0)
    M['pot'] = mat('pot', (0.80, 0.32, 0.16), 0.5)
    M['flower'] = mat('flower', (0.98, 0.55, 0.08), 0.4)
    M['dim'] = mat('dim', (1.0, 0.80, 0.10), 0.4, emit=(1.0, 0.72, 0.05), emit_k=1.5)
    M['alert'] = mat('alert', (1.0, 0.12, 0.06), 0.4, emit=(1.0, 0.08, 0.03), emit_k=2.0)
    M['glow'] = mat('glow', (0.15, 0.65, 1.0), 0.3, emit=(0.15, 0.70, 1.0), emit_k=1.0)       # load-path highlight
    M['wind'] = mat('wind', (1, 1, 1), 0.5, alpha=0.55, emit=(0.9, 0.97, 1.0), emit_k=1.2, blended=True)
    M['wing'] = mat('wing', (0.90, 0.92, 0.95), 0.3, 0.3)
    M['umbrella'] = mat('umbrella', (0.10, 0.35, 0.85), 0.5)
    M['chain'] = mat('chain', (0.55, 0.56, 0.58), 0.35, 1.0)
    M['ladder'] = mat('ladder', (0.85, 0.75, 0.20), 0.5, 0.6)
    M['heat'] = heat_material()


def heat_material():
    """Edge-zone overlay: colour from the 'heat' attribute (blue centre -> red edges), alpha * node 'Fade'."""
    m = D.materials.new('heat')
    m.use_nodes = True
    nt = m.node_tree; b = _bsdf(m)
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'heat'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    el = ramp.color_ramp.elements
    el[0].position = 0.0; el[0].color = (0.05, 0.62, 0.55, 1)
    el[1].position = 1.0; el[1].color = (1.0, 0.05, 0.02, 1)
    mid = el.new(0.55); mid.color = (1.0, 0.75, 0.05, 1)
    nt.links.new(at.outputs['Fac'], ramp.inputs['Fac'])
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    nt.links.new(ramp.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = 1.6
    fade = nt.nodes.new('ShaderNodeValue'); fade.name = 'Fade'; fade.label = 'Fade'
    fade.outputs[0].default_value = 0.0
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY_ADD'
    mul.inputs[1].default_value = 0.0; mul.inputs[2].default_value = 0.88       # flat 0.88 (true heat-map look)
    nt.links.new(at.outputs['Fac'], mul.inputs[0])
    mul2 = nt.nodes.new('ShaderNodeMath'); mul2.operation = 'MULTIPLY'
    nt.links.new(mul.outputs[0], mul2.inputs[0]); nt.links.new(fade.outputs[0], mul2.inputs[1])
    nt.links.new(mul2.outputs[0], b.inputs['Alpha'])
    m.diffuse_color = (1, 0.3, 0.1, 1)
    return m


# ---------------- primitives ----------------
def link(o, parent=None):
    if parent: o.parent = parent
    return o

def _smooth(o, angle=0.6):
    for p in o.data.polygons: p.use_smooth = True
    try: o.data.set_sharp_from_angle(angle=angle)
    except Exception: pass

def cyl(name, r, h, loc, m, verts=32, rot=(0, 0, 0), r2=None, parent=None, base=False, smooth=True):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(0, 0, 0))
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=h, location=(0, 0, 0))
    o = bpy.context.object; o.name = name
    if base: o.data.transform(Matrix.Translation((0, 0, h / 2)))
    o.location = loc; o.rotation_euler = rot
    o.data.materials.append(m)
    if smooth: _smooth(o)
    return link(o, parent)

def box(name, size, loc, m, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object; o.name = name
    o.data.transform(Matrix.Diagonal((*size, 1)))
    o.location = loc; o.rotation_euler = rot
    o.data.materials.append(m)
    return link(o, parent)

def sphere(name, r, loc, m, parent=None, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object; o.name = name; o.data.materials.append(m); _smooth(o, 3.1)
    return link(o, parent)

def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    o = D.objects.new(name, None); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.empty_display_size = 0.2
    return link(o, parent)

def mesh_obj(name, verts, faces, m, smooth=False, parent=None):
    me = D.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = D.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if isinstance(m, (list, tuple)):
        for mm in m: me.materials.append(mm)
    else:
        me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return link(o, parent)

def text(name, body, loc, size, m, rot=(math.pi / 2, 0, 0), extrude=0.01, parent=None, align='CENTER'):
    cu = D.curves.new(name, 'FONT'); cu.body = body
    try: cu.font = D.fonts.load(FONT, check_existing=True) if FONT else cu.font
    except Exception: pass
    cu.size = size; cu.extrude = extrude; cu.align_x = align; cu.align_y = 'CENTER'
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; cu.materials.append(m)
    return link(o, parent)

def leaf_mesh(name, length, width, droop, m, seg=10, fold=0.06):
    V, F = [], []
    for i in range(seg + 1):
        t = i / seg; x = t * length; w = width * math.sin(math.pi * min(1, t * 1.05)) * (1 - 0.25 * t)
        z = -droop * t * t
        V += [(x, -w / 2, z - fold * w), (x, 0, z), (x, w / 2, z - fold * w)]
    for i in range(seg):
        a = i * 3
        F += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
    return mesh_obj(name, V, F, m, smooth=True)


def show(o, on=True, frame=None):
    """hide_render (and viewport) for an object and all its children; with frame, also keyframe it."""
    stack = [o]
    while stack:
        ob = stack.pop()
        ob.hide_render = not on; ob.hide_viewport = not on
        if frame is not None:
            ob.keyframe_insert('hide_render', frame=frame); ob.keyframe_insert('hide_viewport', frame=frame)
        stack.extend(ob.children)


class Boxes:
    """Accumulates oriented boxes (and short prisms) into one mesh object."""
    def __init__(self): self.V, self.F, self.MI = [], [], []
    def add(self, center, size, rx=0.0, rz=0.0, ry=0.0, mi=0):
        Mx = Matrix.Translation(center) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
        b = len(self.V)
        for dx in (-1, 1):
            for dy in (-1, 1):
                for dz in (-1, 1):
                    self.V.append(tuple(Mx @ Vector((dx * size[0] / 2, dy * size[1] / 2, dz * size[2] / 2))))
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.F.append(tuple(b + i for i in f)); self.MI.append(mi)
    def between(self, p1, p2, w, h, mi=0, drop=True):
        """Member from p1 to p2 (Vectors). With drop, p1/p2 lie on the member's TOP face."""
        p1, p2 = Vector(p1), Vector(p2)
        d = p2 - p1; hz = math.hypot(d.x, d.y); L = d.length
        if L < 1e-4: return
        rx = math.atan2(d.z, hz); rz = math.atan2(-d.x, d.y) if hz > 1e-6 else 0.0
        c = (p1 + p2) / 2
        if drop: c.z -= (h / 2) / max(0.2, math.cos(rx))
        self.add(c, (w, L, h), rx=rx, rz=rz, mi=mi)
    def cyl(self, center, r, h, n=8, rx=0.0, rz=0.0, mi=0):
        Mx = Matrix.Translation(center) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
        b = len(self.V)
        for zz in (-h / 2, h / 2):
            for i in range(n):
                a = 2 * math.pi * i / n
                self.V.append(tuple(Mx @ Vector((r * math.cos(a), r * math.sin(a), zz))))
        self.F.append(tuple(b + i for i in reversed(range(n)))); self.MI.append(mi)
        self.F.append(tuple(b + n + i for i in range(n))); self.MI.append(mi)
        for i in range(n):
            j = (i + 1) % n
            self.F.append((b + i, b + j, b + n + j, b + n + i)); self.MI.append(mi)
    def build(self, name, mats, parent=None):
        if not self.V: return None
        o = mesh_obj(name, self.V, self.F, mats, parent=parent)
        for p, mi in zip(o.data.polygons, self.MI): p.material_index = mi
        return o


# ---------------- environment ----------------
def build_world():
    sc = bpy.context.scene
    w = D.worlds.new('World'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.36, 0.62, 0.98, 1); bg.inputs['Strength'].default_value = 0.75
    bpy.ops.object.light_add(type='SUN', location=(0, 0, 10))
    sun = bpy.context.object; sun.name = 'Sun'
    sun.rotation_euler = (math.radians(48), math.radians(12), math.radians(-38))
    sun.data.energy = 4.2; sun.data.color = (1.0, 0.93, 0.80); sun.data.angle = math.radians(3)
    return bg, sun

HX, HY = W / 2 + OV + 0.3, DP / 2 + OV + 0.3     # keep-out rectangle around the house

def build_ground():
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 10, 0))
    g = bpy.context.object; g.name = 'Ground'; g.data.materials.append(M['soil'])
    nt = M['soil'].node_tree; b = _bsdf(M['soil'])
    geo = nt.nodes.new('ShaderNodeNewGeometry'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'], sep.inputs[0])
    def lt_abs(out, lim_):
        a = nt.nodes.new('ShaderNodeMath'); a.operation = 'ABSOLUTE'; nt.links.new(out, a.inputs[0])
        l = nt.nodes.new('ShaderNodeMath'); l.operation = 'LESS_THAN'; l.inputs[1].default_value = lim_
        nt.links.new(a.outputs[0], l.inputs[0]); return l.outputs[0]
    mask = nt.nodes.new('ShaderNodeMath'); mask.operation = 'MULTIPLY'
    nt.links.new(lt_abs(sep.outputs[0], W / 2 + 1.0), mask.inputs[0]); nt.links.new(lt_abs(sep.outputs[1], DP / 2 + 1.0), mask.inputs[1])
    xr = nt.nodes.new('ShaderNodeValue'); xr.name = 'Xray'; xr.label = 'Xray'; xr.outputs[0].default_value = 1.0
    inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    nt.links.new(xr.outputs[0], inv.inputs[1])
    mm = nt.nodes.new('ShaderNodeMath'); mm.operation = 'MULTIPLY'
    nt.links.new(mask.outputs[0], mm.inputs[0]); nt.links.new(inv.outputs[0], mm.inputs[1])
    al = nt.nodes.new('ShaderNodeMath'); al.operation = 'SUBTRACT'; al.inputs[0].default_value = 1.0
    nt.links.new(mm.outputs[0], al.inputs[1]); nt.links.new(al.outputs[0], b.inputs['Alpha'])
    for (x, y, r) in [(-6.0, -3.6, 2.4), (6.2, 3.2, 2.2), (0.5, 6.0, 2.8), (-9, 2, 3.0), (7.6, -3.4, 2.0)]:
        n = 14; V = [(x, y, 0.012)]; F = []
        for i in range(n):
            a = 2 * math.pi * i / n; rr = r * random.uniform(0.75, 1.1)
            V.append((x + rr * math.cos(a), y + rr * math.sin(a) * 0.7, 0.012))
        for i in range(n): F.append((0, 1 + i, 1 + (i + 1) % n))
        mesh_obj('Lawn', V, F, M['grass'])
    V, F = [], []
    for k in range(6):
        a = k * math.pi / 3; ox, oy = 0.05 * math.cos(a), 0.05 * math.sin(a)
        b = len(V); h = random.uniform(0.18, 0.3); tx, ty = 0.12 * math.cos(a), 0.12 * math.sin(a)
        V += [(ox - 0.02 * math.sin(a), oy + 0.02 * math.cos(a), 0), (ox + 0.02 * math.sin(a), oy - 0.02 * math.cos(a), 0), (ox + tx, oy + ty, h)]
        F.append((b, b + 1, b + 2))
    tuft = mesh_obj('Tuft', V, F, M['leaf2'])
    for i in range(170):
        x = random.uniform(-12, 12); y = random.uniform(-7, 8)
        if abs(x) < HX and abs(y) < HY: continue
        o = tuft.copy(); bpy.context.scene.collection.objects.link(o)
        o.location = (x, y, 0); o.rotation_euler.z = random.uniform(0, 6.3); o.scale = [random.uniform(0.7, 1.5)] * 3
    for i in range(4):
        cyl('Stone', 0.22, 0.04, (-1.2 + random.uniform(-0.1, 0.1), -DP / 2 - 0.7 - i * 0.6, 0.02), M['concrete'], verts=10)
    # x-ray soil block around the footings (hidden until the load-path shot)
    sx = box('SoilXray', (W + 2.0, DP + 2.0, 1.4), (0, 0, -0.706), M['soil_x'])
    sx.hide_render = True; sx.hide_viewport = True

def build_fence():
    b = Boxes()
    y = 8.0
    for i in range(-30, 31):
        x = i * 0.42; h = 1.6 + 0.06 * math.sin(i * 1.7)
        b.add((x, y, h / 2), (0.3, 0.05, h))
    for z in (0.45, 1.25):
        b.add((0, y - 0.05, z), (26, 0.05, 0.09))
    for i in range(0, 30):
        yy = -6 + i * 0.42
        b.add((8.0, yy, 0.8), (0.05, 0.3, 1.6))
    for z in (0.45, 1.25):
        b.add((8.05, 0.1, z), (0.05, 12.4, 0.09))
    b.build('Fence', [M['fence']])
    # brand sign on the back fence, right of the house
    box('FenceSign', (1.5, 0.04, 0.42), (4.4, 7.93, 1.05), M['sign'])
    text('FenceSignText', BRAND, (4.4, 7.90, 1.05), 0.24, M['brand'], extrude=0.006)

def banana_tree(loc, h=2.4, s=1.0):
    root = empty('Banana', loc)
    cyl('trunk', 0.13 * s, h * s, (0, 0, 0), M['banana_trunk'], verts=12, r2=0.09 * s, parent=root, base=True)
    n = 8
    for i in range(n):
        lf = leaf_mesh('bleaf', random.uniform(1.4, 1.9) * s, 0.55 * s, random.uniform(0.5, 1.0) * s, M['leaf'] if i % 2 else M['leaf2'], seg=12)
        lf.parent = root; lf.location = (0, 0, h * s * random.uniform(0.92, 1.02))
        lf.rotation_euler = (random.uniform(-0.1, 0.1), -random.uniform(0.3, 0.9), 2 * math.pi * i / n + random.uniform(-0.3, 0.3))
    return root

def coconut_tree(loc, h=6.5, lean=0.25, rz=0.0):
    root = empty('Coconut', loc); root.rotation_euler.z = rz
    segs = 8; p = Vector((0, 0, 0)); seg_h = h / segs
    for i in range(segs):
        ang = lean * (i / segs) ** 1.5
        c = cyl('ctrunk', 0.16 - 0.006 * i, seg_h * 1.04, p.copy(), M['trunk'], verts=10, r2=0.155 - 0.006 * i, parent=root, base=True)
        c.rotation_euler.y = ang
        p += Vector((math.sin(ang) * seg_h, 0, math.cos(ang) * seg_h))
    crown = empty('CocoCrown', p, root)
    for i in range(12):
        fr = leaf_mesh('frond', random.uniform(2.4, 3.0), 0.5, random.uniform(1.2, 1.8), M['leaf'] if i % 3 else M['leaf2'], seg=14, fold=0.25)
        fr.parent = crown; fr.location = (0, 0, 0)
        fr.rotation_euler = (0, -random.uniform(0.1, 0.5), 2 * math.pi * i / 12)
    for i in range(4):
        a = i * 1.6
        sphere('coco', 0.11, (0.14 * math.cos(a), 0.14 * math.sin(a), -0.15), M['trunk'], parent=crown, seg=12)
    return root

def build_vegetation():
    trees = []
    for (x, y, s) in [(-7.4, 5.6, 1.1), (-2.0, 6.8, 1.0), (5.0, 6.2, 1.15), (-4.8, 6.4, 0.9), (6.8, 4.4, 0.85),
                      (-9.5, 3.0, 1.0), (2.0, 7.2, 0.8), (9.2, 6.0, 1.1), (-8.6, -6.2, 1.0), (7.0, 2.2, 0.9), (-9.6, -6.8, 0.9)]:
        trees.append(banana_tree((x, y, 0), 2.3, s))
    for (x, y) in [(-4.4, -2.6), (-4.6, 1.4), (4.4, 2.8), (-1.5, 3.9), (2.0, 4.2), (-6.0, 3.0)]:
        for k in range(4):
            sphere('bush', random.uniform(0.3, 0.5), (x + random.uniform(-0.4, 0.4), y + random.uniform(-0.3, 0.3), random.uniform(0.15, 0.3)), M['leaf'] if k % 2 else M['leaf2'], seg=12)
    for i in range(40):
        x, y = random.choice([(-6.0, -3.6), (6.2, 3.2), (-9, 2)]); r = random.uniform(0, 1.8); a = random.uniform(0, 6.3)
        sphere('flower', 0.05, (x + r * math.cos(a), y + 0.7 * r * math.sin(a), 0.08), M['flower'] if i % 3 else M['pot'], seg=8)
    cocos = []
    for (x, y, h, lean, rz) in [(-8.5, 9.5, 7.0, 0.35, 0.4), (-2.0, 10.5, 8.0, 0.2, 2.0), (3.5, 10.0, 7.5, 0.3, 2.8),
                                (9.0, 9.0, 6.8, 0.4, 3.6), (12, 12, 8, 0.2, 1.0), (-13, 11, 7.5, 0.3, 0.2)]:
        cocos.append(coconut_tree((x, y, 0), h, lean, rz))
    for (x, y, sx, sz, m) in [(-25, 60, 30, 12, 'hill2'), (10, 70, 40, 16, 'hill2'), (30, 55, 25, 10, 'hill'), (-5, 45, 22, 7, 'hill')]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=(x, y, -2))
        o = bpy.context.object; o.scale = (sx, 10, sz); o.data.materials.append(M[m]); _smooth(o, 3.1)
    for i in range(40):
        x = random.uniform(-30, 30); y = random.uniform(18, 30)
        sphere('fartree', random.uniform(1.5, 3.0), (x, y, random.uniform(1.0, 2.5)), M['leaf_far'], seg=10)
    return trees, cocos


# ---------------- house body ----------------
def build_house(house_rig):
    x0, x1, y0, y1 = -W / 2, W / 2, -DP / 2, DP / 2
    box('Slab', (W + 0.4, DP + 0.4, BASE), (0, 0, BASE / 2), M['concrete'])
    wh = ZW - BEAM_H - BASE; wz = BASE + wh / 2; th = 0.15
    walls = []
    walls.append(box('WallFront', (W, th, wh), (0, y0, wz), M['wall'], parent=house_rig))
    walls.append(box('WallBack', (W, th, wh), (0, y1, wz), M['wall'], parent=house_rig))
    walls.append(box('WallLeft', (th, DP, wh), (x0, 0, wz), M['wall'], parent=house_rig))
    walls.append(box('WallRight', (th, DP, wh), (x1, 0, wz), M['wall'], parent=house_rig))
    # ring beam
    bz = ZW - BEAM_H / 2; bw = 0.2
    b = Boxes()
    b.add((0, y0, bz), (W + bw, bw, BEAM_H)); b.add((0, y1, bz), (W + bw, bw, BEAM_H))
    b.add((x0, 0, bz), (bw, DP, BEAM_H)); b.add((x1, 0, bz), (bw, DP, BEAM_H))
    beam = b.build('RingBeam', [M['concrete']], parent=house_rig)
    # columns (above slab, part of the house) + footings (below ground, stay put)
    cols = Boxes(); foot = Boxes()
    col_xy = [(x0, y0), (0, y0), (x1, y0), (x0, y1), (0, y1), (x1, y1)]
    for (cx, cy) in col_xy:
        cols.add((cx, cy, (BASE + ZW - BEAM_H) / 2), (0.22, 0.22, ZW - BEAM_H - BASE))
        foot.add((cx, cy, -0.95), (0.9, 0.9, 0.25))
        foot.add((cx, cy, (-0.82 + BASE) / 2), (0.22, 0.22, BASE + 0.82))
    columns = cols.build('Columns', [M['concrete']], parent=house_rig)
    footings = foot.build('Footings', [M['concrete']])
    # front: door + window; right side: window
    box('Door', (0.9, 0.06, 2.0), (-1.2, y0 - 0.06, BASE + 1.0), M['door'], parent=house_rig)
    box('DoorTrim', (1.04, 0.05, 2.1), (-1.2, y0 - 0.05, BASE + 1.05), M['trim'], parent=house_rig)
    box('Knob', (0.06, 0.05, 0.06), (-0.88, y0 - 0.1, BASE + 1.0), M['galv'], parent=house_rig)
    # windows: centre on the wall line, outward normal n, tangent along the wall
    for nm, c0, n in (('WinF', (1.3, y0), (0, -1)), ('WinR', (x1, 0.2), (1, 0))):
        rz = math.atan2(n[0], -n[1])          # local -Y -> n
        def at(off_out, off_t=0.0, c0=c0, n=n):
            return (c0[0] + n[0] * off_out - n[1] * off_t, c0[1] + n[1] * off_out + n[0] * off_t)
        g = Boxes()
        g.add((*at(0.075), 1.65), (1.34, 0.03, 1.14), rz=rz, mi=1)                  # trim (flush with wall face)
        g.add((*at(0.085), 1.65), (1.2, 0.03, 1.0), rz=rz, mi=0)                    # glass
        for k in range(-2, 3):
            g.add((*at(0.115, k * 0.2), 1.65), (0.022, 0.02, 1.0), rz=rz, mi=2)     # grill bars
        g.add((*at(0.13), 1.12), (1.4, 0.12, 0.06), rz=rz, mi=1)                    # sill
        g.build(nm, [M['glass'], M['trim'], M['steel']], parent=house_rig)
    for px in (-2.1, -0.3):
        cyl('Pot', 0.17, 0.3, (px, y0 - 0.45, 0), M['pot'], verts=16, r2=0.13, base=True)
        for k in range(6):
            lf = leaf_mesh('pl', 0.35, 0.1, 0.15, M['leaf2'], seg=6); lf.location = (px, y0 - 0.45, 0.3)
            lf.rotation_euler = (0, -0.6, k * 1.05)
    return dict(walls=walls, beam=beam, columns=columns, footings=footings)


# ---------------- roof frame ----------------
def truss_cap(x):
    return min(P('front', 0.0), P('right', abs(x)))

def topchord_z(y, x):
    """top-chord TOP surface height of the truss at x for position y (front/back plane, capped)."""
    return min(P('front', abs(y)), truss_cap(x))

def build_truss(x, roof_rig):
    b = Boxes(); tw = 0.05
    cap = truss_cap(x)
    d_c = DP / 2 - (cap - ZW - HEEL) / T          # plane distance where the chord reaches the cap
    d_c = max(0.0, d_c)
    ye = DP / 2 + OV
    for s in (-1, 1):
        b.between((x, s * ye, P('front', ye)), (x, s * d_c, cap), tw, CH)
    if d_c > 0.02:
        b.between((x, -d_c, cap), (x, d_c, cap), tw, CH)
    b.add((x, 0, ZW + CH / 2), (tw, DP + 0.2, CH))                      # bottom chord
    bot = ZW + CH
    tops = {}
    for y in (-1.5, -0.75, 0.0, 0.75, 1.5):
        top = topchord_z(y, x) - CH / COSP
        tops[y] = top
        if top - bot > 0.06:
            b.add((x, y, (top + bot) / 2), (0.04, 0.07, top - bot))
    for (ya, yb) in ((-1.5, -0.75), (-0.75, 0.0), (1.5, 0.75), (0.75, 0.0)):
        if tops[yb] - bot > 0.25 and tops[ya] - bot > 0.06:
            b.between((x, ya, bot), (x, yb, tops[yb]), 0.04, 0.06, drop=False)
    return b.build(f'Truss_{x:+.1f}', [M['lumber']], parent=roof_rig)

def build_frame(roof_rig):
    trusses = {x: build_truss(x, roof_rig) for x in TRUSS_X}
    b = Boxes()
    # hip rafters: eave corners -> ridge ends
    xr = (W - DP) / 2
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = Vector((sx * (W / 2 + OV), sy * (DP / 2 + OV), P('front', DP / 2 + OV)))
            c = Vector((sx * xr, 0, P('front', 0)))
            b.between(a, c, 0.06, 0.14)
    b.between((-xr, 0, P('front', 0)), (xr, 0, P('front', 0)), 0.05, 0.16)   # ridge board
    # side rafter tails (overhang lookouts) and fascia
    for sx in (-1, 1):
        for y in (-1.8, -1.2, -0.6, 0.0, 0.6, 1.2, 1.8):
            b.between((sx * (W / 2 - 0.35), y, P('right', W / 2 - 0.35)), (sx * (W / 2 + OV), y, P('right', W / 2 + OV)), 0.05, CH)
    rafters = b.build('HipRafters', [M['lumber']], parent=roof_rig)
    # fascia boards along all four eaves (below sheet edge)
    f = Boxes()
    for k in PLANES:
        d = PLANES[k][1] + OV; L = 2 * lim(k, d)
        cx, cy = pw(k, 0, d + 0.012)
        f.add((cx, cy, P(k, d) - 0.07), (L, 0.025, 0.16), rz=PLANES[k][0])
    fascia = f.build('Fascia', [M['trim']], parent=roof_rig)
    return trusses, rafters, fascia

def purlin_rows(k):
    h, dr = PLANES[k][1], PLANES[k][2]
    rows, d = [], h + OV - 0.10
    while d > dr + 0.08:
        rows.append(round(d, 4)); d -= 0.6 * COSP
    return rows

def build_purlins(roof_rig):
    out = {}
    for k in PLANES:
        rz = PLANES[k][0]
        for i, d in enumerate(purlin_rows(k)):
            L = 2 * (lim(k, d) - 0.04)
            if L < 0.1: continue
            cx, cy = pw(k, 0, d)
            b = Boxes()
            b.add((cx, cy, P(k, d) + (PD / 2) / COSP), (L, 0.05, PD), rx=PITCH, rz=rz)
            out[(k, i)] = b.build(f'Purlin_{k}_{i}', [M['lumber']], parent=roof_rig)
    return out

def support_ts(k, d):
    """t positions where a purlin of plane k at distance d crosses a support (truss or truss flat top)."""
    L = lim(k, d) - 0.05
    if k in ('front', 'back'):
        return [x if k == 'front' else -x for x in TRUSS_X if abs(x) < L]
    # side planes: purlins (along y) cross the flat tops of trusses?  They rest on the capped trusses only at x = d,
    # so use the jack/tail positions plus the hip rafters for clip spots
    return [t for t in (-1.8, -1.2, -0.6, 0.0, 0.6, 1.2, 1.8) if abs(t) < L]

def build_clips(roof_rig):
    """Galvanised clip (two plates) at every purlin/support crossing. One merged object per plane + one hero clip."""
    clips = {}; hero = None
    hero_row = 2
    for k in PLANES:
        rz = PLANES[k][0]
        b = Boxes()
        for i, d in enumerate(purlin_rows(k)):
            for t in support_ts(k, d):
                is_hero = (k == HERO[0] and i == hero_row and abs(t - HERO_TRUSS_X) < 1e-6)
                bb = Boxes() if is_hero else b
                # plate on the side face of the support (normal along t), straddling chord + purlin
                tt = t + 0.028
                cx, cy = pw(k, tt, d)
                bb.add((cx, cy, P(k, d) + 0.005), (0.004, 0.07, 0.15), rx=PITCH, rz=rz, mi=0)
                # plate on the purlin's down-slope face
                cx2, cy2 = pw(k, t + 0.05, d + 0.03 * COSP)
                bb.add((cx2, cy2, P(k, d) + 0.035), (0.06, 0.004, 0.06), rx=PITCH, rz=rz, mi=0)
                if is_hero:
                    hero = bb.build('ClipHero', [M['galv']], parent=roof_rig)
        clips[k] = b.build(f'Clips_{k}', [M['galv']], parent=roof_rig)
    return clips, hero


# ---------------- roof sheets, screws, nails ----------------
def sheet_bounds(k, i):
    n = N_SHEETS[k]; h = PLANES[k][1]
    half = h + OV + PLANES[k][3]          # |t| limit at the eave
    t0 = -half + 2 * half * i / n; t1 = -half + 2 * half * (i + 1) / n
    minabs = 0.0 if t0 < 0 < t1 else min(abs(t0), abs(t1))
    d_lo = max(PLANES[k][2], minabs - PLANES[k][3]) - 0.0
    d_hi = h + OV
    return t0, t1, d_lo, d_hi

def corr(t):
    return AMP * (0.5 + 0.5 * math.sin(2 * math.pi * t / LAM))

def build_sheet(k, i, roof_rig):
    t0, t1, d_lo, d_hi = sheet_bounds(k, i)
    if d_hi - d_lo < 0.05: return None
    tm = (t0 + t1) / 2
    px, py = pw(k, tm, d_lo); z0 = S(k, d_lo)
    piv = empty(f'SheetPivot_{k}_{i}', (px, py, z0), roof_rig, rot=(0, 0, PLANES[k][0]))
    nt = max(4, int((t1 - t0) / (LAM / 6)))
    nd = max(3, int((d_hi - d_lo) / 0.08))
    V, F = [], []
    for r in range(nd + 1):
        d = d_lo + (d_hi - d_lo) * r / nd
        L = lim(k, d)
        for j in range(nt + 1):
            t = t0 + (t1 - t0) * j / nt
            tc = max(-L, min(L, t))
            V.append((tc - tm, -(d - d_lo), S(k, d) + corr(t) / COSP - z0))
    for r in range(nd):
        for j in range(nt):
            a = r * (nt + 1) + j; bb = a + nt + 1
            F.append((a, bb, bb + 1, a + 1))
    o = mesh_obj(f'Sheet_{k}_{i}', V, F, M['roof'], smooth=True, parent=piv)
    sm = o.modifiers.new('thick', 'SOLIDIFY'); sm.thickness = 0.004; sm.offset = -1
    return piv, o, (t0, t1, d_lo, d_hi, tm, z0)

def crest_ts(t0, t1, every=1):
    out = []; n0 = math.ceil((t0 - LAM / 4) / LAM)
    n = n0
    while True:
        t = LAM / 4 + n * LAM
        if t > t1 - 0.02: break
        if t > t0 + 0.02 and (n % every == 0): out.append(t)
        n += 1
    return out

def screw_at(b, k, t, d, piv_info, big=1.0):
    """hex head + metal washer + black EPDM washer on a crest, in sheet-pivot local coords.
    Roof normal in pivot space is (0, -sin p, cos p): offsets along it, cylinders tilted by +PITCH about X."""
    t0, t1, d_lo, d_hi, tm, z0 = piv_info
    z = S(k, d) + AMP / COSP - z0
    lx, ly = t - tm, -(d - d_lo)
    sp, cp = math.sin(PITCH), math.cos(PITCH)
    for off, r, h, n, mi in ((0.002, 0.012, 0.004, 12, 1), (0.0048, 0.0125, 0.0016, 12, 0), (0.0093, 0.0085, 0.007, 6, 0)):
        o = off * big
        b.cyl((lx, ly - o * sp, z + o * cp), r * big, h * big, n=n, rx=PITCH, mi=mi)

def edge_zone(k, t, d, i_row, n_rows):
    """True where the code-of-practice says 'more screws': first/last 2 purlins, and near the hips."""
    near_hip = lim(k, d) - abs(t) < 0.6
    return i_row in (0, 1, n_rows - 2, n_rows - 1) or near_hip

def build_sheets(roof_rig):
    sheets = {}
    for k in PLANES:
        rows = purlin_rows(k); nr = len(rows)
        for i in range(N_SHEETS[k]):
            res = build_sheet(k, i, roof_rig)
            if not res: continue
            piv, o, info = res
            t0, t1, d_lo, d_hi, tm, z0 = info
            field, edge, nails = Boxes(), Boxes(), Boxes()
            for ir, d in enumerate(rows):
                if d < d_lo + 0.03 or d > d_hi - 0.03: continue
                L = lim(k, d) - 0.04
                for t in crest_ts(max(t0, -L), min(t1, L), 1):
                    n_idx = round((t - LAM / 4) / LAM)
                    if n_idx % 3 == 0:
                        screw_at(field, k, t, d, info)
                        # nail (plain flat head) at the same spots for the 'pako lang' state
                        z = S(k, d) + AMP / COSP - z0
                        nails.cyl((t - tm, -(d - d_lo) - 0.0015 * math.sin(PITCH), z + 0.0015 * COSP), 0.007, 0.003, n=10, rx=PITCH)
                    elif edge_zone(k, t, d, ir, nr):
                        screw_at(edge, k, t, d, info)
            fo = field.build(f'ScrewsField_{k}_{i}', [M['galv'], M['epdm']], parent=piv)
            eo = edge.build(f'ScrewsEdge_{k}_{i}', [M['galv'], M['epdm']], parent=piv)
            no = nails.build(f'Nails_{k}_{i}', [M['nail']], parent=piv)
            if no: no.hide_render = True; no.hide_viewport = True
            sheets[(k, i)] = dict(pivot=piv, sheet=o, field=fo, edge=eo, nails=no, info=info)
    return sheets

def build_hero_screw(sheets):
    """Big detailed screw (shaft + thread rings) for the macro shots, on the hero sheet over hero purlin row 2."""
    k, i = HERO
    sh = sheets[(k, i)]; info = sh['info']
    t0, t1, d_lo, d_hi, tm, z0 = info
    d = purlin_rows(k)[2]
    # a crest with no field screw (n % 3 == 1), near the middle of the sheet
    t = min([c for c in crest_ts(t0, t1) if round((c - LAM / 4) / LAM) % 3 == 1], key=lambda c: abs(c - tm))
    z = S(k, d) + AMP / COSP - z0
    root = empty('ScrewHero', (t - tm, -(d - d_lo), z), sh['pivot'], rot=(PITCH, 0, 0))
    b = Boxes()
    b.cyl((0, 0, 0.001), 0.012, 0.004, n=16, mi=1)
    b.cyl((0, 0, 0.004), 0.0125, 0.0016, n=16, mi=0)
    b.cyl((0, 0, 0.0085), 0.0085, 0.007, n=6, mi=0)
    b.cyl((0, 0, -0.045), 0.0028, 0.09, n=10, mi=0)
    for j in range(14):
        b.cyl((0, 0, -0.012 - j * 0.0058), 0.0045, 0.0014, n=10, mi=0)
    b.build('ScrewHeroMesh', [M['galv'], M['epdm']], parent=root)
    root['t'] = t; root['d'] = d
    return root

def build_caps(roof_rig):
    b = Boxes(); xr = (W - DP) / 2
    zr = S('front', 0) + AMP / COSP
    for s in (-1, 1):
        b.add((0, s * 0.07, zr + 0.01 - 0.04 * math.sin(PITCH)), (2 * xr + 0.3, 0.16, 0.006), rx=s * -PITCH)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = Vector((sx * (W / 2 + OV), sy * (DP / 2 + OV), S('front', DP / 2 + OV) + AMP / COSP + 0.02))
            c = Vector((sx * xr, 0, zr + 0.02))
            b.between(a, c, 0.2, 0.012, drop=False)
    return b.build('RidgeHipCaps', [M['cap']], parent=roof_rig)


# ---------------- hurricane straps ----------------
def build_straps(house_rig, roof_rig):
    """One strap per truss end on the front and back walls: up the truss side, over the beam, down its outer face.
    Upper part follows the roof (RoofRig), lower part stays on the beam (HouseRig): one object each for simplicity."""
    straps = {}
    for x in TRUSS_X:
        for side, sy in (('F', -1), ('B', 1)):
            b = Boxes()
            yw = sy * DP / 2
            xs = x + 0.0265
            b.add((xs, yw - sy * 0.03, ZW + 0.09), (0.003, 0.04, 0.18))                      # on truss side
            b.add((x + 0.012, yw + sy * 0.03, ZW + 0.0015), (0.03, 0.12, 0.003))            # over beam top
            b.add((x + 0.012, yw + sy * 0.1015, ZW - 0.17), (0.04, 0.003, 0.34))           # down beam face
            for z in (ZW + 0.04, ZW + 0.1, ZW + 0.15):
                b.cyl((xs + 0.002, yw - sy * 0.03, z), 0.004, 0.003, n=8, rx=0, rz=0, mi=1)  # nail heads (rough)
            for z in (ZW - 0.06, ZW - 0.16, ZW - 0.26):
                b.cyl((x + 0.012, yw + sy * 0.104, z), 0.0055, 0.004, n=8, rx=math.pi / 2, mi=1)
            o = b.build(f'Strap_{side}_{x:+.1f}', [M['galv'], M['nail']], parent=house_rig)
            straps[(side, x)] = o
    # brand stamp on the hero strap (front, x = 2.1), reading upward along the beam face
    hx = HERO_TRUSS_X + 0.012; hy = -DP / 2 - 0.1015 - 0.0025
    t = text('StrapStamp', BRAND, (hx, hy, ZW - 0.17), 0.021, M['stamp'],
             rot=(math.pi / 2, 0, 0), extrude=0.0006, parent=straps[('F', HERO_TRUSS_X)])
    t.rotation_euler = (math.pi / 2, -math.pi / 2, 0)
    return straps


# ---------------- overlays + props ----------------
def build_heat(roof_rig):
    objs = []
    for k in PLANES:
        h, dr, c = PLANES[k][1], PLANES[k][2], PLANES[k][3]
        d_hi = h + OV; half = d_hi + c
        nt, nd = 40, 22
        V, F, heat = [], [], []
        for r in range(nd + 1):
            d = dr + (d_hi - dr) * r / nd
            L = lim(k, d)
            for j in range(nt + 1):
                t = -half + 2 * half * j / nt
                tc = max(-L, min(L, t))
                x, y = pw(k, tc, d)
                V.append((x, y, S(k, d) + AMP / COSP + 0.02))
                dist = min(d_hi - d, L - abs(tc), (d - dr) * 1.0 + (0.25 if k in ('right', 'left') else 0.0))
                heat.append(max(0.0, min(1.0, 1.0 - dist / 0.85)))
        for r in range(nd):
            for j in range(nt):
                a = r * (nt + 1) + j; bb = a + nt + 1
                F.append((a, bb, bb + 1, a + 1))
        o = mesh_obj(f'Heat_{k}', V, F, M['heat'], parent=roof_rig)
        at = o.data.attributes.new('heat', 'FLOAT', 'POINT')
        at.data.foreach_set('value', heat)
        objs.append(o)
    return objs

def roof_top(x, y):
    """height of the roof's top surface at plan point (x, y), or None outside the roof."""
    if abs(y) > DP / 2 + OV or abs(x) > W / 2 + OV: return None
    return min(S('front', abs(y)), S('right', abs(x))) + AMP

def build_wind():
    """Ribbons blowing from the front (-y) over the roof. Animate bevel_factor_start/end in shots."""
    ribbons = []
    xs = [-2.9, -2.1, -1.3, -0.5, 0.3, 1.1, 1.9, 2.7, -1.7, 0.9]
    for i, x in enumerate(xs):
        lift = 0.25 + 0.22 * (i % 3)
        base = 1.0 + 0.35 * (i % 3)
        eave = roof_top(x, -(DP / 2 + OV)) + lift
        raw = []
        ys = [-13 + 0.25 * j for j in range(int(23 / 0.25) + 1)]
        for y in ys:
            rt = roof_top(x, y)
            if rt is not None:
                z = rt + lift
            elif y < 0:
                f = max(0.0, min(1.0, (y + 8.0) / (8.0 - (DP / 2 + OV))))
                z = base + (eave - base) * (0.5 - 0.5 * math.cos(math.pi * f))
            else:
                z = roof_top(x, DP / 2 + OV) + lift + 0.10 * (y - DP / 2 - OV)
            raw.append(z)
        sm = []
        for j in range(len(raw)):
            a, b = max(0, j - 3), min(len(raw), j + 4)
            sm.append(sum(raw[a:b]) / (b - a))
        pts = [(x + 0.06 * math.sin(y * 0.35 + i), y, z) for y, z in zip(ys, sm)]
        cu = D.curves.new(f'Wind_{i}', 'CURVE'); cu.dimensions = '3D'
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for j, p in enumerate(pts): sp.points[j].co = (*p, 1)
        cu.bevel_depth = 0.010 + 0.005 * (i % 2); cu.bevel_resolution = 2
        cu.bevel_factor_mapping_start = 'SPLINE'; cu.bevel_factor_mapping_end = 'SPLINE'
        cu.bevel_factor_start = 0.0; cu.bevel_factor_end = 0.0
        o = D.objects.new(f'Wind_{i}', cu); bpy.context.scene.collection.objects.link(o)
        cu.materials.append(M['wind'])
        ribbons.append(o)
    return ribbons

def airfoil(name, chord, span, thick, m, loc, rot=(0, 0, 0)):
    """NACA-ish 4-digit symmetric airfoil (cambered a bit) extruded along X."""
    n = 24; prof = []
    for j in range(n + 1):
        b = math.pi * j / n; xc = 0.5 * (1 - math.cos(b))
        yt = 5 * thick * (0.2969 * math.sqrt(xc) - 0.126 * xc - 0.3516 * xc ** 2 + 0.2843 * xc ** 3 - 0.1015 * xc ** 4)
        yc = 0.04 * (2 * 0.4 * xc - xc * xc) / 0.16 if xc < 0.4 else 0.04 * ((1 - 0.8) + 0.8 * xc - xc * xc) / 0.36
        prof.append((xc, yc, yt))
    loop = [(p[0], p[1] + p[2]) for p in prof] + [(p[0], p[1] - p[2]) for p in reversed(prof[1:-1])]
    V, F = [], []
    for xs in (-span / 2, span / 2):
        for (u, v) in loop:
            V.append((xs, (u - 0.4) * chord, v * chord))
    nl = len(loop)
    for j in range(nl):
        k2 = (j + 1) % nl
        F.append((j, k2, nl + k2, nl + j))
    F.append(tuple(reversed(range(nl)))); F.append(tuple(nl + j for j in range(nl)))
    o = mesh_obj(name, V, F, m, smooth=True)
    o.location = loc; o.rotation_euler = rot
    return o

def build_props():
    props = {}
    # airplane wing: leading edge toward the wind (-y), next to the left side of the house
    w = airfoil('Wing', 1.6, 2.6, 0.13, M['wing'], (-6.4, -3.4, 2.1), rot=(0, 0, math.pi))
    props['wing'] = w
    # umbrella (canopy = shallow cone of 8 panels) at front-right lawn
    root = empty('Umbrella', (5.4, -3.6, 0.0))
    cyl('UmbShaft', 0.015, 1.7, (0, 0, 0), M['steel'], verts=8, parent=root, base=True)
    can = cyl('UmbCanopy', 1.1, 0.38, (0, 0, 1.7), M['umbrella'], verts=8, r2=0.02, parent=root, smooth=False)
    can.name = 'UmbCanopy'
    bpy.ops.mesh.primitive_torus_add(major_radius=0.06, minor_radius=0.012, location=(0, 0, 0.05))
    hd = bpy.context.object; hd.name = 'UmbHandle'; hd.parent = root; hd.rotation_euler.x = math.pi / 2; hd.data.materials.append(M['steel'])
    props['umbrella'] = root
    # chain with one weak (thin, red) link, hanging in front-left
    ch = empty('Chain', (-5.6, -4.2, 1.6))
    for j in range(9):
        weak = (j == 5)
        bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.007 if weak else 0.016, location=(0, 0, -j * 0.115))
        lk = bpy.context.object; lk.name = f'ChainLink_{j}'; lk.parent = ch
        lk.scale = (1, 1, 1.45); lk.rotation_euler = (math.pi / 2, 0, (j % 2) * math.pi / 2)
        lk.data.materials.append(M['alert'] if weak else M['chain']); _smooth(lk, 3.1)
    props['chain'] = ch
    # ladder leaning on the front wall, right of the window
    lad = Boxes(); x = 2.45; yb, yt = -DP / 2 - 1.05, -DP / 2 - 0.12; zt = ZW - 0.25
    for dx in (-0.22, 0.22):
        lad.between((x + dx, yb, 0.0), (x + dx, yt, zt), 0.05, 0.07, drop=False)
    for j in range(1, 9):
        f = j / 9
        lad.add((x, yb + (yt - yb) * f, zt * f), (0.44, 0.04, 0.03))
    props['ladder'] = lad.build('Ladder', [M['ladder']])
    # 45 cm overhang dimension: right-side overhang, bar along x, text facing the front (-y)
    dim = empty('Dim45', (0, -1.25, 0))
    xw, xe = W / 2 + 0.1, W / 2 + OV
    zd = P('right', W / 2 + OV) - 0.24
    box('Dim45Bar', (xe - xw, 0.02, 0.02), ((xw + xe) / 2, 0, zd), M['dim'], parent=dim)
    for xx in (xw, xe):
        box('Dim45Tick', (0.02, 0.02, 0.14), (xx, 0, zd), M['dim'], parent=dim)
    text('Dim45Txt', '45 cm', ((xw + xe) / 2, -0.02, zd - 0.16), 0.16, M['dim'], parent=dim, extrude=0.008)
    props['dim45'] = dim
    # wood screw vs machine (metal) screw, standing in a lumber block, off to the right of the house
    cmp_root = empty('ScrewCompare', (5.6, -1.2, 0.145)); cmp_root.scale = (1.8, 1.8, 1.8)
    box('CmpBlock', (0.5, 0.2, 0.16), (0, 0, 0), M['lumber'], parent=cmp_root)
    for nm, dx, pitch, r in (('WoodScrew', -0.12, 0.022, 0.016), ('MetalScrew', 0.12, 0.008, 0.011)):
        sroot = empty(nm, (dx, 0, 0.08), cmp_root)
        b = Boxes()
        b.cyl((0, 0, 0.12), 0.006, 0.24, n=10)
        for j in range(int(0.2 / pitch)):
            b.cyl((0, 0, 0.02 + j * pitch), r, 0.0035, n=12)
        b.cyl((0, 0, 0.245), 0.02, 0.012, n=6)
        b.build(nm + 'Mesh', [M['galv']], parent=sroot)
        sroot.location.z = -0.10       # half buried in the block
    props['compare'] = cmp_root
    for k in ('wing', 'umbrella', 'chain', 'ladder', 'dim45', 'compare'):
        show(props[k], False)
    return props


def build_all():
    build_materials()
    bg, sun = build_world()
    build_ground(); build_fence()
    trees, cocos = build_vegetation()
    house_rig = empty('HouseRig')
    roof_rig = empty('RoofRig', parent=house_rig)
    house = build_house(house_rig)
    trusses, rafters, fascia = build_frame(roof_rig)
    purlins = build_purlins(roof_rig)
    clips, clip_hero = build_clips(roof_rig)
    sheets = build_sheets(roof_rig)
    hero_screw = build_hero_screw(sheets)
    caps = build_caps(roof_rig)
    straps = build_straps(house_rig, roof_rig)
    heat = build_heat(roof_rig)
    wind = build_wind()
    props = build_props()
    return dict(bg=bg, sun=sun, trees=trees, cocos=cocos, house_rig=house_rig, roof_rig=roof_rig, house=house,
                trusses=trusses, rafters=rafters, fascia=fascia, purlins=purlins, clips=clips, clip_hero=clip_hero,
                sheets=sheets, hero_screw=hero_screw, caps=caps, straps=straps, heat=heat, wind=wind, props=props)
