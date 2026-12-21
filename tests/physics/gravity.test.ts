import assert from 'node:assert/strict';
import test from 'node:test';
import RAPIER from '@dimforge/rapier3d-compat';
import { createWorld } from '../../src/physics/world.ts';

test('Rapier integra a esfera sob gravidade em 12 ticks de 1/120 s', async () => {
  const world = await createWorld();
  try {
    assert.ok(Math.abs(world.timestep - 1 / 120) < 1e-8);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 1, 0));
    world.createCollider(RAPIER.ColliderDesc.ball(0.02).setMass(0.003), body);
    for (let tick = 0; tick < 12; tick++) world.step();
    const { y } = body.translation();
    const vy = body.linvel().y;
    console.log(`12 ticks, 0.1 s: y=${y} m, vy=${vy} m/s`);
    // Limite conservador de um passo na posição e arredondamento float32 em vy.
    assert.ok(Math.abs(y - (1 - 9.81 * 0.1 ** 2 / 2)) < 0.981 / 120);
    assert.ok(Math.abs(vy + 0.981) < 1e-5);
  } finally {
    world.free();
  }
});
