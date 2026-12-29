// Driver visual dos mecanismos móveis (GLB): múltiplas molas, sopradores,
// cancela articulada e peças animadas do Pack 2 (esteira, trampolim, soco lateral,
// bumper pinball e turbo). Puramente visual (lê snapshots Rapier).
import { CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, TubeGeometry, Vector3, type Object3D } from 'three';
import type { Piece } from '../domain/scene.ts';
import type { SceneSnapshot } from '../physics/scene.ts';
import { springParams } from '../mechanisms/spring.ts';
import { fanParams } from '../mechanisms/wind.ts';

type SpringBinding = {
  pieceId: string;
  assembly: Object3D | null;
  spring: Object3D | null;
  plate: Object3D | null;
  latch: Object3D | null;
  basePlateX: number;
  restSpringLen: number;
};

type FanBinding = {
  pieceId: string;
  rotor: Object3D | null;
  nozzle: Object3D | null;
  ribbons: Group;
};

type GateBinding = { pieceId: string; gate: Object3D | null };
type RollerBinding = { pieceId: string; a: Object3D | null; b: Object3D | null };
type PadBinding = { pieceId: string; pad: Object3D | null; baseY: number };
type PunchBinding = { pieceId: string; punch: Object3D | null; baseZ: number };
type CapBinding = { pieceId: string; cap: Object3D | null; baseY: number };

const REST_SPRING_LEN = 0.054;
const VISUAL_GAIN = 1.45;

