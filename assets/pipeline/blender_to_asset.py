#!/usr/bin/env python3
"""Passo Blender OBRIGATORIO do lote P6: malha organica do TRELLIS.2 -> asset jogavel.
O GLB gerado e insumo, nunca entrega. Rode SEMPRE headless (na AMD o EEVEE derruba
o processo; use Cycles apenas na CPU):
  ~/blender/blender --background --python assets/pipeline/blender_to_asset.py -- \
      --manifest assets/pipeline/manifest.json --asset straight_track --in ~/x.glb --out-dir .
Convencoes (docs/03_ASSETS_3D.md, docs/P6.md): Z-up -> Y-up (exportador glTF converte;
nunca troca dupla de eixos), metros, grade 0,20 m, degrau 0,05 m, bolinha 0,040 m,
progressao +X. Portas sao marcadores SEM mesh (EMPTY).
"""
import argparse, json, os, sys
import bpy
from mathutils import Vector

SIMPLE_TRIS, MECHANISM_TRIS = (500, 4000), (3000, 12000)
# Dimensoes nominais [X, Y, Z] em metros por familia (specs/asset_catalog.json +
# docs/04_FISICA.md: L=0,20; H=0,05). Materiais fixos estaveis (docs/03) + cor base.
FOOTPRINT = {
    "grid_board": (1.40, 0.05, 1.40), "marble": (0.04, 0.04, 0.04),
    "ball_start": (0.20, 0.16, 0.20), "straight_track": (0.20, 0.09, 0.20),
    "slope_track": (0.20, 0.14, 0.20), "curved_track": (0.20, 0.09, 0.20),
    "bridge": (0.40, 0.12, 0.20), "transparent_tube": (0.20, 0.09, 0.20),
    "spring_launcher": (0.20, 0.14, 0.20), "funnel": (0.20, 0.24, 0.20),
    "fan": (0.20, 0.12, 0.20), "goal": (0.20, 0.08, 0.20),
}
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
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat)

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
                mat.blend_method = "BLEND"
        made[name] = mat
    return made

def import_generated(path):
    if not os.path.isfile(path):
        raise SystemExit("GLB de entrada ausente: %s (gere com TRELLIS.2 antes)" % path)
    bpy.ops.import_scene.gltf(filepath=path)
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
    target = Vector(FOOTPRINT[asset_id])
    lo, hi = bounds(meshes)
    span = hi - lo
    scale = min((target[i] / span[i] for i in range(3) if span[i] > 1e-9), default=1.0)
    for o in meshes:
        o.scale = tuple(o.scale[i] * scale for i in range(3))
    bpy.context.view_layer.update()
    lo, _ = bounds(meshes)
    for o in meshes:
        o.location.z -= lo.z  # base no pivot de posicionamento
    bpy.context.view_layer.update()
    log("escala %.4f -> footprint %s" % (scale, tuple(round(v, 4) for v in target)))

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
        log("AVISO: %d tris < minimo %d (detalhe insuficiente)" % (total, lo))
    return total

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
        empty = _empty(port["name"], root, port["localCenterline"], "SINGLE_ARROW", 0.03)
        empty.rotation_mode = "QUATERNION"
        empty["direction"] = port["direction"]
    for name, pos in asset.get("markers", {}).items():
        _empty(name, root, pos, "SPHERE", 0.01)
    return root

def assign_materials(meshes, materials, asset):
    wanted = asset.get("materials", ["mat_brushed_aluminum"])
    for obj in meshes:
        obj.data.materials.clear()
        for name in wanted:
            obj.data.materials.append(materials[name])
        z = obj.matrix_world.translation.z
        if "mat_navy_metal" in wanted and z < 0.04:
            idx = wanted.index("mat_navy_metal")
        elif "mat_brushed_aluminum" in wanted:
            idx = wanted.index("mat_brushed_aluminum")
        else:
            idx = 0
        obj.active_material_index = idx
    log("materiais aplicados: %s" % ", ".join(wanted))

def separate_moving_parts(meshes, root, asset):
    mov = asset.get("movingNodes", [])
    if not mov:
        return
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    try:
        bpy.ops.mesh.separate(type="LOOSE")
    except RuntimeError as exc:
        log("AVISO separacao loose falhou (%s); mov_* pendentes de limpeza manual" % exc)
        return
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH" and o not in meshes]
    for i, part in enumerate(parts):
        part.parent = root
        part.name = mov[i] if i < len(mov) else "mov_extra_%d" % i
        log("no movivel: %s" % part.name)
    if len(parts) < len(mov):
        log("AVISO: %d partes soltas < %d moveis" % (len(parts), len(mov)))

def render_thumbnail(out_path, resolution=512):
    scene = bpy.context.scene
    scene.render.resolution_x = scene.render.resolution_y = resolution
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out_path
    cam = _empty("thumb_cam", None, (0.55, 0.45, 0.55), "PLAIN_AXES", 0.05)
    cam.data = bpy.data.cameras.new("thumb_cam")
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = (Vector((0, 0, 0.05)) - cam.location).to_track_quat("-Z", "Y")
    scene.camera = cam
    light = _empty("thumb_key", None, (0.6, 0.9, 0.6), "PLAIN_AXES", 0.05)
    light.data = bpy.data.lights.new("thumb_key", type="AREA")
    light.data.energy = 200.0
    scene.world = scene.world or bpy.data.worlds.new("thumb_world")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.9, 0.9, 0.9, 1.0)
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
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", use_selection=True,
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
    decimate_to_budget(meshes, asset.get("budget", "simple"))
    root = make_root_and_ports(asset)
    for obj in meshes:
        obj.parent = root
    assign_materials(meshes, ensure_materials(), asset)
    separate_moving_parts(meshes, root, asset)
    os.makedirs(args.out_dir, exist_ok=True)
    glb_path = os.path.join(args.out_dir, "%s.glb" % args.asset)
    thumb_path = os.path.join(args.out_dir, "%s.png" % args.asset)
    render_thumbnail(thumb_path, data.get("thumbnails", {}).get("resolution", 512))
    export_glb(glb_path, root)
    meta = {"id": args.asset, "glb": glb_path, "thumbnail": thumb_path,
            "footprint_m": list(FOOTPRINT[args.asset]), "ports": asset.get("ports", []),
            "markers": asset.get("markers", {}), "movingNodes": asset.get("movingNodes", []),
            "materials": asset.get("materials", []), "budget": asset.get("budget"),
            "up": "Z-up autoramento -> Y-up runtime (export_yup)"}
    meta_path = os.path.join(args.out_dir, "%s.metadata.json" % args.asset)
    with open(meta_path, "w", encoding="utf-8") as fh:
        json.dump(meta, fh, ensure_ascii=False, indent=2)
    log("metadata: %s" % meta_path)

if __name__ == "__main__":
    main()
