# 05 — Arquitetura técnica e contratos

## 1. Estratégia

Frontend web desktop, código original. Stack proposta: TypeScript + Vite + Three.js + Rapier3D (WASM). Escolher versões estáveis compatíveis verificando documentação oficial no início de P0; fixar lockfile. React é opcional para camada de UI (decidir em P0; recomendado quando controles e inspetores se tornarem complexos). Não misturar dois loops de simulação. Se React for adotado, mudanças rápidas de pose não passam pelo estado React a cada frame.

Testes propostos: Vitest (unidades e integrações headless, ou ferramenta equivalente documentada) e Playwright (browser). Não requer backend ou banco. Persistência local opcional com localStorage e exportação/importação de JSON. Servir assets localmente; sem CDN obrigatório.

Referência de código: xyz2357/marble-run (consultado anteriormente, MIT no momento da pesquisa) e Kinetic Lab; estudar princípios de encaixe, passo fixo e validação. Começar do zero, não clonar o jogo como produto nem importar assets ou código sem análise da licença e atribuição apropriada.

## 2. Separação de domínios

| Módulo | Responsabilidade |
|---|---|
| domain | tipos, catálogo, documento de cena, regras e transformações |
| build | grade, ocupação em altura, ports, validação, inventário, undo/redo |
| physics | mundo, corpos/colliders, passo fixo, reset, consulta read-only; adaptador Rapier |
| mechanisms | contratos de atuadores, mola, soprador, start/goal |
| render | Three.js, cena, GLBs, luz, câmera, snapshots de poses, previews |
| ui | inventário, controles, inspetor, feedback e acessibilidade |
| levels | validação/carregamento do nível, objetivos, fixtures |
| persistence | schema versionado, import/export e storage local |
| tests | casos unitários, integração física e E2E |

A fonte de verdade da montagem é o documento de cena, imutável ou com comandos transacionais. Ao executar, ele é usado para construir um mundo físico independente. Renderização mostra snapshots do mundo; nunca altera diretamente a física. Editor só altera a cena quando não estiver executando. O usuário pode voltar a editar, recriando o mundo.

Fluxo:

```mermaid
flowchart TD
    UI[Interface] --> CMD[Comandos de edição]
    CMD --> DOC[Documento de cena]
    DOC --> RULES[Validação de grade e inventário]
    RULES --> DOC
    DOC --> WORLD[Instanciar mundo físico]
    WORLD --> STEP[Passos fixos + mecanismos]
    STEP --> SNAP[Snapshots e eventos]
    SNAP --> VIEW[Renderizador 3D]
    SNAP --> SCORE[Validador de objetivo]
    SCORE --> UI
    DOC --> SAVE[Persistência JSON]
```

## 3. Estrutura de código proposta

```text
src/
  domain/             # tipos e catálogo, sem DOM ou Three obrigatório
  build/              # comandos editáveis, grade, ports, inventário
  physics/            # adaptador Rapier, loop, bodies, colisores
  mechanisms/         # comportamento por peça, sem regras visuais
  render/             # scene, camera, assets, ghosts, trajetória
  levels/             # load/validate, goals, presets
  persistence/        # serialization e storage
  ui/                 # controles e acessibilidade
  main.ts             # composição / bootstrap
tests/
  unit/
  physics/
  e2e/
public/assets/        # GLB e material para o browser
docs/                  # documentação deste pacote
specs/                 # fontes de contratos
levels/                # níveis originais, fixtures
references/            # concept art, não embarcar no build final por padrão
assets/                # fonte .blend e pipeline; não publicar bruto
```

Não criar camadas apenas pelo nome. Infra física deve rodar headless. Worker dedicado pode ser incorporado após o loop principal funcionar, se medições justificarem. Não implementar backend, ECS complexo ou multithreading por antecipação.

## 4. Documento de cena

Um nível possui board, bola, peças fixas, inventário, regras de edição e critérios de objetivo. Um save de jogador referencia levelId e versão e inclui apenas as peças colocadas + suas configs; parâmetros fixos não podem ser substituídos por save inválido. Validação JSON Schema estrutura + validação semântica em código.

Campos da instância:
- id único e estável dentro da montagem.
- assetId (chave do catálogo inicial).
- cell: c, r inteiros, dentro do board.
- anchorHeightSteps: altura do root em unidades H; 0 a um máximo definido pelo nível.
- yawQuarterTurns: 0,1,2,3; 0 = porta canônica +X; 1 = +Z; 2 = -X; 3 = -Z. Não confundir com sinal matemático do motor (conversão testada).
- params: apenas chaves/tipos/ranges definidos no catálogo e nas regras do nível.

