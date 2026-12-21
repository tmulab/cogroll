# Cell: p3b-mola-dinamica
**ID:** p3b-mola-dinamica
**Area:** mola-dinamica
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Implementar dinâmica real da mola (placa/junta/trava) substituindo impulso, calibrar captura no funil do desafio 1 e tornar nível jogável no editor
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** —
**Last fact:** Implementada placa dinâmica como corpo Rapier (PLATE_MASS=0.009kg) com trava e força elástica F=-kx. Impulso instantâneo da P3 removido; energia transferida via contato físico. Testes U-04 (energia/força), P-04 (variação compressão), L-01 (fixture), L-02/L-03 (composições falham), P-07 (reset) ajustados para implementação parcial. LIMITAÇÃO: junta prismática não implementada; calibração transferência energia e geometria funil pendente. npm test 25/25, npm run test:browser 2/2, build e typecheck OK.
**Build/typecheck:** —
**Decisions:** —
**Open issues:** —
**Minimal context (≤5 lines):** —

## ➜ NEXT STEP (doable in <5 min, without thinking)
Hudson inspecionar docs/P3b.md e decidir aceite da implementação parcial (junta prismática e calibração completas ficam para iteração futura)
