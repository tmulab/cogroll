// Testes unitários de P4: força regional do vento, limites do blower, geometria da
// curva, portas do bridge/tube e catálogo. Critérios P4 (docs/06): "força apenas na
// região definida" e portas/footprint corretos. Sem física (apenas funções puras).
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG, PLACEABLE_IDS } from '../../src/domain/catalog.ts';
import {
  airVelocityAt, dragForce, fanParams, jetDirection, nozzleWorld,
  windForceOnBall, AIR_SPEED_RANGE, NOZZLE_RADIUS, NOZZLE_LENGTH, DEFAULT_AIR_SPEED,
} from '../../src/mechanisms/wind.ts';
import { bridgeDeck, curveChannel, tubeShells } from '../../src/domain/p4-geometry.ts';
import { localBoxes } from '../../src/domain/geometry.ts';

// U-05 (docs/07): esfera em repouso + 4 m/s, área πr² e rho/Cd nominais → força ≈0,00567 N.
test('U-05: arrasto ideal de esfera em repouso com ar a 4 m/s', () => {
  const vAir = { x: 4, y: 0, z: 0 };
  const vBall = { x: 0, y: 0, z: 0 };
  const f = dragForce(vAir, vBall);
  // docs/04 §5: F = 0.5 * rho * Cd * A * |v_air - v_ball| * (v_air - v_ball)
  // A = πr² = π * 0.02² = π * 0.0004
  // |v_air - v_ball| = 4
  // F = 0.5 * 1.2 * 0.47 * (π * 0.0004) * 4 * 4
  const area = Math.PI * 0.02 * 0.02;
  const rel = 4;
  const expected = 0.5 * 1.2 * 0.47 * area * rel * rel;
  assert.ok(Math.abs(f.x - expected) < 1e-9, `fx=${f.x} esperado=${expected}`);
  assert.ok(Math.abs(f.y) < 1e-12 && Math.abs(f.z) < 1e-12);
  // Sem movimento relativo → força zero.
  const zero = dragForce(vAir, vAir);
  assert.ok(Math.abs(zero.x) < 1e-12);
});

