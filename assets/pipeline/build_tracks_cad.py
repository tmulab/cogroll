#!/usr/bin/env python3
"""Gera 5 trilhos estilo referencia-whizzball.jpg:
calhas semicirculares de aco escovado, bracadeiras laranjas com parafusos cromados e
tubo de acrilico cristalino (fundo interno EXATO em Z=0.030 / 0.080->0.030).
"""
import math, os, sys
import bmesh, bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import (
    add_box, add_half_pipe_x, add_hex_bolt, add_hollow_tube_x, add_profile_extrude_2d,
    add_quad_slab, export_asset, half_pipe_profile, make_materials, make_obj, reset_scene,
)

def add_c_clamp(bm_or, bm_ch, x, z_floor, r_in=0.028, wall=0.006, depth=0.020, width_x=0.016):
    # Bracadeira laranja abraçando a calha semicircular + parafusos laterais cromados
    add_half_pipe_x(bm_or, x - width_x / 2, z_floor - 0.001, x + width_x / 2, z_floor - 0.001,
                    r_in=r_in + wall - 0.001, wall=0.0045, depth=depth + 0.005, segs=14)
    for sy in (-0.038, 0.038):
        add_hex_bolt(bm_ch, (x, sy, z_floor + 0.012), r=0.0030, h=0.0026, axis="Y")

