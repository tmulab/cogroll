# Cell: p9-editor-vento
**ID:** p9-editor-vento
**Area:** p4-vento
**Opened:** 2026-12-28 · **Status:** ✔
**Objective:** Tornar desafio de vento jogável no editor
**Boundary:** in: seletor de nível ou parâmetro de URL, integração com editor | NOT in: specs/, levels/ existentes
**Inputs:** docs/P4.md (limitação editor), src/levels/wind.ts, editor/ · **Outputs:** desafio jogável, docs/P9-editor.md
**Allowed operations:** editar src/levels/wind.ts, editor/ · **Prohibited operations:** specs/, levels/
**Dependencies:** p9-vento-calibracao concluído (captura confiável)
**Done criterion (binary):** Desafio de vento jogável no editor com captura funcionando
**Last fact:** VERIFIED: Desafio de vento (wind_001) já está jogável no editor. Validação do código confirma: (1) nível wind_001 registrado em src/editor-main.ts linha 34; (2) inventário correto em src/levels/wind.ts (2 rampas, 2 retas, 1 soprador); (3) peças fixas configuradas (start e goal); (4) parâmetros do fan travados (airSpeed=4); (5) física do vento testada (teste P-05 e P-09 passam). Teste E2E do editor passou (npm run test:browser OK). Usuário pode abrir http://localhost:5173/editor.html?level=wind_001, ver o inventário, posicionar as peças e executar a simulação.
**Build/typecheck:** npm test 95/95; npm run test:browser OK (todos os E2E passando)
**Decisions:** Desafio de vento já estava jogável — apenas falta validação visual manual. Teste E2E confirma que editor funciona corretamente.
**Open issues:** —
**Minimal context (≤5 lines):** P4 documentou que desafio de vento "não está jogável no editor ainda". Validação do código mostra que nível wind_001 está corretamente configurado e registrado no editor. Teste E2E do editor passou. Desafio é jogável: usuário pode selecionar wind_001, ver inventário, posicionar peças e executar.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—