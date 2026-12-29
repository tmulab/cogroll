# 🎮 Como Jogar Agora — Guia Rápido

## O problema
Você abriu `http://localhost:5173/editor.html` e vê apenas uma rampa, uma bola e um botão play.

## Diagnóstico em 3 passos

### Passo 1: Abra o console do navegador
Pressione `F12` e clique na aba "Console"

**Me diga:** Aparece algum erro em vermelho?

### Passo 2: Teste a bancada P1 (index.html)
```powershell
start http://localhost:5173/index.html
```

**Me diga:** Esta página funciona? Você vê uma rampa e uma bola caindo?

### Passo 3: Veja o que está visível no editor
No editor (`http://localhost:5173/editor.html`), você consegue ver:

- [ ] **Grade 7×7 de madeira** (tabuleiro)?
- [ ] **Barra de inventário** com botões (Reta, Rampa, Curva, etc.)?
- [ ] **Botões de comando** (Executar, Reiniciar, Salvar, etc.)?
- [ ] **Seletor de nível** (Tutorial 0, Level 001, etc.)?

## O que deveria aparecer

### Layout completo do editor:
```
┌─────────────────────────────────────────┐
│ Oficina Mecânica · Tutorial 0 · ...     │  ← Header
├─────────────────────────────────────────┤
│                                         │
│         [Canvas 3D com grade]           │  ← Tabuleiro
│              (7×7 madeira)              │
│                                         │
├─────────────────────────────────────────┤
│ [Reta] [Rampa] [Curva] [Mola] ...      │  ← Inventário
│ [Tutorial 0 ▼] [Executar] [Reiniciar]  │  ← Comandos
├─────────────────────────────────────────┤
│ Modo edição — monte o percurso          │  ← Status
└─────────────────────────────────────────┘
```

## Possíveis causas

### A. Erro de JavaScript
- Abra o console (F12) e veja se há erros
- Possível causa: WebGL não disponível, asset não carregando, etc.

### B. CSS/Layout quebrado
- O canvas pode estar renderizando mas a UI ao redor não aparece
- Tente: `Ctrl+Shift+R` (hard reload)

### C. Assets não carregando
- Os GLBs estão em `public/assets/glb/` ✅ (verificado)
- Os thumbnails estão em `public/assets/thumbnails/` ✅ (12 arquivos)

## Soluções rápidas para testar

### 1. Hard reload
```
Ctrl+Shift+R (Chrome/Edge/Firefox)
```

### 2. Limpar cache
```
F12 → Application → Local Storage → Clear
```

### 3. Teste em modo anônimo
Abra em janela anônima para descartar extensões/cache

### 4. Teste outro navegador
Chrome, Firefox, Edge

## Próximos passos

**Responda estas 3 perguntas:**

1. **Console (F12):** Tem erro em vermelho? Se sim, qual?
2. **index.html:** A bancada P1 funciona?
3. **Editor:** Você vê a grade de madeira? Vê os botões do inventário?

Com essas respostas eu consigo diagnosticar exatamente o que está acontecendo e propor uma solução.