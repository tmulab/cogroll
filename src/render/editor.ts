// Renderização do editor em perspectiva de estúdio (referencia-whizzball.jpg):
// bancada de madeira quente, painel perfurado, iluminação ACES + sombras suaves 2K,
// GLBs studio com fallback graybox, suportes parafusados e mecanismos animados.
import {
  ACESFilmicToneMapping, BoxGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Plane,
  PMREMGenerator, Quaternion, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ballRadius, boardWidth, cellCenter } from '../domain/catalog.ts';
import { localBoxes, worldTransform } from '../domain/geometry.ts';
import type { Piece } from '../domain/scene.ts';
import type { SceneSnapshot } from '../physics/scene.ts';
import type { CameraPreset } from '../ui/preferences.ts';
import { createAssetLibrary } from './assets.ts';
import { applyCameraPreset, createCursorRing } from './camera.ts';
import { createFireworks } from './fireworks.ts';
import { createMechanismAnimator } from './mechanisms.ts';
import { createPieceSupports } from './supports.ts';
import { applyBoardWoodTexture, createWorkbench } from './workbench.ts';

const COLORS: Record<string, string> = {
  ball_start: '#f18a23', slope_track: '#bfc6c8', straight_track: '#a8b7c4',
  curved_track: '#546b82', goal: '#3d9e38',
};

const mid = boardWidth / 2;

