import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

type PieceInfo = { assetId: string; cell: { c: number; r: number }; yawQuarterTurns: number };
type OficinaHook = {
  project: (c: number, r: number) => { x: number; y: number };
  pieces: () => PieceInfo[];
  mode: () => string;
};

const project = (page: Page, c: number, r: number) =>
  page.evaluate(([cc, rr]) => (window as unknown as { __oficina: OficinaHook }).__oficina.project(cc, rr), [c, r]);
const pieces = (page: Page) =>
  page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.pieces());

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
    assert.deepEqual(errors, []);
    assert.match(await page.locator('output').innerText(), /Modo edição/);

    const inventory = page.locator('#inventory .inv-item');
    assert.equal(await inventory.count(), 16);
    assert.match(await inventory.nth(0).innerText(), /Reta/);
    assert.match(await inventory.nth(1).innerText(), /Rampa/);
    assert.match(await inventory.nth(2).innerText(), /Curva/);
    assert.match(await inventory.nth(3).innerText(), /Mola/);
    assert.match(await inventory.nth(4).innerText(), /Ponte/);
    assert.match(await inventory.nth(5).innerText(), /Tubo/);
    assert.match(await inventory.nth(6).innerText(), /Soprador/);
    assert.equal(await inventory.nth(2).isDisabled(), true, 'curva fora do inventário do tutorial 0');
    assert.equal(await inventory.nth(3).isDisabled(), true, 'mola fora do inventário do tutorial 0');
    assert.equal(await inventory.nth(4).isDisabled(), true, 'ponte fora do inventário do tutorial 0');
    assert.equal(await inventory.nth(5).isDisabled(), true, 'tubo fora do inventário do tutorial 0');
    assert.equal(await inventory.nth(6).isDisabled(), true, 'soprador fora do inventário do tutorial 0');

    const canvas = page.locator('canvas');
    const clickCell = async (c: number, r: number) => {
      const pos = await project(page, c, r);
      await canvas.click({ position: pos });
    };

    // Tenta clicar na peça fixa (start em 0,3): continua 0 peças colocadas
    await clickCell(0, 3);
    assert.equal((await pieces(page)).length, 0);
    assert.match(await page.locator('output').innerText(), /Peça fixa/);

    // Monta solução válida do tutorial 0
    await inventory.nth(1).click();
    assert.equal(await inventory.nth(1).getAttribute('aria-pressed'), 'true');
    await clickCell(1, 3);
    await clickCell(2, 3);
    await inventory.nth(0).click();
    await clickCell(3, 3);
    await page.mouse.move(10, 10);

    let placed = await pieces(page);
    assert.equal(placed.length, 3);
    assert.deepEqual(placed.map(p => p.assetId).sort(), ['slope_track', 'slope_track', 'straight_track']);

    if (process.env.P2_SCREENSHOT) await page.screenshot({ path: process.env.P2_SCREENSHOT });

    // Executar bloqueia edição e resolve o tutorial 0
    await page.getByRole('button', { name: 'Executar' }).click();
    await page.locator('output').filter({ hasText: 'Bola em movimento' }).waitFor();
    assert.equal(await page.getByRole('button', { name: 'Desfazer' }).isDisabled(), true);
    assert.equal(await inventory.nth(0).isDisabled(), true);
    await page.locator('output').filter({ hasText: 'capturada' }).waitFor({ timeout: 30000 });

    // Reiniciar preserva montagem e volta ao modo edição
    await page.getByRole('button', { name: 'Reiniciar' }).click();
    await page.locator('output').filter({ hasText: 'Modo edição' }).waitFor();
    placed = await pieces(page);
    assert.equal(placed.length, 3, 'montagem preservada após reiniciar');

    // Desfazer + Refazer + Excluir + Execução inválida (vão)
    await page.getByRole('button', { name: 'Desfazer' }).click();
    assert.equal((await pieces(page)).length, 2);
    await page.getByRole('button', { name: 'Refazer' }).click();
    assert.equal((await pieces(page)).length, 3);

    await clickCell(3, 3);
    await page.getByRole('button', { name: 'Excluir' }).click();
    assert.equal((await pieces(page)).length, 2);

    await page.getByRole('button', { name: 'Executar' }).click();
    await page.locator('output').filter({ hasText: 'Sem captura' }).waitFor({ timeout: 30000 });
    await page.getByRole('button', { name: 'Reiniciar' }).click();
    await page.locator('output').filter({ hasText: 'Modo edição' }).waitFor();

    // Girar peça colocada
    await clickCell(1, 3);
    await page.getByRole('button', { name: 'Girar' }).click();
    placed = await pieces(page);
    assert.equal(placed[0].yawQuarterTurns, 1);

    assert.deepEqual(errors, []);
    console.log(`${url}editor.html Chromium ${browser.version()}: inventário, peça fixa, posicionamento, bloqueio em execução, captura, falha inválida, reset, undo/redo, excluir e rotação OK`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
