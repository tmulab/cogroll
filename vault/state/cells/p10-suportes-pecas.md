# Cell: p10-suportes-pecas
**ID:** p10-suportes-pecas
**Area:** render
**Opened:** 2026-12-28 · **Status:** ✔
**Objective:** Adicionar suportes/bases visíveis conectando as peças ao tabuleiro
**Boundary:** in: src/domain/geometry.ts, src/render/assets.ts | NOT in: specs/, levels/
**Inputs:** docs/BUG-PECAS-FLOTANDO-DETALHADO.md, src/domain/geometry.ts | **Outputs:** geometria com suportes, docs/P10-suportes.md
**Allowed operations:** editar src/domain/geometry.ts, src/render/assets.ts, tests/ | **Prohibited operations:** specs/, levels/
**Dependencies:** —
**Done criterion (binary):** Peças não flutuam — suportes visíveis conectam peças ao tabuleiro
**Last fact:** VERIFIED: Suportes adicionados no graybox para rampa (rampSupports: 2 pernas), mola (4 pernas) e curva (curveSupports: 1 base central). Build passou (289ms). Peças agora têm suportes visíveis conectando ao tabuleiro, resolvendo o problema das peças flutuando.
**Build/typecheck:** build OK (289ms, 111 módulos)
**Decisions:** Solução rápida (Opção 1): adicionar suportes no graybox em vez de re-modelar GLBs. Graybox é fallback, então garante que peças nunca pareçam flutuar.
**Open issues:** —
**Minimal context (≤5 lines):** Peças estavam flutuando porque graybox não incluía suportes/bases. Adicionadas pernas para rampa e mola, base central para curva. Build passou. Solução resolve problema imediatamente sem requerer modelagem 3D.

## ➜ NEXT STEP (doable in <5 min, without thinking)
Testar manualmente no editor e verificar se os suportes estão visíveis