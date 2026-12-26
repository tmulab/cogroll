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
    "lighting, unobstructed rolling path, NO scene, NO text, NO floor clutter. "
    "Crisp opaque PBR materials matching the kit palette: light wood, navy blue "
    "metal, brushed aluminum, orange metal accents, silver bolts. Crisp studio "
    "product render."
)

# --- 12 prompts (corpo da peca; o ESTILO e apendado) --------------------------
# Derivados das descricoes de assets/pipeline/manifest.json.
PROMPTS = {
    "grid_board": "A completely flat, empty square modular 7x7 wooden game board base seen from a 3/4 elevated angle: 49 identical flush light-wood square tiles arranged in a neat 7 by 7 grid, each tile with a tiny recessed metallic center socket, framed by a clean dark navy blue metal border with silver corner bolts, COMPLETELY EMPTY flat top surface with NO loose orange clips, pegs, or obstacles on the board.",
    "marble": "A single perfect glossy orange marble ball, 40 mm diameter, smooth seamless surface, subtle highlight, resting centered.",
    "ball_start": "An EMPTY mechanical marble starting chute on a compact navy blue base: a brushed aluminum open-top U-shaped cradle trough tilted slightly toward the open right exit so a marble can roll straight out to the right, EMPTY interior with NO marble or ball inside, a small orange release gate lever mounted on the outside side wall, silver bolts.",
    "straight_track": "A straight U-shaped channel track segment: brushed aluminum channel with low side walls, resting on two navy blue metal support brackets with orange clamp straps, silver bolts.",
    "slope_track": "An inclined mechanical marble ramp segment: a completely smooth unobstructed brushed aluminum U-channel sloping downward from left to right, completely open top and open ends, NO bolts, tabs, or obstacles inside the channel floor, supported underneath by two navy blue metal support legs of different heights with orange brackets strictly on the outer sides below the channel, silver bolts.",
    "curved_track": "A 90-degree curved mechanical marble track segment: a solid opaque brushed aluminum U-shaped channel smoothly curving 90 degrees from left to front, completely open top and completely open at both ends, NO transparent acrylic walls, NO straps or bars crossing over the channel, supported from underneath by small navy blue metal feet with orange accent tabs strictly on the outside edges, silver bolts.",
    "bridge": "A two-cell elevated mechanical bridge track: a completely smooth, unobstructed open-top brushed aluminum U-channel deck from left end to right end with low side walls, open at both ends so a marble rolls straight through freely, NO straps or bars crossing over the top of the channel, resting on two navy blue metal end pillar bases with a lower support beam underneath and clear empty space under the bridge, small orange clamp tabs strictly on the outer sides below the rim, silver bolts.",
    "transparent_tube": "A thick-walled hollow frosted pale-silver mechanical tunnel tube segment with a wide open circular bore clearly visible straight through from left end to right end, dark hollow interior clearly open at both ends, bright orange clamp rings around the outside of both ends with silver bolts, resting on two low navy blue cradle feet underneath.",
    "spring_launcher": "A mechanical marble spring launcher module: a brushed aluminum open-top U-shaped channel cradle open at BOTH the back left entry and the front right exit with NO bolts protruding inside the channel floor, tilted slightly upward toward the right, a visible silver steel coil spring mounted underneath the cradle, orange metal side support plates and small external latch lever on the outside, compact navy blue rectangular base with silver bolts.",
    "funnel": "A solid smooth-walled mechanical funnel catcher on an open navy blue tripod frame: a wide seamless brushed-aluminum cone mouth with completely solid unbroken outer walls (NO side windows, NO holes on the side of the cone), smoothly tapering down into a wide open curved elbow pipe pointing horizontally to the right at the bottom, orange clamp ring around the narrow neck, silver bolts, photographed from a slightly elevated three-quarter angle so you see inside the open top of the cone.",
    "fan": "A lateral blower fan module: a navy blue cylindrical housing with a round grill and visible blue rotor blades, an orange conical nozzle pointing sideways, navy blue mounting base with silver bolts.",
    "goal": "An EMPTY wide shallow horseshoe U-shaped green painted metal catcher tray mounted on a flat navy blue metal base plate with silver corner bolts and small outer orange clamp tabs: completely smooth matte painted green interior, EMPTY interior with NO balls, NO spheres, NO objects inside the tray, the entire front left end completely open and flat flush with the floor, and a curved raised green back wall on the right end.",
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