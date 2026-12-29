// Teste E2E: botão "Mostrar solução" carrega a solução de referência no editor.
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();

try {
  // Teste 1: Botão aparece em tutorial_0 (que tem solução)
  await page.goto('http://localhost:5173/editor.html?level=tutorial_0');
  await page.waitForSelector('canvas', { timeout: 5000 });
  
  const showSolutionButton = page.locator('#show-solution');
  const isVisible = await showSolutionButton.isVisible();
  if (!isVisible) throw new Error('Botão "Mostrar solução" deveria estar visível em tutorial_0');
  
  // Clicar no botão
  await showSolutionButton.click();
  await page.waitForTimeout(500);
  
  // Verificar mensagem de status
  const status = page.locator('output');
  const statusText = await status.textContent();
  if (!statusText?.includes('Solução de referência carregada')) {
    throw new Error('Mensagem de status não apareceu corretamente');
  }
  
  console.log('✅ Teste 1: Botão "Mostrar solução" funciona em tutorial_0');
  
  // Teste 2: Botão não aparece em sandbox (sem solução)
  await page.goto('http://localhost:5173/editor.html?level=sandbox_free');
  await page.waitForSelector('canvas', { timeout: 5000 });
  
  const sandboxButton = page.locator('#show-solution');
  const isHidden = await sandboxButton.isHidden();
  if (!isHidden) throw new Error('Botão "Mostrar solução" deveria estar oculto em sandbox');
  
  console.log('✅ Teste 2: Botão "Mostrar solução" oculto em sandbox');
  
  // Teste 3: Botão funciona em wind_001
  await page.goto('http://localhost:5173/editor.html?level=wind_001');
  await page.waitForSelector('canvas', { timeout: 5000 });
  
  const windButton = page.locator('#show-solution');
  await windButton.click();
  await page.waitForTimeout(500);
  
  const windStatus = page.locator('output');
  const windStatusText = await windStatus.textContent();
  if (!windStatusText?.includes('Solução de referência carregada')) {
    throw new Error('Mensagem de status não apareceu em wind_001');
  }
  
  console.log('✅ Teste 3: Botão "Mostrar solução" funciona em wind_001');
  
  console.log('✅ Todos os testes E2E passaram!');
  
} catch (error) {
  console.error('❌ Erro no teste E2E:', error);
  process.exit(1);
} finally {
  await browser.close();
}