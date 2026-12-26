// Presets de câmera e anel de cursor para navegação acessível por teclado (P7).
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, type OrthographicCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CameraPreset } from '../ui/preferences.ts';

export const CAMERA_ORDER: CameraPreset[] = ['iso', 'top', 'side'];

export function cameraPosition(preset: CameraPreset, mid: number): [number, number, number] {
  switch (preset) {
    case 'top': return [mid, 3.8, mid + 0.05];
    case 'side': return [mid, 0.9, mid + 3.2];
    case 'iso':
    default: return [mid - 2, 2.5, mid + 2];
  }
}

export function applyCameraPreset(
  camera: OrthographicCamera,
  controls: OrbitControls,
  preset: CameraPreset,
  mid: number,
): void {
  const [x, y, z] = cameraPosition(preset, mid);
  camera.position.set(x, y, z);
  controls.target.set(mid, 0, mid);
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
