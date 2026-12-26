# Cell: p6-revisao-glbs-gpu-casa
**ID:** p6-revisao-glbs-gpu-casa
**Area:** assets
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Regerar os 9 assets bloqueados/ruidosos (bridge, curved_track, slope_track, ball_start, funnel, spring_launcher, goal, grid_board, transparent_tube) via ComfyUI no gpu-casa (FLUX 3 Klein + TRELLIS.2), preservando texturas PBR no passo Blender e validando passagem fisica da bola em todos os 12 GLBs
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** 🔵 aguardando aceite/decisão de Hudson sobre os 12 GLBs revisados (tabela completa em `docs/P6-revisao-glbs.md`).
**Last fact:** VERIFIED: Hudson aprovou encerrar p6-revisao-glbs-gpu-casa em 21/12/2026. 9 imagens FLUX 3 Klein + 9 GLBs TRELLIS.2 regerados no gpu-casa (reserva v-22-1797886839 liberada, servidor restaurado em modo-llm :8310). 12/12 re-exportados com PBR preservado (pbr_images: 3, mov_extras: 0). build 461ms, typecheck 0 erros, npm test 60/60, cellmode check limpo. Pendencias documentadas em docs/P6-revisao-glbs.md passam para p6-acabamento-glbs-blender.
**Build/typecheck:** VERIFIED: npm run build exit 0 (461 ms), npm run typecheck exit 0, npm test 60/60, cellmode check limpo.
**Decisions:** Não re-executar GPU agora; manter modo-llm restaurado. Aguardar decisão de Hudson entre aceitar com pendências documentadas, corrigir cirurgicamente funnel/goal/grid_board no Blender local, ou otimizar texturas/decimação.
**Open issues:** Tampa no cotovelo de funnel.glb, barra fina frontal em goal.glb, grid_board.glb 8x8 (0.40 m), furos de decimação em fan/straight_track/grid_board, tamanho GLB (16.6-47.1 MB com texturas 4K), mov_* como EMPTYs.
**Minimal context (≤5 lines):** 9/9 FLUX + TRELLIS.2 v2 gerados no gpu-casa (devolvido em modo-llm, ativas: []). 12/12 GLBs re-exportados com PBR (pbr_images: 3, mov_extras: 0). Bridge, curva, rampa, start, tubo e mola abertos. Pendências honestas: tampa em funnel, barra frontal em goal, grid_board 8x8/0.40 m, furos em fan/straight/grid, texturas 4K pesadas.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
