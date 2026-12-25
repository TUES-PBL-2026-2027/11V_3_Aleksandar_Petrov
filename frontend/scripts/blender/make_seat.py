"""Stadium seat -> public/assets/models/seat.glb with two meshes:
seat_hi (close up, <=950 tris) and seat_lo (far away, 20 tris, instanced ~42k times).
run: blender.exe -b -P make_seat.py
Authored in three.js space (x right, y up, z towards the pitch), origin on the floor under the seat.
Vertex colour: shell white/shaded (takes the instance colour), frame dark (stays dark under any instance colour)."""
import math
from pathlib import Path

import bmesh
import bpy

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "seat.glb"
OUT.parent.mkdir(parents=True, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

# front to back: z, height, half width, side bolster lift, wrap, rear offset down and back (mm)
# keeps exact original envelope: x in [-218, 218], y in [94, 797], z in [-385, 214], pan ~420 mm
PROFILE = [
    (204, 382, 196, 12, -20, 0, 14),   # rolled waterfall front lip
    (214, 418, 209, 15, -18, 8, 15),   # front nose roll
    (194, 442, 215, 20, -14, 17, 7),   # front thigh support
    (105, 438, 218, 32, -6, 22, 0),    # concave pan front-mid
    (-46, 414, 217, 50, 10, 24, 2),    # deepest concave pan saddle (~414-420 mm)
    (-116, 424, 212, 54, 26, 21, 10),  # pan-to-back lumbar transition
    (-168, 472, 206, 42, 47, 14, 22),  # lower back
    (-185, 551, 206, 14, 57, 3, 25),   # mid back
    (-196, 655, 211, 2, 52, 0, 22),    # upper back
    (-212, 704, 210, 0, 45, 0, 19),    # below handgrip
    (-215, 715, 209, 0, 43, 0, 18),    # handgrip lower rim
    (-222, 750, 202, 0, 39, 0, 17),    # handgrip upper rim
    (-225, 762, 195, 0, 36, 0, 17),    # above handgrip
    (-230, 790, 163, 0, 26, 0, 16),    # top shoulder curve
    (-231, 797, 150, 0, 22, 0, 14),    # top rolled lip
]
GRIP = 10
COLUMNS = (-1, -.94, -.78, -.57, -.31, 0, .31, .57, .78, .94, 1)

# preserve exact distant seat_lo topology (20 triangles, exact original profile points)
LO_PROFILE = [
    (214, 420, 209, 12, -20),
    (105, 446, 218, 26, -6),
    (-116, 425, 212, 52, 26),
    (-185, 551, 206, 12, 57),
    (-212, 704, 210, 0, 45),
    (-231, 797, 150, 0, 22),
]


def bl(x, y, z):
    return (x / 1000, -z / 1000, y / 1000)


def shell_lo(bm, shade):
    rows = []
    for z, y, width, lift, wrap in LO_PROFILE:
        row = []
        for u in (-1, 0, 1):
            crown = max(0, (y - 655) / 142) * 19 * u ** 2
            yy = y + lift * u ** 2 - crown
            zz = z + wrap * u ** 2
            v = bm.verts.new(bl(u * width, yy, zz))
            shade[v] = 0.86 if y == 425 else 1.0
            row.append(v)
        rows.append(row)
    for row, next_row in zip(rows, rows[1:]):
        for j in range(2):
            bm.faces.new((row[j], row[j + 1], next_row[j + 1], next_row[j])).smooth = True


def shell_hi(bm, shade):
    rows = []
    for i, (z, y, width, lift, wrap, down, back) in enumerate(PROFILE):
        row = []
        for u in COLUMNS:
            edge = abs(u)
            crown = max(0, (y - 655) / 142) * 19 * u ** 2
            # ergonomic concave saddle dip in seat pan + subtle rolled outer lip taper
            saddle = -9.0 * (1.0 - min(1.0, (edge / 0.72) ** 2)) if 2 <= i <= 5 else 0.0
            lip_roll = -3.5 if edge >= 0.99 else 0.0
            # slight concave dish across the backrest for lumbar comfort
            back_dish = -6.0 * (1.0 - min(1.0, (edge / 0.78) ** 2)) if 6 <= i <= 9 else 0.0
            yy = y + lift * (edge ** 1.85) - crown + saddle + lip_roll
            zz = z + wrap * (edge ** 1.9) + back_dish
            if i in (GRIP, GRIP + 1) and edge == .31:
                yy += 5 if i == GRIP else -5
            # three molded vertical structural ribs on the rear shell (centre + left/right)
            rib = 0.0
            if 5 <= i <= 9:
                taper = 1.0 if 6 <= i <= 8 else 0.55
                if edge == .57:
                    rib = 16.0 * taper
                elif edge == 0.0:
                    rib = 13.0 * taper
            front = bm.verts.new(bl(u * width, yy, zz))
            # gentle baked cavity shade in the pan crease and subtle bright rolled rim
            if 4 <= i <= 5 and edge < 0.75:
                shade[front] = 0.85
            elif i == 6 and edge < 0.75:
                shade[front] = 0.88
            elif edge >= 0.94 or i in (0, len(PROFILE) - 1):
                shade[front] = 0.96
            else:
                shade[front] = 1.0

            # taper rear thickness cleanly toward the outer rim for a rolled lip feel
            rim_scale = 0.72 if edge >= 0.99 else 1.0
            rear = bm.verts.new(bl(u * width * (0.992 if edge >= 0.99 else 1.0),
                                   yy - down * rim_scale,
                                   zz - (back * rim_scale) - rib))
            if rib > 0:
                shade[rear] = 0.90 if i >= 7 else 0.80
            else:
                shade[rear] = 0.72 if i < 7 else 0.86
            row.append((front, rear))
        rows.append(row)

    for i, (row, next_row) in enumerate(zip(rows, rows[1:])):
        for j in range(len(COLUMNS) - 1):
            if i == GRIP and abs(COLUMNS[j] + COLUMNS[j + 1]) < .5:
                continue
            corners = (row[j], row[j + 1], next_row[j + 1], next_row[j])
            for side in zip(*corners):
                bm.faces.new(side).smooth = True

    # close perimeter and handgrip opening with a softly rounded mid-bevel ring (stays strictly <=950 tris)
    rear_of = dict(pair for row in rows for pair in row)
    boundary_edges = [e for e in bm.edges if e.is_boundary and e.verts[0] in rear_of and e.verts[1] in rear_of]
    # create one smooth mid-bevel vertex per front boundary vertex, pushed slightly outward for a rolled edge
    mid_of = {}
    for e in boundary_edges:
        for v in e.verts:
            if v in mid_of:
                continue
            r = rear_of[v]
            mid = (v.co + r.co) * 0.5
            # outward roll away from shell centre (0, 0.05, 0.56) in Blender coords
            out_dir = mid - bl_vec(0, 560, -40)
            if out_dir.length > 1e-4:
                # invert roll slightly inside the handgrip cutout so grip edges round smoothly inward
                is_grip = 0.69 < mid.z < 0.77 and abs(mid.x) < 0.08
                push = -0.0025 if is_grip else 0.0035
                mid = mid + out_dir.normalized() * push
            mv = bm.verts.new(mid)
            shade[mv] = 0.76 if (0.69 < mid.z < 0.77 and abs(mid.x) < 0.08) else 0.90
            mid_of[v] = mv

    for e in boundary_edges:
        a, b = e.verts
        bm.faces.new((a, b, mid_of[b], mid_of[a])).smooth = True
        bm.faces.new((mid_of[a], mid_of[b], rear_of[b], rear_of[a])).smooth = True


def bl_vec(x, y, z):
    from mathutils import Vector
    return Vector(bl(x, y, z))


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


def crossbar(bm, y, z, half_w, height, depth):
    """horizontal steel tie bar connecting the two riser brackets"""
    corners = []
    for sx in (-1, 1):
        for sy, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            corners.append(bm.verts.new(bl(sx * half_w, y + sy * height / 2, z + sz * depth / 2)))
    bm.faces.new(corners[:4])
    bm.faces.new(corners[4:])
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((corners[i], corners[j], corners[j + 4], corners[i + 4]))


def build(name, detail):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    shade = {}
    if detail:
        shell_hi(bm, shade)
        for x in (-123, 123):
            # riser mounting bracket, diagonal steel support strut, and under-pan cradle rail
            beam(bm, x, (94, -364), (326, -364), 74, 42)
            beam(bm, x, (144, -350), (390, -23), 37, 44)
            beam(bm, x, (390, -142), (402, 110), 54, 28)
        # horizontal steel tie bar linking the two riser supports
        crossbar(bm, 240, -354, 123, 28, 22)
        assert all(e.is_manifold for e in bm.edges), "seat_hi has non-manifold edges"
    else:
        shell_lo(bm, shade)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    color = bm.loops.layers.color.new("Color")
    for face in bm.faces:
        for loop in face.loops:
            value = shade.get(loop.vert, 0.085)
            loop[color] = (value, value, value, 1.0)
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
    print(o.name, "triangles:", tris, "verts:", len(o.data.vertices))

bpy.ops.export_scene.gltf(
    filepath=str(OUT),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_vertex_color="ACTIVE",
    export_materials="EXPORT",
)
print("WROTE", OUT, OUT.stat().st_size, "bytes")
