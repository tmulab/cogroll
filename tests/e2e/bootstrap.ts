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
      if (message.type() === 'warning') console.warn(message.text());
    });
    await page.goto(`${url}bench.html`);
    await page.locator('output').filter({ hasNotText: 'Inicializando' }).waitFor();
    assert.deepEqual(errors, []);
    assert.match(await page.locator('output').innerText(), /WebGL 2 e Rapier inicializados/);
    assert.match(await page.locator('#parameters').innerText(), /-9,81 m\/s².*1\/120 s/);
    assert.ok(await page.locator('canvas').evaluate(canvas => {
      const gl = (canvas as HTMLCanvasElement).getContext('webgl2');
      return gl && !gl.isContextLost() && gl.drawingBufferWidth > 0;
    }));
    const canvas = page.locator('canvas');
    const output = page.locator('output');
    const click = (name: string) => page.getByRole('button', { name }).click();
    const before = await canvas.screenshot();
    await page.mouse.move(500, 300);
    await page.mouse.down();
    await page.mouse.move(660, 320, { steps: 4 });
    await page.mouse.up();
    assert.ok(!before.equals(await canvas.screenshot()), 'orbitar deve mudar a imagem');
    await click('Enquadrar tabuleiro');
    const framed = await canvas.screenshot();
    assert.ok(framed.equals(before), 'enquadrar deve restaurar a vista inicial');
    await click('Executar');
    await output.filter({ hasText: 'em movimento' }).waitFor();
    await page.waitForTimeout(600);
    await click('Pausar');
    await output.filter({ hasText: 'pausada' }).waitFor();
    const moving = await canvas.screenshot();
    assert.ok(!moving.equals(framed), 'o movimento deve mudar a pose inicial');
    await click('Continuar');
    await output.filter({ hasText: 'capturada' }).waitFor({ timeout: 20000 });
    const solved = await canvas.screenshot();
    assert.ok(!solved.equals(moving), 'a bola deve chegar à bacia');
    if (process.env.P1_SCREENSHOT) await page.screenshot({ path: process.env.P1_SCREENSHOT });
    await click('Reiniciar');
    await output.filter({ hasText: 'inicializados' }).waitFor();
    const ready = await canvas.screenshot();
    assert.ok(!ready.equals(moving) && !ready.equals(solved), 'poses distintas no mesmo enquadramento');
    assert.deepEqual(errors, []);
    console.log(`${url} Chromium ${browser.version()}: WebGL 2, Rapier, órbita, execução, pausa, captura e reset OK`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
