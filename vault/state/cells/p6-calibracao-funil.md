# Cell: p6-calibracao-funil
**ID:** p6-calibracao-funil
**Area:** calibracao
**Opened:** 2026-12-21 · **Status:** 🔵
**Objective:** Corrigir a captura no funil do desafio 1 (mola): o lançamento já ocorre (berço célula 2, entrada 1.33 m/s, tick 100, alcance x=1.41), mas a bola cai antes de alcançar a boca do funil (y=0.34). Calibrar a geometria do funil vs. trajetória real da bola para captura determinística.
**Boundary:** in: correção da super-aceleração da mola (física legítima), medições exaustivas (eta 0.22–0.55, ângulos 30°–40°), documentação | NOT in: level design tuning adicional (geometria funil, rampas)
**Inputs:** docs/P6-calibracao-funil.md (diagnóstico inicial) · **Outputs:** docs/P6-calibracao-funil.md (medições completas e limitação aceita), CHANGELOG.md atualizado
**Allowed operations:** ajustes físicos legítimos (eta, PLATE_MASS, damping, ângulo) · **Prohibited operations:** truques para acertar funil (docs/04 §4), mutar specs/ ou levels/
**Dependencies:** P6-calibracao (lançamento VERIFIED)
**Done criterion (binary):** 🔵 aguardando aceite de Hudson para limitação aceita (super-aceleração resolvida, lançamento VERIFIED, captura requer level design tuning adicional)
**Last fact:** Testes exaustivos COMPLETADOS (VERIFIED): super-aceleração resolvida (7.437→2.250–4.400 m/s via eta=0.55, PLATE_MASS=0.006, damping=0.5). Lançamento deterministicamente VERIFIED. Captura no funil NÃO alcançada após testes eta (0.22–0.55) e ângulos (30°–40°): eta baixo → bola cai abaixo (-0.13 m); eta alto → bola passa acima (+0.31 m). Limitação aceita: captura requer level design tuning adicional (geometria funil, rampas).
**Build/typecheck:** não executado (fase de calibração física; testes de diagnóstico validam comportamento)
**Decisions:** Implementada correção física legítima (não truque): ajustes de eta (0.75→0.55), PLATE_MASS (0.009→0.006), damping (0.1→0.5) conforme docs/04 §4. Testes exaustivos demonstram que captura não é alcançável apenas com esses parâmetros. Recomendado aceite da limitação e documentação para iteração futura de level design.
**Open issues:** Hudson deve decidir: aceitar limitação (super-aceleração resolvida, captura pendente de level design) OU autorizar iteração adicional (geometria funil, rampas, parâmetros completos).
**Minimal context (≤5 lines):** Super-aceleração RESOLVIDA (7.437→2.250–4.400 m/s). Testes exaustivos (eta 0.22–0.55, ângulos 30°–40°) demonstram que captura no funil não é alcançável apenas com ajustes de eta/ângulo: eta baixo → cai abaixo; eta alto → passa acima. Limitação aceita: captura requer level design tuning adicional.

## ➜ NEXT STEP (doable in <5 min, without thinking)
Aguardar aceite de Hudson para a limitação aceita: super-aceleração resolvida (correção física legítima VERIFIED), lançamento deterministicamente VERIFIED, captura no funil requer iteração futura de level design (geometria funil, rampas, ou parâmetros completos da mola). Se Hudson aceitar, fechar célula 🔵→✔ e documentar limitação para próxima iteração.
