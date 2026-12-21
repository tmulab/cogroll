# 02 — Direção de arte e experiência visual

## Referência principal

`references/arte_referencia_principal.png` é a referência realista adotada. Faz parte da documentação, não da interface final. A ilustração não é um desenho CAD, não define dimensões e não foi simulada. O soprador lateral nela evita bloquear a bolinha. O ícone do ventilador ainda difere do modelo montado; os assets finais devem ser consistentes.

## Linguagem visual

Maquete mecânica de bancada, realismo estilizado, detalhamento moderado e materiais convincentes. Peças de engenharia sob medida, volumes legíveis em câmera distante, formas com boa silhueta, hardware visível. Evitar aspecto plástico infantil saturado, elementos de ficção tecnológica, renders fotorrealistas pesados ou entulho competindo com a leitura.

### Paleta orientativa (sRGB)

| Papel | Cor | Valor |
|---|---|---|
| Madeira clara | bordo / pinho natural quente | #D6B183 |
| Estruturas | azul-marinho metálico | #263B55 |
| Alumínio escovado | prata neutra | #BFC6C8 |
| Travas e atuadores | laranja industrial | #F18A23 |
| Objetivo | verde | #3D8B50 |
| Bolinha | laranja vivo | #F68A17 |
| Fundo | bege e madeira | #C8AD92 |
| Acrílico | neutro transparente | transmissão/alpha a calibrar |

Cores são sugestões da referência, não amostras rigorosas. Usar acabamento PBR: madeira roughness alta, metal com metalness alto e roughness intermediário, borracha fosca; acrílico legível por bordas, espessura e reflexos. Evitar vidro fisicamente caro demais; transparência deve ser testada no navegador e não esconder a bola. Estado funcional identificado também por forma e ícone (não só cor).

## Cenário e câmera

- Bancada discreta e ambiente iluminado, sem adereços que interfiram no tabuleiro. O fundo pode ser simplificado no MVP.
- Câmera inicialmente ortográfica em 3/4, inclinação aproximada de 35–45° e azimute de 45° em relação à grade, orbitável, zoom e pan limitados; botão "Enquadrar tabuleiro".
- Luz ambiente suave, uma fonte principal quente, luz de preenchimento e sombras moderadas. Padrão de exposição consistente.
- A bola permanece visível; transparência dos tubos e visão alternativa de cima quando necessário.
- Modo de inspeção pode desligar adereços ou exibir colliders/portas sem alterar física.
- Nenhum texto impresso nos modelos; nomes e medidas são UI, fora das texturas dos assets.

## Frontend original

Layout desktop responsivo:
- Área central 3D (maior evidência visual), com grade e peças.
- Faixa inferior de inventário com miniatura 3D do MESMO modelo do tabuleiro, quantidade e nome acessível. Categorias quando catálogo crescer.
- Barra pequena de comandos: Executar, Pausar/Continuar, Reiniciar, Desfazer/Refazer, câmera; textos ou tooltips claros.
- Inspetor lateral recolhível, só ao selecionar uma peça, com os parâmetros relevantes e valores/unidades.
- Objetivo do nível resumido, status de edição/execução e feedback sem competir com a cena.
- Modo edição: ghost semitransparente, realce de célula e indicação de incompatibilidade. Durante execução, seleção para inspeção pode existir, mas alterações bloqueadas.

A referência histórica é WhizzBall! pelo conceito de grade, montagem por peças e teste simples; a composição e elementos visuais do novo jogo são próprios. Não copiar tela, paleta específica, texturas, ícones, personagens ou níveis daquele jogo.

## Acessibilidade

- Sem cronômetro obrigatório; jogar de forma pausada e previsível.
- Cores + forma + mensagem para estados de erro/sucesso.
- Teclado como alternativa a drag-and-drop: selecionar, navegar células, girar, colocar, excluir.
- Preferência por reduzir animações de UI; permitir desativar efeitos e som.
- Pausa/avanço por passo quando possível, sem estímulo sonoro agressivo.
- Texto de alto contraste, áreas clicáveis confortáveis e sem instruções exclusivamente em movimento.
