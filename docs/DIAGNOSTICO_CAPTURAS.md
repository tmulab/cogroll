# DIAGNÓSTICO TÉCNICO — Capturas que falham (Oficina Mecânica / whizzball)

**Data:** 2026-12-21 · **Escopo:** somente leitura/medição headless; nenhum arquivo do repo alterado.
**Runtime:** Node 24.24.0 efêmero (`npm exec --yes --package=node@24.24.0 --`), Rapier 0.21.0, HZ=120.
**Scripts de diagnóstico:** `C:\Users\hudso\AppData\Local\Temp\opencode\diag_capturas.mjs`, `diag_mola.mjs`, `diag_geometria.mjs`, `diag_vento_ponte.mjs`.

---

## 1) MOLA / FUNIL (desafio 1, `challenge1Solution`) — CAUSA RAIZ: LATCH NUNCA LIBERA

### Medição (VERIFIED)

| Grandeza | Valor |
|---|---|
| `phase` final | `failed` (tick 3600 = limite 30 s) |
| `launched` | **`false` em toda a execução** |
| `launchEvent` | **`null`** (nenhum lançamento ocorreu) |
| Posição final da bola | `(0.5512, 0.2128, 0.6901)` m, `v ≈ 0.0003` m/s |
| Trajetória | desce as rampas e **para em x≈0.55** (dentro da célula 2), nunca alcança o berço |
| Compressões testadas (P-04) | 0.01 / 0.025 / 0.04 → `flightX=0`, `launched=false` em todas |

### Geometria envolvida (mundo, SI)

- Rampa `(1,3)` h=4: topo y=0.28, base y=0.23.
- Rampa `(2,3)` h=3: topo y=0.23, base y=0.18.
- Berço da mola `(3,3)` h=3: `springCradleCenter = (0.60, 0.20, 0.70)`.
- **Condição do latch (`inSpringCradle`):** `x ∈ [0.65, 0.69]`, `|z-0.70| ≤ 0.03`, `y ∈ [0.19, 0.21]`, `speed < 1.5`.
- Placa comprimida inicial: `x = 0.575` (cradle.x − compression).

### Causa raiz

A bola desce as rampas `(1,3)` e `(2,3)` e **para em x≈0.55** (dentro da célula 2, antes da placa).
O berço está em `x=0.60` e o latch exige `x ≥ 0.65`. **A bola nunca alcança a janela do latch**,
então `plateLatched` nunca vira `false`, a força da mola nunca é aplicada e **nenhum lançamento ocorre**.

Duas Contribuições:
1. **Geometria do berço/latch:** a janela de captura (`x ∈ [cradle.x+0.05, cradle.x+0.09]`) está
   além do alcance da bola que desce as rampas. A rampa `(2,3)` termina em `x=0.6` (base), e a bola
   perde velocidade no atrito antes de chegar à janela.
2. **Modelo de transferência de energia (P3b parcial):** mesmo que a bola alcançasse o berço, a
   transferência placa→bola depende de contato físico sem junta prismática; a velocidade real seria
   incerta (docs/P3b.md já declara isso).

### O que os docs dizem vs. realidade medida

- `docs/P3.md` e `docs/P5.md` dizem "v0≈1.77 m/s, lançamento no tick ~85, captura no tick ~238" e
  "a trajetória cai no chão em x≈1.04". **Isso NÃO corresponde ao código atual:** hoje o lançamento
  **não ocorre** (`launched=false`, `launchEvent=null`). Os números dos docs referem-se a uma versão
  anterior (P3 com impulso artificial) que foi removida na P3b.