function makeWindRibbons(): Group {
  const g = new Group();
  g.position.set(0.055, 0.050, 0);
  const mat = new MeshBasicMaterial({
    color: '#2589ff',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const zOff = (i - 1) * 0.015;
    const yOff = i === 1 ? 0.004 : -0.003;
    const pts = [
      new Vector3(0.0, yOff, zOff),
      new Vector3(0.14, yOff + (i % 2 === 0 ? 0.009 : -0.008), zOff * 1.1),
      new Vector3(0.30, yOff - (i % 2 === 0 ? 0.008 : -0.009), zOff * 1.3),
      new Vector3(0.46, yOff + 0.003, zOff * 1.5),
    ];
    const geo = new TubeGeometry(new CatmullRomCurve3(pts), 22, 0.0035, 6, false);
    const mesh = new Mesh(geo, mat);
    mesh.userData.sharedAsset = false;
    g.add(mesh);
  }
  g.visible = false;
  return g;
}

export function createMechanismAnimator() {
  const springs = new Map<string, SpringBinding>();
  const fans = new Map<string, FanBinding>();
  const gates = new Map<string, GateBinding>();
  const rollers = new Map<string, RollerBinding>();
  const pads = new Map<string, PadBinding>();
  const punches = new Map<string, PunchBinding>();
  const caps = new Map<string, CapBinding>();

  function clear() {
    springs.clear();
    fans.clear();
    gates.clear();
    rollers.clear();
    pads.clear();
    punches.clear();
    caps.clear();
  }

  function bind(piece: Piece, root: Object3D) {
    switch (piece.assetId) {
      case 'spring_launcher': {
        const plate = root.getObjectByName('mov_plate') ?? null;
        springs.set(piece.id, {
          pieceId: piece.id,
          assembly: root.getObjectByName('mov_assembly') ?? null,
          spring: root.getObjectByName('vis_spring') ?? null,
          plate,
          latch: root.getObjectByName('mov_latch') ?? null,
          basePlateX: plate ? plate.position.x : -0.004,
          restSpringLen: REST_SPRING_LEN,
        });
        break;
      }
      case 'fan': {
        const ribbons = makeWindRibbons();
        root.add(ribbons);
        fans.set(piece.id, {
          pieceId: piece.id,
          rotor: root.getObjectByName('mov_rotor') ?? null,
          nozzle: root.getObjectByName('mov_nozzle') ?? null,
          ribbons,
        });
        break;
      }
      case 'ball_start':
        gates.set(piece.id, { pieceId: piece.id, gate: root.getObjectByName('mov_release_gate') ?? null });
        break;
      case 'conveyor_belt':
        rollers.set(piece.id, {
          pieceId: piece.id,
          a: root.getObjectByName('mov_roller_a') ?? null,
          b: root.getObjectByName('mov_roller_b') ?? null,
        });
        break;
      case 'trampoline': {
        const pad = root.getObjectByName('mov_pad') ?? null;
        pads.set(piece.id, { pieceId: piece.id, pad, baseY: pad ? pad.position.y : 0.026 });
        break;
      }
      case 'side_puncher': {
        const punch = root.getObjectByName('mov_punch') ?? null;
        punches.set(piece.id, { pieceId: piece.id, punch, baseZ: punch ? punch.position.z : -0.038 });
        break;
      }
      case 'pinball_bumper': {
        const cap = root.getObjectByName('mov_cap') ?? null;
        caps.set(piece.id, { pieceId: piece.id, cap, baseY: cap ? cap.position.y : 0.030 });
        break;
      }
    }
  }

  function applyEditPoses(pieces: Piece[], locks?: Record<string, Record<string, unknown>>) {
    const byId = new Map(pieces.map(p => [p.id, p]));
    for (const [id, b] of springs) {
      const piece = byId.get(id);
      if (!piece) continue;
      const p = springParams(piece, locks?.spring_launcher);
      if (b.assembly) b.assembly.rotation.z = p.angleDeg * Math.PI / 180;
      if (b.plate) b.plate.position.x = b.basePlateX;
      if (b.spring) b.spring.scale.x = 1;
      if (b.latch) b.latch.rotation.z = 0;
    }
    for (const [id, b] of fans) {
      const piece = byId.get(id);
      if (!piece) continue;
      const p = fanParams(piece, locks?.fan);
      if (b.rotor) b.rotor.rotation.z = 0;
      if (b.nozzle) b.nozzle.rotation.y = -p.nozzleYawOffsetDeg * Math.PI / 180;
      b.ribbons.rotation.y = -p.nozzleYawOffsetDeg * Math.PI / 180;
      b.ribbons.visible = false;
    }
    for (const b of gates.values()) if (b.gate) b.gate.rotation.z = 0;
    for (const b of rollers.values()) {
      if (b.a) b.a.rotation.z = 0;
      if (b.b) b.b.rotation.z = 0;
    }
    for (const b of pads.values()) if (b.pad) { b.pad.position.y = b.baseY; b.pad.scale.set(1, 1, 1); }
    for (const b of punches.values()) if (b.punch) b.punch.position.z = b.baseZ;
    for (const b of caps.values()) if (b.cap) { b.cap.position.y = b.baseY; b.cap.scale.set(1, 1, 1); }
  }

  function applySimulation(prev: SceneSnapshot, next: SceneSnapshot, alpha: number) {
    const prevSprings = new Map((prev.mechanisms?.springs ?? []).map(s => [s.pieceId, s]));
    for (const spNext of next.mechanisms?.springs ?? []) {
      const b = springs.get(spNext.pieceId);
      if (!b) continue;
      const spPrev = prevSprings.get(spNext.pieceId);
      const s0 = spPrev?.stroke ?? spNext.stroke;
      const l0 = spPrev?.latchOpen ?? spNext.latchOpen;
      const stroke = s0 + (spNext.stroke - s0) * alpha;
      const latchOpen = l0 + (spNext.latchOpen - l0) * alpha;
      const visualStroke = Math.max(-0.044, Math.min(0.024, stroke * VISUAL_GAIN));
      if (b.assembly) b.assembly.rotation.z = spNext.angleDeg * Math.PI / 180;
      if (b.plate) b.plate.position.x = b.basePlateX + visualStroke;
      if (b.spring) b.spring.scale.x = Math.max(0.28, (b.restSpringLen + visualStroke) / b.restSpringLen);
      if (b.latch) b.latch.rotation.z = -latchOpen * 1.45;
    }
    const t = prev.tick + (next.tick - prev.tick) * alpha;
    for (const fn of next.mechanisms?.fans ?? []) {
      const b = fans.get(fn.pieceId);
      if (!b) continue;
      if (b.rotor) b.rotor.rotation.z = -(t / 120) * fn.airSpeed * 9.0;
      if (b.nozzle) b.nozzle.rotation.y = -fn.nozzleYawOffsetDeg * Math.PI / 180;
      b.ribbons.rotation.y = -fn.nozzleYawOffsetDeg * Math.PI / 180;
      b.ribbons.visible = fn.airSpeed > 0.05;
      b.ribbons.scale.x = 0.65 + 0.14 * Math.sin(t * 0.25) + fn.airSpeed * 0.05;
    }
    for (const p2 of next.mechanisms?.pack2 ?? []) {
      if (p2.assetId === 'conveyor_belt') {
        const b = rollers.get(p2.pieceId);
        if (!b) continue;
        const ang = -(t / 120) * (p2.beltSpeed ?? 1.4) * 14.0;
        if (b.a) b.a.rotation.z = ang;
        if (b.b) b.b.rotation.z = ang;
      } else if (p2.assetId === 'trampoline') {
        const b = pads.get(p2.pieceId);
        if (!b?.pad) continue;
        const bounce = Math.sin(p2.pulse * Math.PI) * 0.010;
        b.pad.position.y = b.baseY - bounce;
        b.pad.scale.set(1 + p2.pulse * 0.08, 1 - p2.pulse * 0.14, 1 + p2.pulse * 0.08);
      } else if (p2.assetId === 'side_puncher') {
        const b = punches.get(p2.pieceId);
        if (!b?.punch) continue;
        const extend = Math.sin(Math.min(1, p2.pulse * 1.4) * Math.PI) * 0.056;
        b.punch.position.z = b.baseZ + extend;
      } else if (p2.assetId === 'pinball_bumper') {
        const b = caps.get(p2.pieceId);
        if (!b?.cap) continue;
        const s = 1 + p2.pulse * 0.16;
        b.cap.scale.set(s, 1 + p2.pulse * 0.10, s);
        b.cap.position.y = b.baseY + p2.pulse * 0.008;
      }
    }
    const gateOpen = Math.min(1, next.tick / 14);
    for (const b of gates.values()) if (b.gate) b.gate.rotation.z = gateOpen * 0.85;
  }

  function debugState() {
    const springsOut = [...springs.values()].map(sp => ({
      pieceId: sp.pieceId,
      plateX: sp.plate ? Number(sp.plate.position.x.toFixed(4)) : null,
      springScaleX: sp.spring ? Number(sp.spring.scale.x.toFixed(4)) : null,
      latchRotZ: sp.latch ? Number(sp.latch.rotation.z.toFixed(4)) : null,
      assemblyRotZ: sp.assembly ? Number(sp.assembly.rotation.z.toFixed(4)) : null,
    }));
    const fansOut = [...fans.values()].map(fn => ({
      pieceId: fn.pieceId,
      rotorRotZ: fn.rotor ? Number(fn.rotor.rotation.z.toFixed(4)) : null,
      nozzleRotY: fn.nozzle ? Number(fn.nozzle.rotation.y.toFixed(4)) : null,
    }));
    return { springs: springsOut, fans: fansOut, spring: springsOut[0] ?? null, fan: fansOut[0] ?? null };
  }

  return { clear, bind, applyEditPoses, applySimulation, debugState };
}
