"""pictures of trees for the cards round the stadiums, lit evenly so the viewer adds its own sun. leaves and conifers: poly haven, cc0
blender -b <tree.blend> -P make_trees.py -- <out folder> <species or object> <yaw>...   -> <name>-<yaw>.png, feet on the bottom edge
the species in GROWN are grown here from the scanned twigs of tree_small_02.blend"""
import bpy, math, random, sys
from mathutils import Vector, Matrix
out, name, *yaws = sys.argv[sys.argv.index('--') + 1:]
# height, trunk clear of branches, crown radius, where the crown is widest (0 bottom, 1 top), blobs, twig size, leaf tint
GROWN = {'linden': (12, 2.0, 3.6, .38, 34, 2.6, (.75, .95, .5)), 'maple': (10, 1.9, 4.3, .5, 32, 2.8, (.9, 1, .45)), 'chestnut': (13, 2.2, 4.9, .45, 40, 3.2, (.6, .85, .42)),
         'poplar': (18, 1.4, 1.75, .35, 46, 2.3, (.7, .9, .5)), 'birch': (13, 2.4, 2.6, .4, 26, 2.1, (.95, 1.05, .55)), 'acacia': (11, 3.2, 3.9, .68, 20, 2.4, (.85, 1, .6)), 'shrub': (3, .1, 1.9, .35, 14, 1.6, (.65, .85, .45)), 'cypress': (9, .3, 1.0, .3, 30, 1.7, (.42, .62, .42))}
S = bpy.data.scenes.new('t'); bpy.context.window.scene = S; R = random.Random(name)

def tube(points, r0, r1, mat):
    v, f = [], []
    for k, p in enumerate(points):
        t = (points[min(k + 1, len(points) - 1)] - points[max(k - 1, 0)]).normalized(); a = t.orthogonal().normalized(); b = t.cross(a); r = r0 + (r1 - r0) * k / (len(points) - 1)
        v += [p + (a * math.cos(i * math.pi / 4) + b * math.sin(i * math.pi / 4)) * r for i in range(8)]
        if k: f += [(8 * k - 8 + i, 8 * k - 8 + (i + 1) % 8, 8 * k + (i + 1) % 8, 8 * k + i) for i in range(8)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); me.uv_layers.new(); me.materials.append(mat)
    for poly in me.polygons:
        for li in poly.loop_indices: i = me.loops[li].vertex_index; me.uv_layers[0].data[li].uv = (i % 8 / 4, i // 8 * .5)
    S.collection.objects.link(bpy.data.objects.new('t', me))

def grow(height, clear, radius, wide, blobs, size, tint):
    twigs = [bpy.data.objects[f'tree_small_02_leaves_{k}_LOD1'].data for k in 'abcd']; bark = bpy.data.materials['tree_small_02_trunk']
    t = bpy.data.materials['tree_small_02_leaves'].node_tree
    for n in [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED']:
        s = n.inputs['Base Color']; x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = tint
        if s.links: t.links.new(s.links[0].from_socket, x.inputs[0]); t.links.new(x.outputs[0], s)
    crown = height - clear
    def envelope(u): return radius * (math.sin(math.pi / 2 * min(1, (u + .04) / wide)) ** .6 if u < wide else math.cos(math.pi / 2 * (u - wide) / (1 - wide)) ** .62)
    lean = Vector((R.uniform(-.3, .3), R.uniform(-.3, .3), 0)); spine = [Vector((0, 0, -.1)) + lean * (k / 9) ** 2 * height * .1 + Vector((R.uniform(-.06, .06), R.uniform(-.06, .06), k / 9 * height * .86)) for k in range(10)]
    tube(spine, height * .016 + .05, .03, bark)
    for b in range(blobs):
        u = ((b + .5) / blobs) ** .85; a = b * 2.39996 + R.uniform(-.4, .4); e = envelope(u); d = e * R.uniform(.5, .98) if b % 4 else 0
        big = max(.35, min(radius * .5, e * R.uniform(.3, .62) + .2)); c = Vector((math.cos(a) * d, math.sin(a) * d, clear + u * crown * .93)) + lean * u * height * .1
        k = max(1, min(8, int((c.z - big * .6) / (height * .86) * 9))); root = spine[k]
        tube([root, root.lerp(c, .5) + Vector((0, 0, -.12 * d)), c], .012 * height * (1 - u) + .025, .02, bark)
        for i in range(int(70 * (big / size * 2.4) ** 2) + 24):
            n = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.25, 1))).normalized(); q = c + Vector((n.x, n.y, n.z * .82)) * big * R.uniform(.45, 1.12) ** .8
            if q.z < clear * .8: continue
            o = bpy.data.objects.new('l', R.choice(twigs)); o.matrix_world = Matrix.Translation(q) @ (n + Vector((0, 0, R.uniform(-.7, .3)))).to_track_quat('Y', 'Z').to_matrix().to_4x4() @ Matrix.Rotation(R.uniform(-1.2, 1.2), 4, 'Y') @ Matrix.Scale(size * R.uniform(.75, 1.25), 4); S.collection.objects.link(o)
    return height, radius * 2.1

if name in GROWN: H, W = grow(*GROWN[name]); mx = my = 0
else:
    tree = bpy.data.objects[name]; S.collection.objects.link(tree); tree.hide_render = False; tree.parent = None; tree.location = (0, 0, 0); bpy.context.view_layer.update()
    pts = [v.co for v in list(tree.data.vertices)[::7]]; H = max(p.z for p in pts); mx = sum(p.x for p in pts) / len(pts); my = sum(p.y for p in pts) / len(pts); W = 2 * max(math.hypot(p.x - mx, p.y - my) for p in pts)
S.render.engine = 'CYCLES'; S.cycles.samples = 32; S.cycles.use_denoising = True; S.cycles.transparent_max_bounces = 24; S.render.film_transparent = True
S.render.resolution_x = S.render.resolution_y = 512; S.view_settings.view_transform = 'Standard'
S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True; t = S.world.node_tree; t.nodes.clear()
# brighter from above, so the undersides of the crown go dark by themselves
bg = t.nodes.new('ShaderNodeBackground'); o = t.nodes.new('ShaderNodeOutputWorld'); g = t.nodes.new('ShaderNodeTexCoord'); x = t.nodes.new('ShaderNodeSeparateXYZ'); m = t.nodes.new('ShaderNodeMapRange')
for i, v in enumerate((-.5, 1, .35, 2.3)): m.inputs[i + 1].default_value = v
t.links.new(g.outputs['Generated'], x.inputs[0]); t.links.new(x.outputs[2], m.inputs[0]); t.links.new(m.outputs[0], bg.inputs[1]); bg.inputs[0].default_value = (1, 1, 1, 1); t.links.new(bg.outputs[0], o.inputs[0])
c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; cam = bpy.data.objects.new('c', c); S.collection.objects.link(cam); S.camera = cam
c.ortho_scale = max(H * 1.08, W * 1.22) if name in GROWN else max(H, W) * 1.03; tilt = math.radians(8)
for yaw in yaws:
    a = math.radians(float(yaw)); d = Vector((math.sin(a) * math.cos(tilt), -math.cos(a) * math.cos(tilt), math.sin(tilt)))
    cam.location = Vector((mx, my, c.ortho_scale / 2 - .01 * H)) + d * 60; cam.rotation_euler = (math.pi / 2 - tilt, 0, a)
    S.render.filepath = f'{out}/{name}-{yaw}.png'; bpy.ops.render.render(write_still=True)
print('SIZE', name, round(H, 2), round(W, 2), flush=True)
