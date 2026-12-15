"""Stadium seat -> public/assets/models/seat.glb with two meshes:
seat_hi (close up) and seat_lo (far away, instanced ~42k times).
run: blender.exe -b -P make_seat.py
Authored in three.js space (x right, y up, z towards the pitch), origin on the floor under the seat.
Vertex colour: shell white (takes the instance colour), frame dark (stays dark under any instance colour)."""
import math
from pathlib import Path

import bmesh
import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "seat.glb"
PREVIEW = HERE / "previews" / "seat.png"
OUT.parent.mkdir(parents=True, exist_ok=True)
PREVIEW.parent.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

# front to back: z, height, half width, side lift and wrap, rear offset down and back (mm)
PROFILE = [
    (210, 390, 198, 10, -22, 0, 15),
    (214, 420, 209, 12, -20, 6, 16),
    (194, 444, 215, 15, -16, 16, 7),
    (105, 446, 218, 26, -6, 22, 0),
    (-48, 421, 217, 46, 10, 25, 1),
    (-116, 425, 212, 52, 26, 22, 10),
    (-168, 472, 206, 41, 47, 14, 23),
    (-185, 551, 206, 12, 57, 2, 26),
    (-196, 655, 211, 0, 52, 0, 23),
    (-212, 704, 210, 0, 45, 0, 20),
    (-215, 715, 209, 0, 43, 0, 19),
    (-222, 750, 202, 0, 39, 0, 18),
    (-225, 762, 195, 0, 36, 0, 18),
    (-230, 790, 163, 0, 26, 0, 18),
    (-231, 797, 150, 0, 22, 0, 16),
]
GRIP = 10
COLUMNS = (-1, -.95, -.78, -.57, -.31, 0, .31, .57, .78, .95, 1)


def bl(x, y, z):
    return (x / 1000, -z / 1000, y / 1000)


def shell(bm, detail, shade):
    levels = range(len(PROFILE)) if detail else (1, 3, 5, 7, 9, 14)
    columns = COLUMNS if detail else (-1, 0, 1)
    rows = []
    for i in levels:
        z, y, width, lift, wrap, down, back = PROFILE[i]
        row = []
        for u in columns:
            edge = abs(u)
            crown = max(0, (y - 655) / 142) * 19 * u ** 2
            yy = y + lift * u ** 2 - crown
            zz = z + wrap * u ** 2
            if detail and i in (GRIP, GRIP + 1) and edge == .31:
                yy += 4 if i == GRIP else -4
            rib = 15 if edge == .57 and 5 <= i <= 8 else 0
            front = bm.verts.new(bl(u * width, yy, zz))
            shade[front] = .86 if 4 <= i <= 6 else 1
            if detail:
                rear = bm.verts.new(bl(u * width, yy - down, zz - back - rib))
                shade[rear] = .73 if i < 7 else .94
                row.append((front, rear))
            else:
                row.append((front,))
        rows.append(row)
    for i, (row, next_row) in enumerate(zip(rows, rows[1:])):
        for j in range(len(columns) - 1):
            if detail and i == GRIP and abs(columns[j] + columns[j + 1]) < .5:
                continue
            corners = (row[j], row[j + 1], next_row[j + 1], next_row[j])
            for side in zip(*corners):
                bm.faces.new(side).smooth = True
    if detail:
        rear_of = dict(pair for row in rows for pair in row)
        for edge in bm.edges[:]:
            a, b = edge.verts
            if a in rear_of and edge.is_boundary:
                bm.faces.new((a, b, rear_of[b], rear_of[a])).smooth = True


def beam(bm, x, start, end, width, depth):
    dy, dz = end[0] - start[0], end[1] - start[1]
    scale = depth / (2 * math.hypot(dy, dz))
    corners = []
    for y, z in (start, end):
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            corners.append(bm.verts.new(bl(x + sx * width / 2, y - sz * dz * scale, z + sz * dy * scale)))
    bm.faces.new(corners[:4])
    bm.faces.new(corners[4:])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((corners[i], corners[j], corners[j + 4], corners[i + 4]))


def build(name, detail):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    shade = {}
    shell(bm, detail, shade)
    if detail:
        for x in (-123, 123):
            beam(bm, x, (94, -364), (326, -364), 74, 42)
            beam(bm, x, (144, -350), (394, -23), 37, 46)
            beam(bm, x, (393, -142), (404, 110), 57, 30)
        assert all(e.is_manifold for e in bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    color = bm.loops.layers.color.new("Color")
    for face in bm.faces:
        for loop in face.loops:
            value = shade.get(loop.vert, .085)
            loop[color] = (value, value, value, 1)
    bm.to_mesh(mesh)
    bm.free()
    mesh.color_attributes.active_color = mesh.color_attributes["Color"]
    mesh.color_attributes.render_color_index = 0
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mat = bpy.data.materials.get("seat") or bpy.data.materials.new("seat")
    mat.diffuse_color = (1, 1, 1, 1)
    obj.data.materials.append(mat)
    return obj


hi = build("seat_hi", True)
lo = build("seat_lo", False)

for o in (hi, lo):
    tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    print(o.name, "triangles:", tris)

bpy.ops.export_scene.gltf(
    filepath=str(OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_vertex_color="ACTIVE",
    export_materials="EXPORT",
)

# preview: both meshes side by side, coloured red like the stadium
lo.location.x = 0.7
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
bpy.context.scene.collection.objects.link(cam)
cam.location = (1.9, -1.6, 1.25)
target = bpy.data.objects.new("target", None)
target.location = (0.35, 0, 0.42)
bpy.context.scene.collection.objects.link(target)
track = cam.constraints.new("TRACK_TO")
track.target = target
cam.data.lens = 45
bpy.context.scene.camera = cam
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(30))
bpy.context.scene.collection.objects.link(sun)
scene = bpy.context.scene
scene.render.engine = "BLENDER_WORKBENCH"
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "VERTEX"
for o in (hi, lo):
    for c in o.data.color_attributes["Color"].data:
        r, g, b, a = c.color
        c.color = (r * 0.75, g * 0.08, b * 0.12, a) if r > 0.1 else (r, g, b, a)
scene.display.shading.show_cavity = True
scene.render.resolution_x = scene.render.resolution_y = 640
scene.render.filepath = str(PREVIEW)
bpy.ops.render.render(write_still=True)
