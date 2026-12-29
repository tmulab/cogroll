#!/usr/bin/env python3
"""Gera 4 mecanismos estilo referencia-whizzball.jpg:
  ball_start (cobertura acrilica cristalina), spring_launcher (mola cromada grossa 7 espiras
  + braco laranja + concha metalica), funnel (cone de vidro acrilico sobre trelica navy),
  goal (copo verde brilhante sobre base navy parafusada).
"""
import math, os, sys
import bmesh, bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import (
    add_box, add_cyl_x, add_half_pipe_x, add_helical_spring, add_hex_bolt,
    add_hollow_cone_z, add_quad_slab, export_asset, make_materials, make_obj, reset_scene,
)

def build_ball_start():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("ball_start", None)
    bpy.context.scene.collection.objects.link(root)

    bm_al = bmesh.new()
    add_half_pipe_x(bm_al, -0.10, 0.080, 0.10, 0.030)
    o_al = make_obj("vis_chute", m["mat_brushed_aluminum"], bm_al, root, smooth=True)

    # Cobertura arredondada em acrilico cristalino estilo referencia-whizzball.jpg
    bm_gl = bmesh.new()
    add_quad_slab(bm_gl, -0.10, 0.140, 0.082, 0.102, -0.036, 0.036, 0.005)
    for sy in (-0.036, 0.036):
        add_quad_slab(bm_gl, -0.10, 0.140, 0.082, 0.102, sy - 0.003, sy + 0.003, 0.056)
    add_box(bm_gl, (-0.098, 0.0, 0.112), (0.006, 0.078, 0.062))
    o_gl = make_obj("vis_hood", m["mat_clear_glass"], bm_gl, root, bevel=0.004, bevel_segs=2, smooth=True)

    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.016), (0.194, 0.106, 0.014))
    for sx in (-0.075, 0.075):
        add_box(bm_nv, (sx, 0.0, 0.045 if sx < 0 else 0.025), (0.024, 0.072, 0.046 if sx < 0 else 0.016))
    o_nv = make_obj("vis_housing", m["mat_navy_metal"], bm_nv, root, bevel=0.002, bevel_segs=2, smooth=True)

    bm_ch = bmesh.new()
    for sx in (-0.082, 0.082):
        for sy in (-0.040, 0.040):
            add_hex_bolt(bm_ch, (sx, sy, 0.024), r=0.0045, h=0.0035)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    bm_or = bmesh.new()
    add_box(bm_or, (0.0, 0.0, 0.0), (0.010, 0.086, 0.010))
    for sy in (-0.040, 0.040):
        add_box(bm_or, (0.0, sy, -0.020), (0.010, 0.009, 0.040))
    o_or = make_obj("mov_release_gate", m["mat_orange"], bm_or, root, loc=(0.080, 0.0, 0.086), bevel=0.0014, bevel_segs=2, smooth=True)

    export_asset("ball_start", root, [o_al, o_gl, o_nv, o_ch, o_or], {
        "id": "ball_start", "footprint_m": [0.2, 0.16, 0.2],
        "ports": [{"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]}],
        "markers": {"spawn_ball": [0, 0.08, 0]}, "movingNodes": ["mov_release_gate"],
        "materials": ["mat_brushed_aluminum", "mat_clear_glass", "mat_navy_metal", "mat_chrome", "mat_orange"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_spring_launcher():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("spring_launcher", None)
    bpy.context.scene.collection.objects.link(root)

    # Base quadrada azul-marinho parafusada com 4 parafusos cromados
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.008), (0.194, 0.128, 0.016))
    for sy in (-0.046, 0.046):
        add_box(bm_nv, (-0.068, sy, 0.028), (0.048, 0.012, 0.030))
        add_box(bm_nv, (0.068, sy, 0.026), (0.040, 0.012, 0.024))
    o_nv = make_obj("vis_housing", m["mat_navy_metal"], bm_nv, root, bevel=0.0025, bevel_segs=2, smooth=True)

    # Berco nivelado EXATO Z=0.030 com rasgo central para o pistao
    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.10, 0.030, -0.015, 0.030, -0.028, 0.028, 0.010)
    add_quad_slab(bm_al, -0.015, 0.030, 0.065, 0.030, -0.028, -0.014, 0.010)
    add_quad_slab(bm_al, -0.015, 0.030, 0.065, 0.030, 0.014, 0.028, 0.010)
    o_al = make_obj("vis_cradle", m["mat_brushed_aluminum"], bm_al, root)

    bm_ch = bmesh.new()
    for sx in (-0.082, 0.082):
        for sy in (-0.050, 0.050):
            add_hex_bolt(bm_ch, (sx, sy, 0.018), r=0.0052, h=0.004)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    # Conjunto articulado da mola em +30 deg (eixo de disparo): Blender rot Y=-30 -> glTF rot Z=+30
    asm = bpy.data.objects.new("mov_assembly", None)
    asm.parent = root
    asm.location = (0.006, 0.0, 0.044)
    asm.rotation_euler = (0.0, -math.radians(30.0), 0.0)
    bpy.context.scene.collection.objects.link(asm)

    bm_bl = bmesh.new()
    add_box(bm_bl, (-0.064, 0.0, 0.0), (0.012, 0.056, 0.034))
    for sy in (-0.020, 0.020):
        add_cyl_x(bm_bl, -0.058, 0.026, sy, 0.0, 0.0032, segs=14)
    o_bl = make_obj("vis_barrel", m["mat_steel_dark"], bm_bl, asm, bevel=0.0014, bevel_segs=2, smooth=True)

    bm_knob = bmesh.new()
    add_cyl_x(bm_knob, -0.079, -0.069, 0.0, 0.0, 0.010, segs=16)
    add_cyl_x(bm_knob, -0.069, -0.058, 0.0, 0.0, 0.013, segs=16)
    o_knob = make_obj("vis_adjuster", m["mat_brass"], bm_knob, asm, smooth=True)

    # Mola helicoidal GROSSA cromada (7 espiras brilhantes!)
    bm_sp = bmesh.new()
    add_helical_spring(bm_sp, 0.0, 0.054, radius=0.015, wire_r=0.0032, turns=7, steps=160, ring_segs=12)
    o_sp = make_obj("vis_spring", m["mat_chrome"], bm_sp, asm, loc=(-0.058, 0.0, 0.0), smooth=True)

    # Pistao / concha laranja vibrante + haste cromada central
    bm_pl = bmesh.new()
    add_box(bm_pl, (0.006, 0.0, 0.0), (0.014, 0.038, 0.034))
    add_cyl_x(bm_pl, -0.054, 0.0, 0.0, 0.0, 0.0045, segs=14)
    o_pl = make_obj("mov_plate", m["mat_orange"], bm_pl, asm, loc=(-0.004, 0.0, 0.0), bevel=0.0022, bevel_segs=2, smooth=True)

    bm_lt = bmesh.new()
    add_box(bm_lt, (0.0, 0.0, 0.016), (0.009, 0.048, 0.032))
    add_box(bm_lt, (0.0, 0.0, 0.034), (0.013, 0.056, 0.008))
    o_lt = make_obj("mov_latch", m["mat_orange"], bm_lt, root, loc=(0.065, 0.0, 0.024), bevel=0.0014, bevel_segs=2, smooth=True)

    export_asset("spring_launcher", root, [o_nv, o_al, o_ch, o_bl, o_knob, o_sp, o_pl, o_lt], {
        "id": "spring_launcher", "footprint_m": [0.2, 0.14, 0.2],
        "ports": [{"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]}],
        "markers": {"release_center": [0, 0.09, 0]}, "movingNodes": ["mov_assembly", "vis_spring", "mov_plate", "mov_latch"],
        "materials": ["mat_navy_metal", "mat_brushed_aluminum", "mat_chrome", "mat_steel_dark", "mat_brass", "mat_orange"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_funnel():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("funnel", None)
    bpy.context.scene.collection.objects.link(root)

    # Funil cristalino de vidro acrilico estilo referencia-whizzball.jpg
    bm_gl = bmesh.new()
    add_hollow_cone_z(bm_gl, 0.055, 0.160, 0.029, 0.036, 0.088, 0.096, segs=48)
    add_hollow_cone_z(bm_gl, 0.154, 0.164, 0.086, 0.099, 0.086, 0.099, segs=48)
    o_cone = make_obj("vis_funnel_cone", m["mat_clear_glass"], bm_gl, root, smooth=True)

    # Calha de saida +X EXATA (Z=0.055 -> Z=0.030)
    bm_ch = bmesh.new()
    add_quad_slab(bm_ch, -0.030, 0.055, 0.100, 0.030, -0.028, 0.028, 0.008)
    add_quad_slab(bm_ch, -0.030, 0.071, 0.100, 0.046, -0.034, -0.028, 0.022)
    add_quad_slab(bm_ch, -0.030, 0.071, 0.100, 0.046, 0.028, 0.034, 0.022)
    add_box(bm_ch, (-0.034, 0.0, 0.072), (0.007, 0.068, 0.038))
    o_ch = make_obj("vis_funnel_chute", m["mat_clear_glass"], bm_ch, root, bevel=0.0005, bevel_segs=1, smooth=True)

    # Base quadrada + colunas trelicadas azul-marinho robustas tocando Z=0.000
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.146, 0.146, 0.014))
    for sx in (-0.052, 0.052):
        for sy in (-0.052, 0.052):
            add_box(bm_nv, (sx, sy, 0.040), (0.016, 0.016, 0.062))
    add_hollow_cone_z(bm_nv, 0.056, 0.070, 0.036, 0.048, 0.042, 0.052, segs=40)
    o_nv = make_obj("vis_stand", m["mat_navy_metal"], bm_nv, root, bevel=0.002, bevel_segs=2, smooth=True)

    bm_bt = bmesh.new()
    for sx in (-0.058, 0.058):
        for sy in (-0.058, 0.058):
            add_hex_bolt(bm_bt, (sx, sy, 0.016), r=0.0052, h=0.004)
    o_bt = make_obj("vis_bolts", m["mat_chrome"], bm_bt, root, smooth=True)

    export_asset("funnel", root, [o_cone, o_ch, o_nv, o_bt], {
        "id": "funnel", "footprint_m": [0.2, 0.22, 0.2],
        "ports": [{"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]}],
        "markers": {"mouth_center": [0, 0.16, 0]}, "movingNodes": [],
        "materials": ["mat_clear_glass", "mat_navy_metal", "mat_chrome"],
        "budget": "medium", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def add_hollow_arc_z(bm, z0, z1, r_in, r_out, a0, a1, segs=36):
    """Parede cilíndrica oca parcial em Z spanning [a0, a1] rad com tampas fechadas nas pontas."""
    rings = []
    for i in range(segs + 1):
        a = a0 + (a1 - a0) * (i / segs)
        ca, sa = math.cos(a), math.sin(a)
        rings.append((
            bm.verts.new((r_out * ca, r_out * sa, z0)),
            bm.verts.new((r_in * ca, r_in * sa, z0)),
            bm.verts.new((r_in * ca, r_in * sa, z1)),
            bm.verts.new((r_out * ca, r_out * sa, z1)),
        ))
    for i in range(segs):
        a, b = rings[i], rings[i + 1]
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((a[k], b[k], b[kn], a[kn]))
    bm.faces.new((rings[0][0], rings[0][3], rings[0][2], rings[0][1]))
    bm.faces.new((rings[-1][0], rings[-1][1], rings[-1][2], rings[-1][3]))

def build_goal():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("goal", None)
    bpy.context.scene.collection.objects.link(root)

    # Base quadrada azul-marinho rebaixada (Z=0..0.004 sob o copo, bordas externas Z=0.004..0.014)
    # para nunca cobrir o piso verde interno (Z=0.006).
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.002), (0.184, 0.176, 0.004))
    for sx in (-0.084, 0.084):
        add_box(bm_nv, (sx, 0.0, 0.009), (0.016, 0.176, 0.010))
    for sy in (-0.080, 0.080):
        add_box(bm_nv, (0.0, sy, 0.009), (0.152, 0.016, 0.010))
    for sx in (-0.074, 0.074):
        for sy in (-0.070, 0.070):
            add_box(bm_nv, (sx, sy, 0.009), (0.032, 0.032, 0.010))
    o_nv = make_obj("vis_basin", m["mat_navy_metal"], bm_nv, root, bevel=0.0018, bevel_segs=2, smooth=True)

    # Detalhe laranja sutil na borda externa da base
    bm_or = bmesh.new()
    for sx in (-0.0915, 0.0915):
        add_box(bm_or, (sx, 0.0, 0.0055), (0.003, 0.168, 0.003))
    for sy in (-0.0875, 0.0875):
        add_box(bm_or, (0.0, sy, 0.0055), (0.176, 0.003, 0.003))
    o_or = make_obj("vis_trim", m["mat_orange"], bm_or, root, smooth=False)

    # Copo verde vibrante brilhante estilo referencia-whizzball.jpg:
    # Fundo livre em Z=0.006, anel inferior 360° (lábio -X de retenção até Z=0.020) e parede
    # superior em arco C (-152°..+152°) com abertura limpa em -X para entrada da trilha.
    bm_gr = bmesh.new()
    bmesh.ops.create_cone(bm_gr, cap_ends=True, cap_tris=False, segments=48,
                          radius1=0.074, radius2=0.074, depth=0.006, matrix=Matrix.Translation((0.0, 0.0, 0.003)))
    add_hollow_cone_z(bm_gr, 0.006, 0.020, 0.068, 0.080, 0.068, 0.080, segs=48)
    add_hollow_arc_z(bm_gr, 0.020, 0.052, 0.068, 0.080, math.radians(-152.0), math.radians(152.0), segs=42)
    o_gr = make_obj("vis_cup", m["mat_goal_green"], bm_gr, root, bevel=0.0014, bevel_segs=2, smooth=True)

    bm_ch = bmesh.new()
    for sx in (-0.078, 0.078):
        for sy in (-0.074, 0.074):
            add_hex_bolt(bm_ch, (sx, sy, 0.016), r=0.0052, h=0.004)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    export_asset("goal", root, [o_nv, o_or, o_gr, o_ch], {
        "id": "goal", "footprint_m": [0.2, 0.09, 0.2],
        "ports": [{"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]}],
        "markers": {"capture_center": [0, 0.03, 0]}, "movingNodes": [],
        "materials": ["mat_navy_metal", "mat_orange", "mat_goal_green", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

if __name__ == "__main__":
    build_ball_start()
    build_spring_launcher()
    build_funnel()
    build_goal()
