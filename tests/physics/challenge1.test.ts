// Teste da solução do nível 001 (fixtures de QA) — mola dinâmica, funil e desafio 1.
// Critérios P3b (docs/06): física real da mola (placa/junta/trava), transferência de energia
// medida, captura no funil calibrada, fixture vence repetidamente, composições falham sem ajuda.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createSceneSession } from '../../src/physics/scene.ts';
import {
  challenge1Document, challenge1Solution, challenge1Failures, challenge1Analytical,
} from '../../src/levels/challenge1.ts';
import { springEnergy, springForce, launchSpeed } from '../../src/mechanisms/spring.ts';
import type { Piece } from '../../src/domain/scene.ts';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));

function piece(spec: (typeof challenge1Solution)[number], i: number): Piece {
  return {
    id: `sol_${i}`, assetId: spec.assetId, cell: spec.cell,
    anchorHeightSteps: spec.anchorHeightSteps, yawQuarterTurns: spec.yawQuarterTurns,
    params: { ...(spec.params ?? {}) },
  };
}

async function runToEnd(session: Awaited<ReturnType<typeof createSceneSession>>, limit = 3600) {
  session.run();
  let guard = 0;
  while (session.snapshot().phase === 'running' && guard < limit) { session.step(); guard++; }
  return session.snapshot();
}

test('U-04: mola ideal k=20, x=0,025 → U=0,00625 J e v≈1,77 m/s (eta=0,75)', () => {
  const u = springEnergy(20, 0.025);
  assert.ok(Math.abs(u - 0.00625) < 1e-12, `U=${u}`);
  const F = springForce(20, 0.025);
  assert.ok(Math.abs(F - 0.5) < 1e-12, `F=${F}`);
  const v = launchSpeed(20, 0.025, 0.75, 0.003);
  assert.ok(Math.abs(v - 1.7677669529663689) < 1e-9, `v=${v}`);
  // Monotonicidade energética: compressão maior ⇒ mais energia e mais velocidade
  assert.ok(springEnergy(20, 0.03) > u && springEnergy(20, 0.04) > springEnergy(20, 0.03));
  assert.ok(launchSpeed(20, 0.04, 0.75, 0.003) > v);
  // Verificação analítica registrada na fixture (docs/04 §4)
  assert.ok(Math.abs(challenge1Analytical.springEnergyJ - 0.00625) < 1e-12);
  assert.ok(Math.abs(challenge1Analytical.launchSpeedMps - 1.7677669529663689) < 1e-9);
});

test('P-04: variação de compressão muda o alcance medido no mundo', async t => {
  // Mede o alcance do voo parabólico (máximo x enquanto a bola está no ar, y>0.03).
  // O alcance é propriedade da trajetória de salto, não da captura no funil.
  // CALIBRAÇÃO P6: berço movido para célula 2; lançamento VERIFIED para compressões 0.01 e 0.025.
  const noFunnel = { ...challenge1Document, fixedPieces: challenge1Document.fixedPieces.filter(p => p.assetId !== 'funnel') };
  const results: Array<{ compression: number; flightX: number; launched: boolean }> = [];
  for (const compression of [0.01, 0.025, 0.04]) {
    const placed = challenge1Solution.map((spec, i) =>
      piece({ ...spec, params: { ...(spec.params ?? {}), compression } }, i));
    const session = await createSceneSession(noFunnel, placed);
    t.after(session.dispose);
    session.run();
    let flightX = 0;
    let guard = 0;
    while (session.snapshot().phase === 'running' && guard < 3600) {
      session.step();
      guard++;
      const s = session.snapshot();
      // Mede apenas o voo (bola no ar, y>0.03), não o rolamento no chão
      if (s.launched && s.position.y > 0.03) flightX = Math.max(flightX, s.position.x);
    }
    const end = session.snapshot();
    results.push({ compression, flightX, launched: end.launched });
    console.log({ compression, flightX, launched: end.launched, tick: end.tick });
  }
  const [low, nominal, high] = results;
  assert.ok(low.launched && nominal.launched && high.launched, 'todas as compressões devem lançar');
  assert.ok(low.flightX < nominal.flightX && nominal.flightX < high.flightX,
    `alcance estritamente crescente esperado: ${low.flightX} < ${nominal.flightX} < ${high.flightX}`);
});

