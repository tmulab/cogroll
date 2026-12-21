// Teste de diferentes geometrias da mola para alcançar o berço
import { createSceneSession, springCradleCenter } from './src/physics/scene.ts';
import { challenge1Document } from './src/levels/challenge1.ts';

function piece(spec, i) {
  return {
    id: `sol_${i}`, assetId: spec.assetId, cell: spec.cell,
    anchorHeightSteps: spec.anchorHeightSteps, yawQuarterTurns: spec.yawQuarterTurns,
    params: { ...(spec.params ?? {}) },
  };
}

// Teste 1: configuração atual (h=4, h=3)
console.log('=== Teste 1: h=4, h=3 (atual) ===');
const springPiece1 = {
  assetId: 'spring_launcher', cell: { c: 3, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {}
};
console.log('Berço em:', springCradleCenter(piece(springPiece1, 0)));

const placed1 = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
  { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
  {
    assetId: 'spring_launcher', cell: { c: 3, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0,
    params: { springK: 20, compression: 0.025, angleDeg: 30 },
  },
].map(piece);
const session1 = await createSceneSession(challenge1Document, placed1);
session1.run();
let maxSpeed = 0;
let guard = 0;
while (session1.snapshot().phase === 'running' && guard < 3600) { 
  session1.step(); 
  guard++;
  const s = session1.snapshot();
  if (s.position.x > 0.5 && s.position.x < 0.7) {
    maxSpeed = Math.max(maxSpeed, s.speed);
  }
}
const end1 = session1.snapshot();
console.log('Velocidade máxima perto do berço:', maxSpeed.toFixed(3), 'm/s');
console.log('Final:', { x: end1.position.x.toFixed(3), launched: end1.launched, tick: end1.tick });
session1.dispose();

// Teste 2: reduzir atrito nas rampas (modificar material global temporariamente)
console.log('\n=== Teste 2: mover berço para célula 2 ===');
const springPiece2 = {
  assetId: 'spring_launcher', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {}
};
console.log('Berço em:', springCradleCenter(piece(springPiece2, 0)));

const placed2 = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
  {
    assetId: 'spring_launcher', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0,
    params: { springK: 20, compression: 0.025, angleDeg: 30 },
  },
].map(piece);
const session2 = await createSceneSession(challenge1Document, placed2);
session2.run();
maxSpeed = 0;
guard = 0;
while (session2.snapshot().phase === 'running' && guard < 3600) { 
  session2.step(); 
  guard++;
  const s = session2.snapshot();
  if (s.position.x > 0.35 && s.position.x < 0.55) {
    maxSpeed = Math.max(maxSpeed, s.speed);
  }
}
const end2 = session2.snapshot();
console.log('Velocidade máxima perto do berço:', maxSpeed.toFixed(3), 'm/s');
console.log('Final:', { x: end2.position.x.toFixed(3), launched: end2.launched, tick: end2.tick });
session2.dispose();

// Teste 3: berço na célula 2 com segunda rampa depois
console.log('\n=== Teste 3: berço célula 2 + rampa célula 3 ===');
const placed3 = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
  {
    assetId: 'spring_launcher', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0,
    params: { springK: 20, compression: 0.025, angleDeg: 30 },
  },
  { assetId: 'slope_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
].map(piece);
const session3 = await createSceneSession(challenge1Document, placed3);
session3.run();
maxSpeed = 0;
guard = 0;
let launchedTick = null;
while (session3.snapshot().phase === 'running' && guard < 3600) { 
  session3.step(); 
  guard++;
  const s = session3.snapshot();
  if (s.position.x > 0.35 && s.position.x < 0.55) {
    maxSpeed = Math.max(maxSpeed, s.speed);
  }
  if (s.launched && launchedTick === null) launchedTick = s.tick;
}
const end3 = session3.snapshot();
console.log('Velocidade máxima perto do berço:', maxSpeed.toFixed(3), 'm/s');
console.log('Final:', { x: end3.position.x.toFixed(3), launched: end3.launched, tick: end3.tick, launchedTick });
session3.dispose();