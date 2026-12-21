# Passagem para o opencode: terminar o plugin `tmulab-gpu`

> Escrito em 17/12/2026. Cole este arquivo inteiro como primeira mensagem de uma sessão nova do **opencode**.
> Quem fala com você é o Hudson: responda em **português do Brasil**, curto, com tabelas pequenas e **no máximo uma pergunta por mensagem** (sempre com uma recomendação).

## 0. Regras que não se negociam

1. **Uma tarefa por vez.** Grave o arquivo de código **primeiro** e o teste depois. Rode os testes antes de dizer que terminou.
2. **Nunca imprima segredos** (tokens, senhas, linhas de `.env`). Para conferir um `.env`, liste só os **nomes** das chaves.
3. **Não troque modo de GPU** no servidor (`~/bin/modo-*`) nem reinicie serviços. Ler é livre.
4. **Sem push e sem deploy** sem o "sim" do Hudson.
5. Arquivos com **no máximo ~200 linhas**.
6. Antes de relatar um problema, leia `C:\Users\hudso\.claude\leia-antes-de-relatar-problemas.md`.

## 1. O que é o plugin

O `tmulab-gpu` (chave `tmulab.gpu`) controla **todas as GPUs** em um lugar só: quem está usando, reservas com prazo, fila, previsão e sugestão de onde rodar.

| Máquina | Como se fala com ela |
|---|---|
| GPU server de casa (2× RTX 5060 Ti) | `ssh gpu` → trava `~/bin/gpu-vez` (instalada em 17/12) |
| Notebook RTX 4070 | `C:\Users\hudso\.local\bin\modos-4070\status-4070.ps1` + trava local |
| AMD R9700 (nuvem acadêmica) | API do JupyterHub (token `AMD_TOKEN` no `.env` do tmulab-edtech-nll). **Só para o jogo errante_unreal** |
| Google Colab | `C:\Users\hudso\.local\bin\colab.exe` (`usage`, `sessions`) |

Documentos de referência:
- Contrato aprovado: `tmulab-plugins\packages\tmulab-gpu\CONTRATO-RASCUNHO.md`
- Guia do servidor: `tmulab-edtech-nll\docs\GPU-SERVER.md` (seção 10: `gpu-vez`)

## 2. O que JÁ está pronto (não refaça)

| Parte | Onde | Estado |
|---|---|---|
| Contrato + motor de reservas | `tmulab-plugins/packages/tmulab-gpu/` | ✅ 75 testes |
| Trava real no servidor | `~/bin/gpu-vez` + guarda nos `modo-*` | ✅ instalada |
| Adaptadores das 4 máquinas | `tmulab-plugins/composicoes/gpu/` | ✅ |
| Comando `gpu` | `tmulab-plugins/tools/gpu-cli.mjs` (`pnpm gpu …`) | ✅ 74 testes, commit `7dbe737` |

Conferir rapidamente que está tudo de pé:
```bash
cd C:/Users/hudso/Documents/GitHub/tmulab-plugins
node --test tools/gpu-cli.test.mjs composicoes/gpu/*.test.mjs   # deve dar 74 pass
node tools/gpu-cli.mjs status                                    # só leitura, 4 máquinas
```

## 3. O que FALTA (faça nesta ordem)

### Tarefa A: o painel mostra de quem é a vez

Repositório `C:\Users\hudso\Documents\GitHub\tmulab-apps`, app `apps/monitor` (Next.js 15, vitest). Nada foi feito ainda (só o `tsconfig.tsbuildinfo` aparece alterado e deve ficar fora do commit).

Leia antes, e só isto: `apps/monitor/CLAUDE.md`, `src/lib/control-modos.ts` (lista fechada `SCRIPTS_PERMITIDOS`), `src/app/ModoPanel.tsx`, `src/lib/control-modos.test.ts`.

