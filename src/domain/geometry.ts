// Geometria graybox pura das peças (sem Rapier nem Three): caixas locais canônicas
// (yaw=0, progresso +X) e transformação para o mundo pelo yaw e pela âncora.
// Superfícies derivadas das portas do catálogo (linha de centro menos o raio da esfera).
import { cellCenter, heightStep, rotatePlanar } from './catalog.ts';
import { bridgeDeck, curveChannel, tubeShells } from './p4-geometry.ts';
import {
  boostPadBoxes, bumperPrismBoxes, conveyorBeltBoxes, crossTrackBoxes,
  jumpRampBoxes, pinballBumperBoxes, sidePuncherBoxes, trampolineBoxes,
} from './pack2-geometry.ts';
import type { Piece } from './scene.ts';

export type LocalBox = { pos: [number, number, number]; half: [number, number, number]; tilt: number; yaw?: number };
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
    { pos: [0, 0.003, 0], half: [0.080, 0.003, 0.072], tilt: 0 },
    { pos: [0.069, 0.028, 0], half: [0.005, 0.028, 0.056], tilt: 0 },
    { pos: [0, 0.028, -0.063], half: [0.068, 0.028, 0.005], tilt: 0 },
    { pos: [0, 0.028, 0.063], half: [0.068, 0.028, 0.005], tilt: 0 },
    { pos: [0.048, 0.028, -0.048], half: [0.005, 0.028, 0.032], tilt: 0, yaw: Math.PI / 4 },
    { pos: [0.048, 0.028, 0.048], half: [0.005, 0.028, 0.032], tilt: 0, yaw: -Math.PI / 4 },
    { pos: [-0.069, 0.009, 0], half: [0.005, 0.009, 0.056], tilt: 0 },
  ];
}

// Geometria graybox da mola: berço nivelado com entrada em y=0,03 (port_in_w), dois
// trilhos fenda em z=±0,020 deixando o rasgo central z∈[-0,013, +0,013] livre para a
// placa prismática de disparo, e guias laterais.
function springCradle(): LocalBox[] {
  return [
    slab(-0.10, 0.03, -0.015, 0.03, 0, TRACK_W, SURFACE_T),
    slab(-0.015, 0.03, 0.065, 0.03, -0.020, 0.014, SURFACE_T),
    slab(-0.015, 0.03, 0.065, 0.03, 0.020, 0.014, SURFACE_T),
    { pos: [-0.015, 0.05, -RAIL_Z], half: [0.085, 0.025, RAIL_W / 2], tilt: 0 },
    { pos: [-0.015, 0.05, RAIL_Z], half: [0.085, 0.025, RAIL_W / 2], tilt: 0 },
  ];
}

// Geometria graybox do funil: boca aberta em y=0,16, saída +X desobstruída (vão vertical
// y=0,055..0,105 acima do piso do gargalo), anteparo traseiro em -X, paredes laterais ±Z
// e calha de saída contínua até port_out_e (+0,10; y=0,030, linha de centro 0,050).
function funnelCone(): LocalBox[] {
  const mouthHalf = 0.095;
  const mouthY = 0.16;
  const throatY = 0.055;
  const wall = 0.006;
  return [
    slab(-mouthHalf, mouthY, -0.030, throatY, 0, 0.12, wall),
    slab(0.035, 0.105, mouthHalf, mouthY, 0, 0.12, wall),
    { pos: [0, (mouthY + throatY) / 2 + 0.01, -0.055], half: [mouthHalf, (mouthY - throatY) / 2 + 0.01, wall / 2], tilt: 0 },
    { pos: [0, (mouthY + throatY) / 2 + 0.01, 0.055], half: [mouthHalf, (mouthY - throatY) / 2 + 0.01, wall / 2], tilt: 0 },
    { pos: [-0.034, throatY + 0.022, 0], half: [0.004, 0.022, 0.032], tilt: 0 },
    slab(-0.030, throatY, 0.10, 0.030, 0, 0.056, 0.008),
    slab(-0.030, throatY + 0.016, 0.10, 0.030 + 0.016, -0.030, 0.006, 0.016),
    slab(-0.030, throatY + 0.016, 0.10, 0.030 + 0.016, 0.030, 0.006, 0.016),
  ];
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
    case 'conveyor_belt':
      return conveyorBeltBoxes();
    case 'trampoline':
      return trampolineBoxes();
    case 'side_puncher':
      return sidePuncherBoxes();
    case 'bumper_prism':
      return bumperPrismBoxes();
    case 'jump_ramp':
      return jumpRampBoxes();
    case 'cross_track':
      return crossTrackBoxes();
    case 'pinball_bumper':
      return pinballBumperBoxes();
    case 'boost_pad':
      return boostPadBoxes();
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
  const rotation = mulQ(rotY(-piece.yawQuarterTurns * Math.PI / 2 + (local.yaw ?? 0)), rotZ(local.tilt));
  return {
    translation: { x: x + lx, y: rootY + local.pos[1], z: z + lz },
    half: local.half,
    rotation,
  };
}

export function rotZ(angle: number): Quat { return { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) }; }
export function rotY(angle: number): Quat { return { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }; }
