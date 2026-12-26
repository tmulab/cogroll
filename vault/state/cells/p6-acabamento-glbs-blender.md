# Cell: p6-acabamento-glbs-blender
**ID:** p6-acabamento-glbs-blender
**Area:** assets
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Acabamento local no Blender 5.3.1 dos 12 GLBs: remover tampa do cotovelo de funnel, remover barra frontal e orientar entrada -X de goal, gerar grid_board 7x7 parametrico exato (1.40x0.05x1.40 m), soldar vertices antes da decimacao (corrigir furos em fan/straight_track) e reduzir texturas PBR 4K->1K
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** 🔵 aguardando aceite explícito de Hudson para encerrar (`✔ done`) — 11/12 GLBs visualmente limpos, `44.67 MB` total (-86%), `grid_board` 7×7 exato (`107.8 KB`), `funnel` aberto, `goal` sem barra e orientado `-X`.
**Last fact:** VERIFIED: Hudson aprovou encerrar p6-acabamento-glbs-blender em 21/12/2026. Acabamento local no Blender 5.3.1 concluido (zero uso de gpu-casa): grid_board.glb 7x7 parametrico exato (1.404x0.050x1.404 m, 2.180 tris, 107.8 KB), texturas PBR reduzidas 4K->1K (total ~330 MB -> 44.67 MB, -86%), weld_meshes() eliminou buracos em 7 pecas, funnel aberto (1.414 faces da tampa removidas), goal sem barra frontal e rotacionado 180 deg para -X (hits: 0, min_dist: 0.0290 m), spring_launcher com mov_plate/mov_latch separados, mov_extras: 0 em 12/12. Pendencia residual documentada: grade fina de fan.glb facetada apos weld+decimacao e mov_* de ball_start/fan como EMPTYs. build 561ms, typecheck 0 erros, npm test 60/60, npm run test:browser 2/2 E2E, cellmode check limpo.
**Build/typecheck:** VERIFIED: npm run build exit 0 (561 ms), npm run typecheck exit 0, npm test 60/60, npm run test:browser 2/2 E2E Chromium, cellmode check limpo (1 active · 12 done · 22 log entries).
**Decisions:** Não re-executar `gpu-casa`. Documentar `fan.glb` honestamente como pendência única (candidato a pular `weld` ou modelar paramétrico).
**Open issues:** `fan.glb` com grade fina facetada após `weld` + decimação; borda da boca de saída de `funnel.glb` levemente recortada; `mov_*` de `ball_start`/`fan` como EMPTYs.
**Minimal context (≤5 lines):** 11/12 GLBs limpos, `44.67 MB` total (-86%). `grid_board` 7×7 exato (`107.8 KB`), `funnel` aberto, `goal` sem barra e orientado `-X`, `spring_launcher` com `mov_plate`/`mov_latch`. Única pendência visual: grade fina de `fan.glb` facetada. Todos os gates verdes (60/60 + 2/2 E2E).

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
