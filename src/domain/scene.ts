// Documento de cena: tipos compartilhados entre editor, física e render.
// Estrutura fiel a specs/level.schema.json ($defs/piece e nível), sem mutar os contratos.
export type Piece = {
  id: string;
  assetId: string;
  cell: { c: number; r: number };
  anchorHeightSteps: number;
  yawQuarterTurns: number;
  params: Record<string, unknown>;
};

export type InventorySlot = { assetId: string; quantity: number };

export type Board = {
  cols: number;
  rows: number;
  tileSize: number;
  heightStep: number;
};

export type Rules = {
  maxAnchorHeightSteps: number;
  allowRotation: boolean;
  allowStacking: boolean;
  parameterLocks?: Record<string, Record<string, unknown>>;
  // Limite técnico de simulação (docs/04 §7): nunca é cronômetro de avaliação.
  // Opcional para compatibilidade com P2–P4; o schema exige o campo (P5).
  simulationLimitSeconds?: number;
};

export type Goal = {
  pieceId: string;
  dwellSeconds: number;
  maxSpeed: number;
};

export type SceneDocument = {
  board: Board;
  ball: { radius: number; mass: number };
  fixedPieces: Piece[];
  inventory: InventorySlot[];
  rules: Rules;
  goal: Goal;
};

export type LevelDocument = {
  schemaVersion: string;
  id: string;
  title: string;
  status: 'draft_unvalidated' | 'validated';
  objective: string;
  board: Board;
  ball: { radius: number; mass: number };
  fixedPieces: Piece[];
  inventory: InventorySlot[];
  rules: Rules;
  goal: Goal;
};

// A sessão física e o editor operam sobre o subconjunto de SceneDocument; os metadados de
// LevelDocument (schemaVersion/id/title/status/objective) são usados na importação/exportação
// e na validação Ajv. `toSceneDocument` converte um nível completo.
export function toSceneDocument(level: LevelDocument): SceneDocument {
  const { schemaVersion, id, title, status, objective, ...scene } = level;
  void schemaVersion; void id; void title; void status; void objective;
  return scene;
}

// A montagem completa = peças fixas do nível + peças colocadas pelo usuário.
export type Assembly = {
  fixed: Piece[];
  placed: Piece[];
};