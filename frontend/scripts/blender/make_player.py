"""Footballer -> public/assets/models/player.glb.
run: blender.exe -b --disable-autoexec <human_base_meshes_bundle.blend> -P make_player.py
Source: Blender Studio "Human Base Meshes" bundle v1.4.1 (CC0), object GEO-body_male_realistic.
Unsubdivides cleanly (preserving symmetric facial quad topology), narrows and closes lips softly,
adds forward-pole low-contrast eyes, smooth tapered short hair and brows, relaxes hands,
shapes draped shirt with clean round crew-neck collar and crisp bicep sleeves (no armpit skin),
straight-cut shorts, sock cuffs and sculpted football boots, bakes RGB fold/AO tint in KitShade,
and skins to the rig matching src/players/poses.ts."""
import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "assets" / "models" / "player.glb"
OUT.parent.mkdir(parents=True, exist_ok=True)

NOMINAL_HEIGHT = 1.95  # matches poses.ts NOMINAL_HEIGHT
REGIONS = ["skin", "hair", "shirt", "shorts", "socks", "boots", "hands", "eyes"]
COLOURS = {
    "skin": (0.80, 0.59, 0.45),
    "hair": (0.14, 0.10, 0.08),
    "shirt": (0.14, 0.34, 0.78),
    "shorts": (0.94, 0.94, 0.94),
    "socks": (0.14, 0.34, 0.78),
    "boots": (0.14, 0.15, 0.17),
    "hands": (0.80, 0.59, 0.45),
    "eyes": (0.88, 0.86, 0.84),
}

src = bpy.data.objects["GEO-body_male_realistic"]
eye_l_src = bpy.data.objects.get("GEO-body_male_realistic.eye.L")
eye_r_src = bpy.data.objects.get("GEO-body_male_realistic.eye.R")

if eye_l_src and eye_r_src:
    eye_l_rel = (eye_l_src.matrix_world.translation - src.matrix_world.translation).copy()
    eye_r_rel = (eye_r_src.matrix_world.translation - src.matrix_world.translation).copy()
else:
    eye_l_rel = Vector((0.0329, -0.1218, 1.5737))
    eye_r_rel = Vector((-0.0329, -0.1218, 1.5737))

for o in list(bpy.data.objects):
    if o != src:
        bpy.data.objects.remove(o, do_unlink=True)

src.modifiers.clear()
src.vertex_groups.clear()
for k in list(src.keys()):
    del src[k]

bpy.context.view_layer.objects.active = src
src.select_set(True)

co = np.array([tuple(src.matrix_world @ v.co) for v in src.data.vertices])
cx = float((co[:, 0].min() + co[:, 0].max()) / 2)
zmin = float(co[:, 2].min())
src_height = float(co[:, 2].max() - zmin)
s = NOMINAL_HEIGHT / src_height

src.location.x -= cx
src.location.z -= zmin
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
eye_l_pos = Vector((eye_l_rel.x, eye_l_rel.y, eye_l_rel.z - zmin))
eye_r_pos = Vector((eye_r_rel.x, eye_r_rel.y, eye_r_rel.z - zmin))

# symmetric un-subdivision preserves clean facial quad loops around eyes, nose, lips and jaw
unsub = src.modifiers.new("unsub", "DECIMATE")
unsub.decimate_type = "UNSUBDIV"
unsub.iterations = 2
bpy.ops.object.modifier_apply(modifier="unsub")

# measured joint coordinates in normalized source units (front = -Y, left = +X)
SH = (0.178, -0.005, 1.365)
EL = (0.276, 0.002, 1.120)
WR = (0.367, -0.048, 0.914)
HAND = (0.402, -0.095, 0.785)
HIP = (0.096, 0.002, 0.870)
KNEE = (0.132, 0.010, 0.475)
ANKLE = (0.172, 0.046, 0.092)
TOE = (0.184, -0.118, 0.022)

ARM_REST_SPREAD = round(math.atan2(WR[0] - SH[0], SH[2] - WR[2]), 4)
LEG_REST_SPREAD = round(math.atan2(ANKLE[0] - HIP[0], HIP[2] - ANKLE[2]), 4)

# single clean sloped collar plane passing around the neck cylinder cleanly above both shoulders
COLLAR_CO = Vector((0.0, -0.010, 1.412))
COLLAR_NO = Vector((0.0, -0.34, 0.9404)).normalized()
SLEEVE_END = 0.205
HAND_START = 0.495


def above_collar(p: Vector) -> bool:
    return (p - COLLAR_CO).dot(COLLAR_NO) > 0.0


