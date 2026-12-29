// Desafio de vento — "A brisa na canaleta" (GDD §7: deslocar uma bolinha leve sem contato).
// Layout sem sobreposição:
//   start(1,4) h=0 yaw=3 (Norte) -> curva(1,3) h=0 yaw=3 (S->E) -> retas(2,3),(3,3) h=0
//   -> rampa ascendente(4,3) h=0 yaw=2 -> goal(5,3) h=1 (elevado).
//   fan(0,3) h=0 yaw=0 atrás da curva empurra o ar a +X (8 m/s) pela canaleta; sem o soprador
//   ou com ar desligado / desviado, a bolinha não vence a rampa até a chegada elevada.
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';

export const windChallenge: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    { id: 'start', assetId: 'ball_start', cell: { c: 1, r: 4 }, anchorHeightSteps: 0, yawQuarterTurns: 3, params: {} },
    { id: 'goal', assetId: 'goal', cell: { c: 5, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0, params: {} },
  ],
  inventory: [
    { assetId: 'curved_track', quantity: 1 },
    { assetId: 'straight_track', quantity: 2 },
    { assetId: 'slope_track', quantity: 1 },
    { assetId: 'fan', quantity: 1 },
  ],
  rules: {
    maxAnchorHeightSteps: 2,
    allowRotation: true,
    allowStacking: false,
    parameterLocks: { fan: { airSpeed: 8, nozzleYawOffsetDeg: 0 } },
  },
  goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

// Documento completo conforme specs/level.schema.json (metadados de importação/exportação).
export const windLevel: LevelDocument = {
  schemaVersion: '0.1.0',
  id: 'wind_001',
  title: 'Desafio de vento · A brisa na canaleta',
  status: 'validated',
  objective: 'Monte o L com curva, retas, rampa ascendente e o soprador atrás da curva para empurrar a bolinha até a chegada elevada.',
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

// Solução de referência (QA e botão "Mostrar solução"): zero sobreposição, 5 células distintas.
export const windSolution: WindPieceSpec[] = [
  { assetId: 'curved_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 3, params: {} },
  { assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
  { assetId: 'slope_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 2, params: {} },
  { assetId: 'fan', cell: { c: 0, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
];

// Composições negativas sem sobreposição (matriz L-02/L-03): todas devem falhar com dwell=0.
export const windFailures: Array<{ name: string; pieces: WindPieceSpec[] }> = [
  {
    name: 'ar desligado (airSpeed=0)',
    pieces: [
      { assetId: 'curved_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 3, params: {} },
      { assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 2, params: {} },
      { assetId: 'fan', cell: { c: 0, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: { airSpeed: 0 } },
    ],
  },
  {
    name: 'soprador apontado para longe (offset -45°)',
    pieces: [
      { assetId: 'curved_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 3, params: {} },
      { assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 2, params: {} },
      { assetId: 'fan', cell: { c: 0, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: { nozzleYawOffsetDeg: -45 } },
    ],
  },
  {
    name: 'sem soprador',
    pieces: [
      { assetId: 'curved_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 3, params: {} },
      { assetId: 'straight_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0, params: {} },
      { assetId: 'slope_track', cell: { c: 4, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 2, params: {} },
    ],
  },
];
