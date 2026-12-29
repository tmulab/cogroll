# Cell: p9-ponte-teste
**ID:** p9-ponte-teste
**Area:** p4-vento
**Opened:** 2026-12-28 · **Status:** ✔
**Objective:** Testar ponte fisicamente com montagem válida (bola passando sobre vão)
**Boundary:** in: testes físicos de ponte, montagem com bridge | NOT in: specs/, levels/ existentes
**Inputs:** docs/P4.md (limitação ponte), src/domain/p4-geometry.ts (bridgeDeck) · **Outputs:** teste físico, docs/P9-ponte.md
**Allowed operations:** editar tests/, docs/ · **Prohibited operations:** specs/, levels/
**Dependencies:** P4 concluída (bridge implementado)
**Done criterion (binary):** Teste físico passa com bola atravessando ponte
**Last fact:** VERIFIED: Teste físico da ponte já existia em tests/physics/wind.test.ts (linhas 143-173) e passa. Montagem: início (0,3) h=2, rampa (1,3) h=1, ponte (2,3) h=1, rampa descendente (3,3) h=0, goal (4,3). Resultado: tick=223, phase='solved', posição x=0.963, y=0.026, z=0.700. A bola passa sobre o deck da ponte (y>0.05 em x∈[0.4, 0.8]) e avança além da ponte (x>0.8).
**Build/typecheck:** npm test 92/92 (teste de ponte incluído)
**Decisions:** Teste da ponte já estava implementado na P6-calibracao-funil (commit não documentado).
**Open issues:** —
**Minimal context (≤5 lines):** P4 documentou que ponte "não foi testada fisicamente", mas teste já existia em wind.test.ts. Montagem válida valida que bola passa sobre o vão e desce sem travar.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—