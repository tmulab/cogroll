# Cell: p2-editor
**ID:** p2-editor
**Area:** editor
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Editor modular P2 conforme docs/06: catálogo mínimo start/rampa/reta/curva/goal; selecionar, encaixar, girar, excluir, inventário e reset físico; validação de footprint/ports, 4 rotações, limites/undo; tutorial 0 resolvido pelo usuário; montagem inválida falha; E2E.
**Boundary:** in: P2 em src/domain/{catalog,scene,geometry}.ts, src/build/editor.ts, src/levels/tutorial.ts, src/physics/scene.ts, src/render/editor.ts, src/ui/editor-dom.ts, src/editor-main.ts, src/editor.css, editor.html, vite.config.ts, tests/, package.json, CHANGELOG.md, docs/P2.md e docs/p2-editor.png. | NOT in: P3+, alteração em specs/ ou levels/, GLB, backend, CI, Git e instalações globais.
**Inputs:** P1 aceita, docs/02,04–07, specs/ e levels/ · **Outputs:** editor modular, Tutorial 0, testes unit/physics/E2E, docs/P2.md e docs/p2-editor.png
**Allowed operations:** implementação e verificações locais P2 · **Prohibited operations:** P3+, mutar specs/ ou levels/, CI, Git, publicação e instalações globais
**Dependencies:** p1-bancada-graybox
**Done criterion (binary):** build e typecheck exit 0 antes de npm test e npm run test:browser verdes; tutorial 0 resolve e montagem inválida falha; captura docs/p2-editor.png inspecionada; aceite humano separado.
**Last fact:** VERIFIED: P2 editor concluído e aceito por Hudson. build e typecheck exit 0; 20/20 testes; 2/2 E2E Chromium; docs/P2.md e docs/p2-editor.png verificados. P3 não iniciada.
**Build/typecheck:** VERIFIED: build (343 ms, index.html + editor.html) e typecheck exit 0; npm test 20/20; npm run test:browser 2/2 (P1 + P2) em Node 24.24.0/npm 11.21.3 e Chromium 160.0.8195.19.
**Decisions:** Preservar index.html/P1 intacto e expor o editor em editor.html (multi-página Vite); todos os arquivos em src/ e tests/ <= 200 linhas; specs/ e levels/ intactos; curved_track usa caixa reta provisória em geometry.ts (fora do inventário do Tutorial 0; curva física em P4).
**Open issues:** Aguardando aceite humano de P2. Limitações e propostas de contrato registradas em docs/P2.md.
**Minimal context (≤5 lines):** Editor P2 modular em /editor.html com Tutorial 0 (2 rampas + 1 reta resolve no tick 212; vão falha no tick 189). Todos os gates locais verdes. Célula mantida ativa aguardando aceite.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
