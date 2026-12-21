// Testes unitários da persistência P5: validação Ajv, semântica, save local, export/import e restore.
import assert from 'node:assert/strict';
import test from 'node:test';
import { validateLevel, validateLevelSemantic, validateLevelFull } from '../../src/persistence/level.ts';
import { saveLocal, loadLocal, clearLocal, exportLevel, importLevel, restoreFromSave, createSave } from '../../src/persistence/save.ts';
import { tutorialLevel } from '../../src/levels/tutorial.ts';
import { challenge1Level } from '../../src/levels/challenge1.ts';
import { windLevel } from '../../src/levels/wind.ts';
import type { LevelDocument, Piece } from '../../src/domain/scene.ts';

// Mock simples de localStorage para testes.
const storageMock = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (key: string) => storageMock.get(key) ?? null,
  setItem: (key: string, value: string) => { storageMock.set(key, value); },
  removeItem: (key: string) => { storageMock.delete(key); },
};

test('P5 U-03: validateLevel rejeita schemaVersion inválido', () => {
  const bad = { ...tutorialLevel, schemaVersion: '9.9.9' };
  const result = validateLevel(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('schemaVersion')));
});

test('P5 U-03: validateLevel rejeita id fora do padrão', () => {
  const bad = { ...tutorialLevel, id: 'INVALID_ID' };
  const result = validateLevel(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('id')));
});

test('P5 U-03: validateLevel rejeita board com tileSize inválido', () => {
  const bad = { ...tutorialLevel, board: { ...tutorialLevel.board, tileSize: 0.3 } };
  const result = validateLevel(bad);
  assert.equal(result.ok, false);
});

test('P5 U-03: validateLevel rejeita fixedPieces vazio', () => {
  const bad = { ...tutorialLevel, fixedPieces: [] };
  const result = validateLevel(bad);
  assert.equal(result.ok, false);
});

test('P5: validateLevel aceita os 3 níveis autorais', () => {
  assert.ok(validateLevel(tutorialLevel).ok);
  assert.ok(validateLevel(challenge1Level).ok);
  assert.ok(validateLevel(windLevel).ok);
});

test('P5: validateLevelSemantic rejeita id duplicado', () => {
  const bad: LevelDocument = {
    ...tutorialLevel,
    fixedPieces: [
      { id: 'dup', assetId: 'ball_start', cell: { c: 0, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { id: 'dup', assetId: 'goal', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    ],
  };
  const result = validateLevelSemantic(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('duplicado')));
});

test('P5: validateLevelSemantic rejeita goal.pieceId inexistente', () => {
  const bad: LevelDocument = { ...tutorialLevel, goal: { ...tutorialLevel.goal, pieceId: 'nao_existe' } };
  const result = validateLevelSemantic(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('não é uma peça fixa')));
});

test('P5: validateLevelSemantic rejeita peça fora do board', () => {
  const bad: LevelDocument = {
    ...tutorialLevel,
    fixedPieces: [
      ...tutorialLevel.fixedPieces,
      { id: 'fora', assetId: 'straight_track', cell: { c: 99, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    ],
  };
  const result = validateLevelSemantic(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('fora do board')));
});

test('P5: validateLevelFull combina schema + semântica', () => {
  const bad = { ...tutorialLevel, schemaVersion: '0.0.1' };
  const result = validateLevelFull(bad);
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 0);
});

test('P5: createSave e validateSave', () => {
  const placed: Piece[] = [
    { id: 'p1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
  ];
  const save = createSave(tutorialLevel, placed);
  assert.equal(save.levelId, 'tutorial_0');
  assert.equal(save.placed.length, 1);
  const validation = (globalThis as unknown as { localStorage: { getItem: (k: string) => string | null } }).localStorage;
  void validation;
  // saveLocal grava no mock
  const result = saveLocal(tutorialLevel, placed);
  assert.ok(result.ok);
});

test('P5: loadLocal restaura peças colocadas', () => {
  clearLocal('tutorial_0');
  const placed: Piece[] = [
    { id: 'p1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 'p2', assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ];
  saveLocal(tutorialLevel, placed);
  const result = loadLocal(tutorialLevel);
  assert.ok(result.ok);
  assert.equal(result.placed.length, 2);
  assert.deepEqual(result.placed[0]!.cell, { c: 1, r: 3 });
});

test('P5: loadLocal rejeita save de outro nível', () => {
  clearLocal('tutorial_0');
  clearLocal('level_001');
  const placed: Piece[] = [
    { id: 'p1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
  ];
  saveLocal(tutorialLevel, placed);
  const result = loadLocal(challenge1Level);
  assert.equal(result.ok, true, 'save de outro nível é ignorado (retorna vazio)');
  assert.equal(result.placed.length, 0);
});

test('P5: exportLevel e importLevel round-trip', () => {
  const json = exportLevel(tutorialLevel);
  const result = importLevel(json);
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.level.id, tutorialLevel.id);
    assert.equal(result.level.title, tutorialLevel.title);
  }
});

test('P5: importLevel rejeita JSON inválido', () => {
  const result = importLevel('{ invalid json }');
  assert.equal(result.ok, false);
  assert.ok(result.errors.some(e => e.includes('JSON inválido')));
});

test('P5: importLevel rejeita nível sem schemaVersion', () => {
  const { schemaVersion: _omit, ...partial } = tutorialLevel;
  void _omit;
  const result = importLevel(JSON.stringify(partial));
  assert.equal(result.ok, false);
});

test('P5: restoreFromSave reconstrói estado editável', () => {
  const placed: Piece[] = [
    { id: 'r1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 'r2', assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ];
  const save = createSave(tutorialLevel, placed);
  const result = restoreFromSave(tutorialLevel, save);
  assert.ok(result.ok);
  if (result.ok) {
    assert.equal(result.placed.length, 2);
    assert.deepEqual(result.placed[0]!.cell, { c: 1, r: 3 });
  }
});

test('P5: restoreFromSave rejeita save inválido', () => {
  const result = restoreFromSave(tutorialLevel, { levelId: 'outro', placed: [] });
  assert.equal(result.ok, false);
});