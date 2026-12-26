// Renderização do editor: grade 7×7, GLBs finais com fallback graybox, prévia/ghost,
// realce de seleção e a esfera. Sem lógica de regras; a UI dispara comandos.
import {
  BoxGeometry, DirectionalLight, GridHelper, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  OrthographicCamera, Plane, PMREMGenerator, Quaternion, Raycaster, Scene, SphereGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ballRadius, boardWidth, cellCenter } from '../domain/catalog.ts';
import { localBoxes, worldTransform } from '../domain/geometry.ts';
import type { Piece } from '../domain/scene.ts';
import type { SceneSnapshot } from '../physics/scene.ts';
import { createAssetLibrary } from './assets.ts';
import { applyCameraPreset, createCursorRing } from './camera.ts';
import type { CameraPreset } from '../ui/preferences.ts';

const COLORS: Record<string, string> = {
  ball_start: '#f18a23',
  slope_track: '#bfc6c8',
  straight_track: '#a8b7c4',
  curved_track: '#546b82',
  goal: '#3d8b50',
};

const mid = boardWidth / 2;

export function showEditor(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.35;
  pmrem.dispose();
  const camera = new OrthographicCamera();
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minPolarAngle = 0.4;
  controls.maxPolarAngle = 1.25;
  controls.minZoom = 0.8;
  controls.maxZoom = 2.5;
  applyCameraPreset(camera, controls, 'iso', mid);

  const key = new DirectionalLight(0xfff2df, 2.3);
  key.position.set(3, 5, -2);
  key.target.position.copy(controls.target);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, far: 10 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.001;
  scene.add(key, key.target, new HemisphereLight(0xffffff, 0xe1d8cb, 0.95));

  const base = new Mesh(new BoxGeometry(1.48, 0.08, 1.48), new MeshStandardMaterial({ color: '#263b55' }));
  base.position.set(mid, -0.08, mid);
  scene.add(base);
  const floor = new Mesh(
    new BoxGeometry(boardWidth, 0.04, boardWidth),
    new MeshStandardMaterial({ color: '#d6b183', roughness: 0.9 }),
  );
  floor.position.set(mid, -0.02, mid);
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new GridHelper(boardWidth, 7, '#916f50', '#916f50');
  grid.position.set(mid, 0.001, mid);
  scene.add(grid);

  const piecesGroup = new Group();
  const ghostGroup = new Group();
  const cursorRing = createCursorRing();
  scene.add(piecesGroup, ghostGroup, cursorRing);

  const marbleGroup = new Group();
  const marbleFallback = new Mesh(new SphereGeometry(ballRadius), new MeshStandardMaterial({ color: '#f68a17', roughness: 0.3 }));
  marbleFallback.add(new Mesh(new SphereGeometry(ballRadius * 1.006, 32, 6, 0, Math.PI * 2, 1.41, 0.32),
    new MeshStandardMaterial({ color: '#fff5da' })));
  marbleFallback.castShadow = true;
  marbleGroup.add(marbleFallback);
  scene.add(marbleGroup);

  let boardAdded = false;
  let marbleAdded = false;
  let lastFixed: Piece[] = [];
  let lastPlaced: Piece[] = [];
  let lastSelected: string | null = null;

  function draw() { renderer.render(scene, camera); }
  controls.addEventListener('change', draw);

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const scale = Math.min(w / 2.25, h / 1.72);
    camera.right = w / (2 * scale);
    camera.left = -camera.right;
    camera.top = h / (2 * scale);
    camera.bottom = -camera.top;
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
      if (boardGlb) { scene.add(boardGlb); base.visible = floor.visible = false; boardAdded = true; }
    }
    if (!marbleAdded && assets.has('marble')) {
      const marbleGlb = assets.cloneMarble();
      if (marbleGlb) { marbleGroup.add(marbleGlb); marbleFallback.visible = false; marbleAdded = true; }
    }
  }

  function sync(fixed: Piece[], placed: Piece[], selectedId: string | null) {
    lastFixed = fixed; lastPlaced = placed; lastSelected = selectedId;
    clearGroup(piecesGroup);
    for (const piece of [...fixed, ...placed]) {
      const selected = piece.id === selectedId;
      const glb = assets.clonePiece(piece, selected);
      if (glb) { piecesGroup.add(glb); continue; }
      const material = new MeshStandardMaterial({
        color: COLORS[piece.assetId] ?? '#9aa2a8',
        emissive: selected ? '#ffd27a' : '#000000',
        emissiveIntensity: selected ? 0.5 : 0,
      });
      for (const mesh of build(piece, material)) piecesGroup.add(mesh);
    }
    draw();
  }

  const assets = createAssetLibrary(() => { swapEnvironment(); sync(lastFixed, lastPlaced, lastSelected); });

  return {
    sync,
    setGhost(assetId: string | null, cell: { c: number; r: number } | null, yaw: number, steps: number, valid: boolean) {
      clearGroup(ghostGroup);
      if (!assetId || !cell) { draw(); return; }
      const ghost: Piece = {
        id: '__ghost__', assetId, cell, anchorHeightSteps: steps, yawQuarterTurns: yaw, params: {},
      };
      const material = new MeshStandardMaterial({
        color: valid ? '#3d8b50' : '#c0392b', transparent: true, opacity: 0.4, depthWrite: false,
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
      draw();
    },
    loadedAssets: () => assets.loadedIds(),
    renderInfo() {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      return { gpu, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
    cellAt(clientX: number, clientY: number): { c: number; r: number } | null {
      const rect = canvas.getBoundingClientRect();
      const ndc = new Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      if (!raycaster.ray.intersectPlane(plane, hit)) return null;
      const c = Math.floor(hit.x / 0.2);
      const r = Math.floor(hit.z / 0.2);
      if (c < 0 || c >= 7 || r < 0 || r >= 7) return null;
      return { c, r };
    },
    // Projeta o centro de uma célula para pixels relativos ao canvas (uso em tooltips e testes).
    project(c: number, r: number): { x: number; y: number } {
      const { x, z } = cellCenter(c, r);
      const v = new Vector3(x, 0, z).project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: ((v.x + 1) / 2) * rect.width, y: ((1 - v.y) / 2) * rect.height };
    },
    dispose() {
      assets.dispose();
      envRT.dispose();
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
    },
  };
}
