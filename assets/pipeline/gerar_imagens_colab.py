#!/usr/bin/env python3
"""Gera as 12 imagens de entrada da P6 via FLUX 3 Klein NO Colab (rodar na sessao).

Este script roda DENTRO da sessao Colab (enviado via `colab exec -f`). Ele replica
fielmente as celulas do notebook tmulab-edtech-nll/docs/colab/flux3-trellis2.ipynb
(instalar ComfyUI, baixar pesos gated do FLUX, subir ComfyUI, gerar imagem), mas le o
HF_TOKEN do AMBIENTE (injetado pela CLI a partir do HUGGING_FACE_KEY do
tmulab-edtech-nll/.env) em vez dos Secrets do navegador. Usa o disco local da VM
(/content/p6) em vez do Drive: o `colab exec` (kernel nao-interativo) nao monta o
Drive de forma confiavel. As saidas sao baixadas depois via `colab download`.

O valor do token NUNCA e impresso. So o bool (presente/ausente) e mostrado.

DISPARO REAL: so com o "sim" do Hudson. Este arquivo e o roteiro executavel.

Uso (no Windows, com as env de CA/encoding da CLI colab):
    $env:HF_TOKEN = (Get-Content <.env> | ... HUGGING_FACE_KEY ...)   # nunca imprimir
    colab exec -f assets/pipeline/gerar_imagens_colab.py -s <sessao>
"""

import datetime
import json
import os
import shutil
import subprocess
import textwrap
import time
import urllib.request

# --- Config (fiel ao notebook flux3-trellis2.ipynb) ---------------------------
# Usa o disco local da VM (/content, efemero) em vez do Drive: o `colab exec`
# (kernel nao-interativo) nao monta o Drive de forma confiavel. Pesos e saidas
# ficam em /content/p6; depois se baixa via `colab download`.
PASTA = "/content/p6"
COMFY = "/content/ComfyUI"
COMFY_TAG = "v0.49.2"
HOST = "http://127.0.0.1:8188"
LOG = "/content/comfy.log"
LARGURA, ALTURA = 1024, 1024
PASSOS = 16
CFG = 1.0
SEMENTE = 12345
SAMPLER = "er_sde"
SCHEDULER = "simple"

# Pesos da IMAGEM (FLUX 3 Klein, ~20,3 GB) — gated por HF_TOKEN.
PESOS_IMAGEM = [
    ("black-forest-labs/flux-3-image-klein-comfy",
     "diffusion_models/flux3-image-klein-bf16.safetensors", "diffusion_models", 11_097_000_000),
    ("black-forest-labs/flux-3-image-klein-comfy",
     "text_encoders/qwen3vl_4b_bf16.safetensors", "text_encoders", 8_000_000_000),
    ("black-forest-labs/flux-3-image-klein-comfy",
     "vae/flux2-vae.safetensors", "vae", 336_000_000),
]

# 12 prompts (corpo da peca) + estilo da referencia artistica (manifest.json).
ESTILO = (
    "Toy mechanical marble-run kit piece, single isolated object centered in frame, "
    "three-quarter view, clean neutral light-gray studio background, soft even lighting, "
    "NO scene, NO text, NO floor clutter. Material style MUST match the reference art: "
    "light wood, navy blue metal, brushed aluminum, transparent acrylic, orange accents, "
    "silver nuts and bolts. Crisp product render, realistic PBR materials."
)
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


def log(msg):
    print("[p6-img] %s" % msg, flush=True)


def montar_pastas():
    MODELOS = os.path.join(PASTA, "modelos")
    ENTRADAS = os.path.join(PASTA, "entradas")
    SAIDAS = os.path.join(PASTA, "saidas")
    for p in (MODELOS, ENTRADAS, SAIDAS):
        os.makedirs(p, exist_ok=True)
    for sub in ("diffusion_models", "text_encoders", "vae", "clip_vision",
                "background_removal", "geometry_estimation"):
        os.makedirs(os.path.join(MODELOS, sub), exist_ok=True)
    log("pastas prontas em %s (disco local da VM)" % PASTA)
    return MODELOS, ENTRADAS, SAIDAS


