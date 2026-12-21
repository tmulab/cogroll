// Geometria graybox pura das peças (sem Rapier nem Three): caixas locais canônicas
// (yaw=0, progresso +X) e transformação para o mundo pelo yaw e pela âncora.
// Superfícies derivadas das portas do catálogo (linha de centro menos o raio da esfera).
import { cellCenter, heightStep, rotatePlanar } from './catalog.ts';
import { bridgeDeck, curveChannel, tubeShells } from './p4-geometry.ts';
import type { Piece } from './scene.ts';

export type LocalBox = { pos: [number, number, number]; half: [number, number, number]; tilt: number };
export type Quat = { x: number; y: number; z: number; w: number };

export const TRACK_W = 0.06;
export const SURFACE_T = 0.015;
export const RAIL_Z = 0.032;
export const RAIL_T = 0.012;
export const RAIL_W = 0.008;

export function mulQ(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}

// Caixa fina inclinada cujo topo passa de (x0,y0) a (x1,y1); t é a espessura (local Y).
export function slab(x0: number, y0: number, x1: number, y1: number, z: number, w: number, t: number): LocalBox {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const theta = Math.atan2(dy, dx);
  return {
    pos: [(x0 + x1) / 2 + (t / 2) * Math.sin(theta), (y0 + y1) / 2 - (t / 2) * Math.cos(theta), z],
    half: [len / 2, t / 2, w / 2],
    tilt: theta,
  };
}

function track(sy0: number, sy1: number): LocalBox[] {
  return [
    slab(-0.1, sy0, 0.1, sy1, 0, TRACK_W, SURFACE_T),
    slab(-0.1, sy0 + RAIL_T, 0.1, sy1 + RAIL_T, -RAIL_Z, RAIL_W, RAIL_T),
    slab(-0.1, sy0 + RAIL_T, 0.1, sy1 + RAIL_T, RAIL_Z, RAIL_W, RAIL_T),
  ];
}

function goalBasin(): LocalBox[] {
  return [
    { pos: [0, 0.003, 0], half: [0.1, 0.003, 0.06], tilt: 0 },
    { pos: [0.095, 0.032, 0], half: [0.005, 0.032, 0.06], tilt: 0 },
    { pos: [-0.005, 0.022, -0.055], half: [0.095, 0.022, 0.005], tilt: 0 },
    { pos: [-0.005, 0.022, 0.055], half: [0.095, 0.022, 0.005], tilt: 0 },
    { pos: [-0.1, 0.01, 0], half: [0.005, 0.01, 0.06], tilt: 0 },
  ];
}

// Geometria graybox da mola (calibrada nas explorações P3): berço nivelado com topo a
// 0,03 m locais (mundo 0,18 com root h=3; linha de centro da esfera 0,20), guias
// laterais e parede de entrada baixa. O lançamento é energético (src/mechanisms/spring.ts).
// CALIBRAÇÃO P6: berço ajustado para encurtar a extensão e facilitar alcance pela bola.
function springCradle(): LocalBox[] {
  return [
    slab(-0.12, 0.03, 0.04, 0.03, 0, TRACK_W, SURFACE_T), // berço nivelado (topo local 0,03, extensão ajustada)
    { pos: [-0.04, 0.07, -RAIL_Z], half: [0.06, 0.04, RAIL_W / 2], tilt: 0 }, // guia -z (recuo)
    { pos: [-0.04, 0.07, RAIL_Z], half: [0.06, 0.04, RAIL_W / 2], tilt: 0 }, // guia +z (recuo)
  ];
}

