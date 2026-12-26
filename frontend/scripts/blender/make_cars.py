"""Parked cars -> public/assets/models/cars.glb: a hatchback, a saloon, an estate, an suv and a van, no make in particular (+ previews/cars.png).
run: blender.exe -b -P make_cars.py
Each is one closed shell swept from nose to tail, nose at +x, wheels on y 0. White vertices take the paint of each car, the rest keep their colour."""
import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "cars.glb"
PREVIEW = Path(os.environ.get("TRIBUNA_CARS_PREVIEW", HERE / "previews" / "cars.png"))
PAINT, GLASS, BLACK, TYRE, RIM = (1, 1, 1), (.045, .055, .07), (.035, .036, .04), (.02, .02, .022), (.38, .39, .41)
HEAD, TAIL, PLATE = (.74, .77, .8), (.42, .02, .025), (.7, .7, .66)

# length, width, wheel radius, axles; hood: (x, height, share of the width) nose to tail along the shoulder;
# cabin: foot of the windscreen, its top, end of the roof, foot of the rear window; roof height, x of the pillars between the side windows
CARS = {
    "hatch": dict(l=4.05, w=1.74, r=.31, axles=(1.27, -1.25), belt=[(2.02, .62, .8), (1.86, .74, .93), (1.0, .93, 1), (-1.2, .97, 1), (-1.9, .95, .93), (-2.02, .86, .86)], cabin=(.98, .32, -1.42, -1.86), roof=1.47, pillars=(-.32, -1.12)),
    "saloon": dict(l=4.62, w=1.8, r=.32, axles=(1.42, -1.38), belt=[(2.31, .6, .8), (2.12, .72, .93), (1.1, .91, 1), (-1.35, .97, 1), (-2.1, .99, .94), (-2.31, .9, .86)], cabin=(1.02, .3, -.92, -1.62), roof=1.44, pillars=(-.33, -1.0)),
    "estate": dict(l=4.6, w=1.79, r=.32, axles=(1.4, -1.32), belt=[(2.3, .6, .8), (2.12, .72, .93), (1.1, .91, 1), (-1.4, .97, 1), (-2.15, .96, .95), (-2.3, .88, .88)], cabin=(1.02, .32, -1.86, -2.2), roof=1.48, pillars=(-.33, -1.2)),
    "suv": dict(l=4.45, w=1.86, r=.36, axles=(1.35, -1.32), belt=[(2.22, .74, .83), (2.08, .92, .94), (1.1, 1.08, 1), (-1.3, 1.12, 1), (-2.05, 1.1, .95), (-2.22, .98, .88)], cabin=(1.0, .4, -1.66, -2.08), roof=1.68, pillars=(-.3, -1.16)),
    "van": dict(l=5.0, w=1.92, r=.34, axles=(1.6, -1.5), belt=[(2.5, .74, .85), (2.36, .96, .95), (1.75, 1.14, 1), (-1.6, 1.16, 1), (-2.42, 1.16, .98), (-2.5, 1.12, .96)], cabin=(1.72, .95, -2.36, -2.46), roof=1.95, pillars=(.02, -1.2)),
}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def mix(a, b, t):
    return a + (b - a) * t


