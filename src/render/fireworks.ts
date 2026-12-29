// Fogos de artifício 3D comemorativos disparados acima do copo verde (goal) ao capturar a bola.
// Puramente visual; suporta modo movimento reduzido (coroa estática de faíscas).
import { Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three';

type Origin = { x: number; y: number; z: number };

type Particle = {
  mesh: Mesh;
  vel: Vector3;
  age: number;
  maxAge: number;
  burstDelay: number;
  origin: Vector3;
  launched: boolean;
};

type Ring = {
  mesh: Mesh;
  mat: MeshBasicMaterial;
  age: number;
  maxAge: number;
  startY: number;
};

const PALETTE = ['#ffd43b', '#ff6b1a', '#34d058', '#2589ff', '#ff4d8d', '#fff8dc'];
const BURST_OFFSETS: Array<{ delay: number; dx: number; dy: number; dz: number; colorA: string; colorB: string }> = [
  { delay: 0.0, dx: 0.0, dy: 0.28, dz: 0.0, colorA: '#ffd43b', colorB: '#ff6b1a' },
  { delay: 0.36, dx: -0.14, dy: 0.38, dz: -0.09, colorA: '#34d058', colorB: '#fff8dc' },
  { delay: 0.72, dx: 0.14, dy: 0.40, dz: 0.10, colorA: '#2589ff', colorB: '#ff4d8d' },
];
const PARTICLES_PER_BURST = 36;
const GRAVITY = -2.6;
const DRAG = 1.65;

export function createFireworks() {
  const group = new Group();
  const sphereGeo = new SphereGeometry(0.011, 8, 8);
  const ringGeo = new TorusGeometry(0.075, 0.0045, 10, 40);
  ringGeo.rotateX(Math.PI / 2);

  let particles: Particle[] = [];
  let rings: Ring[] = [];
  let materials: MeshBasicMaterial[] = [];
  let elapsed = 0;
  let duration = 0;
  let active = false;
  let staticMode = false;

  function clear() {
    for (const mat of materials) mat.dispose();
    materials = [];
    particles = [];
    rings = [];
    group.clear();
    elapsed = 0;
    duration = 0;
    active = false;
    staticMode = false;
  }

  function makeMat(hex: string, opacity = 1) {
    const mat = new MeshBasicMaterial({ color: hex, transparent: true, opacity });
    materials.push(mat);
    return mat;
  }

  function spawnStaticCrown(origin: Origin) {
    const crownRadius = 0.095;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const mat = makeMat(PALETTE[i % PALETTE.length]!, 0.95);
      const mesh = new Mesh(sphereGeo, mat);
      mesh.position.set(
        origin.x + Math.cos(a) * crownRadius,
        origin.y + 0.14 + (i % 2 === 0 ? 0.03 : 0),
        origin.z + Math.sin(a) * crownRadius,
      );
      mesh.scale.setScalar(0.9);
      mesh.userData.sharedAsset = true;
      group.add(mesh);
    }
    const ringMat = makeMat('#ffd43b', 0.85);
    const ring = new Mesh(ringGeo, ringMat);
    ring.position.set(origin.x, origin.y + 0.055, origin.z);
    ring.scale.setScalar(1.15);
    ring.userData.sharedAsset = true;
    group.add(ring);
    active = false;
    staticMode = true;
  }

  function trigger(origin: Origin, reducedMotion = false) {
    clear();
    if (reducedMotion) {
      spawnStaticCrown(origin);
      return;
    }
    active = true;
    elapsed = 0;
    duration = 2.6;

    for (let r = 0; r < 2; r++) {
      const mat = makeMat(r === 0 ? '#ffd43b' : '#34d058', 0.92);
      const mesh = new Mesh(ringGeo, mat);
      mesh.position.set(origin.x, origin.y + 0.025, origin.z);
      mesh.userData.sharedAsset = true;
      group.add(mesh);
      rings.push({ mesh, mat, age: -r * 0.28, maxAge: 1.15, startY: origin.y + 0.025 });
    }

    for (let b = 0; b < BURST_OFFSETS.length; b++) {
      const burst = BURST_OFFSETS[b]!;
      const bOrigin = new Vector3(origin.x + burst.dx, origin.y + burst.dy, origin.z + burst.dz);
      for (let i = 0; i < PARTICLES_PER_BURST; i++) {
        // Distribuição esférica Fibonacci determinística + variação leve para buquês nítidos
        const t = (i + 0.5) / PARTICLES_PER_BURST;
        const phi = Math.acos(1 - 2 * t);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + b * 0.8;
        const speed = 0.42 + ((i * 37 + b * 13) % 10) * 0.048;
        const vel = new Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 0.28,
          Math.sin(phi) * Math.sin(theta) * speed,
        );
        const color = i % 3 === 0 ? '#fff8dc' : i % 2 === 0 ? burst.colorA : burst.colorB;
        const mat = makeMat(color, 1);
        const mesh = new Mesh(sphereGeo, mat);
        mesh.position.copy(bOrigin);
        mesh.visible = false;
        mesh.userData.sharedAsset = true;
        group.add(mesh);
        particles.push({
          mesh,
          vel,
          age: 0,
          maxAge: 1.35 + (i % 5) * 0.12,
          burstDelay: burst.delay,
          origin: bOrigin,
          launched: false,
        });
      }
    }
    // Avança 0.08s iniciais para o primeiro frame já exibir a explosão luminosa
    update(0.08);
  }

  function update(dt: number): boolean {
    if (!active) return false;
    const step = Math.min(Math.max(dt, 0), 0.05);
    elapsed += step;

    for (const r of rings) {
      r.age += step;
      if (r.age < 0) {
        r.mesh.visible = false;
        continue;
      }
      const p = Math.min(1, r.age / r.maxAge);
      r.mesh.visible = p < 1;
      const scale = 0.8 + p * 2.2;
      r.mesh.scale.setScalar(scale);
      r.mesh.position.y = r.startY + p * 0.16;
      r.mat.opacity = (1 - p) * 0.9;
    }

    let alive = false;
    for (const pt of particles) {
      if (elapsed < pt.burstDelay) {
        alive = true;
        continue;
      }
      if (!pt.launched) {
        pt.launched = true;
        pt.mesh.visible = true;
        pt.mesh.position.copy(pt.origin);
      }
      pt.age += step;
      if (pt.age >= pt.maxAge) {
        pt.mesh.visible = false;
        continue;
      }
      alive = true;
      pt.vel.y += GRAVITY * step;
      const damp = Math.max(0, 1 - DRAG * step);
      pt.vel.x *= damp;
      pt.vel.z *= damp;
      pt.mesh.position.addScaledVector(pt.vel, step);
      const life = 1 - pt.age / pt.maxAge;
      const mat = pt.mesh.material as MeshBasicMaterial;
      mat.opacity = Math.min(1, life * 1.3);
      pt.mesh.scale.setScalar(0.35 + life * 0.95);
    }

    if (!alive || elapsed >= duration) {
      clear();
      return false;
    }
    return true;
  }

  return {
    group,
    trigger,
    update,
    clear,
    isActive: () => active,
    isVisible: () => active || staticMode,
    dispose() {
      clear();
      sphereGeo.dispose();
      ringGeo.dispose();
    },
  };
}
