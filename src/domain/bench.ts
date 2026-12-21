// Bancada fixa, sem documento de nível. SI; origem NW no topo da madeira.
export const tile = 0.2;
export const width = 7 * tile;
export const mid = width / 2;
export const radius = 0.02;
export const mass = 0.003;
export const spawn = { x: 0.425, y: 0.115, z: mid };

type Triple = [number, number, number];
type Box = {
  part: 'ground' | 'ramp' | 'rail' | 'terrain' | 'goal';
  size: Triple;
  center: Triple;
  tilt?: number;
};

// Topo da base inclinada entre (0,4; 0,08) e (0,6; 0,03).
const tilt = -Math.atan2(0.05, tile);
const length = Math.hypot(tile, 0.05);
function inclined(part: 'ramp' | 'rail', offset: number, height: number, z: number, depth: number): Box {
  return {
    part, tilt, size: [length, height, depth],
    center: [0.5 - offset * Math.sin(tilt), 0.055 + offset * Math.cos(tilt), z],
  };
}

export const solids: Box[] = [
  { part: 'ground', center: [mid, -0.02, mid], size: [width, 0.04, width] },
  inclined('ramp', -0.01, 0.02, mid, 0.072),
  inclined('rail', 0.006, 0.012, mid - 0.032, 0.008),
  inclined('rail', 0.006, 0.012, mid + 0.032, 0.008),
  { part: 'terrain', center: [0.8, 0.015, mid], size: [0.4, 0.03, 0.12] },
  // A quina do terreno forma a borda de entrada da bacia aberta.
  { part: 'goal', center: [1.1, 0.003, mid], size: [tile, 0.006, 0.12] },
  { part: 'goal', center: [1.195, 0.032, mid], size: [0.01, 0.064, 0.12] },
  { part: 'goal', center: [1.095, 0.022, mid - 0.055], size: [0.19, 0.044, 0.01] },
  { part: 'goal', center: [1.095, 0.022, mid + 0.055], size: [0.19, 0.044, 0.01] },
];
