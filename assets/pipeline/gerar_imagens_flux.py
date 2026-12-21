#!/usr/bin/env python3
"""Roteiro de geracao das 12 imagens de entrada da P6 via FLUX 3 Klein (ComfyUI).

STATUS: PREPARADO, NAO DISPARADO. Este script NAO conecta a nenhum servidor por
si; ele e o roteiro que o Hudson le e autoriza. O disparo real (gerar as imagens)
so ocorre com o "sim" explicito do Hudson depois de ver docs/P6.md.

Por que FLUX: a credencial do gerador de imagens LOCAL (opencode/muse-image-2.0)
esta invalida ("Invalid credential", confirmada em chamada direta). Alternativas
remotas ja usadas no projeto: FLUX 3 Klein destilado no ComfyUI (notebook
tmulab-edtech-nll/docs/colab/flux3-trellis2.ipynb), gated por HF_TOKEN.

Maquinas (ordem de Hudson, 21/12):
  1) amd-r9700  - gratuita, DEPOIS da manutencao das 16h de 21/12. ComfyUI ja
                  instalado (~3 min p/ subir). Imagem 1024^2 ~30 s (GPU 32 GB).
  2) colab L4   - PAGA (~2,7 unidades/h), ultimo recurso. ComfyUI reinstalado a
                  cada sessao (~3 min) + pesos ~20,3 GB do FLUX no Drive.
  gpu-casa FORA (ocupada pelo LLM Qwen 4). notebook-4070 fora (TripoSR rascunho).

Regras inegociaveis:
  - Toda sessao remota termina com stop/soltar CONFERIDO (AMD: run.py stop;
    Colab: colab stop -s <nome> + "Active assignments: 0" em colab usage).
  - NAO imprima segredos/tokens (HF_TOKEN / HUGGING_FACE_KEY / AMD_TOKEN).
  - FLUX 3 Klein e text-to-image (o grafo do notebook nao tem ramo de imagem de
    referencia); a referencia artistica entra como DESCRICAO DE ESTILO no prompt.

Uso (exemplo, um asset, depois do "sim"):
  # AMD (depois das 16h): enviar o script e rodar la, ou colar o grafo no ComfyUI.
  # Colab: colab exec -f gerar_imagens_flux.py --asset marble   (ver docs/P6.md)
"""

import argparse
import json
import os
import sys

# --- Estilo (derived de references/arte_referencia_principal.png) -------------
# A referencia e descrita em texto porque o grafo FLUX do notebook e t2i puro.
ESTILO = (
    "Toy mechanical marble-run kit piece, single isolated object centered in frame, "
    "three-quarter view, clean neutral light-gray studio background, soft even "
    "lighting, NO scene, NO text, NO floor clutter. Material style MUST match the "
    "reference art: light wood, navy blue metal, brushed aluminum, transparent "
    "acrylic, orange accents, silver nuts and bolts. Crisp product render, "
    "realistic PBR materials."
)

# --- 12 prompts (corpo da peca; o ESTILO e apendado) --------------------------
# Derivados das descricoes de assets/pipeline/manifest.json.
PROMPTS = {
    "grid_board": "A square modular game board base: light wood tiles in a 7x7 grid, each tile with a small round metal socket hole, navy blue metal frame border with silver corner bolts, short feet underneath, seen slightly from above at an angle so the grid reads clearly.",
    "marble": "A single perfect glossy orange marble ball, 40 mm diameter, smooth seamless surface, subtle highlight, resting centered.",
    "ball_start": "A small starting tower: navy blue metal lattice tower with a brushed aluminum cradle cup at the top holding an orange marble, an orange release-gate lever on the side, silver bolts, compact.",
    "straight_track": "A straight U-shaped channel track segment: brushed aluminum channel with low side walls, resting on two navy blue metal support brackets with orange clamp straps, silver bolts.",
    "slope_track": "An inclined U-shaped channel ramp segment: brushed aluminum channel sloping downward from left to right, navy blue support legs of two different heights underneath, orange clamp straps, silver bolts.",
    "curved_track": "A 90-degree curved U-shaped channel track segment: brushed aluminum curved channel bending from west to south, navy blue support brackets, orange clamp straps, silver bolts.",
    "bridge": "A two-cell elevated bridge track: a straight brushed aluminum U-channel deck raised on two navy blue metal end bases with a cross beam between them, orange clamp straps, silver bolts, clear space underneath.",
    "transparent_tube": "A transparent acrylic tube segment: a clear cylinder tube with orange clamp rings at both ends and brushed aluminum fittings, interior visible through the wall.",
    "spring_launcher": "A spring launcher module: orange metal frame with a brushed aluminum scoop cradle at the top, a visible steel coil spring under the plate, navy blue base, an orange latch lever on the side, silver bolts.",
    "funnel": "A transparent acrylic funnel: a wide clear cone mouth on a navy blue metal tower, with a curved clear elbow outlet at the bottom, orange clamp rings, silver bolts.",
    "fan": "A lateral blower fan module: a navy blue cylindrical housing with a round grill and visible blue rotor blades, an orange conical nozzle pointing sideways, navy blue mounting base with silver bolts.",
    "goal": "A goal catcher bowl: a low open green bowl basin on a navy blue metal base plate with silver bolts, wide entrance on one side.",
}

