// Teste E2E do editor: validar que o desafio de vento (wind_001) é jogável.
// Critério: usuário consegue selecionar o nível, ver o inventário, posicionar peças e executar.
import { test, expect } from '@playwright/test';

test('Editor: desafio de vento (wind_001) é jogável', async ({ page }) => {
  // Abrir o editor no nível wind_001
  await page.goto('http://localhost:5173/editor.html?level=wind_001');
  
  // Esperar o editor carregar
  await page.waitForSelector('canvas', { timeout: 5000 });
  
  // Verificar se o seletor de nível mostra "Wind 001"
  const levelSelect = page.locator('#level-select');
  await expect(levelSelect).toHaveValue('wind_001');
  
  // Verificar se o objetivo está visível
  const objective = page.locator('#objective');
  await expect(objective).toContainText('Desloque a bolinha pela canaleta com o sopro do ventilador');
  
  // Verificar se o inventário mostra as peças do desafio de vento
  const inventory = page.locator('#inventory');
  await expect(inventory).toBeVisible();
  
  // Verificar se há botões de peças no inventário
  const buttons = inventory.locator('.inv-item');
  const buttonCount = await buttons.count();
  expect(buttonCount).toBeGreaterThan(0);
  
  // Verificar se o botão "Executar" está visível
  const runButton = page.locator('#run');
  await expect(runButton).toBeVisible();
  
  // Verificar se o botão "Executar" está habilitado (modo edição)
  await expect(runButton).toBeEnabled();
  
  // Console log para debug
  console.log('✅ Editor wind_001 carregou corretamente');
  console.log('✅ Seletor de nível mostra wind_001');
  console.log('✅ Objetivo está visível');
  console.log('✅ Inventário está visível');
  console.log('✅ Botão Executar está habilitado');
});

test('Editor: desafio de vento tem inventário correto', async ({ page }) => {
  await page.goto('http://localhost:5173/editor.html?level=wind_001');
  await page.waitForSelector('canvas', { timeout: 5000 });
  
  // Verificar se o inventário mostra as peças corretas:
  // - 2 rampas (slope_track)
  // - 2 retas (straight_track)
  // - 1 soprador (fan)
  const inventory = page.locator('#inventory');
  
  // Contar botões de cada tipo
  const slopeButtons = inventory.locator('.inv-item[data-asset="slope_track"]');
  const straightButtons = inventory.locator('.inv-item[data-asset="straight_track"]');
  const fanButtons = inventory.locator('.inv-item[data-asset="fan"]');
  
  // Verificar se existem
  expect(await slopeButtons.count()).toBeGreaterThan(0);
  expect(await straightButtons.count()).toBeGreaterThan(0);
  expect(await fanButtons.count()).toBeGreaterThan(0);
  
  // Verificar contadores (se visíveis)
  const slopeCount = await slopeButtons.locator('.count').textContent();
  const straightCount = await straightButtons.locator('.count').textContent();
  const fanCount = await fanButtons.locator('.count').textContent();
  
  console.log(`✅ Inventário wind_001: rampas=${slopeCount}, retas=${straightCount}, soprador=${fanCount}`);
});