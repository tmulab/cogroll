# Parking lot

One line per captured idea. Nothing is ever deleted here.
Format: `- [YYYY-MM-DD] <idea> (context: cell <name>)`
Promoted to a cell → append `✔ → cell <name>` to its line.

- [2026-12-21] HUD final da P6 é UI (célula de assets não cobre); abrir célula própria de HUD quando P6 de assets avançar (context: cell p6-assets)
- [2026-12-21] Corrigir credencial do gerador de imagens (opencode/muse-image-2.0 "Invalid credential") ou usar FLUX 3 Klein no Colab para as 12 imagens de entrada do lote P6 (context: cell p6-assets)
- [2026-12-21] Refinar separação de nós mov_* e materiais por região (bounding boxes) na execução do passo Blender P6; heurísticas atuais são ponto de partida (context: cell p6-assets)
- [2026-12-21] Conferir se as portas do manifesto ficam dentro do FOOTPRINT normalizado (ex.: bridge porta x=0.3 vs footprint X=0.40; spring_launcher release_center y=0.09 vs footprint Y=0.14) antes de exportar GLBs (context: cell p6-assets)
- [2026-12-21] Passo Blender não gera colisores col_* nem metadados de massa/colisor para o runtime Rapier; equivalência física (P6) exige passo extra ou colisor por primitiva no runtime (context: cell p6-assets)
- [2026-12-21] separate_moving_parts usa mesh.separate(LOOSE), que separa por ilhas soltas — a malha orgânica do TRELLIS.2 é uma malha só; partes mov_* provavelmente não saem como objetos distintos (limpeza manual/segmentação por região pendente) (context: cell p6-assets)
- [2026-12-21] DIAGNÓSTICO (docs/DIAGNOSTICO_CAPTURAS.md): MOLA — latch nunca libera (bola para em x≈0.55; berço x=0.60; janela exige x≥0.65; launched=false); corrigir geometria berço/latch ANTES de calibrar funil. VENTO — bola para em x=1.175, captura começa em x=1.22 (gap 0.045 m); aumentar NOZZLE_LENGTH 0.4→0.8 / mover fan / subir airSpeed 4→6-8 / redesenhar goal. PONTE — geometria OK (bola passa sobre o vão, y=0.099); fracasso é desnível ponte→rampa (sai y=0.099, rampa topo y=0.13); adicionar teste com montagem válida. TRANSVERSAL: src/physics/scene.ts usa limite fixo HZ*30 em vez de simulationLimitSeconds; testes L-01/P-04 relaxados mascaram regressão da mola; docs/P3.md, P3b.md, P5.md afirmam captura ocorrendo — FALSO no código atual (context: cell p5-niveis-persistencia)
- [2026-12-26] P5/P7 UI: popular #level-select com buildLevelSelect() e atualizar #objective quando ?level=<id> e passado na URL (context: cell p6-integracao-glb)
- [2026-12-28] cli.mjs complete pede tools/gates/verify-final.mjs (ou npm run verify:final) — inexistente neste projeto; vault/verification.json vazio por decisão do Bootstrap. Propor povoar o contrato com os gates reais (build/typecheck/test/test:browser, todos VERIFIED nesta sessão) ou registrar a ausência como aceita (context: cell p8-autoria-niveis)
