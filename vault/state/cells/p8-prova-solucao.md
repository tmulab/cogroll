# Cell: p8-prova-solucao
**ID:** p8-prova-solucao
**Area:** editor
**Opened:** 2026-12-28 · **Status:** ✔
**Operation:** p8-editor-avancado
**Base commit:** abfcd5c9d02ac3f8a71ee068ac5fea6d7df6b62b
**Objective:** Hudson clica em Provar solução e o editor reporta com evidência (tick, velocidade, posição) se a montagem resolve o nível; soluções fixture dos níveis passam na prova headless; cada família de peça tem cobertura de fixture
**Boundary:** in: prova de solução no editor: botão Provar solução roda a montagem atual headless (createSceneSession) e reporta solved/failed com evidência; Provar com fixture roda a solução de referência do nível (tutorial_0, level_001, wind_001); fixture por peça: cada família do catálogo tem ao menos um teste fixture (auditoria de tests/physics e acréscimos em tests/, sem tocar src/levels/); publicação de níveis custom mantém o smoke (prova plena exige inventário — futura) | NOT in: mudanças em física ou mecanismos; novos mecanismos; edição de inventário na autoria; publicação de níveis com prova; mutar specs/, levels/ ou src/levels/; GPU ou custo
**Inputs:** fixtures existentes (src/levels/*.ts) + createSceneSession headless · **Outputs:** registro src/domain/solutions.ts + botões Provar solução/Provar fixture + suíte fixture-proof + E2E p8-prova
**Allowed operations:** editar src/, tests/, editor.html, docs/, vault/state/ · **Prohibited operations:** mudar física/mecanismos; mutar specs/, levels/, src/levels/; edição de inventário na autoria
**Dependencies:** p8-autoria-niveis (✔) e p8-parametros-peca (✔) — mesma base de editor
**Done criterion (binary):** Hudson clica em Provar solução e vê evidência (tick/velocidade/posição) de solved/failed; fixtures dos 3 níveis vencem headless (S-03) e falhas perdem (S-04); 10/10 famílias do catálogo com fixture (auditoria) — com gates verdes e docs/P8-prova-solucao.md
**Last fact:** VERIFIED: Hudson aceitou p8-prova-solucao em 28/12/2026 (Aceitar prova de solução). Prova de solução headless no editor: botão Provar solução (montagem atual) e Provar fixture (solução de referência de tutorial_0/level_001/wind_001), evidência persistente em #parameters (tick/velocidade/posição) + flash no output; registro src/domain/solutions.ts lê fixtures de src/levels/ sem mutar. Suíte tests/physics/fixture-proof.test.ts: S-01 registro, S-02 conversão specs→peças, S-03 três fixtures vencem headless, S-04 sete falhas não resolvem. Auditoria de cobertura: 10/10 famílias do catálogo têm fixture (tabela em docs/P8-prova-solucao.md). Gates: build 426ms, typecheck 0 erros, npm test 92/92 (8 novos), test:browser 5/5 E2E (novo p8-prova.ts), cellmode check limpo. Commit a94366c. specs/, levels/, src/levels/ intactos. Limitações: prova indisponível em autoria (rascunho sem goal válido); prova plena de níveis custom exige inventário editável (futura); sandbox_free sem fixture.
**Build/typecheck:** VERIFIED: build 426ms, typecheck 0 erros; npm test 92/92 (8 novos); npm run test:browser 5/5 E2E (novo p8-prova.ts); cellmode check limpo.
**Decisions:** registro só lê src/levels/ (intacto); evidência persistente em #parameters + flash no output; prova desabilitada em autoria (rascunho sem goal.pieceId válido — limitação registrada); auditoria de cobertura como tabela no doc (fixtures existentes já cobriam 10/10).
**Open issues:** prova plena de níveis custom exige inventário editável na autoria (futura); sandbox_free sem fixture (botão oculto, prova honesta reporta sem solução).
**Minimal context (≤5 lines):** Célula p8-prova-solucao (operação p8-editor-avancado, 1/2): prova de solução headless no editor (montagem + fixture) com evidência, suíte fixture-proof 8 testes, cobertura 10/10 famílias auditada. Gates 92/92 + 5/5 E2E. Aguardando aceite de Hudson.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
