// Sessão física reconstruída a partir do documento de cena (peças fixas + colocadas).
// Colisores são caixas graybox derivadas das portas do catálogo; a renderização nunca é
// autoritativa. Mesma família de parâmetros da P1 (fricção 0,35, restituição 0,10).
// A mola usa placa dinâmica guiada por junta prismática (src/physics/spring-body.ts),
// transferindo energia elástica via contato físico sem impulso artificial (docs/04 §4).
// O soprador (fan) aplica força de arrasto do campo de vento (docs/04 §5) apenas dentro
// da região de atuação; fora dela, força zero (src/mechanisms/wind.ts).
import RAPIER from '@dimforge/rapier3d-compat';
import { boardWidth, cellCenter, heightStep, rotatePlanar, tile } from '../domain/catalog.ts';
import { localBoxes, worldTransform } from '../domain/geometry.ts';
import type { Piece, SceneDocument } from '../domain/scene.ts';
import { springParams } from '../mechanisms/spring.ts';
import { fanParams, jetDirection, nozzleWorld, windForceOnBall } from '../mechanisms/wind.ts';
import { createSpringRig, springSeatWorld, stepSpringRig, type Point, type SpringRig } from './spring-body.ts';
import { createWorld, HZ, newWorld } from './world.ts';

type Q = { x: number; y: number; z: number; w: number };

export { springSeatWorld as springCradleCenter };

function material(shape: RAPIER.ColliderDesc) {
  return shape.setFriction(0.35).setRestitution(0.1);
}

function norm({ x, y, z }: Point) {
  return Math.hypot(x, y, z);
}

// Ponto de spawn da esfera a partir do marcador spawn_ball do início (local [0, 0.08, 0]).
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
    xMin: x - 0.08, xMax: x + 0.08,
    yMin: rootY + 0.006, yMax: rootY + 0.05,
    zMin: z - 0.05, zMax: z + 0.05,
  };
}

export type ScenePhase = 'ready' | 'running' | 'paused' | 'solved' | 'failed';

export async function createSceneSession(scene: SceneDocument, placed: Piece[]) {
  const pieces = [...scene.fixedPieces, ...placed];
  const goalPiece = pieces.find(p => p.id === scene.goal.pieceId);
  const region = goalPiece ? goalRegion(goalPiece) : null;
  const dwellTicks = Math.round(scene.goal.dwellSeconds * HZ);
  const start = spawnPoint(pieces);
  const locks = scene.rules.parameterLocks;
  const springPiece = pieces.find(p => p.assetId === 'spring_launcher');
  const spring = springPiece ? {
    piece: springPiece,
    params: springParams(springPiece, locks?.spring_launcher as Record<string, unknown> | undefined),
  } : null;

  // Soprador lateral (docs/04 §5): campo de vento local; origem e direção a partir do
  // marcador nozzle_origin e do yaw da peça. Força zero fora da região de atuação.
  const fanPiece = pieces.find(p => p.assetId === 'fan');
  const fan = fanPiece ? {
    piece: fanPiece,
    params: fanParams(fanPiece, locks?.fan as Record<string, unknown> | undefined),
  } : null;

  let world = await createWorld();
  let ball = buildWorld(world, scene, pieces, start);
  let springRig: SpringRig | null = spring
    ? createSpringRig(world, spring.piece, spring.params, scene.ball.radius)
    : null;

  let phase: ScenePhase = 'ready';
  let tick = 0;
  let dwell = 0;
  let trace: Point[] = [];

  function snapshot() {
    return {
      tick, dwell, phase,
      position: ball.translation() as Point,
      rotation: ball.rotation() as Q,
      speed: norm(ball.linvel()),
      spin: norm(ball.angvel()),
      launched: springRig?.launched ?? false,
      launchEvent: springRig?.launchEvent ? { ...springRig.launchEvent } : null,
      trace: trace.map(p => ({ ...p })),
    };
  }

  function insideGoal(p: Point, speed: number) {
    return !!region && p.x >= region.xMin && p.x <= region.xMax && p.y >= region.yMin &&
      p.y <= region.yMax && p.z >= region.zMin && p.z <= region.zMax && speed < scene.goal.maxSpeed;
  }

  // Física do vento (docs/04 §5): força de arrasto do campo local sobre a esfera.
  // Aplicada por substep via addForce (não soma F e F*dt duas vezes). Força zero fora
  // da região de atuação (campo local com origem, direção, raio e decaimento).
  function updateWind() {
    if (!fan) return;
    const origin = nozzleWorld(fan.piece, tile, heightStep, rotatePlanar);
    const dir = jetDirection(fan.piece.yawQuarterTurns, fan.params.nozzleYawOffsetDeg);
    const pos = ball.translation() as Point;
    const vel = ball.linvel() as Point;
    const force = windForceOnBall(pos, vel, origin, dir, fan.params.airSpeed);
    if (force.x !== 0 || force.y !== 0 || force.z !== 0) {
      ball.addForce(force, true);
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
      if (springRig) stepSpringRig(springRig, ball, tick);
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
      springRig = spring
        ? createSpringRig(world, spring.piece, spring.params, scene.ball.radius)
        : null;
      tick = dwell = 0;
      trace = [];
      phase = 'ready';
      // Vento: sem estado próprio; o campo é reavaliado a cada substep (docs/04 §5).
      // O reset reconstrói o mundo e a bola na posição inicial, sem energia residual.
    },
    dispose() { world.free(); },
  };
}

function buildWorld(world: RAPIER.World, scene: SceneDocument, pieces: Piece[], start: Point) {
  const half = boardWidth / 2;
  world.createCollider(material(RAPIER.ColliderDesc.cuboid(half, 0.02, half)).setTranslation(half, -0.02, half));
  for (const piece of pieces) {
    for (const local of localBoxes(piece.assetId)) {
      const box = worldTransform(local, piece);
      const collider = RAPIER.ColliderDesc.cuboid(...box.half)
        .setTranslation(box.translation.x, box.translation.y, box.translation.z)
        .setRotation(box.rotation);
      world.createCollider(material(collider));
    }
  }
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(start.x, start.y, start.z).setCcdEnabled(true));
  world.createCollider(material(RAPIER.ColliderDesc.ball(scene.ball.radius)).setMass(scene.ball.mass), body);
  return body;
}

export type SceneSnapshot = ReturnType<Awaited<ReturnType<typeof createSceneSession>>['snapshot']>;
