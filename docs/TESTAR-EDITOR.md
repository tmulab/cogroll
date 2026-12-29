# Como testar o editor agora

## Problema
Ao abrir `http://localhost:5173/editor.html`, você vê apenas uma tela com uma rampa e uma bola e um play, sem o editor completo.

## Diagnóstico rápido

### 1. Abra o console do navegador
Pressione `F12` e veja a aba "Console". Procure por erros em vermelho.

### 2. Verifique se há erros de rede
Aba "Network" — veja se todos os recursos carregam (status 200).

### 3. Teste com o index.html (bancada P1)
```powershell
start http://localhost:5173/index.html
```

Este deve mostrar a bancada graybox da P1 ( teste físico básico).

## O que você DEVERIA ver no editor

### Layout esperado:
1. **Topo:** Título "Oficina Mecânica" + objetivo do nível
2. **Centro:** Canvas 3D com grade 7×7 (tabuleiro de madeira)
3. **Abaixo do canvas:** 
   - Inventário com botões das peças (Reta, Rampa, Curva, Mola, Ponte, Tubo, Soprador)
   - Comandos: Seletor de nível, Novo nível, Câmera, Som, Movimento, Executar, etc.
4. **Rodapé:** Status ("Modo edição — monte o percurso") + parâmetros

### Se você vê apenas "uma rampa e uma bola e um play":
Isso sugere que:
- O canvas está renderizando (vê a rampa/bola)
- Mas o inventário e comandos não estão aparecendo
- Ou a UI está quebrada

## Soluções possíveis

### Opção A: Recarregar a página
1. Pressione `Ctrl+Shift+R` (hard reload)
2. Ou feche e abra o navegador novamente

### Opção B: Limpar cache do localStorage
1. Abra o console (F12)
2. Vá em "Application" > "Local Storage"
3. Clique com botão direito > "Clear"
4. Recarregue a página

### Opção C: Testar em outro navegador
Tente Chrome, Firefox ou Edge para ver se o problema persiste.

### Opção D: Verificar se o dev server está rodando corretamente
No terminal onde rodou `npm run dev`, veja se há erros.

## Próximos passos

**Me diga o que você vê:**
1. O console do navegador (F12) mostra algum erro?
2. O `http://localhost:5173/index.html` funciona?
3. Você consegue ver o inventário (barra com objetos) ou só o canvas?

Com essas informações posso diagnosticar melhor o problema.