def car(name, spec):
    bm = bmesh.new()
    colour = bm.loops.layers.float_color.new("Color")
    half, r = spec["w"] / 2, spec["r"]

    def face(points, tone, inside=None):
        """faces away from the point `inside`, by default the middle of the car beside it"""
        f = bm.faces.new([bm.verts.new((x, -z, y)) for x, y, z in points])
        middle = f.calc_center_median()
        reach = spec["l"] / 2 - .7
        ix, iy, iz = inside or (max(-reach, min(reach, middle.x)), .72, 0)
        f.normal_update()
        if f.normal.dot(middle - Vector((ix, -iz, iy))) < 0:
            f.normal_flip()
        for loop in f.loops:
            loop[colour] = (*tone, 1)

    def both(points, tone, inside=None):
        """a face of the left side and its mirror"""
        face(points, tone, inside)
        face([(x, y, -z) for x, y, z in points], tone, inside and (inside[0], inside[1], -inside[2]))

    # the shoulder line, with the wheels, doors and cabin all at stations of their own
    belt, (foot, top, end, rear) = spec["belt"], spec["cabin"]
    def shoulder(x):
        for (x0, y0, w0), (x1, y1, w1) in zip(belt, belt[1:]):
            if x0 >= x >= x1:
                t = (x0 - x) / (x0 - x1)
                return mix(y0, y1, t), mix(w0, w1, t) * half
        return belt[-1][1], belt[-1][2] * half
    arch = r + .07
    stations = {x for x, _, _ in belt} | {foot, rear}
    for axle in spec["axles"]:
        stations |= {axle + arch * math.cos(math.pi * k / 6) for k in range(7)}
    xs = sorted(stations, reverse=True)
    xs = [x for i, x in enumerate(xs) if i == 0 or xs[i - 1] - x > .012]
    sill = .2 if spec["roof"] < 1.6 else .27

    def under(x):
        for axle in spec["axles"]:
            if abs(x - axle) < arch + .001:
                return max(sill, r + math.sqrt(max(0, arch * arch - (x - axle) ** 2)))
        return sill
    rows = []
    for x in xs:
        y, w = shoulder(x)
        low = under(x)
        waist = max(low + .02, y * .62)
        rows.append([(x, low, w * .97), (x, waist, w), (x, y - .035, w * .975), (x, y, w * .9)])
    for a, b in zip(rows, rows[1:]):
        # a dark strip along the sill, but not round the wheels
        for k in range(3):
            both([a[k], b[k], b[k + 1], a[k + 1]], PAINT)
        x = (a[0][0] + b[0][0]) / 2
        if not rear < x < foot:
            crown = .025
            both([a[3], b[3], (b[3][0], b[3][1] + crown, 0), (a[3][0], a[3][1] + crown, 0)], PAINT)
        both([(a[0][0], a[0][1], a[0][2]), (a[0][0], a[0][1], 0), (b[0][0], b[0][1], 0), (b[0][0], b[0][1], b[0][2])], BLACK)

    # nose and tail: bumper, grille and lamps between the two ends of the shoulder
    for end_row, sign, lamp in ((rows[0], 1, HEAD), (rows[-1], -1, TAIL)):
        x, y, w = end_row[3]
        low = end_row[0][1]
        levels = [low, mix(low, y, .34), mix(low, y, .62), y - .035, y]
        wide = [end_row[0][2], mix(end_row[0][2], end_row[1][2], .7), end_row[1][2], end_row[2][2], w]
        # rounded seen from above: the middle stands out further than the corners, and the bumper further than the bonnet
        bow = [.13, .17, .15, .1, .05]
        at = lambda k, u: (x + sign * bow[k] * (1 - u ** 2.6), levels[k], wide[k] * u)
        def strip(k, u0, u1, tone):
            cuts = [u0, *(u for u in (.3, .6, .84) if u0 < u < u1), u1]
            for a, b in zip(cuts, cuts[1:]):
                q = [at(k, a), at(k, b), at(k + 1, b), at(k + 1, a)]
                both(q, tone)
        strip(0, 0, 1, BLACK)
        strip(1, 0, .3, PLATE)
        strip(1, .3, 1, PAINT)
        strip(2, 0, .6, BLACK if sign > 0 else PAINT)
        strip(2, .6, 1, lamp)
        strip(3, 0, 1, PAINT)
        for a, b in ((0, .3), (.3, .6), (.6, .84), (.84, 1)):
            q = [at(4, a), at(4, b), (x, y + .025 * (1 - b), w * b), (x, y + .025 * (1 - a), w * a)]
            both(q, PAINT)

    # the cabin: glass all round between pillars, under a painted roof
    roof, lean = spec["roof"], .17 if spec["roof"] < 1.8 else .1
    fy, fw = shoulder(foot)
    ry, rw = shoulder(rear)
    fw, rw = fw * .9, rw * .9
    def low_at(x):
        y, w = shoulder(max(rear, min(foot, x)))
        return y, w * .9
    head = [(top, roof - .03, half * .9 - lean), (end, roof - .05, half * .88 - lean)]
    def high_at(x):
        t = (head[0][0] - x) / (head[0][0] - head[1][0])
        return mix(head[0][1], head[1][1], t) + .025 * math.sin(math.pi * max(0, min(1, t))), mix(head[0][2], head[1][2], t)
    posts = [top - .02, *[p + d for p in spec["pillars"] for d in (.05, -.05)], end + .12]
    cuts = [top, *posts, end]
    def lower(x):
        # the windscreen and the rear window lean out over the ends of the cabin
        t = (top - x) / (top - end)
        return mix(foot, rear, t) if t in (0, 1) else x
    glass = True
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        tone = PAINT if i == len(cuts) - 2 or i == 0 else GLASS if glass else (PAINT if name == "van" else BLACK)
        if name == "van" and i > 2:
            tone = PAINT
        if 0 < i < len(cuts) - 2:
            glass = not glass
        (ay, aw), (by, bw), (hy, hw), (jy, jw) = low_at(lower(a)), low_at(lower(b)), high_at(a), high_at(b)
        both([(lower(a), ay, aw), (lower(b), by, bw), (b, jy, jw), (a, hy, hw)], tone)
    for (x0, y0, w0), (x1, y1, w1), sign in (((foot, fy, fw), (top, *high_at(top)), 1), ((rear, ry, rw), (end, *high_at(end)), -1)):
        # painted post, glass, painted post
        both([(x0, y0, w0 * .92), (x0, y0, w0), (x1, y1, w1), (x1, y1, w1 * .92)], PAINT)
        pane = [(x0, y0 + .025, 0), (x0, y0, w0 * .92), (x1, y1, w1 * .92), (x1, y1 + .03, 0)]
        both(pane, GLASS if not (name == "van" and sign < 0) else PAINT)
    over = [top, mix(top, end, .33), mix(top, end, .67), end]
    for a, b in zip(over, over[1:]):
        (hy, hw), (jy, jw) = high_at(a), high_at(b)
        both([(a, hy, hw), (b, jy, jw), (b, jy + .03, 0), (a, hy + .03, 0)], PAINT)
    # mirrors
    mx, (my, mw) = foot - .28, low_at(foot - .28)
    for s in (1, -1):
        c = [(mx + dx, my + dy, s * (mw + dz)) for dz in (.02, .2) for dy in (.02, .17) for dx in (-.05, .05)]
        for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 2, 6, 4), (1, 5, 7, 3), (2, 3, 7, 6), (0, 4, 5, 1)):
            face([c[k] for k in q], PAINT, (mx, my + .095, s * (mw + .11)))

    # wheels, a dark well behind each
    n = 12
    for axle in spec["axles"]:
        ring = [(math.cos(2 * math.pi * k / n), math.sin(2 * math.pi * k / n)) for k in range(n)]
        z = half * .985
        for k in range(n):
            (c0, s0), (c1, s1) = ring[k], ring[(k + 1) % n]
            both([(axle + r * c0, r + r * s0, z), (axle + r * c1, r + r * s1, z), (axle + r * .64 * c1, r + r * .64 * s1, z), (axle + r * .64 * c0, r + r * .64 * s0, z)], TYRE, (axle, r, 0))
            both([(axle + r * .64 * c0, r + r * .64 * s0, z - .02), (axle + r * .64 * c1, r + r * .64 * s1, z - .02), (axle, r, z - .045)], RIM if k % 2 else (.2, .205, .22), (axle, r, 0))
            both([(axle + r * c0, r + r * s0, z), (axle + r * c0, r + r * s0, z - .2), (axle + r * c1, r + r * s1, z - .2), (axle + r * c1, r + r * s1, z)], TYRE, (axle, r, z - .1))
        well = [(axle + arch * math.cos(math.pi * k / 6), r + arch * math.sin(math.pi * k / 6), z - .14) for k in range(7)]
        both([(axle + arch, sill, z - .14), *well, (axle - arch, sill, z - .14)], BLACK, (axle, r, 0))

    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            tones = [tuple(f.loops[0][colour]) for f in e.link_faces]
            e.smooth = e.calc_face_angle(3) < math.radians(28) and tones[0] == tones[1]
        else:
            e.smooth = False
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    print(name, "triangles", len(bm.faces))
    bm.free()
    mesh.color_attributes.active_color = mesh.color_attributes["Color"]
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


