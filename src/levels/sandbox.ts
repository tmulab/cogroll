// Oficina livre (P7): modo sem objetivo obrigatório com todas as peças placáveis
// liberadas para construção reproduzível, teste físico e exportação/importação JSON.
import type { LevelDocument, SceneDocument } from '../domain/scene.ts';

export const SANDBOX_ID = 'sandbox_free';

export function isSandboxLevel(id: string): boolean {
  return id === SANDBOX_ID;
}

export const sandboxDocument: SceneDocument = {
  board: { cols: 7, rows: 7, tileSize: 0.2, heightStep: 0.05 },
  ball: { radius: 0.02, mass: 0.003 },
  fixedPieces: [
    {
      id: 'start',
      assetId: 'ball_start',
      cell: { c: 0, r: 3 },
      anchorHeightSteps: 4,
      yawQuarterTurns: 0,
      params: {},
    },
  ],
  inventory: [
    { assetId: 'straight_track', quantity: 12 },
    { assetId: 'slope_track', quantity: 10 },
    { assetId: 'curved_track', quantity: 8 },
    { assetId: 'spring_launcher', quantity: 3 },
    { assetId: 'bridge', quantity: 4 },
    { assetId: 'transparent_tube', quantity: 6 },
    { assetId: 'fan', quantity: 4 },
  ],
  rules: {
    maxAnchorHeightSteps: 6,
    allowRotation: true,
    allowStacking: false,
    simulationLimitSeconds: 60,
  },
  goal: { pieceId: 'none', dwellSeconds: 0.5, maxSpeed: 0.1 },
};

export const sandboxLevel: LevelDocument = {
  schemaVersion: '0.1.0',
  id: SANDBOX_ID,
  title: 'Oficina livre · Construção aberta',
  status: 'validated',
  objective: 'Modo livre sem objetivo obrigatório — monte sua máquina, teste a física e exporte a construção.',
  board: sandboxDocument.board,
  ball: sandboxDocument.ball,
  fixedPieces: sandboxDocument.fixedPieces,
  inventory: sandboxDocument.inventory,
  rules: sandboxDocument.rules,
  goal: sandboxDocument.goal,
};