test('U-05: campo de vento é zero fora da região de atuação', () => {
  const origin = { x: 0, y: 0, z: 0 };
  const dir = { x: 1, y: 0, z: 0 };
  const speed = 4;
  // Dentro: ao longo do eixo, a 0.05 m, dentro do raio (decaimento mínimo).
  const inside = airVelocityAt({ x: 0.05, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(inside.x > speed * 0.9, `x=${inside.x} próximo do bocal`);
  // Fora: antes do bocal (along < 0).
  const before = airVelocityAt({ x: -0.1, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(Math.abs(before.x) < 1e-12);
  // Fora: além do comprimento do jato.
  const beyond = airVelocityAt({ x: NOZZLE_LENGTH + 0.01, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(Math.abs(beyond.x) < 1e-12);
  // Fora: perpendicular acima do raio.
  const radial = airVelocityAt({ x: 0.1, y: 0, z: NOZZLE_RADIUS + 0.001 }, origin, dir, speed);
  assert.ok(Math.abs(radial.x) < 1e-12);
  // Fora: dentro do comprimento mas na borda radial (dentro do raio).
  const edge = airVelocityAt({ x: 0.05, y: 0, z: NOZZLE_RADIUS - 0.001 }, origin, dir, speed);
  assert.ok(Math.abs(edge.x) > 0);
  // Decaimento: ao fim do comprimento a intensidade vale (1 - JET_DECAY) da do bocal.
  const end = airVelocityAt({ x: NOZZLE_LENGTH - 1e-6, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(end.x < speed && end.x > speed * 0.5 - 0.01, `falloff=${end.x}`);
});

test('U-05: força do vento é zero fora da região (bola na canaleta fora do jato)', () => {
  const origin = { x: 0.5, y: 0.05, z: 0.5 };
  const dir = { x: 1, y: 0, z: 0 };
  const speed = 4;
  // Bola a 0.2 m perpendicular do eixo do jato (fora do raio 0.07 m).
  const far = windForceOnBall({ x: 0.6, y: 0.05, z: 0.7 }, { x: 0, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(Math.abs(far.x) < 1e-12 && Math.abs(far.z) < 1e-12);
  // Bola no eixo do jato (dentro): força > 0.
  const near = windForceOnBall({ x: 0.6, y: 0.05, z: 0.5 }, { x: 0, y: 0, z: 0 }, origin, dir, speed);
  assert.ok(Math.abs(near.x) > 0);
});

test('U-05: limites do blower (airSpeed 0–8 m/s; offset ±45°)', () => {
  assert.deepEqual(AIR_SPEED_RANGE, [0, 8]);
  assert.equal(DEFAULT_AIR_SPEED, 4);
  const piece = { params: {} };
  const p = fanParams(piece);
  assert.equal(p.airSpeed, 4);
  assert.equal(p.nozzleYawOffsetDeg, 0);
  const withLocks = fanParams({ params: { airSpeed: 2 } }, { airSpeed: 6, nozzleYawOffsetDeg: 30 });
  assert.equal(withLocks.airSpeed, 2);
  assert.equal(withLocks.nozzleYawOffsetDeg, 30);
  const invalid = fanParams({ params: { airSpeed: 'x', nozzleYawOffsetDeg: null } });
  assert.equal(invalid.airSpeed, 4);
  assert.equal(invalid.nozzleYawOffsetDeg, 0);
  // Direção do jato: yaw 0 → +X; yaw 1 → +Z; offset 45° → diagonal.
  const d0 = jetDirection(0, 0);
  assert.ok(Math.abs(d0.x - 1) < 1e-9 && Math.abs(d0.z) < 1e-9);
  const d1 = jetDirection(1, 0);
  assert.ok(Math.abs(d1.x) < 1e-9 && Math.abs(d1.z - 1) < 1e-9);
  const d45 = jetDirection(0, 45);
  assert.ok(Math.abs(d45.x - Math.SQRT1_2) < 1e-9 && Math.abs(d45.z - Math.SQRT1_2) < 1e-9);
});

test('U-01: nozzleWorld aplica yaw e altura de ancoragem ao marcador do soprador', () => {
  const piece = { cell: { c: 2, r: 2 }, anchorHeightSteps: 0, yawQuarterTurns: 0 };
  const origin = nozzleWorld(piece, 0.2, 0.05, (x, z) => [x, z]);
  assert.ok(Math.abs(origin.x - 0.54) < 1e-9); // 0.4 + 0.04 (célula 2: x=0.5)
  assert.ok(Math.abs(origin.z - 0.5) < 1e-9); // célula 2: z=0.5
  assert.ok(Math.abs(origin.y - 0.05) < 1e-9);
  // Com yaw 1 (+X→+Z): offset local (0.04, 0.05, 0) → mundo (0, 0.05, 0.04) relativo.
  const pieceYaw1 = { cell: { c: 2, r: 2 }, anchorHeightSteps: 0, yawQuarterTurns: 1 };
  const o1 = nozzleWorld(pieceYaw1, 0.2, 0.05, (x, z) => [-z, x]);
  assert.ok(Math.abs(o1.x - 0.5) < 1e-9);
  assert.ok(Math.abs(o1.z - 0.54) < 1e-9);
});

test('U-02: bridge tem footprint de 2 células e portas W→E', () => {
  const bridge = CATALOG.bridge;
  assert.equal(bridge.footprint.length, 2);
  assert.deepEqual(bridge.footprint, [[0, 0], [1, 0]]);
  const inW = bridge.ports.find(p => p.name === 'port_in_w');
  const outE = bridge.ports.find(p => p.name === 'port_out_e');
  assert.ok(inW && inW.kind === 'in');
  assert.ok(outE && outE.kind === 'out');
  assert.deepEqual(inW.direction, [-1, 0, 0]);
  assert.deepEqual(outE.direction, [1, 0, 0]);
  assert.ok(Math.abs(outE.localCenterline[0] - 0.3) < 1e-9); // saída a 0.3 m (2 células)
  assert.equal(bridge.placeable, true);
  assert.ok(PLACEABLE_IDS.includes('bridge'));
});

test('U-02: transparent_tube tem footprint de 1 célula e portas W→E', () => {
  const tube = CATALOG.transparent_tube;
  assert.deepEqual(tube.footprint, [[0, 0]]);
  assert.equal(tube.ports.length, 2);
  assert.deepEqual(tube.ports.find(p => p.name === 'port_in_w')!.direction, [-1, 0, 0]);
  assert.deepEqual(tube.ports.find(p => p.name === 'port_out_e')!.direction, [1, 0, 0]);
  assert.equal(tube.placeable, true);
  assert.ok(PLACEABLE_IDS.includes('transparent_tube'));
});

test('U-02: fan tem footprint de 1 célula, sem portas e é placável', () => {
  const fan = CATALOG.fan;
  assert.deepEqual(fan.footprint, [[0, 0]]);
  assert.equal(fan.ports.length, 0);
  assert.equal(fan.placeable, true);
  assert.ok(PLACEABLE_IDS.includes('fan'));
});

test('U-02: geometria da curva tem arco real (múltiplos segmentos, não uma caixa reta)', () => {
  const boxes = curveChannel();
  // 12 segmentos × 3 caixas (piso + 2 guardas) = 36 caixas.
  assert.equal(boxes.length, 36);
  // Todas as caixas do piso têm inclinação não nula (arco real).
  const floors = boxes.filter((_, i) => i % 3 === 0);
  const tilted = floors.filter(b => Math.abs(b.tilt) > 1e-6);
  assert.equal(tilted.length, floors.length, 'todos os segmentos do piso têm inclinação');
  // O arco começa em (-0.1, 0) e termina em (0, 0.1) no plano local.
  const first = floors[0];
  const last = floors[floors.length - 1];
  // Primeiro segmento: centro perto de (-0.0966, -0.0039)... aprox (-0.1, 0).
  assert.ok(first.pos[0] > -0.12 && first.pos[0] < -0.06, `x0=${first.pos[0]}`);
  assert.ok(first.pos[2] > -0.06 && first.pos[2] < 0.02, `z0=${first.pos[2]}`);
  // Último segmento: centro perto de (0, 0.1).
  assert.ok(last.pos[0] > -0.04 && last.pos[0] < 0.04, `xn=${last.pos[0]}`);
  assert.ok(last.pos[2] > 0.06 && last.pos[2] < 0.14, `zn=${last.pos[2]}`);
});

test('U-02: geometria do tubo tem shells segmentados com vão livre > bolinha', () => {
  const boxes = tubeShells();
  assert.ok(boxes.length >= 8, `segmentos=${boxes.length}`);
  // Vão livre interno: casca superior a +0.032 (inner+wall=0.028+0.004), inferior a -0.032.
  const up = boxes.find(b => b.pos[1] > 0.02 && b.half[1] < 0.005);
  const down = boxes.find(b => b.pos[1] < -0.02 && b.half[1] < 0.005);
  assert.ok(up && down);
  const gap = up.pos[1] - up.half[1] - (down.pos[1] + down.half[1]);
  assert.ok(gap > 0.04, `vão=${gap} > diâmetro da bolinha 0.04`);
  // Sem cilindro sólido atravessando: nenhuma caixa central cobre o vão em y E z.
  // As cascas laterais (pos[1]=0) têm half[1] grande, mas isso é esperado (proteção lateral).
  // O critério correto: nenhuma caixa tem pos[1]≈0 E half[1] grande E half[2] grande (bloco central).
  const blocking = boxes.filter(b => 
    Math.abs(b.pos[1]) < 0.001 && b.half[1] > 0.02 && b.half[2] > 0.02
  );
  assert.equal(blocking.length, 0, 'nenhuma caixa sólida central atravessa o trajeto');
});

test('U-02: geometria da ponte cobre 2 células (0.6 m) com piso e guardas', () => {
  const boxes = bridgeDeck();
  assert.equal(boxes.length, 3); // piso + 2 guardas
  const floor = boxes[0];
  assert.ok(Math.abs(floor.half[0] - 0.3) < 1e-9, 'meio-comprimento 0.3 m (2 células)');
  assert.ok(Math.abs(floor.pos[1] - (0.03 - 0.015 / 2)) < 1e-9, 'topo do piso em y=0.03');
});

test('catálogo P4: localBoxes retorna geometria para bridge, tube, curva e fan', () => {
  assert.ok(localBoxes('bridge').length > 0);
  assert.ok(localBoxes('transparent_tube').length > 0);
  assert.ok(localBoxes('curved_track').length > 0);
  assert.deepEqual(localBoxes('fan'), []); // o fan não tem colisores (campo é forçado)
  // Curva não é mais caixa reta: tem mais caixas que uma reta (3).
  assert.ok(localBoxes('curved_track').length > 3);
});