def arm_t(p: Vector):
    """distance along the arm axis from shoulder toward hand in source units, or None if on torso"""
    if abs(p.x) < 0.160:
        return None
    sx = 1 if p.x > 0 else -1
    a = Vector((sx * SH[0], SH[1], SH[2]))
    b = Vector((sx * HAND[0], HAND[1], HAND[2]))
    d = b - a
    t = (p - a).dot(d) / d.length_squared
    if t < 0.02 or t > 1.15:
        return None
    off = p - (a + d * t)
    # generous radius along arm so bicep & armpit underside never fall out of arm classification
    if Vector((off.x, off.z)).length < 0.105 and abs(off.y) < 0.105:
        return t * d.length
    return None


def leg_axis_x(z: float, sx: float) -> float:
    t = max(0.0, min(1.0, (HIP[2] - z) / (HIP[2] - ANKLE[2])))
    return sx * (HIP[0] + (ANKLE[0] - HIP[0]) * t)


def leg_axis_y(z: float) -> float:
    t = max(0.0, min(1.0, (HIP[2] - z) / (HIP[2] - ANKLE[2])))
    return HIP[1] + (ANKLE[1] - HIP[1]) * t


def region(p: Vector) -> str:
    # neck and head cleanly above collar plane
    if above_collar(p):
        return "skin"
    t = arm_t(p)
    if t is not None:
        # entire upper shoulder/armpit stays shirt so no skin ever shows when arms lift
        if t < SLEEVE_END or (abs(p.x) < 0.215 and p.z > 1.18):
            return "shirt"
        return "hands" if t > HAND_START else "skin"
    if p.z < 0.085:
        return "boots"
    if p.z < 0.435:
        return "socks"
    if p.z < 0.655:
        return "skin"
    if p.z < 0.960:
        return "shorts"
    return "shirt"


def smooth_subset(bm: bmesh.types.BMesh, verts, iterations: int, factor: float):
    vset = set(verts)
    for _ in range(iterations):
        deltas = {}
        for v in vset:
            nbrs = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) in vset]
            if not nbrs:
                continue
            avg = sum((n.co for n in nbrs), Vector()) / len(nbrs)
            deltas[v] = (avg - v.co) * factor
        for v, d in deltas.items():
            v.co += d


def build_boot(bm: bmesh.types.BMesh, sx: float, mat_idx: int):
    """sleek sculpted football boot with flat outsole, rounded toebox and snug ankle collar"""
    stations = [
        (0.092, 0.028, 0.014, 0.074, 0.000),
        (0.078, 0.039, 0.002, 0.104, 0.000),
        (0.046, 0.042, 0.000, 0.108, 0.000),
        (0.008, 0.043, 0.000, 0.088, 0.002),
        (-0.036, 0.046, 0.000, 0.066, 0.004),
        (-0.082, 0.047, 0.000, 0.050, 0.006),
        (-0.122, 0.041, 0.002, 0.039, 0.006),
        (-0.148, 0.024, 0.009, 0.027, 0.004),
    ]
    n_ring = 8
    yaw = -sx * math.radians(4.5)
    cy, sy = math.cos(yaw), math.sin(yaw)
    ax, ay = sx * ANKLE[0], ANKLE[1]

    def to_world(lx, ly, lz):
        dy = ly - ay
        wx = ax + lx * cy - dy * sy
        wy = ay + lx * sy + dy * cy
        return Vector((wx, wy, lz))

    rings = []
    for y, hw, zb, zt, xsh in stations:
        ring = []
        zc = (zb + zt) * 0.5
        hz = (zt - zb) * 0.5
        for k in range(n_ring):
            ang = 2.0 * math.pi * k / n_ring
            ca, sa = math.cos(ang), math.sin(ang)
            if sa < 0:
                sz = -((-sa) ** 0.55)
                sx_shape = ca * (0.94 if abs(ca) > 0.4 else 1.0)
            else:
                sz = sa ** 0.85
                sx_shape = ca * (1.0 - 0.12 * sa)
            lx = sx * xsh + sx_shape * hw
            lz = max(0.0, zc + sz * hz)
            ring.append(bm.verts.new(to_world(lx, y, lz)))
        rings.append(ring)

    for r0, r1 in zip(rings, rings[1:]):
        for k in range(n_ring):
            kn = (k + 1) % n_ring
            f = bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            f.material_index = mat_idx
            f.smooth = True

    heel_c = bm.verts.new(to_world(0.0, 0.098, 0.044))
    toe_c = bm.verts.new(to_world(sx * 0.003, -0.156, 0.017))
    for k in range(n_ring):
        kn = (k + 1) % n_ring
        for tri in ((heel_c, rings[0][kn], rings[0][k]), (toe_c, rings[-1][k], rings[-1][kn])):
            f = bm.faces.new(tri)
            f.material_index = mat_idx
            f.smooth = True


