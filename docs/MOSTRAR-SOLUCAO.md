# 🎯 Funcionalidade: Mostrar Solução

## O que foi adicionado

Botão **"Mostrar solução"** no editor que carrega a solução de referência para o usuário ver como deveria ser a montagem.

## Funcionalidade

### Comportamento:
1. Usuário abre o editor em um nível que tem solução de referência (tutorial_0, level_001, wind_001)
2. Botão "Mostrar solução" aparece ao lado de "Provar fixture"
3. Ao clicar, o editor:
   - Limpa as peças atuais
   - Carrega a solução de referência (`solutionPieces(currentLevel.id)`)
   - Mostra mensagem: "Solução de referência carregada. Clique em 'Executar' para testar ou 'Reiniciar' para editar."
4. Usuário pode:
   - Clicar em "Executar" para testar a solução
   - Clicar em "Reiniciar" para voltar ao modo edição
   - Modificar a montagem se quiser

### Quando o botão aparece:
- ✅ Visível apenas em modo edição (`mode === 'editing'`)
- ✅ Visível apenas se o nível tem solução (`hasSolution(currentLevel.id)`)
- ✅ Oculto em modo autoria (`authoring === true`)
- ✅ Oculto em sandbox_free (não tem solução de referência)

## Implementação

### Arquivos modificados:

1. **`editor.html`:**
   - Adicionado botão `<button id="show-solution" hidden>Mostrar solução</button>`

2. **`src/ui/editor-dom.ts`:**
   - Adicionado `showSolution: document.querySelector<HTMLButtonElement>('#show-solution')!`

3. **`src/editor-main.ts`:**
   - Adicionada lógica para mostrar/ocultar botão em `refresh()`
   - Adicionada função `showSolution()` que carrega a solução de referência
   - Adicionado event listener no botão

4. **`src/domain/solutions.ts`:**
   - Já existia: `hasSolution()` e `solutionPieces()` (não modificado)

### Código da função `showSolution()`:

```typescript
function showSolution() {
  if (!hasSolution(currentLevel.id)) return;
  const solution = solutionPieces(currentLevel.id);
  // Limpa as peças atuais e carrega a solução de referência
  editor.pieces.length = 0;
  for (const piece of solution) {
    editor.place(piece.assetId, piece.cell, piece.anchorHeightSteps, piece.yawQuarterTurns, piece.params);
  }
  selectedPiece = null;
  selectedAsset = null;
  refresh();
  status.flash('Solução de referência carregada. Clique em "Executar" para testar ou "Reiniciar" para editar.');
}
```

## Testes

### Teste E2E criado:
- **`tests/e2e/show-solution.ts`:**
  - Testa que o botão aparece em níveis com solução
  - Testa que o botão não aparece em sandbox
  - Testa que a mensagem de status aparece ao clicar
  - Testa que as peças são carregadas corretamente

### Executar testes:
```bash
npm run test:browser
```

## Uso

1. Abrir o editor: `http://localhost:5173/editor.html`
2. Selecionar um nível com solução (tutorial_0, level_001, wind_001)
3. Clicar em "Mostrar solução"
4. A solução de referência é carregada no editor
5. Clicar em "Executar" para testar ou "Reiniciar" para editar

## Benefícios

1. **Aprendizado:** Usuário pode ver como deveria ser a montagem correta
2. **Experimentação:** Usuário pode modificar a solução e testar variações
3. **Feedback:** Usuário entende por que sua montagem falhou
4. **Acessibilidade:** Não obrigatório — usuário pode tentar resolver sozinho primeiro

## Próximos passos

- ✅ Implementação completa
- ✅ Teste E2E criado
- 🔄 Aguardar execução dos testes para validar
- 📝 Documentar no CHANGELOG.md (opcional)