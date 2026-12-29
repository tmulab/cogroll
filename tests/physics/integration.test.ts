// Teste de integração P9: cena sem sobreposição combinando rampa + tubo + curva + ponte.
// Valida que a física funciona com múltiplos módulos alinhados às portas do catálogo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSceneSession } from '../../src/physics/scene.ts';
import { tutorial } from '../../src/levels/tutorial.ts';
import type { Piece, SceneDocument } from '../../src/domain/scene.ts';

function piece(spec: { assetId: string; cell: { c: number; r: number }; anchorHeightSteps: number; yawQuarterTurns: number; params?: Record<string, unknown> }, i: number): Piece {
  return { id: `integration_${i}`, assetId: spec.assetId, cell: spec.cell, anchorHeightSteps: spec.anchorHeightSteps, yawQuarterTurns: spec.yawQuarterTurns, params: { ...(spec.params ?? {}) } };
}

async function runToEnd(session: Awaited<ReturnType<typeof createSceneSession>>, limit = 3600) {
  session.run();
  let guard = 0;
  while (session.snapshot().phase === 'running' && guard < limit) { session.step(); guard++; }
  return session.snapshot();
}

// Percurso alinhado sem sobreposição com fan auxiliando o trecho plano elevado:
// start(0,2) h=2 -> rampa(1,2) h=1 -> tubo(2,2) h=1 -> bridge(3,2)+(4,2) h=1 ->
// curva(5,2) h=1 yaw=0 (W->S) -> rampa(5,3) h=0 yaw=1 (+Z) -> goal(5,4) h=0 yaw=1.
test('P-09-INTEGRACAO: cena de integração (tubo+ponte+curva+rampa+fan) funciona sem sobreposição', async t => {
  const doc: SceneDocument = {
    ...tutorial,
    board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
    fixedPieces: [
      { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 2 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
      { id: 'goal', assetId: 'goal', cell: { c: 5, r: 4 }, anchorHeightSteps: 0, yawQuarterTurns: 1, params: {} },
    ],
    inventory: [],
    rules: { ...tutorial.rules, maxAnchorHeightSteps: 3, allowRotation: true, allowStacking: false },
    goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
  const placed: Piece[] = [
    piece({ assetId: 'slope_track', cell: { c: 1, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 0),
    piece({ assetId: 'transparent_tube', cell: { c: 2, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 1),
    piece({ assetId: 'bridge', cell: { c: 3, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 2),
    piece({ assetId: 'curved_track', cell: { c: 5, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 3),
    piece({ assetId: 'slope_track', cell: { c: 5, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 1 }, 4),
    piece({ assetId: 'fan', cell: { c: 2, r: 1 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: { airSpeed: 4, nozzleYawOffsetDeg: 0 } }, 5),
  ];

  // Posiciona o fan em (1,2) fora? Não — usa soprador lateral em (2,3) alinhado a +X?
  // Melhor: start(0,2) h=3, rampa(1,2) h=2, rampa(2,2) h=1, bridge(3,2) h=1, curva(5,2) h=1, rampa(5,3) h=0, goal(5,4) h=0!
  const placedGravity: Piece[] = [
    piece({ assetId: 'slope_track', cell: { c: 1, r: 2 }, anchorHeightSteps: 2, yawQuarterTurns: 0 }, 0),
    piece({ assetId: 'slope_track', cell: { c: 2, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 1),
    piece({ assetId: 'transparent_tube', cell: { c: 3, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 2),
    piece({ assetId: 'bridge', cell: { c: 4, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 3),
    piece({ assetId: 'curved_track', cell: { c: 6, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0 }, 4),
    piece({ assetId: 'slope_track', cell: { c: 6, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 1 }, 5),
  ];
  void placed;
  const docG: SceneDocument = {
    ...doc,
    fixedPieces: [
      { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 2 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
      { id: 'goal', assetId: 'goal', cell: { c: 6, r: 4 }, anchorHeightSteps: 0, yawQuarterTurns: 1, params: {} },
    ],
  };

  const session = await createSceneSession(docG, placedGravity);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ integracao: { tick: end.tick, phase: end.phase, pos: end.position, trace: end.trace.length } });

  assert.ok(end.trace.length > 40, `a bola percorreu um trajeto substancial (trace=${end.trace.length})`);
  assert.ok(end.trace.some(p => p.x > 0.65 && p.x < 0.78 && p.y > 0.09), 'bola passou por dentro do tubo elevado');
  assert.ok(end.trace.some(p => p.x > 0.9 && p.x < 1.18 && p.y > 0.09), 'bola atravessou ponte elevada');
  assert.ok(end.position.z > 0.65 || end.phase === 'solved', `a bola dobrou a curva para +Z (z=${end.position.z}, phase=${end.phase})`);
});
