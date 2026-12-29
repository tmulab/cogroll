#!/usr/bin/env python3
"""Utilitarios CAD/PBR estilo oficina tatil (referencia-whizzball.jpg, Blender 5.3).
Convencao: Blender Z-up -> glTF Y-up (export_yup=True):
  X_gltf = X_bl, Y_gltf = Z_bl (altura), Z_gltf = -Y_bl (+Z Sul = -Y Blender).
"""
import json, math, os
import bmesh, bpy
from mathutils import Matrix, Vector

OUT_GLB = os.path.abspath("public/assets/glb")
OUT_THUMB = os.path.abspath("public/assets/thumbnails")
OUT_META = os.path.abspath("assets/metadata")

PALETTE = {
    "mat_brushed_aluminum": ((0.72, 0.75, 0.78, 1.0), 0.86, 0.22, 1.0),
    "mat_navy_metal": ((0.032, 0.072, 0.145, 1.0), 0.48, 0.34, 1.0),
    "mat_orange": ((0.94, 0.32, 0.03, 1.0), 0.12, 0.30, 1.0),
    "mat_steel_dark": ((0.07, 0.09, 0.12, 1.0), 0.78, 0.28, 1.0),
    "mat_chrome": ((0.88, 0.90, 0.93, 1.0), 0.96, 0.11, 1.0),
    "mat_brass": ((0.82, 0.62, 0.24, 1.0), 0.88, 0.22, 1.0),
    "mat_clear_glass": ((0.92, 0.96, 1.0, 1.0), 0.0, 0.05, 0.28),
    "mat_goal_green": ((0.09, 0.44, 0.07, 1.0), 0.04, 0.22, 1.0),
    "mat_rotor_blue": ((0.10, 0.40, 0.78, 1.0), 0.25, 0.28, 1.0),
}

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for d in (OUT_GLB, OUT_THUMB, OUT_META):
        os.makedirs(d, exist_ok=True)

def make_mat(name):
    rgba, metallic, roughness, alpha = PALETTE[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Alpha"].default_value = alpha
        if alpha < 1.0 and "IOR" in bsdf.inputs:
            bsdf.inputs["IOR"].default_value = 1.50
    if alpha < 1.0 and hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    return mat

def make_materials():
    return {k: make_mat(k) for k in PALETTE}

def apply_smooth(mesh_obj):
    mesh = mesh_obj.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()

def apply_bevel(mesh_obj, width=0.0014, segments=2, smooth=True):
    mod = mesh_obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32.0)
    mod.use_clamp_overlap = True
    bpy.ops.object.select_all(action="DESELECT")
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = mesh_obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    if smooth:
        apply_smooth(mesh_obj)

def make_obj(name, mat, bm, parent=None, loc=(0.0, 0.0, 0.0), rot=(0.0, 0.0, 0.0),
             bevel=0.0, bevel_segs=2, smooth=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.location = Vector(loc)
    obj.rotation_euler = rot
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    if bevel > 0.0:
        apply_bevel(obj, width=bevel, segments=bevel_segs, smooth=smooth)
    elif smooth:
        apply_smooth(obj)
    return obj

def add_box(bm, center, size, mat=Matrix.Identity(4)):
    m = mat @ Matrix.Translation(center) @ Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)

def add_quad_slab(bm, x0, z0, x1, z1, y0, y1, thick_z):
    pts = [
        (x0, y0, z0 - thick_z), (x1, y0, z1 - thick_z),
        (x1, y1, z1 - thick_z), (x0, y1, z0 - thick_z),
        (x0, y0, z0), (x1, y0, z1),
        (x1, y1, z1), (x0, y1, z0),
    ]
    v = [bm.verts.new(p) for p in pts]
    for f in ((0,3,2,1), (4,5,6,7), (0,1,5,4), (2,3,7,6), (0,4,7,3), (1,2,6,5)):
        bm.faces.new([v[i] for i in f])

