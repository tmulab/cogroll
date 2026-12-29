// Composição do editor: estado de edição (build), renderização, sessão física e P7
// (oficina livre, presets de câmera, preferências, teclado acessível e export/import).
import { Editor, occupiedCells, snapHeightSteps, validatePlacement } from './build/editor.ts';
import { cellCenter, heightStep, PLACEABLE_IDS } from './domain/catalog.ts';
import { toSceneDocument, type LevelDocument, type Piece } from './domain/scene.ts';
import {
  assetLabel, getLocale, initLocale, levelObjective, levelTitle, numberLocale,
  onLocaleChange, setLocale, t,
} from './i18n/index.ts';
import { challenge1Level } from './levels/challenge1.ts';
import { isSandboxLevel, sandboxLevel } from './levels/sandbox.ts';
import { tutorialLevel } from './levels/tutorial.ts';
import { windLevel } from './levels/wind.ts';
import { pack2Level } from './levels/pack2-challenge.ts';
import { exportAssembly, exportLevel, importAssembly, loadLocal, saveLocal } from './persistence/save.ts';
import {
  assembleLevel, authoringInventory, AUTHORING_ASSET_IDS, buildDraftLevel, listCustomLevels,
  sanitizeLevelId, saveCustomLevel,
} from './persistence/custom-levels.ts';
import { createSceneSession, spawnPoint, type SceneSnapshot } from './physics/scene.ts';
import { DT } from './physics/world.ts';
import { CAMERA_ORDER } from './render/camera.ts';
import { showEditor } from './render/editor.ts';
import {
  buildInventory, buildLevelSelect, buildParamPanel, createStatusFlash, editorStatus,
  queryEditorElements, updateInventory, updatePreferenceButtons, type EditorMode,
} from './ui/editor-dom.ts';
import { paramSpecs } from './domain/params.ts';
import { hasSolution, solutionPieces } from './domain/solutions.ts';
import {
  applyReducedMotion, createSoundFeedback, loadPreferences, savePreferences, type CameraPreset,
} from './ui/preferences.ts';

// Níveis embutidos no código + níveis custom do localStorage (P8 autoria). Os custom
// são carregados antes de resolveLevelParam para que ?level=<custom-id> funcione no boot.
const BUILT_IN_LEVELS: Record<string, LevelDocument> = {
  tutorial_0: tutorialLevel,
  level_001: challenge1Level,
  wind_001: windLevel,
  pack2_001: pack2Level,
  sandbox_free: sandboxLevel,
};
const LEVELS: Record<string, LevelDocument> = { ...BUILT_IN_LEVELS };
for (const level of listCustomLevels()) LEVELS[level.id] = level;

const isBuiltInLevel = (id: string) => id in BUILT_IN_LEVELS;
const isCustomLevel = (id: string) => !isBuiltInLevel(id);

function resolveLevelParam(): string {
  const requested = new URLSearchParams(window.location.search).get('level');
  return requested && requested in LEVELS ? requested : 'tutorial_0';
}

initLocale();
const initialLevelId = resolveLevelParam();
const el = queryEditorElements();
const view = showEditor(el.canvas);
const prefs = loadPreferences();
const sound = createSoundFeedback(() => prefs.sound);
applyReducedMotion(prefs.reducedMotion);
view.setCameraPreset(prefs.cameraPreset);
updatePreferenceButtons(el, prefs);

let currentLevel = LEVELS[initialLevelId]!;
let currentScene = toSceneDocument(currentLevel);
let editor = new Editor(currentScene.board, currentScene.fixedPieces, currentScene.inventory, currentScene.rules);
let selectedAsset: string | null = null;
let selectedPiece: string | null = null;
let lastCell: { c: number; r: number } | null = null;
let cursorCell: { c: number; r: number } | null = null;
let ghostYaw = 0;
let ghostHeightOverride: number | null = null;
let mode: EditorMode = 'editing';
// Modo autoria (P8): o editor cria/edita um nível custom — peças posicionadas viram
// fixedPieces ao publicar; o nível não existe em LEVELS até ser salvo.
let authoring = false;
let playtesting = false;
let challengeProven = false;
let authoringFixedDraft: Piece[] = [];
let authoringBudget: Record<string, number> = Object.fromEntries(PLACEABLE_IDS.map(id => [id, 0]));
let authoringMaxH = 4;
// Id da peça cuja o painel de parâmetros está montado (evita rebuild a cada tecla).
let paramPanelPieceId: string | null = null;
let session: Awaited<ReturnType<typeof createSceneSession>> | null = null;
let raf = 0;
let accumulated = 0;
let last = 0;
let current: SceneSnapshot;
let previous: SceneSnapshot;

