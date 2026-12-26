# P6 — Revisão dos 12 GLBs via ComfyUI (`gpu-casa`) + Blender 5.3.1

**Célula `p6-revisao-glbs-gpu-casa` 🔵 ativa, aguardando decisão/aceite de Hudson.**

## Resumo executivo

- **`gpu-casa` usado com trava real e devolvido no padrão:** reserva `v-22-1797886839` (`gpus: [0,1]`, `modo: comfy`, owner `whizzball/p6-revisao`), renovada durante o lote e **liberada** (`ativas: []`, `restam: 0`). Servidor restaurado para **`modo-llm`** (`:8310` ativo, `GPU0 11.1/15.9 GB`, `GPU1 11.4/15.9 GB`).
- **Backups preservados (não destrutivo):** `assets/pipeline/inputs_v1/` (12 PNGs v1) e `assets/pipeline/glb_v1/` (12 GLBs v1).
- **9 imagens FLUX 3 Klein regeradas** (4m9s, 24–36 s cada) + re-rolls de `funnel` (30 s) e `goal` (2× 26 s).
- **9 GLBs TRELLIS.2 regerados** (`upsample 1024 / estrutura 32 / remesh 768 / normal 4096 / ao 2048`), 0 erros.
- **`assets/pipeline/blender_to_asset.py` corrigido:**
  1. Preserva texturas PBR embutidas do TRELLIS.2 (`TEX_IMAGE` check).
  2. Corrige bug de eixo do `FOOTPRINT` (Y-up → Z-up) e rotaciona peças lineares `+90°` em Z quando o eixo longo estava em Y.
  3. Evita fragmentação `mov_extra_*` em malhas monolíticas (cria EMPTYs `mov_*` quando ilhas soltas > `len(mov)+2`).
  4. Auto-enquadra câmera e luzes do thumbnail ao bounding box real.
- **Todos os 12 GLBs re-exportados**, `pbr_images: 3` em 12/12 e `mov_extras: 0` em 12/12.

## Tabela verificada dos 12 GLBs (`public/assets/glb/*.glb` — **VERIFIED**)

| Asset | v2 GPU (s / VRAM0 MiB) | Dim Y-up (m) | Tris | Meshes / Nodes / `mov_extra` | PBR | GLB (MB) | `clearance` BVH (min / hits) | Inspeção visual (thumbnail) |
|---|---|---|---:|---|---:|---:|---|---|
| `marble` | v1 (AMD) | `0.0395×0.04×0.0395` | 3.999 | 1 / 2 / 0 | 3 | 16.6 | — | ✅ OK, esfera PBR limpa |
| `bridge` | 102.0 s / 12.127 | `0.3449×0.1213×0.1158` | 4.000 | 1 / 4 / 0 | 3 | 24.3 | `0.0007 m` / 3* | ✅ Canaleta **aberta**, sem barras transversais! |
| `curved_track` | 157.9 s / 13.863 | `0.1998×0.0464×0.1984` | 4.000 | 1 / 4 / 0 | 3 | 31.7 | `0.0056 m` / 0 | ✅ Curva 90° contínua e aberta (artefatos leves externos) |
| `slope_track` | 94.1 s / 15.015 | `0.2002×0.1277×0.0916` | 4.000 | 1 / 4 / 0 | 3 | 24.2 | `0.0001 m` / 2* | ✅ Rampa totalmente aberta e lisa |
| `ball_start` | 213.6 s / 15.143 | `0.2021×0.1168×0.1287` | 12.000 | 1 / 5 / 0 | 3 | 28.9 | `0.0200 m` / 0 | ✅ Calha vazia e saída aberta (sem esfera fundida) |
| `transparent_tube` | 170.1 s / 15.239 | `0.1827×0.0901×0.0926` | 4.000 | 1 / 4 / 0 | 3 | 26.6 | `0.0286 m` / 0 | ✅ Tubo oco de ponta a ponta (raio livre > 20 mm) |
| `spring_launcher` | 585.4 s / 14.759 | `0.1843×0.1407×0.1528` | 11.999 | 1 / 8 / 0 | 3 | 36.7 | `0.0003 m` / 4* | ✅ Canaleta aberta nas 2 pontas + mola helicoidal |
| `funnel` | 236.3 s / 15.207 | `0.2002×0.2159×0.1983` | 12.000 | 1 / 4 / 0 | 3 | 26.3 | `0.0050 m` / 2 | ⚠️ Cone perfeito, **mas há uma tampa/disco na saída do cotovelo** |
| `goal` | 169.1 s / 14.375 | `0.2016×0.0717×0.1253` | 3.999 | 1 / 4 / 0 | 3 | 23.0 | `0.0044 m` / 0 | ⚠️ Aberta, **mas manteve barra fina frontal** + ruído no piso |
| `straight_track` | v1 (AMD) | `0.1996×0.0807×0.0620` | 3.998 | 1 / 4 / 0 | 3 | 26.6 | `0.0038 m` / 0 | ⚠️ Canaleta aberta, artefatos de decimação nas paredes |
| `fan` | v1 (AMD) | `0.0906×0.1203×0.1203` | 11.998 | 1 / 5 / 0 | 3 | 47.1 | — | ⚠️ Carcaça/grade muito perfuradas pela decimação |
| `grid_board` | 209.8 s / 15.207 | `0.4036×0.0520×0.4062` | 3.998 | 1 / 2 / 0 | 3 | 27.7 | — | ⚠️ **8×8** (não 7×7), clampado em `0.40 m` em vez de `1.40 m` e furos com ruído de decimação |

