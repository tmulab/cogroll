# Operation: p8-editor-avancado · 🔵 · spend —/nenhum custo extra
Finish line: 1. autoria de níveis no editor (criar/editar/salvar) · 2. parâmetros por peça ajustáveis · 3. prova de solução automática com fixture por peça · 4. publicação local só após teste · 5. gates verdes por célula

# Cell: p8-autoria-niveis
**ID:** p8-autoria-niveis
**Area:** editor
**Opened:** 2026-12-28 · **Status:** 🔵
**Operation:** p8-editor-avancado
**Base commit:** 98745e5ae80e75a9fa3ce193cf2ce17d68c0aa92
**Objective:** Hudson cria um nível no editor, salva, recarrega a página e o nível está selecionável e jogável
**Boundary:** in: fluxo de autoria no editor: criar nível novo (id, título, objetivo, board), posicionar peças fixas + goal, salvar em localStorage, editar níveis custom existentes, validação validateLevelFull + smoke antes de publicar no seletor; reaproveitar export/import JSON existente | NOT in: novos mecanismos; parâmetros por peça; prova de solução/fixture; mudanças em física; mutar specs/, levels/ ou src/levels/; GPU ou custo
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
desenhar o fluxo UI de Novo nível (formulário id/título/objetivo/board) em src/ui/editor-dom.ts e src/editor-main.ts