const status = createStatusFlash(el.output, () => mode);
const others = () => [...currentScene.fixedPieces, ...editor.pieces];
const inventoryAssetIds = () => (authoring && !playtesting ? AUTHORING_ASSET_IDS : PLACEABLE_IDS);
const currentBudgetItems = () =>
  PLACEABLE_IDS.map(assetId => ({ assetId, quantity: authoringBudget[assetId] ?? 0 })).filter(s => s.quantity > 0);
const totalBudgetCount = () => currentBudgetItems().reduce((sum, s) => sum + s.quantity, 0);

function renderBudgetPanel() {
  const show = authoring || playtesting;
  el.budgetPanel.hidden = !show;
  if (!show) return;
  el.budgetGrid.hidden = playtesting;
  el.budgetMaxH.disabled = playtesting;
  el.budgetMaxH.value = String(authoringMaxH);
  el.playtestBtn.hidden = playtesting;
  el.backAuthoringBtn.hidden = !playtesting;
  const total = totalBudgetCount();
  const unit = total === 1 ? t('landing.unit.pieceOne') : t('landing.unit.pieceMany');
  el.budgetProofStatus.classList.toggle('proven', challengeProven);
  if (challengeProven) {
    el.budgetProofStatus.textContent = t('editor.budget.proven', { total, unit });
  } else if (playtesting) {
    el.budgetProofStatus.textContent = t('editor.budget.playtesting', { total, unit });
  } else if (total > 0) {
    el.budgetProofStatus.textContent = t('editor.budget.defined', { total, unit });
  } else {
    el.budgetProofStatus.textContent = t('editor.budget.optional');
  }
  if (!playtesting) {
    el.budgetGrid.replaceChildren();
    for (const assetId of PLACEABLE_IDS) {
      const slot = document.createElement('div');
      slot.className = 'budget-slot';
      const qty = authoringBudget[assetId] ?? 0;
      const label = assetLabel(assetId);
      slot.innerHTML = `<img src="/assets/thumbnails/${assetId}.png" alt="" /><span>${label}</span><button type="button" data-delta="-1" aria-label="Menos ${label}">−</button><span class="budget-qty">${qty}</span><button type="button" data-delta="1" aria-label="Mais ${label}">+</button>`;
      for (const btn of slot.querySelectorAll<HTMLButtonElement>('button')) {
        btn.addEventListener('click', () => {
          const d = Number(btn.dataset.delta);
          const next = Math.max(0, Math.min(12, (authoringBudget[assetId] ?? 0) + d));
          if (next !== authoringBudget[assetId]) {
            authoringBudget[assetId] = next;
            challengeProven = false;
            renderBudgetPanel();
          }
        });
      }
      el.budgetGrid.appendChild(slot);
    }
  }
}

function clearGhost() { view.setGhost(null, null, ghostYaw, 0, false); }

function showGhostAt(cell: { c: number; r: number } | null) {
  lastCell = cell;
  if (mode !== 'editing' || !selectedAsset || !cell) { clearGhost(); return; }
  const steps = ghostHeightOverride ?? snapHeightSteps(selectedAsset, ghostYaw, cell, others());
  const candidate = { id: '__ghost__', assetId: selectedAsset, cell, anchorHeightSteps: steps, yawQuarterTurns: ghostYaw, params: {} };
  const valid = validatePlacement(candidate, others(), currentScene.board, currentScene.rules).ok && editor.available(selectedAsset) > 0;
  view.setGhost(selectedAsset, cell, ghostYaw, steps, valid);
}

function refresh() {
  view.sync(currentScene.fixedPieces, editor.pieces, mode === 'editing' ? selectedPiece : null);
  updateInventory(el.inventory, mode, selectedAsset, id => editor.available(id), inventoryAssetIds());
  el.objective.textContent = `${levelTitle(currentLevel)} · ${levelObjective(currentLevel)}`;
  // No modo autoria o rascunho ainda não está no seletor; mantém a seleção anterior.
  if (!authoring) el.levelSelect.value = currentLevel.id;
  el.save.textContent = authoring ? t('editor.btn.saveLevel') : t('editor.btn.save');
  el.newLevel.hidden = authoring;
  el.editLevel.hidden = authoring || mode !== 'editing' || !isCustomLevel(currentLevel.id);
  el.undo.disabled = mode !== 'editing' || !editor.canUndo();
  el.redo.disabled = mode !== 'editing' || !editor.canRedo();
  el.rotate.disabled = mode !== 'editing' || (!selectedPiece && !selectedAsset);
  el.heightUp.disabled = mode !== 'editing' || (!selectedPiece && !selectedAsset);
  el.heightDown.disabled = mode !== 'editing' || (!selectedPiece && !selectedAsset);
  el.remove.disabled = mode !== 'editing' || !selectedPiece;
  el.reset.disabled = mode === 'editing';
  el.run.disabled = mode === 'solved' || mode === 'failed';
  el.prove.disabled = mode !== 'editing' || authoring;
  el.proveFixture.hidden = mode !== 'editing' || authoring || !hasSolution(currentLevel.id);
  el.showSolution.hidden = mode !== 'editing' || authoring || !hasSolution(currentLevel.id);
  el.run.textContent = mode === 'running' ? t('editor.btn.pause') : mode === 'paused' ? t('editor.btn.resume') : t('editor.btn.run');
  status.set(editorStatus(mode));
  if (mode === 'editing') view.setBall(spawnPoint(others()));
  renderBudgetPanel();
  updateParamPanel();
}