def build_eye(bm: bmesh.types.BMesh, center: Vector, radius: float, mat_idx: int):
    """forward-pole eyeball so concentric rings form a clean circular iris and pupil"""
    xf = Matrix.Translation(center) @ Matrix.Rotation(math.radians(90.0), 4, "X")
    res = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=radius, matrix=xf)
    eye_verts = set(res["verts"])
    for f in bm.faces:
        if all(v in eye_verts for v in f.verts):
            f.material_index = mat_idx
            f.smooth = True


def build_collar_band(bm: bmesh.types.BMesh, body_bvh: BVHTree, mat_idx: int):
    """clean round athletic crew-neck rib band sitting flush along the exact collar plane"""
    n_seg = 22
    up_n = COLLAR_NO
    right_u = Vector((1.0, 0.0, 0.0))
    fwd_v = up_n.cross(right_u).normalized()
    rings = []
    # overlaps shirt generously below the seam, rounds smoothly into a neat collar rib, tucks snugly at neck
    profile = [
        (-0.020, 0.006),
        (-0.008, 0.013),
        (0.004, 0.012),
        (0.013, 0.005),
        (0.017, -0.001),
    ]
    for off_n, thick in profile:
        ring = []
        for k in range(n_seg):
            ang = 2.0 * math.pi * k / n_seg
            rad_dir = (right_u * math.sin(ang) + fwd_v * math.cos(ang)).normalized()
            origin = COLLAR_CO + up_n * off_n
            hit, nrm, _, _ = body_bvh.ray_cast(origin, rad_dir, 0.14)
            if hit is None:
                hit = origin + rad_dir * 0.068
                nrm = rad_dir
            n_out = nrm if nrm.dot(rad_dir) > 0 else rad_dir
            ring.append(bm.verts.new(hit + n_out.normalized() * thick))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(n_seg):
            kn = (k + 1) % n_seg
            f = bm.faces.new((r0[k], r0[kn], r1[kn], r1[k]))
            f.material_index = mat_idx
            f.smooth = True


def build_smooth_hair_cap(bm: bmesh.types.BMesh, head_bvh: BVHTree, mat_idx: int):
    """smooth, softly tapered short-crop footballer hair with rounded natural nape neckline"""
    centre = Vector((0.0, -0.048, 1.592))
    n_az = 30
    n_ring = 9

    def rim_phi(az: float) -> float:
        """polar angle from +Z crown to hairline (0=front -Y, pi/2=side +X, pi=back +Y)"""
        a = abs(az)
        knots = [
            (0.00, 1.03),   # forehead hairline
            (0.32, 1.02),
            (0.68, 0.99),   # soft temple curve
            (1.05, 1.32),   # gentle sideburn sweep
            (1.34, 1.36),   # soft sideburn in front of ear
            (1.62, 1.30),   # smoothly curving above ear
            (1.94, 1.72),   # sweeping down behind ear
            (2.34, 2.15),   # curved lower occiput
            (2.74, 2.28),   # rounded nape corner
            (math.pi, 2.31),  # natural curved nape
        ]
        for (a0, p0), (a1, p1) in zip(knots, knots[1:]):
            if a <= a1:
                u = (a - a0) / max(a1 - a0, 1e-6)
                u = u * u * (3.0 - 2.0 * u)
                return p0 + (p1 - p0) * u
        return knots[-1][1]

    def sample_point(az: float, frac: float, tuck: bool = False) -> Vector:
        phi = rim_phi(az) * frac
        dx = math.sin(phi) * math.sin(az)
        dy = -math.sin(phi) * math.cos(az)
        dz = math.cos(phi)
        direction = Vector((dx, dy, dz)).normalized()
        hit, normal, _, _ = head_bvh.ray_cast(centre, direction, 0.25)
        if hit is None:
            hit, normal, _, _ = head_bvh.find_nearest(centre + direction * 0.095)
        n_out = normal if normal.dot(direction) > 0 else direction
        n_out = n_out.normalized()
        if tuck:
            return hit - n_out * 0.0020
        edge_t = min(1.0, (1.0 - frac) / 0.34)
        edge_t = edge_t * edge_t * (3.0 - 2.0 * edge_t)
        crown_w = max(0.0, math.cos(min(phi, math.pi * 0.5))) ** 0.9
        front_w = max(0.0, math.cos(az)) * max(0.0, 1.0 - abs(frac - 0.62) * 1.8)
        thick = 0.0028 + edge_t * (0.0026 + 0.0085 * crown_w + 0.0020 * front_w)
        return hit + n_out * thick

    crown_v = bm.verts.new(sample_point(0.0, 0.0))
    rings = []
    for r in range(1, n_ring + 1):
        frac = r / n_ring
        ring = []
        for k in range(n_az):
            az = -math.pi + 2.0 * math.pi * k / n_az
            ring.append(bm.verts.new(sample_point(az, frac)))
        rings.append(ring)

    skirt = [bm.verts.new(sample_point(-math.pi + 2.0 * math.pi * k / n_az, 1.0, tuck=True)) for k in range(n_az)]
    rings.append(skirt)

    for k in range(n_az):
        kn = (k + 1) % n_az
        f = bm.faces.new((crown_v, rings[0][k], rings[0][kn]))
        f.material_index = mat_idx
        f.smooth = True

    for r0, r1 in zip(rings, rings[1:]):
        for k in range(n_az):
            kn = (k + 1) % n_az
            f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
            f.material_index = mat_idx
            f.smooth = True

    # smooth interior rings generously, then push any vertex back out to >=2.5 mm over scalp so skin never pokes through
    inner_verts = [crown_v] + [v for ring in rings[:-2] for v in ring]
    smooth_subset(bm, inner_verts, 3, 0.35)
    for v in inner_verts + rings[-2]:
        hit, nrm, _, _ = head_bvh.find_nearest(v.co)
        if hit is not None:
            out = (v.co - centre).normalized()
            n_out = nrm if nrm.dot(out) > 0 else out
            signed = (v.co - hit).dot(n_out.normalized())
            if signed < 0.0025:
                v.co += n_out.normalized() * (0.0025 - signed)


