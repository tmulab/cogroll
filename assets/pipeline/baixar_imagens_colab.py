#!/usr/bin/env python3
"""Baixa as 12 imagens geradas da sessao Colab para assets/pipeline/inputs/.

Roda DENTRO da sessao Colab (via `colab exec -f`). Copia os PNGs de
/content/p6/saidas/ (p6_<asset_id>-*) e os imprime como base64, um por linha, com o
nome do asset. O script LOCAL (PowerShell) decodifica e grava em
assets/pipeline/inputs/<asset_id>.png.

Alternativa: `colab download /content/p6/saidas/<arquivo> <local> -s <sessao>` por
arquivo. Este script e a via automatica pela CLI (um so exec para as 12).
"""

import base64
import os
import sys

PASTA = "/content/p6"
SAIDAS = os.path.join(PASTA, "saidas")
ASSETS = [
    "grid_board", "marble", "ball_start", "straight_track", "slope_track",
    "curved_track", "bridge", "transparent_tube", "spring_launcher", "funnel",
    "fan", "goal",
]


def log(msg):
    print("[p6-dl] %s" % msg, flush=True)


def main():
    if not os.path.isdir(SAIDAS):
        log("pasta de saidas ausente: %s" % SAIDAS)
        return
    # Pega o PNG mais recente por asset (p6_<asset_id>-*.png).
    for asset_id in ASSETS:
        # Nome real: <timestamp>-p6_<asset_id>-<semente>.png (o prefixo tem data).
        candidatos = [f for f in os.listdir(SAIDAS)
                      if ("p6_%s-" % asset_id) in f and f.endswith(".png")]
        if not candidatos:
            log("AVISO: nenhuma imagem para %s" % asset_id)
            continue
        mais_novo = max(candidatos, key=lambda f: os.path.getmtime(os.path.join(SAIDAS, f)))
        caminho = os.path.join(SAIDAS, mais_novo)
        with open(caminho, "rb") as fh:
            dados = base64.b64encode(fh.read()).decode("ascii")
        # Marca explicita para o lado local parsear: P6IMG <asset_id> <base64>
        print("P6IMG %s %s" % (asset_id, dados), flush=True)
        log("%s -> %s (%.1f KB)" % (asset_id, mais_novo, os.path.getsize(caminho) / 1e3))


if __name__ == "__main__":
    main()