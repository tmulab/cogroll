# 🐛 Bug: Peças flutuando — Análise Final

## Verificação do código

### ✅ Posicionamento do GLB está CORRETO
Linha 60 em `src/render/assets.ts`:
```typescript
clone.position.set(x, piece.anchorHeightSteps * heightStep, z);
```

Isso posiciona o GLB na altura correta: `anchorHeightSteps × heightStep`.

### ✅ Posicionamento do graybox está CORRETO
Linha 125 em `src/domain/geometry.ts`:
```typescript
const rootY = piece.anchorHeightSteps * heightStep;
translation: { x: x + lx, y: rootY + local.pos[1], z: z + lz }
```

Isso também usa `anchorHeightSteps × heightStep` para a altura Y.

## Possíveis causas do problema

### 1. O GLB tem um offset interno incorreto
O modelo 3D (GLB) pode ter sido exportado com um offset Y incorreto, fazendo com que a peça pareça flutuar mesmo com o posicionamento correto.

**Teste:** Verificar se o problema acontece apenas com GLBs ou também com graybox.

### 2. O heightStep está errado
Se `heightStep` estiver incorreto, as peças serão posicionadas em alturas erradas.

**Verificar:** `src/domain/catalog.ts` — qual o valor de `heightStep`?

### 3. O anchorHeightSteps das peças está errado
Se as peças estiverem sendo criadas com `anchorHeightSteps` incorreto, elas serão posicionadas em alturas erradas.

**Verificar:** Como as peças são criadas no editor?

### 4. O tabuleiro (grid_board) está posicionado incorretamente
Linha 69 em `src/render/assets.ts`:
```typescript
clone.position.set(boardWidth / 2, -0.05, boardWidth / 2);
```

O tabuleiro está em `y = -0.05`. Se as peças estão em `y = 0` (anchorHeightSteps=0), elas podem parecer flutuar se o tabuleiro estiver muito abaixo.

## Diagnóstico necessário

1. **O problema acontece com todas as peças ou apenas com algumas?**
   - Reta (straight_track)
   - Rampa (slope_track)
   - Curva (curved_track)

2. **O problema acontece no graybox também?**
   - Desabilite temporariamente os GLBs (comente a linha 57 em `src/render/assets.ts`)
   - Veja se o graybox posiciona corretamente

3. **Qual o valor de `heightStep`?**
   - Verificar em `src/domain/catalog.ts`

4. **As peças estão sendo criadas com `anchorHeightSteps` correto?**
   - Verificar no código do editor

## Próximos passos

1. Verificar `heightStep` em `src/domain/catalog.ts`
2. Testar sem GLBs para ver se o graybox funciona
3. Verificar se o problema é específico de um tipo de peça