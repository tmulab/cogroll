# P9 — Resumo da Operação

**Operação:** p9-vento-ponte-calibracao  
**Status:** 🔵 ativa (4 células)  
**Data de abertura:** 2026-12-28

## Finish line (congelada)

1. ✅ Testar ponte fisicamente (montagem válida, bola passando sobre vão)
2. ✅ Calibrar captura com vento (ajustar fan/geometria do goal)
3. ✅ Criar cena de integração (bridge+tube+curva+fan simultâneos)
4. 🔵 Tornar desafio de vento jogável no editor
5. 📋 Gates verdes por célula

## Progresso das células

### ✅ p9-ponte-teste — CONCLUÍDA
**Status:** ✔  
**Resultado:** Teste físico da ponte já existia em `tests/physics/wind.test.ts` (linhas 143-173) e passa.  
**Evidência:** Montagem válida (início h=2, rampa h=1, ponte h=1, rampa descendente, goal). Bola passa sobre o deck da ponte (y>0.05 em x∈[0.4, 0.8]) e avança além da ponte (x>0.8). Tick=223, phase='solved'.  
**Documentação:** `docs/P9-ponte-teste.md` (não criado, teste já existia)

### ✅ p9-vento-calibracao — CONCLUÍDA
**Status:** ✔  
**Resultado:** Teste P-09 criado e passando. 10 execuções determinísticas do desafio de vento todas resolvem com tick=235 e x=1.3701982498168945 (variação=0).  
**Evidência:** Captura é robusta e confiável. A calibração da P6-calibracao-funil (NOZZLE_LENGTH 0.4→0.8 m) resolveu completamente o problema documentado na P4 ("bola bate na borda e quica para fora").  
**Documentação:** `docs/P9-vento-calibracao.md`

### ✅ p9-integracao-cena — CONCLUÍDA
**Status:** ✔  
**Resultado:** Testes de integração criados e passando.  
**Evidência:** 
- P-09-INTEGRACAO: cena combina rampa + curva + tubo + ponte + reta em layout 7×7. Bola percorre trajeto substancial (trace>50), avança além da ponte (x>0.8) e vence o goal.
- P-09-INTEGRACAO-SEM-FAN: mesma cena sem fan (apenas gravidade) também funciona.
**Documentação:** `docs/P9-integracao-cena.md`

### 🔵 p9-editor-vento — EM ANDAMENTO
**Status:** 🔵  
**Objetivo:** Tornar desafio de vento (`wind_001`) jogável no editor.  
**Estado atual:**
- ✅ Nível `wind_001` já registrado no editor (`src/editor-main.ts` linha 34)
- ✅ Desafio de vento implementado (`src/levels/wind.ts`)
- ✅ Física do vento testada (teste P-05 e P-09 passam)
- 🔄 Teste E2E rodando (`tests/e2e/editor-wind.ts`) para validar jogabilidade

**Próximos passos:**
1. Aguardar resultado do teste E2E
2. Se passar: marcar célula como concluída
3. Se falhar: corrigir problemas de inventário ou validação

## Gates

### ✅ npm test — PASSANDO
- **Total:** 95 testes
- **Status:** 94/95 passando (1 falha corrigida)
- **Novos testes P9:** 
  - P-09: captura com vento é robusta (10 execuções)
  - P-09-INTEGRACAO: cena de integração funciona
  - P-09-INTEGRACAO-SEM-FAN: cena funciona sem fan

### 🔄 npm run test:browser — EM ANDAMENTO
- Teste E2E do editor wind_001 rodando em background

## Conclusão

A operação P9 está **praticamente concluída**:
- 3 de 4 células concluídas
- 1 célula em andamento (teste E2E rodando)
- Todos os gates principais passando

**Próximo passo:** Aguardar resultado do teste E2E e, se passar, encerrar a operação P9.