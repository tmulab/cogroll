import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const gpuArgs = ['--use-gl=angle', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--force_high_performance_gpu'];
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } });
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ args: gpuArgs });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto(url);
    await page.waitForTimeout(700);
    const heroStats = await page.evaluate(() => {
      const cta = document.querySelector('.hero-actions .btn--primary');
      const rect = cta?.getBoundingClientRect();
      const imgs = [...document.querySelectorAll('img')];
      return {
        brand: document.querySelector('.brand span')?.textContent?.trim(),
        h1: document.querySelector('h1')?.textContent?.trim(),
        ctaBottom: rect ? Math.round(rect.bottom) : 9999,
        cards: document.querySelectorAll('.challenge-card').length,
        pieceTiles: document.querySelectorAll('.piece-tile').length,
        brokenImgs: imgs.filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src),
      };
    });
    console.log('HERO STATS (PT):', JSON.stringify(heroStats));
    assert.equal(heroStats.brand, 'CogRoll');
    assert.ok(heroStats.ctaBottom <= 800, 'Hero CTA must be visible above the fold at 1280x800');
    assert.equal(heroStats.cards, 6);
    assert.equal(heroStats.pieceTiles, 16);
    assert.deepEqual(heroStats.brokenImgs, []);

    await page.screenshot({ path: 'docs/landing-page-hero.png' });

    // Switch live to EN and verify full translation + persistence into editor.html
    await page.locator('#lang-toggle button[data-lang="en"]').click();
    await page.waitForTimeout(250);
    const enH1 = await page.locator('h1').innerText();
    assert.equal(enH1, 'Build, launch, and prove your machine.');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    await page.screenshot({ path: 'docs/landing-page-en.png' });

    await page.locator('.hero-actions a', { hasText: 'Play now' }).click();
    await page.waitForFunction(() => window.__oficina?.loadedAssets().length === 20, { timeout: 30000 });
    await page.waitForTimeout(450);
    assert.equal(await page.evaluate(() => window.__oficina.locale()), 'en');
    assert.equal(await page.locator('#run').innerText(), 'Run');
    assert.equal(await page.locator('#toggle-lang').innerText(), 'Lang: EN');
    await page.screenshot({ path: 'docs/editor-en.png' });

    // Switch back to PT and verify exact-piece challenge builder flow
    await page.locator('#toggle-lang').click();
    assert.equal(await page.evaluate(() => window.__oficina.locale()), 'pt-BR');
    assert.equal(await page.locator('#run').innerText(), 'Executar');
    await page.goto(`${url}editor.html?mode=builder`);
    await page.waitForFunction(() => window.__oficina?.loadedAssets().length === 20, { timeout: 30000 });
    await page.locator('#authoring-panel').waitFor({ state: 'visible' });

    await page.locator('#nl-id').fill('rampa_exata');
    await page.locator('#nl-title').fill('Rampa Exata');
    await page.locator('#nl-objective').fill('Chegue ao copo usando exatamente 1 rampa e 1 reta.');
    await page.locator('#nl-create').click();
    await page.locator('#budget-panel').waitFor({ state: 'visible' });

    const clickCell = async (c, r) => {
      const pos = await page.evaluate(([cc, rr]) => window.__oficina.project(cc, rr), [c, r]);
      await page.locator('canvas').click({ position: pos });
    };

    await page.locator('#inventory [data-asset="ball_start"]').click();
    await clickCell(0, 3);
    await clickCell(0, 3);
    await page.locator('#height-up').click();
    await page.locator('#inventory [data-asset="goal"]').click();
    await clickCell(3, 3);

    await page.getByRole('button', { name: 'Mais Rampa' }).click();
    await page.getByRole('button', { name: 'Mais Reta' }).click();

    await page.locator('#save').click();
    await page.locator('output').filter({ hasText: 'Prove seu desafio' }).waitFor();
    assert.equal(await page.evaluate(() => window.__oficina.authoring()), true);

    await page.locator('#playtest-btn').click();
    await page.waitForFunction(() => window.__oficina.playtesting() === true);
    await page.locator('#inventory [data-asset="slope_track"]').click();
    await clickCell(1, 3);
    await page.locator('#inventory [data-asset="straight_track"]').click();
    await clickCell(2, 3);
    await page.getByRole('button', { name: 'Executar' }).click();
    await page.waitForFunction(() => window.__oficina.mode() === 'solved', { timeout: 30000 });
    assert.equal(await page.evaluate(() => window.__oficina.challengeProven()), true);
    await page.locator('#save').click();
    await page.locator('output').filter({ hasText: 'Nível publicado' }).waitFor({ timeout: 30000 });

    await page.locator('#home-link').click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'Meus desafios' }).click();
    const customCardText = await page.locator('.challenge-card').first().innerText();
    assert.match(customCardText, /Rampa Exata/);
    assert.match(customCardText, /1× Rampa/);
    assert.match(customCardText, /1× Reta/);

    assert.deepEqual(errors, []);
    console.log('COGROLL I18N + LANDING + EXACT-PIECE BUILDER E2E OK');
  } finally { await browser.close(); }
} finally { await server.close(); }
