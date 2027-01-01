"""03 - Bakit Hinihingal ang Tilapia Tuwing Madaling-Araw? (AERATION)
Builds the whole set from code: tropical yard, earthen tilapia pond with dikes, a small house with a red roof,
a 1 hp paddlewheel aerator, the power line (pole, kWh meter, timer box), DO meter, generator, pump, feed sack,
fingerling pail, warning sign + ground rod, and the explainer overlays (O2 dots, algae, flow loops, 1 m grid).
No downloaded assets. Brand on props: the channel name (BRAND) (timer box plate, generator tag, fence sign).

X-ray: the ground is cut at y = 0.  Everything in front of the cut hangs under the empty 'FrontRig';
hide it (show(FrontRig, False)) and show 'WaterSection' to look into the pond like a glass tank.
Material value nodes the shots animate:
  o2dot  'Level'  (0..1, share of O2 dots visible)        algae 'Glow' (0 night .. 1 day)
  spray  'T' (time, drives droplets) 'On' (0..1)          water 'WaveT' (ripple time)
  flow   (curves: bevel_factor_start/end)                 housewin 'Lit'
"""
import bpy, math, random
from mathutils import Vector, Matrix

D = bpy.data
BRAND = '@YourChannel'     # <- your channel name; it is printed on props (never a floating watermark)
FONT = next((p for p in (r"C:/Windows/Fonts/seguibl.ttf", r"C:/Windows/Fonts/ariblk.ttf",
                         "/System/Library/Fonts/Supplemental/Arial Black.ttf", "/Library/Fonts/Arial Black.ttf",
                         "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf") if __import__('os').path.exists(p)), None)
random.seed(3)

# ---------------- pond dimensions (metres, Z up, camera looks toward +Y) ----------------
PX, PY = 5.0, 3.0          # half size of the pond at the dike's inner top edge
SLOPE = 1.0                # horizontal run of the inner slope
DEPTH = 1.2                # bottom at z = -DEPTH
DIKE_H = 0.30              # dike top
DIKE_W = 0.90              # dike top width
OUTS = 0.70                # outer slope run
WZ = -0.05                 # water level
SEC_BOT = -8.0             # bottom of the x-ray section face

def _half(h_edge, z):
    """half size of the water body at height z (inner slope is linear from -DEPTH to DIKE_H)."""
    return h_edge + SLOPE * (z - DIKE_H) / (DIKE_H + DEPTH)

WX, WY = _half(PX, WZ), _half(PY, WZ)
AER = Vector((0.0, PY - 1.4, WZ))            # aerator home: middle of the back long side, pushing toward -y
AER_CORNER = Vector((-PX + 1.45, PY - 1.35, WZ))
CTRL = Vector((2.6, PY + 0.55, DIKE_H))      # control post on the back dike (meter + timer box)
POLE = Vector((6.6, 6.2, 0.0))
DOM = Vector((2.2, -PY - 0.45, DIKE_H))      # DO meter stake on the front dike


def hz(x, y):
    d = max(abs(x) - PX, abs(y) - PY)
    if d <= -SLOPE: return -DEPTH
    if d <= 0: return DIKE_H + (DIKE_H + DEPTH) * d / SLOPE
    if d <= DIKE_W: return DIKE_H
    if d <= DIKE_W + OUTS: return DIKE_H * (1 - (d - DIKE_W) / OUTS)
    return 0.0

def zone(x, y):
    d = max(abs(x) - PX, abs(y) - PY)
    return 2 if d < 0 else (1 if d <= DIKE_W + OUTS * 0.5 else 0)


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

def noisy(m, c2, scale=8.0, detail=4.0, coord='Object'):
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = b.inputs['Base Color'].default_value[:]
    ramp.color_ramp.elements[1].color = (*c2, 1)
    ramp.color_ramp.elements[0].position = 0.35; ramp.color_ramp.elements[1].position = 0.7
    nt.links.new(tc.outputs[coord], nz.inputs['Vector'])
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    return m

def value_node(m, name, v):
    n = m.node_tree.nodes.new('ShaderNodeValue'); n.name = name; n.label = name
    n.outputs[0].default_value = v
    return n

def math_node(nt, op, a=None, b=None, va=None, vb=None):
    n = nt.nodes.new('ShaderNodeMath'); n.operation = op
    if a is not None: nt.links.new(a, n.inputs[0])
    elif va is not None: n.inputs[0].default_value = va
    if b is not None: nt.links.new(b, n.inputs[1])
    elif vb is not None: n.inputs[1].default_value = vb
    return n.outputs[0]

M = {}
def build_materials():
    M['soil'] = noisy(mat('soil', (0.36, 0.22, 0.12), 0.95), (0.27, 0.16, 0.08), 3.0)
    M['dike'] = noisy(mat('dike', (0.30, 0.42, 0.12), 0.95), (0.40, 0.33, 0.15), 2.5)
    M['mud'] = noisy(mat('mud', (0.19, 0.15, 0.09), 0.7), (0.14, 0.16, 0.08), 4.0)
    M['soil_cut'] = soil_cut_material()
    M['grass'] = noisy(mat('grass', (0.22, 0.45, 0.10), 0.9), (0.30, 0.55, 0.14), 2.0)
    M['leaf'] = mat('leaf', (0.18, 0.52, 0.10), 0.7)
    M['leaf2'] = mat('leaf2', (0.28, 0.60, 0.14), 0.7)
    M['leaf_far'] = mat('leaf_far', (0.34, 0.52, 0.36), 0.9)
    M['trunk'] = noisy(mat('trunk', (0.42, 0.34, 0.22), 0.9), (0.32, 0.25, 0.16), 6.0)
    M['banana_trunk'] = mat('banana_trunk', (0.42, 0.55, 0.20), 0.8)
    M['fence'] = noisy(mat('fence', (0.50, 0.26, 0.14), 0.8), (0.40, 0.19, 0.10), 12.0)
    M['wood'] = noisy(mat('wood', (0.45, 0.33, 0.20), 0.85), (0.36, 0.25, 0.14), 10.0)
    M['wall'] = noisy(mat('wall', (0.92, 0.85, 0.66), 0.9), (0.86, 0.78, 0.58), 20.0)
    M['trim'] = mat('trim', (0.96, 0.95, 0.90), 0.6)
    M['roof'] = mat('roof', (0.66, 0.13, 0.08), 0.42, 0.35)
    M['door'] = noisy(mat('door', (0.45, 0.22, 0.10), 0.6), (0.36, 0.17, 0.08), 15.0)
    M['housewin'] = house_window_material()
    M['hill'] = mat('hill', (0.46, 0.60, 0.52), 1.0)
    M['hill2'] = mat('hill2', (0.58, 0.69, 0.66), 1.0)
    M['flower'] = mat('flower', (0.98, 0.55, 0.08), 0.4)
    M['pot'] = mat('pot', (0.80, 0.32, 0.16), 0.5)
    M['concrete'] = noisy(mat('concrete', (0.66, 0.65, 0.62), 0.95), (0.56, 0.55, 0.52), 14.0)
    M['steel'] = mat('steel', (0.20, 0.22, 0.24), 0.45, 0.6)
    M['galv'] = mat('galv', (0.78, 0.80, 0.82), 0.32, 1.0)
    M['copper'] = mat('copper', (0.85, 0.45, 0.25), 0.35, 1.0)
    M['cable'] = mat('cable', (0.04, 0.04, 0.045), 0.6)
    M['white'] = mat('white', (0.95, 0.95, 0.95), 0.5)
    M['sign'] = mat('sign', (0.98, 0.96, 0.90), 0.6)
    M['brand'] = mat('brand', (0.08, 0.10, 0.12), 0.5)
    M['yellow'] = mat('yellow', (1.0, 0.78, 0.06), 0.45)
    M['red'] = mat('red', (0.80, 0.08, 0.05), 0.45)
    M['blue'] = mat('blue', (0.05, 0.30, 0.75), 0.45)
    M['motor'] = mat('motor', (0.10, 0.22, 0.42), 0.4, 0.3)
    M['float'] = mat('float', (0.92, 0.93, 0.90), 0.4)
    M['paddle'] = mat('paddle', (0.08, 0.40, 0.85), 0.45)
    M['grey'] = mat('grey', (0.55, 0.57, 0.58), 0.5)
    M['screen'] = mat('screen', (0.03, 0.06, 0.05), 0.3)
    M['digits'] = mat('digits', (0.3, 1.0, 0.45), 0.4, emit=(0.3, 1.0, 0.45), emit_k=3.0)
    M['digits_red'] = mat('digits_red', (1.0, 0.2, 0.1), 0.4, emit=(1.0, 0.15, 0.08), emit_k=3.0)
    M['glass'] = mat('glass', (0.75, 0.85, 0.90), 0.05, alpha=0.25, blended=True)
    M['sack'] = noisy(mat('sack', (0.90, 0.88, 0.80), 0.9), (0.80, 0.77, 0.68), 40.0)
    M['moon'] = mat('moon', (1, 1, 1), 0.5, emit=(0.85, 0.90, 1.0), emit_k=6.0)
    M['dim'] = mat('dim', (1.0, 0.80, 0.10), 0.4, emit=(1.0, 0.72, 0.05), emit_k=1.6)
    M['fish'] = fish_material()
    M['fin'] = mat('fin', (0.30, 0.32, 0.26), 0.5, alpha=0.9, dithered=True)
    M['eye'] = mat('eye', (0.02, 0.02, 0.02), 0.15)
    M['eyering'] = mat('eyering', (0.85, 0.75, 0.40), 0.3)
    M['water'] = water_material()
    M['water_sec'] = water_section_material()
    M['o2dot'] = rank_material('o2dot', (0.20, 0.70, 1.0), 2.2, 'Level', 1.0)
    M['algae'] = algae_material()
    M['bacteria'] = mat('bacteria', (0.45, 0.28, 0.50), 0.5, emit=(0.55, 0.30, 0.65), emit_k=0.5)
    M['spray'] = spray_material()
    M['foam'] = foam_material()
    M['ripple'] = mat('ripple', (1, 1, 1), 0.3, alpha=0.6, emit=(0.9, 0.97, 1.0), emit_k=0.6, blended=True)
    M['flow'] = mat('flow', (0.4, 0.9, 1.0), 0.4, alpha=0.85, emit=(0.35, 0.85, 1.0), emit_k=2.5, blended=True)
    M['flow_dead'] = mat('flow_dead', (0.35, 0.25, 0.12), 0.9, alpha=0.55, blended=True)


