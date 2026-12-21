// Composição do editor: estado de edição (build), renderização e sessão física.
// Fonte de verdade da montagem é o documento de cena; a física é reconstruída ao executar.
import { Editor, occupiedCells, snapHeightSteps, validatePlacement } from './build/editor.ts';
import { createSceneSession, spawnPoint, type SceneSnapshot } from './physics/scene.ts';
import { DT } from './physics/world.ts';
import { showEditor } from './render/editor.ts';
import { tutorialLevel } from './levels/tutorial.ts';
import { challenge1Level } from './levels/challenge1.ts';
import { windLevel } from './levels/wind.ts';
import { toSceneDocument, type LevelDocument } from './domain/scene.ts';
import { saveLocal, loadLocal, exportLevel, importLevel } from './persistence/save.ts';
import {
  buildInventory, createStatusFlash, EDITOR_STATUS, queryEditorElements, updateInventory, type EditorMode,
} from './ui/editor-dom.ts';

const LEVELS: Record<string, LevelDocument> = {
  tutorial_0: tutorialLevel,
  level_001: challenge1Level,
  wind_001: windLevel,
};

function resolveLevelParam(): string {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('level');
  if (requested && requested in LEVELS) return requested;
  return 'tutorial_0';
}

const initialLevelId = resolveLevelParam();
const initialLevel = LEVELS[initialLevelId]!;
const initialScene = toSceneDocument(initialLevel);

const el = queryEditorElements();
const editor = new Editor(initialScene.board, initialScene.fixedPieces, initialScene.inventory, initialScene.rules);
const view = showEditor(el.canvas);

let currentLevel = initialLevel;
let currentScene = initialScene;
let selectedAsset: string | null = null;
let selectedPiece: string | null = null;
let lastCell: { c: number; r: number } | null = null;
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
  el.undo.disabled = mode !== 'editing' || !editor.canUndo();
  el.redo.disabled = mode !== 'editing' || !editor.canRedo();
  el.rotate.disabled = mode !== 'editing' || (!selectedPiece && !selectedAsset);
  el.remove.disabled = mode !== 'editing' || !selectedPiece;
  el.reset.disabled = mode === 'editing';
  el.run.disabled = mode === 'solved' || mode === 'failed';
  el.run.textContent = mode === 'running' ? 'Pausar' : mode === 'paused' ? 'Continuar' : 'Executar';
  status.set(EDITOR_STATUS[mode]);
  if (mode === 'editing') view.setBall(spawnPoint(others()));
}

function placeAt(cell: { c: number; r: number }) {
  if (!selectedAsset) return;
  const steps = snapHeightSteps(selectedAsset, ghostYaw, cell, others());
  const result = editor.place(selectedAsset, cell, steps, ghostYaw);
  if (!result.ok) { status.flash(result.reasons[0] ?? 'Posição inválida.'); return; }
  if (editor.available(selectedAsset) <= 0) selectedAsset = null;
  clearGhost();
  refresh();
}

function moveOrDeselect(cell: { c: number; r: number }) {
  if (selectedPiece) {
    const piece = editor.pieces.find(p => p.id === selectedPiece);
    const result = piece ? editor.move(selectedPiece, cell, piece.anchorHeightSteps) : null;
    if (result && !result.ok) status.flash(result.reasons[0] ?? 'Movimento inválido.');
    selectedPiece = result?.ok ? result.piece.id : null;
  }
  refresh();
}

function rotateSelected() {
  if (selectedPiece) {
    const result = editor.rotate(selectedPiece);
    if (!result.ok) status.flash(result.reasons[0] ?? 'Rotação bloqueada.');
    refresh();
  } else if (selectedAsset) {
    ghostYaw = (ghostYaw + 1) % 4;
    showGhostAt(lastCell);
    status.flash(`Orientação da prévia: ${ghostYaw * 90}°`);
  }
}

function removeSelected() {
  if (!selectedPiece) return;
  editor.remove(selectedPiece);
  selectedPiece = null;
  refresh();
}

function deselect() { selectedAsset = null; selectedPiece = null; clearGhost(); refresh(); }

function finishRun() {
  cancelAnimationFrame(raf);
  mode = current.phase === 'solved' ? 'solved' : 'failed';
  refresh();
}

function animate(now: number) {
  accumulated += Math.min(Math.max(now - last, 0) / 2000, 8 * DT);
  last = now;
  while (accumulated >= DT) {
    previous = current;
    session!.step();
    current = session!.snapshot();
    accumulated -= DT;
    if (current.phase !== 'running') return finishRun();
  }
  view.render(previous, current, accumulated / DT);
  raf = requestAnimationFrame(animate);
}

