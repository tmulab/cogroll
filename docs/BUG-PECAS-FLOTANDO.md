# 🐛 Bug: Peças flutuando sobre o tabuleiro

## Problema
As peças (rampas, curvas, retas) estavam flutuando sobre o tabuleiro em vez de estarem posicionadas corretamente na grade.

## Análise

### O que está acontecendo

1. **Posicionamento graybox (fallback):**
   - A função `worldTransform()` em `src/domain/geometry.ts` calcula a posição correta:
   ```typescript
   const rootY = piece.anchorHeightSteps * heightStep;
   translation: { x: x + lx, y: rootY + local.pos[1], z: z + lz }
   ```
   - Isso deve posicionar a peça na altura correta (anchorHeightSteps × heightStep).

2. **Posicionamento GLB (modelos 3D):**
   - A função `clonePiece()` em `src/render/assets.ts` clona o GLB e posiciona.
   - **Possível problema:** O GLB pode estar sendo posicionado sem considerar `anchorHeightSteps` corretamente.

### Causa provável

O GLB está sendo posicionado com `y = 0` (ou com um offset incorreto) em vez de `y = anchorHeightSteps * heightStep`.

## Diagnóstico necessário

1. **Verificar `clonePiece()` em `src/render/assets.ts`:**
   - Como o GLB está sendo posicionado?
   - Está considerando `piece.anchorHeightSteps`?

2. **Verificar se o problema é específico do GLB ou também acontece no graybox:**
   - Desabilite temporariamente os GLBs e veja se o graybox posiciona corretamente.

## Solução proposta

Garantir que o GLB seja posicionado com:
```typescript
glb.position.set(
  cellCenterX,
  piece.anchorHeightSteps * heightStep,
  cellCenterZ
);
```

## Próximos passos

1. Ler `src/render/assets.ts` para entender como `clonePiece()` funciona
2. Verificar se há um offset incorreto na posição Y
3. Corrigir o posicionamento para usar `anchorHeightSteps * heightStep`