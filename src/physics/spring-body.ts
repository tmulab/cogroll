// Conjunto dinâmico da mola lançadora no Rapier: âncora rotacionada no eixo de lançamento,
// placa batedora guiada por junta prismática (curso limitado [-compression, 0]), trava
// frontal cinemática e coreografia mecânica (idle → cocking/recuo → firing → launched/rebote).
import RAPIER from '@dimforge/rapier3d-compat';
import { cellCenter, heightStep, rotatePlanar } from '../domain/catalog.ts';
import { mulQ, rotY, rotZ } from '../domain/geometry.ts';
import type { Piece } from '../domain/scene.ts';
import { inSpringCradle, PLATE_MASS, springForce, springParams } from '../mechanisms/spring.ts';

export type Point = { x: number; y: number; z: number };
export type LaunchEvent = { tick: number; position: Point; speed: number };
export type SpringPhase = 'idle' | 'cocking' | 'firing' | 'launched';

export type SpringVisualState = {
  pieceId: string;
  phase: SpringPhase;
  stroke: number;
  compression: number;
  angleDeg: number;
  latchOpen: number;
};

// Duração da fase de recuo/carregamento antes do disparo (36 ticks = 0,30 s sim / ~0,60 s tela).
export const COCK_TICKS = 36;

export type SpringRig = {
  pieceId: string;
  params: ReturnType<typeof springParams>;
  seatWorld: Point;
  axis: Point;
  startPlate: Point;
  restPlateWorld: Point;
  plate: RAPIER.RigidBody;
  plateCollider: RAPIER.Collider;
  gate: RAPIER.RigidBody;
  phase: SpringPhase;
  cockTick: number;
  launchTick: number | null;
  latched: boolean;
  launched: boolean;
  launchEvent: LaunchEvent | null;
};

// Centro nominal do assento onde a esfera repousa contra a trava frontal no berço com rasgo.
export function springSeatWorld(piece: Piece): Point {
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const [lx, lz] = rotatePlanar(0.040, 0, piece.yawQuarterTurns);
  return {
    x: x + lx,
    y: piece.anchorHeightSteps * heightStep + 0.045,
    z: z + lz,
  };
}

export function createSpringRig(
  world: RAPIER.World,
  piece: Piece,
  params: ReturnType<typeof springParams>,
  ballRadius: number,
): SpringRig {
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const rootY = piece.anchorHeightSteps * heightStep;
  const theta = params.angleDeg * Math.PI / 180;
  const yawRad = piece.yawQuarterTurns * Math.PI / 2;
  const axis: Point = {
    x: Math.cos(yawRad) * Math.cos(theta),
    y: Math.sin(theta),
    z: Math.sin(yawRad) * Math.cos(theta),
  };

  const seatWorld = springSeatWorld(piece);
  const [gx, gz] = rotatePlanar(0.065, 0, piece.yawQuarterTurns);
  const gate = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(x + gx, rootY + 0.052, z + gz)
      .setRotation(rotY(-yawRad)),
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.004, 0.022, 0.028).setFriction(0.5).setRestitution(0.05),
    gate,
  );

  const plateHalfX = 0.004;
  const startOffset = ballRadius + plateHalfX + 0.004;
  const startPlate: Point = {
    x: seatWorld.x - startOffset * axis.x,
    y: seatWorld.y - startOffset * axis.y,
    z: seatWorld.z - startOffset * axis.z,
  };
  const restPlateWorld: Point = {
    x: startPlate.x + params.compression * axis.x,
    y: startPlate.y + params.compression * axis.y,
    z: startPlate.z + params.compression * axis.z,
  };

  const plateRot = mulQ(rotY(-yawRad), rotZ(theta));
  const anchor = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed()
      .setTranslation(restPlateWorld.x, restPlateWorld.y, restPlateWorld.z)
      .setRotation(plateRot),
  );
  const plate = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(startPlate.x, startPlate.y, startPlate.z)
      .setRotation(plateRot)
      .setGravityScale(0)
      .setLinearDamping(0.05)
      .setCcdEnabled(true),
  );
  const plateCollider = world.createCollider(
    RAPIER.ColliderDesc.cuboid(plateHalfX, 0.010, 0.010)
      .setMass(PLATE_MASS)
      .setFriction(0.05)
      .setRestitution(0.1)
      .setSensor(true),
    plate,
  );

  const jd = RAPIER.JointData.prismatic({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 });
  jd.limitsEnabled = true;
  jd.limits = [-params.compression, 0];
  world.createImpulseJoint(jd, anchor, plate, true);

  return {
    pieceId: piece.id,
    params,
    seatWorld,
    axis,
    startPlate,
    restPlateWorld,
    plate,
    plateCollider,
    gate,
    phase: 'idle',
    cockTick: 0,
    launchTick: null,
    latched: true,
    launched: false,
    launchEvent: null,
  };
}

