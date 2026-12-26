"""facades of the buildings round the stadiums: 8 bays x 8 floors per picture, floor 0 is the ground floor
blender -b -P make_facades.py -- <out folder>   -> <kind>.png (walls neutral grey, tinted per building in the viewer) and <kind>-mask.png (red glass, green tinted wall)"""
import bpy, random, sys, math, os

OUT = sys.argv[sys.argv.index('--') + 1]
N, FLOOR, PX = 8, 2.9, 1024
BAY = {'panel': 3.0, 'flats': 3.2, 'house': 3.4, 'office': 3.0, 'hall': 5.0}
RISE = {'hall': 4.2}

def material(name, colour, mask=(0, 0, 0), rough=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputMaterial'); d = t.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (*colour, 1)
    if name.startswith(('wall', 'insul', 'concrete')):
        # streaks of dirt running down, and a little unevenness
        g = t.nodes.new('ShaderNodeTexCoord'); s = t.nodes.new('ShaderNodeMapping'); s.inputs['Scale'].default_value = (1.6, 1, .16); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.7; n.inputs['Detail'].default_value = 7
        r = t.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .72; r.inputs['To Min'].default_value = .74; r.inputs['To Max'].default_value = 1.05
        x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = colour
        t.links.new(g.outputs['Object'], s.inputs[0]); t.links.new(s.outputs[0], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], x.inputs['Scale']); t.links.new(x.outputs[0], d.inputs[0])
    t.links.new(d.outputs[0], out.inputs[0])
    f = bpy.data.materials.new(name + '#'); f.use_nodes = True; f.node_tree.nodes.clear()
    o = f.node_tree.nodes.new('ShaderNodeOutputMaterial'); e = f.node_tree.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*mask, 1); f.node_tree.links.new(e.outputs[0], o.inputs[0])
    return m

