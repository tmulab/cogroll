import RAPIER from '@dimforge/rapier3d-compat';
import { mass, mid, radius, solids, spawn, width } from '../domain/bench.ts';
import { createWorld, HZ, newWorld } from './world.ts';

type Point = { x: number; y: number; z: number };
type Phase = 'ready' | 'running' | 'paused' | 'solved' | 'failed';

function norm({ x, y, z }: Point) {
  return Math.hypot(x, y, z);
}

function material(shape: RAPIER.ColliderDesc) {
  return shape.setFriction(0.35).setRestitution(0.1);
}

function populate(world: RAPIER.World, start: Point) {
  for (const { size: [w, h, d], center, tilt = 0 } of solids) {
    const box = RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2).setTranslation(...center);
    box.setRotation({ x: 0, y: 0, z: Math.sin(tilt / 2), w: Math.cos(tilt / 2) });
    world.createCollider(material(box));
  }
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(start.x, start.y, start.z).setCcdEnabled(true));
  world.createCollider(material(RAPIER.ColliderDesc.ball(radius)).setMass(mass), body);
  return body;
}

// Sensor analítico passivo: o centro (não apenas a casca) precisa estar dentro.
export function nextDwell(previous: number, { x, y, z }: Point, speed: number) {
  const inside = x >= 1.02 && x <= 1.18 && y >= 0.006 && y <= 0.044 && Math.abs(z - mid) <= 0.05;
  return inside && speed < 0.1 ? previous + 1 : 0;
}

export async function createSession(start = spawn) {
  let world = await createWorld();
  let ball = populate(world, start);
  let phase: Phase = 'ready';
  let tick = 0;
  let dwell = 0;

  function snapshot() {
    return {
      tick, dwell, phase, position: ball.translation(), rotation: ball.rotation(),
      speed: norm(ball.linvel()), spin: norm(ball.angvel()),
    };
  }

  return {
    gravity: world.gravity.y,
    frequency: Math.round(1 / world.timestep),
    snapshot,
    run() {
      if (phase === 'ready' || phase === 'paused') phase = 'running';
    },
    pause() {
      if (phase === 'running') phase = 'paused';
    },
    step() {
      if (phase !== 'running') return;
      world.step();
      ++tick;
      const p = ball.translation();
      dwell = nextDwell(dwell, p, norm(ball.linvel()));
      if (dwell >= HZ / 2) phase = 'solved';
      else if (p.y < -0.1 || p.x < 0 || p.x > width || p.z < 0 || p.z > width ||
               tick >= HZ * 30 || ball.isSleeping()) phase = 'failed';
    },
    reset() {
      world.free();
      world = newWorld();
      ball = populate(world, start);
      tick = dwell = 0;
      phase = 'ready';
    },
    dispose() { world.free(); },
  };
}

export type Snapshot = ReturnType<Awaited<ReturnType<typeof createSession>>['snapshot']>;