def build_brow(bm: bmesh.types.BMesh, sx: float, eye_center: Vector, head_bvh: BVHTree, mat_idx: int):
    """soft low-profile eyebrow arch shrink-fitted directly onto the brow ridge with tapered ends"""
    pts = [
        (sx * 0.013, eye_center.y - 0.025, eye_center.z + 0.019, 0.0014, 0.0002),
        (sx * 0.022, eye_center.y - 0.026, eye_center.z + 0.022, 0.0044, 0.0019),
        (sx * 0.034, eye_center.y - 0.024, eye_center.z + 0.024, 0.0046, 0.0021),
        (sx * 0.046, eye_center.y - 0.018, eye_center.z + 0.023, 0.0038, 0.0017),
        (sx * 0.055, eye_center.y - 0.008, eye_center.z + 0.019, 0.0014, 0.0002),
    ]
    rings = []
    for x, y, z, h, thick in pts:
        q = Vector((x, y, z))
        hit, nrm, _, _ = head_bvh.find_nearest(q)
        if nrm.y > 0:
            nrm = -nrm
        nrm = nrm.normalized()
        up = Vector((0.0, 0.0, 1.0))
        rings.append([
            bm.verts.new(hit - up * (h * 0.5) - nrm * 0.0010),
            bm.verts.new(hit - up * (h * 0.22) + nrm * thick),
            bm.verts.new(hit + up * (h * 0.22) + nrm * thick),
            bm.verts.new(hit + up * (h * 0.5) - nrm * 0.0010),
        ])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(3):
            verts = (r0[k], r1[k], r1[k + 1], r0[k + 1]) if sx > 0 else (r0[k], r0[k + 1], r1[k + 1], r1[k])
            f = bm.faces.new(verts)
            f.material_index = mat_idx
            f.smooth = True


mesh = src.data
mesh.name = "footballer"
mesh.materials.clear()
for uv in list(mesh.uv_layers):
    mesh.uv_layers.remove(uv)
for name in REGIONS:
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*COLOURS[name], 1.0)
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*COLOURS[name], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85 if name != "eyes" else 0.45
    mesh.materials.append(m)

bm = bmesh.new()
bm.from_mesh(mesh)

# 1. remove bare multi-toed feet below lower ankle (keep sock extending cleanly into boot collar)
bare_foot_faces = [f for f in bm.faces if f.calc_center_median().z < 0.072]
bmesh.ops.delete(bm, geom=bare_foot_faces, context="FACES")