def token_hf():
    """Le o HF_TOKEN do ambiente (injetado pela CLI). NUNCA imprime o valor."""
    tok = os.environ.get("HF_TOKEN")
    log("HF_TOKEN no ambiente: %s" % bool(tok))
    return tok


def baixar_pesos(token, MODELOS):
    from huggingface_hub import hf_hub_download
    for repo, arquivo, sub, tamanho in PESOS_IMAGEM:
        destino = os.path.join(MODELOS, sub, os.path.basename(arquivo))
        if os.path.exists(destino) and os.path.getsize(destino) > tamanho * 0.97:
            log("ok %s (ja baixado)" % os.path.basename(arquivo))
            continue
        log("baixando %s de %s (~%.2f GB)..." % (arquivo, repo, tamanho / 1e9))
        caminho = hf_hub_download(repo_id=repo, filename=arquivo, token=token,
                                  local_dir=os.path.join(MODELOS, "_tmp"))
        os.replace(caminho, destino)
        log("pronto %s (%.2f GB)" % (os.path.basename(arquivo), os.path.getsize(destino) / 1e9))


def instalar_comfy():
    if not os.path.isdir(COMFY):
        subprocess.run(["git", "clone", "--depth", "1", "--branch", COMFY_TAG,
                        "https://github.com/comfyanonymous/ComfyUI.git", COMFY], check=True)
    import torch
    subprocess.run(["pip", "install", "-q", "-r", os.path.join(COMFY, "requirements.txt")], check=True)
    subprocess.run(["pip", "install", "-q", "trimesh", "huggingface_hub"], check=True)
    log("ComfyUI %s instalado em %s" % (COMFY_TAG, COMFY))


def extra_model_paths(MODELOS):
    YAML = textwrap.dedent(f"""\
        colab_drive:
            base_path: {MODELOS}
            is_default: true
            diffusion_models: diffusion_models
            text_encoders: text_encoders
            clip: text_encoders
            vae: vae
            clip_vision: clip_vision
            background_removal: background_removal
            geometry_estimation: geometry_estimation
        """)
    with open(os.path.join(COMFY, "extra_model_paths.yaml"), "w", encoding="utf-8") as fh:
        fh.write(YAML)
    # Links simbolicos de models/<sub> para o disco local (/content/p6/modelos).
    for sub in ("diffusion_models", "text_encoders", "vae", "clip_vision",
                "background_removal", "geometry_estimation"):
        alvo = os.path.join(COMFY, "models", sub)
        if os.path.islink(alvo):
            continue
        if os.path.isdir(alvo) and any(f.endswith(".safetensors") for f in os.listdir(alvo)):
            continue
        if os.path.isdir(alvo):
            shutil.rmtree(alvo)
        os.symlink(os.path.join(MODELOS, sub), alvo)
    log("extra_model_paths.yaml + links simbolicos prontos")


def subir_comfy():
    def no_ar(timeout=5):
        try:
            with urllib.request.urlopen(HOST + "/system_stats", timeout=timeout) as r:
                return json.load(r)
        except Exception:
            return None
    if no_ar() is None:
        os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"
        with open(LOG, "w") as logfh:
            subprocess.Popen(["python", "main.py", "--listen", "127.0.0.1", "--port", "8188",
                              "--disable-auto-launch"], cwd=COMFY, stdout=logfh, stderr=subprocess.STDOUT)
        log("subindo o ComfyUI...")
        for _ in range(120):
            time.sleep(5)
            if no_ar() is not None:
                break
    stats = no_ar(timeout=10)
    if stats is None:
        log("ComfyUI NAO subiu; fim do log:")
        log(open(LOG).read()[-2000:])
        raise SystemExit("ComfyUI nao subiu")
    dev = stats["devices"][0]
    log("ComfyUI de pe · %s · VRAM livre %.1f GB" % (dev["name"], dev["vram_free"] / 1e9))


