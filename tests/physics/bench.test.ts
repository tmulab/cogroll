import assert from 'node:assert/strict';
import test from 'node:test';
import { mass, mid, radius, spawn } from '../../src/domain/bench.ts';
import { createSession, nextDwell, type Snapshot } from '../../src/physics/session.ts';

function energy({ speed, spin, position }: Snapshot) {
  return mass * (9.81 * position.y + speed ** 2 / 2 + (radius * spin) ** 2 / 5);
}

test('P-02/P-06: queda, rolamento, bacia e 60 ticks lentos consecutivos', async t => {
  const session = await createSession();
  t.after(session.dispose);
  const initial = session.snapshot();
  session.run();
  const trace: Snapshot[] = [];
  do {
    session.step();
    trace.push(session.snapshot());
  } while (trace.at(-1)!.phase === 'running' && trace.length < 3600);
  const end = trace.at(-1)!;
  const slope = trace.find(({ position: p }) => p.x > 0.55)!;
  const floor = trace.find(({ position: p }) => p.x > 0.8)!;
  const peak = Math.max(...trace.map(energy));
  console.log({ slope, floor, end, peakJ: peak, startJ: energy(initial) });
  assert.ok(trace[3].position.y < spawn.y && trace[3].speed > 0);
  assert.ok(slope.position.y < initial.position.y && slope.spin > 10 && slope.speed > 0.4);
  assert.ok(Math.abs(slope.speed - slope.spin * radius) < 0.05);
  assert.ok(Math.abs(floor.position.y - 0.05) < 0.002);
  assert.ok(peak <= energy(initial) + mass * 9.81 * 0.002);
  for (const { position: p } of trace) {
    const surface = p.x < 0.6 ? 0.08 - (p.x - 0.4) / 4 : p.x < 1 ? 0.03 : 0.006;
    assert.ok(p.y >= surface + radius - 0.002, `Contato em ${p.x}, ${p.y}`);
  }
  assert.equal(end.phase, 'solved');
  assert.equal(end.dwell, 60);
  assert.ok(end.position.y < floor.position.y - 0.02);
  for (const [i, step] of trace.slice(-60).entries()) {
    assert.equal(step.dwell, i + 1);
    assert.ok(step.position.x > 1 && step.position.x < 1.19 && step.speed < 0.1);
  }
});

test('P-06: contato breve, limite de velocidade e saída interrompem permanência', () => {
  const center = { x: 1.1, y: 0.035, z: mid };
  assert.equal(nextDwell(59, center, 0.1), 0);
  assert.equal(nextDwell(59, center, 2), 0);
  assert.equal(nextDwell(59, { ...center, y: 0.05 }, 0), 0);
  assert.equal(nextDwell(0, center, 0), 1);
});

test('P-07: pausar, reiniciar, repetir captura e reiniciar novamente', async t => {
  const session = await createSession();
  t.after(session.dispose);
  const initial = session.snapshot();
  session.run();
  for (let tick = 0; tick < 30; ++tick) session.step();
  session.pause();
  const paused = session.snapshot();
  assert.equal(paused.phase, 'paused');
  session.step();
  assert.deepEqual(session.snapshot(), paused);
  session.reset();
  function replay() {
    assert.deepEqual(session.snapshot(), initial);
    session.run();
    for (let tick = 0; tick < 3600 && session.snapshot().phase === 'running'; tick++) session.step();
    const end = session.snapshot();
    assert.equal(end.phase, 'solved');
    session.reset();
    assert.deepEqual(session.snapshot(), initial);
    return end;
  }
  assert.deepEqual(replay(), replay());
});

test('P-07: queda no piso fora da rampa não vence; reset após falha', async t => {
  const session = await createSession({ ...spawn, z: 0.3 });
  t.after(session.dispose);
  const initial = session.snapshot();
  session.run();
  for (let i = 0; i < 3600; i++) session.step();
  const end = session.snapshot();
  console.log({ negative: end });
  assert.equal(end.phase, 'failed');
  assert.equal(end.dwell, 0);
  assert.ok(Math.abs(end.position.y - radius) < 0.002 && end.speed < 0.01);
  session.reset();
  assert.deepEqual(session.snapshot(), initial);
});
