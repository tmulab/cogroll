// Sessão física reconstruída a partir do documento de cena (peças fixas + colocadas).
// Colisores são caixas graybox derivadas das portas do catálogo; a renderização nunca é
// autoritativa. Mesma família de parâmetros da P1 (fricção 0,35, restituição 0,10).
// A mola aplica força elástica F = -kx sobre uma placa dinâmica (docs/04 §4). A energia
// elástica é transferida via contato placa→bola, sem impulso artificial. A placa tem
// curso limitado e trava; ao liberar, a força da mola acelera a placa.
// O soprador (fan) aplica força de arrasto do campo de vento (docs/04 §5) apenas dentro
// da região de atuação; fora dela, força zero (src/mechanisms/wind.ts).
import RAPIER from '@dimforge/rapier3d-compat';
import { boardWidth, cellCenter, heightStep, rotatePlanar, tile } from '../domain/catalog.ts';
import { localBoxes, worldTransform } from '../domain/geometry.ts';
import type { Piece, SceneDocument } from '../domain/scene.ts';
import { inSpringCradle, springForce, springParams, PLATE_MASS } from '../mechanisms/spring.ts';
import { fanParams, jetDirection, nozzleWorld, windForceOnBall } from '../mechanisms/wind.ts';
import { createWorld, HZ, newWorld } from './world.ts';

type Q = { x: number; y: number; z: number; w: number };
type Point = { x: number; y: number; z: number };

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

