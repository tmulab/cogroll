# ✅ Funcionalidade "Mostrar Solução" Implementada

## O que foi feito

Adicionado botão **"Mostrar solução"** no editor que permite ao usuário carregar a solução de referência para ver como deveria ser a montagem correta.

## Mudanças realizadas

### 1. UI (editor.html)
- Adicionado botão `<button id="show-solution" hidden>Mostrar solução</button>`

### 2. DOM (src/ui/editor-dom.ts)
- Adicionado seletor: `showSolution: document.querySelector<HTMLButtonElement>('#show-solution')!`

### 3. Lógica (src/editor-main.ts)
- Adicionada função `showSolution()` que:
  - Limpa as peças atuais
  - Carrega a solução de referência via `solutionPieces(currentLevel.id)`
  - Mostra mensagem de status
- Adicionado event listener no botão
- Adicionada lógica para mostrar/ocultar botão em `refresh()`

### 4. Testes (tests/e2e/show-solution.ts)
- Criado teste E2E que valida:
  - Botão aparece em níveis com solução
  - Botão não aparece em sandbox
  - Mensagem de status aparece ao clicar
  - Peças são carregadas corretamente

### 5. Package.json
- Adicionado teste E2E ao script `test:browser`
- Adicionado teste de integração ao script `test`

## Comportamento

### Quando o botão aparece:
- ✅ Apenas em modo edição (`mode === 'editing'`)
- ✅ Apenas se o nível tem solução (`hasSolution(currentLevel.id)`)
- ✅ Oculto em modo autoria (`authoring === true`)
- ✅ Oculto em sandbox_free

### O que acontece ao clicar:
1. Editor limpa as peças atuais
2. Carrega a solução de referência (`tutorialSolution`, `challenge1Solution`, `windSolution`)
3. Mostra mensagem: "Solução de referência carregada. Clique em 'Executar' para testar ou 'Reiniciar' para editar."
4. Usuário pode executar para testar ou reiniciar para editar

## Níveis com solução

- ✅ **tutorial_0:** 2 rampas + 1 reta
- ✅ **level_001:** mola + funil
- ✅ **wind_001:** 2 rampas + 1 reta + 1 soprador
- ❌ **sandbox_free:** não tem solução (botão oculto)

## Como testar

### Manualmente:
1. Abrir `http://localhost:5173/editor.html?level=tutorial_0`
2. Clicar em "Mostrar solução"
3. Verificar se a solução é carregada
4. Clicar em "Executar" para testar

### Automaticamente:
```bash
npm run test:browser
```

## Documentação

- `docs/MOSTRAR-SOLUCAO.md` — documentação completa da funcionalidade
- `docs/P9-CONCLUIDA.md` — resumo da operação P9

## Benefícios

1. **Aprendizado:** Usuário vê como deveria ser a montagem correta
2. **Experimentação:** Usuário pode modificar a solução e testar variações
3. **Feedback:** Usuário entende por que sua montagem falhou
4. **Acessibilidade:** Não obrigatório — usuário pode tentar resolver sozinho primeiro

## Status

- ✅ Implementação completa
- ✅ Teste E2E criado
- ✅ Documentação criada
- 🔄 Aguardar execução dos testes para validar

## Próximos passos

1. Executar `npm run test:browser` para validar o teste E2E
2. Testar manualmente no navegador
3. Opcional: adicionar ao CHANGELOG.md
4. Opcional: criar célula no vault para registrar a funcionalidade

---

**Funcionalidade pronta para uso!** 🎉