# Validação do pacote — 21/12/2026

Verificações efetivamente executadas antes da entrega:
- Leitura dos três JSON de dados e do schema em Python: OK.
- Validação do schema Draft 2020-12 e do nível 001 pelo validador jsonschema: OK.
- Conferência semântica parcial: 12 IDs únicos de assets, IDs de instâncias únicos, posições/footprints dentro do tabuleiro, ausência de sobreposição horizontal no fixture, inventário suficiente, parâmetros no intervalo e bloqueios respeitados, destino existente, célula 4,3 livre: OK.
- Cálculos analíticos: velocidade ideal de projétil 1,7484 m/s; velocidade do modelo energético de mola 1,7678 m/s; força inicial aproximada de arrasto do ar 0,005670 N: OK (contas teóricas, não resultados de simulação).

Não foram executados: implementação do jogo, dependências do futuro projeto, importação de modelos GLB, testes de navegador, motor Rapier, validação de colisões/cinemática/objetivo, trajetória da cena ilustrada ou um playthrough do nível 001. Essas evidências deverão ser produzidas nas etapas P0–P6. O fixture permanece candidato.
