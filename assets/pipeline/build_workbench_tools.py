#!/usr/bin/env python3
"""Gera 2 kits decorativos CAD/PBR estilo oficina para o CogRoll (Blender 5.3):
  - public/assets/props/pegboard_tools.glb: 4 chaves de fenda coloridas, alicate universal
    e alicate de bico fino, paquímetro de latão, 2 chaves de boca cromadas e suporte
    amarelo de chaves Allen pendurados em ganchos cromados (face traseira em Y_bl=0).
  - public/assets/props/polish_kit.glb: lata retrô de polidor de metal, almotolia de latão
    (óleo de precisão), pano de microfibra azul dobrado e escova de polimento em nogueira
    apoiados em Z_bl=0.
"""
import math, os, sys
import bmesh, bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cad_common import add_box, make_materials, make_obj, reset_scene

OUT_PROPS = os.path.abspath("public/assets/props")

EXTRA_PALETTE = {
    "mat_grip_red": ((0.78, 0.08, 0.07, 1.0), 0.05, 0.32, 1.0),
    "mat_grip_blue": ((0.06, 0.28, 0.72, 1.0), 0.05, 0.32, 1.0),
    "mat_grip_yellow": ((0.94, 0.68, 0.05, 1.0), 0.04, 0.34, 1.0),
    "mat_grip_green": ((0.08, 0.56, 0.20, 1.0), 0.05, 0.32, 1.0),
    "mat_cream_label": ((0.94, 0.89, 0.78, 1.0), 0.02, 0.52, 1.0),
    "mat_cloth_blue": ((0.09, 0.34, 0.74, 1.0), 0.0, 0.88, 1.0),
    "mat_cloth_trim": ((0.92, 0.70, 0.14, 1.0), 0.0, 0.80, 1.0),
    "mat_walnut": ((0.28, 0.14, 0.06, 1.0), 0.0, 0.56, 1.0),
    "mat_bristle": ((0.88, 0.82, 0.68, 1.0), 0.0, 0.90, 1.0),
}

def all_mats():
    m = make_materials()
    for name, (rgba, met, rough, alpha) in EXTRA_PALETTE.items():
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = rgba
            bsdf.inputs["Metallic"].default_value = met
            bsdf.inputs["Roughness"].default_value = rough
            bsdf.inputs["Alpha"].default_value = alpha
        m[name] = mat
    return m

def add_cyl_z(bm, x, y, z0, z1, r1, r2=None, segs=16):
    r2 = r1 if r2 is None else r2
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs,
        radius1=r1, radius2=r2, depth=abs(z1 - z0),
        matrix=Matrix.Translation((x, y, (z0 + z1) * 0.5)),
    )

def add_cyl_y(bm, x, y0, y1, z, r, segs=12):
    m = Matrix.Translation((x, (y0 + y1) * 0.5, z)) @ Matrix.Rotation(math.pi / 2.0, 4, "X")
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=abs(y1 - y0), matrix=m)

def add_peg_hook(bm_ch, x, z, span=0.0, depth=0.036):
    """Gancho cromado saindo de Y_bl=0 para -Y_bl (frente do painel)."""
    if span > 0:
        for sx in (-span * 0.5, span * 0.5):
            add_cyl_y(bm_ch, x + sx, 0.0, -depth, z, 0.0035, segs=10)
            add_cyl_z(bm_ch, x + sx, -depth, z, z + 0.012, 0.0035, segs=10)
    else:
        add_cyl_y(bm_ch, x, 0.0, -depth, z, 0.0038, segs=10)
        add_cyl_z(bm_ch, x, -depth, z, z + 0.013, 0.0038, segs=10)

def export_prop_glb(name, root):
    os.makedirs(OUT_PROPS, exist_ok=True)
    bpy.context.view_layer.update()
    path = os.path.join(OUT_PROPS, f"{name}.glb")
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for o in root.children_recursive:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True,
        export_yup=True, export_apply=False, export_materials="EXPORT",
    )
    print(f"[PROP] {name}.glb exported ({os.path.getsize(path)/1024:.1f} KB)")

