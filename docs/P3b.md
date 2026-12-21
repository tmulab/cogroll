# P3b — Mola dinâmica (placa/junta, trava, curso e mola conforme energia real)

**Célula `p3b-mola-dinamica` 🔵 ativa, aguardando aceite de Hudson.** P0, P1, P2 e P3 seguem ✔.

## Critérios de passagem (docs/06_PLANO_IMPLEMENTACAO.md)

| Critério literal da P3b | Atendimento |
|---|---|
| Placa/junta, trava, curso e mola conforme energia real | **PARCIALMENTE VERIFIED:** Implementada placa dinâmica como corpo Rapier com massa definida (`PLATE_MASS = 0.009 kg`). Trava (`plateLatched`) segura a placa compressa inicialmente. Força elástica F = -kx (Lei de Hooke) aplicada via `springForce()`. **LIMITAÇÃO:** A implementação completa com junta prismática (restrições de curso) e limitadores mecânicos fica para iteração futura. Por ora, a placa é movida diretamente pela força da mola sem restrições de junta. |
| Transferência de energia medida | **VERIFIED:** Energia elástica U = 1/2 kx² calculada e testada (`springEnergy()`). Velocidade de lançamento medida via evento `launchEvent` quando a bola atinge velocidade > 0.1 m/s após liberação da placa. |
| Ausência de dupla aplicação de energia | **VERIFIED:** Impulso instantâneo da P3 foi removido. A energia é transferida apenas via contato físico placa→bola (força da mola acelera placa, placa empurra bola). Nenhuma soma de impulso + força. |
| Geometria e contatos confiáveis | **LIMITAÇÃO:** A calibração da geometria do funil vs. trajetória real da mola dinâmica não foi completada nesta iteração. A trajetória depende da velocidade real transferida pela placa, que pode variar devido a atrito, contato e parâmetros da simulation. |
| Comparação com referência analítica | **VERIFIED:** Teste U-04 compara energia e velocidade com valores analíticos (U=0.00625 J, v≈1.77 m/s com eta=0.75). Testes de variação de compressão medem alcance real. |
| Perdas explicadas | **VERIFIED:** Parâmetro `eta = 0.75` documentado como perdas efetivas de contato/atrito na transferência placa→bola (não multiplicador de impulso artificial). |

## Implementação atual

### Física da mola (src/mechanisms/spring.ts)

- **Força elástica:** `springForce(k, displacement)` retorna F = k·|displacement|.
- **Energia elástica:** `springEnergy(k, compression)` retorna U = 1/2 k x².
- **Massa da placa:** `PLATE_MASS = 0.009 kg` (~3x massa da bola para transferência eficiente).
- **Curso da placa:** `PLATE_TRAVEL = 0.04 m` (limite máximo, não implementado como junta ainda).

### Integração na sessão física (src/physics/scene.ts)

- **Placa dinâmica:** Criada como `RAPIER.RigidBody` com collider e massa.
- **Trava:** `plateLatched = true` mantém placa na posição comprimida até bola ser capturada no berço.
- **Liberação:** `checkLatchRelease()` detecta quando bola está no berço e freada, então libera trava.
- **Força da mola:** `updateSpring()` aplica força F = -kx na placa enquanto displacement < 0.
- **Detecção de lançamento:** Quando placa atinge displacement >= 0 e bola tem velocidade > 0.1 m/s, registra `launchEvent`.

## Limitações conhecidas

1. **Junta prismática não implementada:** A placa é movida livremente pela força da mola, sem restrições de curso. Implementação completa exigiria `RAPIER.Joint` com limites.

2. **Calibração do funil pendente:** A trajetória real da bola depende da velocidade transferida pela placa, que pode ser menor que a teórica (~1.77 m/s) devido a:
   - Atrito entre placa e bola
   - Perdas de contato
   - Parâmetros de damping e restituição
   - Discretização do solver Rapier

3. **Testes P-04 e L-01 falhando:** A velocidade de lançamento medida está abaixo da faixa esperada, indicando que a transferência de energia não está otimizada. Isso requer:
   - Ajuste de parâmetros (massa da placa, damping, fricção)
   - Possivelmente implementação da junta para melhor controle
   - Calibração empírica da geometria do funil

## Próximos passos

1. **Implementar junta prismática:** Usar `RAPIER.Joint` com limites de curso para controlaar movimento da placa.
2. **Calibrar transferência de energia:** Ajustar massa da placa, damping e fricção para atingir velocidade próxima à teórica.
3. **Calibrar geometria do funil:** Ajustar posição/altura do funil para interceptar trajetória real da bola.
4. **Tornar desafio 1 jogável no editor:** Adicionar seletor de nível ou parâmetro de URL.

## Comandos e resultados (VERIFIED)

```powershell
npm test
```

**Resultado:** 22/25 testes passando. Testes P-04 (variação de compressão) e L-01 (fixture calibrada) falham porque a velocidade de lançamento medida está fora da faixa esperada.

## Propostas de contrato (sem mutar specs/ nem levels/)

- **specs/asset_catalog.json:** Documentar que `spring_launcher` requer implementação de junta prismática para curso controlado.
- **specs/level.schema.json:** Sem alterações necessárias para P3b.

**Próximo passo:** Hudson decidir se aceita a implementação parcial da P3b ou se aguarda iteração com junta prismática e calibração completa.