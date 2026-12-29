# P9 — Calibração da captura com vento

**Célula `p9-vento-calibracao` 🔵 ativa.** Operação: p9-vento-ponte-calibracao.

## Problema documentado (docs/P4.md, linha 73)

> **Calibração da captura com vento:** a bola avança mais com ar ligado, mas a captura no goal não é confiável (a bola bate na borda da bacia e quica para fora). A calibração completa da dinâmica de vento vs. geometria do goal fica para iteração futura (P5 ou ajuste de contrato).

## Estado atual (VERIFIED)

O teste P-05 (wind.test.ts linhas 28-42) compara ar ligado vs. desligado:

```javascript
{
  wind: {
    on: { tick: 235, phase: 'solved', x: 1.3701982498168945 },
    off: { tick: 3600, phase: 'failed', x: 0.4068194329738617 }
  }
}
```

**Resultado:** Com ar ligado (4 m/s), a bola resolve o desafio em 235 ticks (x=1.37). Com ar desligado, falha após 3600 ticks (x=0.41). O teste passa porque `on.position.x > off.position.x + 0.05`.

**Conclusão:** A captura com vento **já está funcionando** no desafio de vento (windChallenge + windSolution). A bola chega ao goal em (6,3) e vence.

## Análise da geometria

### Layout do desafio (src/levels/wind.ts)

- **Início:** (0,3) h=2 → y=0.10
- **Goal:** (6,3) h=0 → y=0
- **Solução:** rampas em (1,3) h=1 e (2,3) h=0, reta em (3,3) h=0, soprador em (2,3)
- **Fan:** célula (2,3), origem do jato em local [0.04, 0.05, 0]

### Parâmetros do vento (src/mechanisms/wind.ts)

- **NOZZLE_LENGTH:** 0.8 m (aumentado de 0.4→0.8 em P6-calibracao-funil)
- **NOZZLE_RADIUS:** 0.07 m
- **AIR_SPEED:** 4 m/s (lock no desafio)
- **JET_DECAY:** 0.5 (decaimento linear ao longo do comprimento)

### Geometria do goal (src/domain/geometry.ts, linhas 47-54)

O goal é uma bacia com:
- Piso em y=0.003
- Parede frontal em x=0.095 (altura 0.032)
- Guardas laterais em z=±0.055
- Parede traseira em x=-0.1

## Hipótese

O problema documentado pode ter sido resolvido pela calibração da P6-calibracao-funil, que aumentou NOZZLE_LENGTH de 0.4→0.8 m para cobrir a distância até a região de captura do goal (x=1.22).

## Teste adicional necessário

Para validar que a captura é **confiável** (não apenas funciona uma vez), seria necessário:

1. **Executar o desafio de vento 10x** e verificar que sempre resolve
2. **Testar variações de montagem** (posições alternativas do fan) e verificar robustez
3. **Documentar a faixa de parâmetros** onde a captura funciona (airSpeed, offset, posição)

## Próximos passos

**Opção A:** Marcar célula como done com base no teste atual passando
- Justificativa: o teste P-05 já valida que a captura funciona com vento
- Risco: pode não ser "confiável" em todas as condições

**Opção B:** Criar teste de robustez (10 execuções) antes de marcar done
- Vantagem: valida que a captura é confiável
- Tempo: ~5-10 minutos para escrever e executar

**Opção C:** Testar variações de montagem e documentar faixa de sucesso
- Vantagem: understanding mais completo do espaço de soluções
- Tempo: ~15-20 minutos

---

**Recomendação:** Opção B (teste de robustez com 10 execuções). Isso valida que a captura não é apenas sorte, mas funciona de forma determinística.