# 2. relax splayed fingers and wrists into a natural calm cupped athletic hand
for v in bm.verts:
    t = arm_t(v.co)
    if t is None or t <= HAND_START - 0.01:
        continue
    sx = 1.0 if v.co.x > 0 else -1.0
    w_pt = Vector((sx * WR[0], WR[1], WR[2]))
    rel = v.co - w_pt
    arm_dir = (Vector((sx * HAND[0], HAND[1], HAND[2])) - w_pt).normalized()
    along = rel.dot(arm_dir)
    if along > 0.032:
        u = min(1.0, (along - 0.032) / 0.125)
        curl = u * u * 0.78
        v.co.x -= sx * 0.032 * curl
        v.co.y -= 0.010 * curl
        v.co.z += 0.018 * curl
        palm_y = w_pt.y + arm_dir.y * along
        v.co.y = palm_y + (v.co.y - palm_y) * (1.0 - 0.44 * u)

# 3. calm facial cleanup: keep mesh manifold (clean bone heat), narrow mouth ~15%, close lips flush with zero dark recess
for v in bm.verts:
    p = v.co
    # smoothly narrow mouth width ~15% with wide cosine falloff
    if 1.476 < p.z < 1.532 and abs(p.x) < 0.058 and p.y < -0.105:
        uz = abs(p.z - 1.5045) / 0.028
        ux = abs(p.x) / 0.058
        if uz < 1.0 and ux < 1.0:
            wz = math.cos(uz * math.pi * 0.5) ** 2
            wx = math.cos(ux * math.pi * 0.5) ** 1.5
            wy = max(0.0, min(1.0, (-p.y - 0.105) / 0.032))
            p.x *= 1.0 - 0.15 * wz * wx * wy

# close the parted lips completely and bring the shallow inner lip crease forward so no black shadow slot forms
for v in bm.verts:
    p = v.co
    if 1.492 < p.z < 1.518 and abs(p.x) < 0.030 and p.y < -0.105:
        t_x = min(1.0, (abs(p.x) / 0.024) ** 2)
        wx = math.cos(min(1.0, abs(p.x) / 0.030) * math.pi * 0.5)
        seam_z = 1.5040 + 0.0005 * t_x
        if p.y > -0.1475:
            # bring recessed mouth cavity / inner lip shelf forward flush with closed lip line
            target_y = -0.1482 + 0.0085 * t_x
            if p.y > target_y:
                p.y = target_y + (p.y - target_y) * 0.08
            p.z = seam_z + (p.z - seam_z) * 0.12
        else:
            # gently bring outer upper lip down and lower lip up so lips meet softly closed
            dz = p.z - seam_z
            if 0.0 < dz < 0.011:
                p.z -= 0.0022 * wx * (1.0 - dz / 0.011)
            elif -0.009 < dz <= 0.0:
                p.z += 0.0018 * wx * (1.0 + dz / 0.009)

# smooth lip crease gently without flattening the lower lip curve
lip_smooth = [v for v in bm.verts if 1.4995 < v.co.z < 1.5105 and abs(v.co.x) < 0.025 and v.co.y < -0.138]
smooth_subset(bm, lip_smooth, 1, 0.22)

cheek_verts = [
    v for v in bm.verts
    if 1.455 < v.co.z < 1.635 and v.co.y < -0.060 and abs(v.co.x) < 0.072
    and not (1.556 < v.co.z < 1.592 and 0.015 < abs(v.co.x) < 0.054)
    and not (1.518 < v.co.z < 1.555 and abs(v.co.x) < 0.022)
    and not (1.493 < v.co.z < 1.514 and abs(v.co.x) < 0.028)
]
smooth_subset(bm, cheek_verts, 1, 0.20)

# build BVH of clean head & neck BEFORE clothing edits so hair, brows and collar shrink-fit cleanly
head_bm = bmesh.new()
head_faces_src = [f for f in bm.faces if f.calc_center_median().z > 1.30]
vmap = {}
for f in head_faces_src:
    fverts = []
    for v in f.verts:
        if v not in vmap:
            vmap[v] = head_bm.verts.new(v.co)
        fverts.append(vmap[v])
    try:
        head_bm.faces.new(fverts)
    except ValueError:
        pass
head_bm.normal_update()
head_bvh = BVHTree.FromBMesh(head_bm)

# 4. crisp kit border cuts so shirt/shorts/sock hems, round crew-neck and bicep sleeve rings run clean
def cut(co_pt, no_vec, keep=lambda c: True):
    faces = [f for f in bm.faces if keep(f.calc_center_median())]
    if not faces:
        return
    geom = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=Vector(co_pt), plane_no=Vector(no_vec))


for z in (0.405, 0.435, 0.655, 0.680, 0.960):
    cut((0, 0, z), (0, 0, 1), lambda c: arm_t(c) is None)
