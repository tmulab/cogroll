# Cell: p7-oficina-livre
**ID:** p7-oficina-livre
**Area:** p7
**Opened:** 2026-12-26 · **Status:** ✔
**Objective:** Implementar P7 (Oficina livre sem objetivo obrigatorio, presets de camera 3/4/Topo/Lateral, preferencias de som e movimento reduzido, acessibilidade completa por teclado com cursor visual, export/import de montagem reproduzivel, fix #level-select/#objective e ajuste environmentIntensity=0.35)
**Boundary:** in: — | NOT in: —
**Inputs:** — · **Outputs:** —
**Allowed operations:** — · **Prohibited operations:** —
**Dependencies:** —
**Done criterion (binary):** 🔵 aguardando aceite explícito de Hudson para encerrar (`✔ done`) — P7 completa com `sandbox_free`, presets de câmera, preferências persistidas, teclado acessível com cursor laranja, export/import de montagem, fix `#level-select`/`#objective`, `environmentIntensity=0.35`, 64/64 testes e 4/4 E2E verdes.
**Last fact:** VERIFIED (2026-12-26): P7 completa (sandbox_free, presets de camera 3/4/Topo/Lateral, preferencias de som e movimento reduzido persistidas, teclado acessivel com cursor laranja, export/import reproduzivel, fix #level-select/#objective, environmentIntensity=0.35 + powerPreference high-performance). Benchmark GPU real na RTX 4070 Laptop GPU (ANGLE D3D11): Tutorial 0 60.0 FPS / p95 16.8 ms (19 calls, 67.960 tris) e Oficina Livre stress 24 pecas / 25 modulos 60.0 FPS / p95 16.7 ms (75 calls, 248.832 tris), errors [].
**Build/typecheck:** VERIFIED: build 804 ms, typecheck 0 erros, npm test 64/64, test:browser 2/2, p6-benchmark.ts OK (RTX 4070 60.0 FPS), p7-workshop.ts OK.
**Decisions:** 7 PLACEABLE_IDS preservados; validacao estrita mantida para puzzles; powerPreference high-performance no WebGLRenderer; assets/pipeline/glb_v1 e inputs_v1 ignorados no .gitignore.
**Open issues:** Benchmark validado na RTX 4070 Laptop GPU (teto vsync 60 Hz); desempenho em iGPU/hardware de entrada segue UNKNOWN. `src/render/editor.ts` com 234 linhas (e `editor-main.ts` pouco acima de ~200).
**Minimal context (≤5 lines):** P7 implementada e verificada: oficina livre (`sandbox_free`), câmeras `3/4`/`Topo`/`Lateral`, som WebAudio opcional + movimento reduzido persistidos, teclado completo com cursor visual, export/import reproduzível, `#level-select`/`#objective` corrigidos e madeira do `grid_board` restaurada (`environmentIntensity = 0.35`). Gates verdes (64/64 + 4/4 E2E).

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
