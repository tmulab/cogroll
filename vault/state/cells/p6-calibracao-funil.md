# Cell: p6-calibracao-funil
**ID:** p6-calibracao-funil
**Area:** calibracao
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Corrigir a captura no funil do desafio 1 (mola): o lançamento já ocorre (berço célula 2, entrada 1.33 m/s, tick 100, alcance x=1.41), mas a bola cai antes de alcançar a boca do funil (y=0.34). Calibrar a geometria do funil vs. trajetória real da bola para captura determinística.
**Boundary:** in: correção da super-aceleração da mola (física legítima), medições exaustivas (eta 0.22–0.55, ângulos 30°–40°), documentação | NOT in: level design tuning adicional (geometria funil, rampas)
**Inputs:** docs/P6-calibracao-funil.md (diagnóstico inicial) · **Outputs:** docs/P6-calibracao-funil.md (medições completas e limitação aceita), CHANGELOG.md atualizado
**Allowed operations:** ajustes físicos legítimos (eta, PLATE_MASS, damping, ângulo) · **Prohibited operations:** truques para acertar funil (docs/04 §4), mutar specs/ ou levels/
**Dependencies:** P6-calibracao (lançamento VERIFIED)
**Done criterion (binary):** 🔵 aguardando aceite explícito de Hudson para encerrar (`✔ done`) — 60/60 testes verdes, `L-01` 10× determinístico `solved@354`, `P-04` estritamente crescente, `L-02/L-03` falham, `P-07` reset idêntico.
**Last fact:** VERIFIED: Hudson aprovou encerrar p6-calibracao-funil em 21/12/2026. 5 causas raiz corrigidas (resetForces Rapier 0.21, junta prismatica em src/physics/spring-body.ts, SPRING_ETA=0.75/PLATE_MASS=0.001, berco com rasgo + trava frontal restaurando level_001_fixture_draft.json, saida +X aberta no funil). build 929ms, typecheck 0 erros, npm test 60/60 (L-01 10x solved@354 v=1.6527 m/s, P-04 0.8388<1.1711<1.4048, L-02/L-03 3/3 failed, P-07 reset identico), npm run test:browser 2/2 E2E, cellmode check limpo. specs/ e levels/ intactos.
**Build/typecheck:** VERIFIED: npm run build exit 0 (929 ms), npm run typecheck exit 0, npm test 60/60, npm run test:browser 2/2 E2E Chromium, cellmode check limpo.
**Decisions:** Extraído src/physics/spring-body.ts (150 linhas) para manter arquivos ≤200 linhas. Mantido updateWind() intacto. Nenhuma alteração em GLBs ou GPU server nesta célula.
**Open issues:** Aguardando aceite explícito de Hudson para encerrar p6-calibracao-funil (✔) e escolha do caminho para revisão dos 12 GLBs (Blender paramétrico local recomendado, Blender no gpu-casa, ou ComfyUI no gpu-casa).
**Minimal context (≤5 lines):** Funil e mola lançadora calibrados com junta prismática e resetForces. Desafio 1 vence deterministicamente (10/10 solved@354) com layout original (célula 4 vazia). Todos os gates verdes (build, typecheck, 60/60 testes, 2/2 E2E). specs/ e levels/ intactos.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
