// Desafio de vento — "A brisa na canaleta" (GDD §7: deslocar uma bolinha leve em
// canaleta sem contato direto). Documento autoral de P4 (não altera levels/).
// Layout: linha r=3. Início fixo em (0,3) h=2; chegada fixa em (6,3) h=0.
// Inventário: 2 rampas + 2 retas + 1 soprador. Solução: rampas em (1,3) h=1 e (2,3)
// h=0, reta em (3,3) h=0, soprador em (2,3) com yaw=0 (jato +X) e offset=0: o jato
// sai de (0.54, 0.05, 0.7) e empurra a bola na canaleta (3,3) x=0.7 a 0.16 m.
// Composições negativas: ar desligado, soprador apontado para longe, sem soprador.
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';

export const windChallenge: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    { id: 'start', assetId: 'ball_start', cell: { c: 0, r: 3 }, anchorHeightSteps: 2, yawQuarterTurns: 0, params: {} },
    { id: 'goal', assetId: 'goal', cell: { c: 6, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  ],
  inventory: [
    { assetId: 'slope_track', quantity: 2 },
    { assetId: 'straight_track', quantity: 2 },
    { assetId: 'fan', quantity: 1 },
  ],
  rules: {
    maxAnchorHeightSteps: 2,
    allowRotation: true,
    allowStacking: false,
    parameterLocks: { fan: { airSpeed: 4, nozzleYawOffsetDeg: 0 } },
  },
  goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

// Documento completo conforme specs/level.schema.json (metadados de importação/exportação).
export const windLevel: LevelDocument = {
  schemaVersion: '0.1.0',
  id: 'wind_001',
  title: 'Desafio de vento · A brisa na canaleta',
  status: 'validated',
  objective: 'Desloque a bolinha pela canaleta com o sopro do ventilador até a chegada.',
  board: windChallenge.board,
  ball: windChallenge.ball,
  fixedPieces: windChallenge.fixedPieces,
  inventory: windChallenge.inventory,
  rules: { ...windChallenge.rules, simulationLimitSeconds: 30 },
  goal: windChallenge.goal,
};

export type WindPieceSpec = {
  assetId: string;
  cell: { c: number; r: number };
  anchorHeightSteps: number;
  yawQuarterTurns: number;
  params?: Record<string, unknown>;
};

// Solução de referência (QA; não exposta na UI). Alturas iguais ao tutorial 0.
export const windSolution: WindPieceSpec[] = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
  { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  { assetId: 'fan', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
];

// Composições que falham sem "ajuda" (matriz L-02/L-03 do desafio de vento).
export const windFailures: Array<{ name: string; pieces: WindPieceSpec[] }> = [
  {
    name: 'ar desligado (airSpeed=0)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'fan', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: { airSpeed: 0 } },
    ],
  },
  {
    name: 'soprador apontado para longe (offset -45°)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'fan', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: { nozzleYawOffsetDeg: -45 } },
    ],
  },
  {
    name: 'sem soprador (vão na canaleta)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
    ],
  },
];