import RAPIER from '@dimforge/rapier3d-compat';

export const HZ = 120;
export const DT = 1 / HZ;

export async function createWorld() {
  await RAPIER.init();
  return newWorld();
}

// Após a inicialização WASM, o reset pode reconstruir o mundo sincronicamente.
export function newWorld() {
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = DT;
  return world;
}
