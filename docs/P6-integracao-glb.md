# P6 — Integração dos 12 GLBs e thumbnails no editor Three.js

**Célula `p6-integracao-glb` ✔ concluída em 2026-12-26.**

![Editor com os 12 GLBs e 7 thumbnails no inventário — Tutorial 0](p6-editor-glb.png)

![Desafio 1 carregado com start, funil, goal, grid_board e marble em GLB](p6-challenge1-glb.png)

## Resumo executivo (**VERIFIED**)

- **`fan.glb` reconstruído parametricamente** (`assets/pipeline/build_fan.py`, Blender 5.3.1): **`1.128` tris, `52.7 KB`** (caiu de `6.23 MB`), com `mov_rotor` (6 pás) e `mov_nozzle` (bocal cônico oco apontando `+X`) separados e `nozzle_origin` alinhado em `[0.04, 0.05, 0]`.
- **Tamanho total dos 12 GLBs:** **`38.49 MB`** (redução de ~88% frente aos `~330 MB` iniciais com texturas 4K).
- **12/12 GLBs carregados no editor Three.js** (`src/render/assets.ts` + `src/render/editor.ts`) com cache compartilhado, fallback automático para graybox e física Rapier 100% inalterada (`src/physics/*` e `src/domain/geometry.ts` intactos).
- **7/7 thumbnails no inventário** (`src/ui/editor-dom.ts` + `src/editor.css`): `complete && naturalWidth >= 256` verificados no Chromium.
- **Correção de orientação de `slope_track.glb`:** inspeção visual detectou declive invertido em 180° (`-X maxZ=0.0781` vs `+X maxZ=0.1274`). Corrigido na fonte em `assets/pipeline/blender_to_asset.py` e re-exportado (`-X -> +X`).
- **Iluminação PBR de estúdio:** adicionado `RoomEnvironment` + `PMREMGenerator` em `src/render/editor.ts` (alumínio escovado agora brilhante e legível).

## Verificações executadas (**VERIFIED**)

| Gate / Teste | Resultado |
|---|---|
| `npm run build` | Exit 0 (`508 ms`) |
| `npm run typecheck` | Exit 0 (zero erros) |
| `npm test` | **60/60 passaram** (inclui `L-01` 10× determinístico `solved@354`) |
| `npm run test:browser` | **2/2 E2E Chromium passaram** (`bootstrap.ts` + `editor.ts`, zero erros) |
| `node tests/e2e/p6-benchmark.ts` | `loadedCount: 12`, `thumbsOk: true`, `tutorialSolved: true`, `errors: []`, **`avgFps: 13.8`**, **`p95FrameMs: 166.6 ms`** |
| `node tools/cellmode/cli.mjs check` | Limpo (`1 active · 0 paused · 0 planned · 13 done · 23 log entries`) |

## Adendo — Benchmark em GPU real (VERIFIED, 2026-12-26)

Na sequência da P7, `src/render/editor.ts` passou a solicitar `powerPreference: 'high-performance'` e `tests/e2e/p6-benchmark.ts` foi atualizado para usar ANGLE/D3D11 (`--force_high_performance_gpu`) e incluir cena de estresse com 24 peças placáveis (25 módulos c/ `ball_start`). Na GPU **`ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002820) Direct3D11 vs_5_0 ps_5_0, D3D11)`**:

- **Tutorial 0 (3 peças colocadas):** **`60,0 FPS`** / **`p95 16,8 ms`** (`19` draw calls, `67.960` tris, `solved: true`).
- **Oficina Livre stress (24 peças / 25 módulos):** **`60,0 FPS`** / **`p95 16,7 ms`** (`75` draw calls, `248.832` tris).
- *Nota:* limitado ao vsync de `60 Hz` do Chromium (`rAF`). O baseline original (`13,8 FPS` / `p95 166,6 ms`) permanece válido apenas para CPU SwiftShader (`BENCH_SW=1`).

## Observações honestas e pendências

1. **Benchmark FPS (baseline P6):** o valor `13.8 FPS / p95 166.6 ms` foi medido em **Chromium headless com WebGL por software** (SwiftShader). Com GPU real (RTX 4070 Laptop GPU), atingiu **`60.0 FPS` / `p95 16.7–16.8 ms`** (teto de vsync; ver adendo acima). Desempenho em iGPU/hardware de entrada segue não medido (**UNKNOWN**).
2. **Exposição do tabuleiro com `RoomEnvironment`:** a combinação `RoomEnvironment` (`environmentIntensity = 1.0`) + `HemisphereLight(1.6)` + `DirectionalLight(2.3)` clareou demais a madeira do `grid_board` (tom creme pálido). Ajuste fino de `scene.environmentIntensity` (~`0.35`) e `HemisphereLight` resolve rapidamente.
3. **UI pré-existente estacionada no parking lot:** `#level-select` está vazio (`buildLevelSelect()` não chamado em `src/editor-main.ts`) e `#objective` ainda mostra `"Tutorial 0"` quando aberto via `?level=level_001`.
4. **Tamanho de arquivo:** `src/render/editor.ts` está com `~220` linhas (pouco acima do teto orientativo `~200` do `AGENTS.md`).

## Arquivos criados/alterados

- `assets/pipeline/build_fan.py` (182 linhas, novo) → `public/assets/glb/fan.glb`, `public/assets/thumbnails/fan.png`, `assets/metadata/fan.json`.
- `assets/pipeline/blender_to_asset.py` → correção de orientação 180° de `slope_track`.
- `src/render/assets.ts` (85 linhas, novo) → loader/cache GLTF dos 12 assets com fallback graybox.
- `src/render/editor.ts` → integração GLB + `RoomEnvironment` + descarte seguro de recursos compartilhados.
- `src/editor-main.ts` → expõe `loadedAssets` em `window.__oficina`.
- `src/ui/editor-dom.ts` e `src/editor.css` → thumbnails 44×44 no inventário.
- `tests/e2e/p6-benchmark.ts` (96 linhas, novo) → E2E de importação, thumbnails, equivalência física e FPS.

**Contratos (`specs/`), níveis (`levels/`), física (`src/physics/*`) e geometria (`src/domain/geometry.ts`) inalterados.** Zero uso do `gpu-casa`.
