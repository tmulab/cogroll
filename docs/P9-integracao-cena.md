# P9 — Cena de Integração

**Célula `p9-integracao-cena` 🔵 ativa.** Operação: p9-vento-ponte-calibracao.

## Objetivo

Criar cena de integração com **bridge+tube+curva+fan simultâneos** — uma montagem que combina múltiplos módulos em um único percurso.

## Contexto (docs/P4.md, linha 76)

> **Cena de integração candidata:** o desafio de vento combina rampas + reta + soprador, mas não inclui bridge/tube/curva simultaneamente. A cena de integração completa (combinando múltiplos módulos) fica para P5 ou ajuste de contrato.

## O que já existe

### Módulos testados individualmente:
- ✅ **Ponte:** teste físico passa (bola passa sobre vão, docs/P9-ponte-teste.md)
- ✅ **Vento:** captura calibrada e robusta (teste P-09, 10 execuções determinísticas)
- ✅ **Tubo:** teste P-03 passa (bola atravessa sem tocar cascas)
- ✅ **Curva:** teste P-03 passa (bola passa pelo arco real 90°)

### Desafios existentes:
- **Tutorial 0:** rampas + reta (gravidade pura)
- **Level 001:** mola + funil (energia elástica)
- **Wind 001:** rampas + reta + soprador (vento)
- **Sandbox:** oficina livre (7 peças placáveis)

## O que falta

Uma **cena de integração** que combine:
- Bridge (ponte elevada)
- Tube (tubo transparente)
- Curve (curva 90°)
- Fan (soprador de vento)

Em uma **montagem válida** onde a bola percorre todos os elementos e vence o goal.

## Proposta de cena de integração

### Layout sugerido (board 7×7):

```
Linha r=3:
(0,3) start h=2 → (1,3) rampa h=1 → (2,3) curva yaw=1 → (3,3) tube → (4,3) bridge h=1 → (5,3) reta → (6,3) goal
```

**Elementos:**
1. **Start** em (0,3) h=2 — bola começa alta
2. **Rampa** em (1,3) h=1 — bola desce e ganha velocidade
3. **Curva** em (2,3) yaw=1 — bola contorna 90° (W→S vira +X)
4. **Tubo** em (3,3) — bola atravessa o tubo transparente
5. **Bridge** em (4,3) h=1 — bola passa sobre o vão elevado
6. **Reta** em (5,3) — trecho final horizontal
7. **Goal** em (6,3) — chegada

**Fan opcional:** Em (2,3) ou (3,3) para empurrar a bola no tubo ou na reta final.

## Critérios de passagem

1. **Montagem válida:** todas as peças encaixam sem sobreposição
2. **Física funciona:** bola percorre todos os elementos sem travar
3. **Vitória alcançada:** bola vence o goal (phase='solved')
4. **Teste automatizado:** teste físico headless valida a cena

## Próximos passos

1. **Criar documento de nível** (`src/levels/integration.ts`) com layout e solução de referência
2. **Criar teste físico** (`tests/physics/integration.test.ts`) que valida a cena
3. **Documentarlimitações** (se houver) em `docs/P9-integracao.md`
4. **Adicionar ao seletor de níveis** no editor

## Questionamento

**A cena de integração deve ser:**
- **Opção A:** Um novo nível jogável (com inventário limitado, como os outros desafios)
- **Opção B:** Apenas um teste físico headless (não jogável no editor, mas valida a física)
- **Opção C:** Um nível de sandbox (oficina livre) com presets de montagem

**Recomendação:** Opção B (teste físico headless) — valida a integração sem comprometer o design de níveis. Se funcionar, pode virar um nível futuro.