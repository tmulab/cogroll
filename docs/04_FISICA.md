# 04 — Especificação física

**Status:** valores iniciais propostos; calibrar com testes. A fidelidade física é a característica central do produto, mas o jogo não é um software de engenharia certificado.

## 1. Sistema de unidades e contrato geométrico

SI: metro, kg, segundo, newton. Três eixos: +X leste, +Y cima, +Z sul. Gravidade inicial (0, -9,81, 0) m/s². Grade horizontal; origem mundial na quina noroeste do tabuleiro. Centro da célula (c,r) = ((c+0,5)L, 0, (r+0,5)L), L=0,20 m. O dado `anchorHeightSteps` eleva o root em múltiplos de H=0,05 m. Rotações de 90° no eixo Y conforme regra do documento de arquitetura: yaw positivo de jogo leva +X para +Z (transformação a ser convertida para o sinal correspondente do renderizador).

A coordenada vertical informada nos ports é a **linha de centro nominal da esfera** de raio 0,020 m ao cruzar a interface, não a superfície inferior da canaleta. Portas do modelo são relativas ao root. A malha, collider e markers devem usar o mesmo referencial.

| Propriedade | Valor inicial proposto |
|---|---:|
| Célula horizontal L | 0,20 m |
| Degrau de altura H | 0,05 m |
| Tabuleiro inicial | 7×7 células |
| Raio da bolinha | 0,020 m |
| Massa nominal | 0,003 kg (plástico leve, massa efetiva) |
| Largura livre interna da canaleta | ~0,056 m |
| Diâmetro interno mínimo do tubo | ~0,056 m |
| Tolerância inicial de alinhamento de portas | 0,002 m |
| Gravidade | 9,81 m/s² |
| Passo fixo inicial | 1/120 s |

Calibre as folgas e a largura para evitar que contato lateral, bordas e descontinuidades imponham impulso artificial. Em peças passivas, combinar trajetórias/curvatura e assegurar folgas para a esfera. Considerar variação de diâmetro em etapa posterior; o kit inicial admite apenas a esfera nominal.

## 2. Estado e tempo

A esfera é um corpo rígido dinâmico, com massa, velocidade linear, angular, momento de inércia definido pelo modelo e colisão esférica. O modelo padrão pode aproximar a bolinha leve por esfera de massa efetiva e inércia de esfera maciça (I=2/5 m r²), simplificação declarada; se a variante for casca oca, usar I=2/3 m r² ou configuração equivalente documentada do motor, sem assumir equivalência.

Executar física em passos fixos. Acumulador limita catch-up de modo explícito; em caso de lag, priorizar consistência e exibir diagnóstico se necessário. Não alterar gravidade, timestep ou amplitude de força para acelerar animação. Câmera lenta apresenta passos físicos mais devagar, sem mudar o modelo. Usar CCD na esfera rápida e testar atravessamento. Renderização interpola snapshots; headless usa a mesma lógica.

Determinismo é meta no mesmo conjunto de versão, plataforma e seed, não garantia bit a bit entre navegadores. Testes repetidos verificam tolerâncias e resultado.

## 3. Gravidade, rolamento, materiais

- Gravidade afeta o corpo continuamente; rampa converte energia potencial em movimento. A relação v²≈2gh é ideal para corpo deslizando sem rotação/perdas; esfera maciça rolando sem escorregar idealmente possui v²=10gh/7.
- Motor calcula contato, atrito e restituição; material físico é explicitamente separado de renderização. Atrito estático/dinâmico do motor e resistência ao rolamento não são a mesma coisa.
- Propõe-se começar com coeficientes de contato na bola/canaleta da ordem de 0,2–0,4 e restituição 0,1–0,35 conforme material; documentar regras de combinação e calibrar. Não apresentá-los como propriedades laboratoriais medidas.
- Se a esfera não perder energia de modo adequado em trajetos planos, implementar torque/força efetiva de resistência ao rolamento com formulação e limite conhecidos, sem amortecer arbitrariamente só para passar nível.
- Peças ativas exigem fonte de energia declarada. Peças passivas não ganham velocidade sem explicação por gravidade, estado inicial ou colisão/transferência de energia.

## 4. Mola lançadora

A mola é montada sob berço/guiado. Estado: `preloaded → waiting_ball → latched_ball → release → return/spent` (nomes finais podem mudar desde que testados). A bola chega pelo porto, entra no berço e estabiliza antes da liberação; frenagem/contato devem ser visíveis/explicáveis. A precompressão é energia inicial da montagem, manualmente ajustada ao editar. Recarregar apenas via reset ou mecanismo futuro que aporte energia.

Lei de Hooke ideal: F = -k x, com k em N/m e deslocamento x em m. Energia elástica U = 1/2 k x². Na versão física final preferir placa de massa definida guiada por junta, batentes e força elástica/dissipação documentadas; evitar energias artificiais em contatos com peças estáticas. O atuador/corpo dinâmico tem curso limitado, trava e orientação; não atravessar paredes. Uma mola subitamente fica sem energia após a liberação até recarga.

