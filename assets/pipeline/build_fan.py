#!/usr/bin/env python3
"""Gera o asset parametrico limpo fan.glb (<=0.16x0.14x0.12 m, mov_rotor e mov_nozzle).
Rode headless:
  blender --background --python assets/pipeline/build_fan.py
"""
import json, math, os
import bmesh, bpy
from mathutils import Matrix, Vector

OUT_GLB = os.path.abspath("public/assets/glb/fan.glb")
OUT_THUMB = os.path.abspath("public/assets/thumbnails/fan.png")
OUT_META = os.path.abspath("assets/metadata/fan.json")

PALETTE = {
    "mat_navy_metal": ((0.019, 0.044, 0.091, 1.0), 0.65, 0.38),       # #263B55
    "mat_orange": ((0.871, 0.254, 0.017, 1.0), 0.15, 0.42),           # #F18A23
    "mat_brushed_aluminum": ((0.521, 0.565, 0.578, 1.0), 0.85, 0.28), # #BFC6C8
    "mat_rotor_blue": ((0.06, 0.22, 0.48, 1.0), 0.35, 0.35),
}

DRUM_Z = 0.064

def make_mat(name):
    rgba, metallic, roughness = PALETTE[name]
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat

def make_obj(name, mat, bm, parent=None, loc=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.location = Vector(loc)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj

def add_hollow_tube(bm, r1_out, r2_out, thick, length, segs=24, mat=Matrix.Identity(4)):
    r1_in, r2_in = max(r1_out - thick, 0.002), max(r2_out - thick, 0.002)
    rings = []
    for z, ro, ri in ((0.0, r1_out, r1_in), (length, r2_out, r2_in)):
        outer = [bm.verts.new(mat @ Vector((ro * math.cos(2 * math.pi * i / segs), ro * math.sin(2 * math.pi * i / segs), z))) for i in range(segs)]
        inner = [bm.verts.new(mat @ Vector((ri * math.cos(2 * math.pi * i / segs), ri * math.sin(2 * math.pi * i / segs), z))) for i in range(segs)]
        rings.append((outer, inner))
    (o0, i0), (o1, i1) = rings
    for k in range(segs):
        kn = (k + 1) % segs
        bm.faces.new((o0[k], o0[kn], o1[kn], o1[k]))
        bm.faces.new((i0[kn], i0[k], i1[k], i1[kn]))
        bm.faces.new((o0[kn], o0[k], i0[k], i0[kn]))
        bm.faces.new((o1[k], o1[kn], i1[kn], i1[k]))

def add_box(bm, center, size, mat=Matrix.Identity(4)):
    m = mat @ Matrix.Translation(center) @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)