# --- Parametros do grafo FLUX 3 Klein (fiel ao notebook flux3-trellis2.ipynb) -
LARGURA, ALTURA = 1024, 1024   # 1:1 (docs/03 thumbnails 1:1; entrada TRELLIS.2)
PASSOS = 16                    # ajuste do modelo destilado
CFG = 1.0                      # destilado
SEMENTE = 12345                # troque para refazer diferente
SAMPLER = "er_sde"
SCHEDULER = "simple"
# Pesos (nomes dos nos do notebook; gated por HF_TOKEN no Colab):
UNET = "flux3-image-klein-bf16.safetensors"
CLIP = "qwen3vl_4b_bf16.safetensors"
VAE = "flux2-vae.safetensors"
# Destino local das imagens (download apos gerar):
DEST_DIR = "assets/pipeline/inputs"


def prompt_de(asset_id):
    if asset_id not in PROMPTS:
        raise SystemExit("asset %r nao esta nos 12 prompts" % asset_id)
    return "%s %s" % (PROMPTS[asset_id], ESTILO)


def grafo_flux(prompt, largura, altura, semente, passos, cfg):
    """Grafo ComfyUI do FLUX 3 Klein destilado (Método B, sem prompt upsampler).

    Identico ao grafo_flux() do notebook tmulab-edtech-nll/docs/colab/flux3-trellis2.ipynb.
    """
    return {
        "1": {"class_type": "UNETLoader",
              "inputs": {"unet_name": UNET, "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader",
              "inputs": {"clip_name": CLIP, "type": "flux3", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": VAE}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": prompt}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": ""}},
        "6": {"class_type": "EmptyFlux2LatentImage",
              "inputs": {"width": largura, "height": altura, "batch_size": 1}},
        "7": {"class_type": "KSampler",
              "inputs": {"model": ["1", 0], "positive": ["4", 0], "negative": ["5", 0],
                         "latent_image": ["6", 0], "seed": semente, "steps": passos,
                         "cfg": cfg, "sampler_name": SAMPLER, "scheduler": SCHEDULER,
                         "denoise": 1.0}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["3", 0]}},
        "9": {"class_type": "SaveImage",
              "inputs": {"images": ["8", 0], "filename_prefix": "p6"}},
    }


def workflow_para(asset_id, semente=SEMENTE):
    """Workflow ComfyUI pronto para enfileirar, com o prefixo de saída por asset."""
    wf = grafo_flux(prompt_de(asset_id), LARGURA, ALTURA, semente, PASSOS, CFG)
    wf["9"]["inputs"]["filename_prefix"] = "p6_%s" % asset_id
    return wf


def main():
    parser = argparse.ArgumentParser(description="Roteiro FLUX 3 Klein (P6); NAO dispara servidor.")
    parser.add_argument("--asset", help="gera o workflow de um asset especifico")
    parser.add_argument("--todos", action="store_true", help="lista os 12 workflows (json)")
    parser.add_argument("--semente", type=int, default=SEMENTE)
    args = parser.parse_args()
    if args.todos:
        saida = {aid: workflow_para(aid, args.semente) for aid in PROMPTS}
        print(json.dumps(saida, ensure_ascii=False, indent=2))
        return
    if args.asset:
        print(json.dumps(workflow_para(args.asset, args.semente), ensure_ascii=False, indent=2))
        return
    # Sem flags: mostra o plano (prompts + destino), nao conecta em nada.
    print("12 prompts prontos (FLUX 3 Klein, %dx%d, %d passos, cfg %.1f):" % (LARGURA, ALTURA, PASSOS, CFG))
    for aid in PROMPTS:
        print("  - %s -> %s/%s.png" % (aid, DEST_DIR, aid))
    print("\nEste script e so o roteiro. Disparo real so com o 'sim' do Hudson (docs/P6.md).")


if __name__ == "__main__":
    main()