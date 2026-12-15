"""Football -> public/assets/models/ball.glb (+ previews/ball.png).
run: blender.exe -b -P make_ball.py
Real truncated icosahedron: 12 black pentagons + 20 white hexagons as geometry, puffed onto a sphere with grooved seams."""
import os
from itertools import combinations, product
from pathlib import Path

import bmesh
import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "ball.glb"
PREVIEW = Path(os.environ.get("TRIBUNA_BALL_PREVIEW", HERE / "previews" / "ball.png"))
OUT.parent.mkdir(parents=True, exist_ok=True)
PREVIEW.parent.mkdir(parents=True, exist_ok=True)
RADIUS = 0.11
RINGS = [0.0, 0.57, 0.94, 1.0]
SEGS = 2
WHITE, BLACK, SEAM = (0.92, 0.92, 0.9, 1), (0.03, 0.03, 0.035, 1), (0.18, 0.18, 0.19, 1)

bpy.ops.wm.read_factory_settings(use_empty=True)

phi = (1 + 5 ** 0.5) / 2
ico = {v for a, b in product((1, -1), repeat=2) for v in ((0, a, b * phi), (a, b * phi, 0), (b * phi, 0, a))}
ico = np.array(sorted(ico), float)
edge = min(np.linalg.norm(p - q) for p, q in combinations(ico, 2))
verts = []
for p, q in combinations(ico, 2):
    if abs(np.linalg.norm(p - q) - edge) < 1e-6:
        verts += [p + (q - p) / 3, p + 2 * (q - p) / 3]
verts = np.array(verts)
assert len(verts) == 60


def panel(centre, n):
    d = centre / np.linalg.norm(centre)
    near = verts[np.argsort(-(verts @ d))[:n]]
    c = near.mean(0)
    x = near[0] - c
    x /= np.linalg.norm(x)
    y = np.cross(d, x)
    ang = np.arctan2((near - c) @ y, (near - c) @ x)
    return c, near[np.argsort(ang)]


adjacent = lambda p, q: abs(np.linalg.norm(p - q) - edge) < 1e-6
hexc = [(p + q + r) / 3 for p, q, r in combinations(ico, 3) if adjacent(p, q) and adjacent(q, r) and adjacent(p, r)]
panels = [(panel(c, 5), BLACK) for c in ico] + [(panel(c, 6), WHITE) for c in hexc]
assert len(panels) == 32


def project(p, s):
    groove = 0.992 if s == 1.0 else 1.0
    puff = 1 + 0.003 * (1 - s * s)
    return tuple(p / np.linalg.norm(p) * RADIUS * groove * puff)


bm = bmesh.new()
col = bm.loops.layers.color.new("Color")


def tri(a, b, c, colours):
    f = bm.faces.new((a, b, c))
    f.smooth = True
    for loop, cl in zip(f.loops, colours):
        loop[col] = cl


for (c, ring), base in panels:
    centre = bm.verts.new(project(c, 0.0))
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        grid = []
        for s in RINGS[1:]:
            row = []
            for k in range(SEGS + 1):
                edge_pt = a + (b - a) * k / SEGS
                row.append((bm.verts.new(project(c + (edge_pt - c) * s, s)), SEAM if s == 1.0 else base))
            grid.append(row)
        for k in range(SEGS):
            tri(centre, grid[0][k][0], grid[0][k + 1][0], (base, grid[0][k][1], grid[0][k + 1][1]))
        for r in range(len(grid) - 1):
            for k in range(SEGS):
                p0, p1, q0, q1 = grid[r][k], grid[r][k + 1], grid[r + 1][k], grid[r + 1][k + 1]
                tri(p0[0], q0[0], q1[0], (p0[1], q0[1], q1[1]))
                tri(p0[0], q1[0], p1[0], (p0[1], q1[1], p1[1]))

bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.000001)
tris = len(bm.faces)
print("TRIS", tris)
assert tris == 1800
# flip any face that points inward
for f in bm.faces:
    f.normal_update()
    if f.normal.dot(f.calc_center_median()) < 0:
        f.normal_flip()

mesh = bpy.data.meshes.new("ball")
bm.to_mesh(mesh)
bm.free()
mesh.normals_split_custom_set_from_vertices([v.co.normalized() for v in mesh.vertices])
mesh.color_attributes.active_color = mesh.color_attributes["Color"]
mesh.color_attributes.render_color_index = 0
obj = bpy.data.objects.new("ball", mesh)
bpy.context.scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)

mat = bpy.data.materials.new("ball")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.56
attr = nt.nodes.new("ShaderNodeVertexColor")
attr.layer_name = "Color"
nt.links.new(attr.outputs["Color"], bsdf.inputs["Base Color"])
mesh.materials.append(mat)

bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_yup=True, export_apply=True, export_vertex_color="ACTIVE")
print("WROTE", OUT)

scene = bpy.context.scene
scene.render.engine = "BLENDER_WORKBENCH"
scene.render.resolution_x = scene.render.resolution_y = 512
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "VERTEX"
scene.display.shading.show_specular_highlight = True
scene.view_settings.view_transform = "Standard"
scene.world = bpy.data.worlds.new("w")
scene.world.color = (0.18, 0.2, 0.24)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.lens = 80
cam.location = (0.6, -0.9, 0.35)
target = bpy.data.objects.new("t", None)
scene.collection.objects.link(target)
con = cam.constraints.new("TRACK_TO")
con.target = target
con.track_axis = "TRACK_NEGATIVE_Z"
con.up_axis = "UP_Y"
scene.render.filepath = str(PREVIEW)
bpy.ops.render.render(write_still=True)
