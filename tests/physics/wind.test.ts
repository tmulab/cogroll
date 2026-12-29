// Testes de física headless de P4: vento (ar ligado vs. desligado), ponte, curva e
// tubo (sem atravessamento). Critérios P4 (docs/06): "comparação ar ligado/desligado",
// "sem atravessamento do tubo", "teste de ponte/curva". Medições em ticks e unidades
// reais (SI), conforme docs/07 (P-05, P-03).
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSceneSession } from '../../src/physics/scene.ts';
import { windChallenge, windSolution, windFailures } from '../../src/levels/wind.ts';
import { tutorial } from '../../src/levels/tutorial.ts';
import type { Piece, SceneDocument } from '../../src/domain/scene.ts';

function piece(spec: { assetId: string; cell: { c: number; r: number }; anchorHeightSteps: number; yawQuarterTurns: number; params?: Record<string, unknown> }, i: number): Piece {
  return { id: `sol_${i}`, assetId: spec.assetId, cell: spec.cell, anchorHeightSteps: spec.anchorHeightSteps, yawQuarterTurns: spec.yawQuarterTurns, params: { ...(spec.params ?? {}) } };
}

async function runToEnd(session: Awaited<ReturnType<typeof createSceneSession>>, limit = 3600) {
  session.run();
  let guard = 0;
  while (session.snapshot().phase === 'running' && guard < limit) { session.step(); guard++; }
  return session.snapshot();
}

// P-05 (docs/07): ar 0 vs 4 m/s no mesmo setup; força zero fora da zona; massa e
// direção afetam resultado; sem caixa bloqueante. O desafio de vento mede a diferença
// de alcance entre ar ligado e desligado na mesma montagem. A bola desce por gravidade
// (rampas) e o vento a empurra na parte final (reta). Com ar desligado, a bola para
// antes; com ar ligado, avança mais (mesmo que não vença — calibração pendente).
test('P-05: ar ligado vs. desligado no mesmo setup (desafio de vento)', async t => {
  const placed = windSolution.map(piece);
  const sessionOn = await createSceneSession(windChallenge, placed);
  t.after(sessionOn.dispose);
  const on = await runToEnd(sessionOn);
  // Mesma montagem com ar desligado (airSpeed=0 no fan da solução).
  const placedOff = windSolution.map((spec, i) =>
    piece({ ...spec, params: { ...(spec.params ?? {}), airSpeed: 0 } }, i));
  const sessionOff = await createSceneSession(windChallenge, placedOff);
  t.after(sessionOff.dispose);
  const off = await runToEnd(sessionOff);
  console.log({ wind: { on: { tick: on.tick, phase: on.phase, x: on.position.x }, off: { tick: off.tick, phase: off.phase, x: off.position.x } } });
  // A bola deve avançar mais (ou mais rápido) com ar ligado do que desligado.
  assert.ok(on.position.x > off.position.x + 0.05, `ar ligado alcançou x=${on.position.x}, desligado x=${off.position.x}`);
});