*\*`centerline_ray_hits` em `bridge`/`slope_track`/`spring_launcher` reflete o raio sintético de teste cruzando o piso real inclinado/elevado da malha TRELLIS.2, não uma barra superior — confirmado visualmente nos thumbnails.*

## Pendências honestas (próxima iteração / decisão de Hudson)

1. **`funnel.glb`:** remover no Blender a tampa/disco na boca de saída direita do cotovelo.
2. **`goal.glb`:** remover no Blender a fina barra verde frontal transversal (e suavizar piso).
3. **`grid_board.glb`:** gerar grade 7×7 exata de `1.40×0.05×1.40 m` (idealmente paramétrica) — o TRELLIS.2 gerou 8×8 e o `min()` de escala encolheu para `0.40 m`.
4. **Decimação/peso dos GLBs:** texturas 4096×4096 embutidas geram `16.6–47.1 MB` por arquivo; `docs/03` sugere `512–1024 px` para web. Malhas finas (`fan`, `straight_track`, `grid_board`) sofrem furos na decimação de 700K–1.5M para 4K–12K tris.
5. **Partes móveis `mov_*`:** ainda são EMPTYs placeholders nos 3 mecanismos (`ball_start`: 7.433 ilhas, `spring_launcher`: 5.248 ilhas, `fan`: 11.945 ilhas); segmentação/rigging manual pendente.

## Gates do projeto (VERIFIED)

- `npm run build`: exit 0 (`461 ms`)
- `npm run typecheck`: exit 0
- `npm test`: **60/60 passaram**
- `node tools/cellmode/cli.mjs check`: limpo (`1 active · 0 paused · 0 planned · 11 done · 21 log entries`)
- `gpu status`: `gpu-casa trava ok · GPU0 11.1/15.9 GPU1 11.4/15.9 · ativas 0`

---

## v2.1 — Acabamento local no Blender 5.3.1 (`p6-acabamento-glbs-blender` — **VERIFIED**)

