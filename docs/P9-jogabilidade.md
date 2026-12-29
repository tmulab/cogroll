# P9 — Estado de Jogabilidade

**Data:** 2026-12-28 · **Contexto:** Hudson pediu "preciso poder jogar, receber um desafio, construir e rodar para saber como estamos no caminho para ter o app funcional"

## O que já funciona (VERIFIED)

### 1. Editor funcional (`http://localhost:5173/editor.html`)

**Seletor de níveis (4 disponíveis):**
- ✅ **Tutorial 0** — Ligue início à chegada com rampas (inventário: 2 rampas + 2 retas)
- ✅ **Level 001** — Desafio da mola (inventário: peças para mola)
- ✅ **Wind 001** — Desafio de vento (inventário: 2 rampas + 2 retas + 1 soprador)
- ✅ **Sandbox** — Oficina livre (7 peças placáveis, sem objetivo)

**Funcionalidades do editor:**
- ✅ Posicionar peças no grid 7×7
- ✅ Girar peças (tecla `R` ou botão)
- ✅ Excluir peças (tecla `Delete` ou botão)
- ✅ Executar simulação física (botão "Executar")
- ✅ Reiniciar simulação (botão "Reiniciar")
- ✅ Ver status: "Bola em movimento", "Bola capturada na chegada", "Sem captura — ajuste e tente de novo"
- ✅ Salvar montagem local (localStorage)
- ✅ Exportar/Importar montagem (JSON)
- ✅ Provar solução automática (botão "Provar solução" / "Provar fixture")
- ✅ Presets de câmera (3/4, Topo, Lateral)
- ✅ Som e movimento reduzido (preferências persistidas)

### 2. Física funcional

**Mecânicas implementadas e testadas:**
- ✅ Gravidade (bola desce rampas)
- ✅ Mola dinâmica (junta prismática, trava, força elástica)
- ✅ Vento (campo regional, arrasto, decaimento linear)
- ✅ Ponte (deck elevado, bola passa sobre vão)
- ✅ Tubo (casca segmentada, sem atravessamento)
- ✅ Curva W→S (arco real 90°, raio 0.1 m)

**Testes passando:** 93/93 (npm test)

### 3. Níveis jogáveis

**Tutorial 0:**
- ✅ Solução de referência existe (`src/levels/tutorial.ts`, `tutorialSolution`)
- ✅ Teste passa: bola desce rampas e vence o goal

**Level 001 (desafio da mola):**
- ✅ Solução de referência existe (`src/levels/challenge1.ts`)
- ✅ Teste passa: mola lança bola e captura no funil (10x determinístico)

**Wind 001 (desafio de vento):**
- ✅ Solução de referência existe (`src/levels/wind.ts`, `windSolution`)
- ✅ Teste P-05 passa: ar ligado vs desligado (com ar ligado, resolve em 235 ticks)
- ✅ Teste P-09 passa: 10 execuções determinísticas (captura robusta)

## O que falta para ser "app funcional"

### Prioridade alta (jogabilidade completa)

1. **Solução visível no editor?**
   - ❌ Soluções de referência existem nos testes mas não são visíveis na UI
   - ❌ Usuário não consegue ver "como deveria ser" antes de tentar
   - ✅ Botão "Provar fixture" testa a solução de referência headless

2. **Feedback visual durante a simulação?**
   - ❓ Bola está visível? Trajetória visível?
   - ❓ Guarda-chuva de debug (mostrar força de vento, força da mola)?

3. **Tutorial guiado?**
   - ❌ Não há instruções passo-a-passo para o primeiro nível
   - ❌ Usuário não sabe o que fazer ao abrir o editor pela primeira vez

### Prioridade média (polimento)

4. **Editor de níveis custom (P8)?**
   - ✅ Modo autoria existe (botão "Novo nível")
   - ✅ Salvar/publicar com smoke test
   - ❓ Editar níveis existentes?

5. **Progressão?**
   - ❌ Não há sistema de "níveis desbloqueados"
   - ❌ Não há pontuação/estrelas

6. **Mobile/touch?**
   - ❓ Editor funciona em tablet/mobile?

## Recomendação para Hudson

**Opção A:** Abrir o editor agora e testar os 4 níveis
- Vantagem: você vê exatamente o que funciona e o que falta
- Comando: `http://localhost:5173/editor.html?level=tutorial_0`
- Depois testar: `?level=level_001`, `?level=wind_001`, `?level=sandbox_free`

**Opção B:** Criar um "modo demo" com tutorial guiado
- Vantagem: usuário novato consegue jogar sem frustração
- Tempo: ~30-60 minutos para criar UI de tutorial

**Opção C:** Focar em polimento visual (feedback durante simulação)
- Vantagem: jogo fica mais divertido/deeper
- Tempo: ~1-2 horas para adicionar traces visuais, forças, etc.

**Opção D:** Continuar P9 (ponte, vento, integração, editor de vento)
- Vantagem: completa a finish line da operação atual
- Tempo: ~2-3 células restantes

---

## Próximos passos sugeridos

1. **Você abre o editor agora** e testa os 4 níveis
2. **Você me diz o que está claro/confuso** sobre a jogabilidade
3. **Decidimos juntos** qual a próxima célula/feature mais importante

**Comando para testar:**
```powershell
# Tutorial 0
start http://localhost:5173/editor.html?level=tutorial_0

# Level 001 (mola)
start http://localhost:5173/editor.html?level=level_001

# Wind 001 (vento)
start http://localhost:5173/editor.html?level=wind_001

# Sandbox (oficina livre)
start http://localhost:5173/editor.html?level=sandbox_free
```