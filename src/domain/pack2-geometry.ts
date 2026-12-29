// Geometria graybox pura (LocalBox[]) das 8 novas peças do Pack 2.
// Superfícies de rolagem coincidem com public/assets/glb/*.glb dentro de ±3 mm.
import type { LocalBox } from './geometry.ts';

function slabLocal(x0: number, y0: number, x1: number, y1: number, z: number, w: number, t: number): LocalBox {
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

export function conveyorBeltBoxes(): LocalBox[] {
  return [
    slabLocal(-0.10, 0.03, 0.10, 0.03, 0, 0.06, 0.016),
    { pos: [0, 0.038, -0.034], half: [0.098, 0.008, 0.004], tilt: 0 },
    { pos: [0, 0.038, 0.034], half: [0.098, 0.008, 0.004], tilt: 0 },
  ];
}

export function trampolineBoxes(): LocalBox[] {
  return [
    // Almofada principal: topo exato y=0.026
    { pos: [0, 0.013, 0], half: [0.070, 0.013, 0.070], tilt: 0 },
  ];
}

export function sidePuncherBoxes(): LocalBox[] {
  return [
    // Deck plano em y=0.030 (cobre passagem X e saída +Z)
    { pos: [0, 0.022, 0.022], half: [0.10, 0.008, 0.068], tilt: 0 },
    // Bloco do atuador em -Z (lado Norte em yaw=0)
    { pos: [0, 0.048, -0.068], half: [0.046, 0.034, 0.026], tilt: 0 },
  ];
}

export function bumperPrismBoxes(): LocalBox[] {
  return [
    // Deck plano em y=0.030
    { pos: [0, 0.022, 0], half: [0.095, 0.008, 0.095], tilt: 0 },
    // Lâmina diagonal 45°: yaw -45° leva +X local para (+1,+1), refletindo +X -> +Z
    { pos: [0, 0.059, 0], half: [0.088, 0.029, 0.013], tilt: 0, yaw: -Math.PI / 4 },
  ];
}

export function jumpRampBoxes(): LocalBox[] {
  const boxes: LocalBox[] = [];
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const x0 = -0.10 + 0.20 * t0;
    const x1 = -0.10 + 0.20 * t1;
    const y0 = 0.030 + 0.045 * Math.pow(t0, 1.65);
    const y1 = 0.030 + 0.045 * Math.pow(t1, 1.65);
    boxes.push(slabLocal(x0, y0, x1, y1, 0, 0.056, 0.012));
    boxes.push(slabLocal(x0, y0 + 0.015, x1, y1 + 0.015, -0.032, 0.008, 0.018));
    boxes.push(slabLocal(x0, y0 + 0.015, x1, y1 + 0.015, 0.032, 0.008, 0.018));
  }
  return boxes;
}

export function crossTrackBoxes(): LocalBox[] {
  return [
    // Deck completo em y=0.030 (zero frestas no cruzamento)
    { pos: [0, 0.022, 0], half: [0.10, 0.008, 0.10], tilt: 0 },
    // 4 batentes de canto deixando corredores ±0.036 livres em X e Z
    { pos: [-0.064, 0.034, -0.064], half: [0.028, 0.014, 0.028], tilt: 0 },
    { pos: [0.064, 0.034, -0.064], half: [0.028, 0.014, 0.028], tilt: 0 },
    { pos: [-0.064, 0.034, 0.064], half: [0.028, 0.014, 0.028], tilt: 0 },
    { pos: [0.064, 0.034, 0.064], half: [0.028, 0.014, 0.028], tilt: 0 },
  ];
}

export function pinballBumperBoxes(): LocalBox[] {
  return [
    // Deck plano em y=0.030
    { pos: [0, 0.022, 0], half: [0.095, 0.008, 0.095], tilt: 0 },
    // Núcleo cilíndrico aproximado por 2 caixas octogonais (raio efetivo ~0.045)
    { pos: [0, 0.055, 0], half: [0.032, 0.025, 0.032], tilt: 0 },
    { pos: [0, 0.055, 0], half: [0.032, 0.025, 0.032], tilt: 0, yaw: Math.PI / 4 },
  ];
}

export function boostPadBoxes(): LocalBox[] {
  return [
    slabLocal(-0.10, 0.03, 0.10, 0.03, 0, 0.062, 0.016),
    { pos: [0, 0.038, -0.034], half: [0.10, 0.008, 0.004], tilt: 0 },
    { pos: [0, 0.038, 0.034], half: [0.10, 0.008, 0.004], tilt: 0 },
  ];
}
