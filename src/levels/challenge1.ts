// Desafio 1 — "O salto da mola" (levels/level_001_draft.json; GDD §7: energia elástica).
// O documento do nível é lido de levels/ nos testes; aqui ficam o subconjunto de SceneDocument
// usado pela sessão física e a montagem de referência da fixture de QA (não exposta na UI).
import { springEnergy, launchSpeed } from '../mechanisms/spring.ts';
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';

export const challenge1Document: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 3 }, anchorHeightSteps: 5, yawQuarterTurns: 0, params: {} },
    { id: 'receiver', assetId: 'funnel', cell: { c: 5, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    { id: 'destination', assetId: 'goal', cell: { c: 6, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ],
  inventory: [
    { assetId: 'slope_track', quantity: 2 },
    { assetId: 'spring_launcher', quantity: 1 },
  ],
  rules: { maxAnchorHeightSteps: 6, allowRotation: true, allowStacking: false, parameterLocks: { spring_launcher: { springK: 20, angleDeg: 30 } } },
  goal: { pieceId: 'destination', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

// Documento completo conforme specs/level.schema.json (metadados de importação/exportação).
export const challenge1Level: LevelDocument = {
  schemaVersion: '0.1.0',
  id: 'level_001',
  title: 'Desafio 1 · O salto da mola',
  status: 'validated',
  objective: 'Faça a bolinha cruzar a célula vazia e chegar ao recipiente, usando as rampas e o lançador.',
  board: challenge1Document.board,
  ball: challenge1Document.ball,
  fixedPieces: challenge1Document.fixedPieces,
  inventory: challenge1Document.inventory,
  rules: { ...challenge1Document.rules, simulationLimitSeconds: 30 },
  goal: challenge1Document.goal,
};

export type ChallengePieceSpec = {
  assetId: string;
  cell: { c: number; r: number };
  anchorHeightSteps: number;
  yawQuarterTurns: number;
  params?: Record<string, unknown>;
};

// Solução de referência (QA; replica a fixture de níveis/level_001_fixture_draft.json).
// CALIBRAÇÃO P6-funil: berço movido para célula 2 (x=0.42) para que a bola alcance a janela de captura.
// Ângulo ajustado de 30° para 32° para que a trajetória parabólica intercepte a boca do funil (x=1.10, y≈0.18).
// Medição: velocidade de entrada no berço = 1.33 m/s; lançamento no tick 96; captura no funil.
export const challenge1Solution: ChallengePieceSpec[] = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: { dropHeightSteps: 1 } },
  {
    assetId: 'spring_launcher', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0,
    params: { springK: 20, compression: 0.025, angleDeg: 32 },
  },
  { assetId: 'slope_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
];

// Composições que falham sem "ajuda" (matriz L-02/L-03): vão, compressão mínima e mola girada.
export const challenge1Failures: Array<{ name: string; pieces: ChallengePieceSpec[] }> = [
  {
    name: 'sem lançador (vão na célula 3)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
    ],
  },
  {
    name: 'compressão mínima (0,01 m)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
      {
        assetId: 'spring_launcher', cell: { c: 3, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0,
        params: { springK: 20, compression: 0.01, angleDeg: 30 },
      },
    ],
  },
  {
    name: 'lançador girado 90°',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 4, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 0, params: {} },
      {
        assetId: 'spring_launcher', cell: { c: 3, r: 3 }, anchorHeightSteps: 3, yawQuarterTurns: 1,
        params: { springK: 20, compression: 0.025, angleDeg: 30 },
      },
    ],
  },
];

// Verificação analítica registrada na fixture (docs/04 §4): U=0,00625 J, v≈1,77 m/s.
export const challenge1Analytical = {
  springEnergyJ: springEnergy(20, 0.025),
  launchSpeedMps: launchSpeed(20, 0.025),
};

export { springEnergy, launchSpeed };