Executado 100% localmente no Blender 5.3.1 (zero uso do `gpu-casa`). Melhorias aplicadas em `assets/pipeline/blender_to_asset.py` e `assets/pipeline/build_grid_board.py`:
- **`weld_meshes()`** (`remove_doubles` `dist=1e-4`) antes de decimar — eliminou os buracos de `straight_track`, `bridge`, `slope_track`, `curved_track`, `ball_start`, `spring_launcher` e `goal`.
- **Cirurgia `funnel.glb`:** removidas `1.414` faces da tampa circular do cotovelo (`x > 0.079, z < 0.072`); saída direita agora **aberta** (visível internamente no thumbnail).
- **Cirurgia `goal.glb`:** removidas `195` faces da barra frontal transversal e rotacionado `180°` em Z para que a entrada aberta aponte para **`-X` (`port_in_w`)**; `centerline_ray_hits: 0`, `min_dist_m: 0.0290 m`.
- **`grid_board.glb` paramétrico 7×7 (`build_grid_board.py`):** exato `1.404 × 0.050 × 1.404 m` (Y-up), 49 tiles de madeira `#D6B183` com soquetes de alumínio `#BFC6C8` e moldura `#263B55`, `2.180` tris, **`107.8 KB`**.
- **Texturas PBR `4K → 1K` (`downscale_textures(1024)`):** total caiu de `~330 MB` para **`44.67 MB`** (**~86% menor**), mantendo `pbr_images: 3` nos 11 assets TRELLIS.2.

| Asset | Antes (v2 4K) | Depois (v2.1 1K) | Dim Y-up (m) | Tris | Status visual |
|---|---:|---:|---|---:|---|
| `grid_board` | 27.7 MB (`0.40 m`, 8×8) | **0.11 MB (107.8 KB)** | `1.404×0.050×1.404` | 2.180 | ✅ 7×7 exato, PBR limpo |
| `marble` | 16.6 MB | **2.13 MB** | `0.0394×0.0400×0.0394` | 3.998 | ✅ OK |
| `ball_start` | 28.9 MB | **4.54 MB** | `0.2000×0.1156×0.1290` | 11.999 | ✅ Vazia e saída aberta |
| `straight_track` | 26.6 MB (buracos) | **3.81 MB** | `0.2003×0.0809×0.0621` | 3.998 | ✅ Paredes sólidas e lisas |
| `slope_track` | 24.2 MB | **3.55 MB** | `0.2000×0.1273×0.0916` | 4.000 | ✅ Aberta e lisa |
| `curved_track` | 31.7 MB | **4.32 MB** | `0.2004×0.0462×0.1984` | 3.999 | ✅ Curva 90° contínua |
| `bridge` | 24.3 MB | **3.84 MB** | `0.3432×0.1200×0.1157` | 4.000 | ✅ Aberta, zero barras, sem buracos |
| `transparent_tube` | 26.6 MB | **3.67 MB** | `0.1814×0.0900×0.0927` | 4.000 | ✅ Oco (`min_dist: 0.0287 m`) |
| `spring_launcher` | 36.7 MB | **5.32 MB** | `0.1835×0.1399×0.1527` | 11.998 | ✅ Aberta + mola (`mov_plate`, `mov_latch` separados) |
| `funnel` | 26.3 MB (tampa) | **3.72 MB** | `0.1977×0.2147×0.1978` | ~10.586 | ✅ Saída direita **aberta** (borda levemente recortada) |
| `goal` | 23.0 MB (barra) | **3.42 MB** | `0.1999×0.0714×0.1246` | 3.805 | ✅ Sem barra frontal, entrada `-X` (`hits: 0`) |
| `fan` | 47.1 MB (furos) | **6.23 MB** | `0.0874×0.1156×0.1022` | 14.506 | ⚠️ `weld` facetou a grade fina — candidato a pular `weld` ou refazer paramétrico |

### Pendência residual única
- **`fan.glb`:** a grade fina de arame ficou facetada/blocada após `weld_meshes` + `DECIMATE` (de 1.5M para 14.5K tris). Também os nós móveis `mov_*` de `ball_start` e `fan` seguem como EMPTYs placeholders. (Os outros **11/12 assets** estão visualmente limpos e prontos.)

### Gates v2.1 (**VERIFIED**)
- `npm run build`: exit 0 (`561 ms`)
- `npm run typecheck`: exit 0
- `npm test`: **60/60 passaram**
- `npm run test:browser`: **2/2 E2E Chromium passaram**
- `node tools/cellmode/cli.mjs check`: limpo (`1 active · 0 paused · 0 planned · 12 done · 22 log entries`)
