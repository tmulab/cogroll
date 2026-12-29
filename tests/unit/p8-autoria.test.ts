// Testes unitários da P8 (autoria de níveis): rascunho, montagem a partir das peças,
// persistência localStorage e a flag authoring do Editor.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assembleLevel, authoringInventory, AUTHORING_ASSET_IDS, buildDraftLevel,
  deleteCustomLevel, listCustomLevels, sanitizeLevelId, saveCustomLevel,
} from '../../src/persistence/custom-levels.ts';
import { validateLevelFull } from '../../src/persistence/level.ts';
import { Editor } from '../../src/build/editor.ts';
import { tutorialLevel } from '../../src/levels/tutorial.ts';
import type { Piece } from '../../src/domain/scene.ts';

// Mock simples de localStorage para testes (mesmo padrão de persistence.test.ts).
const storageMock = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (key: string) => storageMock.get(key) ?? null,
  setItem: (key: string, value: string) => { storageMock.set(key, value); },
  removeItem: (key: string) => { storageMock.delete(key); },
};

const draftInput = { id: 'teste_autoria', title: 'Teste de autoria', objective: 'Objetivo de teste', cols: 7, rows: 7 };

function piece(assetId: string, c: number, r: number, id?: string): Piece {
  return {
    id: id ?? `piece_${assetId}_${c}_${r}`,
    assetId,
    cell: { c, r },
    anchorHeightSteps: 0,
    yawQuarterTurns: 0,
    params: {},
  };
}

test('P8 A-01: sanitizeLevelId normaliza para o padrão do schema', () => {
  assert.equal(sanitizeLevelId('Tutorial_1'), 'tutorial_1');
  assert.equal(sanitizeLevelId('Meu Nivel'), 'meu_nivel');
  assert.equal(sanitizeLevelId('123'), 'nivel_123');
  assert.equal(sanitizeLevelId('   '), '');
  assert.equal(sanitizeLevelId('a'.repeat(80)).length, 64);
});

test('P8 A-02: buildDraftLevel monta um rascunho com defaults válidos', () => {
  const draft = buildDraftLevel(draftInput);
  assert.equal(draft.id, 'teste_autoria');
  assert.equal(draft.status, 'draft_unvalidated');
  assert.deepEqual(draft.board, { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 });
  assert.deepEqual(draft.fixedPieces, []);
  assert.deepEqual(draft.inventory, []);
  assert.equal(draft.goal.pieceId, '');
  assert.equal(draft.rules.simulationLimitSeconds, 30);
});

test('P8 A-03: assembleLevel exige a peça goal', () => {
  const draft = buildDraftLevel(draftInput);
  const result = assembleLevel(draft, [piece('ball_start', 0, 3)]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.errors[0].includes('goal'));
});

test('P8 A-04: assembleLevel gera fixedPieces, deriva o goal e valida', () => {
  const draft = buildDraftLevel(draftInput);
  const placed = [
    piece('ball_start', 0, 3, 'dup'),
    piece('slope_track', 1, 3, 'dup'),
    piece('goal', 4, 3, 'dup'),
  ];
  const result = assembleLevel(draft, placed);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const level = result.level;
  // ids regenerados e únicos mesmo com ids duplicados na entrada
  assert.deepEqual(level.fixedPieces.map(p => p.id), ['fixed_1', 'fixed_2', 'fixed_3']);
  assert.equal(level.goal.pieceId, 'fixed_3');
  assert.equal(level.status, 'validated');
  assert.deepEqual(level.inventory, []);
  assert.equal(validateLevelFull(level).ok, true);
});

test('P8 A-05: assembleLevel rejeita peça fora do board (validação semântica)', () => {
  const draft = buildDraftLevel({ ...draftInput, cols: 5, rows: 5 });
  const result = assembleLevel(draft, [piece('ball_start', 0, 3), piece('goal', 9, 9)]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.errors.some(e => e.includes('fora do board')));
});