def build_housing(root, m_navy, m_alum):
    bm_navy = bmesh.new()
    # Base retangular e suportes laterais
    add_box(bm_navy, (0.0, 0.0, 0.007), (0.095, 0.088, 0.014))
    for sy in (-0.024, 0.024):
        add_box(bm_navy, (0.0, sy, 0.024), (0.064, 0.012, 0.024))
    # Tambor cilindrico oco orientado no eixo Y
    rot_y = Matrix.Translation((0.0, -0.030, DRUM_Z)) @ Matrix.Rotation(-math.pi / 2.0, 4, "X")
    add_hollow_tube(bm_navy, 0.048, 0.048, 0.006, 0.060, segs=24, mat=rot_y)
    # Tampa traseira (+Y)
    back_m = Matrix.Translation((0.0, 0.028, DRUM_Z)) @ Matrix.Rotation(-math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(bm_navy, cap_ends=True, cap_tris=False, segments=24, radius1=0.048, radius2=0.048, depth=0.006, matrix=back_m)
    housing = make_obj("vis_housing", m_navy, bm_navy, root)

    bm_al = bmesh.new()
    # Aro frontal e grade em cruz robusta (4 raios + cubo central)
    bezel_m = Matrix.Translation((0.0, -0.032, DRUM_Z)) @ Matrix.Rotation(-math.pi / 2.0, 4, "X")
    add_hollow_tube(bm_al, 0.050, 0.050, 0.005, 0.005, segs=24, mat=bezel_m)
    for ang in (0.0, math.pi / 2.0):
        gm = Matrix.Translation((0.0, -0.031, DRUM_Z)) @ Matrix.Rotation(ang, 4, "Y")
        add_box(bm_al, (0.0, 0.0, 0.0), (0.092, 0.003, 0.004), mat=gm)
    cap_m = Matrix.Translation((0.0, -0.031, DRUM_Z)) @ Matrix.Rotation(-math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(bm_al, cap_ends=True, cap_tris=False, segments=12, radius1=0.011, radius2=0.011, depth=0.005, matrix=cap_m)
    # 4 parafusos prateados na base
    for sx in (-0.038, 0.038):
        for sy in (-0.034, 0.034):
            bm_m = Matrix.Translation((sx, sy, 0.0155))
            bmesh.ops.create_cone(bm_al, cap_ends=True, cap_tris=False, segments=8, radius1=0.0045, radius2=0.0045, depth=0.004, matrix=bm_m)
    guard = make_obj("vis_guard", m_alum, bm_al, root)
    return [housing, guard]

def build_rotor(root, m_blue):
    bm = bmesh.new()
    hub_m = Matrix.Rotation(-math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=12, radius1=0.012, radius2=0.012, depth=0.022, matrix=hub_m)
    for i in range(6):
        ang = i * (math.pi / 3.0)
        bm_rot = Matrix.Rotation(ang, 4, "Y") @ Matrix.Translation((0.024, 0.0, 0.0)) @ Matrix.Rotation(0.45, 4, "X")
        add_box(bm, (0.0, 0.0, 0.0), (0.028, 0.014, 0.003), mat=bm_rot)
    return make_obj("mov_rotor", m_blue, bm, root, loc=(0.0, -0.004, DRUM_Z))

def build_nozzle(root, m_orange):
    bm = bmesh.new()
    rot_x = Matrix.Rotation(math.pi / 2.0, 4, "Y")
    add_hollow_tube(bm, 0.023, 0.015, 0.003, 0.044, segs=20, mat=rot_x)
    # Flange base do bocal
    add_hollow_tube(bm, 0.026, 0.026, 0.005, 0.006, segs=20, mat=rot_x)
    return make_obj("mov_nozzle", m_orange, bm, root, loc=(0.04, 0.0, 0.05))

def render_thumb(objs):
    scene = bpy.context.scene
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = OUT_THUMB
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p[i] for p in pts) for i in range(3)))
    hi = Vector((max(p[i] for p in pts) for i in range(3)))
    center = (lo + hi) * 0.5
    radius = max((hi - lo).length * 0.5, 0.02)
    cam = bpy.data.objects.new("thumb_cam", bpy.data.cameras.new("thumb_cam"))
    cam.data.clip_start = 0.001
    scene.collection.objects.link(cam)
    cam.location = center + Vector((1.7, -1.7, 1.3)).normalized() * (radius * 3.1)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (center - cam.location).to_track_quat("-Z", "Y")
    scene.camera = cam
    for nm, off, mult in (("key", (2.0, -1.6, 2.2), 18.0), ("fill", (-2.0, 1.4, 1.2), 8.0)):
        ld = bpy.data.lights.new(nm, type="AREA")
        ld.energy = mult * radius * radius * 10.0
        ld.size = radius * 2.5
        lt = bpy.data.objects.new(nm, ld)
        scene.collection.objects.link(lt)
        lt.location = center + Vector(off) * radius
        lt.rotation_mode = "QUATERNION"
        lt.rotation_quaternion = (center - lt.location).to_track_quat("-Z", "Y")
    scene.world = scene.world or bpy.data.worlds.new("w")
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.88, 0.88, 0.88, 1.0)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m_navy, m_orange = make_mat("mat_navy_metal"), make_mat("mat_orange")
    m_alum, m_blue = make_mat("mat_brushed_aluminum"), make_mat("mat_rotor_blue")
    root = bpy.data.objects.new("asset_fan", None)
    bpy.context.scene.collection.objects.link(root)
    parts = build_housing(root, m_navy, m_alum)
    parts.append(build_rotor(root, m_blue))
    parts.append(build_nozzle(root, m_orange))
    nozzle_empty = bpy.data.objects.new("nozzle_origin", None)
    nozzle_empty.parent = root
    nozzle_empty.location = Vector((0.04, 0.0, 0.05))
    bpy.context.scene.collection.objects.link(nozzle_empty)
    bpy.context.view_layer.update()
    for p in (OUT_GLB, OUT_THUMB, OUT_META):
        os.makedirs(os.path.dirname(p), exist_ok=True)
    render_thumb(parts)
    bpy.ops.object.select_all(action="DESELECT")
    for o in [root, nozzle_empty, *parts]:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", use_selection=True,
                              export_yup=True, export_apply=True, export_materials="EXPORT")
    meta = {
        "id": "fan", "glb": "public/assets/glb/fan.glb", "thumbnail": "public/assets/thumbnails/fan.png",
        "footprint_m": [0.2, 0.12, 0.2], "ports": [], "markers": {"nozzle_origin": [0.04, 0.05, 0]},
        "movingNodes": ["mov_rotor", "mov_nozzle"],
        "materials": ["mat_navy_metal", "mat_orange", "mat_brushed_aluminum"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    }
    with open(OUT_META, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts)
    print("[fan] OK tris=%d size=%d" % (tris, os.path.getsize(OUT_GLB)), flush=True)

if __name__ == "__main__":
    main()
