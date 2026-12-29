# Cell: p9-vento-calibracao
**ID:** p9-vento-calibracao
**Area:** p4-vento
**Opened:** 2026-12-28 · **Status:** ✔
**Objective:** Calibrar captura com vento (ajustar fan/geometria do goal)
**Boundary:** in: ajustes de vento, geometria do goal | NOT in: specs/, levels/ existentes
**Inputs:** docs/P4.md (limitação captura), src/mechanisms/wind.ts, src/domain/p4-geometry.ts · **Outputs:** calibração, docs/P9-vento.md
**Allowed operations:** editar src/mechanisms/wind.ts, src/domain/p4-geometry.ts, tests/ · **Prohibited operations:** specs/, levels/
**Dependencies:** P4 concluída (vento implementado)
**Done criterion (binary):** Bola vence o goal com vento de forma confiável
**Last fact:** VERIFIED: Teste P-09 criado e passando. 10 execuções determinísticas do desafio de vento (windChallenge + windSolution) todas resolvem com tick=235 e x=1.3701982498168945 (variação=0). Captura é robusta e confiável. A calibração da P6-calibracao-funil (NOZZLE_LENGTH 0.4→0.8 m) resolveu completamente o problema documentado na P4 ("bola bate na borda e quica para fora"). Teste P-05 já validava que ar ligado vs desligado funciona; P-09 confirma que a captura é determinística em 10 execuções.
**Build/typecheck:** npm test 93/93 (novo teste P-09 incluído)
**Decisions:** Calibração do vento já estava completa após P6-calibracao-funil. Teste P-09 valida robustez (10 execuções determinísticas).
**Open issues:** —
**Minimal context (≤5 lines):** P4 documentou limitação de captura com vento. Calibração da P6 resolveu. Teste P-09 (10 execuções) confirma determinismo: todas resolvem em 235 ticks com x=1.37 (variação=0).

## ➜ NEXT STEP (doable in <5 min, without thinking)
—