def build_straight():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("straight_track", None)
    bpy.context.scene.collection.objects.link(root)

    bm_al = bmesh.new()
    add_half_pipe_x(bm_al, -0.10, 0.030, 0.10, 0.030)
    o_al = make_obj("vis_channel", m["mat_brushed_aluminum"], bm_al, root, smooth=True)

    bm_or, bm_ch = bmesh.new(), bmesh.new()
    add_c_clamp(bm_or, bm_ch, -0.090, 0.030)
    add_c_clamp(bm_or, bm_ch, 0.090, 0.030)
    o_or = make_obj("vis_clamps", m["mat_orange"], bm_or, root, smooth=True)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    bm_nv = bmesh.new()
    for x in (-0.075, 0.075):
        add_box(bm_nv, (x, 0.0, 0.020), (0.022, 0.056, 0.012))
    o_nv = make_obj("vis_saddles", m["mat_navy_metal"], bm_nv, root, bevel=0.0015, bevel_segs=2, smooth=True)

    export_asset("straight_track", root, [o_al, o_or, o_ch, o_nv], {
        "id": "straight_track", "footprint_m": [0.2, 0.09, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "markers": {}, "movingNodes": [], "materials": ["mat_brushed_aluminum", "mat_orange", "mat_chrome", "mat_navy_metal"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_slope():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("slope_track", None)
    bpy.context.scene.collection.objects.link(root)

    bm_al = bmesh.new()
    add_half_pipe_x(bm_al, -0.10, 0.080, 0.10, 0.030)
    o_al = make_obj("vis_channel", m["mat_brushed_aluminum"], bm_al, root, smooth=True)

    bm_or, bm_ch = bmesh.new(), bmesh.new()
    add_c_clamp(bm_or, bm_ch, -0.090, 0.0775)
    add_c_clamp(bm_or, bm_ch, 0.090, 0.0325)
    o_or = make_obj("vis_clamps", m["mat_orange"], bm_or, root, smooth=True)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    bm_nv = bmesh.new()
    add_quad_slab(bm_nv, -0.092, 0.070, 0.092, 0.020, -0.022, 0.022, 0.008)
    o_nv = make_obj("vis_saddles", m["mat_navy_metal"], bm_nv, root, bevel=0.0012, bevel_segs=2, smooth=True)

    export_asset("slope_track", root, [o_al, o_or, o_ch, o_nv], {
        "id": "slope_track", "footprint_m": [0.2, 0.14, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.1, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "markers": {}, "movingNodes": [], "materials": ["mat_brushed_aluminum", "mat_orange", "mat_chrome", "mat_navy_metal"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_curved():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("curved_track", None)
    bpy.context.scene.collection.objects.link(root)

    # Calha semicircular curva W (-0.10, 0) -> S (0, -0.10) em Blender (+Z Sul no glTF)
    cx, cy, r = -0.10, -0.10, 0.10
    segs = 36
    prof = half_pipe_profile(r_in=0.028, wall=0.006, depth=0.023, segs=14)
    rings = []
    for i in range(segs + 1):
        ang = (math.pi / 2.0) * (1.0 - i / segs)
        ca, sa = math.cos(ang), math.sin(ang)
        rings.append([Vector((cx + (r + dy) * ca, cy + (r + dy) * sa, 0.030 + dz)) for dy, dz in prof])
    bm_al = bmesh.new()
    add_profile_extrude_2d(bm_al, rings)
    o_al = make_obj("vis_channel", m["mat_brushed_aluminum"], bm_al, root, smooth=True)

    bm_or, bm_ch = bmesh.new(), bmesh.new()
    add_c_clamp(bm_or, bm_ch, -0.090, 0.030, depth=0.023)
    # Bracadeira S
    sprof = half_pipe_profile(r_in=0.033, wall=0.0045, depth=0.028, segs=14)
    sr0 = [Vector((dy, -0.098, 0.029 + dz)) for dy, dz in sprof]
    sr1 = [Vector((dy, -0.082, 0.029 + dz)) for dy, dz in sprof]
    add_profile_extrude_2d(bm_or, [sr0, sr1])
    for sx in (-0.038, 0.038):
        add_hex_bolt(bm_ch, (sx, -0.090, 0.042), r=0.0030, h=0.0026, axis="X")
    o_or = make_obj("vis_clamps", m["mat_orange"], bm_or, root, smooth=True)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    bm_nv = bmesh.new()
    add_box(bm_nv, (-0.029, -0.029, 0.020), (0.046, 0.046, 0.012))
    o_nv = make_obj("vis_saddle", m["mat_navy_metal"], bm_nv, root, bevel=0.0015, bevel_segs=2, smooth=True)

    export_asset("curved_track", root, [o_al, o_or, o_ch, o_nv], {
        "id": "curved_track", "footprint_m": [0.2, 0.09, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_s", "kind": "out", "localCenterline": [0, 0.05, 0.1], "direction": [0, 0, 1]},
        ],
        "markers": {}, "movingNodes": [], "materials": ["mat_brushed_aluminum", "mat_orange", "mat_chrome", "mat_navy_metal"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_bridge():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("bridge", None)
    bpy.context.scene.collection.objects.link(root)

    bm_al = bmesh.new()
    add_half_pipe_x(bm_al, -0.10, 0.030, 0.30, 0.030)
    o_al = make_obj("vis_deck", m["mat_brushed_aluminum"], bm_al, root, smooth=True)

    bm_nv = bmesh.new()
    posts_x = [-0.090, -0.01, 0.06, 0.14, 0.21, 0.290]
    for sy in (-0.042, 0.042):
        add_box(bm_nv, (0.10, sy, 0.022), (0.40, 0.008, 0.012))
        add_box(bm_nv, (0.10, sy, 0.094), (0.30, 0.008, 0.008))
        for px in posts_x:
            top = 0.094 if -0.05 <= px <= 0.25 else 0.060
            add_box(bm_nv, (px, sy, (0.022 + top) / 2), (0.007, 0.007, top - 0.022))
        for i in range(len(posts_x) - 1):
            x0, x1 = posts_x[i], posts_x[i + 1]
            z0 = 0.024 if i % 2 == 0 else 0.088 if -0.05 <= x0 <= 0.25 else 0.056
            z1 = 0.088 if i % 2 == 0 and -0.05 <= x1 <= 0.25 else 0.056 if i % 2 == 0 else 0.024
            add_quad_slab(bm_nv, x0, z0, x1, z1, sy - 0.0028, sy + 0.0028, 0.0055)
    for px in (-0.03, 0.10, 0.23):
        add_box(bm_nv, (px, 0.0, 0.094), (0.009, 0.090, 0.006))
    o_nv = make_obj("vis_truss", m["mat_navy_metal"], bm_nv, root, bevel=0.001, bevel_segs=2, smooth=True)

    bm_or, bm_ch = bmesh.new(), bmesh.new()
    add_c_clamp(bm_or, bm_ch, -0.090, 0.030)
    add_c_clamp(bm_or, bm_ch, 0.290, 0.030)
    for px in posts_x:
        for sy in (-0.047, 0.047):
            add_hex_bolt(bm_ch, (px, sy, 0.022), r=0.0028, h=0.0022, axis="Y")
    o_or = make_obj("vis_clamps", m["mat_orange"], bm_or, root, smooth=True)
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    export_asset("bridge", root, [o_al, o_nv, o_or, o_ch], {
        "id": "bridge", "footprint_m": [0.4, 0.12, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.3, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "markers": {}, "movingNodes": [], "materials": ["mat_brushed_aluminum", "mat_navy_metal", "mat_orange", "mat_chrome"],
        "budget": "medium", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

def build_tube():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("transparent_tube", None)
    bpy.context.scene.collection.objects.link(root)

    bm_gl = bmesh.new()
    add_hollow_tube_x(bm_gl, -0.098, 0.098, 0.050, 0.028, 0.033, segs=48)
    o_gl = make_obj("vis_glass", m["mat_clear_glass"], bm_gl, root, smooth=True)

    bm_al = bmesh.new()
    add_quad_slab(bm_al, -0.10, 0.030, 0.10, 0.030, -0.018, 0.018, 0.005)
    o_al = make_obj("vis_bed", m["mat_brushed_aluminum"], bm_al, root)

    bm_or = bmesh.new()
    for x in (-0.090, 0.090):
        add_hollow_tube_x(bm_or, x - 0.010, x + 0.010, 0.050, 0.032, 0.041, segs=40)
    o_or = make_obj("vis_rings", m["mat_orange"], bm_or, root, smooth=True)

    bm_ch = bmesh.new()
    for x in (-0.090, 0.090):
        for sy in (-0.041, 0.041):
            add_hex_bolt(bm_ch, (x, sy, 0.050), r=0.0032, h=0.0028, axis="Y")
    o_ch = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    export_asset("transparent_tube", root, [o_gl, o_al, o_or, o_ch], {
        "id": "transparent_tube", "footprint_m": [0.2, 0.10, 0.2],
        "ports": [
            {"name": "port_in_w", "kind": "in", "localCenterline": [-0.1, 0.05, 0], "direction": [-1, 0, 0]},
            {"name": "port_out_e", "kind": "out", "localCenterline": [0.1, 0.05, 0], "direction": [1, 0, 0]},
        ],
        "markers": {}, "movingNodes": [], "materials": ["mat_clear_glass", "mat_brushed_aluminum", "mat_orange", "mat_chrome"],
        "budget": "simple", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

if __name__ == "__main__":
    build_straight()
    build_slope()
    build_curved()
    build_bridge()
    build_tube()