test('P8 A-05b: assembleLevel exige pelo menos 2 peças (schema minItems)', () => {
  const draft = buildDraftLevel(draftInput);
  const result = assembleLevel(draft, [piece('goal', 4, 3)]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(result.errors[0].includes('2 peças'));
});

test('P8 A-06: authoringInventory cobre os 18 assets de autoria com contagem alta', () => {
  const inv = authoringInventory();
  assert.equal(inv.length, AUTHORING_ASSET_IDS.length);
  assert.equal(inv.length, 18);
  assert.ok(inv.every(slot => slot.quantity === 99));
  const ids = inv.map(s => s.assetId);
  assert.ok(ids.includes('ball_start'));
  assert.ok(ids.includes('goal'));
  assert.ok(ids.includes('funnel'));
});

test('P8 A-07: saveCustomLevel + listCustomLevels fazem round-trip e sobrescrevem por id', () => {
  const draft = buildDraftLevel(draftInput);
  const assembled = assembleLevel(draft, [piece('ball_start', 0, 3), piece('goal', 4, 3)]);
  assert.equal(assembled.ok, true);
  if (!assembled.ok) return;

  const saved = saveCustomLevel(assembled.level);
  assert.equal(saved.ok, true);
  let levels = listCustomLevels();
  assert.equal(levels.length, 1);
  assert.equal(levels[0].id, 'teste_autoria');

  // sobrescrever o mesmo id não duplica
  const edited = { ...assembled.level, title: 'Teste editado' };
  assert.equal(saveCustomLevel(edited).ok, true);
  levels = listCustomLevels();
  assert.equal(levels.length, 1);
  assert.equal(levels[0].title, 'Teste editado');
});

test('P8 A-08: saveCustomLevel rejeita nível inválido', () => {
  const bad = { ...buildDraftLevel(draftInput), id: 'INVALID_ID' };
  const saved = saveCustomLevel(bad);
  assert.equal(saved.ok, false);
  assert.ok(saved.error?.includes('id'));
});

test('P8 A-09: Editor em autoria posiciona ball_start/goal (placeable=false no catálogo)', () => {
  const board = tutorialLevel.board;
  const rules = tutorialLevel.rules;
  const authoringEditor = new Editor(board, [], authoringInventory(), rules, true);
  const start = authoringEditor.place('ball_start', { c: 0, r: 3 });
  assert.equal(start.ok, true);
  const goal = authoringEditor.place('goal', { c: 4, r: 3 });
  assert.equal(goal.ok, true);
});

test('P8 A-10: Editor normal continua restrito a placeable + inventário', () => {
  const board = tutorialLevel.board;
  const rules = tutorialLevel.rules;
  const normalEditor = new Editor(board, [], [], rules);
  const ballStart = normalEditor.place('ball_start', { c: 0, r: 3 });
  assert.equal(ballStart.ok, false);
  // peça placeable sem inventário também falha (esgotado)
  const track = normalEditor.place('straight_track', { c: 1, r: 3 });
  assert.equal(track.ok, false);
});

test('P8 A-11: Editor em autoria ainda valida posição (fora do board falha)', () => {
  const board = tutorialLevel.board;
  const rules = tutorialLevel.rules;
  const authoringEditor = new Editor(board, [], authoringInventory(), rules, true);
  const result = authoringEditor.place('goal', { c: 99, r: 99 });
  assert.equal(result.ok, false);
});

test('P8 A-12: assembleLevel grava orçamento exato de peças e altura máxima', () => {
  const draft = buildDraftLevel({ ...draftInput, id: 'desafio_exato' });
  const result = assembleLevel(
    draft,
    [piece('ball_start', 0, 3), piece('goal', 3, 3)],
    [
      { assetId: 'slope_track', quantity: 1 },
      { assetId: 'straight_track', quantity: 1 },
      { assetId: 'bridge', quantity: 0 },
    ],
    5,
  );
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.level.inventory, [
    { assetId: 'slope_track', quantity: 1 },
    { assetId: 'straight_track', quantity: 1 },
  ]);
  assert.equal(result.level.rules.maxAnchorHeightSteps, 5);
  assert.equal(validateLevelFull(result.level).ok, true);
});

test('P8 A-13: deleteCustomLevel remove desafio do localStorage e do índice', () => {
  const draft = buildDraftLevel({ ...draftInput, id: 'desafio_remover' });
  const assembled = assembleLevel(draft, [piece('ball_start', 0, 3), piece('goal', 3, 3)]);
  assert.equal(assembled.ok, true);
  if (!assembled.ok) return;
  assert.equal(saveCustomLevel(assembled.level).ok, true);
  assert.equal(listCustomLevels().some(l => l.id === 'desafio_remover'), true);
  assert.equal(deleteCustomLevel('desafio_remover'), true);
  assert.equal(listCustomLevels().some(l => l.id === 'desafio_remover'), false);
});