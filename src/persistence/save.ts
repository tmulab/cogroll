// Save local (docs/05 §7): localStorage com chave única por nível, JSON validado na leitura.
// O save referencia levelId e a versão do schema; apenas peças colocadas + configs.
import type { LevelDocument, Piece } from '../domain/scene.ts';
import { isSandboxLevel } from '../levels/sandbox.ts';
import { validateLevelFull } from './level.ts';

const SAVE_PREFIX = 'oficina-mecanica:save:';
const SAVE_VERSION = '0.1.0';

export type LocalSave = {
  schemaVersion: string;
  levelId: string;
  placed: Piece[];
  savedAt: string;
};

export function saveKey(levelId: string): string {
  return `${SAVE_PREFIX}${levelId}`;
}

export function createSave(level: LevelDocument, placed: Piece[]): LocalSave {
  return {
    schemaVersion: SAVE_VERSION,
    levelId: level.id,
    placed: placed.map(p => ({ ...p })),
    savedAt: new Date().toISOString(),
  };
}

export function validateSave(save: unknown): { ok: boolean; errors: string[] } {
  if (!save || typeof save !== 'object') return { ok: false, errors: ['save não é um objeto'] };
  const s = save as LocalSave;
  const errors: string[] = [];
  if (s.schemaVersion !== SAVE_VERSION) errors.push(`schemaVersion inválido: ${s.schemaVersion}`);
  if (!s.levelId || typeof s.levelId !== 'string') errors.push('levelId ausente ou inválido');
  if (!Array.isArray(s.placed)) errors.push('placed não é um array');
  if (typeof s.savedAt !== 'string') errors.push('savedAt ausente');
  return { ok: errors.length === 0, errors };
}

export function saveLocal(level: LevelDocument, placed: Piece[]): { ok: boolean; error?: string } {
  const save = createSave(level, placed);
  const validation = validateSave(save);
  if (!validation.ok) return { ok: false, error: validation.errors.join('; ') };
  try {
    localStorage.setItem(saveKey(level.id), JSON.stringify(save));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: `falha ao gravar localStorage: ${e}` };
  }
}

export function loadLocal(level: LevelDocument): { ok: boolean; placed: Piece[]; error?: string } {
  const key = saveKey(level.id);
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch (e) {
    return { ok: false, placed: [], error: `falha ao ler localStorage: ${e}` };
  }
  if (!raw) return { ok: true, placed: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, placed: [], error: 'save corrompido: JSON inválido' };
  }
  const validation = validateSave(parsed);
  if (!validation.ok) return { ok: false, placed: [], error: `save inválido: ${validation.errors.join('; ')}` };
  const save = parsed as LocalSave;
  if (save.levelId !== level.id) return { ok: false, placed: [], error: `save de outro nível (${save.levelId})` };
  // Valida cada peça colocada contra o documento do nível (peças, inventário, limites).
  if (!isSandboxLevel(level.id)) {
    const levelValidation = validateLevelFull(level);
    if (!levelValidation.ok) return { ok: false, placed: [], error: `nível inválido: ${levelValidation.errors.join('; ')}` };
  }
  return { ok: true, placed: save.placed.map(p => ({ ...p })) };
}

export function clearLocal(levelId: string): void {
  try { localStorage.removeItem(saveKey(levelId)); } catch { /* ignora */ }
}

// Restore: reconstrói o estado editável a partir de um save (peças colocadas + configs).
// Valida o nível e o save antes de restaurar; retorna as peças para o Editor.
export function restoreFromSave(level: LevelDocument, save: unknown): { ok: true; placed: Piece[] } | { ok: false; errors: string[] } {
  if (!isSandboxLevel(level.id)) {
    const levelValidation = validateLevelFull(level);
    if (!levelValidation.ok) return { ok: false, errors: levelValidation.errors };
  }
  const saveValidation = validateSave(save);
  if (!saveValidation.ok) return { ok: false, errors: saveValidation.errors };
  const s = save as LocalSave;
  if (s.levelId !== level.id) return { ok: false, errors: [`save de outro nível (${s.levelId})`] };
  return { ok: true, placed: s.placed.map(p => ({ ...p })) };
}

// Export/import de arquivo JSON (docs/05 §7): o usuário baixa/upload o nível.
// O formato do arquivo é o LevelDocument completo (specs/level.schema.json).
export function exportLevel(level: LevelDocument): string {
  return JSON.stringify(level, null, 2);
}

export function importLevel(text: string): { ok: true; level: LevelDocument } | { ok: false; errors: string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['JSON inválido'] };
  }
  const validation = validateLevelFull(parsed);
  if (!validation.ok) return { ok: false, errors: validation.errors };
  return { ok: true, level: parsed as LevelDocument };
}

// Export/import de montagem reproduzível (P7): preserva peças colocadas na oficina livre ou desafios.
export function exportAssembly(level: LevelDocument, placed: Piece[]): string {
  return JSON.stringify(createSave(level, placed), null, 2);
}

export function importAssembly(
  text: string,
): { ok: true; kind: 'level'; level: LevelDocument } | { ok: true; kind: 'assembly'; save: LocalSave } | { ok: false; errors: string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['JSON inválido'] };
  }
  if (parsed && typeof parsed === 'object' && 'placed' in parsed && 'levelId' in parsed) {
    const validation = validateSave(parsed);
    if (!validation.ok) return { ok: false, errors: validation.errors };
    return { ok: true, kind: 'assembly', save: parsed as LocalSave };
  }
  const lvl = importLevel(text);
  if (!lvl.ok) return lvl;
  return { ok: true, kind: 'level', level: lvl.level };
}