async function execute() {
  if (mode !== 'editing') return;
  selectedAsset = null;
  selectedPiece = null;
  clearGhost();
  session = await createSceneSession(currentScene, editor.pieces);
  el.parameters.textContent = `Gravidade Y: ${session.gravity.toLocaleString('pt-BR')} m/s²  ·  Passo: 1/${session.frequency} s`;
  mode = 'running';
  session.run();
  current = previous = session.snapshot();
  refresh();
  view.render(current, current, 1);
  last = performance.now();
  accumulated = 0;
  raf = requestAnimationFrame(animate);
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
  mode = 'editing';
  refresh();
}

function switchLevel(levelId: string) {
  if (!(levelId in LEVELS)) return;
  cancelAnimationFrame(raf);
  session?.dispose();
  session = null;
  currentLevel = LEVELS[levelId]!;
  currentScene = toSceneDocument(currentLevel);
  // Recria o editor com o novo documento (estado editável limpo).
  const newEditor = new Editor(currentScene.board, currentScene.fixedPieces, currentScene.inventory, currentScene.rules);
  // Restaura save local se existir.
  const saved = loadLocal(currentLevel);
  if (saved.ok && saved.placed.length > 0) {
    for (const piece of saved.placed) {
      newEditor.place(piece.assetId, piece.cell, piece.anchorHeightSteps, piece.yawQuarterTurns);
    }
  }
  // Substitui o editor (referência compartilhada via closure).
  Object.assign(editorRef, newEditor);
  selectedAsset = null;
  selectedPiece = null;
  lastCell = null;
  ghostYaw = 0;
  mode = 'editing';
  // Atualiza título/objetivo no header.
  el.objective.textContent = `${currentLevel.title} · ${currentLevel.objective}`;
  refresh();
}

// Wrapper para substituir o editor sem reatribuir a constante.
const editorRef = editor as unknown as Editor;

function doSave() {
  const result = saveLocal(currentLevel, editor.pieces);
  if (result.ok) status.flash('Montagem salva localmente.');
  else status.flash(`Falha ao salvar: ${result.error}`);
}

function doExport() {
  const json = exportLevel(currentLevel);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentLevel.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
  status.flash('Nível exportado como JSON.');
}

function doImport(file: File) {
  const reader = new FileReader();
  reader.onload = () => {
    const result = importLevel(reader.result as string);
    if (!result.ok) {
      status.flash(`Importação inválida: ${result.errors[0]}`);
      return;
    }
    const levelId = result.level.id;
    if (!(levelId in LEVELS)) {
      status.flash(`Nível desconhecido: ${levelId}`);
      return;
    }
    switchLevel(levelId);
    status.flash(`Nível importado: ${result.level.title}`);
  };
  reader.readAsText(file);
}

buildInventory(el.inventory, assetId => {
  if (mode !== 'editing') return;
  selectedAsset = selectedAsset === assetId ? null : assetId;
  selectedPiece = null;
  ghostYaw = 0;
  if (!selectedAsset) clearGhost();
  refresh();
});

el.canvas.addEventListener('pointermove', e => showGhostAt(view.cellAt(e.clientX, e.clientY)));
el.canvas.addEventListener('pointerleave', () => { lastCell = null; clearGhost(); });
el.canvas.addEventListener('click', e => {
  if (mode !== 'editing') return;
  const cell = view.cellAt(e.clientX, e.clientY);
  if (!cell) { deselect(); return; }
  const occupied = editor.pieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  const fixed = currentScene.fixedPieces.find(p => occupiedCells(p).some(c => c.c === cell.c && c.r === cell.r));
  if (occupied) { selectedPiece = occupied.id; selectedAsset = null; clearGhost(); refresh(); }
  else if (fixed) { status.flash('Peça fixa do nível — não pode ser alterada.'); }
  else if (selectedAsset) placeAt(cell);
  else moveOrDeselect(cell);
});
el.canvas.addEventListener('keydown', e => {
  if (mode !== 'editing') return;
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key === 'r' || e.key === 'R') rotateSelected();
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
el.save.addEventListener('click', doSave);
el.export.addEventListener('click', doExport);
el.import.addEventListener('change', () => {
  const file = el.import.files?.[0];
  if (file) doImport(file);
  el.import.value = '';
});
el.levelSelect.addEventListener('change', () => switchLevel(el.levelSelect.value));

try { refresh(); el.frame.disabled = false; } catch (error) {
  status.set('Falha ao iniciar o editor. Verifique o suporte a WebGL 2 e WebAssembly.');
  console.error(error);
}

// Seam de teste/depuração (somente leitura): projeção de células e estado da montagem.
(window as unknown as { __oficina?: unknown }).__oficina = {
  project: (c: number, r: number) => view.project(c, r),
  pieces: () => editor.pieces,
  mode: () => mode,
  level: () => currentLevel.id,
};