// Geometria graybox do funil (calibrada nas explorações P3): lajes inclinadas da boca
// (local y=0,18; meia-boca 0,14) até o gargalo (meia-gargala 0,024; y=0,05), piso do
// gargalo, guardas laterais e saída inclinada +x com guardas. Sem cone sólido fechando.
// LIMITAÇÃO P3: a trajetória real da bola (lançamento em x≈0,65, v0≈1,77 m/s) cai no
// chão em x≈1,04 antes de alcançar a boca do funil. A laje esquerda bloqueia a passagem
// e a bola quica para trás. A calibração completa da geometria do funil vs. trajetória
// real fica para revisão (P3b ou ajuste de contrato). Ver docs/P3.md para detalhes.
function funnelCone(): LocalBox[] {
  const mouthHalf = 0.14;
  const throatHalf = 0.024;
  const mouthY = 0.18;
  const throatY = 0.05;
  const wall = 0.006;
  const boxes: LocalBox[] = [];
  for (const side of [-1, 1] as const) {
    const x0 = side * mouthHalf;
    const x1 = side * throatHalf;
    const dx = x1 - x0;
    const dy = throatY - mouthY;
    const len = Math.hypot(dx, dy);
    const theta = Math.atan2(dy, dx);
    boxes.push({
      pos: [(x0 + x1) / 2 + (wall / 2) * Math.sin(theta), (mouthY + throatY) / 2 - (wall / 2) * Math.cos(theta), 0],
      half: [len / 2, wall / 2, 0.06],
      tilt: theta,
    });
  }
  boxes.push({ pos: [0, throatY - 0.004, 0], half: [throatHalf, 0.004, 0.028], tilt: 0 }); // piso do gargalo
  boxes.push({ pos: [0, throatY + 0.02, -0.028], half: [throatHalf, 0.02, 0.004], tilt: 0 }); // guarda -z
  boxes.push({ pos: [0, throatY + 0.02, 0.028], half: [throatHalf, 0.02, 0.004], tilt: 0 }); // guarda +z
  // Guarda de retenção na borda externa do gargalo (segura a bola até o canal de saída).
  boxes.push({ pos: [throatHalf + 0.004, throatY + 0.025, 0], half: [0.004, 0.025, 0.028], tilt: 0 });
  // Saída: rampa do gargalo (0,024; 0,05) até (0,11; 0,01) + guardas laterais.
  const dx = 0.086, dy = -0.04;
  const len = Math.hypot(dx, dy);
  const theta = Math.atan2(dy, dx);
  boxes.push({
    pos: [0.067 + (wall / 2) * Math.sin(theta), 0.03 - (wall / 2) * Math.cos(theta), 0],
    half: [len / 2, wall / 2, 0.028],
    tilt: theta,
  });
  boxes.push({ pos: [0.067, 0.035, -0.028], half: [0.043, 0.015, 0.004], tilt: 0 });
  boxes.push({ pos: [0.067, 0.035, 0.028], half: [0.043, 0.015, 0.004], tilt: 0 });
  return boxes;
}

export function localBoxes(assetId: string): LocalBox[] {
  switch (assetId) {
    case 'ball_start':
      return [...track(0.08, 0.03), { pos: [-0.1, 0.11, 0], half: [0.008, 0.03, 0.03], tilt: 0 }];
    case 'slope_track':
      return track(0.08, 0.03);
    case 'straight_track':
      return track(0.03, 0.03);
    case 'curved_track':
      return curveChannel();
    case 'bridge':
      return bridgeDeck();
    case 'transparent_tube':
      return tubeShells();
    case 'spring_launcher':
      return springCradle();
    case 'funnel':
      return funnelCone();
    case 'goal':
      return goalBasin();
    case 'fan':
      return []; // soprador: corpo físico simples ( housing ); o campo é forçado (wind.ts)
    default:
      return [];
  }
}

export type WorldBox = {
  translation: { x: number; y: number; z: number };
  half: [number, number, number];
  rotation: Quat;
};

export function worldTransform(local: LocalBox, piece: Piece): WorldBox {
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const rootY = piece.anchorHeightSteps * heightStep;
  const [lx, lz] = rotatePlanar(local.pos[0], local.pos[2], piece.yawQuarterTurns);
  const rotation = mulQ(rotY(-piece.yawQuarterTurns * Math.PI / 2), rotZ(local.tilt));
  return {
    translation: { x: x + lx, y: rootY + local.pos[1], z: z + lz },
    half: local.half,
    rotation,
  };
}

function rotZ(angle: number): Quat { return { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) }; }
function rotY(angle: number): Quat { return { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }; }
