#!/usr/bin/env python3
"""Passo Blender OBRIGATORIO do lote P6: malha do TRELLIS.2 -> asset jogavel.
Rode SEMPRE headless:
  blender --background --python assets/pipeline/blender_to_asset.py -- \
      --manifest assets/pipeline/manifest.json --asset straight_track --in x.glb --out-dir public/assets/glb
Convencoes (docs/03_ASSETS_3D.md): Z-up (Blender) -> Y-up (glTF export_yup), metros,
grade 0,20 m, degrau 0,05 m, bolinha 0,040 m, progressao +X. Portas sao EMPTYs.
"""
import argparse, json, math, os, sys
import bmesh, bpy
from mathutils import Matrix, Vector

SIMPLE_TRIS, MECHANISM_TRIS = (500, 4000), (3000, 12000)
# Dimensoes nominais em runtime Y-up [X, Y_altura, Z_prof] (m).
FOOTPRINT = {
    "grid_board": (1.40, 0.05, 1.40), "marble": (0.04, 0.04, 0.04),
    "ball_start": (0.20, 0.16, 0.20), "straight_track": (0.20, 0.09, 0.20),
    "slope_track": (0.20, 0.14, 0.20), "curved_track": (0.20, 0.09, 0.20),
    "bridge": (0.40, 0.12, 0.20), "transparent_tube": (0.20, 0.09, 0.20),
    "spring_launcher": (0.20, 0.14, 0.20), "funnel": (0.20, 0.24, 0.20),
    "fan": (0.20, 0.12, 0.20), "goal": (0.20, 0.08, 0.20),
}
LINEAR_X_ASSETS = {"bridge", "straight_track", "slope_track", "transparent_tube", "ball_start", "spring_launcher"}
MATERIALS = {
    "mat_wood": (0.72, 0.55, 0.35, 1.0), "mat_navy_metal": (0.10, 0.15, 0.25, 1.0),
    "mat_brushed_aluminum": (0.75, 0.77, 0.80, 1.0), "mat_orange": (0.95, 0.45, 0.10, 1.0),
    "mat_acrylic": (0.85, 0.92, 0.98, 0.25), "mat_rubber": (0.12, 0.12, 0.12, 1.0),
    "mat_goal": (0.30, 0.65, 0.30, 1.0), "mat_ball": (0.95, 0.45, 0.10, 1.0),
}

def log(msg):
    print("[p6-asset] %s" % msg, flush=True)

def load_manifest(path, asset_id):
    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    for asset in data["assets"]:
        if asset["id"] == asset_id:
            return data, asset
    raise SystemExit("asset %r nao existe no manifesto" % asset_id)

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def ensure_materials():
    made = {}
    for name, rgba in MATERIALS.items():
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = rgba
            if name == "mat_acrylic":
                bsdf.inputs["Alpha"].default_value = rgba[3]
                if hasattr(mat, "blend_method"):
                    mat.blend_method = "BLEND"
        made[name] = mat
    return made

def import_generated(path):
    if not os.path.isfile(path):
        raise SystemExit("GLB de entrada ausente: %s" % path)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("GLB sem malha: %s" % path)
    return meshes

def bounds(meshes):
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p[i] for p in pts) for i in range(3)))
    hi = Vector((max(p[i] for p in pts) for i in range(3)))
    return lo, hi

