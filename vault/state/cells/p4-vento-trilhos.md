# Cell: p4-vento-trilhos
**ID:** p4-vento-trilhos
**Area:** vento
**Opened:** 2026-12-21 · **Status:** ✔
**Objective:** P4: blower lateral, bridge, tube e curva com força regional, comparação ar ligado/desligado, sem atravessamento do tubo, teste de ponte/curva e cena de integração candidata (docs/06)
**Boundary:** in: docs/06 (critério P4 literal), docs/04 §5–§6, specs/asset_catalog.json (fan/bridge/transparent_tube/curved_track), src/ + tests/ + editor.html | NOT in: specs/, levels/, P5+, assets finais, backend/CI/git/deploy
**Inputs:** documentos da etapa e código P0–P3b · **Outputs:** docs/P4.md, código de vento/ponte/tubo/curva, testes, docs/p4-vento.png
**Allowed operations:** editar src/, tests/, docs/, CHANGELOG.md, package.json (scripts), editor.html · **Prohibited operations:** specs/, levels/, Node global, P5+
**Dependencies:** editor P2 + física de cena P1–P3b estáveis; sem paralelismo (Hudson pediu 1 célula por vez)
**Done criterion (binary):** 🔵 aguardando aceite humano — não marcar ✔; entrega exige build+typecheck+testes+E2E verdes e critérios P4 documentados um a um
**Last fact:** VERIFIED: Hudson aceitou a entrega PARCIAL da P4 em 21/12/2026 (Aceitar parcial). docs/P4.md: blower lateral com forca regional (campo zero fora de 0,4 m / raio 0,07 m); comparacao ar ligado/desligado (P-05: ligado 4 m/s alcanca x>0,2; desligado x<0,2); tubo sem atravessamento (P-03 x>0,35); curva arco real 90 graus R=0,1 m (P-03 z>0,6). Limitacoes aceitas: bridge nao testado fisicamente; desafio de vento nao jogavel no editor; cena de integracao sem bridge/tube/curva simultaneos. 42/42 testes; 2/2 E2E Chromium; build e typecheck OK. Hudson autorizou abrir a P5 (niveis e persistencia) em sequencia.
**Build/typecheck:** build 826ms (aviso chunk OrbitControls existente desde P0), typecheck 0 erros.
**Decisions:** Junta prismatica, calibracao do funil e desafio 1 jogavel no editor ficam para iteracao futura. P5 autorizada pelo Hudson nesta resposta.
**Open issues:** Calibração da captura no goal com vento (bola avança mais mas não vence de forma confiável). Ponte não testada fisicamente. Cena de integração candidata (bridge+tube+curva+fan simultâneos) fica para P5.
**Minimal context (≤5 lines):** Hudson autorizou P4 após encerrar a operação de medição de GPU ("vai", 21/12/2026). P0–P3b estáveis; curva hoje usa caixa reta provisória (docs/P2). specs/ e levels/ intocáveis. P4 implementada e testada; aguardando aceite de Hudson.

## ➜ NEXT STEP (doable in <5 min, without thinking)
—