boxes = {}
def box(mat, x0, x1, z0, z1, y0, y1):
    """y goes into the wall, 0 is its face and minus sticks out"""
    if x1 <= x0 or z1 <= z0: return
    v, f = boxes.setdefault(mat, ([], [])); k = len(v)
    v += [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    f += [tuple(k + i for i in q) for q in ((0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5), (4, 5, 7, 6), (0, 2, 3, 1))]

def pane(x0, x1, z0, z1, y, R, parts=2, frame='frame', curtain=True):
    """a window: frame, sashes, the room behind"""
    w = .06
    box('glass', x0, x1, z0, z1, y + .1, y + .12)
    if curtain and R.random() < .75:
        k = R.choice([.25, .5, 1]); s = R.random() < .5
        box(R.choice(['curtain', 'curtain2', 'curtain3']), x0 if s else x1 - (x1 - x0) * k, x0 + (x1 - x0) * k if s else x1, z0, z1, y + .085, y + .1)
    if curtain and R.random() < .2: box('blind', x0, x1, z1 - (z1 - z0) * R.uniform(.3, .8), z1, y + .03, y + .05)
    for a, b, c, d in ((x0, x0 + w, z0, z1), (x1 - w, x1, z0, z1), (x0, x1, z0, z0 + w), (x0, x1, z1 - w, z1)): box(frame, a, b, c, d, y, y + .1)
    for i in range(1, parts):
        x = x0 + (x1 - x0) * i / parts; box(frame, x - w * .8, x + w * .8, z0, z1, y - .01, y + .1)

def wall(mat, x0, x1, z0, z1, holes, face=0, deep=.35):
    """a wall with rectangular holes, all of them inside and not touching"""
    xs = sorted({x0, x1, *[v for h in holes for v in h[:2]]}); zs = sorted({z0, z1, *[v for h in holes for v in h[2:4]]})
    for a, b in zip(xs, xs[1:]):
        for c, d in zip(zs, zs[1:]):
            if not any(h[0] <= a and b <= h[1] and h[2] <= c and d <= h[3] for h in holes): box(mat, a, b, c, d, face, deep)

def conditioner(x, z, R):
    box('metal', x, x + .8, z, z + .56, -.32, -.02); box('dark', x + .08, x + .5, z + .06, z + .5, -.33, -.31)

def railing(x0, x1, z, y, R, solid):
    if solid: box(solid, x0, x1, z, z + 1.0, y, y + .07); box('metal', x0, x1, z + 1.0, z + 1.05, y - .01, y + .08); return
    box('iron', x0, x1, z + .98, z + 1.03, y, y + .05); box('iron', x0, x1, z + .1, z + .14, y, y + .04)
    for i in range(int((x1 - x0) / .13)): box('iron', x0 + .05 + i * .13, x0 + .075 + i * .13, z + .1, z + 1, y + .01, y + .03)

def panel(i, j, x, z, w, R):
    """prefab block: panels with visible joints, loggias in every third bay pair, most of them glazed in by hand"""
    skin = 'wall' if R.random() < .8 else R.choice(['insul1', 'insul2', 'insul3'])
    if j == 0:
        if i % 4 == 1:
            wall('wall', x, x + w, z, z + FLOOR, [(x + .6, x + 2.4, z + .02, z + 2.4)]); box('door', x + .6, x + 2.4, z, z + 2.4, .2, .25); pane(x + .7, x + 1.45, z + .1, z + 2.2, .12, R, 1, 'dark', False); box('concrete', x + .2, x + 2.8, z + 2.55, z + 2.7, -1.2, 0)
        else:
            wall('wall', x, x + w, z, z + FLOOR, [(x + .75, x + 2.25, z + 1.15, z + 2.45)]); pane(x + .75, x + 2.25, z + 1.15, z + 2.45, .12, R)
            for k in range(9): box('iron', x + .8 + k * .17, x + .82 + k * .17, z + 1.15, z + 2.45, .02, .04)
        box('concrete', x, x + w, z, z + .55, -.05, 0)
    elif i % 4 in (1, 2):
        solid = ('wall2', 'concrete', 'wall2')[i % 3]
        box('wall', x, x + .1, z, z + FLOOR, 0, 1.2); box('wall', x + w - .1, x + w, z, z + FLOOR, 0, 1.2); box('concrete', x, x + w, z - .08, z + .08, -.04, 1.2)
        wall('inner', x + .1, x + w - .1, z, z + FLOOR, [(x + .4, x + 1.2, z + .1, z + 2.3), (x + 1.4, x + 2.5, z + .95, z + 2.3)], 1.2, 1.4); pane(x + .4, x + 1.2, z + .1, z + 2.3, 1.25, R, 1); pane(x + 1.4, x + 2.5, z + .95, z + 2.3, 1.25, R)
        railing(x + .1, x + w - .1, z + .08, .0, R, solid)
        if R.random() < .62:
            pane(x + .1, x + w - .1, z + 1.12, z + FLOOR - .1, .02, R, R.choice([3, 4, 4, 5]), R.choice(['frame', 'frame', 'metal', 'brown']))
        elif R.random() < .6:
            for k in range(6): box(R.choice(['curtain', 'insul1', 'insul2', 'dark', 'curtain2']), x + .3 + k * .4, x + .6 + k * .4, z + 1.45, z + 2.3 + R.random() * .2, .3, .32)
        if R.random() < .3: conditioner(x + .3 + R.random() * 1.6, z + .2, R)
    else:
        wall(skin, x, x + w, z, z + FLOOR, [(x + .7, x + 2.3, z + .9, z + 2.4)], -.06 if skin != 'wall' else 0); pane(x + .7, x + 2.3, z + .9, z + 2.4, .12, R, R.choice([2, 2, 3]), R.choice(['frame', 'frame', 'frame', 'brown'])); box('metal', x + .65, x + 2.35, z + .85, z + .9, -.08, .1)
        if R.random() < .35: conditioner(x + .2 + R.random() * 1.8, z + .12, R)
    if j: box('joint', x, x + w, z - .02, z + .02, -.004, .01)
    box('joint', x - .02, x + .02, z, z + FLOOR, -.004, .01)

def flats(i, j, x, z, w, R):
    """plastered cooperative: shops or garages below, balconies that stick out"""
    if j == 0:
        if i % 8 == 3: wall('stone', x, x + w, z, z + FLOOR, [(x + .8, x + 2.4, z + .05, z + 2.4)]); pane(x + .8, x + 2.4, z + .05, z + 2.4, .3, R, 2, 'dark', False)
        elif i % 3 == 1: wall('stone', x, x + w, z, z + FLOOR, [(x + .3, x + 2.9, z + .02, z + 2.3)]); box('blind', x + .3, x + 2.9, z, z + 2.3, .2, .25); [box('joint', x + .3, x + 2.9, z + k * .19, z + .02 + k * .19, .19, .2) for k in range(12)]
        else: wall('stone', x, x + w, z, z + FLOOR, [(x + .25, x + 2.95, z + .45, z + 2.4)]); pane(x + .25, x + 2.95, z + .45, z + 2.4, .15, R, 2, 'dark', False)
        box('concrete', x, x + w, z + FLOOR - .18, z + FLOOR, -.12, 0)
    elif i % 4 in (0, 1):
        wall('wall', x, x + w, z, z + FLOOR, [(x + .35, x + 1.2, z + .1, z + 2.35), (x + 1.5, x + 2.7, z + .9, z + 2.35)]); pane(x + .35, x + 1.2, z + .1, z + 2.35, .15, R, 1); pane(x + 1.5, x + 2.7, z + .9, z + 2.35, .15, R)
        l, r = (x + .15, x + w) if i % 4 == 0 else (x, x + w - .15)
        box('concrete', l, r, z - .1, z + .08, -1.25, 0); railing(l, r, z + .08, -1.22, R, ['wall2', None, None][(i // 4 + j // 5) % 3])
        if R.random() < .3: pane(l, r, z + 1.13, z + FLOOR - .1, -1.2, R, 4, R.choice(['frame', 'brown', 'metal']))
        if R.random() < .3: conditioner(x + 1.6, z + .1, R)
    else:
        wall('wall', x, x + w, z, z + FLOOR, [(x + .8, x + 2.4, z + .9, z + 2.4)]); pane(x + .8, x + 2.4, z + .9, z + 2.4, .15, R, R.choice([2, 2, 3]), R.choice(['frame', 'frame', 'brown'])); box('concrete', x + .72, x + 2.48, z + .84, z + .9, -.08, .1)
        if R.random() < .35: conditioner(x + .1 + R.random() * 1.9, z + .1, R)

def house(i, j, x, z, w, R):
    if j == 0:
        if i % 4 == 2: wall('wall', x, x + w, z, z + FLOOR, [(x + 1.1, x + 2.1, z + .15, z + 2.35)]); box('brown', x + 1.1, x + 2.1, z + .1, z + 2.35, .2, .25); box('concrete', x + .7, x + 2.5, z, z + .15, -.8, 0); box('tile', x + .7, x + 2.5, z + 2.5, z + 2.58, -.9, 0)
        elif i % 4 == 3: wall('wall', x, x + w, z, z + FLOOR, [(x + .4, x + 3, z + .02, z + 2.2)]); box('blind', x + .4, x + 3, z, z + 2.2, .15, .2); [box('joint', x + .4, x + 3, z + k * .44, z + .02 + k * .44, .14, .15) for k in range(5)]
        else: wall('wall', x, x + w, z, z + FLOOR, [(x + 1, x + 2.4, z + 1, z + 2.35)]); pane(x + 1, x + 2.4, z + 1, z + 2.35, .15, R)
        box('stone', x, x + w, z, z + .5, -.06, 0)
    elif i % 4 == 1 and j % 2:
        wall('wall', x, x + w, z, z + FLOOR, [(x + .4, x + 1.3, z + .1, z + 2.3), (x + 1.7, x + 2.9, z + .9, z + 2.3)]); pane(x + .4, x + 1.3, z + .1, z + 2.3, .15, R, 1); pane(x + 1.7, x + 2.9, z + .9, z + 2.3, .15, R); box('concrete', x, x + w, z - .08, z + .08, -1.1, 0); railing(x, x + w, z + .08, -1.08, R, None)
    elif i % 4 == 3 and R.random() < .6: box('wall', x, x + w, z, z + FLOOR, 0, .3)
    else:
        wall('wall', x, x + w, z, z + FLOOR, [(x + 1, x + 2.4, z + .9, z + 2.3)]); pane(x + 1, x + 2.4, z + .9, z + 2.3, .15, R, 2, R.choice(['frame', 'frame', 'brown'])); box('concrete', x + .92, x + 2.48, z + .84, z + .9, -.07, .1)
        if R.random() < .2: conditioner(x + .1, z + .2, R)

def office(i, j, x, z, w, R):
    if j == 0 and i % 8 in (3, 4):
        wall('stone', x, x + w, z, z + FLOOR, [(x + .1, x + 2.9, z + .05, z + 2.5)]); pane(x + .1, x + 2.9, z + .05, z + 2.5, .35, R, 3, 'dark', False); box('concrete', x, x + w, z + 2.6, z + 2.8, -1.6, 0)
    else:
        wall('stone' if j == 0 else 'wall', x, x + w, z, z + FLOOR, [(x + .2, x + 2.8, z + .85, z + 2.55)]); pane(x + .2, x + 2.8, z + .85, z + 2.55, .16, R, 3); box('concrete', x + .15, x + 2.85, z + .79, z + .85, -.06, .1)
        if R.random() < .12: conditioner(x + 1, z + .12, R)
    box('wall2', x - .14, x + .14, z, z + FLOOR, -.14, .1)

def hall(i, j, x, z, w, R):
    h = RISE['hall']
    if j == 0 and i % 4 == 1: wall('wall', x, x + w, z, z + h, [(x + .7, x + 4.3, z + .02, z + 3.6)]); box('metal', x + .7, x + 4.3, z, z + 3.6, .1, .15); [box('joint', x + .7, x + 4.3, z + k * .45, z + .03 + k * .45, .09, .1) for k in range(8)]
    elif j % 2 or i % 4 == 3: box('wall', x, x + w, z, z + h, 0, .2)
    else: wall('wall', x, x + w, z, z + h, [(x + .3, x + 4.7, z + 2.5, z + 3.7)]); pane(x + .3, x + 4.7, z + 2.5, z + 3.7, .1, R, 5, 'metal', False)
    for k in range(25): box('wall2', x + k * .2, x + .1 + k * .2, z + (0 if j else .4), z + h, -.035, 0) if not (j % 2 == 0 and (i % 4 != 3)) else None
    if j == 0: box('concrete', x, x + w, z, z + .4, -.06, 0)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.resolution_x = S.render.resolution_y = PX
S.view_settings.view_transform = 'Standard'; S.render.film_transparent = False
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True; bg = W.node_tree.nodes['Background'] if 'Background' in W.node_tree.nodes else W.node_tree.nodes.new('ShaderNodeBackground')
bg.inputs[0].default_value = (1, 1, 1, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; co.rotation_euler = (math.pi / 2, 0, 0)
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 1.1; sun.angle = .35; so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = (math.radians(48), 0, math.radians(-18))
G = (0, 1, 0)
M = dict(wall=((.62, .62, .62), G), wall2=((.5, .5, .5), G), insul1=((.62, .52, .36), (0, 0, 0)), insul2=((.42, .55, .5), (0, 0, 0)), insul3=((.6, .42, .34), (0, 0, 0)), inner=((.5, .49, .46), (0, 0, 0)), concrete=((.42, .41, .39),), stone=((.3, .29, .28),),
         frame=((.78, .78, .76),), brown=((.16, .08, .045),), dark=((.05, .055, .06),), metal=((.5, .51, .52),), iron=((.09, .09, .1),), door=((.1, .12, .12),), blind=((.45, .44, .42),), joint=((.2, .2, .2),), tile=((.3, .1, .06),),
         glass=((.05, .06, .075), (1, 0, 0)), curtain=((.5, .48, .43), (1, 0, 0)), curtain2=((.36, .28, .2), (1, 0, 0)), curtain3=((.3, .33, .36), (1, 0, 0)))
MATS = {k: material(k, *v) for k, v in M.items()}
for kind, draw in dict(panel=panel, flats=flats, house=house, office=office, hall=hall).items():
    for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)
    boxes.clear(); R = random.Random(kind); w, h = BAY[kind], RISE.get(kind, FLOOR)
    for j in range(N):
        for i in range(-1, N + 1):
            R.seed(f'{kind}{i % N}{j}'); draw(i % N, j, i * w, j * h, w, R)
    box('concrete', -4, N * w + 4, -.4, 0, -4, 0)
    for name, (v, f) in boxes.items():
        me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(MATS[name]); o = bpy.data.objects.new(name, me); S.collection.objects.link(o)
    co.location = (N * w / 2, -30, N * h / 2); cam.ortho_scale = max(N * w, N * h); S.render.pixel_aspect_x, S.render.pixel_aspect_y = 1, 1
    # the picture is square, the wall is not: stretch the wall to fit
    for o in bpy.data.objects:
        if o.type == 'MESH': o.scale = (1, 1, w / h)
    co.location = (N * w / 2, -30, N * w / 2)
    bg.inputs[1].default_value = .85; sun.energy = 1.1; S.cycles.samples = 48; S.cycles.use_denoising = True
    S.render.filepath = f'{OUT}/{kind}.png'; bpy.ops.render.render(write_still=True)
    for o in bpy.data.objects:
        if o.type == 'MESH': o.data.materials[0] = bpy.data.materials[o.data.materials[0].name + '#']
    bg.inputs[1].default_value = 0; sun.energy = 0; S.cycles.samples = 8; S.cycles.use_denoising = False
    S.view_settings.view_transform = 'Raw'; S.render.filepath = f'{OUT}/{kind}-mask.png'; bpy.ops.render.render(write_still=True); S.view_settings.view_transform = 'Standard'
    print('DONE', kind, flush=True)