def build_pegboard_tools():
    reset_scene()
    m = all_mats()
    root = bpy.data.objects.new("pegboard_tools", None)
    bpy.context.scene.collection.objects.link(root)
    objs = []

    bm_ch = bmesh.new()
    bm_st = bmesh.new()
    bm_br = bmesh.new()

    # 4 chaves de fenda coloridas (vermelha, azul, laranja, verde)
    screwdrivers = [
        (-0.82, "mat_grip_red", 0.14),
        (-0.71, "mat_grip_blue", 0.12),
        (-0.60, "mat_orange", 0.10),
        (-0.49, "mat_grip_green", 0.13),
    ]
    for sx, grip_key, shaft_len in screwdrivers:
        bm_g = bmesh.new()
        add_cyl_z(bm_g, sx, -0.024, 0.04, 0.15, 0.016, 0.014, segs=10)
        add_cyl_z(bm_g, sx, -0.024, 0.15, 0.165, 0.014, 0.008, segs=10)
        add_box(bm_g, (sx, -0.024, 0.036), (0.026, 0.026, 0.010))
        objs.append(make_obj(f"sd_grip_{sx:.2f}", m[grip_key], bm_g, root, bevel=0.002, bevel_segs=2, smooth=True))
        add_cyl_z(bm_ch, sx, -0.024, 0.03 - shaft_len, 0.03, 0.0042, 0.0042, segs=12)
        add_box(bm_ch, (sx, -0.024, 0.026 - shaft_len), (0.011, 0.0025, 0.012))
        add_peg_hook(bm_ch, sx, 0.034, span=0.024, depth=0.040)

    # 2 alicates: universal (cabo vermelho) e bico fino (cabo azul)
    pliers = [
        (-0.26, "mat_grip_red", 0.014, 0.075),
        (-0.04, "mat_grip_blue", 0.008, 0.095),
    ]
    for px, grip_key, jaw_w, jaw_len in pliers:
        bm_g = bmesh.new()
        for side, ang in ((-1, 0.16), (1, -0.16)):
            rot = Matrix.Translation((px + side * 0.028, -0.022, -0.055)) @ Matrix.Rotation(ang, 4, "Y")
            add_box(bm_g, (0, 0, 0), (0.018, 0.016, 0.135), rot)
        objs.append(make_obj(f"pliers_grip_{px:.2f}", m[grip_key], bm_g, root, bevel=0.003, bevel_segs=2, smooth=True))
        add_cyl_y(bm_st, px, -0.030, -0.014, 0.025, 0.018, segs=16)
        for side, ang in ((-1, -0.08), (1, 0.08)):
            rot = Matrix.Translation((px + side * 0.010, -0.022, 0.025 + jaw_len * 0.5)) @ Matrix.Rotation(ang, 4, "Y")
            add_box(bm_st, (0, 0, 0), (jaw_w, 0.014, jaw_len), rot)
        add_peg_hook(bm_ch, px, 0.020, span=0.046, depth=0.038)

    # Paquímetro de latão escovado
    cx = 0.24
    add_box(bm_br, (cx, -0.018, 0.01), (0.022, 0.006, 0.28))
    add_box(bm_br, (cx + 0.032, -0.018, 0.125), (0.078, 0.006, 0.024))
    add_box(bm_br, (cx + 0.026, -0.018, 0.045), (0.068, 0.009, 0.022))
    add_box(bm_br, (cx + 0.006, -0.014, 0.045), (0.034, 0.011, 0.056))
    add_cyl_y(bm_ch, cx + 0.022, -0.026, -0.010, 0.018, 0.007, segs=12)
    add_peg_hook(bm_ch, cx - 0.002, 0.140, span=0.0, depth=0.036)
    add_peg_hook(bm_ch, cx + 0.056, 0.140, span=0.0, depth=0.036)

    # 2 chaves de boca cromadas
    for wx, wlen, head_r in ((0.50, 0.22, 0.028), (0.64, 0.17, 0.022)):
        add_box(bm_ch, (wx, -0.020, 0.0), (0.018, 0.008, wlen))
        for hz in (wlen * 0.5, -wlen * 0.5):
            add_cyl_y(bm_ch, wx, -0.025, -0.015, hz, head_r, segs=16)
        add_peg_hook(bm_ch, wx, wlen * 0.5 - 0.012, span=0.0, depth=0.040)

    # Suporte amarelo com 5 chaves Allen cromadas
    hx = 0.86
    bm_hr = bmesh.new()
    add_box(bm_hr, (hx, -0.018, 0.07), (0.11, 0.024, 0.034))
    objs.append(make_obj("hex_rack", m["mat_grip_yellow"], bm_hr, root, bevel=0.002, bevel_segs=2, smooth=True))
    for i in range(5):
        kx = hx - 0.040 + i * 0.020
        klen = 0.14 - i * 0.018
        kr = 0.0042 - i * 0.0005
        add_cyl_z(bm_ch, kx, -0.020, 0.07 - klen, 0.095, kr, kr, segs=8)
        add_box(bm_ch, (kx + 0.010, -0.020, 0.095), (0.022, kr * 2, kr * 2))
    add_peg_hook(bm_ch, hx, 0.088, span=0.072, depth=0.036)

    objs.append(make_obj("tools_chrome", m["mat_chrome"], bm_ch, root, smooth=True))
    objs.append(make_obj("tools_steel", m["mat_steel_dark"], bm_st, root, bevel=0.0012, bevel_segs=1, smooth=True))
    objs.append(make_obj("tools_brass", m["mat_brass"], bm_br, root, bevel=0.001, bevel_segs=1, smooth=True))
    export_prop_glb("pegboard_tools", root)

