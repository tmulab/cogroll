// E2E P8 (autoria de níveis): criar nível no editor, posicionar peças, publicar com
// smoke, persistir via localStorage, recarregar, editar e recusar id duplicado.
// Segue o padrão de tests/e2e/editor.ts (Playwright + Vite dev server + hook __oficina).
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

type PieceInfo = { assetId: string; cell: { c: number; r: number }; yawQuarterTurns: number };
type OficinaHook = {
  project: (c: number, r: number) => { x: number; y: number };
  pieces: () => PieceInfo[];
  mode: () => string;
  authoring: () => boolean;
  level: () => string;
};

const authoring = (page: Page) =>
  page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.authoring());
const levelId = (page: Page) =>
  page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.level());
const piecesOf = (page: Page) =>
  page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.pieces());
const project = (page: Page, c: number, r: number) =>
  page.evaluate(([cc, rr]) => (window as unknown as { __oficina: OficinaHook }).__oficina.project(cc, rr), [c, r]);

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
try {
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(`${url}editor.html`);
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    assert.equal(await authoring(page), false);

    // "Novo nível" abre o formulário de autoria
    await page.locator('#new-level').click();
    assert.equal(await page.locator('#authoring-panel').isHidden(), false);
    await page.locator('#nl-id').fill('Teste E2E');
    await page.locator('#nl-title').fill('Nível E2E de autoria');
    await page.locator('#nl-objective').fill('Leve a bola do início ao destino');
    await page.locator('#nl-create').click();

    // Modo autoria: painel fecha, inventário com 18 assets, #save vira "Salvar nível"
    assert.equal(await page.locator('#authoring-panel').isHidden(), true);
    assert.equal(await authoring(page), true);
    assert.equal(await page.locator('#inventory .inv-item').count(), 18);
    assert.equal(await page.locator('#save').innerText(), 'Salvar nível');
    assert.equal(await levelId(page), 'teste_e2e');

    const canvas = page.locator('canvas');
    const clickCell = async (c: number, r: number) => {
      const pos = await project(page, c, r);
      await canvas.click({ position: pos });
    };

    // Sem a peça goal não publica (mensagem de orientação)
    await page.locator('#inventory [data-asset="ball_start"]').click();
    await clickCell(0, 3);
    await page.locator('#save').click();
    await page.locator('output').filter({ hasText: 'goal' }).waitFor();
    assert.equal(await authoring(page), true, 'continua em autoria após falha');

    // Posiciona o goal e publica — o smoke (mundo constrói) roda antes de gravar
    await page.locator('#inventory [data-asset="goal"]').click();
    await clickCell(4, 3);
    await page.locator('#save').click();
    await page.locator('output').filter({ hasText: 'Nível publicado' }).waitFor({ timeout: 30000 });
    assert.equal(await authoring(page), false);
    assert.equal(await levelId(page), 'teste_e2e');
    assert.equal(await page.locator('#level-select option[value="teste_e2e"]').count(), 1);

    // Recarregar: o nível custom persiste (localStorage) e continua selecionável
    await page.reload();
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    assert.equal(await page.locator('#level-select option[value="teste_e2e"]').count(), 1);
    await page.selectOption('#level-select', 'teste_e2e');
    assert.equal(await levelId(page), 'teste_e2e');
    assert.match(await page.locator('#objective').innerText(), /Nível E2E de autoria/);

    // Id duplicado é recusado no formulário
    await page.locator('#new-level').click();
    await page.locator('#nl-id').fill('teste_e2e');
    await page.locator('#nl-title').fill('Duplicado');
    await page.locator('#nl-objective').fill('Qualquer objetivo');
    await page.locator('#nl-create').click();
    await page.locator('output').filter({ hasText: 'Id já existe' }).waitFor();
    await page.locator('#nl-cancel').click();
    assert.equal(await page.locator('#authoring-panel').isHidden(), true);

    // "Editar nível" recarrega as fixedPieces como peças posicionadas em autoria
    await page.locator('#edit-level').click();
    assert.equal(await authoring(page), true);
    const placed = await piecesOf(page);
    assert.equal(placed.length, 2, 'fixedPieces recarregadas como peças posicionadas');
    assert.deepEqual(placed.map(p => p.assetId).sort(), ['ball_start', 'goal']);

    assert.deepEqual(errors, []);
    console.log(`${url}editor.html Chromium ${browser.version()}: autoria P8 — criar, exigir goal, publicar (smoke), persistir, recarregar, editar e id duplicado OK`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}