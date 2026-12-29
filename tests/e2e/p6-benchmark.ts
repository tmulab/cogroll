// E2E + benchmark P6/P7: carrega os 12 GLBs e thumbnails, valida equivalência física
// (Tutorial 0) e mede FPS / p95 / draw calls / triângulos em GPU real (ou SwiftShader via BENCH_SW=1).
import assert from 'node:assert/strict';
import { chromium, type Page } from 'playwright';
import { createServer } from 'vite';

type RenderInfo = { gpu: string; calls: number; triangles: number };
type OficinaHook = {
  project: (c: number, r: number) => { x: number; y: number };
  pieces: () => unknown[];
  loadedAssets: () => string[];
  renderInfo: () => RenderInfo;
};

const stressPlaced = [
  ['s0', 'slope_track', 1, 3, 3, 0], ['s1', 'slope_track', 2, 3, 2, 0],
  ['s2', 'slope_track', 3, 3, 1, 0], ['s3', 'slope_track', 4, 3, 0, 0],
  ['s4', 'straight_track', 5, 3, 0, 0], ['s5', 'curved_track', 0, 2, 0, 0],
  ['s6', 'straight_track', 6, 4, 0, 1], ['s7', 'transparent_tube', 5, 4, 0, 0],
  ['s8', 'transparent_tube', 4, 4, 0, 0], ['s9', 'straight_track', 3, 4, 0, 0],
  ['s10', 'spring_launcher', 2, 4, 0, 0], ['s11', 'fan', 1, 4, 0, 0],
  ['s12', 'bridge', 0, 1, 0, 0], ['s13', 'straight_track', 2, 1, 0, 0],
  ['s14', 'straight_track', 3, 1, 0, 0], ['s15', 'curved_track', 4, 1, 0, 0],
  ['s16', 'slope_track', 5, 1, 0, 0], ['s17', 'fan', 6, 1, 0, 0],
  ['s18', 'bridge', 0, 5, 0, 0], ['s19', 'transparent_tube', 2, 5, 0, 0],
  ['s20', 'transparent_tube', 3, 5, 0, 0], ['s21', 'curved_track', 4, 5, 0, 0],
  ['s22', 'spring_launcher', 5, 5, 0, 0], ['s23', 'slope_track', 6, 5, 0, 0],
].map(([id, assetId, c, r, anchorHeightSteps, yawQuarterTurns]) => ({
  id, assetId, cell: { c, r }, anchorHeightSteps, yawQuarterTurns, params: {},
}));

const project = (page: Page, c: number, r: number) =>
  page.evaluate(([cc, rr]) => (window as unknown as { __oficina: OficinaHook }).__oficina.project(cc, rr), [c, r]);
const getRenderInfo = (page: Page) =>
  page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.renderInfo());
const waitAssets = (page: Page) =>
  page.waitForFunction(() => (window as unknown as { __oficina?: OficinaHook }).__oficina?.loadedAssets().length === 20, { timeout: 30000 });

async function measureRaf(page: Page, frames: number, warmup = 10) {
  const deltas = await page.evaluate(([n, w]) => new Promise<number[]>(resolve => {
    const out: number[] = [];
    let count = 0;
    let prev = performance.now();
    const step = (now: number) => {
      if (count >= w) out.push(now - prev);
      prev = now;
      count += 1;
      if (out.length >= n) resolve(out);
      else requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), [frames, warmup]);
  const sorted = [...deltas].sort((a, b) => a - b);
  const avgMs = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  const p95FrameMs = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))]!;
  return { avgFps: Number((1000 / avgMs).toFixed(1)), p95FrameMs: Number(p95FrameMs.toFixed(2)) };
}

const useSoftware = process.env.BENCH_SW === '1';
const gpuArgs = useSoftware
  ? []
  : ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'];

const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
try {
  await server.listen();
  const url = server.resolvedUrls!.local[0];
  const browser = await chromium.launch({ args: gpuArgs });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(`${url}editor.html`);
    await waitAssets(page);
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    const loadedCount = await page.evaluate(() => (window as unknown as { __oficina: OficinaHook }).__oficina.loadedAssets().length);
    assert.equal(loadedCount, 20, `esperado 20 GLBs, carregou ${loadedCount}`);

    const thumbsOk = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>('#inventory .inv-thumb')];
      return imgs.length === 16 && imgs.every(img => img.complete && img.naturalWidth >= 256);
    });
    assert.equal(thumbsOk, true, 'todas as 16 thumbnails do inventário devem carregar (>=256 px)');

    const inventory = page.locator('#inventory .inv-item');
    const canvas = page.locator('canvas');
    const clickCell = async (c: number, r: number) => canvas.click({ position: await project(page, c, r) });
    await inventory.nth(1).click();
    await clickCell(1, 3);
    await clickCell(2, 3);
    await inventory.nth(0).click();
    await clickCell(3, 3);
    await page.mouse.move(10, 10);
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'docs/p6-editor-glb.png' });

    await page.getByRole('button', { name: 'Executar' }).click();
    await page.locator('output').filter({ hasText: 'Bola em movimento' }).waitFor();
    const tutPerf = await measureRaf(page, 60, 10);
    const tutInfo = await getRenderInfo(page);
    await page.locator('output').filter({ hasText: 'capturada' }).waitFor({ timeout: 30000 });

    await page.goto(`${url}editor.html?level=level_001`);
    await waitAssets(page);
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'docs/p6-challenge1-glb.png' });

    // Stress benchmark: Oficina Livre com 24 peças placáveis (25 módulos c/ ball_start)
    await page.goto(`${url}editor.html?level=sandbox_free`);
    await waitAssets(page);
    await page.locator('output').filter({ hasNotText: 'Carregando' }).waitFor();
    const stressJson = JSON.stringify({
      schemaVersion: '0.1.0', levelId: 'sandbox_free', savedAt: '2026-12-26T00:00:00.000Z', placed: stressPlaced,
    });
    await page.locator('#import').setInputFiles({
      name: 'stress24.json', mimeType: 'application/json', buffer: Buffer.from(stressJson, 'utf8'),
    });
    await page.waitForFunction(() => (window as unknown as { __oficina: OficinaHook }).__oficina.pieces().length === 24);
    await page.getByRole('button', { name: 'Executar' }).click();
    await page.locator('output').filter({ hasText: 'Bola em movimento' }).waitFor();
    const stressPerf = await measureRaf(page, 120, 10);
    const stressInfo = await getRenderInfo(page);

    if (!useSoftware) {
      assert.doesNotMatch(stressInfo.gpu, /SwiftShader/i, `GPU esperada de hardware, obteve: ${stressInfo.gpu}`);
      assert.ok(tutPerf.avgFps >= 30, `Tutorial 0 abaixo de 30 FPS: ${tutPerf.avgFps}`);
      assert.ok(stressPerf.avgFps >= 30, `Stress 24 abaixo de 30 FPS: ${stressPerf.avgFps}`);
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({
      gpu: stressInfo.gpu,
      loadedCount,
      thumbsOk,
      tutorial: { pieces: 3, ...tutPerf, calls: tutInfo.calls, triangles: tutInfo.triangles, solved: true },
      stress24: { pieces: 24, ...stressPerf, calls: stressInfo.calls, triangles: stressInfo.triangles },
      errors,
    }));
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
