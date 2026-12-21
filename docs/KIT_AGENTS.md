# Instruções para os agentes do projeto

## Missão
Construir um puzzle 3D de engenharia experimental original, guiado por README.md e docs/01_GDD.md. A física é a regra do jogo. Não implementar uma animação de trajetória predefinida como se fosse física real.

## Ordem de trabalho
1. Ler toda a documentação, catálogo, esquema de nível e fixtures; verificar contradições. Resolver e documentar antes de codificar.
2. Seguir docs/06_PLANO_IMPLEMENTACAO.md por etapas. A cada etapa, declarar objetivo, arquivos, testes, resultado e pendências. Não avançar automaticamente sem aceite do usuário.
3. Na primeira execução, partir de uma pasta de projeto limpa. Criar repositório local apenas se necessário e não houver um existente; não publicar nem enviar código a serviços externos sem pedido.
4. Priorizar fatias verticais pequenas, verificáveis e aproveitáveis. Evitar grandes refatorações e dependências desnecessárias.
5. Manter o frontend jogável a cada incremento. Testar com browser e física headless sempre que possível.

## Regras físicas e de software
- SI (m, kg, s), eixo Y para cima, gravidade inicial 9.81 m/s², passo de simulação fixo de 1/120 s como meta inicial.
- Coordenadas de grade X/Z e altura separada; seguir docs/04_FISICA.md e docs/05_ARQUITETURA.md.
- A física é autoridade sobre posição, velocidade, eventos e vitória durante RUNNING; renderização apenas apresenta os resultados. Não aplicar teleporte, snap ou força invisível para acertar o alvo.
- Pode haver simplificações declaradas de motor, mas nunca ocultas. Diferenciar protótipo energético da mola com impulso analítico e versão dinâmica com mecanismo. O vento atua por força dentro de zona explicitamente definida.
- Separar meshes visuais, colliders, portas, parâmetros e mecanismos. Não usar identificação por nome de mesh como única fonte de dados.
- Usar geometria de colisão simples/composta; objetos móveis não devem depender de concave trimesh sem validação.
- Um nível novo nunca é dito resolvido sem teste feito no motor. O arquivo level_001_fixture_draft.json é apenas uma hipótese de montagem. Arquivo de documentação não é evidência de execução.
- Reset restaura o estado inicial de todas as partes, incluindo energia, bolinha, mecanismos, sensores, sementes e contadores.

## Design
- Seguir references/arte_referencia_principal.png e docs/02_DIRECAO_ARTE.md: visual de maquete realista com madeira, metal azul-marinho, alumínio, acrílico e detalhes laranja. Não reproduzir interface ou elementos de WhizzBall!; apenas princípios de interação do gênero.
- Não usar arte final antes da prova de cinemática e colisões; prototipar com formas simples, depois substituir a apresentação pelos GLBs mantendo o contrato físico.
- Não criar cronômetro compulsório, pressão de velocidade ou feedback negativo. A experiência valoriza ajustar hipóteses e testar de novo.

## Licenças e dados
- Pesquisar e registrar a licença exata da versão e dos assets antes de qualquer importação; manter notices necessários. Não copiar conteúdo não comercial, sem licença ou conteúdo de terceiros sem autorização.
- Dependências permissivas preferidas (MIT/Apache/BSD quando apropriado). Verificar versões e APIs na documentação oficial.
- Não usar serviços pagos nem chaves/API sem autorização. Nenhum dado pessoal ou telemetria remota no MVP.

## Evidências obrigatórias
- Typecheck/lint conforme tooling adotado, testes unitários, testes físicos de integração e testes E2E dos fluxos de interação.
- Reportar resultados de comandos efetivamente executados; não inventar números, screenshots ou testes.
- Atualizar docs/ e um CHANGELOG.md sempre que decisões, contratos ou interfaces mudarem. Se um teste falhar, informar repro e não marcar aceite.
- Quando uma mudança afetar comportamento público, atualizar exemplos JSON e testes junto com o código.
