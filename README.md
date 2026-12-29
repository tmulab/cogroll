# CogRoll

Oficina e construtor 3D de máquinas de bolinha com física real (**Rapier 3D em 120 Hz** + **Three.js / WebGL 2**), **16 peças encaixáveis** e suporte bilíngue (**pt-BR / en**).

## Demo ao vivo

**https://cogroll.tmulab.org**

O site hospedado é uma **demo estática 100% client-side**:
- Não há backend, API ou banco de dados — **nada é salvo no servidor**.
- Desafios criados, montagens salvas, preferências e idioma ficam armazenados exclusivamente no `localStorage` do seu navegador, com importação e exportação em **JSON**.

## Rodar localmente

Requisitos: **Node.js `24.x`** e **npm `11.x`**.

```bash
git clone https://github.com/tmulab/cogroll.git
cd cogroll
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Abra `http://127.0.0.1:5173` no navegador.

## Comandos

```bash
npm run dev           # Servidor de desenvolvimento local (127.0.0.1)
npm run build         # Build de produção (gera dist/)
npm test              # Testes unitários e física headless (node:test)
npm run test:browser  # Testes E2E no Chromium (Playwright)
npm run typecheck     # Verificação de tipos (TypeScript estrito)
```

> Nota: `npm run typecheck` possui um erro pré-existente em `tests/e2e/editor-wind.ts` (importa `@playwright/test`, ausente em `package.json`).

## Pontos de entrada

- `index.html` — Landing page, galeria de desafios (oficiais e `localStorage`) e catálogo das 16 peças.
- `editor.html` — Oficina 3D jogável, oficina livre (`?level=sandbox_free`) e construtor de desafios (`?mode=builder`).
- `bench.html` — Bancada técnica de diagnóstico (P1).

## Documentação histórica

Os registros das etapas de desenvolvimento ficam em [docs/](docs/).
