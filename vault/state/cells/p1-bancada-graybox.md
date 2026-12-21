# Cell: P1 Bancada graybox
**ID:** p1-bancada-graybox
**Area:** Oficina Mecânica
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** Demonstrar rolagem e captura físicas conforme docs/06, após o prossiga de Hudson. Limite: só P1 local, até 200 linhas por arquivo e unidade, sem gasto externo.
**Boundary:** in: Cena 7×7, câmera, bola, uma rampa, terreno, destino, execução e reset; src/, index.html, scripts de teste, tests/, README e evidências P1. | NOT in: P2+, editor, inventário, níveis, mecanismos, GLB, mudança de contrato, lotes, recursos protegidos, CI, Git, deploy e ambiente global.
**Inputs:** P0 e docs/02,04–07 · **Outputs:** bancada, testes, README, CHANGELOG e docs/P1.md com captura
**Allowed operations:** implementação e verificações locais P1 · **Prohibited operations:** P2+, lotes, ações destrutivas, recursos protegidos, Git, publicação e instalações globais
**Dependencies:** p0-bootstrap
**Done criterion (binary):** Bola rola de forma observável, cai e para corretamente; queda livre, declive e reset headless, captura simples sem truque (centro dentro e velocidade menor que 0,1 m/s por 60 ticks); build e typecheck antes dos testes P0/P1 e inspeção no browser; aceite humano separado.
**Last fact:** VERIFIED: Hudson aceitou P1 em 21/12/2026 (Aceitar P1). Rampa a 0,678 m/s no tick 48; captura por 60 ticks no tick 222 a 0,00844 m/s. Queda, testes negativos e reset headless: 6/6 no total. Fluxo Chromium confirmado. Evidências: docs/P1.md e docs/p1-bench.png.
**Build/typecheck:** VERIFIED: build e typecheck exit 0 antes de npm test e npm run test:browser em Node 24.24.0/npm 11.21.3, conforme registro de P1.
**Decisions:** Geometria SI comum; cena fixa sem níveis. Sensor analítico passivo, reset por reconstrução, câmera sem controle do motor e reprodução a meio tempo para observar a rolagem.
**Open issues:** Aceite humano pendente; sem gate formal cadastrado. Avisos não bloqueantes documentados em `docs/P1.md`.
**Minimal context (≤5 lines):** Cena fixa 7×7, câmera orbitável, sessão física a 120 Hz e reset reproduzível. Nenhum contrato, nível ou dependência alterado. P2 não iniciada.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