def enfileirar(wf):
    data = json.dumps({"prompt": wf}).encode()
    req = urllib.request.Request(HOST + "/prompt", data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)["prompt_id"]


def esperar(prompt_id, timeout=600):
    t0 = time.time()
    while time.time() - t0 < timeout:
        with urllib.request.urlopen(HOST + "/history/" + prompt_id, timeout=30) as r:
            hist = json.load(r)
        if prompt_id in hist:
            return hist[prompt_id], time.time() - t0
        time.sleep(3)
    raise SystemExit("timeout esperando o ComfyUI")


def arquivos_da_saida(hist, exts):
    out = []
    for node_out in hist.get("outputs", {}).values():
        for imgs in node_out.get("images", []) or []:
            if imgs.get("filename", "").endswith(tuple(exts)):
                out.append(imgs["filename"])
    return out


def grafo_flux(prompt, asset_id, semente=SEMENTE):
    return {
        "1": {"class_type": "UNETLoader", "inputs": {"unet_name": "flux3-image-klein-bf16.safetensors", "weight_dtype": "default"}},
        "2": {"class_type": "CLIPLoader", "inputs": {"clip_name": "qwen3vl_4b_bf16.safetensors", "type": "flux3", "device": "default"}},
        "3": {"class_type": "VAELoader", "inputs": {"vae_name": "flux2-vae.safetensors"}},
        "4": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": prompt}},
        "5": {"class_type": "CLIPTextEncode", "inputs": {"clip": ["2", 0], "text": ""}},
        "6": {"class_type": "EmptyFlux2LatentImage", "inputs": {"width": LARGURA, "height": ALTURA, "batch_size": 1}},
        "7": {"class_type": "KSampler", "inputs": {"model": ["1", 0], "positive": ["4", 0], "negative": ["5", 0],
              "latent_image": ["6", 0], "seed": semente, "steps": PASSOS, "cfg": CFG,
              "sampler_name": SAMPLER, "scheduler": SCHEDULER, "denoise": 1.0}},
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["7", 0], "vae": ["3", 0]}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": "p6_%s" % asset_id}},
    }


def main():
    MODELOS, ENTRADAS, SAIDAS = montar_pastas()
    token = token_hf()
    if not token:
        raise SystemExit("HF_TOKEN ausente no ambiente — injete o HUGGING_FACE_KEY via CLI (nao imprima o valor)")
    baixar_pesos(token, MODELOS)
    instalar_comfy()
    extra_model_paths(MODELOS)
    subir_comfy()
    marca = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    geradas = []
    for asset_id, corpo in PROMPTS.items():
        prompt = "%s %s" % (corpo, ESTILO)
        wf = grafo_flux(prompt, asset_id)
        log("gerando %s (%dx%d, semente %d)..." % (asset_id, LARGURA, ALTURA, SEMENTE))
        pid = enfileirar(wf)
        hist, seg = esperar(pid)
        pngs = arquivos_da_saida(hist, (".png",))
        if not pngs:
            log("AVISO: nenhum PNG saiu para %s" % asset_id)
            continue
        origem = os.path.join(COMFY, "output", pngs[0])
        destino = os.path.join(SAIDAS, "%s-p6-%s-%d.png" % (marca, asset_id, SEMENTE))
        shutil.copy2(origem, destino)
        geradas.append((asset_id, destino))
        log("salvo %s (%.1f MB, %.0f s)" % (destino, os.path.getsize(destino) / 1e6, seg))
    log("=== %d/12 imagens geradas ===" % len(geradas))
    for asset_id, caminho in geradas:
        log("  %s -> %s" % (asset_id, caminho))


if __name__ == "__main__":
    main()