def half_pipe_profile(r_in=0.028, wall=0.006, depth=0.020, segs=14):
    """Perfil de calha semicircular em (y_local, z_off): fundo interno EXATO em z_off=0."""
    # Arco inferior de -pi/2 (-Y) a +pi/2 (+Y) centrado em (0, r_in) com raio r_in ate altura depth
    max_ang = math.acos(max(-1.0, min(1.0, (r_in - depth) / r_in)))
    inner = []
    outer = []
    for i in range(segs + 1):
        u = -1.0 + 2.0 * i / segs
        a = u * max_ang
        inner.append((r_in * math.sin(a), r_in * (1.0 - math.cos(a))))
        outer.append(((r_in + wall) * math.sin(a), r_in - (r_in + wall) * math.cos(a)))
    # Flanges/bordas planas no topo (fecham o perfil em loop CCW)
    outer.reverse()
    return inner + outer

def add_profile_extrude_2d(bm, points_rings, closed=False):
    n = len(points_rings[0])
    vrings = [[bm.verts.new(p) for p in ring] for ring in points_rings]
    for r in range(len(vrings) - 1):
        a, b = vrings[r], vrings[r + 1]
        for k in range(n):
            kn = (k + 1) % n
            bm.faces.new((a[k], b[k], b[kn], a[kn]))
    if not closed:
        bm.faces.new(list(reversed(vrings[0])))
        bm.faces.new(vrings[-1])

def add_half_pipe_x(bm, x0, z0, x1, z1, r_in=0.028, wall=0.006, depth=0.020, segs=14):
    prof = half_pipe_profile(r_in, wall, depth, segs)
    r0 = [Vector((x0, y, z0 + dz)) for y, dz in prof]
    r1 = [Vector((x1, y, z1 + dz)) for y, dz in prof]
    add_profile_extrude_2d(bm, [r0, r1])

def add_cyl_x(bm, x0, x1, y, z, r, segs=16):
    cx = (x0 + x1) * 0.5
    m = Matrix.Translation((cx, y, z)) @ Matrix.Rotation(math.pi / 2.0, 4, "Y")
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=abs(x1 - x0), matrix=m)

def add_hex_bolt(bm, center, r=0.0038, h=0.0028, axis="Z"):
    rot = Matrix.Identity(4)
    if axis == "Y":
        rot = Matrix.Rotation(math.pi / 2.0, 4, "X")
    elif axis == "X":
        rot = Matrix.Rotation(math.pi / 2.0, 4, "Y")
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=6, radius1=r, radius2=r, depth=h, matrix=Matrix.Translation(center) @ rot)

def add_hollow_tube_x(bm, x0, x1, z_center, r_in, r_out, segs=44):
    rings = []
    for x in (x0, x1):
        outer = [bm.verts.new((x, r_out * math.cos(2*math.pi*i/segs), z_center + r_out * math.sin(2*math.pi*i/segs))) for i in range(segs)]
        inner = [bm.verts.new((x, r_in * math.cos(2*math.pi*i/segs), z_center + r_in * math.sin(2*math.pi*i/segs))) for i in range(segs)]
        rings.append((outer, inner))
    (o0, i0), (o1, i1) = rings
    for k in range(segs):
        kn = (k + 1) % segs
        bm.faces.new((o0[k], o1[k], o1[kn], o0[kn]))
        bm.faces.new((i0[kn], i1[kn], i1[k], i0[k]))
        bm.faces.new((o0[k], o0[kn], i0[kn], i0[k]))
        bm.faces.new((o1[kn], o1[k], i1[k], i1[kn]))

def add_hollow_cone_z(bm, z0, z1, r0_in, r0_out, r1_in, r1_out, segs=48):
    rings = []
    for z, ri, ro in ((z0, r0_in, r0_out), (z1, r1_in, r1_out)):
        outer = [bm.verts.new((ro * math.cos(2*math.pi*i/segs), ro * math.sin(2*math.pi*i/segs), z)) for i in range(segs)]
        inner = [bm.verts.new((ri * math.cos(2*math.pi*i/segs), ri * math.sin(2*math.pi*i/segs), z)) for i in range(segs)]
        rings.append((outer, inner))
    (o0, i0), (o1, i1) = rings
    for k in range(segs):
        kn = (k + 1) % segs
        bm.faces.new((o0[k], o0[kn], o1[kn], o1[k]))
        bm.faces.new((i0[kn], i0[k], i1[k], i1[kn]))
        bm.faces.new((o0[kn], o0[k], i0[k], i0[kn]))
        bm.faces.new((o1[k], o1[kn], i1[kn], i1[k]))

