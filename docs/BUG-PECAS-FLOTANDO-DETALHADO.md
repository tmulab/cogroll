# 🐛 Bug: Peças flutuando — Análise Detalhada

## Problema observado

Na imagem fornecida, as peças (rampas, mola) estão **flutuando** sobre o tabuleiro. Não há "bases" ou "suportes" visíveis conectando as peças ao tabuleiro.

## Análise técnica

### O que está acontecendo:

1. **Posicionamento do GLB:**
   - `src/render/assets.ts` linha 60: `clone.position.set(x, piece.anchorHeightSteps * heightStep, z);`
   - Se `anchorHeightSteps = 1`, a peça fica em `y = 0.05m`
   - Se `anchorHeightSteps = 2`, a peça fica em `y = 0.10m`

2. **Posicionamento do tabuleiro:**
   - `src/render/assets.ts` linha 69: `clone.position.set(boardWidth / 2, -0.05, boardWidth / 2);`
   - O tabuleiro (grid_board) está em `y = -0.05m`

3. **Geometria graybox (fallback):**
   - `src/domain/geometry.ts` usa `worldTransform()` que também considera `anchorHeightSteps`
   - A geometria inclui "slabs" (placas) que representam as peças

### Possíveis causas:

#### 1. O GLB não inclui suportes/bases
O modelo 3D (GLB) pode ser apenas a "peça em si" (rampa, mola) sem incluir os suportes que a conectam ao tabuleiro.

**Exemplo:** Uma rampa em `anchorHeightSteps = 1` está em `y = 0.05m`, mas não há nada conectando ela ao tabuleiro em `y = -0.05m`.

#### 2. O graybox inclui suportes, mas o GLB não
O graybox (fallback) pode ter geometria de suporte, mas o GLB final não tem.

#### 3. O anchorHeightSteps está muito alto
Se as peças estão em `anchorHeightSteps = 2` ou mais, elas ficam muito acima do tabuleiro.

## Verificação necessária

### 1. Verificar os GLBs
Olhar os arquivos em `public/assets/glb/`:
- `slope_track.glb` — a rampa inclui suportes?
- `spring_launcher.glb` — a mola inclui suportes?
- `straight_track.glb` — a reta inclui suportes?

### 2. Verificar o graybox
Olhar `src/domain/geometry.ts`:
- A função `localBoxes()` retorna geometria que inclui suportes?
- As peças têm "pernas" ou "bases" que as conectam ao tabuleiro?

### 3. Verificar o anchorHeightSteps das peças
Abra o console do navegador (F12) e digite:
```javascript
__oficina.pieces()
```

Veja o valor de `anchorHeightSteps` das peças.

## Soluções possíveis

### Solução A: Adicionar suportes aos GLBs
Modelar os GLBs com suportes/bases que conectam a peça ao tabuleiro.

**Vantagem:** Visual mais realista  
**Desvantagem:** Requer重新 modelar os GLBs

### Solução B: Adicionar suportes no graybox
Adicionar geometria de suporte no graybox (fallback) para que, mesmo sem GLB, a peça pareça conectada ao tabuleiro.

**Vantagem:** Não requer重新 modelar GLBs  
**Desvantagem:** Graybox é apenas fallback; GLB final ainda pode flutuar

### Solução C: Ajustar anchorHeightSteps
Reduzir o valor de `anchorHeightSteps` para que as peças fiquem mais próximas do tabuleiro.

**Vantagem:** Solução rápida  
**Desvantagem:** Pode afetar a física (altura da bola)

### Solução D: Adicionar "bases" no tabuleiro
Adicionar geometria de base no tabuleiro (grid_board) que se estende para cima, conectando com as peças.

**Vantagem:** Não requer modifying peças  
**Desvantagem:** Pode ser complexo geometricamente

## Recomendação

**Opção mais provável:** O GLB não inclui suportes, mas o graybox incluiria. A solução é:

1. **Verificar** se o graybox tem suportes (olhando `src/domain/geometry.ts`)
2. **Se não tiver:** adicionar geometria de suporte no graybox
3. **Se tiver:** o problema é específico do GLB — precisa重新 modelar

## Próximos passos

1. Verificar `src/domain/geometry.ts` para ver se o graybox inclui suportes
2. Verificar os GLBs em `public/assets/glb/` para ver se incluem suportes
3. Decidir a solução com base na verificação