# 06 — Plano de implementação para Codex

Cada etapa é uma fatia pequena com uma evidência verificável. Tempo e custo ainda não estimados: depende do ambiente e da geração de assets. Ao fim de cada etapa, apresentar alterações, comandos executados, evidência, limitações e sugerir o próximo passo. Não avançar sem aceite. Se uma meta falhar, corrigi-la antes do próximo incremento.

| Etapa | Resultado | Critério de passagem |
|---|---|---|
| P0 — Bootstrap | Projeto TypeScript executável, WebGL/Three e Rapier inicializado; tooling e checks | dev/build/typecheck/test passam; tela abre; integração headless mínima confirma mundo com gravidade; versões e README registrados |
| P1 — Bancada graybox | grade 7×7, câmera, bola e uma rampa, terreno e destino físico | bola rola de forma observável, cai/para corretamente; free fall/slope e reset headless; captura simples sem truque |
| P2 — Editor modular | catálogo mínimo start/rampa/reta/curva/goal, selecionar, encaixar, girar, excluir, inventário e reset físico | validação de footprint e ports, 4 rotações, limites/undo; tutorial 0 resolvido pelo usuário; uma montagem inválida falha; E2E |
| P3 — Mola e salto | graybox de mola, funil e desafio 1 | medir v e trajetória, variação de compressão muda o alcance; fixture calibrada vence repetidamente; pelo menos duas composições que falham sem "ajuda"; reset elimina energia residual. Modelo energético identificado se adotado, dinâmica da placa em P3b |
| P3b — Mola dinâmica | placa/junta, trava, curso e mola conforme energia real | transferência de energia medida, ausência de dupla aplicação de energia, geometria e contatos confiáveis; comparação com referência analítica, perdas explicadas |
| P4 — Vento e trilhos completos | blower lateral, bridge, tube, curva, desafio de vento | força apenas na região definida, comparação ar ligado/desligado, sem atravessamento do tubo, teste de ponte/curva e cena de integração candidata |
| P5 — Níveis e persistência | mínimo 3 níveis autorais calibrados (tutorial, mola, vento), import/export e save local | schema + semântica validados, restore, sucesso legítimo e falha em cada nível, sem cronômetro de avaliação |
| P6 — Assets realistas | 12 famílias GLB/visuais, materiais, thumbnails, HUD final | aprovação conforme docs/03; importação e equivalência física antes/depois; inventário de modelos finais consistente; benchmark |
| P7 — Oficina livre e acabamento | modo sem objetivo, configuração, câmera, opções de som/movimento | construção livre reproduzível, acessibilidade de teclado, exportação, smoke/performance |
| P8 — Editor avançado (futuro) | novos mecanismos, autoria de níveis, parâmetros e prova de solução | cada peça tem fixture; validação automática de solução candidata; publicação local só após teste |

P3 e P4 podem entregar uma prova prática antes de finalizar a dinâmica da mola. Não prometer fidelidade completa enquanto P3b não passar. P6 não deve mudar a mecânica sem revalidação dos níveis. O primeiro demonstrável é P1 (bola rolando em uma rampa), e o primeiro puzzle montável é P2.

## Etapa P0 — instruções iniciais detalhadas

1. Inspecionar a pasta, os arquivos recebidos e ambiente (Node, package manager, navegador de teste). Não sobrescrever documentação nem instalar ferramentas globais desnecessárias.
2. Validar json/schema/exemplos usando tooling apropriado ou testes. Propor ajustes de inconsistências. Criar estrutura de projeto e lockfile.
3. Selecionar versões estáveis compatíveis de TypeScript, Vite, Three.js, Rapier3D WASM e testes; consultar documentação oficial. Escolher npm/pnpm conforme o ambiente e declarar o gerenciador no README de desenvolvimento. React opcional, decisão explícita.
4. Implementar uma cena mínima original (tabuleiro/piso simples) e inicialização da física, separação render/physics, e um teste headless que inicialize mundo e confirme integração da bola sob gravidade.
5. Adicionar scripts documentados de dev, build, typecheck, testes, lint se adotado; configurar CI apenas após necessidade/aceite.
6. Executar checks, abrir interface e confirmar o resultado. Entregar relatório P0, screenshot só se efetivamente produzido, eventuais problemas e próximos passos. Não adiantar a criação de assets detalhados.

## Ordem prática dos assets após graybox

1. Base + bola + início + canaleta/reta + rampa + destino.
2. Curva, mola e funil.
3. Ponte, tubo e soprador.
4. Modelos de arte aprovados substituem os blocos de cada grupo um por vez.
5. Exportar thumbnail de cada GLB do inventário usando câmera padrão.

## Regras de passagem (gate)

- Documento atualizado com desvio de contrato e motivo; problemas não escondidos.
- Teste automatizado mais inspeção mínima (browser/visual para UI).
- Se depender de física, comportamento medido em ticks e unidades reais.
- Não considerar visual aprovado como teste de física; não considerar fixture de papel como resultado executado.
- Sem overengineering; preservar as etapas estáveis. O usuário deve conseguir reabrir a aplicação a cada marco.