def normalize_to_nominal(meshes, asset_id):
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    span = hi - lo
    if asset_id in LINEAR_X_ASSETS and span.y > span.x * 1.15:
        rot = Matrix.Rotation(math.pi / 2.0, 4, "Z")
        for o in meshes:
            o.matrix_world = rot @ o.matrix_world
        bpy.context.view_layer.update()
        lo, hi = bounds(meshes)
        span = hi - lo
        log("rotacionado +90 deg em Z para alinhar eixo longo em +X")
    # Converte FOOTPRINT Y-up [X, Y_altura, Z_prof] para Blender Z-up [X, Z_prof, Y_altura]
    wx, hy, dz = FOOTPRINT[asset_id]
    target = Vector((wx, dz, hy))
    scale = min((target[i] / span[i] for i in range(3) if span[i] > 1e-9), default=1.0)
    smat = Matrix.Scale(scale, 4)
    for o in meshes:
        o.matrix_world = smat @ o.matrix_world
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    target_cx = 0.10 if asset_id == "bridge" else 0.0
    offset = Vector((target_cx - (lo.x + hi.x) * 0.5, -(lo.y + hi.y) * 0.5, -lo.z))
    tmat = Matrix.Translation(offset)
    for o in meshes:
        o.matrix_world = tmat @ o.matrix_world
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    log("escala %.4f -> Z-up %s" % (scale, tuple(round(hi[i] - lo[i], 4) for i in range(3))))

def weld_meshes(meshes, dist=1e-4):
    before = after = 0
    for obj in meshes:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        before += len(bm.verts)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=dist)
        after += len(bm.verts)
        bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()
    log("weld vertices: %d -> %d" % (before, after))

def clean_asset_geometry(meshes, asset_id):
    if asset_id == "funnel":
        removed = 0
        for obj in meshes:
            mw = obj.matrix_world
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bm.faces.ensure_lookup_table()
            kill = [f for f in bm.faces if (mw @ f.calc_center_median()).x > 0.079 and (mw @ f.calc_center_median()).z < 0.072]
            if kill:
                removed += len(kill)
                bmesh.ops.delete(bm, geom=kill, context="FACES")
            bm.to_mesh(obj.data)
            bm.free()
            obj.data.update()
        log("funnel: removidas %d faces da tampa de saida (+X)" % removed)
    elif asset_id == "goal":
        removed = 0
        for obj in meshes:
            mw = obj.matrix_world
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bm.faces.ensure_lookup_table()
            kill = [
                f for f in bm.faces
                if (mw @ f.calc_center_median()).x > 0.074
                and (mw @ f.calc_center_median()).z > 0.042
                and abs((mw @ f.calc_center_median()).y) < 0.052
            ]
            if kill:
                removed += len(kill)
                bmesh.ops.delete(bm, geom=kill, context="FACES")
            bm.to_mesh(obj.data)
            bm.free()
            obj.data.update()
        rot = Matrix.Rotation(math.pi, 4, "Z")
        for obj in meshes:
            obj.matrix_world = rot @ obj.matrix_world
        bpy.context.view_layer.update()
        log("goal: removidas %d faces da barra frontal e rotacionado 180 deg em Z (entrada -X)" % removed)
    elif asset_id == "slope_track":
        neg = [obj.matrix_world @ v.co for obj in meshes for v in obj.data.vertices if (obj.matrix_world @ v.co).x < -0.04]
        pos = [obj.matrix_world @ v.co for obj in meshes for v in obj.data.vertices if (obj.matrix_world @ v.co).x > 0.04]
        if neg and pos and max(p.z for p in pos) > max(p.z for p in neg):
            rot = Matrix.Rotation(math.pi, 4, "Z")
            for obj in meshes:
                obj.matrix_world = rot @ obj.matrix_world
            bpy.context.view_layer.update()
            log("slope_track: rotacionado 180 deg em Z para alinhar declive -X -> +X")

def downscale_textures(max_res=1024):
    resized = 0
    for img in bpy.data.images:
        if img.source == "GENERATED" or img.size[0] == 0 or img.size[1] == 0:
            continue
        w, h = img.size[0], img.size[1]
        if w > max_res or h > max_res:
            s = max_res / float(max(w, h))
            nw, nh = max(1, int(round(w * s))), max(1, int(round(h * s)))
            img.scale(nw, nh)
            img.pack()
            resized += 1
    log("texturas reduzidas para <=%d px: %d" % (max_res, resized))

