# P6 — Calibração do funil e mola lançadora (RESOLVIDA — aguardando aceite)

**Célula `p6-calibracao-funil` 🔵 ativa, aguardando aceite explícito de Hudson para encerrar (`✔ done`).**

## Resumo executivo

A calibração completa do desafio 1 (`level_001_fixture_draft.json`, com célula 4 vazia e lançador em `(3,3)` h=3, `k=20`, `compression=0,025`, `angleDeg=30°`) foi concluída e verificada (**VERIFIED**):
- **Captura determinística 10/10:** `phase: 'solved'` em **`tick 354`**, `dwell: 60`, lançamento em **`tick 134`** com **`v0 = 1,6527 m/s`**.
- **Alcance estritamente crescente (P-04):** compressão `0,01 m` → `0,8388 m`; `0,025 m` → `1,1711 m`; `0,04 m` → `1,4048 m`.
- **Controles negativos (L-02/L-03):** todos falham (`phase: 'failed'`, `dwell: 0`).
- **Reset (P-07):** primeira execução vence, `reset()` zera `tick`/`dwell`/`speed`/`launched`, e a segunda execução vence no mesmo `tick 354`.

## As 5 causas raiz corrigidas

1. **Persistência de `addForce` no Rapier 0.21:** `src/physics/scene.ts` nunca chamava `plate.resetForces(true)` antes de reaplicar a força elástica, acumulando força a cada substep (origem da super-aceleração anterior de `7,437 m/s`). Agora `stepSpringRig()` chama `rig.plate.resetForces(true)` em todo tick.
2. **Falta de componente vertical e de junta prismática:** a placa era um corpo livre com força `y: 0`. Extraída para `src/physics/spring-body.ts` com `anchor` rotacionado no eixo de lançamento (`mulQ(rotY(-yawRad), rotZ(theta))`), `RAPIER.JointData.prismatic` com curso limitado `[-compression, 0]` e `gravityScale(0)`.
3. **`PLATE_MASS` e `SPRING_ETA` inconsistentes:** restaurado `SPRING_ETA = 0.75` e reduzido `PLATE_MASS` de `0.006` para `0.001 kg` em `src/mechanisms/spring.ts` (`m_bola / (m_bola + m_placa) = 0,003 / 0,004 = 0,75`, alinhado a `docs/04_FISICA.md §4` e corrigindo `U-04`).
4. **Placa retraída bloqueava a entrada no berço:** `springCradle()` em `src/domain/geometry.ts` agora tem rasgo central livre (`z ∈ [-0,013, +0,013]`) para a placa batedora estreita (`halfZ = 0,010`) e trava frontal cinemática (`gate`) que retém a esfera no assento `(0,040, 0,045, 0)` antes de liberar. Isso permitiu restaurar `challenge1Solution` ao layout exato de `levels/level_001_fixture_draft.json`.
5. **Saída `+X` bloqueada no funil:** `funnelCone()` em `src/domain/geometry.ts` tinha uma parede vertical fechando a saída `+X` do gargalo (`y = 0,05..0,10`) e descia a calha abaixo da borda do `goalBasin`. Substituída por vão `+X` aberto (`y = 0,055..0,105`), anteparo traseiro em `-X`, paredes laterais `±Z` e calha inclinada contínua até `port_out_e` (`+0,10; y = 0,030`, linha de centro `0,050`).

## Gates verificados (VERIFIED)

- `npm run build`: exit 0 (`built in 929ms`)
- `npm run typecheck`: exit 0 (zero erros)
- `npm test`: **60/60 passaram** (`U-04`, `P-04`, `L-01` 10× determinístico, `L-02/L-03`, `P-07`)
- `npm run test:browser`: **2/2 E2E Chromium passaram** (`bootstrap.ts` + `editor.ts`, zero erros)
- `node tools/cellmode/cli.mjs check`: limpo

## Medições detalhadas (VERIFIED)

| Teste | Resultado |
|---|---|
| `L-01` (10 execuções) | `solved` em `tick 354` (todas as 10), `dwell 60`, `launchEvent` em `tick 134`, `v = 1,6527 m/s`, pos final `(1,3506; 0,0259; 0,6708)` |
| `P-04` (`c = 0,01 m`) | `launched: true`, `flightX = 0,8388 m`, `tick 339` |
| `P-04` (`c = 0,025 m`) | `launched: true`, `flightX = 1,1711 m`, `tick 407` |
| `P-04` (`c = 0,04 m`) | `launched: true`, `flightX = 1,4048 m`, `tick 163` |
| `L-02/L-03` sem lançador | `failed` (`tick 221`, `launched: false`) |
| `L-02/L-03` compressão `0,01 m` | `failed` (`tick 339`, `launched: true`) |
| `L-02/L-03` lançador girado `90°` | `failed` (`tick 1522`, `launched: false`) |

## Arquivos criados/alterados

- `src/mechanisms/spring.ts` (69 linhas): `SPRING_ETA = 0.75`, `PLATE_MASS = 0.001`, `inSpringCradle` invariante ao yaw.
- `src/domain/geometry.ts` (136 linhas): exporta `rotZ`/`rotY`; `springCradle()` com rasgo; `funnelCone()` com saída `+X` aberta.
- `src/physics/spring-body.ts` (150 linhas, novo): `springSeatWorld`, `createSpringRig` (junta prismática + trava frontal), `stepSpringRig` (`resetForces`).
- `src/physics/scene.ts` (173 linhas): usa `createSpringRig`/`stepSpringRig` e reexporta `springSeatWorld as springCradleCenter`. `updateWind()` intacto.
- `src/levels/challenge1.ts` (97 linhas): `challenge1Solution` restaurada ao layout exato de `levels/level_001_fixture_draft.json`.
- `tests/physics/challenge1.test.ts` (133 linhas): asserções endurecidas (`P-04` monotonicidade, `L-01` 10× determinístico, `P-07` reset idêntico).

**Contratos (`specs/`) e níveis (`levels/`) inalterados.**
