// Presets de câmera em perspectiva de estúdio (estilo referencia-whizzball.jpg)
// e anel de cursor acessível para navegação por teclado (P7).
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPreset } from '../ui/preferences.ts';

export const CAMERA_ORDER: CameraPreset[] = ['iso', 'top', 'side'];

export function cameraPosition(preset: CameraPreset, mid: number): [number, number, number] {
  switch (preset) {
    case 'top': return [mid, 2.75, mid + 0.04];
    case 'side': return [mid, 0.34, mid + 2.18];
    case 'iso':
    default: return [mid, 1.56, mid + 2.36];
  }
}

export function cameraTarget(preset: CameraPreset, mid: number): [number, number, number] {
  switch (preset) {
    case 'side': return [mid, 0.09, mid];
    case 'top': return [mid, 0.0, mid];
    case 'iso':
    default: return [mid, 0.0, mid + 0.14];
  }
}

export function applyCameraPreset(
  camera: PerspectiveCamera,
  controls: OrbitControls,
  preset: CameraPreset,
  mid: number,
): void {
  const [x, y, z] = cameraPosition(preset, mid);
  const [tx, ty, tz] = cameraTarget(preset, mid);
  camera.position.set(x, y, z);
  controls.target.set(tx, ty, tz);
  controls.update();
  controls.saveState();
}

export function createCursorRing(): Group {
  const group = new Group();
  const mat = new MeshBasicMaterial({ color: '#f18a23' });
  const span = 0.19;
  const thick = 0.012;
  const height = 0.006;
  const half = span / 2;
  const bars: Array<[number, number, number, number]> = [
    [0, -half, span, thick],
    [0, half, span, thick],
    [-half, 0, thick, span],
    [half, 0, thick, span],
  ];
  for (const [x, z, sx, sz] of bars) {
    const mesh = new Mesh(new BoxGeometry(sx, height, sz), mat);
    mesh.position.set(x, 0.004, z);
    group.add(mesh);
  }
  group.visible = false;
  return group;
}
