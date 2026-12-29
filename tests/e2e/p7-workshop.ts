// E2E P7: oficina livre, seletor de níveis, acessibilidade por teclado, câmeras,
// preferências persistidas e export/import reproduzível de montagem no Chromium.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

type OficinaHook = {
  pieces: () => Array<{ assetId: string; cell: { c: number; r: number } }>;
  level: () => string;
  loadedAssets: () => string[];
  cursor: () => { c: number; r: number } | null;
  cameraPreset: () => string;
  exportJson: () => string;
};

const hook = <T>(page: import('playwright').Page, fn: (o: OficinaHook) => T) =>
  page.evaluate(f => (0, eval)(`(${f})(window.__oficina)`), fn.toString()) as Promise<T>;

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
try {
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(`${url}editor.html`);
    await page.waitForFunction(() => (window as unknown as { __oficina?: OficinaHook }).__oficina?.loadedAssets().length === 20, { timeout: 30000 });
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();

    // Seletor de níveis deve conter os 5 níveis (incluindo pack2_001 e oficina livre)
    const optionCount = await page.locator('#level-select option').count();
    assert.equal(optionCount, 5, `esperado 5 níveis no seletor, obteve ${optionCount}`);
    await page.selectOption('#level-select', 'sandbox_free');
    assert.match(await page.locator('#objective').innerText(), /Oficina livre/);
    for (let i = 0; i < 16; i++) {
      assert.equal(await page.locator('#inventory .inv-item').nth(i).isDisabled(), false, `slot ${i} deveria estar ativo na oficina livre`);
    }

    // Construção exclusivamente por teclado: '2' (Rampa), cursor (1,3), Enter, seta direita (2,3), Enter
    const canvas = page.locator('canvas');
    await canvas.focus();
    await page.keyboard.press('2');
    await page.keyboard.press('ArrowRight'); // inicializa em (1,3) + direita = (2,3)
    await page.keyboard.press('ArrowLeft');  // (1,3)
    assert.deepEqual(await hook(page, o => o.cursor()), { c: 1, r: 3 });
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowRight'); // (2,3)
    await page.keyboard.press('Enter');
    assert.equal((await hook(page, o => o.pieces())).length, 2, 'esperado 2 peças colocadas via teclado');

    // Presets de câmera
    await page.selectOption('#camera-select', 'top');
    assert.equal(await hook(page, o => o.cameraPreset()), 'top');
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'docs/p7-camera-topo.png' });
    await page.selectOption('#camera-select', 'side');
    assert.equal(await hook(page, o => o.cameraPreset()), 'side');
    await page.selectOption('#camera-select', 'iso');
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'docs/p7-oficina-livre.png' });

    // Preferências de som e movimento reduzido persistidas em reload
    await page.click('#toggle-sound');
    await page.click('#toggle-motion');
    assert.equal(await page.locator('#toggle-sound').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#toggle-motion').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.reducedMotion), 'true');

    // Executa e reinicia na oficina livre preservando peças
    const exported = await hook(page, o => o.exportJson());
    const parsedExport = JSON.parse(exported);
    assert.equal(parsedExport.levelId, 'sandbox_free');
    assert.equal(parsedExport.placed.length, 2);

    await page.getByRole('button', { name: 'Executar' }).click();
    await page.locator('output').filter({ hasText: 'Bola em movimento' }).waitFor();
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Reiniciar' }).click();
    await page.locator('output').filter({ hasText: 'Modo edição' }).waitFor();
    assert.equal((await hook(page, o => o.pieces())).length, 2);

    // Reload confirma persistência das preferências
    await page.reload();
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    assert.equal(await page.locator('#toggle-sound').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#toggle-motion').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.reducedMotion), 'true');

    // Importa montagem exportada em estado limpo e confirma reprodutibilidade
    await page.setInputFiles('#import', {
      name: 'sandbox_montagem.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exported, 'utf8'),
    });
    await page.waitForFunction(() => (window as unknown as { __oficina: OficinaHook }).__oficina.pieces().length === 2);
    assert.equal(await hook(page, o => o.level()), 'sandbox_free');

    assert.deepEqual(errors, []);
    console.log(`${url}editor.html P7 OK: 4 níveis, teclado, câmeras, preferências persistidas, execução livre e export/import`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
