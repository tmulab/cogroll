# Diagnóstico do Editor

**Problema relatado:** Hudson abre `http://localhost:5173/editor.html` e vê apenas uma tela com uma rampa e uma bola e um play, sem editor de tabuleiro ou barra de objetos.

## Verificações feitas

### 1. HTML carregando ✅
- `curl http://localhost:5173/editor.html` retorna HTML completo
- Canvas existe: `<canvas tabindex="0" aria-label="Tabuleiro do editor 7 por 7...">`
- Inventário existe: `<div id="inventory" role="toolbar">`
- Botões existem: Executar, Provar solução, Reiniciar, etc.

### 2. JavaScript carregando ✅
- `curl http://localhost:5173/src/editor-main.ts` retorna 200
- Vite está servindo os módulos corretamente

### 3. Build funcionando ✅
- `npm run build` termina com sucesso (apenas warning de chunk size)
- Sem erros de compilação

## Possíveis causas

### A. Erro de runtime no JavaScript
O editor pode estar crashing durante a inicialização. Possíveis causas:
- Erro ao criar a cena Three.js
- Erro ao carregar assets GLB
- Erro ao inicializar a física

### B. Assets não carregando
O editor tenta carregar GLBs de `public/assets/glb/`. Se falhar, pode estar caindo em fallback graybox.

### C. Canvas não renderizando
Pode ser problema de:
- Dimensões do canvas (width/height)
- WebGL não disponível
- Erro no loop de renderização

## Próximos passos para diagnosticar

### 1. Abrir console do navegador
Pressione `F12` no navegador e veja se há erros no console (aba "Console")

### 2. Verificar rede
Aba "Network" do DevTools — verificar se todos os recursos carregam (GLBs, texturas, etc.)

### 3. Teste com sandbox
Abrir `http://localhost:5173/editor.html?level=sandbox_free` — pode ter mais peças visíveis

### 4. Teste sem assets
Comentar temporariamente o carregamento de GLBs em `src/render/assets.ts` para ver se o graybox funciona

### 5. Verificar log do dev server
Ver se há erros no terminal onde o `npm run dev` está rodando

## Solução temporária enquanto diagnostica

**Teste com o index.html (bancada P1):**
```powershell
start http://localhost:5173/index.html
```

Este é o teste da P1 (bancada graybox) que deve funcionar sem editor completo.

## Hipótese mais provável

O editor está carregando mas há um erro de runtime que impede a renderização completa. O mais provável é:
- Erro ao inicializar Three.js ou WebGL
- Erro ao carregar algum asset
- Erro na física (Rapier WASM não carregando)

**Ação imediata:** Hudson deve abrir o console do navegador (F12) e me dizer quais erros aparecem.