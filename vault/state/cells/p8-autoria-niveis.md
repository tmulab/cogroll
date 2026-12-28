# Cell: p8-autoria-niveis
**ID:** p8-autoria-niveis
**Area:** editor
**Opened:** 2026-12-28 · **Status:** ✔
**Operation:** p8-editor-avancado
**Base commit:** 98745e5ae80e75a9fa3ce193cf2ce17d68c0aa92
**Objective:** Hudson cria um nível no editor, salva, recarrega a página e o nível está selecionável e jogável
**Boundary:** in: fluxo de autoria no editor: criar nível novo (id, título, objetivo, board), posicionar peças fixas + goal, salvar em localStorage, editar níveis custom existentes, validação validateLevelFull + smoke antes de publicar no seletor; reaproveitar export/import JSON existente | NOT in: novos mecanismos; parâmetros por peça; prova de solução/fixture; mudanças em física; mutar specs/, levels/ ou src/levels/; GPU ou custo
**Inputs:** editor atual (P2/P5/P7), catálogo, schema embutido em level.ts · **Outputs:** modo autoria no editor + níveis custom em localStorage + testes/E2E
**Allowed operations:** editar src/, tests/, editor.html, docs/, vault/state/ · **Prohibited operations:** mutar specs/, levels/, src/levels/; GPU/custo; publicar fora do repo
**Dependencies:** operação p8-editor-avancado (pack: requires-yes specs/levels/)
**Done criterion (binary):** Hudson cria um nível no editor, salva, recarrega a página e o nível está selecionável e jogável — com gates verdes (build/typecheck/test/E2E) e docs/P8-autoria-niveis.md
**Last fact:** VERIFIED: Hudson aceitou p8-autoria-niveis em 28/12/2026 (Aceitar P8 autoria). Modo autoria no editor: formulário Novo nível (id/título/objetivo/board 3-20), inventário de 10 assets em autoria, Salvar nível com smoke (createSceneSession) antes de gravar em localStorage; níveis custom persistem entre reloads e ?level=<id> no boot; Editar nível recarrega fixedPieces como peças. Gates: build 634ms, typecheck 0 erros, npm test 76/76 (12 novos em p8-autoria.test.ts), test:browser 3/3 E2E (novo p8-autoria.ts), cellmode check limpo. Evidências: docs/P8-autoria-niveis.md. Commit 7bfbb7e. specs/, levels/, src/levels/ intactos. Limitações MVP documentadas: inventário publicado = [], teclas 1-7 só placeáveis, trocar de nível descarta rascunho.
**Build/typecheck:** VERIFIED: build 634ms (109 módulos), typecheck 0 erros; npm test 76/76 (12 novos p8-autoria); npm run test:browser 3/3 E2E (bootstrap, editor, p8-autoria); cellmode check limpo.
**Decisions:** níveis custom em localStorage (oficina-mecanica:custom-level:* + índice); goal derivado da peça assetId 'goal' (ids regenerados fixed_N a cada publicação); fixedPieces ≥ 2 com mensagem amigável; inventário publicado = [] (limitação MVP registrada); .gitignore com variação só de EOL foi deixado intocado.
**Open issues:** trocar de nível durante autoria descarta rascunho sem aviso; importar JSON de nível custom exige id em LEVELS (comportamento existente); teclas 1–7 só placeáveis (ball_start/goal/funnel via painel).
**Minimal context (≤5 lines):** Célula p8-autoria-niveis (operação p8-editor-avancado, 1/2): autoria de níveis no editor implementada e testada (76/76 + 3/3 E2E). Publicação local só após smoke. Aguardando aceite de Hudson para ✔.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
