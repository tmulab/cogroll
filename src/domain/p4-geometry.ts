// Geometria graybox das peças de P4: ponte (deck exato em 2 células [-0,10, +0,30]),
// tubo segmentado centrado em y=0,050 (portas do catálogo) e curva W→S com arco real
// usando yaw horizontal (sem inclinar as placas verticalmente).
import type { LocalBox } from './geometry.ts';
import { TRACK_W, SURFACE_T, RAIL_Z, RAIL_T, RAIL_W } from './geometry.ts';

// Ponte em 2 células (footprint [[0,0],[1,0]], portas port_in_w x=-0,10 e port_out_e x=+0,30).
// Piso nivelado em y=0,030 (linha de centro da esfera y=0,050) e guardas laterais em ±RAIL_Z.
export function bridgeDeck(): LocalBox[] {
  const cx = 0.1;
  const half = 0.2;
  return [
    { pos: [cx, 0.03 - SURFACE_T / 2, 0], half: [half, SURFACE_T / 2, TRACK_W / 2], tilt: 0 },
    { pos: [cx, 0.03 + RAIL_T / 2, -RAIL_Z], half: [half, RAIL_T / 2, RAIL_W / 2], tilt: 0 },
    { pos: [cx, 0.03 + RAIL_T / 2, RAIL_Z], half: [half, RAIL_T / 2, RAIL_W / 2], tilt: 0 },
  ];
}

// Tubo transparente: casca segmentada centrada em y=0,050 (linha de centro da esfera).
// Piso interno exato em y=0,030, teto em y=0,076 (vão vertical 0,046 m > 0,040 m da bola)
// e paredes laterais em z=±0,028 (vão lateral 0,056 m > 0,040 m). Faces ±X abertas.
export function tubeShells(): LocalBox[] {
  const halfLen = 0.1;
  const innerZ = 0.028;
  const floorTop = 0.03;
  const ceilBot = 0.076;
  const midY = (floorTop + ceilBot) / 2;
  const halfY = (ceilBot - floorTop) / 2;
  const wall = 0.004;
  const segments: LocalBox[] = [
    { pos: [0, ceilBot + wall / 2, 0], half: [halfLen, wall / 2, innerZ + wall], tilt: 0 },
    { pos: [0, floorTop - wall / 2, 0], half: [halfLen, wall / 2, innerZ + wall], tilt: 0 },
    { pos: [0, midY, -innerZ - wall / 2], half: [halfLen, halfY + wall, wall / 2], tilt: 0 },
    { pos: [0, midY, innerZ + wall / 2], half: [halfLen, halfY + wall, wall / 2], tilt: 0 },
  ];
  for (const x of [-halfLen + wall / 2, halfLen - wall / 2]) {
    segments.push({ pos: [x, ceilBot + wall / 2, 0], half: [wall / 2, wall / 2, innerZ + wall], tilt: 0 });
    segments.push({ pos: [x, floorTop - wall / 2, 0], half: [wall / 2, wall / 2, innerZ + wall], tilt: 0 });
    segments.push({ pos: [x, midY, -innerZ - wall / 2], half: [wall / 2, halfY + wall, wall / 2], tilt: 0 });
    segments.push({ pos: [x, midY, innerZ + wall / 2], half: [wall / 2, halfY + wall, wall / 2], tilt: 0 });
  }
  return segments;
}

// Curva W→S: arco horizontal de 90° (raio R=0,10 m) de (-0,10; 0) até (0; +0,10),
// centro (-0,10; +0,10). Usa yaw no plano XZ (tilt=0) para manter o piso nivelado em y=0,030.
const CURVE_R = 0.1;
const CURVE_SEGMENTS = 24;
const CURVE_RAIL_H = 0.022;

export function curveChannel(): LocalBox[] {
  // Piso único contínuo em y=0,030 cobrindo X∈[-0,10, +0,038], Z∈[-0,038, +0,10]:
  // elimina costuras internas (ghost collisions) entre os 24 segmentos do arco.
  const boxes: LocalBox[] = [
    { pos: [-0.031, 0.03 - SURFACE_T / 2, 0.031], half: [0.069, SURFACE_T / 2, 0.069], tilt: 0 },
  ];
  const cx = -CURVE_R;
  const cz = CURVE_R;
  const a0 = -Math.PI / 2;
  const da = (Math.PI / 2) / CURVE_SEGMENTS;
  const halfW = TRACK_W / 2;
  for (let i = 0; i < CURVE_SEGMENTS; i++) {
    const tm = a0 + da * (i + 0.5);
    const cos = Math.cos(tm);
    const sin = Math.sin(tm);
    const mx = cx + CURVE_R * cos;
    const mz = cz + CURVE_R * sin;
    // Tangente unitária (dx, dz) = (-sin, cos); rotY(yaw) leva +X para (cos(yaw), 0, -sin(yaw)).
    const yaw = Math.atan2(-cos, -sin);
    const len = CURVE_R * da;
    const halfLen = len / 2 + 0.0005;
    boxes.push({
      pos: [mx + cos * (halfW + RAIL_W / 2), 0.03 + CURVE_RAIL_H / 2, mz + sin * (halfW + RAIL_W / 2)],
      half: [halfLen, CURVE_RAIL_H / 2, RAIL_W / 2],
      tilt: 0,
      yaw,
    });
    boxes.push({
      pos: [mx - cos * (halfW + RAIL_W / 2), 0.03 + CURVE_RAIL_H / 2, mz - sin * (halfW + RAIL_W / 2)],
      half: [halfLen, CURVE_RAIL_H / 2, RAIL_W / 2],
      tilt: 0,
      yaw,
    });
  }
  return boxes;
}