// Painel de parâmetros (P8): aparece quando a peça selecionada tem specs (mola/soprador).
// Reconstrói o conteúdo só quando a peça selecionada muda; edições ao vivo vão para
// editor.setParams e a simulação consome piece.params no próximo Executar.
function updateParamPanel() {
  const piece = mode === 'editing' && selectedPiece
    ? editor.pieces.find(p => p.id === selectedPiece) ?? null
    : null;
  const specs = piece ? paramSpecs(piece.assetId) : [];
  if (!piece || specs.length === 0) {
    el.paramPanel.hidden = true;
    paramPanelPieceId = null;
    return;
  }
  el.paramPanel.hidden = false;
  if (paramPanelPieceId !== piece.id) {
    paramPanelPieceId = piece.id;
    const pieceId = piece.id;
    buildParamPanel(el.paramPanel, piece.assetId, piece.params, currentScene.rules.parameterLocks, (key, value) => {
      if (editor.setParams(pieceId, { [key]: value })) refresh();
    });
  }
}

function setCamera(preset: CameraPreset) {
  prefs.cameraPreset = preset;
  savePreferences(prefs);
  updatePreferenceButtons(el, prefs);
  view.setCameraPreset(preset);
}

function placeAt(cell: { c: number; r: number }) {
  if (!selectedAsset) return;
  const steps = ghostHeightOverride ?? snapHeightSteps(selectedAsset, ghostYaw, cell, others());
  const result = editor.place(selectedAsset, cell, steps, ghostYaw);
  if (!result.ok) { status.flash(result.reasons[0] ?? t('editor.flash.invalidPos')); return; }
  sound.play('place');
  if (editor.available(selectedAsset) <= 0) { selectedAsset = null; ghostHeightOverride = null; }
  clearGhost();
  refresh();
}

function interactCell(cell: { c: number; r: number }) {
  const occupied = editor.pieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  const fixed = currentScene.fixedPieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  if (occupied) { selectedPiece = occupied.id; selectedAsset = null; clearGhost(); refresh(); }
  else if (fixed) status.flash(t('editor.flash.fixed'));
  else if (selectedAsset) placeAt(cell);
  else if (selectedPiece) {
    const piece = editor.pieces.find(p => p.id === selectedPiece);
    const snapped = piece
      ? snapHeightSteps(piece.assetId, piece.yawQuarterTurns, cell, others().filter(o => o.id !== piece.id), piece.anchorHeightSteps)
      : 0;
    const result = piece ? editor.move(selectedPiece, cell, snapped) : null;
    if (result && !result.ok) status.flash(result.reasons[0] ?? t('editor.flash.invalidMove'));
    selectedPiece = result?.ok ? result.piece.id : null;
    refresh();
  }
}

function rotateSelected() {
  if (selectedPiece) {
    const result = editor.rotate(selectedPiece);
    if (!result.ok) status.flash(result.reasons[0] ?? t('editor.flash.rotateBlocked'));
    else sound.play('rotate');
    refresh();
  } else if (selectedAsset) {
    ghostYaw = (ghostYaw + 1) % 4;
    sound.play('rotate');
    showGhostAt(lastCell ?? cursorCell);
    status.flash(t('editor.flash.previewYaw', { deg: ghostYaw * 90 }));
  }
}

function adjustHeight(delta: number) {
  const maxH = currentScene.rules.maxAnchorHeightSteps;
  if (selectedPiece) {
    const piece = editor.pieces.find(p => p.id === selectedPiece);
    if (!piece) return;
    const nextH = Math.max(0, Math.min(maxH, piece.anchorHeightSteps + delta));
    const result = editor.move(piece.id, piece.cell, nextH);
    if (!result.ok) status.flash(result.reasons[0] ?? t('editor.flash.invalidHeight'));
    else status.flash(t('editor.flash.pieceHeight', { h: nextH }));
    refresh();
  } else if (selectedAsset) {
    const cell = lastCell ?? cursorCell ?? { c: 0, r: 0 };
    const base = ghostHeightOverride ?? snapHeightSteps(selectedAsset, ghostYaw, cell, others());
    ghostHeightOverride = Math.max(0, Math.min(maxH, base + delta));
    showGhostAt(lastCell ?? cursorCell);
    status.flash(t('editor.flash.previewHeight', { h: ghostHeightOverride }));
  }
}

