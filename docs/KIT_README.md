# Oficina Mecânica — pacote inicial de projeto

**Codinome provisório:** Oficina Mecânica (nome comercial ainda não definido).  
**Versão da especificação:** 0.1.0 — 21 de dezembro de 2026.  
**Estado:** documentação de pré-produção; nenhum jogo ou asset GLB implementado neste pacote.

## O que vamos construir

Um puzzle 3D original de construção de máquinas: o jogador posiciona peças numa matriz, ajusta mecanismos, libera uma bolinha e observa a física da solução. A finalidade é divertir pela descoberta e pelo raciocínio físico, sem cronômetro obrigatório. A identidade visual é uma maquete mecânica realista em madeira, metal e acrílico.

A referência artística aprovada está em [references/arte_referencia_principal.png](references/arte_referencia_principal.png). Ela é uma ilustração conceitual, não prova de que o percurso funcione no simulador.

## Como começar numa pasta vazia do Codex

1. Extraia este pacote na raiz da pasta de trabalho escolhida (não crie uma segunda pasta dentro dela).
2. Abra a pasta no Codex.
3. Leia e utilize [AGENTS.md](AGENTS.md), que define as regras de execução do projeto.
4. Cole o prompt de início abaixo no Codex. Não solicite a implementação de todo o jogo de uma só vez.

> Leia AGENTS.md, README.md e os documentos em docs/. Inspecione os contratos em specs/ e o nível experimental em levels/. Faça primeiro a Etapa P0 indicada em docs/06_PLANO_IMPLEMENTACAO.md: valide o ambiente, escolha versões compatíveis e crie o esqueleto executável do projeto com Three.js + Rapier3D, sem backend, com documentação e testes. Não faça as etapas seguintes até apresentar a evidência de aceite de P0. Use a imagem em references/ como direção artística, sem confundi-la com assets prontos. Proponha alterações nos contratos antes de realizá-las.

## Mapa dos documentos

| Arquivo | Finalidade |
|---|---|
| docs/01_GDD.md | Visão, mecânica, modos, progressão e escopo |
| docs/02_DIRECAO_ARTE.md | Estilo visual, câmera, UI e materiais |
| docs/03_ASSETS_3D.md | Catálogo, requisitos GLB, colisões e produção |
| docs/04_FISICA.md | Contrato físico, unidades, gravidade, molas, vento, validação |
| docs/05_ARQUITETURA.md | Arquitetura, estados, entidades, dados e interfaces |
| docs/06_PLANO_IMPLEMENTACAO.md | Etapas e critérios objetivos de aceite |
| docs/07_QUALIDADE_E_NIVEIS.md | Testes, telemetria local, níveis e fixtures |
| docs/08_REFERENCIAS.md | Referências históricas/técnicas, licenças e limites |
| specs/asset_catalog.json | Catálogo inicial de 12 assets, contrato proposto |
| specs/level.schema.json | Esquema de dados de nível v0.1 |
| levels/level_001_draft.json | Primeiro desafio, rascunho para calibração |
| levels/level_001_fixture_draft.json | Montagem candidata, destinada ao teste, não à UI pública |
| references/arte_referencia_principal.png | Conceito visual realista escolhido |
| assets/README.md | Organização futura dos GLBs, fontes Blender e thumbnails |

## Decisões já estabelecidas

- Experiência de montagem e teste inspirada no gênero de WhizzBall!, com arte, peças, níveis, nome e interface originais.
- Engine física tridimensional real, independente da renderização.
- MVP web desktop, local, sem cadastro, sem monetização e sem dependência de servidor.
- Interface em português brasileiro; identificadores e nomes de código em inglês.
- Protótipo inicial com 12 assets; prioridade para uma solução física validada antes do polimento.
- Experimentos sem pressão de tempo. As métricas servem à compreensão, não à punição.
- Referências externas são para estudo; não importar sprites, telas, níveis, marcas ou modelos de jogos comerciais.

Os parâmetros numéricos, tamanho final do tabuleiro, arquitetura e codinome são decisões de projeto propostas; podem ser ajustados com aprovação documentada durante a pré-produção.
