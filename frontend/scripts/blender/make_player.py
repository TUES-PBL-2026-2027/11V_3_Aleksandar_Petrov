"""Footballer -> public/assets/models/player.glb (+ previews/player.png).
run: blender.exe -b <human_base_meshes_bundle.blend> -P make_player.py
Source: Blender Studio "Human Base Meshes" bundle v1.4.1 (CC0), object GEO-body_male_realistic.
Decimates the body, paints kit regions as separate materials (tinted per player in three.js),
puffs the clothes out a little and skins it to a small rig whose joints match src/players/poses.ts."""
import math
import os
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "player.glb"
PREVIEW = Path(os.environ.get("TRIBUNA_PLAYER_PREVIEW", HERE / "previews" / "player.png"))
NOMINAL_HEIGHT = 1.95  # poses.ts NOMINAL_HEIGHT
TRIS = 3000
# arm spread of the source mesh's rest pose, read by Player.tsx from the GLB extras
ARM_REST_SPREAD = 0.39

PREVIEW.parent.mkdir(parents=True, exist_ok=True)

src = bpy.data.objects["GEO-body_male_realistic"]
for o in list(bpy.data.objects):
    if o != src:
        bpy.data.objects.remove(o)
src.modifiers.clear()
src.vertex_groups.clear()
for k in list(src.keys()):
    del src[k]
bpy.context.view_layer.objects.active = src
src.select_set(True)

# centre on x, feet on the floor, scale to the rig's nominal height
co = np.array([tuple(src.matrix_world @ v.co) for v in src.data.vertices])
cx = (co[:, 0].min() + co[:, 0].max()) / 2
s = NOMINAL_HEIGHT / (co[:, 2].max() - co[:, 2].min())
src.location.x -= cx
src.location.z -= co[:, 2].min()
bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)
src.scale = (s, s, s)
bpy.ops.object.transform_apply(scale=True)

mod = src.modifiers.new("dec", "DECIMATE")
mod.ratio = TRIS / (2 * len(src.data.polygons))
bpy.ops.object.modifier_apply(modifier="dec")


def J(x, y, z):
    """joint in source-mesh units (1.684 m tall, front = -y) -> scaled"""
    return Vector((x * s, y * s, z * s))


SH, EL, WR, HAND = (0.17, 0.0, 1.38), (0.279, 0.0, 1.111), (0.373, 0.0, 0.88), (0.44, -0.03, 0.70)
HIP, KNEE, ANKLE, TOE = (0.09, 0.0, 0.87), (0.10, 0.0, 0.47), (0.10, 0.02, 0.075), (0.10, -0.12, 0.02)

# kit regions, decided per face in source units
REGIONS = ["skin", "hair", "shirt", "shorts", "socks", "boots", "hands"]
PUFF = {"skin": 0, "hair": 0.008, "shirt": 0.014, "shorts": 0.022, "socks": 0.004, "boots": 0.009, "hands": 0.002}
COLOURS = {"skin": (0.78, 0.56, 0.42), "hair": (0.1, 0.07, 0.05), "shirt": (0.12, 0.31, 0.75), "shorts": (0.95, 0.95, 0.95),
           "socks": (0.12, 0.31, 0.75), "boots": (0.08, 0.08, 0.09), "hands": (0.78, 0.56, 0.42)}


def arm_t(p):
    """distance along the arm from the shoulder, or None if p is not on an arm"""
    sx = 1 if p.x > 0 else -1
    a, b = Vector((sx * SH[0], 0, SH[2])), Vector((sx * HAND[0], 0, HAND[2]))
    d = b - a
    t = (p - a).dot(d) / d.length_squared
    if t < 0.03 or t > 1.1 or abs(p.x) < 0.15:
        return None
    off = p - (a + d * t)
    return t * d.length if Vector((off.x, off.z)).length < 0.075 else None


def region(p):
    t = arm_t(p)
    if t is not None:
        return "shirt" if t < 0.15 else "hands" if t > 0.52 else "skin"
    if p.z < 0.10:
        return "boots"
    if p.z < 0.43:
        return "socks"
    if p.z < 0.66:
        return "skin"
    if p.z < 0.975:
        return "shorts"
    if p.z < 1.415:
        # round neckline at the front
        return "skin" if p.z > 1.37 and abs(p.x) < 0.06 and p.y < -0.03 else "shirt"
    if p.z > 1.615 or (p.z > 1.5 and p.y > -0.02):
        return "hair"
    return "skin"


mesh = src.data
mesh.name = "footballer"
mesh.materials.clear()
for uv in list(mesh.uv_layers):
    mesh.uv_layers.remove(uv)
for name in REGIONS:
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*COLOURS[name], 1)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*COLOURS[name], 1)
    bsdf.inputs["Roughness"].default_value = 0.85
    mesh.materials.append(m)

bm = bmesh.new()
bm.from_mesh(mesh)


def cut(co, no, keep=lambda c: True):
    """slice faces near a kit border so the border runs straight instead of along big decimated triangles"""
    faces = [f for f in bm.faces if keep(f.calc_center_median() / s)]
    geom = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co) * s, plane_no=Vector(no))


for z in (0.034, 0.10, 0.393, 0.418, 0.43, 0.66, 0.69, 0.975, 1.415, 1.615):
    cut((0, 0, z), (0, 0, 1), lambda c: arm_t(c) is None)
cut((0, -0.02, 0), (0, 1, 0), lambda c: c.z > 1.5)
for sx in (1, -1):
    a, d = Vector((sx * SH[0], 0, SH[2])), (Vector((sx * HAND[0], 0, HAND[2])) - Vector((sx * SH[0], 0, SH[2]))).normalized()
    for t in (0.125, 0.15, 0.52):
        cut(a + d * t, d, lambda c, sx=sx: arm_t(c) is not None and c.x * sx > 0)
