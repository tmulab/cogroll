# 💡 Insight: Peças flutuando podem ser INTENCIONAIS

## Nova interpretação

Você sugeriu que **as peças podem estar flutuando intencionalmente** porque o jogo usa **bases/suportes** para elevar as peças, e a bolinha precisa de velocidade para funcionar.

Isso faz todo sentido! Vamos analisar:

## Como funciona a altura das peças

### 1. anchorHeightSteps define a altura
- `anchorHeightSteps = 0` → peça em `y = 0` (nível do chão)
- `anchorHeightSteps = 1` → peça em `y = 0.05m` (um degrau acima)
- `anchorHeightSteps = 2` → peça em `y = 0.10m` (dois degraus acima)

### 2. As peças precisam de altura para a bola ganhar velocidade
- A bola desce por gravidade
- Se a peça estiver muito alta, a bola ganha mais velocidade
- Se a peça estiver muito baixa, a bola pode não ter velocidade suficiente

### 3. O editor posiciona automaticamente
A função `snapHeightSteps()` em `src/build/editor.ts` calcula a altura correta automaticamente baseada nas peças vizinhas.

## O que pode estar acontecendo

### Cenário 1: Peças posicionadas corretamente, mas sem bases visíveis
- As peças estão em `anchorHeightSteps = 1` ou `2` (elevadas)
- Mas não há "bases" visíveis (como pilares ou suportes)
- Parece que estão flutuando, mas é intencional

### Cenário 2: O GLB não inclui as bases
- O modelo 3D (GLB) pode não incluir os suportes/bases
- Apenas a peça em si (rampa, curva, reta)
- A base seria adicionada separadamente ou seria parte do tabuleiro

### Cenário 3: O graybox inclui as bases, mas o GLB não
- O graybox (fallback) pode ter geometria de suporte
- O GLB pode ser apenas a peça "limpa" sem suportes

## Verificação necessária

### 1. Verificar como as peças são posicionadas
Abra o console (F12) e digite:
```javascript
__oficina.pieces()
```

Veja o valor de `anchorHeightSteps` das peças.

### 2. Verificar se o GLB inclui bases
Olhe os GLBs em `public/assets/glb/`:
- `slope_track.glb`
- `straight_track.glb`
- `curved_track.glb`

Eles incluem suportes/bases ou apenas a peça em si?

### 3. Verificar o graybox
O graybox (em `src/domain/geometry.ts`) inclui geometria de suporte?

## Possíveis soluções

### Solução A: Adicionar bases visíveis
Se as peças devem ser elevadas, adicionar geometria de suporte/bases no GLB ou no graybox.

### Solução B: Ajustar anchorHeightSteps
Se as peças não devem ser elevadas, ajustar o valor de `anchorHeightSteps` para que fiquem no nível do chão.

### Solução C: Documentar o comportamento
Se o comportamento é intencional (peças elevadas sem bases visíveis), documentar no tutorial que a bola ganha velocidade pela altura.

## Próximos passos

1. **Verificar `__oficina.pieces()` no console** — qual o valor de `anchorHeightSteps`?
2. **Verificar os GLBs** — eles incluem bases ou não?
3. **Decidir se o comportamento é intencional** — peças elevadas são necessário para a física funcionar?