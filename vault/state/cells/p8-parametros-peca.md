# Cell: p8-parametros-peca
**ID:** p8-parametros-peca
**Area:** editor
**Opened:** 2026-12-28 · **Status:** ✔
**Operation:** p8-editor-avancado
**Base commit:** 7bfbb7ed029563ee8e9e2565c7338dcb1f32b07b
**Objective:** Hudson seleciona uma peça mola ou soprador, ajusta parâmetros dentro das faixas, executa e a simulação reflete os novos valores; parâmetros sobrevivem a reload e export/import; parâmetros travados pelo nível ficam somente leitura
**Boundary:** in: UI de edição de parâmetros por peça no editor: spring_launcher (springK 5-45 N/m, compression 0.01-0.04 m, angleDeg 15-60) e fan (airSpeed 0-8 m/s, nozzleYawOffsetDeg +/-45), nos modos normal e autoria; parâmetros travados por rules.parameterLocks somente leitura; parâmetros persistem com a peça (export/import + reload); física consome piece.params existente (springParams/fanParams) sem alteração | NOT in: mudanças em física; novos parâmetros ou mecanismos; prova de solução ou fixtures; mutar specs/, levels/ ou src/levels/; GPU ou custo
**Inputs:** piece.params + spring.ts/wind.ts (faixas/defaults) + rules.parameterLocks · **Outputs:** painel de parâmetros no editor + specs em src/domain/params.ts + correção do boot restore
**Allowed operations:** editar src/, tests/, editor.html, docs/, vault/state/ · **Prohibited operations:** mudar física/mecanismos; novos parâmetros; prova de solução; mutar specs/, levels/, src/levels/
**Dependencies:** célula p8-autoria-niveis (✔ — autoria restaura params via enterAuthoring)
**Done criterion (binary):** Hudson seleciona mola/soprador, ajusta params dentro da faixa, executa e a física reflete; params sobrevivem a reload e export/import; travados read-only — com gates verdes e docs/P8-parametros-peca.md
**Last fact:** VERIFIED: Hudson aceitou p8-parametros-peca em 28/12/2026 (Aceitar parâmetros). Painel de parâmetros por peça: spring_launcher (springK 5-45 N/m, compression 0.01-0.04 m, angleDeg 15-60) e fan (airSpeed 0-8 m/s, nozzleYawOffsetDeg +/-45), specs derivadas de spring.ts/wind.ts (fonte única); parameterLocks read-only; clamp dentro da faixa; física consome piece.params sem alteração (springParams/fanParams). GAP CORRGIDO: boot não restaurava montagem salva (loadLocal só em switchLevel) — reload descartava peças; agora init restaura loadLocal(currentLevel) com params. Params persistem em save+reload, export/import e autoria. Gates: build 807ms, typecheck 0 erros, npm test 84/84 (8 novos em p8-parametros.test.ts), test:browser 4/4 E2E (novo p8-parametros.ts), cellmode check limpo. Evidências: docs/P8-parametros-peca.md. Commit abfcd5c. specs/, levels/, src/levels/ intactos.
**Build/typecheck:** VERIFIED: build 807ms, typecheck 0 erros; npm test 84/84 (8 novos p8-parametros); npm run test:browser 4/4 E2E (novo p8-parametros.ts); cellmode check limpo.
**Decisions:** specs em domain/params.ts derivando faixas dos mecanismos (fonte única); setParams sem push de undo (undo cobre posicionamento); boot restore adicionado como correção de gap existente; eta da mola não editável (constante física, docs/04).
**Open issues:** undo não reverte ajustes de parâmetro; parâmetro lockado com valor em piece.params (nível importado) usa o da peça na física (merge existente) — UI mostra efetivo e desabilita; painel só em modo edição.
**Minimal context (≤5 lines):** Célula p8-parametros-peca (operação p8-editor-avancado, 1/2): painel de parâmetros por peça implementado (mola/soprador, faixas dos mecanismos, locks read-only) + correção do boot restore. Gates 84/84 + 4/4 E2E. Aguardando aceite de Hudson.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
