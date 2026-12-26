// Composição do editor: estado de edição (build), renderização, sessão física e P7
// (oficina livre, presets de câmera, preferências, teclado acessível e export/import).
import { Editor, occupiedCells, snapHeightSteps, validatePlacement } from './build/editor.ts';
import { PLACEABLE_IDS } from './domain/catalog.ts';
import { toSceneDocument, type LevelDocument, type Piece } from './domain/scene.ts';
import { challenge1Level } from './levels/challenge1.ts';
import { isSandboxLevel, sandboxLevel } from './levels/sandbox.ts';
import { tutorialLevel } from './levels/tutorial.ts';
import { windLevel } from './levels/wind.ts';
import { exportAssembly, exportLevel, importAssembly, loadLocal, saveLocal } from './persistence/save.ts';
import { createSceneSession, spawnPoint, type SceneSnapshot } from './physics/scene.ts';
import { DT } from './physics/world.ts';
import { CAMERA_ORDER } from './render/camera.ts';
import { showEditor } from './render/editor.ts';
import {
  buildInventory, buildLevelSelect, createStatusFlash, EDITOR_STATUS, queryEditorElements,
  updateInventory, updatePreferenceButtons, type EditorMode,
} from './ui/editor-dom.ts';
import {
  applyReducedMotion, createSoundFeedback, loadPreferences, savePreferences, type CameraPreset,
} from './ui/preferences.ts';

const LEVELS: Record<string, LevelDocument> = {
  tutorial_0: tutorialLevel,
  level_001: challenge1Level,
  wind_001: windLevel,
  sandbox_free: sandboxLevel,
};

function resolveLevelParam(): string {
  const requested = new URLSearchParams(window.location.search).get('level');
  return requested && requested in LEVELS ? requested : 'tutorial_0';
}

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
let mode: EditorMode = 'editing';
let session: Awaited<ReturnType<typeof createSceneSession>> | null = null;
let raf = 0;
let accumulated = 0;
let last = 0;
let current: SceneSnapshot;
let previous: SceneSnapshot;

const status = createStatusFlash(el.output, () => mode);
const others = () => [...currentScene.fixedPieces, ...editor.pieces];

function clearGhost() { view.setGhost(null, null, ghostYaw, 0, false); }

function showGhostAt(cell: { c: number; r: number } | null) {
  lastCell = cell;
  if (mode !== 'editing' || !selectedAsset || !cell) { clearGhost(); return; }
  const steps = snapHeightSteps(selectedAsset, ghostYaw, cell, others());
  const candidate = { id: '__ghost__', assetId: selectedAsset, cell, anchorHeightSteps: steps, yawQuarterTurns: ghostYaw, params: {} };
  const valid = validatePlacement(candidate, others(), currentScene.board, currentScene.rules).ok && editor.available(selectedAsset) > 0;
  view.setGhost(selectedAsset, cell, ghostYaw, steps, valid);
}

function refresh() {
  view.sync(currentScene.fixedPieces, editor.pieces, mode === 'editing' ? selectedPiece : null);
  updateInventory(el.inventory, mode, selectedAsset, id => editor.available(id));
  el.objective.textContent = `${currentLevel.title} · ${currentLevel.objective}`;
  el.levelSelect.value = currentLevel.id;
  el.undo.disabled = mode !== 'editing' || !editor.canUndo();
  el.redo.disabled = mode !== 'editing' || !editor.canRedo();
  el.rotate.disabled = mode !== 'editing' || (!selectedPiece && !selectedAsset);
  el.remove.disabled = mode !== 'editing' || !selectedPiece;
  el.reset.disabled = mode === 'editing';
  el.run.disabled = mode === 'solved' || mode === 'failed';
  el.run.textContent = mode === 'running' ? 'Pausar' : mode === 'paused' ? 'Continuar' : 'Executar';
  const sandboxDone = isSandboxLevel(currentLevel.id) && mode === 'failed';
  status.set(sandboxDone ? 'Simulação concluída na oficina livre — ajuste e teste de novo' : EDITOR_STATUS[mode]);
  if (mode === 'editing') view.setBall(spawnPoint(others()));
}

