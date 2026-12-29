// Desafio 2 (Pack 2): Esteira, Turbo, Salto e Funil Cristalino.
// Orçamento exato: 1× rampa, 1× esteira, 1× turbo, 1× rampa de salto, 1× funil.
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';
import type { SolutionSpec } from '../domain/solutions.ts';

export const PACK2_ID = 'pack2_001';

export const pack2Document: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    {
      id: 'start',
      assetId: 'ball_start',
      cell: { c: 0, r: 3 },
      anchorHeightSteps: 3,
      yawQuarterTurns: 0,
      params: {},
    },
    {
      id: 'goal',
      assetId: 'goal',
      cell: { c: 6, r: 3 },
      anchorHeightSteps: 0,
      yawQuarterTurns: 0,
      params: {},
    },
  ],
  inventory: [
    { assetId: 'slope_track', quantity: 1 },
    { assetId: 'conveyor_belt', quantity: 1 },
    { assetId: 'boost_pad', quantity: 1 },
    { assetId: 'jump_ramp', quantity: 1 },
    { assetId: 'funnel', quantity: 1 },
  ],
  rules: {
    maxAnchorHeightSteps: 4,
    allowRotation: true,
    allowStacking: false,
    simulationLimitSeconds: 20,
  },
  goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

export const pack2Level: LevelDocument = {
  schemaVersion: '0.1.0',
  id: PACK2_ID,
  title: 'Desafio 2 · Turbo, salto e funil',
  status: 'validated',
  objective: 'Ligue a saída ao copo verde usando esteira, turbo, rampa de salto e o funil cristalino.',
  board: pack2Document.board,
  ball: pack2Document.ball,
  fixedPieces: pack2Document.fixedPieces,
  inventory: pack2Document.inventory,
  rules: pack2Document.rules,
  goal: pack2Document.goal,
};

export const pack2Solution: SolutionSpec[] = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0 },
  { assetId: 'conveyor_belt', cell: { c: 2, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: { beltSpeed: 1.4 } },
  { assetId: 'boost_pad', cell: { c: 3, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: { boostSpeed: 1.9 } },
  { assetId: 'jump_ramp', cell: { c: 4, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0 },
  { assetId: 'funnel', cell: { c: 5, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0 },
];
