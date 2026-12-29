#!/usr/bin/env python3
"""Gera grid_board.glb estilo referencia-whizzball.jpg:
moldura azul-marinho chanfrada, 4 pes cilindricos de aco escovado, 49 aneis/buchas
inox embutidos e 4 parafusos de canto (topo exato em Z=0.050 -> y=0.000 em runtime).
"""
import json, os, sys
import bmesh, bpy
from mathutils import Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import add_box, add_hex_bolt, add_hollow_cone_z, export_asset, make_mat, make_obj, reset_scene

def main():
    reset_scene()
    m_navy = make_mat("mat_navy_metal")
    m_wood = bpy.data.materials.new("mat_wood")
    m_wood.use_nodes = True
    bsdf = m_wood.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.72, 0.50, 0.28, 1.0)
        bsdf.inputs["Metallic"].default_value = 0.0
        bsdf.inputs["Roughness"].default_value = 0.62
    m_chrome = make_mat("mat_chrome")

    root = bpy.data.objects.new("asset_grid_board", None)
    bpy.context.scene.collection.objects.link(root)

    bm_nv = bmesh.new()
    # Base inferior + moldura larga arredondada 1.48 x 1.48 m (topo Z=0.050)
    add_box(bm_nv, (0.0, 0.0, 0.025), (1.42, 1.42, 0.030))
    for sy in (-0.715, 0.715):
        add_box(bm_nv, (0.0, sy, 0.028), (1.48, 0.052, 0.044))
    for sx in (-0.715, 0.715):
        add_box(bm_nv, (sx, 0.0, 0.028), (0.052, 1.380, 0.044))
    o_frame = make_obj("vis_frame", m_navy, bm_nv, root, bevel=0.008, bevel_segs=2, smooth=True)

    # 49 ladrilhos de madeira clara (topo exato em Z=0.050)
    bm_wd = bmesh.new()
    for r in range(7):
        for c in range(7):
            add_box(bm_wd, ((c - 3) * 0.20, (r - 3) * 0.20, 0.044), (0.191, 0.191, 0.012))
    o_tiles = make_obj("vis_tiles", m_wood, bm_wd, root, bevel=0.0014, bevel_segs=1)

    # 49 aneis/buchas metalicas inox embutidas + 4 parafusos de canto + 4 pes metalicos
    bm_ch = bmesh.new()
    for r in range(7):
        for c in range(7):
            cx, cy = (c - 3) * 0.20, (r - 3) * 0.20
            bm_tmp = bmesh.new()
            add_hollow_cone_z(bm_tmp, 0.0492, 0.0512, 0.009, 0.017, 0.009, 0.017, segs=16)
            bmesh.ops.translate(bm_tmp, verts=bm_tmp.verts, vec=(cx, cy, 0.0))
            tmp_m = bpy.data.meshes.new("_tmp")
            bm_tmp.to_mesh(tmp_m)
            bm_tmp.free()
            bm_ch.from_mesh(tmp_m)
            bpy.data.meshes.remove(tmp_m)
    for sx in (-0.708, 0.708):
        for sy in (-0.708, 0.708):
            add_hex_bolt(bm_ch, (sx, sy, 0.0515), r=0.018, h=0.005)
            # Pes cilindricos abaixo da base (Z=-0.018..0.006)
            bmesh.ops.create_cone(bm_ch, cap_ends=True, cap_tris=False, segments=20,
                                  radius1=0.036, radius2=0.032, depth=0.024,
                                  matrix=Matrix.Translation((sx * 0.94, sy * 0.94, -0.006)))
    o_metal = make_obj("vis_sockets", m_chrome, bm_ch, root, smooth=True)

    export_asset("grid_board", root, [o_frame, o_tiles, o_metal], {
        "id": "grid_board", "footprint_m": [1.48, 0.068, 1.48], "ports": [], "markers": {}, "movingNodes": [],
        "materials": ["mat_wood", "mat_navy_metal", "mat_chrome"], "budget": "simple",
        "up": "Z-up autoramento -> Y-up runtime (export_yup)",
    })

if __name__ == "__main__":
    main()