def tri_count(obj):
    mesh = obj.to_mesh()
    n = sum(len(p.vertices) - 2 for p in mesh.polygons)
    obj.to_mesh_clear()
    return n

def decimate_to_budget(meshes, budget_key):
    lo, hi = SIMPLE_TRIS if budget_key == "simple" else MECHANISM_TRIS
    total = sum(tri_count(o) for o in meshes)
    log("tris: %d (orcamento %s %d-%d)" % (total, budget_key, lo, hi))
    if total > hi:
        ratio = hi / float(total)
        for o in meshes:
            mod = o.modifiers.new(name="p6_decimate", type="DECIMATE")
            mod.ratio = ratio
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.modifier_apply(modifier=mod.name)
        total = sum(tri_count(o) for o in meshes)
        log("decimado para %d tris" % total)
    if total < lo:
        log("AVISO: %d tris < minimo %d" % (total, lo))
    return total

def _yup_to_zup(pos):
    return (pos[0], -pos[2], pos[1])

def _empty(name, root, pos, kind, size):
    empty = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(empty)
    empty.parent = root
    empty.location = Vector(pos)
    empty.empty_display_type = kind
    empty.empty_display_size = size
    return empty

def make_root_and_ports(asset):
    root = _empty("asset_%s" % asset["id"], None, (0, 0, 0), "PLAIN_AXES", 0.05)
    for port in asset.get("ports", []):
        empty = _empty(port["name"], root, _yup_to_zup(port["localCenterline"]), "SINGLE_ARROW", 0.03)
        empty.rotation_mode = "QUATERNION"
        empty["direction"] = port["direction"]
    for name, pos in asset.get("markers", {}).items():
        _empty(name, root, _yup_to_zup(pos), "SPHERE", 0.01)
    return root

def _has_image_texture(obj):
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes or not mat.node_tree:
            continue
        if any(n.type == "TEX_IMAGE" and n.image is not None for n in mat.node_tree.nodes):
            return True
    return False

def assign_materials(meshes, asset):
    if all(_has_image_texture(o) for o in meshes):
        log("materiais PBR do TRELLIS.2 preservados")
        return
    materials = ensure_materials()
    wanted = asset.get("materials", ["mat_brushed_aluminum"])
    for obj in meshes:
        if _has_image_texture(obj):
            continue
        obj.data.materials.clear()
        for name in wanted:
            obj.data.materials.append(materials[name])
        z = obj.matrix_world.translation.z
        if "mat_navy_metal" in wanted and z < 0.04:
            obj.active_material_index = wanted.index("mat_navy_metal")
        elif "mat_brushed_aluminum" in wanted:
            obj.active_material_index = wanted.index("mat_brushed_aluminum")
        else:
            obj.active_material_index = 0
    log("materiais fallback aplicados: %s" % ", ".join(wanted))

