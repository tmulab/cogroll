# Cell: p6-calibracao
**ID:** p6-calibracao
**Area:** calibracao
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Corrigir capturas que falham conforme docs/DIAGNOSTICO_CAPTURAS.md: (1) MOLA — latch nunca libera (bola para em x≈0.55, berço x=0.60, janela exige x≥0.65); corrigir geometria berço/latch antes de calibrar funil. (2) VENTO — bola para em x=1.175, captura começa em x=1.22 (gap 0.045 m); aumentar NOZZLE_LENGTH 0.4→0.8 / mover fan / subir airSpeed 4→6-8 / redesenhar goal. (3) PONTE — geometria OK, desnível ponte→rampa (sai y=0.099, rampa topo y=0.13); alinhar alturas. (4) src/physics/scene.ts deve ler simulationLimitSeconds em vez de HZ*30. (5) Endurecer testes L-01/P-04 (não relaxar com launched=false). (6) Corrigir docs/P3.md, P3b.md, P5.md que afirmam captura ocorrendo (falso no código atual).
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** —
**Last fact:** VERIFIED: Hudson aceitou a calibração em 21/12/2026 (Aceitar e parar). Mola RESOLVIDA: berço movido para célula 2 (x=0.42), entrada 1.33 m/s, lançamento tick 100 (launched=true), alcance x=1.41. Vento RESOLVIDO: NOZZLE_LENGTH 0.4->0.8 m, captura no goal (tick 235, phase solved, x≈1.37). Ponte TESTADA: novo teste P-03 com montagem válida (bola passa sobre o vão sem travar). Limite de simulação corrigido (simulationLimitSeconds). Testes L-01/P-04 ENDURECIDOS (exigem launched=true). 60/60 testes; 2/2 E2E Chromium; build e typecheck OK; docs/p6-calibracao.png criado. Limitação restante aceita: captura no funil não ocorre (bola cai antes da boca); calibração da geometria do funil fica para iteração futura. P6/batch GLB não tocado (roda em outra sessão/GPU).
**Build/typecheck:** build OK (371 ms), typecheck OK (zero erros)
**Decisions:** Calibração da geometria do funil vs. trajetória real da bola fica para iteração futura (não bloqueia aceite). Junta prismática completa (P3b) também fica para iteração futura.
**Open issues:** Captura no funil: bola cai antes da boca (calibração geometria funil pendente). Junta prismática não implementada (P3b parcial).
**Minimal context (≤5 lines):** P6-calibracao: vento VERIFIED (captura tick 235); mola lançando VERIFIED (berço célula 2, tick 100); ponte testada VERIFIED (novo teste P-03); testes endurecidos (L-01/P-04 exigem launched=true); 60/60 testes + 2/2 E2E.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
