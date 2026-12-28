# P8 — Parâmetros por peça (célula `p8-parametros-peca`)

Operação: `p8-editor-avancado` · Data: 28/12/2026 · Status: aguardando aceite.

## O que foi feito

- **Novo módulo `src/domain/params.ts`**: specs dos parâmetros ajustáveis por peça — `spring_launcher` (springK 5–45 N/m, compression 0,01–0,04 m, angleDeg 15–60°) e `fan` (airSpeed 0–8 m/s, nozzleYawOffsetDeg ±45°). Faixas e defaults vêm dos próprios mecanismos (`spring.ts`/`wind.ts`) — nenhuma cópia de números. `effectiveParam` segue a mesma ordem de merge da física (`piece.params > locks > fallback`); `clampParam` mantém a UI dentro da faixa.
- **`Editor`** (`src/build/editor.ts`): `place()` aceita `params` opcionais (5º argumento); novo `setParams(id, patch)` faz merge em `piece.params` (sem push de undo — undo continua cobrindo posicionamento).
- **UI** (`editor.html`, `src/ui/editor-dom.ts`, `src/editor-main.ts`, `src/editor.css`): painel `#param-panel` aparece ao selecionar peça com specs (modo edição); um input por spec (min/max/step/unit, aria-label); parâmetros travados por `rules.parameterLocks` ficam desabilitados; digitação fora da faixa é clampada ao aplicar e corrigida no blur. Reconstrução do painel só quando a peça selecionada muda (edição ao vivo não perde foco).
- **Física sem alteração**: `springParams`/`fanParams` já consomem `piece.params` — o painel só escreve onde a física já lê. Nenhum mecanismo foi tocado.
- **Correção de gap existente (descoberta pelo E2E)**: o boot do editor **não restaurava a montagem salva** — `loadLocal` só era chamado em `switchLevel`, então reload descartava peças colocadas. Agora o init restaura `loadLocal(currentLevel)` (com params). Sem isso, "parâmetros sobrevivem a reload" era impossível.

## Persistência

- `place(..., params)` → `piece.params` → `createSave`/`exportAssembly` (spread já preservava) → `importAssembly` → `switchLevel`/boot restore agora passam `p.params` ao `editor.place`. Parâmetros sobrevivem a: save local + reload, export/import de montagem, e autoria (enterAuthoring também restaura params).

## Gates (VERIFIED 28/12/2026)

| Gate | Resultado |
|---|---|
| `npm run build` | ✅ 807 ms |
| `npm run typecheck` | ✅ 0 erros |
| `npm test` | ✅ 84/84 (8 novos em `tests/unit/p8-parametros.test.ts`) |
| `npm run test:browser` | ✅ 4/4 E2E (novo `p8-parametros.ts`) |
| `node tools/cellmode/cli.mjs check` | ✅ limpo |

E2E `tests/e2e/p8-parametros.ts` (sandbox_free): painel mola (3 inputs) e soprador (2 inputs), edição dentro da faixa, clamp 100→45 N/m, save + reload restaura params, fan airSpeed 6.

## Limitações (registradas)

- `eta` da mola **não é editável** (constante física do modelo energético, docs/04 §4 — "proibido ajustar v para acertar o funil").
- Parâmetro travado por `parameterLocks` que já tenha valor em `piece.params` (nível importado): a física usa o valor da peça (merge existente `{ ...locks, ...params }`); a UI mostra o efetivo e desabilita a edição. Sem mudança na semântica de física.
- Undo não cobre ajustes de parâmetro (só posicionamento); um undo após editar params restaura o snapshot anterior (incl. params velhos).
- Painel só em modo edição (não durante execução/pausa).

## Decisões

- Specs em `src/domain/params.ts` derivando faixas de `spring.ts`/`wind.ts` (fonte única, sem drift).
- `setParams` sem push de undo (decisão de escopo do undo — registrado em limitações).
- Boot restore adicionado como correção de gap existente (decisão registrada na célula; mudança de comportamento benéfica: save+reload agora funciona como o usuário espera).

## Próximos passos

- Aceite de Hudson → célula ✔.
- Candidato: célula `p8-prova-solucao` (prova de solução automática + fixture por peça — último item da finish line antes de `p8-novos-mecanismos`).