# single continuous crew-neck loop around the neck cylinder above both shoulders
cut(COLLAR_CO, COLLAR_NO, lambda c: c.z > 1.32 and abs(c.x) < 0.16)
# crisp sleeve cuff and wrist cuts around the entire upper/lower arm circumference
for sx in (1, -1):
    a = Vector((sx * SH[0], SH[1], SH[2]))
    d = (Vector((sx * HAND[0], HAND[1], HAND[2])) - a).normalized()
    for t in (SLEEVE_END - 0.025, SLEEVE_END, HAND_START):
        cut(a + d * t, d, lambda c, sx=sx: c.x * sx > 0.145 and c.z < 1.38)

# 5. shape realistic athletic football clothing (draped torso, straight athletic shorts, clean cuffs)
torso_cloth = [v for v in bm.verts if 0.70 < v.co.z < 1.365 and arm_t(v.co) is None]
smooth_subset(bm, torso_cloth, 5, 0.45)

bm.normal_update()
for v in bm.verts:
    p = v.co
    if above_collar(p):
        continue
    t = arm_t(p)
    if t is not None:
        if t < SLEEVE_END or (abs(p.x) < 0.215 and p.z > 1.18):
            armpit_ramp = max(0.0, min(1.0, (abs(p.x) - 0.175) / 0.045))
            v.co += v.normal * (0.011 + 0.004 * armpit_ramp)
        elif t > HAND_START:
            v.co += v.normal * 0.0022
        continue
    if p.z >= 0.960:
        waist_fill = max(0.0, 1.0 - abs(p.z - 1.03) / 0.17)
        hem_step = max(0.0, 1.0 - (p.z - 0.960) / 0.055)
        # fade shirt thickness gently into the collar seam so collar band sits flush
        collar_dist = -(p - COLLAR_CO).dot(COLLAR_NO)
        collar_fade = max(0.0, min(1.0, collar_dist / 0.025))
        fold = 0.0020 * math.sin(math.atan2(p.y, p.x) * 6.0) * (1.0 - max(0.0, (p.z - 1.24) / 0.15))
        if p.y > 0.03 and 1.06 < p.z < 1.34 and abs(p.x) < 0.13:
            fold *= 0.10
        v.co += v.normal * ((0.012 + 0.009 * waist_fill + 0.004 * hem_step + fold) * (0.35 + 0.65 * collar_fade))
    elif 0.655 <= p.z < 0.960:
        if p.z < 0.84:
            sx = 1.0 if p.x >= 0 else -1.0
            cx_leg = leg_axis_x(p.z, sx)
            cy_leg = leg_axis_y(p.z)
            rad = Vector((p.x - cx_leg, p.y - cy_leg, 0.0))
            if rad.length > 0.005:
                rad.normalize()
                out = 0.0145
                medial = max(0.0, -sx * rad.x)
                out *= (1.0 - 0.58 * medial)
                v.co.x += rad.x * out
                v.co.y += rad.y * out
        else:
            v.co += v.normal * 0.0145
            if p.y < -0.05 and abs(p.x) < 0.07:
                v.co.y -= 0.008
    elif 0.072 <= p.z <= 0.435:
        cuff = 0.0038 if p.z > 0.402 else 0.0
        in_boot = 0.0 if p.z > 0.105 else -0.004 * (1.0 - (p.z - 0.072) / 0.033)
        v.co += v.normal * (0.0045 + cuff + in_boot)

# 6. assign base regions to body faces
for f in bm.faces:
    f.material_index = REGIONS.index(region(f.calc_center_median()))
    f.smooth = True

# double-check: zero skin faces can remain trapped in the armpit/torso zone below the collar
shirt_idx = REGIONS.index("shirt")
skin_idx = REGIONS.index("skin")
for f in bm.faces:
    if f.material_index != skin_idx:
        continue
    c = f.calc_center_median()
    if not above_collar(c) and 0.960 <= c.z <= 1.42 and abs(c.x) < 0.225:
        f.material_index = shirt_idx

# 7. remove hidden crown/back scalp faces well inside the smooth hair shell
buried_scalp = [
    f for f in bm.faces
    if (f.calc_center_median().z > 1.645 and f.calc_center_median().y > -0.095)
    or (f.calc_center_median().z > 1.545 and f.calc_center_median().y > 0.005)
]
bmesh.ops.delete(bm, geom=buried_scalp, context="FACES")