Transformar pontos usando rotação do referencial do jogo e translação da âncora. Rotação 1, no plano (x,z), transforma (x,z) em (-z,x); a invariante yaw não depende da câmera.

## 5. Grade, slots e ports

- Cada asset declara footprint relativo ao root, incluindo possíveis células múltiplas. Rotacionar cada offset inteiro antes de somar à célula âncora.
- Para MVP, ocupação conservadora por footprint + intervalo de altura ou caixas locais. Pontes podem ter travessia sobre estruturas se a validação física e o intervalo de folga permitirem; se não implementado, bloquear a sobreposição e declarar limitação no UI.
- Port = posição local em m na linha de centro da bola, normal/direção cardinal para interfaces passivas (alinhadas à grade), tipo in/out/both. O par conectado tem posições compatíveis dentro da tolerância e direções opostas. Ports para salto são marcadores release/receiver (não são conexão rígida e não exigem coincidência).
- Nunca mover bola para o porto de saída. Ports ajudam o editor; a trajetória deriva do contato.
- Modelo canônico com progresso de -X para +X, exceto curva W→S, que recebe em -X e sai para +Z, e partes que necessitam orientação própria. Configs de altura podem alterar geometria/ports segundo variantes.
- Tamanho H define elevação de root, não permite escalar livremente um GLB. Ao alterar altura, mover root e selecionar suportes do kit adequados; evitar objetos visualmente flutuando.
- Definir funções puras locais: `rotateCellOffset`, `worldPort`, `occupiedBounds`, `validatePlacement`, `availableInventory` e testar rotações, células de borda e alturas.

### Catalog v0.1

`specs/asset_catalog.json` define props dimensionais e contratos, não constitui malha. Atributos de ports e altura são configurações de partida. O pipeline pode gerar catálogo definitivo a partir de fonte TypeScript/JSON após revisão, mas não manter duas fontes da verdade.

## 6. Estado do jogo

| Estado | Transições permitidas |
|---|---|
| EDITING | comandos de edição; RUNNING quando documento válido |
| RUNNING | PAUSED, SOLVED, FAILED, reset a EDITING |
| PAUSED | RUNNING, EDITING via reset; avanço manual (sem editar montagem) |
| SOLVED | EDITING via reset ou próximo nível |
| FAILED | EDITING via reset, preservar montagem |

Executar constrói snapshot inicial. Reset reconstrói estado, preservando documento de montagem e histórico de edição. Não confundir reset físico com limpar tabuleiro. Adotar comandos `Place/Move/Rotate/Remove/SetParam`, undo/redo apenas de edição.

Exemplo de fronteiras conceituais (não são ainda assinaturas implementadas):
- SceneRepository: load/save/export, validação.
- PhysicsSession: create(scene), fixedStep(), snapshot(), drainEvents(), reset(), dispose().
- MechanismController: onFixedStep(context), reset(), describeForces() opcional.
- GoalEvaluator: onStep(sensors, ballState, dt), result; dados de nível e estado, sem lógica de render.
- Renderer: render(snapshot, viewState); interação gera comandos explicitamente.
- AssetRegistry: catalog, visual descriptors, collision descriptors, ports, parameter schema.

## 7. Segurança, compatibilidade e validação de dados

Import é local JSON, nunca executar código do nível. Validar tamanho, versão, ids, número de peças, tipos, ranges, board, limites, footprint, inventário, objetivo e referências antes de instanciar. Sem eval, JS em arquivo de nível ou assets remotos escolhidos pelo usuário no MVP. Persistir configuração e não estado de física a cada tick. Versionar schema e migrar deliberadamente quando mudar.

Não aceitar qualquer JSON estruturalmente válido: schema não calcula colisão, geometria ou viabilidade. Validar semanticamente e simular.

## 8. Dados de experiência e desempenho

Registrar localmente, em debug/QA: versão, config/seed, hash da montagem, tempo simulado, tick, status objetivo, posição/velocidade da bola, eventos de mecanismo, orçamento de frame. Limitar comprimento do histórico (por exemplo, amostra a cada 4 ticks). Nenhum dado remoto no MVP.

Metas propostas: 60 FPS no desktop de referência com 20–40 peças, 30 FPS limite para investigar. A física não muda de dt por FPS. Medir sem profiling invasivo e registrar hardware, navegador, resolução e cena.