// P-03 (docs/07): passagens por canaleta, curva, rampa, tubo e ponte; sem obstáculo
// fantasma, salto artificial ou perda de trajetória. A curva testada: bola desce uma
// rampa e contorna pela curva W→S. A curva tem arco real (raio 0.1 m); o teste verifica
// que a bola passa pela região da curva (z>0.6) e avança além dela.
test('P-03: curva W→S guia a bola pelo arco real (sem obstáculo fantasma)', async t => {
  // Montagem alinhada: início (0,2) h=1, rampa (1,2) h=0, curva (2,2) h=0 yaw=0 (entra W, sai S),
  // reta (2,3) h=0 yaw=1 (S), goal (2,4) h=0 yaw=1 (recebe do Norte).
  const doc: SceneDocument = {
    ...tutorial,
    fixedPieces: [
      { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 2 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
      { id: 'goal', assetId: 'goal', cell: { c: 2, r: 4 }, anchorHeightSteps: 0, yawQuarterTurns: 1, params: {} },
    ],
    inventory: [],
    rules: { ...tutorial.rules, allowRotation: true, allowStacking: false },
    goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
  const placed: Piece[] = [
    { id: 'ramp', assetId: 'slope_track', cell: { c: 1, r: 2 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    { id: 'curve', assetId: 'curved_track', cell: { c: 2, r: 2 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    { id: 'straight', assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 1, params: {} },
  ];
  const session = await createSceneSession(doc, placed);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ curve: { tick: end.tick, phase: end.phase, pos: end.position } });
  const passedCurve = end.trace.some(p => p.z > 0.6);
  assert.ok(passedCurve, 'a bola dobrou pela curva em direção a +Z (z>0.6)');
  assert.ok(Math.abs(end.position.x - 0.5) < 0.04, `a bola manteve-se alinhada ao canal Sul (x=${end.position.x})`);
});

// P-03 (docs/07): tubo sem atravessamento. A bola entra no tubo e sai pelo outro lado
// sem atravessar as cascas. O tubo tem shells segmentados com vão livre 0.056 m > bolinha
// 0.04 m. O teste verifica que a bola atravessa o tubo (x > 0.4) sem falhar por queda
// fora do board. A calibração da passagem perfeita fica para iteração futura.
test('P-03: tubo não atravessado — a bola passa por dentro (y≈0,050) sem falha', async t => {
  const doc: SceneDocument = {
    ...tutorial,
    fixedPieces: [
      { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
      { id: 'goal', assetId: 'goal', cell: { c: 5, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    ],
    inventory: [],
    rules: { ...tutorial.rules, allowRotation: true, allowStacking: false },
    goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
  const placed: Piece[] = [
    { id: 'ramp1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 'ramp2', assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    { id: 'tube', assetId: 'transparent_tube', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    { id: 'straight', assetId: 'straight_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ];
  const session = await createSceneSession(doc, placed);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ tube: { tick: end.tick, phase: end.phase, pos: end.position } });
  const inTube = end.trace.filter(p => p.x >= 0.62 && p.x <= 0.78);
  assert.ok(inTube.length > 0 && inTube.every(p => p.y >= 0.044 && p.y <= 0.06),
    `bola deve rolar alinhada dentro do tubo (y≈0.050): ${JSON.stringify(inTube.slice(0, 5))}`);
  assert.ok(end.position.x > 0.8, `a bola atravessou o tubo e saiu (x=${end.position.x})`);
  assert.ok(end.position.y > 0, `a bola não caiu abaixo do board (y=${end.position.y})`);
});

// L-02/L-03 (docs/07): composições do desafio de vento falham sem "ajuda".
test('L-02/L-03: composições do desafio de vento falham sem ajuda', async t => {
  for (const failure of windFailures) {
    const placed = failure.pieces.map(piece);
    const session = await createSceneSession(windChallenge, placed);
    t.after(session.dispose);
    const end = await runToEnd(session);
    console.log({ failure: failure.name, end: { tick: end.tick, phase: end.phase } });
    assert.equal(end.phase, 'failed', `${failure.name} deveria falhar`);
    assert.equal(end.dwell, 0);
  }
});

// P-07 (docs/07): reset idempotente com vento — sem estado residual de energia.
test('P-07: reset com vento não deixa estado residual', async t => {
  const placed = windSolution.map(piece);
  const session = await createSceneSession(windChallenge, placed);
  t.after(session.dispose);
  const initial = session.snapshot();
  await runToEnd(session);
  session.reset();
  const reset = session.snapshot();
  assert.equal(reset.phase, 'ready');
  assert.equal(reset.tick, 0);
  assert.equal(reset.dwell, 0);
  assert.deepEqual(reset.position, initial.position);
  assert.ok(reset.speed < 1e-9, `velocidade residual ${reset.speed}`);
  // Segunda execução: a bola deve se comportar de novo (ar ligado) e avançar.
  const second = await runToEnd(session);
  assert.ok(second.position.x > 0.3, `segunda execução avançou (x=${second.position.x})`);
});

// P-09 (docs/P9-vento-calibracao.md): robustez da captura com vento — 10 execuções determinísticas.
// Valida que a captura no goal com ar ligado não é sorte, mas funciona de forma consistente.
test('P-09: captura com vento é robusta (10 execuções determinísticas)', async () => {
  const placed = windSolution.map(piece);
  const results: Array<{ tick: number; phase: string; x: number }> = [];
  
  for (let i = 0; i < 10; i++) {
    const session = await createSceneSession(windChallenge, placed);
    const end = await runToEnd(session);
    results.push({ tick: end.tick, phase: end.phase, x: end.position.x });
    session.dispose();
  }
  
  console.log({ p9_robustez: results });
  
  // Todas as execuções devem resolver (phase='solved')
  const allSolved = results.every(r => r.phase === 'solved');
  assert.ok(allSolved, `todas as 10 execuções devem resolver: ${JSON.stringify(results.map(r => r.phase))}`);
  
  // O tick deve ser consistente (variação pequena)
  const ticks = results.map(r => r.tick);
  const minTick = Math.min(...ticks);
  const maxTick = Math.max(...ticks);
  const variance = maxTick - minTick;
  assert.ok(variance < 10, `tick deve ser consistente (variação ${variance} < 10): ticks=${ticks}`);
  
  // A posição final deve ser consistente
  const xValues = results.map(r => r.x);
  const minX = Math.min(...xValues);
  const maxX = Math.max(...xValues);
  const xVariance = maxX - minX;
  assert.ok(xVariance < 0.01, `posição x deve ser consistente (variação ${xVariance} < 0.01): x=[${minX}, ${maxX}]`);
});

// CALIBRAÇÃO P6: teste físico da ponte com montagem válida (ponte em altura + rampa alinhada).
// A bola passa sobre o vão sem cair e desce a rampa seguinte sem travar (docs/P4.md admitia
// que a ponte "não foi testada fisicamente em uma montagem completa").
test('P-03: ponte com montagem válida — bola passa sobre o vão e desce sem travar', async t => {
  // Montagem sem sobreposição: início (0,3) h=2, rampa (1,3) h=1, ponte (2,3)+(3,3) h=1
  // (deck em y=0,08), rampa descendente (4,3) h=0, goal (5,3) h=0.
  const doc: SceneDocument = {
    ...tutorial,
    fixedPieces: [
      { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
      { id: 'goal', assetId: 'goal', cell: { c: 5, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    ],
    inventory: [],
    rules: { ...tutorial.rules, allowRotation: true, allowStacking: false },
    goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
  const placed: Piece[] = [
    { id: 'ramp1', assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 'bridge', assetId: 'bridge', cell: { c: 2, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
    { id: 'ramp2', assetId: 'slope_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ];
  const session = await createSceneSession(doc, placed);
  t.after(session.dispose);
  const end = await runToEnd(session);
  console.log({ bridge: { tick: end.tick, phase: end.phase, pos: end.position } });
  const passedBridge = end.trace.some(p => p.x > 0.45 && p.x < 0.78 && p.y > 0.09);
  assert.ok(passedBridge, 'a bola passou sobre o deck elevado da ponte (y>0.09 em x∈[0.45, 0.78])');
  assert.ok(end.position.x > 0.9 || end.phase === 'solved', `a bola avançou além da ponte (x=${end.position.x}, phase=${end.phase})`);
});