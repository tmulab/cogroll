# P8 — Prova de solução (célula `p8-prova-solucao`)

Operação: `p8-editor-avancado` · Data: 28/12/2026 · Status: aguardando aceite.

## O que foi feito

- **Registro de soluções `src/domain/solutions.ts`**: `LEVEL_SOLUTIONS` mapeia nível → fixture de referência (lê `tutorialSolution`/`challenge1Solution`/`windSolution` de `src/levels/`, sem mutar); `hasSolution` e `solutionPieces` (specs → peças com params).
- **Botões no editor** (`editor.html`, `src/ui/editor-dom.ts`, `src/editor-main.ts`):
  - **Provar solução**: roda a montagem atual headless (`createSceneSession` + step até o fim, sem render) e reporta evidência — fase, tick, velocidade e posição — no `output` (flash) e no `#parameters` (persistente).
  - **Provar fixture**: roda a fixture de referência do nível atual; visível só quando o nível tem fixture (`tutorial_0`, `level_001`, `wind_001`).
  - Ambos desabilitados fora do modo edição e em autoria (o rascunho ainda não tem `goal.pieceId` válido — registrado em limitações).
- **Suíte de fixtures `tests/physics/fixture-proof.test.ts`** (8 testes): S-01 registro cobre os 3 níveis com fixture; S-02 `solutionPieces` converte specs com params; S-03 cada fixture **vence** headless; S-04 cada composição de falha **não resolve** (tutorial 1 falha, challenge1 3, wind 3).
- **E2E `tests/e2e/p8-prova.ts`**: fixture do tutorial vence com evidência (`tick N · v X m/s`), montagem vazia reporta "Sem solução", visibilidade do botão de fixture por nível (`level_001` visível, `sandbox_free` oculto).

## Cobertura de fixture por família (auditoria — "cada peça tem fixture")

| Família | Onde tem fixture |
|---|---|
| ball_start | P-02 (queda/rolamento/bacia) + `spawnPoint` |
| straight_track | fixtures tutorial_0 e wind_001 |
| slope_track | fixtures tutorial_0, level_001 e wind_001 |
| curved_track | P-03 "curva W→S guia a bola pelo arco real" (tests/physics/wind.test.ts) |
| spring_launcher | fixture level_001 + P-04 + L-01 (10×) |
| bridge | P-03 "ponte com montagem válida" (tests/physics/wind.test.ts) |
| transparent_tube | P-03 "tubo não atravessado" (tests/physics/wind.test.ts) |
| fan | fixtures wind_001 (solução + 2 falhas) + P-05 |
| funnel | L-01 (captura no funil do level_001) |
| goal | P-02/L-01 (captura) |

**Veredito: 10/10 famílias do catálogo têm ao menos um fixture** (solução de nível, composição de falha ou teste dedicado). grid_board/marble não são peças do catálogo (são o tabuleiro e a esfera).

## Gates (VERIFIED 28/12/2026)

| Gate | Resultado |
|---|---|
| `npm run build` | ✅ 426 ms |
| `npm run typecheck` | ✅ 0 erros |
| `npm test` | ✅ 92/92 (8 novos em fixture-proof.test.ts) |
| `npm run test:browser` | ✅ 5/5 E2E (novo p8-prova.ts) |
| `node tools/cellmode/cli.mjs check` | ✅ limpo |

## Limitações (registradas)

- Prova indisponível **em autoria**: o rascunho não tem `goal.pieceId` válido até publicar; a publicação segue com o smoke da célula p8-autoria-niveis.
- Prova plena de níveis custom (fixture do autor) exige **inventário editável na autoria** — fica para iteração futura (limitação herdada do MVP de autoria).
- `sandbox_free` não tem fixture (goal 'none') — botão de fixture oculto; "Provar solução"roda até o limite e reporta sem solução (honesto).
- Guard de 7200 ticks (60 s a 120 Hz) como backstop; a sessão já termina sozinha em `simulationLimitSeconds`.

## Decisões

- Fixture de referência vive em `src/levels/*.ts` (existente); o registro novo só **lê** (src/levels/ intacto — pack da operação).
- Evidência da prova vai para `#parameters` (persistente) + flash no `output` (resumo).
- Auditoria de cobertura por família como tabela neste doc (as fixtures existentes já cobriam 10/10 — nenhum teste novo de peça foi necessário).

## Próximos passos

- Aceite de Hudson → célula ✔.
- Restante da operação: `p8-novos-mecanismos` (última célula planejada — escopo a definir junto com Hudson).