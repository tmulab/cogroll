# 🐛 Bug: Peças flutuando — Problema Confirmado

## Problema

As peças (rampas, mola, retas) estão **flutuando** sobre o tabuleiro. Não há "bases" ou "suportes" visíveis conectando as peças ao tabuleiro.

## Causa confirmada

### Graybox não inclui suportes

**src/domain/geometry.ts:**
- Função `track()` retorna apenas "slabs" (placas) para a superfície e guardas
- Função `springCradle()` retorna apenas slabs e trilhos
- **Nenhuma das geometrias inclui "pernas" ou "bases"** que conectem a peça ao tabuleiro

### Posicionamento está correto, mas falta geometria

- Peças em `y = anchorHeightSteps * heightStep` (ex: 0.05m, 0.10m)
- Tabuleiro em `y = -0.05m`
- **Não há nada entre a peça e o tabuleiro** — por isso parece flutuar

## Solução proposta

Adicionar geometria de suporte (pernas, bases, pilares) conectando as peças ao tabuleiro.

### Tipos de peça que precisam de suporte:

1. **Rampa (slope_track):** precisa de pernas nas extremidades
2. **Mola (spring_launcher):** precisa de base/berço elevado
3. **Reta (straight_track):** pode não precisar (está baixa)
4. **Curva (curved_track):** precisa de suporte no centro
5. **Ponte (bridge):** já tem deck elevado, mas pode precisar de pilares

### Exemplo de suporte para rampa:

```typescript
function rampSupports(): LocalBox[] {
  return [
    // Pé esquerda (conectando ao chão)
    { pos: [-0.08, -0.025, 0], half: [0.01, 0.025, 0.01], tilt: 0 },
    // Pé direita (conectando ao chão)
    { pos: [0.08, -0.025, 0], half: [0.01, 0.025, 0.01], tilt: 0 },
  ];
}
```

## Próximos passos

1. **Criar célula** `p10-suportes-pecas` no vault
2. **Analisar geometria atual** de cada peça
3. **Projetar suportes** para cada tipo de peça
4. **Implementar** em `src/domain/geometry.ts`
5. **Testar** visualmente no editor
6. **Documentar** em `docs/P10-suportes.md`

## Status

- ✅ Problema confirmado
- ✅ Causa identificada (falta geometria de suporte)
- ✅ Solução proposta (adicionar pernas/bases)
- 📋 Célula criada, aguardando implementação