function plateDisp(rig: SpringRig): number {
  const pp = rig.plate.translation();
  return (pp.x - rig.restPlateWorld.x) * rig.axis.x
    + (pp.y - rig.restPlateWorld.y) * rig.axis.y
    + (pp.z - rig.restPlateWorld.z) * rig.axis.z;
}

export function stepSpringRig(rig: SpringRig, ball: RAPIER.RigidBody, tick: number): void {
  const bp = ball.translation();
  const bv = ball.linvel();
  const speed = Math.hypot(bv.x, bv.y, bv.z);

  if (rig.phase === 'idle') {
    rig.plate.setTranslation(rig.startPlate, true);
    rig.plate.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rig.plate.resetForces(true);
    if (inSpringCradle(bp, rig.seatWorld, speed)) {
      rig.phase = 'cocking';
      rig.cockTick = 0;
      rig.plateCollider.setSensor(false);
    }
    return;
  }

  if (rig.phase === 'cocking') {
    rig.plate.setTranslation(rig.startPlate, true);
    rig.plate.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rig.plate.resetForces(true);
    rig.cockTick += 1;
    if (rig.cockTick >= COCK_TICKS) {
      rig.latched = false;
      rig.phase = 'firing';
      const g = rig.gate.translation();
      rig.gate.setNextKinematicTranslation({ x: g.x, y: -1, z: g.z });
    }
    return;
  }

  const disp = plateDisp(rig);
  // Rapier 0.21 mantém forças do usuário entre passos; sempre zerar antes de reaplicar.
  rig.plate.resetForces(true);
  if (disp < -1e-5 && rig.phase === 'firing') {
    const force = springForce(rig.params.k, -disp);
    rig.plate.addForce({ x: force * rig.axis.x, y: force * rig.axis.y, z: force * rig.axis.z }, true);
  } else if (rig.phase === 'firing') {
    rig.launched = true;
    rig.phase = 'launched';
    rig.launchTick = tick;
    rig.launchEvent = { tick, position: { x: bp.x, y: bp.y, z: bp.z }, speed };
  }
}

export function springVisualState(rig: SpringRig, tick: number): SpringVisualState {
  const c = rig.params.compression;
  let stroke = 0;
  let latchOpen = 0;
  if (rig.phase === 'cocking') {
    const u = Math.min(1, rig.cockTick / COCK_TICKS);
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * u);
    stroke = -c * ease;
  } else if (rig.phase === 'firing') {
    const progress = Math.max(0, Math.min(1, 1 + plateDisp(rig) / Math.max(c, 1e-4)));
    stroke = -c * (1 - progress) + 0.014 * progress;
    latchOpen = 1;
  } else if (rig.phase === 'launched') {
    const dt = Math.max(0, (tick - (rig.launchTick ?? tick)) / 120);
    stroke = dt > 0.9 ? 0 : 0.014 * Math.exp(-7 * dt) * Math.cos(34 * dt);
    latchOpen = 1;
  }
  return {
    pieceId: rig.pieceId,
    phase: rig.phase,
    stroke,
    compression: c,
    angleDeg: rig.params.angleDeg,
    latchOpen,
  };
}