material = bpy.data.materials.new("car")
material.use_nodes = True
nodes = material.node_tree
attribute = nodes.nodes.new("ShaderNodeVertexColor")
attribute.layer_name = "Color"
shader = nodes.nodes["Principled BSDF"]
shader.inputs["Roughness"].default_value = .35
nodes.links.new(attribute.outputs["Color"], shader.inputs["Base Color"])
cars = []
for key, value in CARS.items():
    obj = car(key, value)
    obj.data.materials.append(material)
    cars.append(obj)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", use_selection=True, export_yup=True, export_materials="NONE", export_texcoords=False, export_vertex_color="ACTIVE")
print("wrote", OUT, OUT.stat().st_size)

# preview: each from the front and from behind
for i, obj in enumerate(cars):
    obj.location = (0, -i * 2.9, 0)
    twin = obj.copy()
    twin.location = (-6.5, -i * 2.9, 0)
    twin.rotation_euler.z = math.pi
    scene.collection.objects.link(twin)
bpy.ops.mesh.primitive_plane_add(size=80)
floor = bpy.data.materials.new("floor")
floor.use_nodes = True
floor.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.12, .12, .125, 1)
bpy.context.object.data.materials.append(floor)
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy, sun.data.angle, sun.rotation_euler = 3, .2, (.7, .3, .4)
scene.collection.objects.link(sun)
world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.5, .55, .65, 1)
scene.world = world
camera = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
camera.data.type, camera.data.ortho_scale = "ORTHO", 17
camera.location, camera.rotation_euler = (12, -22, 13), (math.radians(60), 0, math.radians(35))
scene.collection.objects.link(camera)
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.render.resolution_x, scene.render.resolution_y = 1000, 730
scene.render.filepath = str(PREVIEW)
bpy.ops.render.render(write_still=True)