# 8. add smooth short-crop hair cap, brows, round crew-neck collar band, forward-pole eyes and boots
build_smooth_hair_cap(bm, head_bvh, REGIONS.index("hair"))
build_brow(bm, 1.0, eye_l_pos, head_bvh, REGIONS.index("hair"))
build_brow(bm, -1.0, eye_r_pos, head_bvh, REGIONS.index("hair"))
build_collar_band(bm, head_bvh, REGIONS.index("shirt"))
build_eye(bm, eye_l_pos + Vector((0.0, 0.001, 0.0)), 0.0124, REGIONS.index("eyes"))
build_eye(bm, eye_r_pos + Vector((0.0, 0.001, 0.0)), 0.0124, REGIONS.index("eyes"))
build_boot(bm, 1.0, REGIONS.index("boots"))
build_boot(bm, -1.0, REGIONS.index("boots"))
head_bm.free()

bmesh.ops.dissolve_degenerate(bm, dist=0.00001, edges=list(bm.edges))
bmesh.ops.triangulate(bm, faces=list(bm.faces))
bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
bm.normal_update()

# 9. bake vertex colours (KitShade RGB: fabric folds, cuffs, soft lips, facial AO, low-contrast circular iris)
tint = bm.loops.layers.color.new("KitShade")
bm.faces.ensure_lookup_table()
for f in bm.faces:
    rname = REGIONS[f.material_index]
    for loop in f.loops:
        p = loop.vert.co
        n = loop.vert.normal
        rgb = (1.0, 1.0, 1.0)
        if rname == "eyes":
            ec = eye_l_pos if p.x > 0 else eye_r_pos
            d = (p - ec).normalized()
            ang = math.acos(max(-1.0, min(1.0, -d.y)))
            if ang < 0.28:
                rgb = (0.14, 0.12, 0.11)
            elif ang < 0.50:
                u = (ang - 0.28) / 0.22
                rgb = (0.26 + 0.14 * u, 0.20 + 0.12 * u, 0.16 + 0.10 * u)
            elif ang < 0.62:
                u = (ang - 0.50) / 0.12
                rgb = (0.40 + 0.36 * u, 0.32 + 0.42 * u, 0.26 + 0.45 * u)
            else:
                lid = 0.78 if d.z > 0.20 else 0.93
                rgb = (0.76 * lid, 0.74 * lid, 0.71 * lid)
        elif rname == "skin":
            sh = 1.0
            warm_lip = 0.0
            if p.z > 1.42:
                for ec in (eye_l_pos, eye_r_pos):
                    de = (p - ec).length
                    if de < 0.028:
                        sh *= 0.87 + 0.13 * (de / 0.028)
                if 1.515 < p.z < 1.538 and abs(p.x) < 0.017 and p.y < -0.125 and n.z < -0.2:
                    sh *= 0.89
                # soft natural muted lip tone (no dark shadow gap)
                if 1.495 < p.z < 1.514 and abs(p.x) < 0.025 and p.y < -0.134:
                    lw = max(0.0, 1.0 - abs(p.z - 1.5042) / 0.0095) * max(0.0, 1.0 - abs(p.x) / 0.025)
                    warm_lip = lw
            r_c = sh * (1.0 - 0.03 * warm_lip)
            g_c = sh * (0.985 - 0.11 * warm_lip)
            b_c = sh * (0.975 - 0.12 * warm_lip)
            rgb = (r_c, g_c, b_c)
        elif rname == "hair":
            if p.z < 1.608 and p.y < -0.105:
                sh = 0.88
            else:
                # soft tapered hair gradient from nape/sides to crown
                sh = 0.82 + 0.18 * max(0.0, min(1.0, (p.z - 1.49) / 0.18))
            rgb = (sh, sh, sh)
        elif rname == "shirt":
            t = arm_t(p)
            sh = 1.0
            if t is not None and t > SLEEVE_END - 0.025:
                sh = 0.79
            elif abs((p - COLLAR_CO).dot(COLLAR_NO)) < 0.018 and math.hypot(p.x, p.y + 0.010) < 0.105:
                sh = 0.79  # crew-neck collar band
            elif p.z < 0.985:
                sh = 0.84
            else:
                if p.y > 0.03 and 1.04 < p.z < 1.34 and abs(p.x) < 0.13:
                    sh = 0.98
                else:
                    sh = 0.93 + 0.07 * math.cos(math.atan2(p.y, p.x) * 6.0)
                if 1.22 < p.z < 1.35 and abs(p.x) > 0.155:
                    sh *= 0.86
            rgb = (sh, sh, sh)
        elif rname == "shorts":
            sh = 0.95
            if p.z < 0.680:
                sh = 0.80
            elif p.z > 0.935:
                sh = 0.86
            elif abs(p.x) < 0.045 and p.z < 0.83:
                sh = 0.80
            else:
                sh = 0.92 + 0.06 * math.cos(math.atan2(p.y, p.x) * 4.0)
            rgb = (sh, sh, sh)
        elif rname == "socks":
            if 0.405 < p.z < 0.432:
                sh = 0.78
            elif p.z < 0.118:
                sh = 0.85
            else:
                sh = 0.95
            rgb = (sh, sh, sh)
        elif rname == "boots":
            if p.z < 0.022:
                sh = 0.46
            elif p.z > 0.088:
                sh = 0.78
            else:
                sh = 0.88 if p.y < -0.05 else 0.76
            rgb = (sh, sh, sh)
        elif rname == "hands":
            sh = 0.92 + 0.08 * max(-1.0, min(1.0, n.z))
            rgb = (sh, sh, sh)
        loop[tint] = (rgb[0], rgb[1], rgb[2], 1.0)