function removeSelected() {
  if (!selectedPiece) return;
  editor.remove(selectedPiece);
  selectedPiece = null;
  refresh();
}

function deselect() { selectedAsset = null; selectedPiece = null; ghostHeightOverride = null; cursorCell = null; view.setCursor(null); clearGhost(); refresh(); }

function finishRun() {
  cancelAnimationFrame(raf);
  mode = current.phase === 'solved' ? 'solved' : 'failed';
  sound.play(mode === 'solved' ? 'solved' : 'fail');
  if (mode === 'solved') {
    if (playtesting) challengeProven = true;
    const goalPiece = currentScene.fixedPieces.find(p => p.id === currentScene.goal.pieceId)
      ?? currentScene.fixedPieces.find(p => p.assetId === 'goal');
    const origin = goalPiece
      ? (() => {
          const { x, z } = cellCenter(goalPiece.cell.c, goalPiece.cell.r);
          return { x, y: goalPiece.anchorHeightSteps * heightStep + 0.04, z };
        })()
      : current.position;
    view.celebrate(origin, prefs.reducedMotion);
    el.celebrationBanner.hidden = false;
  }
  refresh();
}

function animate(now: number) {
  accumulated += Math.min(Math.max(now - last, 0) / 2000, 8 * DT);
  last = now;
  while (accumulated >= DT) {
    previous = current; session!.step(); current = session!.snapshot(); accumulated -= DT;
    if (current.phase !== 'running') return finishRun();
  }
  view.render(previous, current, accumulated / DT);
  raf = requestAnimationFrame(animate);
}

async function execute() {
  if (mode !== 'editing') return;
  selectedAsset = null; selectedPiece = null; cursorCell = null; view.setCursor(null); clearGhost();
  session = await createSceneSession(currentScene, editor.pieces);
  el.parameters.textContent = t('editor.params.telemetry', {
    g: session.gravity.toLocaleString(numberLocale()),
    hz: session.frequency,
  });
  mode = 'running'; sound.play('run'); session.run();
  current = previous = session.snapshot();
  refresh(); view.render(current, current, 1);
  last = performance.now(); accumulated = 0; raf = requestAnimationFrame(animate);
}

function pauseOrResume() {
  if (mode === 'running') { cancelAnimationFrame(raf); session!.pause(); mode = 'paused'; }
  else if (mode === 'paused') { session!.run(); mode = 'running'; last = performance.now(); raf = requestAnimationFrame(animate); }
  refresh();
}

function backToEditing() {
  cancelAnimationFrame(raf);
  session?.dispose();
  session = null;
  view.clearCelebration();
  el.celebrationBanner.hidden = true;
  mode = 'editing';
  refresh();
}

function showSolution() {
  if (!hasSolution(currentLevel.id)) return;
  const solution = solutionPieces(currentLevel.id);
  for (const existing of editor.pieces) editor.remove(existing.id);
  let placedOk = 0;
  for (const piece of solution) {
    const r = editor.place(piece.assetId, piece.cell, piece.anchorHeightSteps, piece.yawQuarterTurns, piece.params);
    if (r.ok) placedOk += 1;
  }
  selectedPiece = null;
  selectedAsset = null;
  refresh();
  status.flash(t('editor.flash.solutionLoaded', { ok: placedOk, total: solution.length }));
}

function switchLevel(levelId: string, overridePlaced?: Piece[]) {
  if (!(levelId in LEVELS)) return;
  cancelAnimationFrame(raf); session?.dispose(); session = null;
  view.clearCelebration();
  el.celebrationBanner.hidden = true;
  authoring = false;
  playtesting = false;
  challengeProven = false;
  authoringFixedDraft = [];
  el.authoringPanel.hidden = true;
  currentLevel = LEVELS[levelId]!;
  currentScene = toSceneDocument(currentLevel);
  editor = new Editor(currentScene.board, currentScene.fixedPieces, currentScene.inventory, currentScene.rules);
  const toRestore = overridePlaced ?? (() => { const s = loadLocal(currentLevel); return s.ok ? s.placed : []; })();
  for (const p of toRestore) editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns, p.params);
  selectedAsset = null; selectedPiece = null; lastCell = null; cursorCell = null; view.setCursor(null);
  ghostYaw = 0; mode = 'editing';
  rebuildInventoryPanel();
  refresh();
}

