#!/usr/bin/env python3
"""Gera 8 novas pecas CAD/PBR estilo oficina tatil (Pack 2: 7 -> 16 pecas placaveis):
  conveyor_belt, trampoline, side_puncher, bumper_prism,
  jump_ramp, cross_track, pinball_bumper, boost_pad.

Convencao: Blender Z-up -> glTF Y-up (export_yup=True):
  X_gltf = X_bl, Y_gltf = Z_bl (altura), Z_gltf = -Y_bl (+Z Sul = -Y Blender).
"""
import math, os, sys
import bmesh, bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import (
    add_box, add_hex_bolt, add_hollow_cone_z, add_quad_slab,
    export_asset, make_materials, make_obj, reset_scene,
)


def extra_mat(name, rgba, metallic=0.1, roughness=0.35, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = emission
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_pack2_materials():
    m = make_materials()
    m["mat_belt_rubber"] = extra_mat("mat_belt_rubber", (0.045, 0.050, 0.060, 1.0), 0.05, 0.82)
    m["mat_magenta"] = extra_mat("mat_magenta", (0.88, 0.11, 0.44, 1.0), 0.12, 0.22)
    m["mat_boost_cyan"] = extra_mat(
        "mat_boost_cyan", (0.02, 0.42, 0.92, 1.0), 0.16, 0.20,
        emission=(0.04, 0.56, 1.0, 1.0), emission_strength=1.4,
    )
    m["mat_cushion_teal"] = extra_mat("mat_cushion_teal", (0.04, 0.56, 0.52, 1.0), 0.05, 0.46)
    m["mat_glove_red"] = extra_mat("mat_glove_red", (0.86, 0.10, 0.08, 1.0), 0.08, 0.30)
    m["mat_hazard_yellow"] = extra_mat("mat_hazard_yellow", (0.96, 0.76, 0.06, 1.0), 0.10, 0.30)
    return m


def add_cyl_y(bm, x, y0, y1, z, r, segs=20):
    cy = (y0 + y1) * 0.5
    mat = Matrix.Translation((x, cy, z)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r, radius2=r, depth=abs(y1 - y0), matrix=mat,
    )


def add_chevron_x(bm, cx, z_top, half_w=0.018, length=0.016, thick=0.0022, bar=0.006):
    """Chevron apontando +X sobre z_top."""
    for s in (-1.0, 1.0):
        p0 = Vector((cx - length * 0.5, s * half_w, z_top))
        p1 = Vector((cx + length * 0.5, 0.0, z_top))
        d = p1 - p0
        ang = math.atan2(d.y, d.x)
        mid = (p0 + p1) * 0.5
        mat = Matrix.Translation((mid.x, mid.y, z_top + thick * 0.5)) @ Matrix.Rotation(ang, 4, "Z")
        add_box(bm, (0.0, 0.0, 0.0), (d.length + bar * 0.4, bar, thick), mat)


def build_conveyor_belt():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("conveyor_belt", None)
    bpy.context.scene.collection.objects.link(root)

    # Base e laterais azul-marinho tocando Z=0.000
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.192, 0.118, 0.014))
    for sy in (-0.036, 0.036):
        add_box(bm_nv, (0.0, sy, 0.022), (0.196, 0.010, 0.030))
    o_nv = make_obj("vis_frame", m["mat_navy_metal"], bm_nv, root, bevel=0.0018, bevel_segs=2, smooth=True)

    # Guias laterais laranja no topo (Z=0.030..0.044)
    bm_or = bmesh.new()
    for sy in (-0.034, 0.034):
        add_box(bm_or, (0.0, sy, 0.038), (0.196, 0.007, 0.014))
    for x_off in (-0.055, -0.018, 0.018, 0.055):
        add_chevron_x(bm_or, x_off, 0.0298, half_w=0.020, length=0.015, thick=0.0016, bar=0.0045)
    o_or = make_obj("vis_guides_chevrons", m["mat_orange"], bm_or, root, smooth=False)

    # Correia de borracha com topo EXATO em Z=0.030
    bm_rb = bmesh.new()
    add_quad_slab(bm_rb, -0.092, 0.030, 0.092, 0.030, -0.029, 0.029, 0.016)
    for x_off in (-0.072, -0.036, 0.0, 0.036, 0.072):
        add_box(bm_rb, (x_off, 0.0, 0.0296), (0.008, 0.056, 0.002))
    o_rb = make_obj("vis_belt", m["mat_belt_rubber"], bm_rb, root, smooth=False)

    # Dois roletes cromados animados nas pontas
    def make_roller(name, x_pos):
        bm_r = bmesh.new()
        add_cyl_y(bm_r, 0.0, -0.031, 0.031, 0.0, 0.012, segs=22)
        add_cyl_y(bm_r, 0.0, -0.042, 0.042, 0.0, 0.0042, segs=12)
        return make_obj(name, m["mat_chrome"], bm_r, root, loc=(x_pos, 0.0, 0.018), smooth=True)

    o_ra = make_roller("mov_roller_a", -0.084)
    o_rb_mov = make_roller("mov_roller_b", 0.084)

    bm_bt = bmesh.new()
    for sx in (-0.076, 0.076):
        for sy in (-0.050, 0.050):
            add_hex_bolt(bm_bt, (sx, sy, 0.015), r=0.0045, h=0.0035)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    export_asset("conveyor_belt", root, [o_nv, o_or, o_rb, o_ra, o_rb_mov, o_bt], {
        "id": "conveyor_belt", "footprint_m": [0.2, 0.06, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "movingNodes": ["mov_roller_a", "mov_roller_b"],
        "materials": ["mat_navy_metal", "mat_orange", "mat_belt_rubber", "mat_chrome"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_trampoline():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("trampoline", None)
    bpy.context.scene.collection.objects.link(root)

    # Base quadrada navy tocando Z=0.000
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.006), (0.184, 0.184, 0.012))
    add_hollow_cone_z(bm_nv, 0.008, 0.022, 0.064, 0.078, 0.064, 0.078, segs=40)
    o_nv = make_obj("vis_base", m["mat_navy_metal"], bm_nv, root, bevel=0.0018, bevel_segs=2, smooth=True)

    bm_ch = bmesh.new()
    for sx in (-0.076, 0.076):
        for sy in (-0.076, 0.076):
            add_hex_bolt(bm_ch, (sx, sy, 0.013), r=0.005, h=0.0038)
    for i in range(8):
        a = i * math.pi / 4.0
        ca, sa = math.cos(a), math.sin(a)
        mat = Matrix.Translation((0.066 * ca, 0.066 * sa, 0.020)) @ Matrix.Rotation(a, 4, "Z")
        add_box(bm_ch, (0.0, 0.0, 0.0), (0.018, 0.005, 0.005), mat)
    o_ch = make_obj("vis_springs_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    # Almofada elastica animada (topo EXATO em Z=0.026)
    pad_root = bpy.data.objects.new("mov_pad", None)
    pad_root.parent = root
    pad_root.location = (0.0, 0.0, 0.026)
    bpy.context.scene.collection.objects.link(pad_root)

    bm_rim = bmesh.new()
    add_hollow_cone_z(bm_rim, -0.007, 0.001, 0.052, 0.068, 0.050, 0.069, segs=40)
    o_rim = make_obj("vis_pad_rim", m["mat_orange"], bm_rim, pad_root, bevel=0.0012, bevel_segs=2, smooth=True)

    bm_mid = bmesh.new()
    bmesh.ops.create_cone(
        bm_mid, cap_ends=True, cap_tris=False, segments=40,
        radius1=0.053, radius2=0.053, depth=0.008,
        matrix=Matrix.Translation((0.0, 0.0, -0.004)),
    )
    o_mid = make_obj("vis_pad_drum", m["mat_cushion_teal"], bm_mid, pad_root, smooth=True)

    bm_mark = bmesh.new()
    add_hollow_cone_z(bm_mark, -0.0002, 0.0006, 0.018, 0.026, 0.018, 0.026, segs=32)
    o_mark = make_obj("vis_pad_target", m["mat_hazard_yellow"], bm_mark, pad_root, smooth=True)

    export_asset("trampoline", root, [o_nv, o_ch, o_rim, o_mid, o_mark], {
        "id": "trampoline", "footprint_m": [0.2, 0.05, 0.2],
        "ports": [],
        "movingNodes": ["mov_pad"],
        "materials": ["mat_navy_metal", "mat_chrome", "mat_orange", "mat_cushion_teal", "mat_hazard_yellow"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_side_puncher():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("side_puncher", None)
    bpy.context.scene.collection.objects.link(root)

    # Plataforma base tocando Z=0.000 + bloco de acionamento em +Y_bl (-Z_gltf Norte)
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.194, 0.194, 0.014))
    add_box(bm_nv, (0.0, 0.068, 0.048), (0.092, 0.052, 0.068))
    o_nv = make_obj("vis_housing", m["mat_navy_metal"], bm_nv, root, bevel=0.0022, bevel_segs=2, smooth=True)

    # Pista de aluminio plana EXATA em Z=0.030 (deixa passagem X livre e saida -Y_bl/+Z_gltf livre)
    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.10, 0.030, 0.10, 0.030, -0.090, 0.044, 0.016)
    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)

    bm_bt = bmesh.new()
    for sx in (-0.082, 0.082):
        add_hex_bolt(bm_bt, (sx, -0.072, 0.0315), r=0.0046, h=0.0034)
        add_hex_bolt(bm_bt, (sx, 0.072, 0.015), r=0.0048, h=0.0038)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    bm_yl = bmesh.new()
    for sx in (-0.047, 0.047):
        add_box(bm_yl, (sx, 0.068, 0.072), (0.004, 0.050, 0.008))
    o_yl = make_obj("vis_stripes", m["mat_hazard_yellow"], bm_yl, root, smooth=False)

    # Pistao / almofada de soco vermelha em mov_punch (dispara em -Y_bl = +Z_gltf!)
    punch_root = bpy.data.objects.new("mov_punch", None)
    punch_root.parent = root
    punch_root.location = (0.0, 0.038, 0.052)
    bpy.context.scene.collection.objects.link(punch_root)

    bm_rod = bmesh.new()
    add_cyl_y(bm_rod, 0.0, -0.006, 0.044, 0.0, 0.008, segs=18)
    o_rod = make_obj("vis_punch_rod", m["mat_chrome"], bm_rod, punch_root, smooth=True)

    bm_gl = bmesh.new()
    add_box(bm_gl, (0.0, -0.010, 0.0), (0.050, 0.022, 0.036))
    o_gl = make_obj("vis_punch_head", m["mat_glove_red"], bm_gl, punch_root, bevel=0.006, bevel_segs=3, smooth=True)

    export_asset("side_puncher", root, [o_nv, o_al, o_bt, o_yl, o_rod, o_gl], {
        "id": "side_puncher", "footprint_m": [0.2, 0.10, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_s", "kind": "out", "localCenterline": [0, 0.05, 0.1], "direction": [0, 0, 1]},
        ],
        "movingNodes": ["mov_punch"],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_chrome", "mat_hazard_yellow", "mat_glove_red"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_bumper_prism():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("bumper_prism", None)
    bpy.context.scene.collection.objects.link(root)

    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.194, 0.194, 0.014))
    o_nv = make_obj("vis_base", m["mat_navy_metal"], bm_nv, root, bevel=0.002, bevel_segs=2, smooth=True)

    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.095, 0.030, 0.095, 0.030, -0.095, 0.095, 0.016)
    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)

    # Lamina refletora diagonal 45 deg: Blender rotZ(-45) -> glTF (-d,-d)..(+d,+d), desvia +X -> +Z!
    rot = Matrix.Rotation(-math.pi / 4.0, 4, "Z")
    bm_bl = bmesh.new()
    add_box(bm_bl, (0.0, 0.0, 0.059), (0.176, 0.022, 0.058), rot)
    o_bl = make_obj("vis_blade", m["mat_orange"], bm_bl, root, bevel=0.003, bevel_segs=2, smooth=True)

    bm_ch = bmesh.new()
    add_box(bm_ch, (0.0, 0.0, 0.059), (0.168, 0.026, 0.014), rot)
    for sx in (-0.080, 0.080):
        for sy in (-0.080, 0.080):
            add_hex_bolt(bm_ch, (sx, sy, 0.031), r=0.0046, h=0.0032)
    o_ch = make_obj("vis_face_chrome", m["mat_chrome"], bm_ch, root, bevel=0.001, bevel_segs=1, smooth=True)

    export_asset("bumper_prism", root, [o_nv, o_al, o_bl, o_ch], {
        "id": "bumper_prism", "footprint_m": [0.2, 0.10, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_s", "kind": "out", "localCenterline": [0, 0.05, 0.1], "direction": [0, 0, 1]},
        ],
        "movingNodes": [],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_orange", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_jump_ramp():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("jump_ramp", None)
    bpy.context.scene.collection.objects.link(root)

    # Curva parabolica suave de (-0.10, Z=0.030) ate (+0.10, Z=0.075)
    segs = 10
    bm_al = bmesh.new()
    bm_or = bmesh.new()
    bm_nv = bmesh.new()
    for i in range(segs):
        t0, t1 = i / segs, (i + 1) / segs
        x0, x1 = -0.10 + 0.20 * t0, -0.10 + 0.20 * t1
        z0, z1 = 0.030 + 0.045 * (t0 ** 1.65), 0.030 + 0.045 * (t1 ** 1.65)
        add_quad_slab(bm_al, x0, z0, x1, z1, -0.028, 0.028, 0.012)
        for sy in (-0.032, 0.032):
            add_quad_slab(bm_or, x0, z0 + 0.015, x1, z1 + 0.015, sy - 0.004, sy + 0.004, 0.018)
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.192, 0.096, 0.014))
    add_box(bm_nv, (0.072, 0.0, 0.034), (0.036, 0.070, 0.048))
    add_box(bm_nv, (-0.068, 0.0, 0.016), (0.042, 0.070, 0.012))

    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)
    o_or = make_obj("vis_rails", m["mat_orange"], bm_or, root, smooth=False)
    o_nv = make_obj("vis_stand", m["mat_navy_metal"], bm_nv, root, bevel=0.0018, bevel_segs=2, smooth=True)

    bm_bt = bmesh.new()
    for sx in (-0.080, 0.080):
        for sy in (-0.038, 0.038):
            add_hex_bolt(bm_bt, (sx, sy, 0.015), r=0.0044, h=0.0034)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    export_asset("jump_ramp", root, [o_al, o_or, o_nv, o_bt], {
        "id": "jump_ramp", "footprint_m": [0.2, 0.10, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.095, 0], "direction": [1, 0, 0]},
        ],
        "movingNodes": [],
        "materials": ["mat_brushed_aluminum", "mat_orange", "mat_navy_metal", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_cross_track():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("cross_track", None)
    bpy.context.scene.collection.objects.link(root)

    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.194, 0.194, 0.014))
    o_nv = make_obj("vis_base", m["mat_navy_metal"], bm_nv, root, bevel=0.002, bevel_segs=2, smooth=True)

    # Pista em + com topo EXATO Z=0.030
    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.10, 0.030, 0.10, 0.030, -0.032, 0.032, 0.016)
    add_quad_slab(bm_al, -0.032, 0.030, 0.032, 0.030, -0.10, 0.10, 0.016)
    o_al = make_obj("vis_cross_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)

    # 4 batentes de canto (nao obstruem os corredores X e Y de meia-largura 0.032)
    bm_or = bmesh.new()
    for sx in (-1.0, 1.0):
        for sy in (-1.0, 1.0):
            add_box(bm_or, (sx * 0.064, sy * 0.064, 0.034), (0.056, 0.056, 0.028))
    o_or = make_obj("vis_corners", m["mat_orange"], bm_or, root, bevel=0.003, bevel_segs=2, smooth=True)

    bm_bt = bmesh.new()
    for sx in (-0.064, 0.064):
        for sy in (-0.064, 0.064):
            add_hex_bolt(bm_bt, (sx, sy, 0.049), r=0.0055, h=0.004)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    export_asset("cross_track", root, [o_nv, o_al, o_or, o_bt], {
        "id": "cross_track", "footprint_m": [0.2, 0.06, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
            {"name": "port_in_n", "kind": "in", "localCenterline": [0, 0.05, -0.1], "direction": [0, 0, -1]},
            {"name": "port_out_s", "kind": "out", "localCenterline": [0, 0.05, 0.1], "direction": [0, 0, 1]},
        ],
        "movingNodes": [],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_orange", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_pinball_bumper():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("pinball_bumper", None)
    bpy.context.scene.collection.objects.link(root)

    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.194, 0.194, 0.014))
    o_nv = make_obj("vis_base", m["mat_navy_metal"], bm_nv, root, bevel=0.002, bevel_segs=2, smooth=True)

    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.095, 0.030, 0.095, 0.030, -0.095, 0.095, 0.016)
    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)

    bm_bt = bmesh.new()
    for sx in (-0.080, 0.080):
        for sy in (-0.080, 0.080):
            add_hex_bolt(bm_bt, (sx, sy, 0.031), r=0.0046, h=0.0032)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    # Cogumelo de pinball animado (mov_cap) inspirado no bumper magenta do Whizzball original
    cap_root = bpy.data.objects.new("mov_cap", None)
    cap_root.parent = root
    cap_root.location = (0.0, 0.0, 0.030)
    bpy.context.scene.collection.objects.link(cap_root)

    bm_sk = bmesh.new()
    bmesh.ops.create_cone(
        bm_sk, cap_ends=True, cap_tris=False, segments=36,
        radius1=0.044, radius2=0.044, depth=0.024,
        matrix=Matrix.Translation((0.0, 0.0, 0.012)),
    )
    o_sk = make_obj("vis_bumper_skirt", m["mat_chrome"], bm_sk, cap_root, bevel=0.002, bevel_segs=2, smooth=True)

    bm_mg = bmesh.new()
    bmesh.ops.create_cone(
        bm_mg, cap_ends=True, cap_tris=False, segments=36,
        radius1=0.050, radius2=0.038, depth=0.024,
        matrix=Matrix.Translation((0.0, 0.0, 0.036)),
    )
    o_mg = make_obj("vis_bumper_cap", m["mat_magenta"], bm_mg, cap_root, bevel=0.004, bevel_segs=3, smooth=True)

    bm_ring = bmesh.new()
    add_hollow_cone_z(bm_ring, 0.047, 0.051, 0.018, 0.032, 0.018, 0.032, segs=32)
    o_ring = make_obj("vis_bumper_ring", m["mat_hazard_yellow"], bm_ring, cap_root, smooth=True)

    export_asset("pinball_bumper", root, [o_nv, o_al, o_bt, o_sk, o_mg, o_ring], {
        "id": "pinball_bumper", "footprint_m": [0.2, 0.09, 0.2],
        "ports": [],
        "movingNodes": ["mov_cap"],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_chrome", "mat_magenta", "mat_hazard_yellow"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


def build_boost_pad():
    reset_scene()
    m = make_pack2_materials()
    root = bpy.data.objects.new("boost_pad", None)
    bpy.context.scene.collection.objects.link(root)

    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.194, 0.118, 0.014))
    for sy in (-0.042, 0.042):
        add_box(bm_nv, (0.0, sy, 0.024), (0.194, 0.014, 0.022))
    o_nv = make_obj("vis_base", m["mat_navy_metal"], bm_nv, root, bevel=0.0018, bevel_segs=2, smooth=True)

    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.10, 0.030, 0.10, 0.030, -0.031, 0.031, 0.016)
    for sy in (-0.034, 0.034):
        add_quad_slab(bm_al, -0.10, 0.042, 0.10, 0.042, sy - 0.004, sy + 0.004, 0.014)
    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=False)

    bm_cy = bmesh.new()
    for x_off in (-0.056, -0.018, 0.020, 0.058):
        add_chevron_x(bm_cy, x_off, 0.0300, half_w=0.022, length=0.017, thick=0.0018, bar=0.0055)
    o_cy = make_obj("vis_boost_chevrons", m["mat_boost_cyan"], bm_cy, root, smooth=False)

    bm_br = bmesh.new()
    for sx in (-0.055, 0.055):
        for sy in (-0.046, 0.046):
            add_cyl_y(bm_br, sx, sy - 0.008, sy + 0.008, 0.032, 0.009, segs=16)
    o_br = make_obj("vis_coils", m["mat_brass"], bm_br, root, smooth=True)

    bm_bt = bmesh.new()
    for sx in (-0.082, 0.082):
        for sy in (-0.050, 0.050):
            add_hex_bolt(bm_bt, (sx, sy, 0.015), r=0.0045, h=0.0034)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    export_asset("boost_pad", root, [o_nv, o_al, o_cy, o_br, o_bt], {
        "id": "boost_pad", "footprint_m": [0.2, 0.06, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "movingNodes": [],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_boost_cyan", "mat_brass", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })


if __name__ == "__main__":
    build_conveyor_belt()
    build_trampoline()
    build_side_puncher()
    build_bumper_prism()
    build_jump_ramp()
    build_cross_track()
    build_pinball_bumper()
    build_boost_pad()
