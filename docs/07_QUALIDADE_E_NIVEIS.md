# 07 — Qualidade, níveis e validação de física

## 1. Nível 001 — salto de mola (rascunho)

O documento `levels/level_001_draft.json` contém um desafio original e estruturalmente validável. O fixture `levels/level_001_fixture_draft.json` registra uma montagem candidata para QA, **não validada no motor**. Não mostrar esta montagem automática no modo Desafio; pode ser usada como fixture/referência na engenharia.

- Board de 7×7. Linha r=3: início fixo na coluna 0, rampas disponíveis nas colunas 1 e 2, mola candidata na 3, coluna 4 vazia, funil fixo na 5, chegada fixa na 6.
- Centerlines nominais do início/rampas: 0,30 → 0,25 → 0,20 m. Mola recebe em 0,20 m e libera nominalmente o centro da bola em 0,24 m. Seu alvo de voo em x=1,10 m fica a y=0,18 m.
- Mola ajustável por compressão, k e ângulo bloqueados no desafio. Funil precisa capturar, descarregar e encaminhar a bola por porta em y=0,05 m ao recipiente.
- Testar queda livre, impulso e geometria isoladamente antes de executar a montagem completa. Ajustar calibração, registrar estatísticas e atualizar versão do fixture. Não alterar física ou meta de vitória para favorecer a montagem.
- Rampa e mola têm root em alturas definidas pelo exemplo; construir suportes compatíveis.
- O nível final de integração visual inspira-se no percurso em U da imagem original (com soprador lateral), mas não equivale ao desafio 001: é um cenário posterior utilizando mais módulos.

## 2. Matriz de testes inicial

| ID | Caso | Evidência/critério proposto |
|---|---|---|
| U-01 | Coordenadas e 4 yaws | Transformação exata dos offsets; +X percorre E,S,W,N; ports corretamente orientados |
| U-02 | Ocupação/inventário | Peça fora/colisão/quantidade negativa rejeitadas; ponte não sobrepõe sem folga |
| U-03 | Schema/import | nível de exemplo válido; parâmetros, ids, tipo ou versão incorretos rejeitados; validação semântica separada |
| U-04 | Mola ideal | k=20, x=0,025 → U=0,00625 J; v≈1,77 m/s com parâmetros de referência |
| U-05 | Vento ideal | esfera em repouso + 4 m/s, área πr² e rho/Cd nominais → força ≈0,00567 N |
| P-01 | Gravidade isolada | queda livre em um intervalo sem colisão; posição/velocidade concordam com solução analítica dentro de tolerância justificada (ex. 2 cm em 1 s após considerar discretização) |
| P-02 | Rampa e contato | esfera desce; velocidade e energia compatíveis com gravidade e contato; sem atravessar piso ou ganhar energia inexplicada |
| P-03 | Encaixe | passagens por canaleta, curva, rampa, tubo e ponte; sem obstáculo fantasma, salto artificial ou perda de trajetória devido a costura |
| P-04 | Mola | variar compressão baixa/nominal/alta; registrar velocidade de saída, alcance e eventos. No setup isolado, aumento de energia tende a aumentar alcance, respeitando impactos e limitações |
| P-05 | Vento | ar 0 vs 4 m/s no mesmo setup; força zero fora da zona; massa e direção afetam resultado; sem caixa bloqueante |
| P-06 | Sucesso/false positive | bola dentro da região mas rápida não vence; bola retida por 0,5 s e abaixo do limite vence; contato breve não vence |
| P-07 | Reset idempotente | executar, pausar, falhar/vencer e resetar; repetir; mesma pose inicial, tempo e energia, sem estado residual |
| P-08 | CCD | lançamento rápido não atravessa paredes/túnel; medir vários passos e geometria |
| L-01 | Fixture candidato 001 | calibrar física; repetir 10 execuções na mesma configuração com resultado correto; registrar ticks e tolerâncias; validação pendente |
| L-02 | Nível inválido | remover mola, reduzir compressão ou girar errado; não vence, mensagem observável |
| L-03 | Tutorial e vento | cada desafio original tem solução executada e pelo menos uma configuração que falha |
| E-01 | Editor | selecionar, posicionar, mover, girar, excluir, undo/redo, preservar inventário |
| E-02 | Fluxo | editar → executar → pausar → resetar → editar, sem editar física em RUNNING |
| E-03 | Persistência | export/import e reload validado; dados corrompidos rejeitados; não importar lógica executável |
| E-04 | Acessibilidade | interação por teclado, focus visível, preferências, ausência de pressão de tempo |
| A-01 | GLB e colisão | modelo carrega com unidade correta, portas e pivôs coincidem; collider debug; comportamento preservado após substituição visual |
| A-02 | Desempenho | medir draw calls/frame/tempo de física em cena de 20–40 peças; documentar hardware, resolução e versão |

Tolerâncias são propostas, não conclusões. Validar por regressão e justificar números conforme método de integração.

## 3. Relatório de aceite de nível

Registrar em arquivo de teste/artefato quando houver execução:
- levelId e versões do schema e catálogo; commit do código.
- engine, timestep, gravidade, config, seed e plataforma.
- versão/IDs dos assets utilizados, composição e parâmetros completos.
- duração em ticks, resultado, velocidade/posição em eventos de interesse.
- número de repetições e quantas venceram (no mesmo ambiente).
- pelo menos uma montagem incorreta com comportamento esperado.
- desvios de modelo, restrições e correções realizadas.

Formato sugerido JSON + resumo Markdown. Não guardar informações pessoais.

## 4. Critérios de entrega

MVP não é "bonito e rodando uma animação". É um jogo que permite editar uma máquina, rodar física real, falhar por causa física, ajustar e vencer quando a montagem satisfaz o objetivo.

- Níveis são desafios autorais, não reproduzidos de jogos existentes.
- Validador depende de eventos do motor, não da comparação com solução conhecida.
- A versão release não contém fixtures de respostas na UI, apenas na pasta de testes interna quando apropriado. Se um projeto web público incluir arquivos de fixture no build, omitir as respostas do pacote de produção.
- Não afirmar que há simulador fisicamente exato; documentar aproximações e resultados efetivos de QA.
