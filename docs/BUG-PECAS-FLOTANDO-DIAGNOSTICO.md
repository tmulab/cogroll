# 🐛 Bug: Peças flutuando — Diagnóstico Final

## Valores corretos (verificados)

- **tile = 0.2m** (cada célula do grid)
- **heightStep = 0.05m** (cada degrau de altura)
- **ballRadius = 0.02m** (raio da bola)

## Análise do posicionamento

### ✅ GLB posicionado corretamente
```typescript
// src/render/assets.ts linha 60
clone.position.set(x, piece.anchorHeightSteps * heightStep, z);
```

Se `anchorHeightSteps = 1`, a peça será posicionada em `y = 0.05m`.

### ✅ Tabuleiro posicionado corretamente
```typescript
// src/render/assets.ts linha 69
clone.position.set(boardWidth / 2, -0.05, boardWidth / 2);
```

O tabuleiro está em `y = -0.05m`.

### ✅ Graybox posicionado corretamente
```typescript
// src/domain/geometry.ts linha 125-129
const rootY = piece.anchorHeightSteps * heightStep;
translation: { x: x + lx, y: rootY + local.pos[1], z: z + lz }
```

## Possível causa do problema

Se as peças estão flutuando, pode ser porque:

1. **O GLB tem um offset interno incorreto**
   - O modelo 3D pode ter sido exportado com um offset Y que faz a peça parecer flutuar
   - Exemplo: se o GLB tem um offset de +0.1m, a peça ficará 0.1m acima do esperado

2. **O anchorHeightSteps das peças está muito alto**
   - Se as peças estão sendo criadas com `anchorHeightSteps = 2` ou mais, elas ficarão muito acima

3. **O tabuleiro está muito abaixo**
   - Se o tabuleiro está em `y = -0.05m` e as peças em `y = 0.05m`, há 0.1m de distância

## Teste para diagnosticar

### Teste 1: Verificar se o problema é específico do GLB
Desabilite temporariamente os GLBs comentando a linha 57 em `src/render/assets.ts`:
```typescript
clonePiece(piece: Piece, selected: boolean): Object3D | null {
  // const tpl = templates.get(piece.assetId);
  // if (!tpl) return null;
  // ... resto do código
  return null; // Força uso do graybox
}
```

Se o graybox posicionar corretamente, o problema é no GLB.

### Teste 2: Verificar a altura das peças
Abra o console do navegador (F12) e digite:
```javascript
__oficina.pieces()
```

Isso mostrará todas as peças posicionadas com suas propriedades. Verifique o valor de `anchorHeightSteps` de cada peça.

### Teste 3: Verificar os assets carregados
```javascript
__oficina.loadedAssets()
```

Isso mostrará quais GLBs foram carregados.

## Próximos passos

1. **Você pode abrir o console (F12) e digitar `__oficina.pieces()`?**
   - Me diga o que aparece
   - Especialmente o valor de `anchorHeightSteps` das peças

2. **O problema acontece com todas as peças ou apenas com algumas?**
   - Reta (straight_track)
   - Rampa (slope_track)
   - Curva (curved_track)

3. **Você consegue enviar uma captura de tela mais próxima das peças flutuando?**
   - Para ver melhor o offset