def build_polish_kit():
    reset_scene()
    m = all_mats()
    root = bpy.data.objects.new("polish_kit", None)
    bpy.context.scene.collection.objects.link(root)
    objs = []

    # Lata retrô de polidor de metal (vermelha + rótulo creme + tampa cromada)
    bm_tin = bmesh.new()
    add_cyl_z(bm_tin, -0.055, -0.035, 0.0, 0.092, 0.036, 0.036, segs=28)
    objs.append(make_obj("polish_tin", m["mat_grip_red"], bm_tin, root, smooth=True))

    bm_lbl = bmesh.new()
    add_cyl_z(bm_lbl, -0.055, -0.035, 0.022, 0.070, 0.0368, 0.0368, segs=28)
    objs.append(make_obj("polish_label", m["mat_cream_label"], bm_lbl, root, smooth=True))

    bm_ch = bmesh.new()
    add_cyl_z(bm_ch, -0.055, -0.035, 0.092, 0.099, 0.038, 0.035, segs=28)
    add_cyl_z(bm_ch, -0.055, -0.035, 0.099, 0.112, 0.015, 0.014, segs=18)
    add_cyl_z(bm_ch, -0.055, -0.035, 0.0, 0.006, 0.038, 0.038, segs=28)
    objs.append(make_obj("polish_chrome", m["mat_chrome"], bm_ch, root, smooth=True))

    # Almotolia / oleador de latão de precisão (lubrificação de molas e eixos)
    bm_oil = bmesh.new()
    add_cyl_z(bm_oil, 0.032, -0.048, 0.0, 0.036, 0.026, 0.024, segs=24)
    add_cyl_z(bm_oil, 0.032, -0.048, 0.036, 0.064, 0.024, 0.007, segs=20)
    add_cyl_z(bm_oil, 0.032, -0.048, 0.064, 0.118, 0.005, 0.0022, segs=12)
    objs.append(make_obj("brass_oiler", m["mat_brass"], bm_oil, root, smooth=True))

    # Pano de microfibra azul dobrado com friso dourado
    bm_cl = bmesh.new()
    add_box(bm_cl, (0.015, 0.045, 0.008), (0.155, 0.105, 0.016))
    add_box(bm_cl, (0.010, 0.042, 0.022), (0.142, 0.094, 0.012))
    objs.append(make_obj("microfiber_cloth", m["mat_cloth_blue"], bm_cl, root, bevel=0.005, bevel_segs=3, smooth=True))

    bm_tr = bmesh.new()
    add_box(bm_tr, (0.010, 0.042, 0.0282), (0.130, 0.082, 0.0022))
    objs.append(make_obj("cloth_trim", m["mat_cloth_trim"], bm_tr, root, smooth=True))

    # Escova macia de polimento (cabo nogueira + cerdas creme)
    bm_wd = bmesh.new()
    add_box(bm_wd, (0.020, 0.045, 0.040), (0.115, 0.032, 0.014))
    objs.append(make_obj("brush_handle", m["mat_walnut"], bm_wd, root, bevel=0.004, bevel_segs=2, smooth=True))

    bm_bs = bmesh.new()
    add_box(bm_bs, (0.020, 0.045, 0.030), (0.108, 0.026, 0.010))
    objs.append(make_obj("brush_bristles", m["mat_bristle"], bm_bs, root, bevel=0.002, bevel_segs=1, smooth=True))

    export_prop_glb("polish_kit", root)

if __name__ == "__main__":
    build_pegboard_tools()
    build_polish_kit()
