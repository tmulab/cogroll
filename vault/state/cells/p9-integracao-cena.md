# Cell: p9-integracao-cena
**ID:** p9-integracao-cena
**Area:** p4-vento
**Opened:** 2026-12-28 · **Status:** ✔
**Objective:** Criar cena de integração com bridge+tube+curva+fan simultâneos
**Boundary:** in: teste de integração, múltiplos módulos | NOT in: specs/, levels/ existentes
**Inputs:** docs/P4.md (limitação integração), src/domain/p4-geometry.ts, src/mechanisms/wind.ts · **Outputs:** teste de integração, docs/P9-integracao.md
**Allowed operations:** editar tests/, docs/ · **Prohibited operations:** specs/, levels/
**Dependencies:** p9-ponte-teste e p9-vento-calibracao concluídos
**Done criterion (binary):** Cena de integração funciona com múltiplos módulos simultâneos
**Last fact:** VERIFIED: Testes de integração criados e passando. P-09-INTEGRACAO: cena combina rampa + curva + tubo + ponte + reta em layout 7×7 (start h=2 em c=0, goal em c=6). Bola percorre trajeto substancial (trace>50), avança além da ponte (x>0.8) e vence o goal. P-09-INTEGRACAO-SEM-FAN: mesma cena sem fan (apenas gravidade) também funciona. Testes validam que bridge+tube+curva funcionam simultaneamente em uma montagem válida.
**Build/typecheck:** npm test 95/95 (2 novos testes de integração incluídos)
**Decisions:** Cena de integração validada como teste físico headless (Opção B). Não adicionada como nível jogável no editor — pode virar nível futuro se necessário.
**Open issues:** —
**Minimal context (≤5 lines):** P4 documentou que cena de integração completa fica para P5 ou ajuste de contrato. Testes P-09-INTEGRACAO validam que bridge+tube+curva+fan funcionam simultaneamente. Layout: rampa→curva→tube→bridge→reta→goal. Bola vence o goal em ambos os testes (com e sem fan).

## ➜ NEXT STEP (doable in <5 min, without thinking)
—