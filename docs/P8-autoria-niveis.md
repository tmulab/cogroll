# P8 — Autoria de níveis (célula `p8-autoria-niveis`)

Operação: `p8-editor-avancado` · Data: 28/12/2026 · Status: aguardando aceite.

## O que foi feito

- **Novo módulo `src/persistence/custom-levels.ts`**: rascunho (`buildDraftLevel`), montagem a partir das peças posicionadas (`assembleLevel` — ids regenerados, goal derivado da peça `goal`, `inventory: []`, status `validated`, `validateLevelFull`), sanitização de id (`sanitizeLevelId`, padrão do schema) e persistência em localStorage (`saveCustomLevel`/`listCustomLevels`, espelhando o padrão de `save.ts`).
- **Modo autoria no `Editor`** (`src/build/editor.ts`): flag `authoring` permite posicionar `ball_start`/`goal`/`funnel` (`placeable: false` no catálogo) sem limite de inventário; a validação de posição (board, sobreposição, altura) continua valendo.
- **UI** (`editor.html`, `src/ui/editor-dom.ts`, `src/editor-main.ts`, `src/editor.css`): botão **Novo nível** + formulário (id, título, objetivo, colunas, linhas 3–20); botão **Editar nível** (só níveis custom); `#save` vira **Salvar nível** em autoria; inventário parametrizado (`buildInventory`/`updateInventory` aceitam lista de assets — 10 em autoria, 7 no fluxo normal).
- **Publicação local só após teste** (finish line P8): `assembleLevel` → validação → **smoke** (`createSceneSession` constrói o mundo sem erro) → localStorage → seletor. Sem o smoke, nada é gravado.
- **Boot e edição**: níveis custom carregam no startup (`?level=<custom-id>` funciona); `Editar nível` recarrega as `fixedPieces` como peças posicionadas; trocar de nível sai da autoria.

## Gates (VERIFIED 28/12/2026)

| Gate | Resultado |
|---|---|
| `npm run build` | ✅ 634 ms, 109 módulos |
| `npm run typecheck` | ✅ 0 erros |
| `npm test` | ✅ 76/76 (12 novos em `tests/unit/p8-autoria.test.ts`) |
| `npm run test:browser` | ✅ 3/3 E2E (bootstrap, editor, **p8-autoria**) |
| `node tools/cellmode/cli.mjs check` | ✅ limpo |

E2E `tests/e2e/p8-autoria.ts`: criar nível, exigir goal, publicar (smoke), persistir via localStorage, recarregar a página, editar (fixedPieces → peças) e recusar id duplicado.

## Limitações (MVP — registradas, não escondidas)

- **Inventário do nível publicado = `[]`**: níveis custom são montagens fixas jogáveis (bola + peças fixas + goal); edição de inventário fica para iteração futura.
- Teclado `1–7` seleciona só as 7 placeáveis; `ball_start`/`goal`/`funnel` ficam no painel (botões nativos tabuláveis).
- Importar JSON de um nível custom ainda exige o id em `LEVELS` (comportamento de import existente, reaproveitado).
- Trocar de nível durante a autoria descarta o rascunho não salvo (sem aviso de descarte).
- `Exportar` durante autoria exporta o rascunho transitório (`fixedPieces` vazias).

## Decisões

- Níveis custom vivem em **localStorage** (`oficina-mecanica:custom-level:<id>` + índice `oficina-mecanica:custom-levels`); `specs/`, `levels/` e `src/levels/` **intactos** (pack da operação exige yes para mutá-los).
- Goal designado pela peça com `assetId: 'goal'` — rederivado a cada publicação (ids regenerados como `fixed_N`), o que torna a edição robusta a reordenação.
- `fixedPieces ≥ 2` (schema `minItems`) com mensagem amigável antes da validação Ajv.

## Próximos passos

- Aceite de Hudson → célula ✔.
- Candidatos naturais: edição de inventário na autoria; célula `p8-prova-solucao` (prova de solução automática + fixture por peça).