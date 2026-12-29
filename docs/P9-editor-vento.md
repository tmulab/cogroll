# P9 — Editor de Vento

**Célula `p9-editor-vento` 🔵 ativa.** Operação: p9-vento-ponte-calibracao.

## Objetivo

Tornar o desafio de vento (`wind_001`) **jogável no editor** — o usuário deve conseguir:
1. Selecionar o nível "Wind 001" no seletor
2. Ver o inventário (2 rampas + 2 retas + 1 soprador)
3. Posicionar as peças
4. Executar a simulação
5. Vencer ou falhar

## Estado atual (VERIFIED)

### ✅ O que já existe:
- **Desafio de vento implementado:** `src/levels/wind.ts` define `windChallenge`, `windSolution` e `windFailures`
- **Nível registrado no editor:** `src/editor-main.ts` linha 34: `wind_001: windLevel`
- **Seletor de níveis funciona:** O editor tem um `<select id="level-select">` com as opções
- **Parâmetros do fan funcionam:** `src/levels/wind.ts` linha 26: `parameterLocks: { fan: { airSpeed: 4, nozzleYawOffsetDeg: 0 } }`
- **Física do vento testada:** Teste P-05 e P-09 passam (captura robusta, 10 execuções determinísticas)

### ❓ O que pode estar faltando:
- **Inventário visível:** O usuário consegue ver as peças do inventário ao selecionar `wind_001`?
- **Posicionamento funciona:** O usuário consegue posicionar as peças no grid?
- **Execução funciona:** Ao clicar em "Executar", a simulação roda corretamente?

## Verificação necessária

### Teste manual no editor:
1. Abrir `http://localhost:5173/editor.html?level=wind_001`
2. Verificar se o seletor mostra "Wind 001"
3. Verificar se o inventário mostra: 2 rampas, 2 retas, 1 soprador
4. Posicionar as peças conforme `windSolution`:
   - Rampa em (1,3) h=1
   - Rampa em (2,3) h=0
   - Reta em (3,3) h=0
   - Soprador em (2,3) h=0
5. Clicar em "Executar"
6. Verificar se a bola vence o goal

### Possíveis problemas:
1. **Inventário não aparece:** O nível `wind_001` pode não estar configurado corretamente no editor
2. **Peças não posicionam:** Pode haver um problema de validação ou snap
3. **Simulação não roda:** Pode haver um erro na criação da sessão física

## Solução proposta

Se o desafio de vento já estiver jogável (o usuário consegue selecionar, posicionar e executar), então a célula está **concluída** — apenas falta documentar.

Se houver problemas, será necessário:
1. Verificar a configuração do nível no editor
2. Corrigir o inventário ou a validação
3. Testar novamente

## Próximos passos

1. **Testar manualmente** no editor (`http://localhost:5173/editor.html?level=wind_001`)
2. **Documentar** o estado atual (jogável ou não)
3. **Se não jogável:** corrigir os problemas
4. **Se jogável:** marcar célula como concluída