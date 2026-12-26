# Cell: p6-integracao-glb
**ID:** p6-integracao-glb
**Area:** render
**Opened:** 2026-12-26 · **Status:** ✔
**Objective:** Corrigir fan.glb parametricamente no Blender 5.3.1 (com mov_rotor e mov_nozzle separados), integrar os 12 GLBs e thumbnails no editor Three.js mantendo a fisica Rapier autoritativa, e medir equivalencia fisica + benchmark FPS no Chromium
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** 🔵 aguardando aceite explícito de Hudson para encerrar (`✔ done`) — `fan.glb` paramétrico limpo, 12/12 GLBs e 7/7 thumbnails integrados no editor, `slope_track` corrigido, `RoomEnvironment` ativo e todos os gates verdes.
**Last fact:** VERIFIED: Hudson aprovou encerrar p6-integracao-glb em 26/12/2026. fan.glb parametrico (1.128 tris, 52.7 KB, mov_rotor+mov_nozzle separados); total 12 GLBs 38.49 MB (-88%); slope_track.glb rotacionado 180 deg em Z; 12/12 GLBs e 7/7 thumbnails integrados no editor Three.js (src/render/assets.ts, editor.ts com RoomEnvironment, editor-dom.ts, editor.css). Gates: build 508ms, typecheck 0 erros, npm test 60/60, npm run test:browser 2/2 E2E, p6-benchmark.ts (loadedCount 12, thumbsOk true, tutorialSolved true, avgFps 13.8 / p95 166.6ms em WebGL software, errors []). Ressalvas registradas: benchmark em GPU real pendente (UNKNOWN), ajuste fino environmentIntensity (~0.35), bug #level-select/#objective no parking lot. Fisica, specs/ e levels/ intactos.
**Build/typecheck:** VERIFIED: npm run build exit 0 (508 ms), npm run typecheck exit 0, npm test 60/60, npm run test:browser 2/2 E2E, p6-benchmark.ts OK, cellmode check limpo.
**Decisions:** Estacionado bug pré-existente de `#level-select`/`#objective` no parking lot para manter escopo da célula. Reportado honestamente FPS headless por software (13.8 FPS) e superexposição leve da madeira com `RoomEnvironment` (`environmentIntensity = 1.0`).
**Open issues:** Benchmark em desktop com GPU real (meta 30/60 FPS); ajuste fino de `scene.environmentIntensity` (~0.35) para madeira do `grid_board`; `#level-select` vazio/`#objective` em URL param (parking lot); `src/render/editor.ts` com ~220 linhas.
**Minimal context (≤5 lines):** 12/12 GLBs (`38.49 MB`) e 7/7 thumbnails integrados no editor Three.js com `RoomEnvironment` e fallback graybox. `fan.glb` paramétrico (`52.7 KB`) e `slope_track.glb` corrigido 180°. Gates verdes (`60/60`, `2/2 E2E`, `p6-benchmark.ts` `tutorialSolved: true`, `13.8 FPS` software). Física intacta.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
