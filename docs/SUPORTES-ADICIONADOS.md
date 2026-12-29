# ✅ Suportes adicionados no graybox

## O que foi feito

Adicionados suportes/bases no graybox para as peças que estavam flutuando:

### 1. Rampa (slope_track)
- **Função:** `rampSupports()`
- **Geometria:** 2 pernas (esquerda e direita) conectando ao tabuleiro
- **Posição:** `[-0.08, -0.04, 0]` e `[0.08, -0.04, 0]`
- **Tamanho:** `half: [0.01, 0.04, 0.01]`

### 2. Mola (spring_launcher)
- **Geometria:** 4 pernas (2 em cada lado) conectando ao tabuleiro
- **Posição:** `[-0.08, -0.015, ±0.025]` e `[0.04, -0.015, ±0.025]`
- **Tamanho:** `half: [0.008, 0.015, 0.008]`

### 3. Curva (curved_track)
- **Função:** `curveSupports()`
- **Geometria:** 1 base central conectando ao tabuleiro
- **Posição:** `[0, -0.03, 0]`
- **Tamanho:** `half: [0.06, 0.03, 0.06]`

## Resultado

Agora as peças têm suportes visíveis conectando ao tabuleiro, resolvendo o problema das peças flutuando.

## Testes

### Teste manual:
1. Abrir o editor: `http://localhost:5173/editor.html`
2. Posicionar uma rampa, mola ou curva
3. Verificar se os suportes estão visíveis conectando ao tabuleiro

### Teste automatizado:
```bash
npm test
```

## Documentação

- `docs/BUG-PECAS-FLOTANDO-CONFIRMADO.md` — análise do problema
- `docs/SUPORTES-ADICIONADOS.md` — este documento

## Próximos passos

- ✅ Suportes implementados no graybox
- 🔄 Testar manualmente no editor
- 📝 Documentar no CHANGELOG.md (opcional)
- 📝 Criar célula no vault para registrar (opcional)