# 10. scale cleanly to NOMINAL_HEIGHT = 1.95 m (ground at z = 0)
for v in bm.verts:
    v.co *= s
    if v.co.z < 0.0:
        v.co.z = 0.0

bm.to_mesh(mesh)
bm.free()
mesh.validate()
mesh.color_attributes.active_color = mesh.color_attributes["KitShade"]
mesh.color_attributes.render_color_index = 0


def J(x, y, z):
    return Vector((x * s, y * s, z * s))


# 11. build armature matching actual measured joints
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


bone("hips", J(0, 0.002, 0.870), J(0, 0.002, 0.985))
bone("spine", J(0, 0.002, 0.985), J(0, -0.008, 1.385), "hips")
bone("head", J(0, -0.015, 1.405), J(0, -0.045, 1.685), "spine")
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

head_vg = src.vertex_groups["head"]
spine_vg = src.vertex_groups["spine"]
foot_l_vg = src.vertex_groups["foot.L"]
foot_r_vg = src.vertex_groups["foot.R"]
shin_l_vg = src.vertex_groups["shin.L"]
shin_r_vg = src.vertex_groups["shin.R"]

# mark vertices belonging to the shirt/collar so the collar band never pulls away when the head bows
shirt_vert_ids = {vid for p in mesh.polygons if REGIONS[p.material_index] == "shirt" for vid in p.vertices}

for v in mesh.vertices:
    z_src = v.co.z / s
    if z_src > 1.455:
        for vg in src.vertex_groups:
            vg.remove([v.index])
        head_vg.add([v.index], 1.0, "REPLACE")
        continue
    if v.index in shirt_vert_ids and z_src > 1.34 and abs(v.co.x / s) < 0.14:
        for vg in src.vertex_groups:
            vg.remove([v.index])
        spine_vg.add([v.index], 1.0, "REPLACE")
        continue
    if z_src < 0.108:
        fvg = foot_l_vg if v.co.x >= 0 else foot_r_vg
        svg = shin_l_vg if v.co.x >= 0 else shin_r_vg
        for vg in src.vertex_groups:
            vg.remove([v.index])
        if z_src < 0.072:
            fvg.add([v.index], 1.0, "REPLACE")
        else:
            w_shin = (z_src - 0.072) / (0.108 - 0.072) * 0.45
            fvg.add([v.index], 1.0 - w_shin, "REPLACE")
            svg.add([v.index], w_shin, "REPLACE")
        continue

    weights = sorted(((g.group, g.weight) for g in v.groups if g.weight > 0), key=lambda g: g[1], reverse=True)
    if not weights:
        best_vg = src.vertex_groups["spine"]
        best_d = 1e9
        for b in arm_data.bones:
            mid = (b.head_local + b.tail_local) * 0.5
            d = (v.co - mid).length
            if d < best_d:
                best_d = d
                best_vg = src.vertex_groups[b.name]
        best_vg.add([v.index], 1.0, "REPLACE")
        continue
    total = sum(w for _, w in weights[:4])
    for group, weight in weights[:4]:
        src.vertex_groups[group].add([v.index], weight / total, "REPLACE")
    for group, _ in weights[4:]:
        src.vertex_groups[group].remove([v.index])

unweighted = sum(1 for v in mesh.vertices if not v.groups)
assert unweighted == 0

src.name = "player"
rig["armRestSpread"] = ARM_REST_SPREAD
rig["legRestSpread"] = LEG_REST_SPREAD

tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
print(f"TRIS={tris} VERTS={len(mesh.vertices)} armRestSpread={ARM_REST_SPREAD} legRestSpread={LEG_REST_SPREAD}")

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(
    filepath=str(OUT),
    export_format="GLB",
    export_yup=True,
    export_extras=True,
    export_animations=False,
    export_skins=True,
    export_vertex_color="ACTIVE",
    export_vertex_color_name="KitShade",
)
print("WROTE", OUT, OUT.stat().st_size, "bytes")