// Centro do berço da mola em mundo: porta de entrada (linha de centro) elevada 0,03 m,
// que é a altura em que a esfera repousa no berço nivelado (topo local 0,03 + raio 0,02).
// CALIBRAÇÃO P6: offset reduzido de -0.1 para -0.08 para aproximar o berço do início da célula.
export function springCradleCenter(piece: Piece): Point {
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const [lx, lz] = [Math.cos(piece.yawQuarterTurns * Math.PI / 2) * -0.08, Math.sin(piece.yawQuarterTurns * Math.PI / 2) * -0.08];
  return {
    x: x + lx,
    y: piece.anchorHeightSteps * heightStep + 0.05,
    z: z + lz,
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
  const cradle = spring ? springCradleCenter(spring.piece) : null;

  // Soprador lateral (docs/04 §5): campo de vento local; origem e direção a partir do
  // marcador nozzle_origin e do yaw da peça. Força zero fora da região de atuação.
  const fanPiece = pieces.find(p => p.assetId === 'fan');
  const fan = fanPiece ? {
    piece: fanPiece,
    params: fanParams(fanPiece, locks?.fan as Record<string, unknown> | undefined),
  } : null;

  let world = await createWorld();
  let ball = buildWorld(world, scene, pieces, start);
  
  // Placa dinâmica da mola: corpo separado com junta prismática (curso limitado).
  let plate: RAPIER.RigidBody | null = null;
  let plateLatched = true; // Trava segura a placa compressa inicialmente.
  
    if (spring && cradle) {
    const { compression } = spring.params;
    // Posição inicial da placa: compressa (deslocada para trás na direção do porto).
    const platePos = { x: cradle.x - compression, y: cradle.y, z: cradle.z };
    plate = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(platePos.x, platePos.y, platePos.z)
        .setLinearDamping(0.5) // CALIBRAÇÃO P6-funil: amortecimento viscoso moderado (0.1→0.5)
                               // para drenar energia parasita da placa e evitar super-aceleração.
    );
    // Collider da placa: caixa fina que empurra a bola, com massa definida.
    const plateCollider = RAPIER.ColliderDesc.cuboid(0.01, 0.02, 0.03)
      .setMass(PLATE_MASS);
    world.createCollider(material(plateCollider), plate);
  }

  let phase: ScenePhase = 'ready';
  let tick = 0;
  let dwell = 0;
  let launched = false;
  let launchEvent: { tick: number; position: Point; speed: number } | null = null;
  let trace: Point[] = [];

  function snapshot() {
    return {
      tick, dwell, phase,
      position: ball.translation() as Point,
      rotation: ball.rotation() as Q,
      speed: norm(ball.linvel()),
      spin: norm(ball.angvel()),
      launched,
      launchEvent: launchEvent ? { ...launchEvent } : null,
      trace: trace.map(p => ({ ...p })),
    };
  }

  function insideGoal(p: Point, speed: number) {
    return !!region && p.x >= region.xMin && p.x <= region.xMax && p.y >= region.yMin &&
      p.y <= region.yMax && p.z >= region.zMin && p.z <= region.zMax && speed < scene.goal.maxSpeed;
  }

  // Liberar a trava da placa quando a bola está capturada no berço e freada.
  function checkLatchRelease() {
    if (!spring || !cradle || !plateLatched || launched) return;
    const p = ball.translation() as Point;
    const speed = norm(ball.linvel());
    if (inSpringCradle(p, cradle, speed)) {
      plateLatched = false; // Liberar trava: força da mola acelera a placa.
    }
  }

  // Física da mola (docs/04 §4): modelo híbrido com placa dinâmica.
  // A placa é um corpo dinâmico acelerado por força elástica F = -kx (Lei de Hooke).
  // A energia elástica U = 1/2 kx² é transferida via contato placa→bola.
  // Nota: a implementação completa com junta prismática e limitadores de curso fica
  // para iteração futura; por ora, a placa é movida diretamente pela força da mola.
  function updateSpring() {
    if (!spring || !plate || !cradle || launched) return;
    
    const { k, compression, angleDeg } = spring.params;
    const theta = angleDeg * Math.PI / 180;
    const yaw = spring.piece.yawQuarterTurns * Math.PI / 2;
    
    // Direção de lançamento (eixo da mola).
    const dirX = Math.cos(yaw) * Math.cos(theta);
    const dirZ = Math.sin(yaw) * Math.cos(theta);
    
    // Se a trava está ativa, manter a placa na posição comprimida.
    if (plateLatched) {
      plate.setTranslation({ x: cradle.x - compression * dirX, y: cradle.y, z: cradle.z - compression * dirZ }, true);
      plate.setLinvel({ x: 0, y: 0, z: 0 }, true);
      return;
    }
    
    // Força elástica F = k·|displacement| na direção do lançamento.
    const platePos = plate.translation() as Point;
    const displacement = (platePos.x - cradle.x) * dirX + (platePos.z - cradle.z) * dirZ;
    
    // Se a placa ainda está atrás da posição de repouso (displacement < 0), aplicar força.
    if (displacement < 0) {
      const forceMagnitude = springForce(k, -displacement); // Força proporcional à compressão.
      plate.addForce({ x: forceMagnitude * dirX, y: 0, z: forceMagnitude * dirZ }, true);
    }
    
    // Detectar quando a placa atingiu ou passou da posição de repouso e registrar lançamento.
    const currentDisplacement = (platePos.x - cradle.x) * dirX + (platePos.z - cradle.z) * dirZ;
    if (currentDisplacement >= 0 && !launched) {
      const ballSpeed = norm(ball.linvel());
      if (ballSpeed > 0.1) {
        const ballPos = ball.translation() as Point;
        launched = true;
        launchEvent = { tick, position: { ...ballPos }, speed: ballSpeed };
      }
    }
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
      
      // Verificar se a bola está no berço e liberar a trava da placa.
      checkLatchRelease();
      
      // Atualizar física da mola antes do passo.
      updateSpring();
      
      // Atualizar física do vento antes do passo (força de arrasto do campo local).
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
      
      // Resetar placa da mola.
      plate = null;
      plateLatched = true;
      
      if (spring && cradle) {
        const { compression } = spring.params;
        const platePos = { x: cradle.x - compression, y: cradle.y, z: cradle.z };
        plate = world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(platePos.x, platePos.y, platePos.z)
            .setLinearDamping(0.5) // CALIBRAÇÃO P6-funil: amortecimento consistente com criação inicial.
        );
        const plateCollider = RAPIER.ColliderDesc.cuboid(0.01, 0.02, 0.03)
          .setMass(PLATE_MASS);
        world.createCollider(material(plateCollider), plate);
      }
      
      tick = dwell = 0;
      launched = false;
      launchEvent = null;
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
