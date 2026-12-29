// Persistência (docs/05 §7): validação Ajv do contrato + validação semântica em código.
// Import é local JSON, nunca executar código do nível. Valida tamanho, versão, ids, tipos,
// ranges, board, limites, footprint, inventário e objetivo antes de instanciar.
import Ajv from 'ajv';
import type { LevelDocument, Piece } from '../domain/scene.ts';

const schema = {
  title: 'Oficina Mecânica — Level v0.1',
  type: 'object',
  additionalProperties: false,
  required: [
    'schemaVersion', 'id', 'title', 'status', 'objective', 'board', 'ball',
    'fixedPieces', 'inventory', 'rules', 'goal',
  ],
  properties: {
    schemaVersion: { const: '0.1.0' },
    id: { type: 'string', pattern: '^[a-z][a-z0-9_-]{0,63}$' },
    title: { type: 'string', minLength: 1, maxLength: 120 },
    status: { enum: ['draft_unvalidated', 'validated'] },
    objective: { type: 'string', minLength: 1, maxLength: 500 },
    board: {
      type: 'object',
      additionalProperties: false,
      required: ['cols', 'rows', 'tileSize', 'heightStep'],
      properties: {
        cols: { type: 'integer', minimum: 3, maximum: 20 },
        rows: { type: 'integer', minimum: 3, maximum: 20 },
        tileSize: { const: 0.2 },
        heightStep: { const: 0.05 },
      },
    },
    ball: {
      type: 'object',
      additionalProperties: false,
      required: ['radius', 'mass'],
      properties: {
        radius: { const: 0.02 },
        mass: { type: 'number', minimum: 0.003, maximum: 0.02 },
      },
    },
    fixedPieces: { type: 'array', minItems: 2, maxItems: 160, items: { $ref: '#/$defs/piece' } },
    inventory: {
      type: 'array',
      maxItems: 24,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['assetId', 'quantity'],
        properties: {
          assetId: { $ref: '#/$defs/assetId' },
          quantity: { type: 'integer', minimum: 1, maximum: 64 },
        },
      },
    },
    rules: {
      type: 'object',
      additionalProperties: false,
      required: ['maxAnchorHeightSteps', 'allowRotation', 'allowStacking', 'simulationLimitSeconds'],
      properties: {
        maxAnchorHeightSteps: { type: 'integer', minimum: 0, maximum: 20 },
        allowRotation: { type: 'boolean' },
        allowStacking: { type: 'boolean' },
        parameterLocks: { type: 'object', additionalProperties: { $ref: '#/$defs/params' } },
        simulationLimitSeconds: { type: 'number', exclusiveMinimum: 0, maximum: 120 },
      },
    },
    goal: {
      type: 'object',
      additionalProperties: false,
      required: ['pieceId', 'dwellSeconds', 'maxSpeed'],
      properties: {
        pieceId: { $ref: '#/$defs/id' },
        dwellSeconds: { type: 'number', exclusiveMinimum: 0, maximum: 5 },
        maxSpeed: { type: 'number', minimum: 0, maximum: 1 },
      },
    },
  },
  $defs: {
    id: { type: 'string', pattern: '^[a-z][a-z0-9_-]{0,63}$' },
    assetId: {
      enum: [
        'ball_start', 'straight_track', 'slope_track', 'curved_track', 'bridge',
        'transparent_tube', 'spring_launcher', 'funnel', 'fan', 'goal',
        'conveyor_belt', 'trampoline', 'side_puncher', 'bumper_prism',
        'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad',
      ],
    },
    params: {
      type: 'object',
      additionalProperties: { type: ['number', 'boolean', 'string'] },
      maxProperties: 16,
    },
    piece: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'assetId', 'cell', 'anchorHeightSteps', 'yawQuarterTurns', 'params'],
      properties: {
        id: { $ref: '#/$defs/id' },
        assetId: { $ref: '#/$defs/assetId' },
        cell: {
          type: 'object',
          required: ['c', 'r'],
          additionalProperties: false,
          properties: {
            c: { type: 'integer', minimum: 0, maximum: 19 },
            r: { type: 'integer', minimum: 0, maximum: 19 },
          },
        },
        anchorHeightSteps: { type: 'integer', minimum: 0, maximum: 20 },
        yawQuarterTurns: { enum: [0, 1, 2, 3] },
        params: { $ref: '#/$defs/params' },
      },
    },
  },
};