Fato: `~/bin/gpu-vez status` imprime **uma linha JSON**, por exemplo:
```json
{"ok":true,"cmd":"status","maquina":"gpu-casa","agora":1797532507,"ativas":[{"id":"v-5-1797537988","gpus":[1],"modo":"comfy","projeto":"errante_unreal","sessao":"s1","motivo":"props","expira_em":1797538108}]}
```
Quando um `modo-*` é recusado pela trava, ele sai com **código 3** e imprime `gpu-vez: GPU 0,1 reservadas por <projeto>/<sessao> (modo X) ate HH:MM` e depois `RECUSADO: ...`.

Passos:
1. Acrescente `/home/hudson/bin/gpu-vez status` à lista fechada, **só para leitura** (sem argumentos do cliente). Atualize o teste que trava o conjunto exato.
2. Crie `src/lib/gpu-vez.ts` (≤ 80 linhas): `lerVez(saida)` → `{ ativas: [{gpus, modo, quem: "projeto/sessao", ate: "HH:MM" em America/Sao_Paulo}] }` ou `null` se não for JSON; `lerRecusa(saida)` → a frase "GPU … reservadas por … ate …" ou `null`.
3. Crie `src/lib/gpu-vez.test.ts` (≤ 80 linhas): sem ativas, uma ativa, JSON quebrado, recusa reconhecida, saída sem recusa.
4. No `ModoPanel.tsx`: linha **"Vez:"** com "livre" ou "GPU 1 com errante_unreal/s1 até 11:43 (comfy)"; quando um botão for recusado, mostre a frase da recusa em vez do erro genérico. Se o arquivo passar de ~200 linhas, crie um subcomponente.
5. Verifique, dentro de `apps/monitor`: `npx tsc --noEmit`, `npx vitest run`, `npx next build` (os três verdes).
6. Mostre o resultado ao Hudson. Com o "sim" dele: commit em pt-BR terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` e push com a conta tmulab:
   ```bash
   gh auth switch --user tmulab && git push origin master; gh auth switch --user hudsonbonomo
   ```
   (sempre volte para hudsonbonomo, mesmo se o push falhar). Depois reinicie o painel: mate o processo da porta 5277 (`netstat -ano | findstr :5277`) e rode `pwsh -NoProfile -File ./monitor.ps1 -Prod` em `apps/monitor`; confira `http://127.0.0.1:5277/login` = 200.

### Tarefa B: fechar a célula no Cellular Mode

```bash
cd C:/Users/hudso/Documents/GitHub/tmulab-plugins
node tools/cellmode/cli.mjs status        # célula aberta: gpu-cli-e-adaptadores
```
Pause a célula com os fatos (comando `gpu` + 74 testes + painel). O **✔** só com o "sim" do Hudson (`complete --confirm`).
Para qualquer commit neste repositório, o gancho exige a verificação completa: rode **com a variável problemática removida**:
```bash
env -u VIEWLABS_PLANTA node tools/gates/verify-final.mjs
env -u VIEWLABS_PLANTA git commit -m "..."
```

### Tarefa C: as sessões passam a pedir a vez

Sem isso, a trava existe mas ninguém a usa. Escreva um **texto curto** (para o Hudson colar nas sessões do **jogo** e do **MBA**) explicando:
```text
Antes de trocar o modo da GPU ou rodar trabalho pesado no GPU server:
  pnpm --dir C:/Users/hudso/Documents/GitHub/tmulab-plugins gpu reservar --maquina gpu-casa --gpus 0,1 --modo comfy --minutos 30 --projeto <seu-projeto> --sessao <nome> --motivo "<o que vai fazer>"
Ao terminar: gpu soltar <id>.  Para ver quem está usando: gpu status.
Se a resposta for RECUSADO, espere ou use gpu onde --perfil <perfil> --projeto <projeto>.
```
Mostre o texto ao Hudson; ele decide onde colar.

## 4. Pendências que NÃO são desta tarefa (só para saber)

- O RAM novo do GPU server (17/12) → subir a Qwen para 512K. É outra sessão.
- A música (ACE Music) ainda não está no GPU server (falta atualizar o ComfyUI para v0.49.1 com a fila vazia).

## 5. Como terminar

Ao acabar (ou se o Hudson disser "parar"): resuma em uma tabela o que ficou pronto, o que falta, e deixe a célula pausada com o próximo passo concreto.