**Prova de conceito autorizada, temporária:** aplicar impulso calculado uma única vez na esfera capturada, obtendo energia efetiva eta*U e velocidade v≈sqrt(2 eta U/m). Deve ser identificado como "modelo energético simplificado" e a física externa ao lançamento (voo, contato, atrito e captura) deve continuar integrada pelo motor. É proibido ajustar v para acertar o funil por código, ou usar trajetória cinematográfica guiada. O fator eta representa perdas efetivas provisórias; a versão dinâmica não deve duplicar energia usando também esse impulso.

Faixa inicial de interface: k entre 5 e 45 N/m, compressão de 0,01 a 0,04 m, ângulo de lançamento 15–60°, bloqueável por nível. O primeiro desafio fixa k=20 N/m e ângulo=30°, deixa compressão ajustável; mola nominal em 0,025 m. Valores sujeitos a teste.

Exemplo analítico para conferir a montagem candidata do nível 001:
- release center nominal: x=0,75 m, y=0,24 m; recepção centro nominal x=1,10 m, y=0,18 m, mesmo z.
- distância horizontal d=0,35 m e desnível Δy=-0,06 m.
- no modelo de projétil sem resistência do ar: Δy=d tan(theta)-g d²/(2 v² cos²(theta)).
- theta=30° implica v≈1,75 m/s.
- k=20 N/m, x=0,025 m → U=0,00625 J; para eta=0,75 e m=0,003 kg, v≈1,77 m/s.
- As aproximações estão próximas; não significam que o nível já funciona. O motor deve verificar o lançamento, altura real, obstáculos, funil e trajetória. Para a boca, considerar margem de captura em função do raio da bola. Medir velocidade observada (não forçar alinhamento). A configuração pode mudar após avaliação.

O usuário deverá conseguir comparar compressão baixa, nominal e alta e observar diferentes alcances; não usar uma "zona de sucesso" escondida para corrigir erro.

## 5. Vento

Soprador lateral aponta um jato para o percurso, sem bloquear fisicamente a bola. Em MVP aplicar um campo local de velocidade do ar, com origem, direção, raio/distância e decaimento definidos, somente dentro da região de atuação. Mostrar linhas de fluxo apenas como indicação visual. Não aplicar força fora da região nem atravessar barreiras opacas se houver um teste simplificado de obstrução implementado; enquanto esse teste não existir, declarar que zona é uma aproximação sem oclusão.

Modelo de arrasto aproximado: F_drag = (1/2) rho_air Cd A |v_air - v_ball| (v_air - v_ball), A = πr². Usar densidade inicial 1,2 kg/m³ e Cd=0,47 como aproximações de esfera, não como simulação CFD. Limitar parâmetros do brinquedo com faixa proposta de velocidade de ar 0–8 m/s; orientação selecionável. A mola e o vento são fontes explícitas de trabalho/energia. Se F for aplicado por substep, usar a API de força correta (ou impulso F*dt) para não somar F e F*dt duas vezes.

Teste aproximado: para bola inicialmente em repouso, r=0,02 m e ar a 4 m/s, magnitude inicial ≈0,00567 N sem obstáculos; para massa 0,003 kg, aceleração de arrasto ≈1,89 m/s² sem contato. Teste unitário da função; dinâmica em pista é distinta devido a contato, rotação e mudança na velocidade relativa.

## 6. Ponte, tubo e funil

A ponte mantém o caminho em altura e libera uma região abaixo; não acelera sem fonte. Tubo protege o trajeto e tem diâmetro livre maior que o da bolinha. Curvas devem evitar arestas concavas que prendam a esfera. O funil recebe a trajetória pela gravidade, entrega por saída inferior contínua. Um cone bonito que retenha a bolinha, não tenha saída ou alinhe a saída acima do gargalo é falha física.

## 7. Sensores, sucesso e reset

Sensores não aplicam força; emitem eventos. Goal exige centro da esfera em volume de captura, permanência de 0,5 s e velocidade abaixo do limite de 0,1 m/s (proposto). Rastro é registro de posições do motor. A saída do mundo é condição de falha; um limite técnico opcional de 30 s de tempo simulado evita loops sem fim, nunca aparece como cronômetro de desempenho. Limite configurável por nível.

Reset: reconstrução ou restauração determinística do mundo a partir do documento de cena, incluindo mecanismos pré-carregados, posições, velocidades, sementes, tempo, sensores e histórico. Nenhum estado residual de energia ou colisão.

## 8. Medição e aprendizagem

A interface pode mostrar posição, velocidade, energia cinética e potencial aproximadas; energia do mecanismo e vento quando medíveis. Fórmulas e simplificações descritas em ajuda. A precisão visual deve ser compatível com a precisão do motor; valores arredondados sem falsa exatidão. Mostrar dados como ferramenta opcional, mantendo a experiência de brincar sem planilha.
