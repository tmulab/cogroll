# 🔧 Debug do Editor — O que verificar

## Problema
Editor mostra apenas "uma rampa e uma bola e um play" — sem tabuleiro ou barra de objetos.

## Checklist de diagnóstico

### 1. Console do navegador (F12)
Abra o console e procure por:
- ❌ Erros em vermelho
- ⚠️ Warnings em amarelo
- 📝 Logs de depuração

**Possíveis erros:**
- `WebGL not supported` → navegador sem WebGL
- `Failed to load asset` → GLB/thumbnail não encontrando
- `Cannot read property of undefined` → erro de runtime no JavaScript
- `THREE.WebGLRenderer: Context Lost` → problema de WebGL

### 2. Verificar se o tabuleiro está renderizando
No editor, você deve ver:
- ✅ Grade 7×7 de madeira (cor #d6b183)
- ✅ Base azul-escura (#263b55)
- ✅ Bola laranja (#f68a17) no início
- ✅ Rampa/prata se houver peças posicionadas

**Se você vê apenas a rampa e a bola:** O canvas está renderizando, mas a UI ao redor não aparece.

### 3. Verificar a UI (inventário e comandos)
Abaixo do canvas, você deve ver:
- ✅ Botões do inventário (Reta, Rampa, Curva, Mola, Ponte, Tubo, Soprador)
- ✅ Seletor de nível (Tutorial 0, Level 001, Wind 001, Sandbox)
- ✅ Botões de comando (Executar, Reiniciar, Salvar, etc.)

**Se você NÃO vê esses botões:** O HTML está presente mas o CSS pode estar escondendo ou o JavaScript não está executando `refresh()`.

### 4. Teste com index.html
```powershell
start http://localhost:5173/index.html
```

Este é o teste da P1 (bancada graybox). Se funcionar, o problema é específico do editor.

### 5. Verificar Network (F12 → Network)
Recarregue a página (F5) e veja:
- Todos os recursos carregam com status 200?
- Algum arquivo está com 404 ou erro?
- Os GLBs de `public/assets/glb/` estão sendo requisitados?

## Soluções rápidas

### A. Hard reload
```
Ctrl+Shift+R (Chrome/Edge/Firefox)
ou
Ctrl+F5 (Chrome/Edge)
```

### B. Limpar cache do localStorage
```
F12 → Application → Local Storage → http://localhost:5173
Clique com botão direito → Clear
Recarregue a página
```

### C. Verificar se o dev server está rodando
No terminal onde rodou `npm run dev`, veja se há erros.

### D. Teste em modo anônimo
Abra em janela anônima para descartar extensões/cache.

### E. Teste outro navegador
Chrome, Firefox, Edge.

## O que me responder

**Responda estas perguntas:**

1. **Console (F12):** Tem algum erro em vermelho? Se sim, qual é a mensagem?
2. **index.html:** A bancada P1 funciona? Você vê a bola caindo na rampa?
3. **Editor - grade:** Você vê a grade de madeira (tabuleiro)?
4. **Editor - botões:** Você vê os botões do inventário (Reta, Rampa, etc.)?
5. **Network (F12):** Algum recurso está com erro 404?

Com essas respostas, eu consigo diagnosticar exatamente o problema.