function setCamera(preset: CameraPreset) {
  prefs.cameraPreset = preset;
  savePreferences(prefs);
  updatePreferenceButtons(el, prefs);
  view.setCameraPreset(preset);
}

function placeAt(cell: { c: number; r: number }) {
  if (!selectedAsset) return;
  const steps = snapHeightSteps(selectedAsset, ghostYaw, cell, others());
  const result = editor.place(selectedAsset, cell, steps, ghostYaw);
  if (!result.ok) { status.flash(result.reasons[0] ?? 'Posição inválida.'); return; }
  sound.play('place');
  if (editor.available(selectedAsset) <= 0) selectedAsset = null;
  clearGhost();
  refresh();
}

function interactCell(cell: { c: number; r: number }) {
  const occupied = editor.pieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  const fixed = currentScene.fixedPieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  if (occupied) { selectedPiece = occupied.id; selectedAsset = null; clearGhost(); refresh(); }
  else if (fixed) status.flash('Peça fixa do nível — não pode ser alterada.');
  else if (selectedAsset) placeAt(cell);
  else if (selectedPiece) {
    const piece = editor.pieces.find(p => p.id === selectedPiece);
    const result = piece ? editor.move(selectedPiece, cell, piece.anchorHeightSteps) : null;
    if (result && !result.ok) status.flash(result.reasons[0] ?? 'Movimento inválido.');
    selectedPiece = result?.ok ? result.piece.id : null;
    refresh();
  }
}

function rotateSelected() {
  if (selectedPiece) {
    const result = editor.rotate(selectedPiece);
    if (!result.ok) status.flash(result.reasons[0] ?? 'Rotação bloqueada.');
    else sound.play('rotate');
    refresh();
  } else if (selectedAsset) {
    ghostYaw = (ghostYaw + 1) % 4;
    sound.play('rotate');
    showGhostAt(lastCell ?? cursorCell);
    status.flash(`Orientação da prévia: ${ghostYaw * 90}°`);
  }
}

function removeSelected() {
  if (!selectedPiece) return;
  editor.remove(selectedPiece);
  selectedPiece = null;
  refresh();
}

function deselect() { selectedAsset = null; selectedPiece = null; cursorCell = null; view.setCursor(null); clearGhost(); refresh(); }

function finishRun() {
  cancelAnimationFrame(raf);
  mode = current.phase === 'solved' ? 'solved' : 'failed';
  sound.play(mode === 'solved' ? 'solved' : 'fail');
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
  el.parameters.textContent = `Gravidade Y: ${session.gravity.toLocaleString('pt-BR')} m/s²  ·  Passo: 1/${session.frequency} s`;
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

function backToEditing() { cancelAnimationFrame(raf); session?.dispose(); session = null; mode = 'editing'; refresh(); }

function switchLevel(levelId: string, overridePlaced?: Piece[]) {
  if (!(levelId in LEVELS)) return;
  cancelAnimationFrame(raf); session?.dispose(); session = null;
  currentLevel = LEVELS[levelId]!;
  currentScene = toSceneDocument(currentLevel);
  editor = new Editor(currentScene.board, currentScene.fixedPieces, currentScene.inventory, currentScene.rules);
  const toRestore = overridePlaced ?? (() => { const s = loadLocal(currentLevel); return s.ok ? s.placed : []; })();
  for (const p of toRestore) editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns);
  selectedAsset = null; selectedPiece = null; lastCell = null; cursorCell = null; view.setCursor(null);
  ghostYaw = 0; mode = 'editing';
  refresh();
}

