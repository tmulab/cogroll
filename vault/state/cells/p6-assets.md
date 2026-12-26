# Cell: p6-assets
**ID:** p6-assets
**Area:** assets
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** P6: 12 familias GLB/visuais (grid_board, marble, ball_start, straight_track, slope_track, curved_track, bridge, transparent_tube, spring_launcher, funnel, fan, goal) com materiais fixos, thumbnails e equivalencia fisica; batch TRELLIS.2 preparado (amd-r9700 -> colab L4), disparo so com sim do Hudson
**Boundary:** in: assets/pipeline/, docs/P6.md, CHANGELOG.md, vault/state/ | NOT in: specs/, levels/, src/, tests/, nenhum servidor remoto (gpu-casa/amd-r9700/colab), gpu reservar, gasto de credito
**Inputs:** specs/asset_catalog.json, docs/03_ASSETS_3D.md, docs/04_FISICA.md, docs/06_PLANO_IMPLEMENTACAO.md, references/arte_referencia_principal.png, tmulab GPU/AMD/Colab docs · **Outputs:** assets/pipeline/manifest.json, assets/pipeline/blender_to_asset.py, docs/P6.md
**Allowed operations:** preparacao local (arquivos/docs) · **Prohibited operations:** disparar batch, conectar servidor, gastar credito, marcar celula ✔
**Dependencies:** Hudson dar o "sim" para disparar o batch; credencial do gerador de imagens (para as 12 entradas)
**Done criterion (binary):** lote preparado (manifesto + script Blender + roteiro P6) e celula atualizada; disparo pendente de sim do Hudson
**Last fact:** VERIFIED: Hudson aceitou a P6 (assets) em 21/12/2026 (Aceitar P6 e parar). Passo Blender CLI headless concluído: 12/12 GLBs jogáveis em public/assets/glb/, 12/12 thumbnails em public/assets/thumbnails/, 12/12 metadados JSON em assets/metadata/ (portas, marcadores, mov_*, materiais, budget, Z-up→Y-up verificados). Limitações pendentes aceitas: equivalência física/benchmark depende de teste em game engine (docs/03); separate_moving_parts usa LOOSE (malha orgânica única; mov_* podem não ser objetos distintos); colisores col_* não gerados (prescritos por metadados); materiais por região são heurística. P7 não iniciada.
**Build/typecheck:** — (celula de assets; sem build de codigo)
**Decisions:** P6 aceita com limitações documentadas. Equivalência física/benchmark e refinamento de mov_*/colisores/materiais ficam para iteração futura. P7 (oficina livre e acabamento) não iniciada nesta sessão.
**Open issues:** 12 imagens de entrada GERADAS (12/12) e em assets/pipeline/inputs/<asset_id>.png. Gerador local segue invalido ("Invalid credential") — via remota (Colab L4) funcionou. notebook-4070 LIVRE/pronta (parada = estado normal; liga sob demanda por modos-4070\) — alternativa de rascunho 3D. blender_to_asset.py ~237 linhas (acima do teto ~200, corpo denso sem dead code); mov_* e materiais por regiao sao heuristica (refinar na execucao); colisoes/equivalencia fisica/benchmark dependem da execucao + teste em game engine.
**Minimal context (≤5 lines):** 12/12 imagens geradas (Colab L4, FLUX) e baixadas. Stop conferido (Active assignments: 0, gasto real 0,28 unidades). Batch GLB NAO disparado (segundo sim do Hudson pendente). gpu-casa fora; notebook-4070 livre/pronta.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
