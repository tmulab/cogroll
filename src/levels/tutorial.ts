// Tutorial 0 — "Ligue início e destino por rampa" (GDD §7): gravidade pura.
// Peças fixas: início em (0,3) e chegada em (4,3). O usuário liga com rampas e uma reta.
// Números em SI: tile 0,20 m, degrau 0,05 m, esfera 0,020 m / 0,003 kg.
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';

export const tutorial: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    {
      id: 'start',
      assetId: 'ball_start',
      cell: { c: 0, r: 3 },
      anchorHeightSteps: 2,
      yawQuarterTurns: 0,
      params: {},
    },
    {
      id: 'goal',
      assetId: 'goal',
      cell: { c: 4, r: 3 },
      anchorHeightSteps: 0,
      yawQuarterTurns: 0,
      params: {},
    },
  ],
  inventory: [
    { assetId: 'slope_track', quantity: 2 },
    { assetId: 'straight_track', quantity: 2 },
  ],
  rules: { maxAnchorHeightSteps: 2, allowRotation: true, allowStacking: false },
  goal: { pieceId: 'goal', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

// Documento completo conforme specs/level.schema.json (metadados de importação/exportação).
export const tutorialLevel: LevelDocument = {
  schemaVersion: '0.1.0',
  id: 'tutorial_0',
  title: 'Tutorial 0 · Ligue início e destino por rampa',
  status: 'validated',
  objective: 'Ligue o início à chegada com rampas e uma reta; a gravidade leva a bolinha ao destino.',
  board: tutorial.board,
  ball: tutorial.ball,
  fixedPieces: tutorial.fixedPieces,
  inventory: tutorial.inventory,
  rules: { ...tutorial.rules, simulationLimitSeconds: 30 },
  goal: tutorial.goal,
};

// Solução de referência usada apenas por testes/QA (não exposta na UI).
export const tutorialSolution = [
  { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0 },
  { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0 },
  { assetId: 'straight_track', cell: { c: 3, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0 },
];

// Composição que falha (matriz L-02/L-03): vão sem a reta — a bola para antes da chegada.
export const tutorialFailures = [
  {
    name: 'vão na célula 3 (sem a reta)',
    pieces: [
      { assetId: 'slope_track', cell: { c: 1, r: 3 }, anchorHeightSteps: 1, yawQuarterTurns: 0 },
      { assetId: 'slope_track', cell: { c: 2, r: 3 }, anchorHeightSteps: 0, yawQuarterTurns: 0 },
    ],
  },
];