function doExport() {
  const isAssembly = editor.pieces.length > 0 || isSandboxLevel(currentLevel.id);
  const json = isAssembly ? exportAssembly(currentLevel, editor.pieces) : exportLevel(currentLevel);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${currentLevel.id}${isAssembly ? '_montagem' : ''}.json`; a.click();
  URL.revokeObjectURL(url);
  status.flash(isAssembly ? 'Montagem exportada como JSON.' : 'Nível exportado como JSON.');
}

function doImport(file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    const result = importAssembly(reader.result as string);
    if (!result.ok) { status.flash(`Importação inválida: ${result.errors[0]}`); return; }
    if (result.kind === 'assembly') {
      if (!(result.save.levelId in LEVELS)) { status.flash(`Nível desconhecido: ${result.save.levelId}`); return; }
      switchLevel(result.save.levelId, result.save.placed);
      status.flash(`Montagem importada (${result.save.placed.length} peças).`);
    } else {
      if (!(result.level.id in LEVELS)) { status.flash(`Nível desconhecido: ${result.level.id}`); return; }
      switchLevel(result.level.id);
      status.flash(`Nível importado: ${result.level.title}`);
    }
  };
  reader.readAsText(file);
}

buildInventory(el.inventory, assetId => {
  if (mode !== 'editing') return;
  selectedAsset = selectedAsset === assetId ? null : assetId;
  selectedPiece = null; ghostYaw = 0;
  if (!selectedAsset) clearGhost();
  refresh();
});
buildLevelSelect(el.levelSelect, Object.values(LEVELS).map(l => ({ id: l.id, title: l.title })), id => switchLevel(id));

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
    setCamera(next); status.flash(`Câmera: ${next}`); e.preventDefault(); return;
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
    status.flash(`Célula (${cursorCell.c}, ${cursorCell.r})`);
  } else if ((e.key === 'Enter' || e.key === ' ') && cursorCell) interactCell(cursorCell);
  else if (e.key >= '1' && e.key <= '7') {
    const id = PLACEABLE_IDS[Number(e.key) - 1];
    if (id && editor.available(id) > 0) { selectedAsset = selectedAsset === id ? null : id; selectedPiece = null; ghostYaw = 0; showGhostAt(cursorCell ?? lastCell); refresh(); }
  } else if (e.key === 'r' || e.key === 'R') rotateSelected();
  else if (e.key === 'Delete' || e.key === 'Backspace') removeSelected();
  else if (ctrl && e.key.toLowerCase() === 'z') { if (editor.undo() !== null) { selectedPiece = null; refresh(); } }
  else if (ctrl && e.key.toLowerCase() === 'y') { if (editor.redo() !== null) { selectedPiece = null; refresh(); } }
  else if (e.key === 'Escape') deselect();
  else return;
  e.preventDefault();
});

el.run.addEventListener('click', () => (mode === 'running' || mode === 'paused' ? pauseOrResume() : void execute()));
el.reset.addEventListener('click', backToEditing);
el.undo.addEventListener('click', () => { editor.undo(); selectedPiece = null; refresh(); });
el.redo.addEventListener('click', () => { editor.redo(); selectedPiece = null; refresh(); });
el.rotate.addEventListener('click', rotateSelected);
el.remove.addEventListener('click', removeSelected);
el.frame.addEventListener('click', view.frame);
el.save.addEventListener('click', () => {
  const r = saveLocal(currentLevel, editor.pieces);
  status.flash(r.ok ? 'Montagem salva localmente.' : `Falha ao salvar: ${r.error}`);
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

try { refresh(); el.frame.disabled = false; } catch (error) {
  status.set('Falha ao iniciar o editor. Verifique o suporte a WebGL 2 e WebAssembly.'); console.error(error);
}

(window as unknown as { __oficina?: unknown }).__oficina = {
  project: (c: number, r: number) => view.project(c, r),
  pieces: () => editor.pieces,
  mode: () => mode,
  level: () => currentLevel.id,
  loadedAssets: () => view.loadedAssets(),
  renderInfo: () => view.renderInfo(),
  cursor: () => cursorCell,
  cameraPreset: () => prefs.cameraPreset,
  exportJson: () => exportAssembly(currentLevel, editor.pieces),
};
