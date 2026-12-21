// Geometria graybox das peças de P4: ponte (deck em 2 células), tubo segmentado
// (shells de colisão, sem cilindro sólido atravessando o trajeto) e curva W→S com arco
// real (raio R=0,1 m) substituindo a caixa reta provisória (docs/P2, docs/04 §6).
import type { LocalBox } from './geometry.ts';
import { TRACK_W, SURFACE_T, RAIL_Z, RAIL_T, RAIL_W } from './geometry.ts';

// Geometria graybox da ponte (docs/04 §6): canaleta reta em 2 células (footprint
// [[0,0],[1,0]]). Mantém o caminho em altura e libera uma região abaixo; sem aceleração
// sem fonte. A validação de folga/ocupação 3D é conservadora no editor (docs/05 §5):
// sobreposição é bloqueada até a validação física completa (limitação declarada).
export function bridgeDeck(): LocalBox[] {
  const half = 0.3; // metade do comprimento total (2 células de 0,2 m)
  return [
    { pos: [0, 0.03 - SURFACE_T / 2, 0], half: [half, SURFACE_T / 2, TRACK_W / 2], tilt: 0 }, // piso
    { pos: [0, 0.03 + RAIL_T / 2, -RAIL_Z], half: [half, RAIL_T / 2, RAIL_W / 2], tilt: 0 }, // guarda -z
    { pos: [0, 0.03 + RAIL_T / 2, RAIL_Z], half: [half, RAIL_T / 2, RAIL_W / 2], tilt: 0 }, // guarda +z
  ];
}

// Geometria graybox do tubo (specs/asset_catalog.json: "segmented interior collision
// shells; no solid cylinder through travel path"). Casca segmentada em anéis que protege
// o trajeto sem atravessá-lo: o vão livre interno (0,056 m) é maior que a bolinha
// (0,04 m de diâmetro). Os anéis deixam as faces ±x abertas para a passagem da esfera.
export function tubeShells(): LocalBox[] {
  const halfLen = 0.1;
  const inner = 0.028; // metade do vão livre (diâmetro interno 0,056 m)
  const wall = 0.004;
  const segments: LocalBox[] = [];
  // Casca superior e inferior (protegem de quedas verticais); faces ±x abertas.
  segments.push({ pos: [0, inner + wall / 2, 0], half: [halfLen, wall / 2, inner + wall], tilt: 0 });
  segments.push({ pos: [0, -inner - wall / 2, 0], half: [halfLen, wall / 2, inner + wall], tilt: 0 });
  // Casca lateral -z e +z (protegem lateralmente); faces ±x abertas.
  segments.push({ pos: [0, 0, -inner - wall / 2], half: [halfLen, inner + wall, wall / 2], tilt: 0 });
  segments.push({ pos: [0, 0, inner + wall / 2], half: [halfLen, inner + wall, wall / 2], tilt: 0 });
  // Anéis de costura (segmentação): travessas perimetrais nas extremidades, sem obstruir o vão.
  for (const x of [-halfLen + wall / 2, halfLen - wall / 2]) {
    segments.push({ pos: [x, inner + wall / 2, 0], half: [wall / 2, wall / 2, inner + wall], tilt: 0 });
    segments.push({ pos: [x, -inner - wall / 2, 0], half: [wall / 2, wall / 2, inner + wall], tilt: 0 });
    segments.push({ pos: [x, 0, -inner - wall / 2], half: [wall / 2, inner + wall, wall / 2], tilt: 0 });
    segments.push({ pos: [x, 0, inner + wall / 2], half: [wall / 2, inner + wall, wall / 2], tilt: 0 });
  }
  return segments;
}

// Geometria graybox da curva W→S (docs/04 §6): arco real de 90° com raio R=0,1 m
// substituindo a caixa reta provisória (docs/P2). A canaleta segue o arco de centro
// (-R; 0; +R) de (-R; 0) até (0; 0; R), com guardas internas/externas em segmentos.
// Sem aresta concava que prenda a esfera: o raio é grande em relação à esfera (0,02 m).
const CURVE_R = 0.1;
const CURVE_SEGMENTS = 12;

export function curveChannel(): LocalBox[] {
  const boxes: LocalBox[] = [];
  const cx = -CURVE_R; // centro do arco no plano (x, z)
  const cz = CURVE_R;
  const a0 = -Math.PI / 2;
  const da = (Math.PI / 2) / CURVE_SEGMENTS;
  const halfW = TRACK_W / 2;
  for (let i = 0; i < CURVE_SEGMENTS; i++) {
    const t0 = a0 + da * i;
    const t1 = t0 + da;
    const tm = (t0 + t1) / 2;
    const mx = cx + CURVE_R * Math.cos(tm);
    const mz = cz + CURVE_R * Math.sin(tm);
    // Direção tangente no meio do segmento (perpendicular ao raio).
    const tilt = Math.atan2(Math.cos(tm), -Math.sin(tm));
    const len = CURVE_R * da; // comprimento do arco do segmento
    // Piso do canal (superfície em y = 0,03 local, mesma altura das retas).
    boxes.push({ pos: [mx, 0.03 - SURFACE_T / 2, mz], half: [len / 2 + 0.001, SURFACE_T / 2, halfW], tilt });
    // Guarda externa (lado concavo): deslocada para fora do arco (na direção do raio).
    boxes.push({
      pos: [mx + Math.cos(tm) * (halfW + RAIL_W / 2), 0.03 + RAIL_T / 2, mz + Math.sin(tm) * (halfW + RAIL_W / 2)],
      half: [len / 2 + 0.001, RAIL_T / 2, RAIL_W / 2],
      tilt,
    });
    // Guarda interna (lado convexo): deslocada para dentro do arco (contra o raio).
    boxes.push({
      pos: [mx - Math.cos(tm) * (halfW + RAIL_W / 2), 0.03 + RAIL_T / 2, mz - Math.sin(tm) * (halfW + RAIL_W / 2)],
      half: [len / 2 + 0.001, RAIL_T / 2, RAIL_W / 2],
      tilt,
    });
  }
  return boxes;
}