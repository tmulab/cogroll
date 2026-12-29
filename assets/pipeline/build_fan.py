#!/usr/bin/env python3
"""Gera fan.glb estilo referencia-whizzball.jpg:
caixa quadrada chanfrada azul-marinho, 4 parafusos cromados, turbina azul 6 pas (mov_rotor)
e colar laranja circular de saida (mov_nozzle) em nozzle_origin=[0.04, 0.05, 0].
"""
import math, os, sys
import bmesh, bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import (
    add_box, add_hex_bolt, add_hollow_tube_x, export_asset, make_materials, make_obj, reset_scene,
)

def main():
    reset_scene()
    m = make_materials()
    root = bpy.data.objects.new("asset_fan", None)
    bpy.context.scene.collection.objects.link(root)

    # Base larga parafusada + corpo quadrado chanfrado
    bm_nv = bmesh.new()
    add_box(bm_nv, (0.0, 0.0, 0.007), (0.120, 0.120, 0.014))
    add_box(bm_nv, (-0.004, 0.0, 0.058), (0.088, 0.106, 0.098))
    # Moldura frontal ao redor da turbina (-Y em Blender = +Z frente)
    for sx in (-0.036, 0.028):
        add_box(bm_nv, (sx, -0.052, 0.058), (0.016, 0.010, 0.096))
    for sz in (0.018, 0.098):
        add_box(bm_nv, (-0.004, -0.052, sz), (0.088, 0.010, 0.018))
    o_housing = make_obj("vis_housing", m["mat_navy_metal"], bm_nv, root, bevel=0.0035, bevel_segs=2, smooth=True)

    # 4 parafusos cromados na base e 4 no painel frontal
    bm_ch = bmesh.new()
    for sx in (-0.048, 0.048):
        for sy in (-0.048, 0.048):
            add_hex_bolt(bm_ch, (sx, sy, 0.0155), r=0.0055, h=0.004)
    for sx in (-0.036, 0.028):
        for sz in (0.020, 0.096):
            add_hex_bolt(bm_ch, (sx, -0.058, sz), r=0.0045, h=0.0035, axis="Y")
    o_bolts = make_obj("vis_bolts", m["mat_chrome"], bm_ch, root, smooth=True)

    # Turbina azul-ceu 6 pas curvas (mov_rotor)
    bm_rot = bmesh.new()
    hub_m = Matrix.Rotation(-math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(bm_rot, cap_ends=True, cap_tris=False, segments=18, radius1=0.014, radius2=0.012, depth=0.026, matrix=hub_m)
    for i in range(6):
        ang = i * (math.pi / 3.0)
        bm_m = Matrix.Rotation(ang, 4, "Y") @ Matrix.Translation((0.022, 0.0, 0.0)) @ Matrix.Rotation(0.55, 4, "X")
        add_box(bm_rot, (0.0, 0.0, 0.0), (0.026, 0.014, 0.004), mat=bm_m)
    o_rotor = make_obj("mov_rotor", m["mat_rotor_blue"], bm_rot, root, loc=(-0.004, -0.034, 0.058), bevel=0.0008, bevel_segs=1, smooth=True)

    # Colar circular laranja de saida +X (mov_nozzle) em nozzle_origin=[0.04, 0.05, 0]
    bm_nz = bmesh.new()
    add_hollow_tube_x(bm_nz, -0.006, 0.036, 0.0, 0.024, 0.031, segs=32)
    add_hollow_tube_x(bm_nz, -0.008, 0.004, 0.0, 0.029, 0.036, segs=32)
    o_nozzle = make_obj("mov_nozzle", m["mat_orange"], bm_nz, root, loc=(0.04, 0.0, 0.05), smooth=True)

    nozzle_empty = bpy.data.objects.new("nozzle_origin", None)
    nozzle_empty.parent = root
    nozzle_empty.location = (0.04, 0.0, 0.05)
    bpy.context.scene.collection.objects.link(nozzle_empty)

    export_asset("fan", root, [o_housing, o_bolts, o_rotor, o_nozzle], {
        "id": "fan", "footprint_m": [0.2, 0.12, 0.2], "ports": [],
        "markers": {"nozzle_origin": [0.04, 0.05, 0]},
        "movingNodes": ["mov_rotor", "mov_nozzle"],
        "materials": ["mat_navy_metal", "mat_chrome", "mat_rotor_blue", "mat_orange"],
        "budget": "mechanism", "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

if __name__ == "__main__":
    main()
