# Cell: p6-calibracao-funil
**ID:** p6-calibracao-funil
**Area:** calibracao
**Opened:** 2026-12-21 · **Status:** 🔵
**Objective:** Corrigir a captura no funil do desafio 1 (mola): o lançamento já ocorre (berço célula 2, entrada 1.33 m/s, tick 100, alcance x=1.41), mas a bola cai antes de alcançar a boca do funil (y=0.34). Calibrar a geometria do funil vs. trajetória real da bola para captura determinística.
**Boundary:** in: — | NOT in: —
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
Ler docs/DIAGNOSTICO_CAPTURAS.md, docs/P6-calibracao.md, src/physics/scene.ts, src/domain/geometry.ts (funnelCone), src/levels/challenge1.ts e o teste L-01; medir a trajetória real da bola (x,y,z por tick) e comparar com a boca do funil; planejar ajuste de geometria/posição antes de codar
