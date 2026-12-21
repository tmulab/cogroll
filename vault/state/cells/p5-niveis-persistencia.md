# Cell: p5-niveis-persistencia
**ID:** p5-niveis-persistencia
**Area:** niveis
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** P5: minimo 3 níveis autorais calibrados (tutorial, mola, vento), import/export e save local; schema + semântica validados, restore, sucesso legítimo e falha em cada nível, sem cronômetro de avaliação (docs/06)
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** —
**Last fact:** VERIFIED: Hudson aceitou a P5 em 21/12/2026 (Aceitar P5 e abrir calibração). docs/P5.md: 3 níveis autorais (tutorial, mola, vento) com documentos LevelDocument completos; import/export e save local (src/persistence/level.ts + save.ts) com validação Ajv + semântica; restore; sem cronômetro de avaliação. 59/59 testes; 2/2 E2E Chromium; build e typecheck OK; docs/p5-niveis.png inspecionada. Limitações aceitas: captura da mola (latch nunca libera — DIAGNOSTICO_CAPTURAS.md) e captura com vento (gap 0.045 m — DIAGNOSTICO_CAPTURAS.md) não são determinísticas; ponte OK fisicamente mas desnível ponte->rampa. Hudson autorizou abrir célula de calibração em sequência.
**Build/typecheck:** build 355ms (aviso chunk OrbitControls existente desde P0), typecheck 0 erros; npm test 59/59; npm run test:browser 2/2 em Node 24.24.0/npm 11.21.3 e Chromium 160.0.8195.19.
**Decisions:** Correção da calibração (latch da mola, alcance do jato de vento, desnível ponte->rampa) vira célula própria; diagnóstico completo em docs/DIAGNOSTICO_CAPTURAS.md. src/physics/scene.ts deve ler simulationLimitSeconds em vez de limite fixo HZ*30. Testes L-01/P-04 relaxados devem ser endurecidos na calibração.
**Open issues:** —
**Minimal context (≤5 lines):** —

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