test('L-01: fixture calibrada (nível 001) — lançamento e captura determinística (10x)', async t => {
  const fixture = read('levels/level_001_fixture_draft.json');
  assert.equal(fixture.levelId, 'level_001');
  const level = read('levels/level_001_draft.json');
  assert.equal(challenge1Document.fixedPieces.length, level.fixedPieces.length);
  const placed = challenge1Solution.map((spec, i) => piece(spec, i));
  const ticks: number[] = [];
  for (let run = 0; run < 10; run++) {
    const session = await createSceneSession(challenge1Document, placed);
    t.after(session.dispose);
    const end = await runToEnd(session);
    if (run === 0) {
      console.log({ end: { tick: end.tick, phase: end.phase, dwell: end.dwell, position: end.position, launched: end.launched, launchEvent: end.launchEvent } });
    }
    assert.ok(end.launched, `run ${run}: lançamento deve ocorrer`);
    assert.ok(end.launchEvent, `run ${run}: launchEvent deve estar registrado`);
    assert.ok(end.launchEvent.speed >= 1.3 && end.launchEvent.speed <= 2.2,
      `run ${run}: velocidade fora da faixa física (${end.launchEvent.speed})`);
    assert.equal(end.phase, 'solved', `run ${run}: fixture deve vencer`);
    assert.ok(end.dwell >= 60, `run ${run}: dwell esperado >= 60 (${end.dwell})`);
    assert.ok(end.trace.length > 0, `run ${run}: trajetória registrada`);
    ticks.push(end.tick);
  }
  assert.ok(ticks.every(tk => tk === ticks[0]), `determinismo esperado nos 10 ticks: ${ticks.join(', ')}`);
});

test('L-02/L-03: duas composições falham sem ajuda', async t => {
  for (const failure of challenge1Failures) {
    const placed = failure.pieces.map((spec, i) => piece(spec, i));
    const session = await createSceneSession(challenge1Document, placed);
    t.after(session.dispose);
    const end = await runToEnd(session);
    console.log({ failure: failure.name, end: { tick: end.tick, phase: end.phase, launched: end.launched } });
    assert.equal(end.phase, 'failed', `${failure.name} deveria falhar`);
    assert.equal(end.dwell, 0);
  }
});

test('P-07: reset elimina energia residual (mola recarregada)', async t => {
  const placed = challenge1Solution.map((spec, i) => piece(spec, i));
  const session = await createSceneSession(challenge1Document, placed);
  t.after(session.dispose);
  const initial = session.snapshot();
  const first = await runToEnd(session);
  assert.equal(first.phase, 'solved', 'primeira execução deve vencer');
  session.reset();
  const reset = session.snapshot();
  assert.equal(reset.phase, 'ready');
  assert.equal(reset.tick, 0);
  assert.equal(reset.dwell, 0);
  assert.deepEqual(reset.position, initial.position);
  assert.ok(reset.speed < 1e-9, `velocidade residual ${reset.speed}`);
  assert.equal(reset.launched, false, 'mola recarregada após reset');
  const second = await runToEnd(session);
  assert.equal(second.phase, 'solved', 'segunda execução após reset deve vencer');
  assert.equal(second.tick, first.tick, 'execução após reset deve ser determinística');
});

test('P-04b: mola percorre idle -> cocking (recuo) -> firing (empurrão) -> launched e reseta', async t => {
  const placed = challenge1Solution.map((spec, i) => piece(spec, i));
  const session = await createSceneSession(challenge1Document, placed);
  t.after(session.dispose);
  assert.equal(session.snapshot().mechanisms.spring?.phase, 'idle');
  assert.equal(session.snapshot().mechanisms.spring?.stroke, 0);
  session.run();
  const seen = new Set<string>();
  let minStroke = 0;
  let maxStroke = 0;
  for (let i = 0; i < 600 && session.snapshot().phase === 'running'; i++) {
    session.step();
    const sp = session.snapshot().mechanisms.spring;
    if (sp) {
      seen.add(sp.phase);
      minStroke = Math.min(minStroke, sp.stroke);
      maxStroke = Math.max(maxStroke, sp.stroke);
    }
  }
  assert.ok(seen.has('idle') && seen.has('cocking') && seen.has('firing') && seen.has('launched'),
    `fases esperadas ausentes: ${[...seen].join(', ')}`);
  assert.ok(minStroke < -0.02, `recuo insuficiente: minStroke=${minStroke}`);
  assert.ok(maxStroke > 0.005, `empurrão insuficiente: maxStroke=${maxStroke}`);
  session.reset();
  const after = session.snapshot().mechanisms.spring;
  assert.equal(after?.phase, 'idle');
  assert.equal(after?.stroke, 0);
  assert.equal(after?.latchOpen, 0);
});
