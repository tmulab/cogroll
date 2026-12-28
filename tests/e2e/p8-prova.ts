// E2E P8 (prova de solução): "Provar fixture" resolve o tutorial_0 headless com
// evidência persistente; "Provar solução" com montagem vazia reporta sem solução;
// visibilidade do botão de fixture por nível. Segue o padrão de tests/e2e/editor.ts.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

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
    await page.goto(`${url}editor.html`); // tutorial_0
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();

    // Fixture visível (tutorial_0 tem fixture) e prova a solução headless
    await page.locator('#prove-fixture').waitFor({ state: 'visible' });
    await page.locator('#prove-fixture').click();
    await page.locator('output').filter({ hasText: 'Solução provada' }).waitFor({ timeout: 30000 });
    assert.match(await page.locator('#parameters').innerText(), /tick \d+ · v \d+\.\d+ m\/s/);

    // Montagem vazia: sem solução (a bola cai e para fora do goal)
    await page.locator('#prove').click();
    await page.locator('output').filter({ hasText: 'Sem solução' }).waitFor({ timeout: 30000 });

    // level_001 também tem fixture; sandbox_free não tem e esconde o botão
    await page.selectOption('#level-select', 'level_001');
    await page.locator('#prove-fixture').waitFor({ state: 'visible' });
    await page.selectOption('#level-select', 'sandbox_free');
    await page.locator('#prove-fixture').waitFor({ state: 'hidden' });

    assert.deepEqual(errors, []);
    console.log(`${url}editor.html Chromium ${browser.version()}: prova de solução P8 — fixture vence com evidência, montagem vazia falha, visibilidade por nível OK`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}