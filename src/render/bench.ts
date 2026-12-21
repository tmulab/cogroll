import {
  BoxGeometry, DirectionalLight, GridHelper, HemisphereLight, Mesh, MeshStandardMaterial,
  OrthographicCamera, Quaternion, Scene, SphereGeometry, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mid, radius, solids, width } from '../domain/bench.ts';
import type { Snapshot } from '../physics/session.ts';

export function showBench(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  const camera = new OrthographicCamera();
  camera.position.set(mid - 2, 2.5, mid + 2);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(mid, 0, mid);
  controls.enablePan = false;
  controls.minPolarAngle = 0.4;
  controls.maxPolarAngle = 1.25;
  controls.minZoom = 0.8;
  controls.maxZoom = 2.5;
  controls.update();
  controls.saveState();
  const key = new DirectionalLight(0xfff2df, 2.3);
  key.position.set(3, 5, -2);
  key.target.position.copy(controls.target);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, far: 10 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.001;
  scene.add(key, key.target, new HemisphereLight(0xffffff, 0xe1d8cb, 1.6));

  const colors = { ground: '#d6b183', ramp: '#bfc6c8', rail: '#263b55', terrain: '#546b82', goal: '#3d8b50' };
  const base = new Mesh(new BoxGeometry(1.48, 0.08, 1.48), new MeshStandardMaterial({ color: '#263b55' }));
  base.position.set(mid, -0.08, mid);
  scene.add(base);
  for (const { size, center, tilt, part } of solids) {
    const mesh = new Mesh(new BoxGeometry(...size), new MeshStandardMaterial({ color: colors[part] }));
    mesh.position.set(...center);
    mesh.rotation.z = tilt ?? 0;
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  const grid = new GridHelper(width, 7, '#916f50', '#916f50');
  grid.position.set(mid, 0.0003, mid);
  scene.add(grid);
  const marble = new Mesh(new SphereGeometry(radius), new MeshStandardMaterial({ color: '#f68a17', roughness: 0.3 }));
  const stripe = new Mesh(new SphereGeometry(radius * 1.006, 32, 6, 0, Math.PI * 2, 1.41, 0.32),
    new MeshStandardMaterial({ color: '#fff5da' }));
  marble.add(stripe);
  marble.castShadow = true;
  scene.add(marble);

  function draw() { renderer.render(scene, camera); }
  controls.addEventListener('change', draw);
  canvas.addEventListener('keydown', event => {
    switch (event.key) {
      case 'ArrowLeft': controls.rotateLeft(0.15); break;
      case 'ArrowRight': controls.rotateLeft(-0.15); break;
      case 'ArrowUp': controls.rotateUp(0.12); break;
      case 'ArrowDown': controls.rotateUp(-0.12); break;
      case '+': controls.dollyIn(1.1); break;
      case '-': controls.dollyOut(1.1); break;
      default: return;
    }
    event.preventDefault();
    controls.update();
  });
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
  new ResizeObserver(resize).observe(canvas);
  const rotation = new Quaternion();
  return {
    frame() { controls.reset(); },
    render(prev: Snapshot, next: Snapshot, alpha: number) {
      marble.position.copy(prev.position).lerp(next.position, alpha);
      marble.quaternion.copy(prev.rotation).slerp(rotation.copy(next.rotation), alpha);
      draw();
    },
  };
}
