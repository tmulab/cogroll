// Sessão física reconstruída a partir do documento de cena (peças fixas + colocadas).
// Suporta múltiplas molas dinâmicas e múltiplos sopradores simultaneamente.
import RAPIER from '@dimforge/rapier3d-compat';
import { boardWidth, cellCenter, heightStep, rotatePlanar, tile } from '../domain/catalog.ts';
import { localBoxes, worldTransform } from '../domain/geometry.ts';
import type { Piece, SceneDocument } from '../domain/scene.ts';
import { springParams } from '../mechanisms/spring.ts';
import { fanParams, jetDirection, nozzleWorld, windForceOnBall } from '../mechanisms/wind.ts';
import { createPack2Controller, type Pack2VisualState } from '../mechanisms/pack2.ts';
import {
  createSpringRig, springSeatWorld, springVisualState, stepSpringRig,
  type Point, type SpringRig, type SpringVisualState,
} from './spring-body.ts';
import { createWorld, HZ, newWorld } from './world.ts';

type Q = { x: number; y: number; z: number; w: number };

export { springSeatWorld as springCradleCenter };

function material(shape: RAPIER.ColliderDesc, friction = 0.35, restitution = 0.1) {
  return shape.setFriction(friction).setRestitution(restitution);
}

function norm({ x, y, z }: Point) {
  return Math.hypot(x, y, z);
}

export function spawnPoint(pieces: Piece[]): Point {
  const start = pieces.find(p => p.assetId === 'ball_start');
  if (!start) return { x: 0.1, y: 0.18, z: 0.7 };
  const { x, z } = cellCenter(start.cell.c, start.cell.r);
  return { x, y: start.anchorHeightSteps * heightStep + 0.08, z };
}

export type GoalRegion = { xMin: number; xMax: number; yMin: number; yMax: number; zMin: number; zMax: number };

export function goalRegion(piece: Piece): GoalRegion {
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const rootY = piece.anchorHeightSteps * heightStep;
  return {
    xMin: x - 0.065, xMax: x + 0.065,
    yMin: rootY + 0.006, yMax: rootY + 0.05,
    zMin: z - 0.055, zMax: z + 0.055,
  };
}

export type ScenePhase = 'ready' | 'running' | 'paused' | 'solved' | 'failed';
export type FanVisualState = { pieceId: string; airSpeed: number; nozzleYawOffsetDeg: number };
export type MechanismSnapshot = {
  springs: SpringVisualState[];
  fans: FanVisualState[];
  pack2: Pack2VisualState[];
  spring: SpringVisualState | null;
  fan: FanVisualState | null;
  running: boolean;
};

