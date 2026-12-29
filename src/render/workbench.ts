// Bancada real de montagem de oficina (não um piso infinito):
// tampo espesso de carvalho butcher-block com saia e pés de aço azul-marinho sobre piso
// industrial, base de corte verde-esmeralda quadriculada, painel perfurado emoldurado com
// prateleira/gavetas coloridas e morsa de bancada na borda frontal esquerda.
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, RepeatWrapping, SRGBColorSpace, type Object3D,
} from 'three';
import { loadWorkbenchProps } from './workbench-props.ts';

const TOP_Y = -0.068;
const SLAB_W = 2.68;
const SLAB_D = 1.98;
const SLAB_T = 0.085;
const SLAB_Z = 0.68; // borda traseira -0.31, frontal +1.67
const FLOOR_Y = -1.05;

function makeWoodTexture(base: string, grain: string, dark: string, repeatX = 1, repeatY = 1): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 42;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Ripas horizontais de butcher-block sutil
  const strips = 8;
  for (let s = 0; s < strips; s++) {
    ctx.fillStyle = s % 2 === 0 ? base : grain;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, (s * 512) / strips, 512, 512 / strips);
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = dark;
    ctx.fillRect(0, (s * 512) / strips, 512, 2);
  }
  for (let i = 0; i < 120; i++) {
    const y = rand() * 512;
    const h = 1 + rand() * 4.5;
    ctx.fillStyle = i % 3 === 0 ? dark : grain;
    ctx.globalAlpha = 0.10 + rand() * 0.16;
    ctx.fillRect(0, y, 512, h);
  }
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 32; i++) {
    const y0 = rand() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + (rand() - 0.5) * 18, 340, y0 + (rand() - 0.5) * 18, 512, y0 + (rand() - 0.5) * 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeCuttingMatTexture(): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#1a5c4b';
  ctx.fillRect(0, 0, 512, 512);

  // Grade fina (1 cm) e grade forte (5 cm)
  const step = 16;
  for (let i = 16; i <= 496; i += step) {
    const major = ((i - 16) / step) % 4 === 0;
    ctx.strokeStyle = major ? 'rgba(235, 255, 246, 0.55)' : 'rgba(215, 245, 232, 0.22)';
    ctx.lineWidth = major ? 1.8 : 0.9;
    ctx.beginPath(); ctx.moveTo(i, 16); ctx.lineTo(i, 496); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, i); ctx.lineTo(496, i); ctx.stroke();
  }
  // Borda de enquadramento e marcas de régua
  ctx.strokeStyle = 'rgba(240, 255, 248, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 484, 484);

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function makePegboardTexture(): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#d0be9e';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 16; y < 256; y += 32) {
    for (let x = 16; x < 256; x += 32) {
      ctx.fillStyle = '#5c4d3b';
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b4a084';
      ctx.beginPath();
      ctx.arc(x - 0.8, y - 0.8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(6, 2);
  return tex;
}

export function applyBoardWoodTexture(boardGlb: Object3D, tex: CanvasTexture) {
  boardGlb.traverse(node => {
    if (!(node instanceof Mesh)) return;
    if (node.name.includes('tiles') && node.material instanceof MeshStandardMaterial) {
      const mat = node.material.clone();
      mat.map = tex;
      mat.color.set('#ebc896');
      mat.roughness = 0.58;
      mat.metalness = 0.0;
      node.material = mat;
      node.userData.ownedMaterial = true;
    }
  });
}

export function createWorkbench(mid: number, onPropsLoaded?: () => void) {
  const group = new Group();
  const deskTex = makeWoodTexture('#9e6234', '#854e24', '#5d3213', 2, 1.5);
  const boardTex = makeWoodTexture('#dfba86', '#cc9f65', '#ad7d45', 2, 2);
  const matTex = makeCuttingMatTexture();
  const pegTex = makePegboardTexture();

  const steelMat = new MeshStandardMaterial({ color: '#1b2b42', roughness: 0.42, metalness: 0.58 });
  const oakMat = new MeshStandardMaterial({ map: deskTex, roughness: 0.56, metalness: 0.03 });
  const chromeMat = new MeshStandardMaterial({ color: '#cfd6dc', roughness: 0.18, metalness: 0.92 });
  const orangeMat = new MeshStandardMaterial({ color: '#f1781b', roughness: 0.34, metalness: 0.12 });

  // Sala de oficina ao fundo e abaixo da bancada
  const roomFloor = new Mesh(
    new PlaneGeometry(14, 12),
    new MeshStandardMaterial({ color: '#3e4652', roughness: 0.92, metalness: 0.04 }),
  );
  roomFloor.rotation.x = -Math.PI / 2;
  roomFloor.position.set(mid, FLOOR_Y, SLAB_Z);
  roomFloor.receiveShadow = true;
  group.add(roomFloor);

  const roomWall = new Mesh(
    new PlaneGeometry(14, 6),
    new MeshStandardMaterial({ color: '#4b5868', roughness: 0.92, metalness: 0.02 }),
  );
  roomWall.position.set(mid, 1.6, -1.85);
  roomWall.receiveShadow = true;
  group.add(roomWall);

  // Tampo espesso butcher-block delimitado (top exato em TOP_Y = -0.068)
  const slab = new Mesh(new BoxGeometry(SLAB_W, SLAB_T, SLAB_D), oakMat);
  slab.position.set(mid, TOP_Y - SLAB_T / 2, SLAB_Z);
  slab.castShadow = slab.receiveShadow = true;
  group.add(slab);

  // Protetor metálico fino na quina frontal + saia estrutural em aço azul-marinho
  const frontLip = new Mesh(new BoxGeometry(SLAB_W + 0.01, 0.016, 0.018), steelMat);
  frontLip.position.set(mid, TOP_Y - SLAB_T + 0.008, SLAB_Z + SLAB_D / 2 + 0.002);
  group.add(frontLip);

  const apron = new Mesh(new BoxGeometry(SLAB_W - 0.12, 0.11, SLAB_D - 0.14), steelMat);
  apron.position.set(mid, TOP_Y - SLAB_T - 0.055, SLAB_Z);
  apron.castShadow = true;
  group.add(apron);

  // 4 pés robustos de aço até o piso da oficina
  const legH = TOP_Y - SLAB_T - FLOOR_Y;
  const legGeo = new BoxGeometry(0.085, legH, 0.085);
  for (const dx of [-(SLAB_W / 2 - 0.10), SLAB_W / 2 - 0.10]) {
    for (const dz of [-(SLAB_D / 2 - 0.10), SLAB_D / 2 - 0.10]) {
      const leg = new Mesh(legGeo, steelMat);
      leg.position.set(mid + dx, FLOOR_Y + legH / 2, SLAB_Z + dz);
      leg.castShadow = leg.receiveShadow = true;
      group.add(leg);
    }
  }

  // Base de corte verde-esmeralda quadriculada sob o tabuleiro 7×7
  const cuttingMat = new Mesh(
    new BoxGeometry(1.56, 0.004, 1.52),
    new MeshStandardMaterial({ map: matTex, roughness: 0.78, metalness: 0.0 }),
  );
  cuttingMat.position.set(mid, TOP_Y + 0.002, mid);
  cuttingMat.receiveShadow = true;
  group.add(cuttingMat);

  // Painel perfurado emoldurado montado na borda traseira da bancada (z = -0.30)
  const riserZ = -0.30;
  const postGeo = new BoxGeometry(0.05, 0.85, 0.05);
  for (const px of [mid - SLAB_W / 2 + 0.04, mid + SLAB_W / 2 - 0.04]) {
    const post = new Mesh(postGeo, steelMat);
    post.position.set(px, TOP_Y + 0.425, riserZ);
    post.castShadow = true;
    group.add(post);
  }
  const pegboard = new Mesh(
    new BoxGeometry(SLAB_W - 0.12, 0.78, 0.025),
    new MeshStandardMaterial({ map: pegTex, roughness: 0.85, metalness: 0.0 }),
  );
  pegboard.position.set(mid, TOP_Y + 0.41, riserZ);
  pegboard.receiveShadow = true;
  group.add(pegboard);

  for (const ry of [TOP_Y + 0.02, TOP_Y + 0.82]) {
    const rail = new Mesh(new BoxGeometry(SLAB_W - 0.04, 0.036, 0.048), steelMat);
    rail.position.set(mid, ry, riserZ);
    group.add(rail);
  }

  // Prateleira superior de madeira + 3 caixas organizadoras coloridas
  const shelf = new Mesh(new BoxGeometry(SLAB_W - 0.12, 0.028, 0.16), oakMat);
  shelf.position.set(mid, TOP_Y + 0.688, -0.22);
  shelf.castShadow = shelf.receiveShadow = true;
  group.add(shelf);

  const binColors = ['#e03131', '#fab005', '#1c7ed6'];
  binColors.forEach((hex, idx) => {
    const bin = new Mesh(
      new BoxGeometry(0.22, 0.10, 0.12),
      new MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.08 }),
    );
    bin.position.set(mid - 0.34 + idx * 0.34, TOP_Y + 0.752, -0.22);
    bin.castShadow = true;
    group.add(bin);
  });

  // Morsa de bancada (ferro fundido azul-marinho + mordentes laranja + fuso cromado) na frente esquerda
  const vise = new Group();
  const viseBase = new Mesh(new BoxGeometry(0.16, 0.075, 0.12), steelMat);
  viseBase.position.set(0, 0.0375, -0.02);
  const viseFixedJaw = new Mesh(new BoxGeometry(0.14, 0.095, 0.032), steelMat);
  viseFixedJaw.position.set(0, 0.0475, 0.04);
  const viseMovJaw = new Mesh(new BoxGeometry(0.14, 0.095, 0.032), steelMat);
  viseMovJaw.position.set(0, 0.0475, 0.105);
  const padA = new Mesh(new BoxGeometry(0.135, 0.032, 0.008), orangeMat);
  padA.position.set(0, 0.078, 0.058);
  const padB = new Mesh(new BoxGeometry(0.135, 0.032, 0.008), orangeMat);
  padB.position.set(0, 0.078, 0.087);
  const screw = new Mesh(new CylinderGeometry(0.012, 0.012, 0.10, 14), chromeMat);
  screw.rotation.x = Math.PI / 2;
  screw.position.set(0, 0.04, 0.155);
  const handle = new Mesh(new CylinderGeometry(0.006, 0.006, 0.18, 10), chromeMat);
  handle.position.set(0, 0.04, 0.195);
  handle.rotation.z = 0.35;
  for (const part of [viseBase, viseFixedJaw, viseMovJaw, padA, padB, screw, handle]) {
    part.castShadow = true;
    vise.add(part);
  }
  vise.position.set(-0.50, TOP_Y, 1.61);
  group.add(vise);

  const props = loadWorkbenchProps(mid, onPropsLoaded);
  group.add(props.group);

  return {
    group,
    boardTex,
    dispose() {
      props.dispose();
      deskTex.dispose();
      boardTex.dispose();
      matTex.dispose();
      pegTex.dispose();
      group.traverse(child => {
        if (child instanceof Mesh) {
          child.geometry.dispose();
          if (child.material instanceof MeshStandardMaterial) child.material.dispose();
        }
      });
    },
  };
}