function rebuildInventoryPanel() {
  buildInventory(el.inventory, assetId => {
    if (mode !== 'editing') return;
    selectedAsset = selectedAsset === assetId ? null : assetId;
    selectedPiece = null; ghostYaw = 0;
    if (!selectedAsset) clearGhost();
    refresh();
  }, inventoryAssetIds());
}

function rebuildLevelSelect() {
  buildLevelSelect(el.levelSelect, Object.values(LEVELS).map(l => ({ id: l.id, title: levelTitle(l) })), id => switchLevel(id));
  if (!authoring) el.levelSelect.value = currentLevel.id;
}

// Entra no modo autoria (P8): o nível vira rascunho editável. As fixedPieces do nível
// são recarregadas como peças posicionadas (ids regenerados; o goal é rederivado por
// assetId ao publicar). O inventário vira sintético (10 assets × 99) para o painel.
function enterAuthoring(level: LevelDocument, pieces: Piece[]) {
  cancelAnimationFrame(raf); session?.dispose(); session = null;
  view.clearCelebration();
  el.celebrationBanner.hidden = true;
  currentLevel = level;
  currentScene = { ...toSceneDocument(level), fixedPieces: [] };
  editor = new Editor(currentScene.board, [], authoringInventory(), currentScene.rules, true);
  for (const p of pieces) editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns, p.params);
  authoring = true;
  playtesting = false;
  challengeProven = false;
  authoringFixedDraft = [];
  authoringBudget = Object.fromEntries(PLACEABLE_IDS.map(id => [id, 0]));
  for (const slot of level.inventory) {
    if (slot.assetId in authoringBudget) authoringBudget[slot.assetId] = slot.quantity;
  }
  authoringMaxH = level.rules.maxAnchorHeightSteps;
  mode = 'editing';
  selectedAsset = null; selectedPiece = null; lastCell = null; cursorCell = null; view.setCursor(null);
  ghostYaw = 0;
  el.authoringPanel.hidden = true;
  rebuildInventoryPanel();
  refresh();
}

function enterPlaytest() {
  if (!authoring || playtesting) return;
  const budget = currentBudgetItems();
  if (budget.length === 0) {
    status.flash(t('editor.flash.budgetNeedOne'));
    return;
  }
  const hasStart = editor.pieces.some(p => p.assetId === 'ball_start');
  const hasGoal = editor.pieces.some(p => p.assetId === 'goal');
  if (!hasStart || !hasGoal) {
    status.flash(t('editor.flash.budgetNeedEndpoints'));
    return;
  }
  authoringFixedDraft = editor.pieces.map(p => ({ ...p, cell: { ...p.cell }, params: { ...p.params } }));
  const fixedForTest = authoringFixedDraft.map((p, i) => ({ ...p, id: `fixed_${i + 1}` }));
  const goalId = fixedForTest.find(p => p.assetId === 'goal')!.id;
  currentScene = {
    board: currentLevel.board,
    ball: currentLevel.ball,
    fixedPieces: fixedForTest,
    inventory: budget,
    rules: { ...currentLevel.rules, maxAnchorHeightSteps: authoringMaxH },
    goal: { ...currentLevel.goal, pieceId: goalId },
  };
  editor = new Editor(currentScene.board, currentScene.fixedPieces, currentScene.inventory, currentScene.rules, false);
  playtesting = true;
  mode = 'editing';
  selectedAsset = null; selectedPiece = null; lastCell = null; cursorCell = null; view.setCursor(null);
  clearGhost();
  rebuildInventoryPanel();
  refresh();
}

function exitPlaytest() {
  if (!playtesting) return;
  cancelAnimationFrame(raf); session?.dispose(); session = null;
  view.clearCelebration();
  el.celebrationBanner.hidden = true;
  playtesting = false;
  currentScene = { ...toSceneDocument(currentLevel), fixedPieces: [] };
  editor = new Editor(currentScene.board, [], authoringInventory(), currentScene.rules, true);
  for (const p of authoringFixedDraft) editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns, p.params);
  mode = 'editing';
  selectedAsset = null; selectedPiece = null; lastCell = null; cursorCell = null; view.setCursor(null);
  rebuildInventoryPanel();
  refresh();
}

// Publica o nível em autoria: se houver orçamento exato (>0), exige que o autor tenha
// provado o desafio resolvendo-o no modo "Testar desafio".
async function saveAuthoringLevel() {
  const budgetItems = currentBudgetItems();
  if (budgetItems.length > 0 && !challengeProven) {
    status.flash(t('editor.flash.proveBeforePublish'));
    return;
  }
  const fixedToPublish = playtesting ? authoringFixedDraft : editor.pieces;
  const result = assembleLevel(currentLevel, fixedToPublish, budgetItems, authoringMaxH);
  if (!result.ok) { status.flash(result.errors[0] ?? t('editor.flash.invalidLevel')); return; }
  try {
    const smoke = await createSceneSession(toSceneDocument(result.level), []);
    smoke.dispose();
  } catch (e) {
    status.flash(t('editor.flash.smokeFail', { error: String(e) }));
    return;
  }
  const saved = saveCustomLevel(result.level);
  if (!saved.ok) { status.flash(t('editor.flash.saveFail', { error: saved.error ?? '' })); return; }
  LEVELS[result.level.id] = result.level;
  rebuildLevelSelect();
  switchLevel(result.level.id);
  status.flash(t('editor.flash.published', { title: result.level.title }));
}

