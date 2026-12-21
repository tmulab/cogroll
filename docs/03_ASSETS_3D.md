# 03 — Plano de produção de assets 3D

## Objetivo

Criar 12 famílias de modelos modulares originais, condizentes com a arte principal, exportadas individualmente em GLB. Elementos reutilizáveis (suporte, parafusos, abraçadeiras) são componentes de construção das famílias; não exigem uma 13ª peça jogável no MVP.

O catálogo inicial é o arquivo `specs/asset_catalog.json`. O catálogo descreve intenção, não GLBs existentes.

## Convenções comuns

- Blender em metros, orientação de autoramento Z-up; exportar GLB glTF 2.0, convergindo para Y-up no runtime. Verificar e documentar a transformação, incluindo direção dos ports e pivôs (não aplicar troca dupla de eixos).
- Grade: célula de 0,20 m; passo vertical de 0,05 m; bolinha nominal de 0,040 m de diâmetro. Medidas de interface definidas em docs/04_FISICA.md.
- Modelo por família: um root `asset_<id>` com origem na base do próprio pivô de posicionamento, no centro da célula âncora. Partes móveis têm pivô individual no eixo real de rotação/translação. Aplicar transforms de modo coerente com exportação; não mover o pivot após nomear sockets.
- Direção canônica de progressão: +X. Portas são marcadores sem mesh, por exemplo `port_in_w` e `port_out_e`, em coordenadas locais; `spawn_ball`, `sensor_goal`, `axis_rotor` e `axis_hinge` conforme tipo. Usar metadados de runtime como autoridade, conferir os marcadores com teste.
- Geometria visual `vis_*`; colisão `col_*` (proxy separado ou prescrita por metadados); partes móveis `mov_*`. Para exportar GLB visual final, excluir proxies que não devam ser renderizados ou garantir que sejam ocultos no runtime.
- Sem escala arbitrária não uniforme: variantes como rampas de 1/2/3 passos e suportes de várias alturas devem ter geometria compatível e portas recalculadas.
- Cores e materiais compartilhados e nomes estáveis: `mat_wood`, `mat_navy_metal`, `mat_brushed_aluminum`, `mat_orange`, `mat_acrylic`, `mat_rubber`, `mat_goal`, `mat_ball`.
- Colisões: bola esfera; estáticos em boxes/convexos compostos ou trimesh estático validado quando indispensável (rampas curvas). Móveis preferir convexos simples. Não usar material PBR para inferir automaticamente massa, atrito ou restituição.
- Parâmetros de runtime em JSON/TypeScript; GLB não decide leis físicas nem lógica de vitória.
- Thumbnails: render de câmera consistente 1:1, transparência/fundo neutro, margem comum. Renderizar do mesmo modelo exportado.

## Famílias do kit inicial

| ID | Modelo / partes móveis | Validação de entregável |
|---|---|---|
| grid_board | base, moldura e tile reutilizável, soquete/furo; grade gerada por instância | proporção constante em NxM, marcação correta |
| marble | esfera perfeita, material variável; sem costura visual | diâmetro 40 mm, collider esférico e massa independente |
| ball_start | berço/recipiente, `mov_release_gate` | uma bola é solta sem teleporte após RUN |
| straight_track | canaleta U, suportes e abraçadeiras | extremidades alinhadas em células adjacentes |
| slope_track | canaleta inclinada, suportes | queda configurável por variantes; tangência/folga junto às portas |
| curved_track | curva U de 90°, suportes | continuidade West→South no modelo canônico; rotações |
| bridge | canaleta elevada, duas bases/traves | travessia de 2 células; folga inferior consultada separadamente |
| transparent_tube | tubo e abraçadeiras; variante reta/cotovelo | interior visível; esfera passa sem prender |
| spring_launcher | berço, guia, `mov_plate`, mola visual, `mov_latch` | bola entra pelo porto, repousa, recebe impulso e sai livre |
| funnel | cone transparente, torre, curva de saída | boca ampla, escoamento inferior contínuo |
| fan | soprador com `mov_rotor`, carcaça, bocal orientável | montado ao lado do percurso; zona de ar independente de collider |
| goal | recipiente de chegada, sensor virtual | captura física + detecção de permanência |

Parâmetros, footprint inicial e nós móveis constam em `specs/asset_catalog.json`. Para o fan, usar o soprador com bocal lateral da arte final, inclusive no inventário.

## Fases de produção

**A — Graybox funcional (engenharia, antes de arte).**
- Gerar primitivas e materiais simples por código; construir grade, bola, peças passivas e sensores.
- Prototipar rampas, lançamento e vento em ambientes mínimos.
- Validar portas, alturas, colisões, forças e reset no motor. Não gastar horas detalhando modelos que podem mudar de escala.

**B — Base visual reutilizável.**
- Produzir paleta, madeira, canaleta, tubo, base e biblioteca de suportes/abraçadeiras em Blender.
- Criar primeiro GLB de canaleta reta; verificar importação, origem e dimensões, comparação com graybox. Exportar thumbnails automaticamente como etapa posterior.
- Criar rampas, curvas e ponte com interfaces idênticas. Não perder o contrato físico durante substituição.

**C — Mecanismos e recebimento.**
- Produzir start, spring_launcher (partes articuladas), funnel, fan (rotor independente) e goal.
- Ajustar modelos com visão em câmera normal e em inspeção.
- Substituir grayboxes progressivamente, não todos de uma vez.

**D — Revisão.**
- Texturas compartilhadas, compressão/otimização compatíveis com o pipeline, redução de draw calls usando instâncias onde fizer sentido.
- Checar nomes, sockets, winding, escala, pivôs, transparência, iluminação, sombra e colisões em jogo.
- Comparar cena final com referência, atualizar catálogo/versão e guardar fonte .blend.

## Orçamento proposto (calibrar em máquina de referência)

- Peça simples: aproximadamente 500–4.000 triângulos visuais; mecanismo: 3.000–12.000; minimizar detalhes que desaparecem na visão normal.
- Collider por mecanismo: preferir 1–10 primitivas ou convexos; medir custo antes de usar trimesh complexo.
- Texturas compartilhadas 512–1024 px, 2048 apenas quando necessário. Reutilizar materiais; evitar mapas enormes individuais.
- MVP: 60 FPS desejáveis em desktop comum; 30 FPS como limite inicial para investigar gargalos. Medir tempo de frame em cena com 20–40 módulos em hardware documentado; não prometer desempenho sem medir.
- GLBs compactos; manter LOD futuro como opção, sem exigir alta complexidade no MVP.

## Entregas por asset

1. Fonte .blend organizada.
2. `<asset_id>.glb` visual exportado.
3. Thumbnail PNG gerenciada pelo pipeline (opcional em graybox).
4. Metadados de dimensões, sockets, parâmetros, collider, massa quando dinâmica e nós animáveis.
5. Caso de teste isolado e uma evidência de importação na cena.
6. Changelog do asset e licença/proveniência.

Checklist: origem na posição canônica; Y-up no runtime; escala em metros; pivot validado; materiais corretos; portas com posição e normal coerentes; bola não atravessa nem prende; colisões separadas; peças móveis animáveis sem deslocar root. A aprovação do asset exige teste em game engine e revisão visual — não apenas render estático.