const ajv = new Ajv({ allErrors: true, strict: false });
const validateSchema = ajv.compile(schema);

export function validateLevel(level: unknown): { ok: boolean; errors: string[] } {
  if (!validateSchema(level)) {
    const errors = (validateSchema.errors ?? []).map(e => `${e.instancePath || '/'}: ${e.message}`);
    return { ok: false, errors };
  }
  return { ok: true, errors: [] };
}

export function validateLevelSemantic(level: LevelDocument): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const ids = new Set<string>();
  const allPieces = [...level.fixedPieces];

  // 1. ids únicos
  for (const p of allPieces) {
    if (ids.has(p.id)) errors.push(`id duplicado: ${p.id}`);
    ids.add(p.id);
  }

  // 2. goal.pieceId existe e é peça fixa
  if (!level.fixedPieces.some(p => p.id === level.goal.pieceId)) {
    errors.push(`goal.pieceId '${level.goal.pieceId}' não é uma peça fixa`);
  }

  // 3. board: peças dentro dos limites
  for (const p of allPieces) {
    if (p.cell.c < 0 || p.cell.c >= level.board.cols || p.cell.r < 0 || p.cell.r >= level.board.rows) {
      errors.push(`peça ${p.id} fora do board: (${p.cell.c},${p.cell.r})`);
    }
  }

  // 4. footprint: ocupação dentro dos limites (simplificado: apenas âncora)
  for (const p of allPieces) {
    if (p.anchorHeightSteps < 0 || p.anchorHeightSteps > level.rules.maxAnchorHeightSteps) {
      errors.push(`peça ${p.id} altura ${p.anchorHeightSteps} > max ${level.rules.maxAnchorHeightSteps}`);
    }
  }

  // 5. inventário: assetIds válidos, quantidades positivas
  const validAssetIds = new Set([
    'ball_start', 'straight_track', 'slope_track', 'curved_track', 'bridge',
    'transparent_tube', 'spring_launcher', 'funnel', 'fan', 'goal',
    'conveyor_belt', 'trampoline', 'side_puncher', 'bumper_prism',
    'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad',
  ]);
  for (const slot of level.inventory) {
    if (!validAssetIds.has(slot.assetId)) errors.push(`inventory assetId inválido: ${slot.assetId}`);
    if (slot.quantity < 1) errors.push(`inventory quantity inválida: ${slot.quantity}`);
  }

  // 6. simulação: limite positivo e ≤ 120 s (schema exige o campo; o tipo é opcional por P2–P4)
  const simLimit = level.rules.simulationLimitSeconds;
  if (typeof simLimit !== 'number' || simLimit <= 0 || simLimit > 120) {
    errors.push(`simulationLimitSeconds inválido: ${simLimit}`);
  }

  // 7. goal: dwell e speed dentro de faixas
  if (level.goal.dwellSeconds <= 0 || level.goal.dwellSeconds > 5) {
    errors.push(`goal.dwellSeconds inválido: ${level.goal.dwellSeconds}`);
  }
  if (level.goal.maxSpeed < 0 || level.goal.maxSpeed > 1) {
    errors.push(`goal.maxSpeed inválido: ${level.goal.maxSpeed}`);
  }

  return { ok: errors.length === 0, errors };
}

export function validateLevelFull(level: unknown): { ok: boolean; errors: string[] } {
  const schemaResult = validateLevel(level);
  if (!schemaResult.ok) return schemaResult;
  const semanticResult = validateLevelSemantic(level as LevelDocument);
  return { ok: semanticResult.ok, errors: semanticResult.errors };
}

// Converte LevelDocument validado para Piece[] (peças colocadas para restore).
export function piecesFromLevel(level: LevelDocument): Piece[] {
  return level.fixedPieces.map(p => ({ ...p }));
}