def add_helical_spring(bm, x0, x1, radius=0.015, wire_r=0.0032, turns=7, steps=160, ring_segs=12):
    """Mola helicoidal grossa cromada estilo referencia-whizzball.jpg."""
    pts = [Vector((x0 + (x1 - x0) * (i / steps), radius * math.cos(2*math.pi*turns*i/steps), radius * math.sin(2*math.pi*turns*i/steps))) for i in range(steps + 1)]
    rings = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, steps)] - pts[max(i - 1, 0)]).normalized()
        up = Vector((1.0, 0.0, 0.0)) if abs(t.x) < 0.9 else Vector((0.0, 0.0, 1.0))
        n = t.cross(up).normalized()
        b = t.cross(n).normalized()
        rings.append([bm.verts.new(p + wire_r * (math.cos(2*math.pi*k/ring_segs) * n + math.sin(2*math.pi*k/ring_segs) * b)) for k in range(ring_segs)])
    for i in range(steps):
        a, bb = rings[i], rings[i + 1]
        for k in range(ring_segs):
            kn = (k + 1) % ring_segs
            bm.faces.new((a[k], bb[k], bb[kn], a[kn]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])

def _setup_lighting_and_cam(objs):
    scene = bpy.context.scene
    mins, maxs = Vector((1e9, 1e9, 1e9)), Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != "MESH":
            continue
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            mins.x, mins.y, mins.z = min(mins.x, wc.x), min(mins.y, wc.y), min(mins.z, wc.z)
            maxs.x, maxs.y, maxs.z = max(maxs.x, wc.x), max(maxs.y, wc.y), max(maxs.z, wc.z)
    center = (mins + maxs) * 0.5
    radius = max((maxs - mins).length * 0.5, 0.08)
    world = bpy.data.worlds.new("ThumbWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.98, 0.96, 0.92, 1.0)
        bg.inputs["Strength"].default_value = 1.25
    for nm, off, col, e, sz in (
        ("Key", (2.1, -2.3, 2.7), (1.0, 0.94, 0.86), 8.2, 1.8),
        ("Fill", (-2.2, 1.6, 1.5), (0.88, 0.94, 1.0), 3.4, 2.2),
    ):
        lt = bpy.data.objects.new(nm, bpy.data.lights.new(nm, "AREA"))
        lt.location = center + Vector(off) * radius
        lt.data.energy = e * (radius / 0.12) ** 2
        lt.data.size = radius * sz
        lt.data.color = col
        lt.rotation_euler = (center - lt.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lt)
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    cam.data.lens = 58
    cam.location = center + Vector((radius * 1.95, -radius * 2.15, radius * 1.65))
    cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(cam)
    scene.camera = cam

def export_asset(asset_id, root, mesh_objs, meta):
    bpy.context.view_layer.update()
    glb_path = os.path.join(OUT_GLB, f"{asset_id}.glb")
    thumb_path = os.path.join(OUT_THUMB, f"{asset_id}.png")
    meta_path = os.path.join(OUT_META, f"{asset_id}.json")
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for o in root.children_recursive:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path, export_format="GLB", use_selection=True,
        export_yup=True, export_apply=False, export_materials="EXPORT",
    )
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items else "BLENDER_EEVEE"
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = thumb_path
    _setup_lighting_and_cam(mesh_objs)
    bpy.ops.render.render(write_still=True)
    meta["glb"] = f"public/assets/glb/{asset_id}.glb"
    meta["thumbnail"] = f"public/assets/thumbnails/{asset_id}.png"
    meta["source"] = "blender_5.3_ref_studio"
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2, ensure_ascii=False)
    print(f"[STUDIO] {asset_id}: {sum(len(o.data.polygons) for o in mesh_objs if o.type=='MESH')} polys, {os.path.getsize(glb_path)/1024:.1f} KB")