def _count_loose_islands(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bm.verts.ensure_lookup_table()
    visited = set()
    islands = 0
    for v in bm.verts:
        if v.index in visited:
            continue
        islands += 1
        stack = [v]
        visited.add(v.index)
        while stack:
            cur = stack.pop()
            for e in cur.link_edges:
                nxt = e.other_vert(cur)
                if nxt.index not in visited:
                    visited.add(nxt.index)
                    stack.append(nxt)
    bm.free()
    return islands

def separate_moving_parts(meshes, root, asset):
    mov = asset.get("movingNodes", [])
    if not mov:
        return
    total_islands = sum(_count_loose_islands(o) for o in meshes)
    if total_islands > len(mov) + 2 or total_islands < 2:
        for name in mov:
            _empty(name, root, (0, 0, 0), "PLAIN_AXES", 0.02)
        log("AVISO: malha com %d ilhas soltas; criados EMPTYs mov_* (segmentacao manual pendente)" % total_islands)
        return
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.mesh.separate(type="LOOSE")
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for i, part in enumerate(parts):
        part.parent = root
        part.name = mov[i] if i < len(mov) else "mov_extra_%d" % i
        log("no movivel: %s" % part.name)

def render_thumbnail(meshes, out_path, resolution=512):
    scene = bpy.context.scene
    scene.render.resolution_x = scene.render.resolution_y = resolution
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = os.path.abspath(out_path)
    lo, hi = bounds(meshes)
    center = (lo + hi) * 0.5
    radius = max((hi - lo).length * 0.5, 0.02)
    cam_data = bpy.data.cameras.new("thumb_cam")
    cam_data.clip_start = 0.001
    cam_data.clip_end = max(10.0, radius * 40.0)
    cam = bpy.data.objects.new("thumb_cam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = center + Vector((1.7, -1.7, 1.3)).normalized() * (radius * 3.1)
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (center - cam.location).to_track_quat("-Z", "Y")
    scene.camera = cam
    for name, offset, mult in (("thumb_key", (2.0, -1.6, 2.2), 18.0), ("thumb_fill", (-2.0, 1.4, 1.2), 8.0)):
        ldata = bpy.data.lights.new(name, type="AREA")
        ldata.energy = mult * radius * radius * 10.0
        ldata.size = radius * 2.5
        light = bpy.data.objects.new(name, ldata)
        scene.collection.objects.link(light)
        light.location = center + Vector(offset) * radius
        light.rotation_mode = "QUATERNION"
        light.rotation_quaternion = (center - light.location).to_track_quat("-Z", "Y")
    scene.world = scene.world or bpy.data.worlds.new("thumb_world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.88, 0.88, 0.88, 1.0)
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    bpy.ops.render.render(write_still=True)
    log("thumbnail: %s (%dx%d)" % (out_path, resolution, resolution))

def export_glb(out_path, root):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" or obj.parent is root or obj is root:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out_path), export_format="GLB", use_selection=True,
                              export_yup=True, export_apply=True, export_materials="EXPORT")
    log("GLB exportado (Y-up): %s" % out_path)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--asset", required=True)
    parser.add_argument("--in", dest="inp", required=True)
    parser.add_argument("--out-dir", required=True)
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    data, asset = load_manifest(args.manifest, args.asset)
    reset_scene()
    meshes = import_generated(args.inp)
    normalize_to_nominal(meshes, args.asset)
    weld_meshes(meshes)
    decimate_to_budget(meshes, asset.get("budget", "simple"))
    clean_asset_geometry(meshes, args.asset)
    root = make_root_and_ports(asset)
    for obj in meshes:
        obj.parent = root
    assign_materials(meshes, asset)
    separate_moving_parts(meshes, root, asset)
    outs = data.get("outputs", {})
    glb_path = os.path.join(args.out_dir, "%s.glb" % args.asset)
    thumb_path = outs.get("thumbnail", "public/assets/thumbnails/<id>.png").replace("<id>", args.asset)
    meta_path = outs.get("metadata", "assets/metadata/<id>.json").replace("<id>", args.asset)
    for p in (glb_path, thumb_path, meta_path):
        os.makedirs(os.path.dirname(p) or ".", exist_ok=True)
    downscale_textures(1024)
    render_thumbnail(meshes, thumb_path, data.get("thumbnails", {}).get("resolution", 512))
    export_glb(glb_path, root)
    meta = {"id": args.asset, "glb": glb_path, "thumbnail": thumb_path,
            "footprint_m": list(FOOTPRINT[args.asset]), "ports": asset.get("ports", []),
            "markers": asset.get("markers", {}), "movingNodes": asset.get("movingNodes", []),
            "materials": asset.get("materials", []), "budget": asset.get("budget"),
            "up": "Z-up autoramento -> Y-up runtime (export_yup)"}
    with open(os.path.abspath(meta_path), "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    log("metadata: %s" % meta_path)

if __name__ == "__main__":
    main()
