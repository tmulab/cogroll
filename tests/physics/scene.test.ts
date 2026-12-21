import assert from 'node:assert/strict';
import test from 'node:test';
import { createSceneSession, goalRegion, type SceneSnapshot } from '../../src/physics/scene.ts';
import { tutorial, tutorialSolution } from '../../src/levels/tutorial.ts';
import type { Piece } from '../../src/domain/scene.ts';

function piece(spec: (typeof tutorialSolution)[number], i: number): Piece {
  return { id: `sol_${i}`, assetId: spec.assetId, cell: spec.cell, anchorHeightSteps: spec.anchorHeightSteps, yawQuarterTurns: spec.yawQuarterTurns, params: {} };
}

async function runToEnd(session: Awaited<ReturnType<typeof createSceneSession>>, limit = 3600): Promise<SceneSnapshot> {
  session.run();
  let guard = 0;
  while (session.snapshot().phase === 'running' && guard < limit) { session.step(); guard++; }
  return session.snapshot();
}

test('P2: solução do tutorial 0 resolve (início → rampas → reta → chegada)', async t => {
  const placed = tutorialSolution.map(piece);
  const session = await createSceneSession(tutorial, placed);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ end });
  assert.equal(end.phase, 'solved');
  assert.equal(end.dwell, Math.round(tutorial.goal.dwellSeconds * 120));
  const goal = tutorial.fixedPieces.find(p => p.id === 'goal')!;
  const region = goalRegion(goal);
  assert.ok(end.position.x >= region.xMin && end.position.x <= region.xMax, 'centro na bacia');
  assert.ok(end.position.y >= region.yMin && end.position.y <= region.yMax, 'altura de captura');
  assert.ok(end.speed < tutorial.goal.maxSpeed);
});

test('P2: montagem inválida (vão sem a reta) falha por bloqueio do batente', async t => {
  const placed: Piece[] = [
    { id: 's1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 's2', assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ];
  const session = await createSceneSession(tutorial, placed);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ end });
  assert.equal(end.phase, 'failed');
  assert.equal(end.dwell, 0);
});

test('P2: mundo reconstruído após edição e reset idempotente', async t => {
  const empty = await createSceneSession(tutorial, []);
  t.after(empty.dispose);
  const noPieces = await runToEnd(empty);
  assert.equal(noPieces.phase, 'failed');

  const placed = tutorialSolution.map(piece);
  const solved = await createSceneSession(tutorial, placed);
  t.after(solved.dispose);
  const first = await runToEnd(solved);
  assert.equal(first.phase, 'solved');
  solved.reset();
  assert.equal(solved.snapshot().phase, 'ready');
  assert.equal(solved.snapshot().tick, 0);
  const second = await runToEnd(solved);
  assert.equal(second.phase, 'solved');
  assert.ok(Math.abs(second.position.x - first.position.x) < 0.02, 'repete após reset');
});