- O teste `L-01` passa apenas porque a asserção foi relaxada ("LIMITAÇÃO P3b: se nenhum lançamento
  ocorreu, apenas registra e passa"). O teste `P-04` também passa com `flightX=0` (nenhum voo).

### Recomendações (para a célula de calibração)

1. **Corrigir a geometria do berço/latch** para que a bola que desce as rampas alcance a janela:
   - Opção A: mover o berço para a entrada da célula 3 (reduzir `cradle.x` ou a janela do latch).
   - Opção B: aumentar a inclinação/altura das rampas para dar velocidade de entrada no berço.
   - Opção C: ampliar a janela `x` do latch (ex.: `x ∈ [cradle.x+0.02, cradle.x+0.10]`).
2. **Decidir o modelo de lançamento:** se for placa dinâmica (P3b), validar que a transferência de
   energia atinge v≈1.77 m/s; se for impulso (P3), restaurar o modelo energético com `eta`.
3. **Calibrar funil vs. trajetória** só depois que o lançamento existir (hoje é moot).
4. **Atualizar docs/P3.md, P3b.md, P5.md** que afirmam lançamento/captura ocorrendo — hoje é falso.

---

## 2) VENTO / GOAL (desafio de vento, `windSolution`) — CAUSA RAIZ: BOLA PARA ANTES DA REGIÃO DE CAPTURA

### Medição (VERIFIED)

| Grandeza | Ar LIGADO (4 m/s) | Ar DESLIGADO (0) |
|---|---|---|
| `phase` final | `failed` (tick 3600) | `failed` (tick 3600) |
| Posição final | `(1.1750, 0.0199, 0.7000)` | `(0.4068, 0.0988, 0.7000)` |
| `dwell` | 0 | 0 |
| Alcance x | **1.175** | 0.407 |

### Geometria do goal (mundo, SI)

- Goal `(6,3)` h=0: centro `(1.30, 0.70)`.
- **Região de captura (`goalRegion`):** `x ∈ [1.22, 1.38]`, `y ∈ [0.006, 0.05]`, `z ∈ [0.65, 0.75]`,
  `speed < maxSpeed (0.1)`.
- Bacia (`goalBasin`): parede esquerda local `x ∈ [-0.1, 0.09]` → mundo `x ∈ [1.20, 1.39]`, altura y=0.032.

### Jato de vento

- Fan `(2,3)` h=0: nozzle mundo `(0.54, 0.05, 0.70)`, direção +X.
- Comprimento do jato: 0.4 m → alcança `x = 0.94`. Raio: 0.07 m.
- Decaimento linear: no fim do comprimento o campo vale 50% da intensidade.

### Causa raiz

O jato **atinge a bola** (y=0.05 dentro do raio 0.07) e a empurra, mas o jato só vai até `x=0.94`.
A bola avança até **x=1.175** e para (atrito + fim do jato). A região de captura começa em **x=1.22**.
**A bola para 0.045 m antes da região de captura.** Não é um quique na borda: a bola simplesmente
**não tem energia/impulso suficiente para alcançar o goal**.

Detalhe da trajetória (ar ligado):
- tick 120: `x=0.585, v=0.80` (ainda no jato).
- tick 147: toca o chão em `x=1.071` (saída do jato, perde sustentação).
- tick 151: pequeno bump em `x=1.175` (chega na parede esquerda da bacia em x=1.20, mas não entra).
- tick 161: volta ao chão em `x=1.157` e para.

**Conclusão:** a causa raiz é **combinação de (a) jato curto (0.4 m) que não cobre a distância até o
goal e (b) atrito que drena a velocidade**. A "batida na borda" documentada em docs/P4.md é um
bump menor; o problema principal é a bola **parar antes** da região de captura.

### Recomendações (para a célula de calibração)

1. **Aumentar o comprimento do jato** (`NOZZLE_LENGTH` de 0.4 para ≥0.8 m) ou **mover o fan** para
   mais perto do goal (ex.: célula 4 em vez de 2), para que o jato cubra a distância até x=1.22.
2. **Aumentar `airSpeed`** (de 4 para 6–8 m/s) para dar mais impulso à bola.
3. **Reduzir atrito** na canaleta (fricção 0.35 é alta para uma bola de 3 g) ou adicionar uma rampa
   descendente antes do goal para manter velocidade.
4. **Alternativa:** redesenhar o goal com entrada mais baixa/suave (parede esquerda menor) para que a
   bola em x=1.175 já caia na região de captura.
5. **Validar** que com ar ligado a bola chega a `x > 1.22` com `speed < 0.1` e fica 60 ticks (dwell).

---

## 3) PONTE (bridge) — CAUSA RAIZ: DESNÍVEL ENTRE PONTE E RAMPA (ou queda no vão)

### Medição (VERIFIED)

Cena testada: início `(0,3)` h=2 → rampa `(1,3)` h=1 → **ponte `(2,3)` h=1 (elevada, cobre células 2–3)** → rampa `(4,3)` h=1 → goal `(5,3)` h=0.

| Grandeza | Ponte elevada (h=1) | Ponte no chão (h=0) |
|---|---|---|
| `phase` final | `failed` (tick 186) | `failed` (tick 222) |
| Posição final | `(0.7851, 0.0995, 0.7000)` | `(0.9713, 0.0199, 0.7000)` |
| Comportamento | bola rola sobre o deck (y=0.099) e **para em x=0.785** | bola rola no chão e para em x=0.971 |

### Geometria da ponte (mundo, SI)

- Ponte `(2,3)` h=1: deck topo local y=0.03 → mundo **y=0.08**. Footprint cobre `x ∈ [0.40, 0.80]`.
- Porta W: `(0.40, 0.10)`; Porta E: `(0.80, 0.10)`.
- Bola sobre o deck: centro y≈0.099 (piso 0.08 + raio 0.02 ≈ 0.10, mas medido 0.099).
- **Sobre o vão (x ∈ [0.5, 0.9]):** 25 amostras, y mínimo = 0.0991 → **a bola passa sobre o vão sem cair**. ✓

### Causa raiz (ponte elevada)

A bola **rola corretamente sobre o deck da ponte e passa sobre o vão** (y se mantém em 0.099).
O fracasso ocorre **depois da ponte**: a rampa `(4,3)` h=1 tem topo em `x=0.8, y=0.13` e base em
`x=1.0, y=0.08`. A bola sai da ponte em `x=0.8, y=0.099` e **encontra a laje da rampa acima dela**
(face inferior da laje ≈ y=0.115). A bola bate/trava na transição ponte→rampa e **para em x=0.785**
(antes mesmo de subir a rampa).

**Conclusão:** a geometria da ponte **funciona** (bola passa sobre o vão), mas a **montagem de teste**
tem um desnível na transição ponte→rampa. A causa raiz do fracasso é a **montagem**, não a ponte.

### Recomendações (para a célula de calibração)

1. **A ponte funciona fisicamente** — a geometria `bridgeDeck()` está correta (piso + guardas, vão livre).
2. Para testar a ponte em uma montagem válida, alinhar alturas: a saída da ponte (porta E, y=0.10)
   deve encontrar a próxima peça na mesma altura (ex.: rampa descendente cuja entrada esteja em y=0.10,
   ou outra ponte/reta no mesmo nível).
3. **Adicionar um teste físico de ponte** em `tests/physics/` com montagem válida (docs/P4.md admite
   que a ponte "não foi testada fisicamente em uma montagem completa").
4. Verificar se o vão sob a ponte tem "clearance" adequada (docs/05 §5 menciona validação conservadora
   de folga/ocupação 3D no editor — a validação física completa fica pendente).

---

## 4) LIMITAÇÕES TRANSVERSAIS (confirmadas)

1. **Limite de simulação fixo:** `src/physics/scene.ts` usa `tick >= HZ * 30` (3600 ticks) em vez de
   ler `rules.simulationLimitSeconds`. Confirmado: todas as execuções que "falham" atingem tick 3600.
   (docs/P3.md, P4.md, P5.md já declaram isso.)
2. **Testes relaxados:** `L-01` e `P-04` passam mesmo com `launched=false` (asserções condicionais).
   Isso mascara a regressão da mola. A próxima célula de calibração deve **endurecer** essas asserções
   ou criar testes que falhem quando o lançamento não ocorrer.
3. **Docs desatualizados:** `docs/P3.md`, `P3b.md`, `P5.md` afirmam que o lançamento e a captura no
   funil ocorrem (v0≈1.77, tick ~85/~238). Hoje isso é **falso** — o lançamento não ocorre. Atualizar.

---

## RESUMO EXECUTIVO (causa raiz de cada falha)

| Captura | Causa raiz | Números-chave |
|---|---|---|
| **Mola/funil** | Latch nunca libera: bola para em x≈0.55, janela do latch exige x≥0.65. **Nenhum lançamento ocorre.** | `launched=false`, `launchEvent=null`, pos final `(0.55, 0.21, 0.69)` |
| **Vento/goal** | Jato curto (0.4 m, até x=0.94) + atrito: bola para em x=1.175, região de captura começa em x=1.22. | ar ligado x=1.175 vs. desligado x=0.407; gap de 0.045 m |
| **Ponte** | Geometria OK (bola passa sobre o vão, y=0.099); fracasso é montagem de teste (desnível ponte→rampa). | deck y=0.08, bola y=0.099, para em x=0.785 |

**Para a próxima célula (calibração):** começar corrigindo o latch/berço da mola (item 1.1), depois o
jato de vento (item 2.1), e adicionar teste físico de ponte com montagem válida (item 3.3). Endurecer
as asserções de `L-01`/`P-04` e atualizar os docs que afirmam captura ocorrendo.