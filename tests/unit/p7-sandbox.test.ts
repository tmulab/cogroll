// Testes unitários P7: oficina livre (sandbox), reprodutibilidade e export/import de montagem.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PLACEABLE_IDS } from '../../src/domain/catalog.ts';
import type { Piece } from '../../src/domain/scene.ts';
import { validateLevelFull } from '../../src/persistence/level.ts';
import { isSandboxLevel, sandboxDocument, sandboxLevel } from '../../src/levels/sandbox.ts';
import { tutorialLevel } from '../../src/levels/tutorial.ts';
import { exportAssembly, importAssembly, restoreFromSave } from '../../src/persistence/save.ts';
import { createSceneSession } from '../../src/physics/scene.ts';

test('P7: sandbox_free libera as 7 peças placáveis com chegada ativa', () => {
  assert.equal(isSandboxLevel(sandboxLevel.id), true);
  assert.equal(isSandboxLevel(tutorialLevel.id), false);
  assert.equal(sandboxLevel.fixedPieces.length, 2);
  assert.equal(sandboxLevel.fixedPieces.some(p => p.assetId === 'ball_start'), true);
  assert.equal(sandboxLevel.fixedPieces.some(p => p.assetId === 'goal' && p.id === sandboxLevel.goal.pieceId), true);
  assert.equal(sandboxLevel.goal.pieceId, 'goal');
  assert.equal(validateLevelFull(sandboxLevel).ok, true);
  const invIds = new Set(sandboxLevel.inventory.map(s => s.assetId));
  for (const id of PLACEABLE_IDS) assert.ok(invIds.has(id), `faltando ${id} no inventário livre`);
});

test('P7: construção livre executa deterministicamente e reseta sem resíduo', async t => {
  const placed: Piece[] = [
    { id: 'r1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
    { id: 'r2', assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
  ];
  const session = await createSceneSession(sandboxDocument, placed);
  t.after(session.dispose);
  const runTicks = (n: number) => {
    session.run();
    for (let i = 0; i < n; i++) session.step();
    return session.snapshot();
  };
  const first = runTicks(90);
  assert.ok(first.position.x > 0.25, `esperava avanço em +X, obteve ${first.position.x}`);
  session.reset();
  const second = runTicks(90);
  assert.ok(Math.abs(first.position.x - second.position.x) < 1e-6);
  assert.ok(Math.abs(first.position.y - second.position.y) < 1e-6);
  assert.equal(first.tick, second.tick);
});

test('P7: exportAssembly e importAssembly preservam montagem livre e rejeitam JSON inválido', () => {
  const placed: Piece[] = [
    { id: 'piece_1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
    { id: 'piece_2', assetId: 'bridge', cell: { c: 2, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
  ];
  const json = exportAssembly(sandboxLevel, placed);
  const imported = importAssembly(json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.kind, 'assembly');
    if (imported.kind === 'assembly') {
      assert.equal(imported.save.levelId, 'sandbox_free');
      assert.deepEqual(imported.save.placed, placed);
      const restored = restoreFromSave(sandboxLevel, imported.save);
      assert.equal(restored.ok, true);
      if (restored.ok) assert.deepEqual(restored.placed, placed);
    }
  }
  assert.equal(importAssembly('{json ruim').ok, false);
  assert.equal(importAssembly(JSON.stringify({ schemaVersion: '9.9.9', levelId: 'sandbox_free', placed: [], savedAt: '' })).ok, false);
});

test('P7: restoreFromSave continua rejeitando nível puzzle inválido', () => {
  const badPuzzle = { ...tutorialLevel, schemaVersion: '0.0.0' };
  const res = restoreFromSave(badPuzzle, { schemaVersion: '0.1.0', levelId: 'tutorial_0', placed: [], savedAt: '2026-12-26T00:00:00Z' });
  assert.equal(res.ok, false);
});