// Prova de solução headless (P8): roda a montagem (ou a fixture do nível) até o fim
// e reporta evidência (tick, fase, velocidade, posição) sem renderizar. Desabilitada
// em autoria — o rascunho ainda não tem goal pieceId válido para provar.
async function proveAssembly(placed: Piece[], label: string) {
  if (mode !== 'editing' || authoring) return;
  status.flash(t('editor.flash.proving'));
  try {
    const session = await createSceneSession(currentScene, placed);
    session.run();
    let guard = 0;
    while (session.snapshot().phase === 'running' && guard < 7200) { session.step(); guard++; }
    const end = session.snapshot();
    session.dispose();
    el.parameters.textContent = t('editor.params.proof', {
      label, tick: end.tick, speed: end.speed.toFixed(3), x: end.position.x.toFixed(3),
    });
    if (end.phase === 'solved') {
      status.flash(t('editor.flash.proved', { label, tick: end.tick }));
    } else if (end.phase === 'running') {
      status.flash(t('editor.flash.inconclusive', { label, tick: end.tick }));
    } else {
      status.flash(t('editor.flash.noSolution', { label, phase: end.phase, tick: end.tick }));
    }
  } catch (e) {
    status.flash(t('editor.flash.proofFail', { error: String(e) }));
  }
}

