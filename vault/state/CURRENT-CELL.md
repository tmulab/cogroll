# Operation: p8-editor-avancado · 🔵 · spend —/nenhum custo extra
Finish line: 1. autoria de níveis no editor (criar/editar/salvar) · 2. parâmetros por peça ajustáveis · 3. prova de solução automática com fixture por peça · 4. publicação local só após teste · 5. gates verdes por célula

# Cell: p8-parametros-peca
**ID:** p8-parametros-peca
**Area:** editor
**Opened:** 2026-12-28 · **Status:** 🔵
**Operation:** p8-editor-avancado
**Base commit:** 7bfbb7ed029563ee8e9e2565c7338dcb1f32b07b
**Objective:** Hudson seleciona uma peça mola ou soprador, ajusta parâmetros dentro das faixas, executa e a simulação reflete os novos valores; parâmetros sobrevivem a reload e export/import; parâmetros travados pelo nível ficam somente leitura
**Boundary:** in: UI de edição de parâmetros por peça no editor: spring_launcher (springK 5-45 N/m, compression 0.01-0.04 m, angleDeg 15-60) e fan (airSpeed 0-8 m/s, nozzleYawOffsetDeg +/-45), nos modos normal e autoria; parâmetros travados por rules.parameterLocks somente leitura; parâmetros persistem com a peça (export/import + reload); física consome piece.params existente (springParams/fanParams) sem alteração | NOT in: mudanças em física; novos parâmetros ou mecanismos; prova de solução ou fixtures; mutar specs/, levels/ ou src/levels/; GPU ou custo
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
desenhar e implementar o painel de parâmetros no editor (aparece ao selecionar peça com params; inputs com faixas de spring.ts/wind.ts; travados read-only) em editor.html + src/ui/editor-dom.ts + src/editor-main.ts
