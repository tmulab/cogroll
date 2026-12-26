#!/usr/bin/env python3
"""Gera o asset parametrico exato grid_board (7x7, 1.40x0.05x1.40 m Y-up).
Rode headless:
  blender --background --python assets/pipeline/build_grid_board.py
"""
import json, os
import bmesh, bpy
from mathutils import Vector

OUT_GLB = os.path.abspath("public/assets/glb/grid_board.glb")
OUT_THUMB = os.path.abspath("public/assets/thumbnails/grid_board.png")
OUT_META = os.path.abspath("assets/metadata/grid_board.json")

PALETTE = {
    "mat_navy_metal": ((0.019, 0.044, 0.091, 1.0), 0.65, 0.38),       # #263B55
    "mat_wood": ((0.672, 0.439, 0.227, 1.0), 0.0, 0.75),              # #D6B183
    "mat_brushed_aluminum": ((0.521, 0.565, 0.578, 1.0), 0.85, 0.28), # #BFC6C8
}

def make_mat(name):
    rgba, metallic, roughness = PALETTE[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
    return mat

def add_box(bm, center, size):
    cx, cy, cz = center
    sx, sy, sz = size
    verts = []
    for dz in (-0.5, 0.5):
        for dy in (-0.5, 0.5):
            for dx in (-0.5, 0.5):
                verts.append(bm.verts.new((cx + dx * sx, cy + dy * sy, cz + dz * sz)))
    for f in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)):
        bm.faces.new([verts[i] for i in f])

def add_cyl(bm, center, radius, height, segs=8):
    from mathutils import Matrix
    mat = Matrix.Translation(center)
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs,
                          radius1=radius, radius2=radius, depth=height, matrix=mat)

def build_part(name, mat, populate):
    bm = bmesh.new()
    populate(bm)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj

def render_thumb(objs):
    scene = bpy.context.scene
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = OUT_THUMB
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    lo = Vector((min(p[i] for p in pts) for i in range(3)))
    hi = Vector((max(p[i] for p in pts) for i in range(3)))
    center = (lo + hi) * 0.5
    radius = max((hi - lo).length * 0.5, 0.05)
    cam = bpy.data.objects.new("thumb_cam", bpy.data.cameras.new("thumb_cam"))
    scene.collection.objects.link(cam)
    cam.location = center + Vector((1.6, -1.6, 1.45)).normalized() * (radius * 2.8)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (center - cam.location).to_track_quat("-Z", "Y")
    scene.camera = cam
    for nm, off, mult in (("key", (1.8, -1.4, 2.2), 18.0), ("fill", (-1.8, 1.2, 1.3), 8.0)):
        ld = bpy.data.lights.new(nm, type="AREA")
        ld.energy = mult * radius * radius * 10.0
        ld.size = radius * 2.2
        lt = bpy.data.objects.new(nm, ld)
        scene.collection.objects.link(lt)
        lt.location = center + Vector(off) * radius
        lt.rotation_mode = "QUATERNION"
        lt.rotation_quaternion = (center - lt.location).to_track_quat("-Z", "Y")
    scene.world = scene.world or bpy.data.worlds.new("w")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.88, 0.88, 0.88, 1.0)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    bpy.ops.render.render(write_still=True)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    m_navy = make_mat("mat_navy_metal")
    m_wood = make_mat("mat_wood")
    m_alum = make_mat("mat_brushed_aluminum")

    def make_frame(bm):
        for sx in (-0.64, 0.64):
            for sy in (-0.64, 0.64):
                add_box(bm, (sx, sy, 0.006), (0.10, 0.10, 0.012))
        add_box(bm, (0.0, 0.0, 0.025), (1.36, 1.36, 0.026))
        # Moldura externa exata 1.40 x 1.40 m (topo z=0.048)
        for sy in (-0.688, 0.688):
            add_box(bm, (0.0, sy, 0.030), (1.40, 0.024, 0.036))
        for sx in (-0.688, 0.688):
            add_box(bm, (sx, 0.0, 0.030), (0.024, 1.352, 0.036))

    def make_tiles(bm):
        for r in range(7):
            for c in range(7):
                add_box(bm, ((c - 3) * 0.20, (r - 3) * 0.20, 0.044), (0.186, 0.186, 0.012))

    def make_metal(bm):
        for r in range(7):
            for c in range(7):
                add_cyl(bm, ((c - 3) * 0.20, (r - 3) * 0.20, 0.0496), 0.013, 0.0008, segs=8)
        for sx in (-0.688, 0.688):
            for sy in (-0.688, 0.688):
                add_cyl(bm, (sx, sy, 0.049), 0.014, 0.002, segs=8)

    frame = build_part("vis_frame", m_navy, make_frame)
    tiles = build_part("vis_tiles", m_wood, make_tiles)
    metal = build_part("vis_sockets", m_alum, make_metal)
    root = bpy.data.objects.new("asset_grid_board", None)
    bpy.context.scene.collection.objects.link(root)
    for o in (frame, tiles, metal):
        o.parent = root

    for p in (OUT_GLB, OUT_THUMB, OUT_META):
        os.makedirs(os.path.dirname(p), exist_ok=True)
    render_thumb([frame, tiles, metal])

    bpy.ops.object.select_all(action="DESELECT")
    for o in (root, frame, tiles, metal):
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", use_selection=True,
                              export_yup=True, export_apply=True, export_materials="EXPORT")

    meta = {
        "id": "grid_board",
        "glb": "public/assets/glb/grid_board.glb",
        "thumbnail": "public/assets/thumbnails/grid_board.png",
        "footprint_m": [1.4, 0.05, 1.4],
        "ports": [], "markers": {}, "movingNodes": [],
        "materials": ["mat_wood", "mat_navy_metal", "mat_brushed_aluminum"],
        "budget": "simple",
        "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    }
    with open(OUT_META, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in (frame, tiles, metal))
    print("[grid_board] OK tris=%d size=%d" % (tris, os.path.getsize(OUT_GLB)), flush=True)

if __name__ == "__main__":
    main()