function doExport() {
  const isAssembly = editor.pieces.length > 0 || isSandboxLevel(currentLevel.id);
  const json = isAssembly ? exportAssembly(currentLevel, editor.pieces) : exportLevel(currentLevel);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${currentLevel.id}${isAssembly ? '_montagem' : ''}.json`; a.click();
  URL.revokeObjectURL(url);
  status.flash(isAssembly ? t('editor.flash.exportAssembly') : t('editor.flash.exportLevel'));
}

function doImport(file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    const result = importAssembly(reader.result as string);
    if (!result.ok) { status.flash(t('editor.flash.importInvalid', { error: result.errors[0] ?? '' })); return; }
    if (result.kind === 'assembly') {
      if (!(result.save.levelId in LEVELS)) { status.flash(t('editor.flash.unknownLevel', { id: result.save.levelId })); return; }
      switchLevel(result.save.levelId, result.save.placed);
      status.flash(t('editor.flash.importAssemblyOk', { count: result.save.placed.length }));
    } else {
      if (!(result.level.id in LEVELS)) { status.flash(t('editor.flash.unknownLevel', { id: result.level.id })); return; }
      switchLevel(result.level.id);
      status.flash(t('editor.flash.importLevelOk', { title: result.level.title }));
    }
  };
  reader.readAsText(file);
}

function applyEditorLocale() {
  document.title = t('editor.title');
  el.homeLink.textContent = t('editor.home');
  el.celebrationBanner.textContent = t('editor.celebration');
  el.newLevel.textContent = t('editor.btn.newLevel');
  el.editLevel.textContent = t('editor.btn.editLevel');
  el.prove.textContent = t('editor.btn.prove');
  el.proveFixture.textContent = t('editor.btn.proveFixture');
  el.showSolution.textContent = t('editor.btn.showSolution');
  el.reset.textContent = t('editor.btn.reset');
  el.undo.textContent = t('editor.btn.undo');
  el.redo.textContent = t('editor.btn.redo');
  el.rotate.textContent = t('editor.btn.rotate');
  el.heightUp.textContent = t('editor.btn.heightUp');
  el.heightDown.textContent = t('editor.btn.heightDown');
  el.remove.textContent = t('editor.btn.remove');
  el.export.textContent = t('editor.btn.export');
  el.importText.textContent = t('editor.btn.import');
  el.frame.textContent = t('editor.btn.frame');
  const camOpts = el.cameraSelect.querySelectorAll('option');
  if (camOpts[0]) camOpts[0].textContent = t('editor.cam.iso');
  if (camOpts[1]) camOpts[1].textContent = t('editor.cam.top');
  if (camOpts[2]) camOpts[2].textContent = t('editor.cam.side');
  el.nlIdLabel.textContent = t('editor.authoring.id');
  el.nlTitleLabel.textContent = t('editor.authoring.title');
  el.nlObjectiveLabel.textContent = t('editor.authoring.objective');
  el.nlColsLabel.textContent = t('editor.authoring.cols');
  el.nlRowsLabel.textContent = t('editor.authoring.rows');
  el.nlCreate.textContent = t('editor.authoring.create');
  el.nlCancel.textContent = t('editor.authoring.cancel');
  el.budgetHeading.textContent = t('editor.budget.heading');
  el.budgetMaxHLabel.textContent = t('editor.budget.maxH');
  el.playtestBtn.textContent = t('editor.budget.playtest');
  el.backAuthoringBtn.textContent = t('editor.budget.back');
  updatePreferenceButtons(el, prefs);
  rebuildInventoryPanel();
  rebuildLevelSelect();
  paramPanelPieceId = null;
  refresh();
}

onLocaleChange(applyEditorLocale);
rebuildInventoryPanel();
rebuildLevelSelect();

el.canvas.addEventListener('pointermove', e => showGhostAt(view.cellAt(e.clientX, e.clientY)));
el.canvas.addEventListener('pointerleave', () => { lastCell = null; clearGhost(); });
el.canvas.addEventListener('click', e => {
  if (mode !== 'editing') return;
  const cell = view.cellAt(e.clientX, e.clientY);
  if (!cell) { deselect(); return; }
  interactCell(cell);
});
el.canvas.addEventListener('keydown', e => {
  if (e.key === 'v' || e.key === 'V') {
    const next = CAMERA_ORDER[(CAMERA_ORDER.indexOf(prefs.cameraPreset) + 1) % CAMERA_ORDER.length]!;
    setCamera(next); status.flash(t('editor.flash.camera', { preset: next })); e.preventDefault(); return;
  }
  if (mode !== 'editing') return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key.startsWith('Arrow')) {
    const base = cursorCell ?? { c: 1, r: 3 };
    const dc = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const dr = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    cursorCell = { c: Math.max(0, Math.min(currentScene.board.cols - 1, base.c + dc)),
                   r: Math.max(0, Math.min(currentScene.board.rows - 1, base.r + dr)) };
    view.setCursor(cursorCell); showGhostAt(cursorCell);
    status.flash(t('editor.flash.cell', { c: cursorCell.c, r: cursorCell.r }));
  } else if ((e.key === 'Enter' || e.key === ' ') && cursorCell) interactCell(cursorCell);
  else if (e.key >= '1' && e.key <= '9') {
    const id = PLACEABLE_IDS[Number(e.key) - 1];
    if (id && editor.available(id) > 0) { selectedAsset = selectedAsset === id ? null : id; selectedPiece = null; ghostYaw = 0; ghostHeightOverride = null; showGhostAt(cursorCell ?? lastCell); refresh(); }
  } else if (e.key === 'r' || e.key === 'R') rotateSelected();
  else if (e.key === ']' || e.key === 'e' || e.key === 'E') adjustHeight(1);
  else if (e.key === '[' || e.key === 'q' || e.key === 'Q') adjustHeight(-1);
  else if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
  else if (ctrl && e.key.toLowerCase() === 'z') { if (editor.undo() !== null) { selectedPiece = null; refresh(); } }
  else if (ctrl && e.key.toLowerCase() === 'y') { if (editor.redo() !== null) { selectedPiece = null; refresh(); } }
  else if (e.key === 'Escape') deselect();
  else return;
  e.preventDefault();
});

el.run.addEventListener('click', () => (mode === 'running' || mode === 'paused' ? pauseOrResume() : void execute()));
el.prove.addEventListener('click', () => { void proveAssembly(editor.pieces, t('editor.label.currentAssembly')); });
el.proveFixture.addEventListener('click', () => {
  if (!hasSolution(currentLevel.id)) return;
  void proveAssembly(solutionPieces(currentLevel.id), t('editor.label.fixture', { levelId: currentLevel.id }));
});
el.showSolution.addEventListener('click', () => {
  if (!hasSolution(currentLevel.id)) return;
  showSolution();
});
el.reset.addEventListener('click', backToEditing);
el.undo.addEventListener('click', () => { editor.undo(); selectedPiece = null; refresh(); });
el.redo.addEventListener('click', () => { editor.redo(); selectedPiece = null; refresh(); });
el.rotate.addEventListener('click', rotateSelected);
el.heightUp.addEventListener('click', () => adjustHeight(1));
el.heightDown.addEventListener('click', () => adjustHeight(-1));
el.remove.addEventListener('click', removeSelected);
el.frame.addEventListener('click', view.frame);
el.save.addEventListener('click', () => {
  if (authoring) { void saveAuthoringLevel(); return; }
  const r = saveLocal(currentLevel, editor.pieces);
  status.flash(r.ok ? t('editor.flash.savedLocal') : t('editor.flash.saveFail', { error: r.error ?? '' }));
});
el.newLevel.addEventListener('click', () => {
  if (mode !== 'editing' || authoring) return;
  el.authoringPanel.hidden = false;
  el.nlId.value = '';
  el.nlTitle.value = '';
  el.nlObjective.value = '';
  el.nlCols.value = '7';
  el.nlRows.value = '7';
  el.nlId.focus();
});
el.nlCancel.addEventListener('click', () => { el.authoringPanel.hidden = true; });
el.nlForm.addEventListener('submit', e => {
  e.preventDefault();
  const id = sanitizeLevelId(el.nlId.value);
  const title = el.nlTitle.value.trim();
  const objective = el.nlObjective.value.trim();
  const cols = Number(el.nlCols.value);
  const rows = Number(el.nlRows.value);
  if (!id || !title || !objective) { status.flash(t('editor.flash.fillFields')); return; }
  if (id in LEVELS) { status.flash(t('editor.flash.idExists', { id })); return; }
  if (!Number.isInteger(cols) || cols < 3 || cols > 20 || !Number.isInteger(rows) || rows < 3 || rows > 20) {
    status.flash(t('editor.flash.boardBounds'));
    return;
  }
  enterAuthoring(buildDraftLevel({ id, title, objective, cols, rows }), []);
  status.flash(t('editor.flash.authoringStart'));
});
el.editLevel.addEventListener('click', () => {
  if (mode !== 'editing' || authoring || !isCustomLevel(currentLevel.id)) return;
  enterAuthoring(currentLevel, currentLevel.fixedPieces);
  status.flash(t('editor.flash.authoringEdit'));
});
el.playtestBtn.addEventListener('click', enterPlaytest);
el.backAuthoringBtn.addEventListener('click', exitPlaytest);
el.budgetMaxH.addEventListener('change', () => {
  const val = Number(el.budgetMaxH.value);
  authoringMaxH = Number.isFinite(val) ? Math.max(2, Math.min(6, Math.round(val))) : 4;
  el.budgetMaxH.value = String(authoringMaxH);
  challengeProven = false;
  renderBudgetPanel();
});
el.export.addEventListener('click', doExport);
el.import.addEventListener('change', () => { const f = el.import.files?.[0]; if (f) doImport(f); el.import.value = ''; });
el.cameraSelect.addEventListener('change', () => setCamera(el.cameraSelect.value as CameraPreset));
el.toggleSound.addEventListener('click', () => {
  prefs.sound = !prefs.sound; savePreferences(prefs); updatePreferenceButtons(el, prefs);
  if (prefs.sound) sound.play('place');
});
el.toggleMotion.addEventListener('click', () => {
  prefs.reducedMotion = !prefs.reducedMotion; applyReducedMotion(prefs.reducedMotion);
  savePreferences(prefs); updatePreferenceButtons(el, prefs);
});
el.toggleLang.addEventListener('click', () => {
  setLocale(getLocale() === 'pt-BR' ? 'en' : 'pt-BR');
});

try {
  const params = new URLSearchParams(window.location.search);
  const preset = params.get('preset');
  const openBuilder = params.get('mode') === 'builder';
  const saved = !preset ? loadLocal(currentLevel) : { ok: false as const };
  if (saved.ok) {
    for (const p of saved.placed) editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns, p.params);
  }
  applyEditorLocale();
  el.frame.disabled = false;
  if (openBuilder) {
    el.authoringPanel.hidden = false;
    el.nlId.focus();
  } else if (preset === 'grand_tour') {
    void fetch('/assets/presets/oficina-grand-tour.json')
      .then(r => r.text())
      .then(text => {
        const res = importAssembly(text);
        if (res.ok && res.kind === 'assembly') {
          switchLevel(res.save.levelId, res.save.placed);
          status.flash(t('editor.flash.grandTourLoaded', { count: res.save.placed.length }));
        }
      })
      .catch(err => console.warn('[preset] falha ao carregar grand_tour:', err));
  }
} catch (error) {
  status.set(t('editor.flash.initFail')); console.error(error);
}

(window as unknown as { __oficina?: unknown }).__oficina = {
  project: (c: number, r: number) => view.project(c, r),
  pieces: () => editor.pieces,
  mode: () => mode,
  locale: () => getLocale(),
  authoring: () => authoring,
  playtesting: () => playtesting,
  challengeProven: () => challengeProven,
  level: () => currentLevel.id,
  loadedAssets: () => view.loadedAssets(),
  fireworksActive: () => view.fireworksActive(),
  mechanismState: () => view.mechanismState(),
  renderInfo: () => view.renderInfo(),
  cursor: () => cursorCell,
  cameraPreset: () => prefs.cameraPreset,
  exportJson: () => exportAssembly(currentLevel, editor.pieces),
};
