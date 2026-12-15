"""Print triangle count, bounds, materials and attributes of a .glb. usage: python check_glb.py file.glb"""
import json
import struct
import sys

b = open(sys.argv[1], "rb").read()
jl, _ = struct.unpack("<II", b[12:20])
j = json.loads(b[20:20 + jl])
acc = j["accessors"]
tris = 0
for m in j["meshes"]:
    for p in m["primitives"]:
        tris += acc[p["indices"]]["count"] // 3
        print("mesh", m.get("name"), "attrs", list(p["attributes"]), "material", p.get("material"))
        pos = acc[p["attributes"]["POSITION"]]
        print("pos min", pos["min"], "max", pos["max"], "verts", pos["count"])
print("tris", tris, "materials", [m.get("name") for m in j.get("materials", [])], "textures", len(j.get("textures", [])))
print("nodes", [(n.get("name"), n.get("mesh")) for n in j["nodes"]])