export async function createSceneSession(scene: SceneDocument, placed: Piece[]) {
  const pieces = [...scene.fixedPieces, ...placed];
  const goalPiece = pieces.find(p => p.id === scene.goal.pieceId);
  const region = goalPiece ? goalRegion(goalPiece) : null;
  const dwellTicks = Math.round(scene.goal.dwellSeconds * HZ);
  const start = spawnPoint(pieces);
  const locks = scene.rules.parameterLocks;

  const springSpecs = pieces.filter(p => p.assetId === 'spring_launcher').map(piece => ({
    piece,
    params: springParams(piece, locks?.spring_launcher as Record<string, unknown> | undefined),
  }));
  const fans = pieces.filter(p => p.assetId === 'fan').map(piece => ({
    piece,
    params: fanParams(piece, locks?.fan as Record<string, unknown> | undefined),
  }));
  const pack2 = createPack2Controller(pieces, locks as Record<string, Record<string, unknown>> | undefined);

  let world = await createWorld();
  let ball = buildWorld(world, scene, pieces, start);
  let springRigs: SpringRig[] = springSpecs.map(s => createSpringRig(world, s.piece, s.params, scene.ball.radius));

  let phase: ScenePhase = 'ready';
  let tick = 0;
  let dwell = 0;
  let trace: Point[] = [];

  function snapshot() {
    const springsSnap = springRigs.map(r => springVisualState(r, tick));
    const fansSnap: FanVisualState[] = fans.map(f => ({
      pieceId: f.piece.id, airSpeed: f.params.airSpeed, nozzleYawOffsetDeg: f.params.nozzleYawOffsetDeg,
    }));
    const firstLaunch = springRigs.find(r => r.launchEvent)?.launchEvent ?? null;
    return {
      tick, dwell, phase,
      position: ball.translation() as Point,
      rotation: ball.rotation() as Q,
      speed: norm(ball.linvel()),
      spin: norm(ball.angvel()),
      launched: springRigs.some(r => r.launched),
      launchEvent: firstLaunch ? { ...firstLaunch } : null,
      mechanisms: {
        springs: springsSnap,
        fans: fansSnap,
        pack2: pack2.snapshot(tick),
        spring: springsSnap[0] ?? null,
        fan: fansSnap[0] ?? null,
        running: phase === 'running',
      } as MechanismSnapshot,
      trace: trace.map(p => ({ ...p })),
    };
  }

  function insideGoal(p: Point, speed: number) {
    return !!region && p.x >= region.xMin && p.x <= region.xMax && p.y >= region.yMin &&
      p.y <= region.yMax && p.z >= region.zMin && p.z <= region.zMax && speed < scene.goal.maxSpeed;
  }

  function updateWind() {
    // Rapier 0.21 mantém forças aplicadas entre passos; sempre zerar antes de recalcular.
    ball.resetForces(true);
    if (fans.length === 0) return;
    const pos = ball.translation() as Point;
    const vel = ball.linvel() as Point;
    let fx = 0, fy = 0, fz = 0;
    for (const fn of fans) {
      const origin = nozzleWorld(fn.piece, tile, heightStep, rotatePlanar);
      const dir = jetDirection(fn.piece.yawQuarterTurns, fn.params.nozzleYawOffsetDeg);
      const force = windForceOnBall(pos, vel, origin, dir, fn.params.airSpeed);
      fx += force.x; fy += force.y; fz += force.z;
    }
    if (fx !== 0 || fy !== 0 || fz !== 0) {
      ball.addForce({ x: fx, y: fy, z: fz }, true);
    }
  }

  return {
    gravity: world.gravity.y,
    frequency: Math.round(1 / world.timestep),
    goalId: scene.goal.pieceId,
    snapshot,
    run() { if (phase === 'ready' || phase === 'paused') phase = 'running'; },
    pause() { if (phase === 'running') phase = 'paused'; },
    step() {
      if (phase !== 'running') return;
      for (const rig of springRigs) stepSpringRig(rig, ball, tick);
      pack2.step(ball, tick);
      updateWind();
      world.step();
      ++tick;

      const p = ball.translation() as Point;
      const speed = norm(ball.linvel());
      if (tick % 4 === 0) trace.push({ ...p });
      dwell = insideGoal(p, speed) ? dwell + 1 : 0;
      if (dwell >= dwellTicks) phase = 'solved';
      else if (p.y < -0.1 || p.x < 0 || p.x > boardWidth || p.z < 0 || p.z > boardWidth ||
        tick >= (scene.rules.simulationLimitSeconds ?? 30) * HZ || (ball.isSleeping() && dwell === 0)) phase = 'failed';
    },
    reset() {
      world.free();
      world = newWorld();
      ball = buildWorld(world, scene, pieces, start);
      springRigs = springSpecs.map(s => createSpringRig(world, s.piece, s.params, scene.ball.radius));
      pack2.reset();
      tick = dwell = 0;
      trace = [];
      phase = 'ready';
    },
    dispose() { world.free(); },
  };
}

function buildWorld(world: RAPIER.World, scene: SceneDocument, pieces: Piece[], start: Point) {
  const half = boardWidth / 2;
  world.createCollider(material(RAPIER.ColliderDesc.cuboid(half, 0.02, half)).setTranslation(half, -0.02, half));
  for (const piece of pieces) {
    const isGoal = piece.assetId === 'goal';
    const isBumperPrism = piece.assetId === 'bumper_prism';
    const isTrampoline = piece.assetId === 'trampoline';
    for (const local of localBoxes(piece.assetId)) {
      const box = worldTransform(local, piece);
      const collider = RAPIER.ColliderDesc.cuboid(...box.half)
        .setTranslation(box.translation.x, box.translation.y, box.translation.z)
        .setRotation(box.rotation);
      if (isGoal) world.createCollider(material(collider, 0.85, 0.02));
      else if (isBumperPrism) world.createCollider(material(collider, 0.06, 0.88));
      else if (isTrampoline) world.createCollider(material(collider, 0.2, 0.90));
      else world.createCollider(material(collider));
    }
  }
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(start.x, start.y, start.z).setCcdEnabled(true));
  world.createCollider(material(RAPIER.ColliderDesc.ball(scene.ball.radius)).setMass(scene.ball.mass), body);
  return body;
}

export type SceneSnapshot = ReturnType<Awaited<ReturnType<typeof createSceneSession>>['snapshot']>;
