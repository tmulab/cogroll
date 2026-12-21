# Oficina Mecânica — Desenvolvimento (P1)

**Bancada graybox 7×7**: clique em **Executar** e observe a faixa da esfera ao descer a rampa. O tempo passa a 0,5× para facilitar a observação. Pause, continue ou reinicie para repetir. Arraste na cena para orbitar e use a roda para zoom (teclado com foco na cena: setas e `+`/`-`). **Enquadrar tabuleiro** restaura a câmera.

Cena fixa de demonstração, sem editor ou nível jogável. Medidas, critérios e limites em [docs/P1.md](docs/P1.md).

## Ambiente e gerenciador

- **Node.js:** `24.24.0` (exigido `24.x` em `package.json`; executado localmente sem alterar o Node global `26.15.1` via `npm exec --yes --package=node@24.24.0 --package=npm@11.21.3 -- ...`)
- **Gerenciador de pacotes:** `npm@11.21.3` (com `package-lock.json` travado)
- **React:** não adotado em P0 (tela única de diagnóstico sem interação)
- **Testes:** `node:test` nativo do Node 24 (substitui Vitest em P0) + Playwright `1.66.0` (Chromium 160 em cache)
- **Licenças e versões diretas:** ver [docs/P0.md](docs/P0.md)

## Comandos

Prefixe com `npm exec --yes --package=node@24.24.0 --package=npm@11.21.3 --` se o Node global não for 24.x:

```powershell
# Instalar dependências reproduzíveis (sem rodar scripts de terceiros)
npm ci --ignore-scripts --no-audit --no-fund

# Servidor de desenvolvimento local (127.0.0.1)
npm run dev

# Verificação de tipos (TypeScript estrito)
npm run typecheck

# Build de produção (gera dist/)
npm run build

# Contratos locais e física headless (queda, rampa, captura e reset)
npm test

# Fluxo no Chromium via Vite in-process (opcional: $env:P1_SCREENSHOT='docs/p1-bench.png')
npm run test:browser
```

## Estrutura

```text
src/
  physics/world.ts      # Inicialização Rapier3D (gravidade -9.81 m/s², passo 1/120 s)
  physics/session.ts    # Sessão Rapier, snapshots, sensor e reset
  domain/bench.ts       # Caixas estáticas e estado inicial em SI
  render/bench.ts       # Three.js e câmera ortográfica orbitável
  main.ts               # Controles e acumulador de passo fixo
  tokens.css / style.css
tests/
  unit/kit.test.ts      # Valida o schema e os exemplos em specs/ e levels/
  physics/gravity.test.ts # Queda livre headless por 12 ticks (0,1 s)
  physics/bench.test.ts # Rolagem, captura, controle negativo e repetição após reset
  e2e/bootstrap.ts      # WebGL 2 + Rapier e fluxo da bancada no Chromium
docs/
  P0.md                 # Decisões, licenças, evidências e registro da importação
  p0-bench.png          # Captura histórica da bancada sem simulação
  P1.md                 # Medições e verificação do fluxo atual
  p1-bench.png          # Captura real do Chromium após a chegada
```

## Kit local e arquivos preservados

- `npm test` usa os JSON de `specs/` e `levels/`, sem depender do ZIP nem de `Downloads`. Os 17 arquivos importados foram conferidos byte a byte; veja o registro em [docs/P0.md](docs/P0.md).
- Os originais do kit estão em [docs/KIT_AGENTS.md](docs/KIT_AGENTS.md) e [docs/KIT_README.md](docs/KIT_README.md). O `AGENTS.md` da raiz continua sendo o do Cellular Mode, e este README permanece o guia de desenvolvimento. `docs/PROMPT-OPENCODE-GPU.md` e `docs/referencia-whizzball.jpg` foram preservados.
- O build (`dist/`) não inclui documentos, arte de referência nem soluções candidatas.
