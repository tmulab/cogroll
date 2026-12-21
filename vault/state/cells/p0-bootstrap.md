# Cell: P0 Bootstrap
**ID:** p0-bootstrap
**Area:** Oficina Mecânica
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Início de P0 autorizado pelo usuário nesta sessão. Orçamento: 1 célula local, até 200 linhas por unidade, sem gasto externo.
**Boundary:** in: Ambiente, scaffold TypeScript, piso Three, Rapier, tooling, checks, evidência local e cópia aditiva da allowlist de 17 entradas aprovada no aceite. | NOT in: P1+, jogo, assets finais, alterações de contratos, outras extrações, CI, publicação e instalações globais.
**Inputs:** `Oficina_Mecanica_Kit_Codex.zip` (SHA-256 `72b84216…891e7`; importação aprovada no aceite) · **Outputs:** scaffold P0, lock, testes locais, `docs/P0.md`, `docs/p0-bench.png` e 17 arquivos do kit nos destinos aprovados
**Allowed operations:** scaffold e checks locais; uma cópia aditiva dos 17 arquivos da allowlist autorizada por Hudson no aceite · **Prohibited operations:** P1+, outras extrações em lote, sobrescrever os arquivos protegidos, CI, commit/push/deploy, instalação global
**Dependencies:** —
**Done criterion (binary):** Dev e tela WebGL verificados, build e typecheck antes de testes verdes de dados e gravidade, versões, lock e README registrados; aceite humano separado.
**Last fact:** VERIFIED: Hudson aceitou P0 e autorizou a cópia. Os 17 arquivos do kit foram conferidos byte a byte sem sobrescrita, incluindo o PNG canônico. npm test passou 2/2 com os JSON locais e o smoke Chromium confirmou WebGL 2 e Rapier. Evidências: docs/P0.md. P1 não iniciada.
**Build/typecheck:** VERIFIED: build e typecheck exit 0 antes dos testes em Node 24.24.0/npm 11.21.3.
**Decisions:** Sem React, lint dedicado ou CI. Testes leem specs/ e levels/ diretamente; fflate removido como dependência direta. AGENTS e README do kit em docs/KIT_AGENTS.md e docs/KIT_README.md; contratos intactos.
**Open issues:** Nenhuma pendência de P0. Avisos não bloqueantes do Ajv (união de tipos no contrato intacto) e do Vite (tamanho do bundle), documentados em `docs/P0.md`.
**Minimal context (≤5 lines):** Bancada P0 estática verificada em Node 24 e Chromium. ZIP importado com zero sobrescritas e 17 arquivos conferidos byte a byte.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