bmesh.ops.dissolve_degenerate(bm, dist=0.00001, edges=list(bm.edges))
bmesh.ops.triangulate(bm, faces=list(bm.faces))
bm.faces.ensure_lookup_table()
tint = bm.loops.layers.color.new("KitShade")
puff = np.zeros(len(bm.verts))
bm.verts.ensure_lookup_table()
for f in bm.faces:
    c = f.calc_center_median() / s
    r = region(c)
    f.material_index = REGIONS.index(r)
    f.smooth = True
    t = arm_t(c)
    shade = 1.0
    if r == "shirt":
        if t is not None and t > 0.125:
            shade = 0.77
        elif c.z > 1.386 and abs(c.x) < 0.13:
            shade = 0.79
        elif abs(c.x) > 0.128 and c.z < 1.28:
            shade = 0.90
    elif r == "shorts" and (c.z < 0.69 or abs(c.x) > 0.166):
        shade = 0.82
    elif r == "socks" and 0.393 < c.z < 0.418:
        shade = 0.78
    elif r == "boots" and c.z < 0.034:
        shade = 0.58
    for loop in f.loops:
        loop[tint] = (shade, shade, shade, 1.0)
    for v in f.verts:
        puff[v.index] = max(puff[v.index], PUFF[r])
bm.normal_update()
for v in bm.verts:
    v.co += v.normal * puff[v.index] * s
    v.co.z = max(0, v.co.z)
bm.to_mesh(mesh)
bm.free()
mesh.validate()
mesh.color_attributes.active_color = mesh.color_attributes["KitShade"]
mesh.color_attributes.render_color_index = 0

# rig: names are read by Player.tsx
arm_data = bpy.data.armatures.new("rig")
rig = bpy.data.objects.new("rig", arm_data)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")


def bone(name, head, tail, parent=None):
    b = arm_data.edit_bones.new(name)
    b.head, b.tail = head, tail
    if parent:
        b.parent = arm_data.edit_bones[parent]
    return b


bone("hips", J(0, 0, 0.87), J(0, 0, 0.98))
bone("spine", J(0, 0, 0.98), J(0, 0, 1.38), "hips")
bone("head", J(0, 0, 1.40), J(0, 0, 1.68), "spine")
for side, sx in (("L", 1), ("R", -1)):
    m = lambda p: (sx * p[0], p[1], p[2])
    bone(f"upperArm.{side}", J(*m(SH)), J(*m(EL)), "spine")
    bone(f"foreArm.{side}", J(*m(EL)), J(*m(WR)), f"upperArm.{side}")
    bone(f"hand.{side}", J(*m(WR)), J(*m(HAND)), f"foreArm.{side}")
    bone(f"thigh.{side}", J(*m(HIP)), J(*m(KNEE)), "hips")
    bone(f"shin.{side}", J(*m(KNEE)), J(*m(ANKLE)), f"thigh.{side}")
    bone(f"foot.{side}", J(*m(ANKLE)), J(*m(TOE)), f"shin.{side}")
bpy.ops.object.mode_set(mode="OBJECT")

bpy.ops.object.select_all(action="DESELECT")
src.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
for v in mesh.vertices:
    weights = sorted(((g.group, g.weight) for g in v.groups if g.weight > 0), key=lambda g: g[1], reverse=True)
    total = sum(weight for _, weight in weights[:4])
    for group, weight in weights[:4]:
        src.vertex_groups[group].add([v.index], weight / total, "REPLACE")
    for group, _ in weights[4:]:
        src.vertex_groups[group].remove([v.index])
unweighted = sum(1 for v in mesh.vertices if not v.groups)
print("unweighted verts", unweighted)
src.name = "player"
rig["armRestSpread"] = ARM_REST_SPREAD
assert unweighted == 0
print("TRIS", sum(len(p.vertices) - 2 for p in mesh.polygons))

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_yup=True, export_extras=True, export_animations=False, export_skins=True, export_vertex_color="ACTIVE", export_vertex_color_name="KitShade")
print("WROTE", OUT)

# preview: rest pose and a test pose side by side, kit colours
scene = bpy.context.scene
pb = rig.pose.bones
pb["upperArm.L"].rotation_mode = "XYZ"
pb["upperArm.L"].rotation_euler = (0, 0, 0)
dup = rig.copy()
dup.data = rig.data
scene.collection.objects.link(dup)
body2 = src.copy()
body2.data = src.data
scene.collection.objects.link(body2)
body2.parent = dup
body2.modifiers["Armature"].object = dup
dup.location.x = 1.0
for n, rot in (("upperArm.L", (0, 0, 2.2)), ("foreArm.L", (1.0, 0, 0)), ("thigh.R", (1.2, 0, 0)), ("shin.R", (-1.4, 0, 0)), ("spine", (0.3, 0, 0))):
    b = dup.pose.bones[n]
    b.rotation_mode = "XYZ"
    b.rotation_euler = rot
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
scene.collection.objects.link(cam)
cam.data.type = "ORTHO"
cam.data.ortho_scale = 2.6
cam.location = (0.5, -6, 1.0)
cam.rotation_euler = (math.radians(90), 0, 0)
scene.camera = cam
scene.render.engine = "BLENDER_WORKBENCH"
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "MATERIAL"
scene.render.resolution_x, scene.render.resolution_y = 900, 900
scene.render.filepath = str(PREVIEW)
bpy.ops.render.render(write_still=True)
