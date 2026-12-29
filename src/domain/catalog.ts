// Catálogo mínimo da P2 e transformações de yaw. SI; origem NW; yaw de jogo leva +X para +Z.
// Portas: y é a linha de centro da esfera (raio 0,020 m) na interface, relativa ao root.
export const tile = 0.2;
export const heightStep = 0.05;
export const ballRadius = 0.02;
export const ballMass = 0.003;
export const boardWidth = 7 * tile;

export type Triple = [number, number, number];
export type PortKind = 'in' | 'out';

export type Port = {
  name: string;
  kind: PortKind;
  localCenterline: Triple;
  direction: Triple;
};

export type CatalogAsset = {
  id: string;
  label: string;
  footprint: [number, number][];
  ports: Port[];
  placeable: boolean;
};

export const CATALOG: Record<string, CatalogAsset> = {
  ball_start: {
    id: 'ball_start',
    label: 'Início',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: false,
  },
  straight_track: {
    id: 'straight_track',
    label: 'Reta',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  slope_track: {
    id: 'slope_track',
    label: 'Rampa',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.1, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  curved_track: {
    id: 'curved_track',
    label: 'Curva',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_s', kind: 'out', localCenterline: [0, 0.05, 0.1], direction: [0, 0, 1] },
    ],
    placeable: true,
  },
  spring_launcher: {
    id: 'spring_launcher',
    label: 'Mola',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
    ],
    placeable: true,
  },
  bridge: {
    id: 'bridge',
    label: 'Ponte',
    footprint: [[0, 0], [1, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.3, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  transparent_tube: {
    id: 'transparent_tube',
    label: 'Tubo',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  fan: {
    id: 'fan',
    label: 'Soprador',
    footprint: [[0, 0]],
    ports: [],
    placeable: true,
  },
  funnel: {
    id: 'funnel',
    label: 'Funil',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  conveyor_belt: {
    id: 'conveyor_belt',
    label: 'Esteira',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  trampoline: {
    id: 'trampoline',
    label: 'Trampolim',
    footprint: [[0, 0]],
    ports: [],
    placeable: true,
  },
  side_puncher: {
    id: 'side_puncher',
    label: 'Soco lateral',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_s', kind: 'out', localCenterline: [0, 0.05, 0.1], direction: [0, 0, 1] },
    ],
    placeable: true,
  },
  bumper_prism: {
    id: 'bumper_prism',
    label: 'Defletor 45°',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_s', kind: 'out', localCenterline: [0, 0.05, 0.1], direction: [0, 0, 1] },
    ],
    placeable: true,
  },
  jump_ramp: {
    id: 'jump_ramp',
    label: 'Salto',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.095, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  cross_track: {
    id: 'cross_track',
    label: 'Cruzamento',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
      { name: 'port_in_n', kind: 'in', localCenterline: [0, 0.05, -0.1], direction: [0, 0, -1] },
      { name: 'port_out_s', kind: 'out', localCenterline: [0, 0.05, 0.1], direction: [0, 0, 1] },
    ],
    placeable: true,
  },
  pinball_bumper: {
    id: 'pinball_bumper',
    label: 'Bumper',
    footprint: [[0, 0]],
    ports: [],
    placeable: true,
  },
  boost_pad: {
    id: 'boost_pad',
    label: 'Turbo',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
      { name: 'port_out_e', kind: 'out', localCenterline: [0.1, 0.05, 0], direction: [1, 0, 0] },
    ],
    placeable: true,
  },
  goal: {
    id: 'goal',
    label: 'Chegada',
    footprint: [[0, 0]],
    ports: [
      { name: 'port_in_w', kind: 'in', localCenterline: [-0.1, 0.05, 0], direction: [-1, 0, 0] },
    ],
    placeable: false,
  },
};

export const PLACEABLE_IDS = Object.values(CATALOG)
  .filter(asset => asset.placeable)
  .map(asset => asset.id);

// yaw 1 transforma (x, z) em (-z, x); +X vira +Z (docs/04 e docs/05).
export function rotatePlanar(x: number, z: number, yaw: number): [number, number] {
  let rx: number;
  let rz: number;
  switch (((yaw % 4) + 4) % 4) {
    case 0: rx = x; rz = z; break;
    case 1: rx = -z; rz = x; break;
    case 2: rx = -x; rz = -z; break;
    case 3: rx = z; rz = -x; break;
    default: rx = x; rz = z;
  }
  return [rx === 0 ? 0 : rx, rz === 0 ? 0 : rz];
}

export function rotateCellOffset(c: number, r: number, yaw: number): [number, number] {
  return rotatePlanar(c, r, yaw);
}

export function rotateDir(dx: number, dz: number, yaw: number): [number, number] {
  return rotatePlanar(dx, dz, yaw);
}

// Centro da célula no plano horizontal; y fica a cargo do chamador (root + offsets).
export function cellCenter(c: number, r: number): { x: number; z: number } {
  return { x: (c + 0.5) * tile, z: (r + 0.5) * tile };
}
