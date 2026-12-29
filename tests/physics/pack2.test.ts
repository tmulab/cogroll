// Testes físicos do Pack 2 (120 Hz Rapier): verifica individualmente todas as 8
// novas peças + solução 10/10 determinística do desafio oficial pack2_001.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSceneSession } from '../../src/physics/scene.ts';
import { pack2Document, pack2Solution } from '../../src/levels/pack2-challenge.ts';
import { validateLevelFull } from '../../src/persistence/level.ts';
import { pack2Level } from '../../src/levels/pack2-challenge.ts';
import type { Piece, SceneDocument } from '../../src/domain/scene.ts';

function baseScene(fixedPieces: Piece[], goalId = 'goal'): SceneDocument {
  return {
    board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
    ball: { radius: 0.02, mass: 0.003 },
    fixedPieces,
    inventory: [],
    rules: { maxAnchorHeightSteps: 6, allowRotation: true, allowStacking: false, simulationLimitSeconds: 15 },
    goal: { pieceId: goalId, dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
}

const mk = (id: string, assetId: string, c: number, r: number, anchorHeightSteps = 0, yawQuarterTurns = 0, params: Record<string, unknown> = {}): Piece =>
  ({ id, assetId, cell: { c, r }, anchorHeightSteps, yawQuarterTurns, params });

test('P2-00: pack2_001 é válido pelo schema e validação semântica', () => {
  assert.deepEqual(validateLevelFull(pack2Level), { ok: true, errors: [] });
});

test('P2-01: conveyor_belt acelera a bola no sentido configurado (+X)', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('belt', 'conveyor_belt', 1, 3, 1, 0, { beltSpeed: 2.2 }),
    mk('straight', 'straight_track', 2, 3, 1, 0),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let maxX = 0;
    let maxSpeed = 0;
    for (let i = 0; i < 180; i++) {
      s.step();
      const snap = s.snapshot();
      maxX = Math.max(maxX, snap.position.x);
      maxSpeed = Math.max(maxSpeed, snap.speed);
    }
    assert.ok(maxX > 0.55, `conveyor deveria levar a bola além de x=0.55, obteve ${maxX.toFixed(3)}`);
    assert.ok(maxSpeed >= 1.5, `conveyor deveria acelerar a bola >=1.5 m/s, obteve ${maxSpeed.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-02: boost_pad dispara a bola em alta velocidade', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('boost', 'boost_pad', 1, 3, 1, 0, { boostSpeed: 3.0 }),
    mk('straight', 'straight_track', 2, 3, 1, 0),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let maxSpeed = 0;
    for (let i = 0; i < 140; i++) {
      s.step();
      maxSpeed = Math.max(maxSpeed, s.snapshot().speed);
    }
    assert.ok(maxSpeed >= 2.3, `boost_pad deveria atingir >=2.3 m/s, obteve ${maxSpeed.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-03: trampoline rebate a bola para o alto', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 2, 0),
    mk('tramp', 'trampoline', 1, 3, 1, 0, { bounceSpeed: 2.2, tiltDeg: 10 }),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let hit = false;
    let peakAfterHit = 0;
    for (let i = 0; i < 200; i++) {
      s.step();
      const snap = s.snapshot();
      const pulse = snap.mechanisms.pack2.find(m => m.pieceId === 'tramp')?.pulse ?? 0;
      if (pulse > 0) hit = true;
      if (hit) peakAfterHit = Math.max(peakAfterHit, snap.position.y);
    }
    assert.equal(hit, true, 'trampoline deveria acionar pulse');
    assert.ok(peakAfterHit > 0.20, `trampoline deveria elevar bola acima de y=0.20, obteve ${peakAfterHit.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-04: side_puncher desvia a bola perpendicularmente (+Z)', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('punch', 'side_puncher', 1, 3, 1, 0, { punchSpeed: 2.0 }),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let maxZ = 0.7;
    let hit = false;
    for (let i = 0; i < 180; i++) {
      s.step();
      const snap = s.snapshot();
      if ((snap.mechanisms.pack2.find(m => m.pieceId === 'punch')?.pulse ?? 0) > 0) hit = true;
      maxZ = Math.max(maxZ, snap.position.z);
    }
    assert.equal(hit, true, 'side_puncher deveria disparar');
    assert.ok(maxZ > 0.85, `side_puncher deveria empurrar a bola para +Z (>0.85), obteve ${maxZ.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-05: bumper_prism reflete +X -> +Z em 45°', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('bp', 'bumper_prism', 1, 3, 1, 0),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let maxZ = 0.7;
    for (let i = 0; i < 200; i++) {
      s.step();
      maxZ = Math.max(maxZ, s.snapshot().position.z);
    }
    assert.ok(maxZ > 0.82, `bumper_prism deveria desviar bola para +Z (>0.82), obteve ${maxZ.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-06: pinball_bumper repele a bola radialmente e aciona pulse', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('pb', 'pinball_bumper', 1, 3, 1, 0, { bumperSpeed: 2.2 }),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let hit = false;
    let maxSpeed = 0;
    for (let i = 0; i < 160; i++) {
      s.step();
      const snap = s.snapshot();
      if ((snap.mechanisms.pack2.find(m => m.pieceId === 'pb')?.pulse ?? 0) > 0) hit = true;
      if (hit) maxSpeed = Math.max(maxSpeed, snap.speed);
    }
    assert.equal(hit, true, 'pinball_bumper deveria acionar pulse');
    assert.ok(maxSpeed >= 1.5, `pinball_bumper deveria repelir com >=1.5 m/s, obteve ${maxSpeed.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-07: cross_track conduz a bola direto através do cruzamento em +X', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('x', 'cross_track', 1, 3, 1, 0),
    mk('s', 'straight_track', 2, 3, 1, 0),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let maxX = 0;
    for (let i = 0; i < 240; i++) {
      s.step();
      maxX = Math.max(maxX, s.snapshot().position.x);
    }
    assert.ok(maxX > 0.50, `cross_track deveria deixar a bola passar além de x=0.50, obteve ${maxX.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-08: jump_ramp eleva a trajetória da bola', async () => {
  const s = await createSceneSession(baseScene([
    mk('start', 'ball_start', 0, 3, 1, 0),
    mk('boost', 'boost_pad', 1, 3, 1, 0, { boostSpeed: 2.0 }),
    mk('jump', 'jump_ramp', 2, 3, 1, 0),
    mk('goal', 'goal', 6, 3, 0, 0),
  ]), []);
  try {
    s.run();
    let peakY = 0;
    for (let i = 0; i < 200; i++) {
      s.step();
      const snap = s.snapshot();
      if (snap.position.x > 0.45) peakY = Math.max(peakY, snap.position.y);
    }
    assert.ok(peakY > 0.145, `jump_ramp deveria elevar bola acima de y=0.145, obteve ${peakY.toFixed(3)}`);
  } finally { s.dispose(); }
});

test('P2-09: desafio oficial pack2_001 resolve 10/10 determinístico', async () => {
  const placed: Piece[] = pack2Solution.map((spec, i) => ({
    id: `sol_${i}`,
    assetId: spec.assetId,
    cell: spec.cell,
    anchorHeightSteps: spec.anchorHeightSteps,
    yawQuarterTurns: spec.yawQuarterTurns,
    params: { ...(spec.params ?? {}) },
  }));
  const ticks: number[] = [];
  for (let run = 0; run < 10; run++) {
    const s = await createSceneSession(pack2Document, placed);
    try {
      s.run();
      let maxX = 0;
      let maxY = 0;
      while (s.snapshot().phase === 'running') {
        s.step();
        const p = s.snapshot().position;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      const end = s.snapshot();
      assert.equal(end.phase, 'solved', `run ${run} falhou: phase=${end.phase} tick=${end.tick} pos=(${end.position.x.toFixed(3)},${end.position.y.toFixed(3)},${end.position.z.toFixed(3)}) maxX=${maxX.toFixed(3)} maxY=${maxY.toFixed(3)}`);
      ticks.push(end.tick);
    } finally { s.dispose(); }
  }
  assert.ok(ticks.every(t => t === ticks[0]), `não determinístico: ${ticks.join(',')}`);
});