export function showEditor(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor('#3f4a59', 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.44;
  pmrem.dispose();

  const camera = new PerspectiveCamera(35, 16 / 10, 0.05, 30);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = 1.48;
  controls.minDistance = 0.9;
  controls.maxDistance = 4.2;
  applyCameraPreset(camera, controls, 'iso', mid);

  // Iluminação de estúdio quente com contraste rico (sem aspecto pastel)
  const key = new DirectionalLight(0xffe8c6, 2.65);
  key.position.set(2.4, 4.4, 2.1);
  key.target.position.set(mid, 0, mid);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 0.5, far: 12 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.002;

  const rim = new DirectionalLight(0xffcf96, 0.80);
  rim.position.set(-2.2, 2.4, -2.0);
  scene.add(key, key.target, rim, new HemisphereLight(0xfff3de, 0x99663a, 0.56));

  const workbench = createWorkbench(mid, () => draw());
  scene.add(workbench.group);

  const floorFallback = new Mesh(
    new BoxGeometry(boardWidth, 0.04, boardWidth),
    new MeshStandardMaterial({ color: '#d6b183', roughness: 0.8 }),
  );
  floorFallback.position.set(mid, -0.02, mid);
  floorFallback.receiveShadow = true;
  scene.add(floorFallback);

  const piecesGroup = new Group();
  const ghostGroup = new Group();
  const cursorRing = createCursorRing();
  const fireworks = createFireworks();
  scene.add(piecesGroup, ghostGroup, cursorRing, fireworks.group);

  const marbleGroup = new Group();
  const marbleFallback = new Mesh(new SphereGeometry(ballRadius), new MeshStandardMaterial({ color: '#f26f14', roughness: 0.2 }));
  marbleFallback.castShadow = true;
  marbleGroup.add(marbleFallback);
  scene.add(marbleGroup);

  let boardAdded = false;
  let marbleAdded = false;
  let lastFixed: Piece[] = [];
  let lastPlaced: Piece[] = [];
  let lastSelected: string | null = null;
  let fireworksRaf = 0;
  let fireworksLast = 0;
  const mechanisms = createMechanismAnimator();

  function draw() { renderer.render(scene, camera); }
  controls.addEventListener('change', draw);

  function stopFireworksLoop() {
    if (fireworksRaf) { cancelAnimationFrame(fireworksRaf); fireworksRaf = 0; }
  }

  function stepFireworks(now: number) {
    const dt = Math.min(Math.max((now - fireworksLast) / 1000, 0), 0.05);
    fireworksLast = now;
    const stillActive = fireworks.update(dt);
    draw();
    if (stillActive) fireworksRaf = requestAnimationFrame(stepFireworks);
    else fireworksRaf = 0;
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  const raycaster = new Raycaster();
  const plane = new Plane(new Vector3(0, 1, 0), 0);
  const hit = new Vector3();

  function build(piece: Piece, material: MeshStandardMaterial): Mesh[] {
    return localBoxes(piece.assetId).map(local => {
      const box = worldTransform(local, piece);
      const mesh = new Mesh(new BoxGeometry(box.half[0] * 2, box.half[1] * 2, box.half[2] * 2), material);
      mesh.position.set(box.translation.x, box.translation.y, box.translation.z);
      mesh.quaternion.set(box.rotation.x, box.rotation.y, box.rotation.z, box.rotation.w);
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    });
  }

  function clearGroup(group: Group) {
    const materials = new Set<MeshStandardMaterial>();
    group.traverse(child => {
      if (!(child instanceof Mesh)) return;
      if (!child.userData.sharedAsset) child.geometry.dispose();
      if ((!child.userData.sharedAsset || child.userData.ownedMaterial) && child.material instanceof MeshStandardMaterial) {
        materials.add(child.material);
      }
    });
    for (const mat of materials) mat.dispose();
    group.clear();
  }

  function swapEnvironment() {
    if (!boardAdded && assets.has('grid_board')) {
      const boardGlb = assets.cloneBoard();
      if (boardGlb) {
        applyBoardWoodTexture(boardGlb, workbench.boardTex);
        scene.add(boardGlb);
        floorFallback.visible = false;
        boardAdded = true;
      }
    }
    if (!marbleAdded && assets.has('marble')) {
      const marbleGlb = assets.cloneMarble();
      if (marbleGlb) { marbleGroup.add(marbleGlb); marbleFallback.visible = false; marbleAdded = true; }
    }
  }

  function sync(fixed: Piece[], placed: Piece[], selectedId: string | null) {
    lastFixed = fixed; lastPlaced = placed; lastSelected = selectedId;
    clearGroup(piecesGroup);
    mechanisms.clear();
    const all = [...fixed, ...placed];
    for (const piece of all) {
      const support = createPieceSupports(piece);
      if (support) piecesGroup.add(support);
      const selected = piece.id === selectedId;
      const glb = assets.clonePiece(piece, selected);
      if (glb) {
        mechanisms.bind(piece, glb);
        piecesGroup.add(glb);
        continue;
      }
      const material = new MeshStandardMaterial({
        color: COLORS[piece.assetId] ?? '#9aa2a8',
        emissive: selected ? '#ffd27a' : '#000000',
        emissiveIntensity: selected ? 0.5 : 0,
      });
      for (const mesh of build(piece, material)) piecesGroup.add(mesh);
    }
    mechanisms.applyEditPoses(all);
    draw();
  }

  const assets = createAssetLibrary(() => { swapEnvironment(); sync(lastFixed, lastPlaced, lastSelected); });

  return {
    sync,
    setGhost(assetId: string | null, cell: { c: number; r: number } | null, yaw: number, steps: number, valid: boolean) {
      clearGroup(ghostGroup);
      if (!assetId || !cell) { draw(); return; }
      const ghost: Piece = { id: '__ghost__', assetId, cell, anchorHeightSteps: steps, yawQuarterTurns: yaw, params: {} };
      const material = new MeshStandardMaterial({
        color: valid ? '#3d9e38' : '#c0392b', transparent: true, opacity: 0.44, depthWrite: false,
      });
      for (const mesh of build(ghost, material)) ghostGroup.add(mesh);
      draw();
    },
    setBall(position: { x: number; y: number; z: number }) {
      marbleGroup.position.set(position.x, position.y, position.z);
      marbleGroup.quaternion.identity();
      draw();
    },
    frame() { controls.reset(); },
    setCameraPreset(preset: CameraPreset) { applyCameraPreset(camera, controls, preset, mid); draw(); },
    setCursor(cell: { c: number; r: number } | null) {
      cursorRing.visible = !!cell;
      if (cell) { const { x, z } = cellCenter(cell.c, cell.r); cursorRing.position.set(x, 0, z); }
      draw();
    },
    render(prev: SceneSnapshot, next: SceneSnapshot, alpha: number) {
      marbleGroup.position.copy(prev.position as Vector3).lerp(next.position as Vector3, alpha);
      const q = new Quaternion();
      marbleGroup.quaternion.copy(prev.rotation as Quaternion).slerp(q.copy(next.rotation as Quaternion), alpha);
      mechanisms.applySimulation(prev, next, alpha);
      draw();
    },
    mechanismState: () => mechanisms.debugState(),
    loadedAssets: () => assets.loadedIds(),
    celebrate(origin: { x: number; y: number; z: number }, reducedMotion = false) {
      stopFireworksLoop();
      fireworks.trigger(origin, reducedMotion);
      draw();
      if (!reducedMotion && fireworks.isActive()) {
        fireworksLast = performance.now();
        fireworksRaf = requestAnimationFrame(stepFireworks);
      }
    },
    clearCelebration() {
      stopFireworksLoop();
      fireworks.clear();
      draw();
    },
    fireworksActive: () => fireworks.isActive(),
    renderInfo() {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      return { gpu, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
    cellAt(clientX: number, clientY: number): { c: number; r: number } | null {
      const rect = canvas.getBoundingClientRect();
      const ndc = new Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      if (!raycaster.ray.intersectPlane(plane, hit)) return null;
      const c = Math.floor(hit.x / 0.2);
      const r = Math.floor(hit.z / 0.2);
      if (c < 0 || c >= 7 || r < 0 || r >= 7) return null;
      return { c, r };
    },
    project(c: number, r: number): { x: number; y: number } {
      const { x, z } = cellCenter(c, r);
      const v = new Vector3(x, 0, z).project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: ((v.x + 1) / 2) * rect.width, y: ((1 - v.y) / 2) * rect.height };
    },
    dispose() {
      stopFireworksLoop();
      fireworks.dispose();
      assets.dispose();
      workbench.dispose();
      envRT.dispose();
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
