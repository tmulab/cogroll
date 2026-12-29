// Níveis custom criados no editor (P8 autoria): rascunho, montagem a partir das peças
// posicionadas pelo autor e persistência em localStorage. Espelha o padrão de save.ts
// (chave única por nível, JSON validado na leitura, falhas devolvidas como erro).
import type { LevelDocument, Piece } from '../domain/scene.ts';
import { validateLevelFull } from './level.ts';

const CUSTOM_PREFIX = 'oficina-mecanica:custom-level:';
const CUSTOM_INDEX_KEY = 'oficina-mecanica:custom-levels';
const SCHEMA_VERSION = '0.1.0';
const AUTHORING_QUANTITY = 99;

// Assets que o autor pode posicionar como peças fixas: todos os do catálogo que são
// peças de nível (ball_start e goal têm placeable=false no catálogo porque o jogador
// não os posiciona — na autoria, sim).
export const AUTHORING_ASSET_IDS = [
  'ball_start', 'straight_track', 'slope_track', 'curved_track', 'spring_launcher',
  'bridge', 'transparent_tube', 'fan', 'funnel',
  'conveyor_belt', 'trampoline', 'side_puncher', 'bumper_prism',
  'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad', 'goal',
] as const;

// Inventário sintético do modo autoria: o painel mostra as 10 peças com contagem alta.
// O nível publicado volta com inventory: [] (limitação do MVP — edição de inventário
// fica para iteração futura).
export function authoringInventory() {
  return AUTHORING_ASSET_IDS.map(assetId => ({ assetId, quantity: AUTHORING_QUANTITY }));
}

// Normaliza o id digitado pelo autor para o padrão do schema: ^[a-z][a-z0-9_-]{0,63}$.
// Entrada sem caracteres válidos devolve '' (o formulário reporta).
export function sanitizeLevelId(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_')
    .replace(/_+/g, '_').replace(/^_+|_+$/g, '').slice(0, 64);
  if (!cleaned) return '';
  if (/^[a-z]/.test(cleaned)) return cleaned;
  return `nivel_${cleaned}`.slice(0, 64);
}

export type DraftInput = { id: string; title: string; objective: string; cols: number; rows: number };

// Rascunho de nível novo: metadados + board do formulário; peças e goal vêm do editor.
export function buildDraftLevel(input: DraftInput): LevelDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: input.id,
    title: input.title,
    status: 'draft_unvalidated',
    objective: input.objective,
    board: { cols: input.cols, rows: input.rows, tileSize: 0.2, heightStep: 0.05 },
    ball: { radius: 0.02, mass: 0.003 },
    fixedPieces: [],
    inventory: [],
    rules: { maxAnchorHeightSteps: 4, allowRotation: true, allowStacking: false, simulationLimitSeconds: 30 },
    goal: { pieceId: '', dwellSeconds: 0.5, maxSpeed: 0.1 },
  };
}

// Monta o nível publicável a partir das peças fixas posicionadas pelo autor e do
// orçamento exato de peças (inventory opcional — vazio mantém compatibilidade P8).
export function assembleLevel(
  level: LevelDocument,
  placed: Piece[],
  inventory: Array<{ assetId: string; quantity: number }> = [],
  maxAnchorHeightSteps?: number,
): { ok: true; level: LevelDocument } | { ok: false; errors: string[] } {
  const fixedPieces = placed.map((p, i) => ({ ...p, id: `fixed_${i + 1}` }));
  const goalPieces = fixedPieces.filter(p => p.assetId === 'goal');
  if (goalPieces.length === 0) {
    return { ok: false, errors: ['Posicione a peça goal (destino) para publicar o nível.'] };
  }
  // O schema exige fixedPieces ≥ 2 (ball_start e goal são o mínimo prático).
  if (fixedPieces.length < 2) {
    return { ok: false, errors: ['Posicione pelo menos 2 peças (ball_start e goal são o mínimo).'] };
  }
  const cleanInventory = inventory
    .filter(slot => Number.isInteger(slot.quantity) && slot.quantity > 0)
    .map(slot => ({ assetId: slot.assetId, quantity: slot.quantity }));
  const maxH = maxAnchorHeightSteps !== undefined
    ? Math.max(0, Math.min(6, Math.round(maxAnchorHeightSteps)))
    : level.rules.maxAnchorHeightSteps;
  const assembled: LevelDocument = {
    ...level,
    status: 'validated',
    fixedPieces,
    inventory: cleanInventory,
    rules: { ...level.rules, maxAnchorHeightSteps: maxH },
    goal: { ...level.goal, pieceId: goalPieces[0]!.id },
  };
  const validation = validateLevelFull(assembled);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  return { ok: true, level: assembled };
}

function readIndex(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CUSTOM_INDEX_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const ids: unknown = JSON.parse(raw);
    return Array.isArray(ids) ? ids.filter((i): i is string => typeof i === 'string') : [];
  } catch {
    return [];
  }
}

function readCustomLevel(id: string): LevelDocument | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(`${CUSTOM_PREFIX}${id}`);
  } catch {
    return null;
  }
  if (!raw) return null;
  let level: unknown;
  try {
    level = JSON.parse(raw);
  } catch {
    return null;
  }
  const validation = validateLevelFull(level);
  return validation.ok ? (level as LevelDocument) : null;
}

// Levels custom válidos, na ordem do índice. Inválidos/corrompidos são ignorados.
export function listCustomLevels(): LevelDocument[] {
  const levels: LevelDocument[] = [];
  for (const id of readIndex()) {
    const level = readCustomLevel(id);
    if (level) levels.push(level);
  }
  return levels;
}

export function saveCustomLevel(level: LevelDocument): { ok: boolean; error?: string } {
  const validation = validateLevelFull(level);
  if (!validation.ok) return { ok: false, error: validation.errors.join('; ') };
  try {
    localStorage.setItem(`${CUSTOM_PREFIX}${level.id}`, JSON.stringify(level));
    const ids = readIndex();
    if (!ids.includes(level.id)) {
      ids.push(level.id);
      localStorage.setItem(CUSTOM_INDEX_KEY, JSON.stringify(ids));
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: `falha ao gravar localStorage: ${e}` };
  }
}

export function deleteCustomLevel(id: string): boolean {
  try {
    localStorage.removeItem(`${CUSTOM_PREFIX}${id}`);
    const next = readIndex().filter(entry => entry !== id);
    localStorage.setItem(CUSTOM_INDEX_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}