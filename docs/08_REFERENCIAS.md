# 08 — Referências e proveniência

Pesquisa bibliográfica e técnica feita na conversa de concepção. Links foram encontrados/consultados durante a pesquisa prévia; revalidar disponibilidade, licença e versão antes de reutilizar código. Nenhum conteúdo externo foi incorporado ao pacote, exceto a referência artística original criada para este projeto.

## História e jogos

| Referência | O que estudar | Fonte |
|---|---|---|
| Pinball Construction Set (1982; EA 1983) | construção virtual e parâmetros físicos | https://www.computinghistory.org.uk/det/43180/Pinball-Construction-Set/ |
| The Incredible Machine (1993) | mecanismo causal, inventário limitado, desafios | https://www.retrogames.cz/manualy/DOS/The_Incredible_Machine_-_DOS_-_Manual.pdf |
| Marble Drop (1997) | bola, mudança de trajetórias e acionamento | https://www.mobygames.com/game/1349/marble-drop/ |
| Rubik's Games: Playground (1999) | direcionamento de bolas e desafios espaciais | https://www.squakenet.com/game/rubik-s-games/ |
| WhizzBall! (início dos anos 2000) | referência central de interação: grade, arrastar peças, testar, editor | https://criobite.com/archive/whizzball/ ; https://criobite.com/archive/whizzball/how2play.html |
| Crazy Machines | variedade de dispositivos e experimentação | https://www.superkids.com/aweb/pages/reviews/problem/05/crazymachines/merge.shtml |

WhizzBall! foi reconhecido pelo idealizador como o jogo de sua memória. A versão de arquivo é preservação de software de terceiros; não utilizar SWFs, código de engenharia reversa, sprites, níveis, marcas ou interface proprietária como base. Criar design e implementação próprios.

## Repositórios técnicos

| Repositório | Valor | Licença observada/limite |
|---|---|---|
| https://github.com/xyz2357/marble-run | 3D, grade, portas, geometria procedural, Rapier, testes | MIT observada no arquivo LICENSE; principal referência, revalidar commit e ativos |
| https://github.com/Sahil-Arifi/kinetic-lab | simulação, worker, edição e verificação física | MIT observada; referência arquitetural |
| https://github.com/billbudge/PCS_Atari800 | fonte histórica | MIT indicada; não é base moderna |
| https://github.com/SvenFrankson/marble-run-simulator-core | editor e núcleo de pistas 3D | CC BY-NC 4.0 observada; estudo, sem uso comercial |
| https://github.com/SvenFrankson/marble-run-simulator-viewer | visualização do simulador | CC BY-NC 4.0 observada; estudo, sem uso comercial |
| https://github.com/the-butterfly-effect/tbe | regras de desafios físicos em 2D | GPL-2.0 indicada; estudo sem incorporar código no projeto |
| https://github.com/matteo-grella/lorys-lab | progressão e variedade de peças em 2D | MIT observada; estudo do ensino gradual |

No repo marble-run, a inspeção anterior de src/pieces/jump.ts mostrou uma mola visual e um corpo cinemático que efetua o lançamento por velocidade programada. É uma referência de implementação, não prova de um modelo dinâmico de Hooke. O presente projeto prevê uma aproximação energética rotulada seguida do mecanismo dinâmico.

## Direção original

`references/arte_referencia_principal.png`: ilustração desenvolvida durante a conversa e escolhida como direção artística. A imagem é original, com ventilador lateral e inventário ilustrativo. Não representa captura do jogo em execução, nem configurações físicas aferidas.

## Política de licenças

- O projeto não tem uma licença pública escolhida ainda. Não aplicar automaticamente uma licença ao código do usuário.
- Para dependências externas, registrar nome, versão, licença e URL; manter atribuição e notices conforme aplicável.
- Não importar conteúdo/ativos de jogos comerciais. Licença permissiva de repositório não garante permissões de cada asset de terceiro.
- Evitar redistribuir materiais CC BY-NC em produto comercial. Usar projetos com licenças incompatíveis apenas para estudo. Revisar de forma específica antes de copiar qualquer código.
- Não assumir que o que é público no GitHub é livre para reutilizar.
