// E2E P8 (parâmetros por peça): o painel aparece ao selecionar mola/soprador, a
// edição fica dentro das faixas (clamp) e os params sobrevivem a save local + reload.
// Segue o padrão de tests/e2e/editor.ts (Playwright + Vite dev server + hook __oficina).
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

type PieceInfo = {
  assetId: string;
  cell: { c: number; r: number };
  yawQuarterTurns: number;
  params: Record<string, unknown>;
};
type OficinaHook = {
  project: (c: number, r: number) => { x: number; y: number };
  pieces: () => PieceInfo[];
  mode: () => string;
  level: () => string;
};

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
    // sandbox_free: 7 peças placáveis (mola ×3, soprador ×4), sem parameterLocks
    await page.goto(`${url}editor.html?level=sandbox_free`);
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();

    const canvas = page.locator('canvas');
    const clickCell = async (c: number, r: number) => {
      const pos = await project(page, c, r);
      await canvas.click({ position: pos });
    };

    // Mola: posiciona em (1,1), clica de novo para selecionar → painel com 3 parâmetros
    await page.locator('#inventory [data-asset="spring_launcher"]').click();
    await clickCell(1, 1);
    await clickCell(1, 1);
    await page.locator('#param-panel:not([hidden])').waitFor();
    assert.equal(await page.locator('#param-panel input').count(), 3);

    // Edita compressão e constante dentro da faixa
    await page.locator('#param-panel input').nth(1).fill('0.04');
    await page.locator('#param-panel input').nth(0).fill('30');
    let placed = await piecesOf(page);
    assert.equal(placed[0].params.compression, 0.04);
    assert.equal(placed[0].params.springK, 30);

    // Fora da faixa: clamp para o máximo (45 N/m)
    await page.locator('#param-panel input').nth(0).fill('100');
    placed = await piecesOf(page);
    assert.equal(placed[0].params.springK, 45);

    // Salva localmente e recarrega: params sobrevivem ao restore
    await page.locator('#save').click();
    await page.locator('output').filter({ hasText: 'Montagem salva' }).waitFor();
    await page.reload();
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    placed = await piecesOf(page);
    assert.equal(placed.length, 1, 'mola restaurada após reload');
    assert.equal(placed[0].params.springK, 45);
    assert.equal(placed[0].params.compression, 0.04);

    // Soprador em (3,3): painel com 2 parâmetros; airSpeed 6 dentro da faixa 0–8
    await page.locator('#inventory [data-asset="fan"]').click();
    await clickCell(3, 3);
    await clickCell(3, 3);
    await page.locator('#param-panel:not([hidden])').waitFor();
    assert.equal(await page.locator('#param-panel input').count(), 2);
    await page.locator('#param-panel input').nth(0).fill('6');
    placed = await piecesOf(page);
    const fan = placed.find(p => p.assetId === 'fan');
    assert.equal(fan?.params.airSpeed, 6);

    assert.deepEqual(errors, []);
    console.log(`${url}editor.html Chromium ${browser.version()}: parâmetros P8 — painel mola/soprador, clamp de faixa, persistência save+reload OK`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}