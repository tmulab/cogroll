// Suportes estruturais estilo referencia-whizzball.jpg (camada visual apenas):
// sapatas largas azul-marinho com 4 parafusos cromados em y=0, colunas/treliças em X
// e abraçadeiras laranjas conectando ao fundo das peças elevadas.
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { cellCenter, heightStep } from '../domain/catalog.ts';
import type { Piece } from '../domain/scene.ts';

const unitBox = new BoxGeometry(1, 1, 1);
const unitBolt = new CylinderGeometry(0.0055, 0.0055, 1, 6);
const matNavy = new MeshStandardMaterial({ color: '#1e3552', roughness: 0.36, metalness: 0.52 });
const matChrome = new MeshStandardMaterial({ color: '#d4dbe2', roughness: 0.16, metalness: 0.92 });
const matOrange = new MeshStandardMaterial({ color: '#ef761a', roughness: 0.32, metalness: 0.15 });

function put(parent: Group, geo: BoxGeometry | CylinderGeometry, mat: MeshStandardMaterial,
  x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0) {
  const m = new Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  if (rx !== 0) m.rotation.x = rx;
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData.sharedAsset = true;
  parent.add(m);
}

function addBoltedBase(group: Group, x: number, z: number, w: number, d: number) {
  put(group, unitBox, matNavy, x, 0.0055, z, w, 0.011, d);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      put(group, unitBolt, matChrome, x + sx * (w * 0.36), 0.0125, z + sz * (d * 0.36), 1, 0.004, 1);
    }
  }
}

function addPier(group: Group, x: number, zSpan: number, topY: number, widthX = 0.022) {
  if (topY <= 0.008) return;
  addBoltedBase(group, x, 0, Math.max(0.056, widthX * 2.4), zSpan * 2 + 0.050);
  for (const sz of [-1, 1]) {
    put(group, unitBox, matNavy, x, topY / 2, sz * zSpan, widthX, topY, 0.016);
  }
  if (topY >= 0.075) {
    // Travessas horizontais e treliça em X estilo torre navy da referência
    put(group, unitBox, matNavy, x, topY * 0.5, 0, widthX * 0.85, 0.010, zSpan * 2 + 0.004);
    const len = Math.hypot(zSpan * 2, topY * 0.82);
    const ang = Math.atan2(topY * 0.82, zSpan * 2);
    put(group, unitBox, matNavy, x, topY * 0.48, 0, widthX * 0.55, 0.008, len, ang);
    put(group, unitBox, matNavy, x, topY * 0.48, 0, widthX * 0.55, 0.008, len, -ang);
  }
  // Colar laranja no topo encostando na peça
  put(group, unitBox, matOrange, x, Math.max(0.012, topY - 0.004), 0, widthX + 0.008, 0.010, zSpan * 2 + 0.024);
}

export function createPieceSupports(piece: Piece): Group | null {
  const rootY = piece.anchorHeightSteps * heightStep;
  const group = new Group();
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  group.position.set(x, 0, z);
  group.rotation.y = -piece.yawQuarterTurns * Math.PI / 2;

  switch (piece.assetId) {
    case 'straight_track':
      addPier(group, -0.072, 0.020, rootY + 0.018);
      addPier(group, 0.072, 0.020, rootY + 0.018);
      break;
    case 'slope_track':
      addPier(group, -0.072, 0.020, rootY + 0.062);
      addPier(group, 0.072, 0.020, rootY + 0.022);
      break;
    case 'curved_track':
      addPier(group, -0.072, 0.020, rootY + 0.018);
      addBoltedBase(group, 0, 0.072, 0.068, 0.056);
      put(group, unitBox, matNavy, 0, (rootY + 0.018) / 2, 0.072, 0.040, rootY + 0.018, 0.020);
      put(group, unitBox, matOrange, 0, Math.max(0.012, rootY + 0.014), 0.072, 0.048, 0.010, 0.028);
      break;
    case 'bridge':
      addPier(group, -0.080, 0.030, rootY + 0.018, 0.026);
      addPier(group, 0.280, 0.030, rootY + 0.018, 0.026);
      break;
    case 'transparent_tube':
      addPier(group, -0.072, 0.024, rootY + 0.022);
      addPier(group, 0.072, 0.024, rootY + 0.022);
      break;
    case 'ball_start':
      addPier(group, -0.068, 0.032, rootY + 0.016, 0.028);
      addPier(group, 0.068, 0.032, rootY + 0.016, 0.028);
      break;
    case 'spring_launcher':
      if (rootY <= 0.004) return null;
      addPier(group, -0.066, 0.036, rootY + 0.008, 0.026);
      addPier(group, 0.066, 0.036, rootY + 0.008, 0.026);
      break;
    case 'conveyor_belt':
    case 'boost_pad':
      if (rootY <= 0.004) return null;
      addPier(group, -0.072, 0.032, rootY + 0.008, 0.024);
      addPier(group, 0.072, 0.032, rootY + 0.008, 0.024);
      break;
    case 'jump_ramp':
      if (rootY <= 0.004) return null;
      addPier(group, -0.072, 0.028, rootY + 0.008, 0.024);
      addPier(group, 0.072, 0.028, rootY + 0.008, 0.024);
      break;
    case 'fan':
    case 'funnel':
    case 'trampoline':
    case 'side_puncher':
    case 'bumper_prism':
    case 'cross_track':
    case 'pinball_bumper':
    case 'goal':
      if (rootY <= 0.004) return null;
      addBoltedBase(group, 0, 0, 0.168, 0.156);
      put(group, unitBox, matNavy, 0, rootY / 2, 0, 0.146, rootY, 0.134);
      put(group, unitBox, matOrange, 0, rootY - 0.006, 0, 0.154, 0.012, 0.142);
      break;
    default:
      return null;
  }
  return group.children.length > 0 ? group : null;
}