def soil_cut_material():
    """Cross-section of the ground: brown soil with horizontal layers, darker with depth."""
    m = mat('soil_cut', (0.34, 0.21, 0.11), 0.95)
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'Z'
    wv.inputs['Scale'].default_value = 0.9; wv.inputs['Distortion'].default_value = 6.0
    wv.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], wv.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.30, 0.18, 0.09, 1); ramp.color_ramp.elements[1].color = (0.42, 0.28, 0.15, 1)
    nt.links.new(wv.outputs['Fac'], ramp.inputs['Fac'])
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sep.inputs[0])
    dk = math_node(nt, 'MULTIPLY_ADD', sep.outputs[2], None, vb=0.09)
    dk.node.inputs[2].default_value = 1.0
    dk = math_node(nt, 'MAXIMUM', dk, None, vb=0.35)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    cmb = nt.nodes.new('ShaderNodeCombineXYZ')
    for i in range(3): nt.links.new(dk, cmb.inputs[i])
    nt.links.new(cmb.outputs[0], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m

def house_window_material():
    m = mat('housewin', (0.10, 0.16, 0.20), 0.15, emit=(1.0, 0.78, 0.40), emit_k=0.0)
    lit = value_node(m, 'Lit', 0.0)
    k = math_node(m.node_tree, 'MULTIPLY', lit.outputs[0], None, vb=6.0)
    m.node_tree.links.new(k, _bsdf(m).inputs['Emission Strength'])
    return m

def fish_material():
    """Olive-grey back, pale belly (generated Z), faint vertical bars (generated X)."""
    m = mat('fish', (0.30, 0.33, 0.28), 0.38)
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); el = ramp.color_ramp.elements
    el[0].position = 0.30; el[0].color = (0.78, 0.76, 0.66, 1)
    el[1].position = 0.62; el[1].color = (0.26, 0.30, 0.25, 1)
    nt.links.new(sep.outputs[2], ramp.inputs['Fac'])
    bars = math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', sep.outputs[0], None, vb=44.0))
    bars = math_node(nt, 'MULTIPLY_ADD', bars, None, vb=0.08); bars.node.inputs[2].default_value = 0.92
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    nt.links.new(ramp.outputs['Color'], mix.inputs['A'])
    cmb = nt.nodes.new('ShaderNodeCombineXYZ')
    for i in range(3): nt.links.new(bars, cmb.inputs[i])
    nt.links.new(cmb.outputs[0], mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    b.inputs['Coat Weight'].default_value = 0.3
    return m

def water_material():
    """Green-teal pond water, glossy, ripples from 4D noise bump (node 'WaveT')."""
    m = mat('water', (0.05, 0.19, 0.12), 0.06, alpha=0.92, blended=True)
    nt = m.node_tree; b = _bsdf(m)
    b.inputs['Specular IOR Level'].default_value = 0.7
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'
    nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 3.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    wt = value_node(m, 'WaveT', 0.0); nt.links.new(wt.outputs[0], nz.inputs['W'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
    bump.inputs['Distance'].default_value = 0.05
    nt.links.new(nz.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    al = value_node(m, 'Alpha', 0.92); nt.links.new(al.outputs[0], b.inputs['Alpha'])
    b.inputs['Emission Color'].default_value = (0.08, 0.35, 0.22, 1); b.inputs['Emission Strength'].default_value = 0.05
    return m

def water_section_material():
    m = mat('water_sec', (0.12, 0.40, 0.30), 0.1, alpha=0.22, blended=True,
            emit=(0.10, 0.45, 0.34), emit_k=0.25)
    try: m.use_backface_culling = False
    except Exception: pass
    return m

def rank_material(name, color, k, node, v):
    """Emissive dots; alpha = (rank attribute < node value) -> animate the value to add/remove dots one by one."""
    m = mat(name, color, 0.4, emit=color, emit_k=k, dithered=True)
    nt = m.node_tree; b = _bsdf(m)
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'rank'
    lv = value_node(m, node, v)
    nt.links.new(math_node(nt, 'LESS_THAN', at.outputs['Fac'], lv.outputs[0]), b.inputs['Alpha'])
    return m

def algae_material():
    m = mat('algae', (0.25, 0.62, 0.12), 0.6, emit=(0.45, 1.0, 0.20), emit_k=0.0, dithered=True)
    nt = m.node_tree; b = _bsdf(m)
    g = value_node(m, 'Glow', 1.0)
    nt.links.new(math_node(nt, 'MULTIPLY', g.outputs[0], None, vb=3.0), b.inputs['Emission Strength'])
    # night: darker base colour too
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    mix.inputs['A'].default_value = (0.08, 0.16, 0.06, 1); mix.inputs['B'].default_value = (0.30, 0.70, 0.14, 1)
    nt.links.new(g.outputs[0], mix.inputs['Factor']); nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    return m

def spray_material():
    """Droplets carry 'phase' (0 = leaving the paddle, 1 = landing). Visible where fract(phase*2 - T) < 0.45, times 'On'."""
    m = mat('spray', (0.85, 0.95, 1.0), 0.15, emit=(0.80, 0.93, 1.0), emit_k=1.2, dithered=True)
    nt = m.node_tree; b = _bsdf(m)
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'phase'
    t = value_node(m, 'T', 0.0); on = value_node(m, 'On', 1.0)
    f = math_node(nt, 'FRACT', math_node(nt, 'SUBTRACT', math_node(nt, 'MULTIPLY', at.outputs['Fac'], None, vb=2.0), t.outputs[0]))
    vis = math_node(nt, 'LESS_THAN', f, None, vb=0.45)
    nt.links.new(math_node(nt, 'MULTIPLY', vis, on.outputs[0]), b.inputs['Alpha'])
    return m

def foam_material():
    m = mat('foam', (0.95, 0.98, 1.0), 0.5, emit=(0.9, 0.97, 1.0), emit_k=0.4, blended=True)
    nt = m.node_tree; b = _bsdf(m)
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'
    nz.inputs['Scale'].default_value = 6.0; nz.inputs['Detail'].default_value = 4.0
    nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
    t = value_node(m, 'T', 0.0); nt.links.new(t.outputs[0], nz.inputs['W'])
    on = value_node(m, 'On', 1.0)
    # radial falloff from the object origin
    ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; nt.links.new(tc.outputs['Object'], ln.inputs[0])
    fall = math_node(nt, 'SUBTRACT', None, ln.outputs['Value'], va=1.0)
    a = math_node(nt, 'MULTIPLY', math_node(nt, 'GREATER_THAN', nz.outputs['Fac'], None, vb=0.47), fall)
    nt.links.new(math_node(nt, 'MULTIPLY', a, on.outputs[0]), b.inputs['Alpha'])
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

def curve(name, pts, r, m, parent=None):
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for j, p in enumerate(pts): sp.points[j].co = (*p, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o)
    cu.materials.append(m)
    return link(o, parent)

def sag(a, b, n=16, drop=0.3):
    a, b = Vector(a), Vector(b)
    return [tuple(a.lerp(b, i / n) - Vector((0, 0, drop * 4 * (i / n) * (1 - i / n)))) for i in range(n + 1)]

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


def set_xray(S, on, frame=None):
    """X-ray on: hide everything in front of the cut (except props flagged 'opt', which shots control), show the section."""
    stack = list(S['front'].children)
    while stack:
        ob = stack.pop()
        if ob.get('opt'): continue
        ob.hide_render = on; ob.hide_viewport = on
        if frame is not None:
            ob.keyframe_insert('hide_render', frame=frame); ob.keyframe_insert('hide_viewport', frame=frame)
        stack.extend(ob.children)
    for k in ('water_section', 'section'):
        show(S['ground'][k], on, frame)


class Boxes:
    """Accumulates oriented boxes / prisms / ico-dots into one mesh object (optional per-vertex float attributes)."""
    def __init__(self): self.V, self.F, self.MI, self.A = [], [], [], {}
    def _attr(self, n, attrs):
        for k, v in (attrs or {}).items():
            self.A.setdefault(k, []).extend([v] * n)
    def add(self, center, size, rx=0.0, rz=0.0, ry=0.0, mi=0, attrs=None):
        Mx = Matrix.Translation(center) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
        b = len(self.V)
        for dx in (-1, 1):
            for dy in (-1, 1):
                for dz in (-1, 1):
                    self.V.append(tuple(Mx @ Vector((dx * size[0] / 2, dy * size[1] / 2, dz * size[2] / 2))))
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            self.F.append(tuple(b + i for i in f)); self.MI.append(mi)
        self._attr(8, attrs)
    def between(self, p1, p2, w, h, mi=0):
        p1, p2 = Vector(p1), Vector(p2)
        d = p2 - p1; hz_ = math.hypot(d.x, d.y); L = d.length
        if L < 1e-4: return
        rx = math.atan2(d.z, hz_); rz = math.atan2(-d.x, d.y) if hz_ > 1e-6 else 0.0
        self.add((p1 + p2) / 2, (w, L, h), rx=rx, rz=rz, mi=mi)
    def cyl(self, center, r, h, n=8, rx=0.0, rz=0.0, ry=0.0, mi=0):
        Mx = Matrix.Translation(center) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')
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
    def dot(self, center, r, mi=0, attrs=None, squash=1.0):
        """octahedron-ish low-poly dot (6 verts, 8 faces)."""
        c = Vector(center); b = len(self.V)
        for v in ((r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r * squash), (0, 0, -r * squash)):
            self.V.append(tuple(c + Vector(v)))
        for f in ((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)):
            self.F.append(tuple(b + i for i in f)); self.MI.append(mi)
        self._attr(6, attrs)
    def build(self, name, mats, parent=None, smooth=False):
        if not self.V: return None
        o = mesh_obj(name, self.V, self.F, mats, parent=parent, smooth=smooth)
        for p, mi in zip(o.data.polygons, self.MI): p.material_index = mi
        for k, vals in self.A.items():
            at = o.data.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', vals)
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
    moon = sphere('Moon', 2.2, (-30, 90, 38), M['moon'], seg=24)
    moon.visible_shadow = False
    show(moon, False)
    return bg, sun, moon

def _axis(lo, hi, extra, step=1.0, fine=None):
    s = set(round(lo + i * step, 4) for i in range(int(round((hi - lo) / step)) + 1))
    for e in extra:
        if lo <= e <= hi: s.add(round(e, 4))
    if fine:
        a, b, st = fine
        s |= set(round(a + i * st, 4) for i in range(int(round((b - a) / st)) + 1) if lo <= a + i * st <= hi)
    return sorted(s)

def heightfield(name, xs, ys, parent=None):
    V, F, MI = [], [], []
    nx = len(xs)
    for y in ys:
        for x in xs:
            V.append((x, y, hz(x, y)))
    for j in range(len(ys) - 1):
        for i in range(nx - 1):
            a = j * nx + i
            F.append((a, a + 1, a + nx + 1, a + nx))
            MI.append(zone((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2))
    o = mesh_obj(name, V, F, [M['soil'], M['dike'], M['mud']], parent=parent)
    for p, mi in zip(o.data.polygons, MI): p.material_index = mi
    return o

def build_ground(front):
    brk = []
    for h in (PX, PY):
        brk += [h - SLOPE, h, h + DIKE_W, h + DIKE_W + OUTS, h - SLOPE / 2, h + DIKE_W + OUTS / 2]
    brk = brk + [-v for v in brk]
    xs = _axis(-45, 45, brk, 1.0, (-PX - 2, PX + 2, 0.5))
    ysb = _axis(0, 45, brk, 1.0, (0, PY + 2, 0.5))
    ysf = _axis(-30, 0, brk, 1.0, (-PY - 2, 0, 0.5))
    back = heightfield('TerrainBack', xs, ysb)
    frt = heightfield('TerrainFront', xs, ysf, parent=front)
    # x-ray section face along y = 0 (faces -y)
    V, F = [], []
    for i, x in enumerate(xs):
        V += [(x, 0.0, hz(x, 0.0)), (x, 0.0, SEC_BOT)]
    for i in range(len(xs) - 1):
        a = 2 * i
        F.append((a, a + 1, a + 3, a + 2))
    sec = mesh_obj('SoilSection', V, F, M['soil_cut'])
    show(sec, False)
    # water: surface halves + glass-tank section
    def wplane(name, y0, y1, parent=None):
        nx_, ny_ = 20, 8
        V, F = [], []
        for j in range(ny_ + 1):
            for i in range(nx_ + 1):
                V.append((-WX + 2 * WX * i / nx_, y0 + (y1 - y0) * j / ny_, WZ))
        for j in range(ny_):
            for i in range(nx_):
                a = j * (nx_ + 1) + i
                F.append((a, a + 1, a + nx_ + 2, a + nx_ + 1))
        return mesh_obj(name, V, F, M['water'], parent=parent)
    wb = wplane('WaterBack', 0.0, WY)
    wf = wplane('WaterFront', -WY, 0.0, parent=front)
    bx = PX - SLOPE
    ws = mesh_obj('WaterSection', [(-WX, -0.004, WZ), (-bx, -0.004, -DEPTH + 0.004), (bx, -0.004, -DEPTH + 0.004), (WX, -0.004, WZ)],
                  [(0, 1, 2, 3)], M['water_sec'])
    show(ws, False)
    # lawn patches + tufts outside the pond and dikes
    keep = lambda x, y: abs(x) < PX + DIKE_W + OUTS + 0.4 and abs(y) < PY + DIKE_W + OUTS + 0.4
    for (x, y, r) in [(-8.6, -4.2, 2.4), (8.4, -3.8, 2.2), (-2.5, 8.4, 2.8), (-11, 3, 3.0), (10.4, 2.8, 2.0), (1.5, -7.5, 2.6)]:
        n = 14; Vv = [(x, y, 0.012)]; Ff = []
        for i in range(n):
            a = 2 * math.pi * i / n; rr = r * random.uniform(0.75, 1.1)
            Vv.append((x + rr * math.cos(a), y + rr * math.sin(a) * 0.7, 0.012))
        for i in range(n): Ff.append((0, 1 + i, 1 + (i + 1) % n))
        mesh_obj('Lawn', Vv, Ff, M['grass'], parent=front if y < 0 else None)
    Vt, Ft = [], []
    for k in range(6):
        a = k * math.pi / 3; ox, oy = 0.05 * math.cos(a), 0.05 * math.sin(a)
        b = len(Vt); h = random.uniform(0.18, 0.3); tx, ty = 0.12 * math.cos(a), 0.12 * math.sin(a)
        Vt += [(ox - 0.02 * math.sin(a), oy + 0.02 * math.cos(a), 0), (ox + 0.02 * math.sin(a), oy - 0.02 * math.cos(a), 0), (ox + tx, oy + ty, h)]
        Ft.append((b, b + 1, b + 2))
    tuft = mesh_obj('Tuft', Vt, Ft, M['leaf2'])
    for i in range(260):
        x = random.uniform(-14, 14); y = random.uniform(-10, 11)
        if keep(x, y) and not (abs(max(abs(x) - PX, abs(y) - PY) - DIKE_W / 2) < DIKE_W / 2 and random.random() < 0.5):
            continue
        o = tuft.copy(); bpy.context.scene.collection.objects.link(o)
        o.location = (x, y, hz(x, y)); o.rotation_euler.z = random.uniform(0, 6.3); o.scale = [random.uniform(0.7, 1.5)] * 3
        if y < 0: o.parent = front
    return dict(back=back, front=frt, section=sec, water_back=wb, water_front=wf, water_section=ws)

def build_fence(front):
    b, bf = Boxes(), Boxes()
    y = 12.0
    for i in range(-32, 33):
        x = i * 0.42; h = 1.6 + 0.06 * math.sin(i * 1.7)
        b.add((x, y, h / 2), (0.3, 0.05, h))
    for z in (0.45, 1.25):
        b.add((0, y - 0.05, z), (27, 0.05, 0.09))
    for sx in (-13.5, 13.5):
        for i in range(0, 52):
            yy = -9.5 + i * 0.42
            (bf if yy < 0 else b).add((sx, yy, 0.8), (0.05, 0.3, 1.6))
        for z in (0.45, 1.25):
            b.add((sx + 0.05, 6.0, z), (0.05, 12.0, 0.09))
            bf.add((sx + 0.05, -4.75, z), (0.05, 9.5, 0.09))
    b.build('Fence', [M['fence']])
    bf.build('FenceFront', [M['fence']], parent=front)
    box('FenceSign', (1.6, 0.04, 0.44), (4.6, 11.93, 1.05), M['sign'])
    text('FenceSignText', BRAND, (4.6, 11.90, 1.05), 0.25, M['brand'], extrude=0.006)

def banana_tree(loc, h=2.4, s=1.0, parent=None):
    root = empty('Banana', loc, parent)
    cyl('trunk', 0.13 * s, h * s, (0, 0, 0), M['banana_trunk'], verts=12, r2=0.09 * s, parent=root, base=True)
    n = 8
    for i in range(n):
        lf = leaf_mesh('bleaf', random.uniform(1.4, 1.9) * s, 0.55 * s, random.uniform(0.5, 1.0) * s, M['leaf'] if i % 2 else M['leaf2'], seg=12)
        lf.parent = root; lf.location = (0, 0, h * s * random.uniform(0.92, 1.02))
        lf.rotation_euler = (random.uniform(-0.1, 0.1), -random.uniform(0.3, 0.9), 2 * math.pi * i / n + random.uniform(-0.3, 0.3))
    return root

def coconut_tree(loc, h=6.5, lean=0.25, rz=0.0, parent=None):
    root = empty('Coconut', loc, parent); root.rotation_euler.z = rz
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

def build_vegetation(front):
    for (x, y, s) in [(-11.0, 7.6, 1.1), (-4.4, 9.6, 1.0), (8.6, 9.0, 1.15), (-12.0, 1.0, 0.9), (10.6, 4.8, 0.85),
                      (11.2, -2.2, 1.0), (1.6, 10.6, 0.8), (-12.4, -6.0, 1.0), (12.0, -6.5, 0.9), (-6.0, -7.8, 0.95), (7.6, -8.4, 1.0)]:
        banana_tree((x, y, 0), 2.3, s, parent=front if y < 0 else None)
    for (x, y) in [(-9.8, 4.4), (9.0, 1.4), (-1.0, 7.6), (4.0, 8.2), (-10.4, -2.4), (9.6, -5.4)]:
        for k in range(4):
            sphere('bush', random.uniform(0.3, 0.5), (x + random.uniform(-0.4, 0.4), y + random.uniform(-0.3, 0.3), random.uniform(0.15, 0.3)),
                   M['leaf'] if k % 2 else M['leaf2'], seg=12, parent=front if y < 0 else None)
    for i in range(40):
        x, y = random.choice([(-8.6, -4.2), (8.4, -3.8), (-11, 3)]); r = random.uniform(0, 1.8); a = random.uniform(0, 6.3)
        yy = y + 0.7 * r * math.sin(a)
        sphere('flower', 0.05, (x + r * math.cos(a), yy, 0.08), M['flower'] if i % 3 else M['pot'], seg=8, parent=front if yy < 0 else None)
    for (x, y, h, lean, rz) in [(-9.0, 13.5, 7.0, 0.35, 0.4), (-2.5, 14.5, 8.0, 0.2, 2.0), (3.5, 14.0, 7.5, 0.3, 2.8),
                                (10.0, 13.0, 6.8, 0.4, 3.6), (14, 16, 8, 0.2, 1.0), (-15, 15, 7.5, 0.3, 0.2), (12.2, 7.4, 7.2, 0.3, 2.4)]:
        coconut_tree((x, y, 0), h, lean, rz)
    for (x, y, sx, sz, m) in [(-25, 64, 30, 12, 'hill2'), (10, 74, 40, 16, 'hill2'), (30, 59, 25, 10, 'hill'), (-5, 49, 22, 7, 'hill')]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=(x, y, -2))
        o = bpy.context.object; o.scale = (sx, 10, sz); o.data.materials.append(M[m]); _smooth(o, 3.1)
    for i in range(40):
        x = random.uniform(-32, 32); y = random.uniform(22, 34)
        sphere('fartree', random.uniform(1.5, 3.0), (x, y, random.uniform(1.0, 2.5)), M['leaf_far'], seg=10)

def build_house():
    """Small CHB house with a red hip roof, behind the pond on the left, facing the pond (-y)."""
    root = empty('House', (-8.2, 8.6, 0))
    W_, D_, H_ = 4.4, 3.6, 2.6
    box('HSlab', (W_ + 0.4, D_ + 0.4, 0.2), (0, 0, 0.1), M['concrete'], parent=root)
    box('HWalls', (W_, D_, H_), (0, 0, 0.2 + H_ / 2), M['wall'], parent=root)
    ov = 0.45; zr = 0.2 + H_; rh = 1.35
    x0, x1, y0, y1 = -W_ / 2 - ov, W_ / 2 + ov, -D_ / 2 - ov, D_ / 2 + ov
    rx = (W_ - D_) / 2
    V = [(x0, y0, zr), (x1, y0, zr), (x1, y1, zr), (x0, y1, zr), (-rx, 0, zr + rh), (rx, 0, zr + rh)]
    F = [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)]
    r = mesh_obj('HRoof', V, F, M['roof'], parent=root)
    sm = r.modifiers.new('thick', 'SOLIDIFY'); sm.thickness = 0.06
    box('HDoor', (0.9, 0.06, 2.0), (-0.9, -D_ / 2 - 0.03, 1.2), M['door'], parent=root)
    for wx in (0.9,):
        box('HWinTrim', (1.3, 0.05, 1.1), (wx, -D_ / 2 - 0.03, 1.7), M['trim'], parent=root)
        box('HWin', (1.12, 0.06, 0.92), (wx, -D_ / 2 - 0.04, 1.7), M['housewin'], parent=root)
    box('HWinSide', (0.05, 1.0, 0.9), (W_ / 2 + 0.03, 0.2, 1.7), M['housewin'], parent=root)
    for px in (-2.0, 0.0):
        cyl('Pot', 0.17, 0.3, (px, -D_ / 2 - 0.45, 0), M['pot'], verts=16, r2=0.13, base=True, parent=root)
    return root


# ---------------- pond life ----------------
def fish_mesh():
    """Low-poly tilapia, head toward +X, length 0.46 m.  Materials: 0 body, 1 fin, 2 eye, 3 eye ring."""
    L = 0.46; n = 12; m = 18
    V, F, MI = [], [], []
    def hw(t):          # t = 0 tail .. 1 snout
        h = 0.40 * L * (math.sin(math.pi * min(1, (t - 0.12) / 0.88)) ** 0.7 if t > 0.12 else 0.0) + 0.06 * L
        w = 0.13 * L * (math.sin(math.pi * min(1, (t - 0.12) / 0.88)) ** 0.8 if t > 0.12 else 0.0) + 0.02 * L
        if t > 0.85: k = (1 - t) / 0.15; h *= 0.35 + 0.65 * k; w *= 0.35 + 0.65 * k
        return h / 2, w / 2
    for i in range(m + 1):
        t = i / m; x = (t - 0.5) * L
        h, w = hw(t)
        zc = 0.015 * L * math.sin(math.pi * t)
        for j in range(n):
            a = 2 * math.pi * j / n
            V.append((x, w * math.sin(a), zc + h * math.cos(a)))
    for i in range(m):
        for j in range(n):
            a = i * n + j; b = i * n + (j + 1) % n
            F.append((a, b, b + n, a + n)); MI.append(0)
    tip = len(V); V.append((0.5 * L + 0.01, 0, -0.01 * L))
    for j in range(n):
        F.append((m * n + j, m * n + (j + 1) % n, tip)); MI.append(0)
    tail = len(V); V.append((-0.5 * L, 0, 0))
    for j in range(n):
        F.append(((j + 1) % n, j, tail)); MI.append(0)
    def fin(pts):
        b = len(V)
        for p in pts: V.append(p)
        F.append(tuple(range(b, b + len(pts)))); MI.append(1)
    x0 = -0.5 * L
    fin([(x0 + 0.02, 0, 0), (x0 - 0.15 * L, 0, 0.17 * L), (x0 - 0.12 * L, 0, 0), (x0 - 0.15 * L, 0, -0.17 * L)])     # tail
    dz = lambda t: hw(t)[0] + 0.015 * L * math.sin(math.pi * t)
    fin([((0.25 - 0.5) * L, 0, dz(0.25) - 0.01), ((0.30 - 0.5) * L, 0, dz(0.30) + 0.12 * L),
         ((0.70 - 0.5) * L, 0, dz(0.70) + 0.10 * L), ((0.80 - 0.5) * L, 0, dz(0.80) - 0.01)])                        # dorsal
    fin([((0.22 - 0.5) * L, 0, -dz(0.22) + 0.01), ((0.30 - 0.5) * L, 0, -dz(0.30) - 0.08 * L),
         ((0.48 - 0.5) * L, 0, -dz(0.48) + 0.01)])                                                                    # anal
    for s in (-1, 1):
        fin([(0.16 * L, s * 0.045 * L, -0.06 * L), (0.02 * L, s * 0.11 * L, -0.11 * L), (0.06 * L, s * 0.05 * L, -0.12 * L)])  # pectoral
    o = mesh_obj('FishMesh', V, F, [M['fish'], M['fin'], M['eye'], M['eyering']], smooth=True)
    for p, mi in zip(o.data.polygons, MI): p.material_index = mi
    try: o.data.set_sharp_from_angle(angle=1.2)
    except Exception: pass
    for s in (-1, 1):
        e = Boxes()
        e.cyl((0.0, 0, 0), 0.026 * L / 0.46 * 0.46 * 1.0, 0.004, n=12, rx=math.pi / 2, mi=1)
        e.cyl((0.0, 0, s * 0.003), 0.016, 0.004, n=10, rx=math.pi / 2, mi=0)
        eo = e.build('FishEye', [M['eye'], M['eyering']], parent=o)
        h, w = hw(0.83)
        eo.location = (0.33 * L, s * (w * 0.92), 0.06 * L)
    return o

def place_fish(src, name, loc, rz=0.0, ry=0.0, scale=1.0, parent=None):
    o = src.copy(); o.data = src.data; o.name = name
    bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (0, ry, rz); o.scale = (scale,) * 3
    o.hide_render = o.hide_viewport = False
    for ch in src.children:
        c = ch.copy(); bpy.context.scene.collection.objects.link(c); c.parent = o
        c.hide_render = c.hide_viewport = False
    return link(o, parent)

def in_water(x, y, z, pad=0.1):
    return WZ - 0.04 > z > -DEPTH + pad and abs(x) < _half(PX, z) - pad and abs(y) < _half(PY, z) - pad

def rand_water_point(y0, y1, zbias=1.0, pad=0.1):
    while True:
        x = random.uniform(-WX, WX); y = random.uniform(y0, y1)
        z = WZ - (WZ + DEPTH) * (random.random() ** zbias)
        if in_water(x, y, z, pad): return (x, y, z)

def build_pond_life():
    src = fish_mesh(); src.location = (0, 0, -20); show(src, False)
    school = empty('FishSchool'); piping = empty('FishPiping'); extra = empty('FishExtra')
    fish = []
    for i in range(30):
        p = rand_water_point(0.35, WY, 0.9, pad=0.35)
        fish.append(place_fish(src, f'Fish_{i}', p, rz=random.uniform(0, 6.28), ry=random.uniform(-0.15, 0.15),
                               scale=random.uniform(0.85, 1.1), parent=school))
    pip = []
    for i, (x, y, rz) in enumerate([(-1.6, 0.9, 0.3), (-0.4, 0.45, 2.2), (0.9, 0.6, 1.2), (2.1, 1.0, -0.4), (-2.8, 0.5, 2.9),
                                     (1.5, 0.35, 0.8), (-3.6, 1.1, 2.6), (3.3, 0.55, 3.6)]):
        f = place_fish(src, f'FishPipe_{i}', (x, y, WZ - 0.13), rz=rz, ry=-0.75, parent=piping)
        pip.append(f)
        rp = Boxes(); n = 24
        for k in range(n):
            a = 2 * math.pi * k / n
            rp.add((0.16 * math.cos(a), 0.16 * math.sin(a), 0), (0.022, 0.045, 0.004), rz=a)
        r = rp.build(f'Ripple_{i}', [M['ripple']], parent=piping)
        hx = 0.21 * math.cos(rz); hy = 0.21 * math.sin(rz)
        r.location = (x + hx, y + hy, WZ + 0.006)
    show(piping, False)
    ext = []
    for i in range(40):
        p = rand_water_point(-WY + 0.4, WY, 0.9, pad=0.35)
        ext.append(place_fish(src, f'FishX_{i}', p, rz=random.uniform(0, 6.28), scale=random.uniform(0.8, 1.05), parent=extra))
    show(extra, False)
    # O2 dots (back half, visible in x-ray): rank decides which disappear first
    b = Boxes()
    for i in range(380):
        p = rand_water_point(0.12, WY, 1.0, pad=0.06)
        b.dot(p, random.uniform(0.018, 0.028), attrs={'rank': random.random()})
    o2 = b.build('O2Dots', [M['o2dot']], smooth=False)
    # algae flecks (mostly near the surface)
    b = Boxes()
    for i in range(420):
        p = rand_water_point(0.12, WY, 0.45, pad=0.05)
        b.dot(p, random.uniform(0.014, 0.024), squash=0.35, attrs={'rank': random.random()})
    algae = b.build('Algae', [M['algae']])
    # bacteria on the bottom mud
    b = Boxes()
    for i in range(100):
        x = random.uniform(-(PX - SLOPE), PX - SLOPE); y = random.uniform(0.1, PY - SLOPE)
        b.add((x, y, -DEPTH + 0.015), (0.035, 0.011, 0.011), rz=random.uniform(0, 3.14))
    bact = b.build('Bacteria', [M['bacteria']])
    for o in (o2, algae, bact): show(o, False)       # inside the water: only shown in x-ray shots
    return dict(fish_src=src, school=school, fish=fish, piping=piping, pipe_fish=pip, extra=extra, extra_fish=ext,
                o2=o2, algae=algae, bacteria=bact)


# ---------------- paddlewheel aerator ----------------
def build_aerator(name='Aerator', loc=AER, rz=0.0):
    """1 hp paddlewheel: motor + gearbox on a frame, 3 floats along y, two 8-blade wheels on a shaft along x.
    Pushes water toward local -y.  Wheels: '<name>_Wheel_L/R' empties (rotate about local X)."""
    root = empty(name, tuple(loc), rot=(0, 0, rz))
    fr = Boxes()
    for x in (-1.3, 0.0, 1.3):
        fr.cyl((x, 0, 0.03), 0.17, 1.5, n=14, rx=math.pi / 2, mi=1)        # floats (half submerged)
        fr.add((x, 0, 0.21), (0.08, 1.2, 0.05), mi=0)                         # float saddle rail
    fr.add((0, 0.45, 0.24), (2.7, 0.06, 0.06), mi=0); fr.add((0, -0.45, 0.24), (2.7, 0.06, 0.06), mi=0)
    for x in (-1.3, 1.3):
        fr.add((x, 0, 0.36), (0.08, 0.08, 0.24), mi=0)                         # shaft bearing posts
    fr.cyl((0, 0, 0.42), 0.025, 2.7, n=10, ry=math.pi / 2, mi=0)              # shaft
    for (cx, cy) in ((-1.3, 0.62), (-1.3, -0.62), (1.3, 0.62), (1.3, -0.62), (0, 0.62), (0, -0.62)):
        fr.cyl((cx, cy, 0.03), 0.17, 0.02, n=14, rx=math.pi / 2, mi=2)         # float end caps
    fr.build(name + '_Frame', [M['galv'], M['float'], M['blue']], parent=root)
    mt = Boxes()
    mt.cyl((0, 0.05, 0.62), 0.15, 0.36, n=18, rx=math.pi / 2, mi=0)           # motor body (axis along y)
    for k in range(10):
        a = 2 * math.pi * k / 10
        mt.add((0.155 * math.cos(a), 0.05, 0.62 + 0.155 * math.sin(a)), (0.012, 0.3, 0.012), mi=0)   # cooling fins
    mt.cyl((0, 0.26, 0.62), 0.11, 0.06, n=16, rx=math.pi / 2, mi=1)           # fan cover
    mt.add((0, -0.24, 0.48), (0.34, 0.24, 0.30), mi=1)                         # gearbox
    mt.add((0, 0.05, 0.40), (0.42, 0.55, 0.04), mi=1)                          # motor plate
    mt.add((0.16, 0.05, 0.78), (0.08, 0.12, 0.07), mi=2)                       # junction box
    mt.build(name + '_Motor', [M['motor'], M['galv'], M['grey']], parent=root)
    wheels = []
    for side, x in (('L', -0.65), ('R', 0.65)):
        w = empty(f'{name}_Wheel_{side}', (x, 0, 0.42), root)
        b = Boxes()
        b.cyl((0, 0, 0), 0.09, 0.5, n=12, ry=math.pi / 2, mi=1)               # hub
        for k in range(8):
            a = 2 * math.pi * k / 8
            r0, r1 = 0.09, 0.40
            c = ((r0 + r1) / 2 * math.cos(a), (r0 + r1) / 2 * math.sin(a))
            b.add((0, c[0], c[1]), (0.48, r1 - r0, 0.02), rx=a, mi=0)           # paddle blade (radial)
            b.add((0, r1 * math.cos(a), r1 * math.sin(a)), (0.48, 0.03, 0.06), rx=a, mi=0)   # blade lip
            for xx in (-0.15, 0.0, 0.15):                                        # perforations (dark dots)
                b.cyl((xx, 0.28 * math.cos(a), 0.28 * math.sin(a)), 0.025, 0.024, n=8, rx=a + math.pi / 2, mi=1)
        for xx in (-0.25, 0.25):
            for k in range(24):                                                  # open side rings
                a = 2 * math.pi * (k + 0.5) / 24
                b.add((xx, 0.40 * math.cos(a), 0.40 * math.sin(a)), (0.012, 0.11, 0.025), rx=a + math.pi / 2, mi=1)
            for k in range(4):                                                   # spokes
                a = 2 * math.pi * k / 4 + 0.39
                b.add((xx, 0.245 * math.cos(a), 0.245 * math.sin(a)), (0.012, 0.31, 0.02), rx=a, mi=1)
        b.build(f'{name}_WheelMesh_{side}', [M['paddle'], M['galv']], parent=w)
        w['axis'] = 'X'
        wheels.append(w)
    # spray: droplets flung from each wheel toward -y, with 'phase' along the arc
    sp = Boxes()
    for w in wheels:
        x0 = w.location.x
        for tr in range(40):
            vy = random.uniform(1.6, 3.4); vz = random.uniform(1.0, 2.6); xj = random.uniform(-0.25, 0.25)
            off = random.random()
            T = (vz + math.sqrt(vz * vz + 2 * 9.8 * 0.35)) / 9.8
            nseg = 14
            for k in range(nseg):
                s = T * k / nseg
                p = (x0 + xj * (1 + s), -0.36 - vy * s, 0.08 + vz * s - 4.9 * s * s)
                if p[2] < -0.02: break
                sp.dot(p, random.uniform(0.011, 0.022), attrs={'phase': k / nseg + off})
    spray = sp.build(name + '_Spray', [M['spray']], parent=root)
    foams = []
    for w in wheels:
        bpy.ops.mesh.primitive_circle_add(vertices=24, radius=1.0, fill_type='TRIFAN', location=(0, 0, 0))
        f = bpy.context.object; f.name = name + '_Foam'; f.data.materials.append(M['foam'])
        f.parent = root; f.location = (w.location.x, -0.95, -WZ + WZ + 0.012); f.scale = (0.55, 0.95, 1)
        foams.append(f)
    return dict(root=root, wheels=wheels, spray=spray, foams=foams)


# ---------------- power line, meter, timer ----------------
def build_power():
    out = {}
    # wooden pole with cross-arm and insulators
    pole = empty('Pole', tuple(POLE))
    cyl('PoleShaft', 0.13, 6.5, (0, 0, 0), M['wood'], verts=12, r2=0.1, base=True, parent=pole)
    box('PoleArm', (1.4, 0.1, 0.1), (0, 0, 6.0), M['wood'], parent=pole)
    for x in (-0.55, 0.55):
        cyl('Insul', 0.05, 0.14, (x, 0, 6.12), M['white'], verts=10, parent=pole)
    # control post on the back dike: kWh meter (top) + timer/breaker box (below) + brand plate
    cp = empty('CtrlPost', tuple(CTRL))
    box('CtrlPostWood', (0.12, 0.12, 2.0), (0, 0.08, 1.0 - 0.2), M['wood'], parent=cp)
    box('CtrlBoard', (0.62, 0.03, 1.15), (0, 0.0, 1.05), M['wood'], parent=cp)
    # kWh meter: base + glass dome + rotating disc
    mtr = empty('KwhMeter', (0, -0.04, 1.42), cp)
    box('MeterBase', (0.26, 0.06, 0.3), (0, 0, 0), M['grey'], parent=mtr)
    cyl('MeterFace', 0.1, 0.02, (0, -0.04, 0.02), M['white'], verts=24, rot=(math.pi / 2, 0, 0), parent=mtr)
    cyl('MeterGlass', 0.115, 0.1, (0, -0.07, 0.02), M['glass'], verts=24, rot=(math.pi / 2, 0, 0), parent=mtr)
    disc = cyl('MeterDisc', 0.06, 0.006, (0, -0.056, -0.02), M['galv'], verts=24, rot=(math.pi / 2, 0, 0), parent=mtr)
    box('MeterMark', (0.014, 0.03, 0.008), (0, 0.04, 0.004), M['red'], parent=disc)
    text('MeterKwh', 'kWh', (0, -0.052, 0.075), 0.03, M['brand'], extrude=0.002, parent=mtr)
    out['meter_disc'] = disc
    # timer box (grey, dial with 24 h ticks and an on-window)
    tb = empty('TimerBox', (0, -0.06, 0.88), cp)
    box('TimerCase', (0.40, 0.12, 0.46), (0, 0, 0), M['grey'], parent=tb)
    cyl('TimerDialFace', 0.13, 0.012, (0, -0.066, 0.04), M['white'], verts=32, rot=(math.pi / 2, 0, 0), parent=tb)
    dial = empty('TimerDial', (0, -0.075, 0.04), tb, rot=(math.pi / 2, 0, 0))
    db = Boxes()
    for h in range(24):
        a = 2 * math.pi * h / 24
        db.add((0.105 * math.sin(a), 0.105 * math.cos(a), 0), (0.006, 0.022 if h % 6 else 0.035, 0.004), rz=-a, mi=0)
    for h in range(22, 30):       # ON segment 10 PM -> 6 AM (pins pushed in)
        a = 2 * math.pi * (h % 24) / 24
        db.add((0.122 * math.sin(a), 0.122 * math.cos(a), 0.003), (0.03, 0.014, 0.01), rz=-a, mi=1)
    db.build('TimerTicks', [M['brand'], M['red']], parent=dial)
    for nm, h in (('12', 0), ('6', 6), ('12', 12), ('6', 18)):
        a = 2 * math.pi * h / 24
        t = text(f'TimerNum_{h}', nm, (0.072 * math.sin(a), 0.072 * math.cos(a), 0.002), 0.03, M['brand'], rot=(0, 0, 0), extrude=0.001, parent=dial)
    cyl('TimerKnob', 0.03, 0.03, (0, -0.012, 0), M['brand'], verts=16, rot=(math.pi / 2, 0, 0), parent=dial)
    hand = box('TimerHand', (0.008, 0.09, 0.006), (0, 0.04, 0.012), M['red'], parent=dial)
    out['timer_dial'] = dial
    text('TimerLbl', 'TIMER', (0, -0.062, -0.17), 0.05, M['brand'], extrude=0.002, parent=tb)
    # breaker switch on the side
    box('Breaker', (0.08, 0.1, 0.12), (0.26, 0, 0.0), M['brand'], parent=tb)
    lever = box('BreakerLever', (0.02, 0.05, 0.05), (0.26, -0.06, 0.02), M['red'], parent=tb)
    out['breaker'] = lever
    # brand plate
    box('BrandPlate', (0.62, 0.012, 0.11), (0, -0.04, 0.52), M['sign'], parent=cp)
    text('BrandPlateTxt', BRAND, (0, -0.048, 0.52), 0.065, M['brand'], extrude=0.002, parent=cp)
    # bills (hidden; shots show them in front of the timer box)
    for nm, body, m in (('Bill8400', '₱8,400 / buwan', M['digits_red']), ('Bill2800', '₱2,800 / buwan', M['digits'])):
        b = empty(nm, (0, -0.25, 0.85), cp)
        box(nm + 'Paper', (0.56, 0.01, 0.24), (0, 0, 0), M['sign'], parent=b)
        text(nm + 'Txt', body, (0, -0.008, 0.0), 0.06, M['brand'], extrude=0.002, parent=b)
        show(b, False); out[nm] = b
    # cables: pole -> meter, box -> down -> along dike -> aerator motor
    w = curve('LineDrop', sag(POLE + Vector((0.55, 0, 6.1)), CTRL + Vector((0, -0.02, 1.58)), 18, 0.6), 0.012, M['cable'])
    w2 = curve('LineHouse', sag(POLE + Vector((-0.55, 0, 6.1)), Vector((-8.2 + 2.6, 8.6 - 1.8, 2.9)), 30, 1.2), 0.012, M['cable'])
    c = CTRL
    pts = [c + Vector((-0.24, -0.06, 0.7)), c + Vector((-0.36, -0.1, 0.35)), c + Vector((-0.4, -0.12, 0.02)), Vector((1.2, PY + 0.3, DIKE_H + 0.02)),
           Vector((0.5, PY - 0.1, DIKE_H - 0.05)), Vector((0.3, PY - 0.8, WZ + 0.02)), AER + Vector((0.2, 0.0, 0.1)), AER + Vector((0.12, 0.05, 0.62))]
    out['cable'] = curve('AerCable', [tuple(p) for p in pts], 0.014, M['cable'])
    # ground rod + clamp + green/yellow wire, warning sign
    gr = empty('GroundRod', tuple(CTRL + Vector((0.55, -0.15, 0))))
    cyl('RodShaft', 0.012, 1.4, (0, 0, -1.1), M['copper'], verts=10, base=True, parent=gr)
    box('RodClamp', (0.05, 0.05, 0.04), (0, 0, 0.24), M['galv'], parent=gr)
    out['ground_rod'] = gr
    curve('GroundWire', [tuple(CTRL + Vector((0.2, -0.1, 0.8))), tuple(CTRL + Vector((0.45, -0.15, 0.4))), tuple(CTRL + Vector((0.55, -0.15, 0.26)))],
          0.007, mat('gy', (0.3, 0.65, 0.15), 0.5))
    ws = empty('WarnSign', tuple(CTRL + Vector((-0.75, -0.1, 0))))
    box('WarnPost', (0.06, 0.06, 1.2), (0, 0.04, 0.6), M['wood'], parent=ws)
    sg = box('WarnPlate', (0.46, 0.02, 0.46), (0, 0, 1.12), M['yellow'], rot=(0, math.pi / 4, 0), parent=ws)
    text('WarnTxt1', 'INGAT', (0, -0.014, 1.17), 0.075, M['brand'], extrude=0.002, parent=ws)
    text('WarnTxt2', 'KURYENTE', (0, -0.014, 1.07), 0.055, M['brand'], extrude=0.002, parent=ws)
    box('WarnBolt', (0.03, 0.01, 0.09), (0, -0.013, 0.97), M['brand'], rot=(0, 0.4, 0), parent=ws)
    out['warn'] = ws
    return out


# ---------------- DO meter, generator, pump, sack, pail ----------------
def build_props(front):
    out = {}
    # DO meter on a stake on the front dike, screen facing -y, probe cable into the water
    dm = empty('DOMeter', tuple(DOM), front)
    box('DOStake', (0.05, 0.05, 0.9), (0, 0.05, 0.25), M['wood'], parent=dm)
    box('DOBody', (0.22, 0.07, 0.34), (0, 0, 0.62), M['yellow'], parent=dm)
    box('DOScreen', (0.18, 0.01, 0.13), (0, -0.036, 0.69), M['screen'], parent=dm)
    for x in (-0.05, 0.0, 0.05):
        cyl('DOBtn', 0.015, 0.01, (x, -0.036, 0.54), M['brand'], verts=10, rot=(math.pi / 2, 0, 0), parent=dm)
    text('DOLabel', 'DO', (0, -0.036, 0.765), 0.028, M['brand'], extrude=0.001, parent=dm)
    vals = {}
    for v in ('5.0', '4.0', '3.0', '2.0', '1.0'):
        good = float(v) >= 4.0
        t = text(f'DOVal_{v}', v, (0, -0.043, 0.70), 0.075, M['digits'] if good else M['digits_red'], extrude=0.001, parent=dm)
        t2 = text(f'DOUnit_{v}', 'mg/L', (0, -0.043, 0.645), 0.03, M['digits'] if good else M['digits_red'], extrude=0.001, parent=dm)
        t2.parent = t; t2.location = (0, -0.055, 0.0) ; t2.rotation_euler = (0, 0, 0)
        show(t, v == '5.0'); vals[v] = t; t['opt'] = 1
    out['do_vals'] = vals
    curve('DOProbeCable', [tuple(DOM + Vector((0.08, 0.02, 0.5))), tuple(DOM + Vector((0.2, 0.3, 0.3))),
                           (DOM.x + 0.3, -PY + 0.2, WZ + 0.05), (DOM.x + 0.35, -PY + 0.45, -0.5)], 0.008, M['cable'], parent=front)
    out['do'] = dm
    # generator (yellow tube frame, red tank) behind the back dike, right side, tagged
    g = empty('Generator', (4.3, PY + DIKE_W + OUTS + 0.55, 0.0))
    b = Boxes()
    for x in (-0.32, 0.32):
        for y in (-0.22, 0.22):
            b.cyl((x, y, 0.28), 0.018, 0.56, n=8, mi=0)
        b.cyl((x, 0, 0.56), 0.018, 0.44, n=8, rx=math.pi / 2, mi=0); b.cyl((x, 0, 0.02), 0.018, 0.44, n=8, rx=math.pi / 2, mi=0)
    for y in (-0.22, 0.22):
        b.cyl((0, y, 0.56), 0.018, 0.64, n=8, ry=math.pi / 2, mi=0)
    b.add((0, 0, 0.22), (0.46, 0.32, 0.3), mi=1)                 # engine
    b.add((0.08, 0, 0.48), (0.4, 0.3, 0.12), mi=2)               # fuel tank
    b.cyl((0.08, 0, 0.56), 0.04, 0.04, n=10, mi=3)               # tank cap
    b.cyl((-0.25, -0.1, 0.4), 0.04, 0.16, n=10, ry=math.pi / 2, mi=3)   # muffler
    b.add((0.0, -0.17, 0.25), (0.2, 0.02, 0.12), mi=3)           # outlet panel
    b.build('GenMesh', [M['yellow'], M['steel'], M['red'], M['brand']], parent=g)
    box('GenTag', (0.24, 0.004, 0.06), (0.0, -0.182, 0.34), M['sign'], parent=g)
    text('GenTagTxt', BRAND, (0.0, -0.186, 0.34), 0.032, M['brand'], extrude=0.001, parent=g)
    out['generator'] = g
    # pump with hose into the pond (front-left dike)
    p = empty('Pump', (-3.2, -PY - 0.5, DIKE_H), front)
    pb = Boxes()
    pb.cyl((0, 0, 0.16), 0.11, 0.22, n=16, ry=math.pi / 2, mi=0)
    pb.add((0, 0, 0.04), (0.36, 0.24, 0.05), mi=1)
    pb.cyl((0.16, 0, 0.16), 0.06, 0.1, n=12, ry=math.pi / 2, mi=1)
    pb.cyl((0, 0, 0.3), 0.035, 0.12, n=10, mi=1)
    pb.build('PumpMesh', [M['blue'], M['steel']], parent=p)
    hose = curve('PumpHose', [(-3.2, -PY - 0.5, DIKE_H + 0.36), (-3.2, -PY - 0.2, DIKE_H + 0.55), (-3.1, -PY + 0.35, DIKE_H + 0.45),
                              (-3.0, -PY + 0.75, WZ + 0.35)], 0.035, M['blue'], parent=front)
    st = Boxes()
    for k in range(120):
        s = random.uniform(0, 1)
        st.dot((-3.0 + random.uniform(-0.04, 0.04), -PY + 0.75 + 0.9 * s, WZ + 0.35 + 0.3 * s - 0.65 * s * s * 1.0),
               random.uniform(0.02, 0.035), attrs={'phase': s * 1.6})
    stream = st.build('PumpStream', [M['spray']], parent=front)
    out['pump'] = p; out['hose'] = hose; out['pump_stream'] = stream; stream['opt'] = 1
    show(stream, False)
    # feed sack + fingerling pail on the front dike
    s = empty('FeedSack', (-1.4, -PY - 0.5, DIKE_H), front)
    bpy.ops.mesh.primitive_cube_add(size=1); sk = bpy.context.object; sk.name = 'SackMesh'
    sk.scale = (0.45, 0.28, 0.6); sk.location = (0, 0, 0.3); sk.parent = s; sk.data.materials.append(M['sack'])
    bv = sk.modifiers.new('bevel', 'BEVEL'); bv.width = 0.25; bv.segments = 3
    text('SackTxt', 'FEEDS', (0, -0.145, 0.34), 0.085, M['red'], extrude=0.002, parent=s)
    out['sack'] = s
    pl = empty('Pail', (0.6, -PY - 0.45, DIKE_H), front)
    cyl('PailBody', 0.2, 0.32, (0, 0, 0), M['blue'], verts=20, r2=0.16, base=True, parent=pl)
    cyl('PailWater', 0.185, 0.01, (0, 0, 0.29), M['water'], verts=20, parent=pl)
    out['pail'] = pl
    return out


# ---------------- overlays ----------------
def loop_curve(name, cx, cy, rx, ry, z, m, n=64, r=0.03, turns=1.0, shrink=0.0):
    pts = []
    for i in range(int(n * turns) + 1):
        a = 2 * math.pi * i / n
        k = 1 - shrink * i / (n * turns)
        # rounded rectangle (superellipse)
        ca, sa = math.cos(a), math.sin(a)
        e = 0.35
        x = cx + rx * k * math.copysign(abs(ca) ** e, ca); y = cy + ry * k * math.copysign(abs(sa) ** e, sa)
        pts.append((x, y, z))
    cu = D.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for j, p in enumerate(pts): sp.points[j].co = (*p, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 2
    cu.bevel_factor_mapping_start = 'SPLINE'; cu.bevel_factor_mapping_end = 'SPLINE'
    cu.bevel_factor_start = 0.0; cu.bevel_factor_end = 1.0
    o = D.objects.new(name, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m)
    return o

def build_overlays():
    out = {}
    z = WZ + 0.03
    # full-pond circulation (aerator in the middle of the back side pushes toward the centre, water turns both ways)
    full = []
    for i, (rx, ry) in enumerate(((WX - 0.5, WY - 0.45), (WX - 1.3, WY - 1.05), (WX - 2.2, WY - 1.6))):
        o = loop_curve(f'FlowFull_{i}', 0, 0, rx, ry, z, M['flow'], r=0.035 - 0.006 * i)
        o.rotation_euler.z = math.pi * (i % 2); full.append(o)
    out['flow_full'] = full
    corner = []
    for i, r in enumerate((1.15, 0.75)):
        corner.append(loop_curve(f'FlowCorner_{i}', AER_CORNER.x + 0.6, AER_CORNER.y - 0.7, r * 1.2, r, z, M['flow'], r=0.03))
    out['flow_corner'] = corner
    # dead zone tint (far end)
    bpy.ops.mesh.primitive_circle_add(vertices=28, radius=1.0, fill_type='TRIFAN', location=(WX - 1.6, -WY + 1.3, WZ + 0.015))
    dz = bpy.context.object; dz.name = 'DeadZone'; dz.scale = (1.7, 1.25, 1); dz.data.materials.append(M['flow_dead'])
    out['dead'] = dz
    # 1 m grid over the water
    g = Boxes()
    for i in range(-4, 5):
        g.add((i * 1.0, 0, WZ + 0.025), (0.022, 2 * WY - 0.3, 0.01))
    for j in range(-2, 3):
        g.add((0, j * 1.0, WZ + 0.025), (2 * WX - 0.3, 0.022, 0.01))
    out['grid'] = g.build('Grid1m', [M['dim']])
    for k in ('dead', 'grid'): show(out[k], False)
    for o in full + corner: show(o, False)
    return out


def build_all():
    build_materials()
    bg, sun, moon = build_world()
    front = empty('FrontRig')
    ground = build_ground(front)
    build_fence(front)
    build_vegetation(front)
    house = build_house()
    life = build_pond_life()
    aer = build_aerator()
    aer2 = build_aerator('Aerator2', Vector((2.6, -PY + 1.4, WZ)), math.pi)
    show(aer2['root'], False)
    power = build_power()
    props = build_props(front)
    ov = build_overlays()
    return dict(bg=bg, sun=sun, moon=moon, front=front, ground=ground, house=house, life=life, aer=aer, aer2=aer2,
                power=power, props=props, ov=ov)
