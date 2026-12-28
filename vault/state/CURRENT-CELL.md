# Operation: p8-editor-avancado · 🔵 · spend —/nenhum custo extra
Finish line: 1. autoria de níveis no editor (criar/editar/salvar) · 2. parâmetros por peça ajustáveis · 3. prova de solução automática com fixture por peça · 4. publicação local só após teste · 5. gates verdes por célula

# Cell: p8-prova-solucao
**ID:** p8-prova-solucao
**Area:** editor
**Opened:** 2026-12-28 · **Status:** 🔵
**Operation:** p8-editor-avancado
**Base commit:** abfcd5c9d02ac3f8a71ee068ac5fea6d7df6b62b
**Objective:** Hudson clica em Provar solução e o editor reporta com evidência (tick, velocidade, posição) se a montagem resolve o nível; soluções fixture dos níveis passam na prova headless; cada família de peça tem cobertura de fixture
**Boundary:** in: prova de solução no editor: botão Provar solução roda a montagem atual headless (createSceneSession) e reporta solved/failed com evidência; Provar com fixture roda a solução de referência do nível (tutorial_0, level_001, wind_001); fixture por peça: cada família do catálogo tem ao menos um teste fixture (auditoria de tests/physics e acréscimos em tests/, sem tocar src/levels/); publicação de níveis custom mantém o smoke (prova plena exige inventário — futura) | NOT in: mudanças em física ou mecanismos; novos mecanismos; edição de inventário na autoria; publicação de níveis com prova; mutar specs/, levels/ ou src/levels/; GPU ou custo
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** —
**Last fact:** —
**Build/typecheck:** —
**Decisions:** —
**Open issues:** —
**Minimal context (≤5 lines):** —

## ➜ NEXT STEP (doable in <5 min, without thinking)
mapear as fixtures existentes (tutorialSolution, challenge1Solution, windSolution, windFailures e tests/physics/*) e desenhar a UI da prova de solução (botão + saída de evidência) em editor.html + src/editor-main.ts
