# Cell: gpu-capacidade-parallel
**ID:** gpu-capacidade-parallel
**Area:** gpu-capacidade
**Opened:** 2026-12-21 · **Status:** ✔
**Operation:** gpu-capacidade-medicao
**Base commit:** UNKNOWN
**Objective:** Medir a capacidade do GPU Server (tmulab-gpu): tok/s, latência e uso de VRAM com carga paralela nos adaptadores das 4 máquinas, 2 rodadas reproducíveis; somente leitura/medição
**Boundary:** in: C:/Users/hudso/Documents/GitHub/tmulab-plugins/tools/gpu-cli.mjs,C:/Users/hudso/Documents/GitHub/tmulab-plugins/composicoes/gpu,vault/state/log.md,vault/state/INDEX.md,vault/state/CURRENT-CELL.md,vault/state/cells/gpu-capacidade-parallel.md,vault/state/operations/gpu-capacidade-medicao.md | NOT in: src/,tests/,docs/P3b*,p3b-mola-dinamica,~/bin/modo-*,serviços do GPU server,mutação de recursos protegidos,publicação,push,deploy
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** 2 rodadas de medição registradas com números brutos (tok/s, latência, VRAM) ou falha honesta registrada
**Last fact:** VERIFIED: 2 rodadas serial + 2 rodadas paralela no gpu-casa (basalt:8310, Qwen4-35B-A3B). Serial r1: 46.6/71.5 tok/s (media/longa); r2: 58.2/97.5 tok/s. Paralela r1: 34.4+25.5 tok/s; r2: 53.1+31.7 tok/s. VRAM gpu0/gpu1 ~11.4/11.7 GB de 16.3 GB. Reserva v-18-1797874150 criada e liberada. Outras 3 máquinas não medidas (4070 parado, AMD desligada, Colab sem sessão) — registrado. Evidências: vault/state/cells/gpu-capacidade-parallel/medicao-rodada-*.json
**Build/typecheck:** —
**Decisions:** —
**Open issues:** —
**Minimal context (≤5 lines):** —

## ➜ NEXT STEP (doable in <5 min, without thinking)
Hudson decidir se mede tok/s das outras máquinas (4070/AMD/Colab) ou encerra a operação
