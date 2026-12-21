# 01 — Game Design Document (GDD)

**Versão:** 0.1.0 | **Codinome:** Oficina Mecânica | **Público:** jovens e adultos curiosos por mecanismos, puzzles e experimentação. Não pressupõe formação em física.

## 1. Conceito

Um tabuleiro virtual tridimensional recebe componentes mecânicos numa grade. O jogador constrói uma máquina de modo que uma bolinha percorra o sistema e alcance o objetivo. As peças transformam energia, velocidade, direção, altura ou estado de outros mecanismos. A graça está em observar, formular hipóteses e corrigir a máquina.

**Promessa:** você não controla a bolinha; você projeta o sistema que permitirá que ela chegue ao destino.

**Pilares:** causalidade física visível; peças modulares; experimentação sem punição; soluções diversas; estética realista de maquete; progressão de desafios por princípios físicos.

## 2. Experiência do jogador

1. Ver o tabuleiro com começo, destino, estruturas fixas e eventuais obstáculos.
2. Selecionar uma peça no inventário; visualizar a prévia de posicionamento e encaixes.
3. Posicionar, mover, girar em passos de 90° no plano horizontal e ajustar parâmetros disponíveis.
4. Pressionar **Executar**: configuração é congelada; a bolinha e mecanismos iniciam a simulação.
5. Observar resultado e, opcionalmente, pausar, ver em câmera lenta ou inspecionar uma trajetória registrada.
6. Ao sucesso, apresentar confirmação discreta. Ao insucesso, mostrar o que ocorreu sem rotular o jogador.
7. Pressionar **Reiniciar** preserva a montagem e repõe estado físico inicial. Voltar a **Editar** para modificar. Repetir livremente.

Não há exigência de tempo de solução, contagem regressiva ou penalidade por tentativas. A simulação pode terminar automaticamente quando perder o alvo, sair da área válida, ficar estável sem solução ou atingir um limite técnico de execução (não é timer de julgamento). O usuário pode reiniciar.

## 3. Modos

| Modo | Conteúdo | Horizonte |
|---|---|---|
| Desafios | Inventário e peças fixas definidos pelo nível; condições de vitória verificáveis. | MVP |
| Oficina livre | Tabuleiro configurável, kit disponível, sem objetivo obrigatório; criação de experimentos. | Após MVP básico |
| Editor de níveis | Definir objetivo, peças fixas, inventário e solução candidata; validar por simulação; exportar/importar JSON. | Pós-MVP |
| Compartilhamento local | Exportar montagem e nível; importar arquivos validados. | Após MVP |
| Comunidade online | Publicação, votação e troca de níveis. | Fora do MVP; decisão futura |

## 4. Peças

MVP: grid_board, marble, ball_start, straight_track, slope_track, curved_track, bridge, transparent_tube, spring_launcher, funnel, fan, goal. Consulte specs/asset_catalog.json.

Famílias futuras: gangorra, catapulta, trampolim, polias, engrenagens, alavancas, esteira, comporta/sensor, ímã, pêndulo, motor, roda d'água. Cada nova peça deve ter uma função física, diferenciação de uso e teste mínimo. Não adicionar dezenas de peças antes de consolidar as básicas.

## 5. Mecânica e regras de construção

- Grade horizontal X/Z; alturas em degraus de 5 cm conforme o kit.
- Uma peça declara footprint (células ocupadas), rotação permitida, volume de colisão e interfaces. Uma ponte pode ocupar duas células, e passar sobre uma peça em altura diferente somente se a ocupação 3D e folgas permitirem.
- O editor pode sinalizar portas incompatíveis, obstáculos e sobreposições. Vãos livres podem ser intencionais para saltos: não exigir continuidade de todas as portas.
- O jogador não deve precisar montar mecanismos internamente para usar a peça; abre o inspetor apenas quando quiser ajustar configurações permitidas.
- Parâmetros como massa, compressão, rigidez, ângulo, atrito e vento podem ser limitados pelo nível. Não alterar forças durante a execução no modo Desafios.
- Trajetória exibida depois de uma tentativa provém do histórico físico observado, não de um roteiro. Predição analítica é ferramenta opcional e identificada como estimativa.

## 6. Vitória e feedback

Vitória: bolinha autorizada entra no domínio da chegada (sensor) e permanece capturada pelo tempo de permanência especificado no nível, mantendo o critério de estabilidade. Não basta atravessar uma esfera invisível em alta velocidade. O objetivo pode se tornar mais complexo depois.

Falhas observáveis: caiu fora; parou antes do destino; saiu do recipiente; atingiu um obstáculo; ciclo concluído sem vitória. Feedback curto e neutro. Nunca corrigir fisicamente a montagem para forçar vitória.

Métrica opcional após o sucesso: peças utilizadas, energia aproximada adicionada pelos mecanismos, trajetória e número de experimentos (sem ranking obrigatório). Diferentes soluções devem ser aceitas quando satisfizerem as regras e o inventário, não apenas a solução do autor.

## 7. Progressão sugerida

| Nível conceitual | Tema | Tarefa |
|---|---|---|
| Tutorial 0 | Gravidade | Ligar início e destino por rampa |
| Desafio 1 | Energia elástica | Saltar uma célula vazia e acertar o funil receptor |
| Desafio 2 | Direção | Girar curvas, fazer a bolinha contornar um obstáculo |
| Desafio 3 | Atrito | Ajustar superfície e inclinação para chegar sem excesso de velocidade |
| Desafio 4 | Vento | Deslocar uma bolinha leve em canaleta sem contato direto |
| Desafio 5 | Inércia | Comparar resultados com outra massa |
| Integração | Reação em cadeia | Combinar rampa, mola, funil, ponte, túnel e corrente de ar |

Depois da calibração, o Codex deverá numerar e implementar níveis originais. O arquivo inicial inclui o Desafio 1 como rascunho, não reproduz um puzzle existente.

## 8. Escopo / não escopo

**MVP:** web desktop, câmera orbitável, 12 assets básicos, editor de grade, inventário localizado por nível, snap, rotação, inspeção, execução, pausa/reset, 3 níveis validados como mínimo (tutorial, mola e vento), salvar montagem localmente opcional na etapa apropriada, sem backend. A imagem artística é a cena de demonstração final após a física e os ativos estarem prontos.

**Não escopo:** mobile como requisito inicial, multiplayer, serviço de comunidade, economia virtual, contas, pagamentos, física de fluidos completa, coedição, destruição de objetos, simulação de materiais deformáveis em alta fidelidade.

## 9. Critério central de aceitação

Uma montagem tecnicamente possível é bem-sucedida por interação simulada dos componentes; uma montagem incorreta pode genuinamente falhar. O jogador pode alterar uma variável física, observar a diferença e repetir o teste.
