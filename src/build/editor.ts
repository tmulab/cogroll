// Regras puras do editor: footprint, ocupação, ports, validação e inventário,
// além do estado de edição com undo/redo por snapshots. Sem DOM nem Three.
import {
  CATALOG, cellCenter, heightStep, rotateCellOffset, rotateDir,
} from '../domain/catalog.ts';
import type { Board, InventorySlot, Piece, Rules } from '../domain/scene.ts';

export type PlacementResult = { ok: true; piece: Piece } | { ok: false; reasons: string[] };

export function occupiedCells(piece: Piece): { c: number; r: number }[] {
  const asset = CATALOG[piece.assetId];
  if (!asset) return [];
  return asset.footprint.map(([dc, dr]) => {
    const [rc, rr] = rotateCellOffset(dc, dr, piece.yawQuarterTurns);
    return { c: piece.cell.c + rc, r: piece.cell.r + rr };
  });
}

export function inBounds(cell: { c: number; r: number }, board: Board): boolean {
  return cell.c >= 0 && cell.c < board.cols && cell.r >= 0 && cell.r < board.rows;
}

// Posição mundial da porta (linha de centro da esfera) e direção já rotacionada.
export function worldPort(piece: Piece, portName: string) {
  const asset = CATALOG[piece.assetId];
  const port = asset?.ports.find(p => p.name === portName);
  if (!asset || !port) return null;
  const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
  const rootY = piece.anchorHeightSteps * heightStep;
  const [lx, lz] = rotateDir(port.localCenterline[0], port.localCenterline[2], piece.yawQuarterTurns);
  const [dx, dz] = rotateDir(port.direction[0], port.direction[2], piece.yawQuarterTurns);
  return {
    center: { x: x + lx, y: rootY + port.localCenterline[1], z: z + lz },
    dir: { dx, dz },
    kind: port.kind,
  };
}

const PORT_TOLERANCE = 0.002;

// Conexão compatível: uma porta out alinha com uma porta in, direções opostas e centros
// coincidentes dentro da tolerância de 2 mm (docs/04). Retorna o par, ou null.
export function matchingPorts(a: Piece, b: Piece) {
  const assetA = CATALOG[a.assetId];
  const assetB = CATALOG[b.assetId];
  if (!assetA || !assetB) return null;
  for (const pa of assetA.ports) {
    if (pa.kind !== 'out') continue;
    for (const pb of assetB.ports) {
      if (pb.kind !== 'in') continue;
      const wa = worldPort(a, pa.name)!;
      const wb = worldPort(b, pb.name)!;
      const opposite = wa.dir.dx === -wb.dir.dx && wa.dir.dz === -wb.dir.dz;
      const aligned = Math.abs(wa.center.x - wb.center.x) <= PORT_TOLERANCE &&
        Math.abs(wa.center.y - wb.center.y) <= PORT_TOLERANCE &&
        Math.abs(wa.center.z - wb.center.z) <= PORT_TOLERANCE;
      if (opposite && aligned) return { out: pa.name, in: pb.name, from: a.id, to: b.id };
    }
  }
  return null;
}

export function validatePlacement(
  piece: Piece,
  others: Piece[],
  board: Board,
  rules: Rules,
): PlacementResult {
  const reasons: string[] = [];
  const cells = occupiedCells(piece);
  if (cells.some(cell => !inBounds(cell, board))) reasons.push('Fora dos limites do tabuleiro.');
  if (piece.anchorHeightSteps < 0 || piece.anchorHeightSteps > rules.maxAnchorHeightSteps) {
    reasons.push('Altura de ancoragem acima do permitido pelo nível.');
  }
  const used = new Set(others.map(o => occupiedCells(o).map(c => `${c.c},${c.r}`)).flat());
  for (const cell of cells) {
    if (used.has(`${cell.c},${cell.r}`)) reasons.push('Sobreposição com outra peça.');
  }
  if (reasons.length) return { ok: false, reasons };
  return { ok: true, piece };
}

export function availableInventory(assetId: string, placed: Piece[], inventory: InventorySlot[]) {
  const slot = inventory.find(s => s.assetId === assetId);
  const total = slot?.quantity ?? 0;
  const used = placed.filter(p => p.assetId === assetId).length;
  return total - used;
}

// Encaixe: altura de ancoragem que alinha qualquer porta compatível (entrada com saída
// do vizinho ou saída com entrada do vizinho, inclusive em peças multi-célula como bridge).
// Retorna null se não houver porta vizinha compatível; snapHeightSteps mantém fallback 0.
export function snapHeightOrNull(assetId: string, yaw: number, cell: { c: number; r: number }, others: Piece[]): number | null {
  const asset = CATALOG[assetId];
  if (!asset || asset.ports.length === 0) return null;
  const candidate: Piece = { id: '__snap__', assetId, cell, anchorHeightSteps: 0, yawQuarterTurns: yaw, params: {} };
  const match = (wantKind: 'in' | 'out', otherKind: 'in' | 'out'): number | null => {
    for (const cp of asset.ports) {
      if (cp.kind !== wantKind) continue;
      const wc = worldPort(candidate, cp.name)!;
      for (const other of others) {
        const oa = CATALOG[other.assetId];
        if (!oa) continue;
        for (const op of oa.ports) {
          if (op.kind !== otherKind) continue;
          const wo = worldPort(other, op.name)!;
          const opposite = wc.dir.dx === -wo.dir.dx && wc.dir.dz === -wo.dir.dz;
          const planar = Math.abs(wc.center.x - wo.center.x) <= PORT_TOLERANCE &&
            Math.abs(wc.center.z - wo.center.z) <= PORT_TOLERANCE;
          if (opposite && planar) {
            const steps = Math.round((wo.center.y - cp.localCenterline[1]) / heightStep);
            if (steps >= 0) return steps;
          }
        }
      }
    }
    return null;
  };
  return match('in', 'out') ?? match('out', 'in') ?? match('out', 'out') ?? match('in', 'in');
}

export function snapHeightSteps(assetId: string, yaw: number, cell: { c: number; r: number }, others: Piece[], fallback = 0) {
  return snapHeightOrNull(assetId, yaw, cell, others) ?? fallback;
}

export class Editor {
  private placed: Piece[] = [];
  private undoStack: Piece[][] = [];
  private redoStack: Piece[][] = [];
  private nextId = 1;
  private readonly board: Board;
  private readonly fixed: Piece[];
  private readonly inventory: InventorySlot[];
  private readonly rules: Rules;
  // Modo autoria (P8): o autor posiciona peças fixas (inclusive ball_start/goal/funnel,
  // placeable=false no catálogo) sem limite de inventário.
  private readonly authoring: boolean;

  constructor(board: Board, fixed: Piece[], inventory: InventorySlot[], rules: Rules, authoring = false) {
    this.board = board;
    this.fixed = fixed;
    this.inventory = inventory;
    this.rules = rules;
    this.authoring = authoring;
  }

  get pieces(): Piece[] { return this.placed.map(clone); }
  canUndo() { return this.undoStack.length > 0; }
  canRedo() { return this.redoStack.length > 0; }
  available(assetId: string) { return availableInventory(assetId, this.placed, this.inventory); }
  private push() { this.undoStack.push(this.placed.map(clone)); this.redoStack = []; }

  place(assetId: string, cell: { c: number; r: number }, anchorHeightSteps = 0, yaw = 0, params: Record<string, unknown> = {}): PlacementResult {
    if (!CATALOG[assetId]) return { ok: false, reasons: ['Peça não faz parte do inventário.'] };
    if (!this.authoring) {
      if (!CATALOG[assetId].placeable) return { ok: false, reasons: ['Peça não faz parte do inventário.'] };
      if (this.available(assetId) <= 0) return { ok: false, reasons: ['Quantidade esgotada no inventário.'] };
    }
    const piece: Piece = { id: `piece_${this.nextId++}`, assetId, cell, anchorHeightSteps, yawQuarterTurns: yaw, params: { ...params } };
    const result = validatePlacement(piece, [...this.fixed, ...this.placed], this.board, this.rules);
    if (!result.ok) return result;
    this.push();
    this.placed.push(piece);
    return { ok: true, piece };
  }

  rotate(id: string): PlacementResult {
    const index = this.placed.findIndex(p => p.id === id);
    if (index < 0) return { ok: false, reasons: ['Peça não encontrada.'] };
    if (!this.rules.allowRotation) return { ok: false, reasons: ['Rotação bloqueada pelo nível.'] };
    const candidate = { ...this.placed[index], yawQuarterTurns: (this.placed[index].yawQuarterTurns + 1) % 4 };
    const others = this.placed.filter(p => p.id !== id);
    const result = validatePlacement(candidate, [...this.fixed, ...others], this.board, this.rules);
    if (!result.ok) return result;
    this.push();
    this.placed[index] = candidate;
    return { ok: true, piece: candidate };
  }

  move(id: string, cell: { c: number; r: number }, anchorHeightSteps: number): PlacementResult {
    const index = this.placed.findIndex(p => p.id === id);
    if (index < 0) return { ok: false, reasons: ['Peça não encontrada.'] };
    const candidate = { ...this.placed[index], cell, anchorHeightSteps };
    const others = this.placed.filter(p => p.id !== id);
    const result = validatePlacement(candidate, [...this.fixed, ...others], this.board, this.rules);
    if (!result.ok) return result;
    this.push();
    this.placed[index] = candidate;
    return { ok: true, piece: candidate };
  }

  remove(id: string): boolean {
    const index = this.placed.findIndex(p => p.id === id);
    if (index < 0) return false;
    this.push();
    this.placed.splice(index, 1);
    return true;
  }

  // Ajuste de parâmetros de uma peça colocada (P8): merge em params. Sem push de undo —
  // o undo continua cobrindo operações de posicionamento (place/move/rotate/remove).
  setParams(id: string, patch: Record<string, unknown>): boolean {
    const piece = this.placed.find(p => p.id === id);
    if (!piece) return false;
    piece.params = { ...piece.params, ...patch };
    return true;
  }

  undo(): Piece[] | null {
    const previous = this.undoStack.pop();
    if (!previous) return null;
    this.redoStack.push(this.placed.map(clone));
    this.placed = previous;
    return this.pieces;
  }

  redo(): Piece[] | null {
    const next = this.redoStack.pop();
    if (!next) return null;
    this.undoStack.push(this.placed.map(clone));
    this.placed = next;
    return this.pieces;
  }
}

function clone(piece: Piece): Piece {
  return { ...piece, cell: { ...piece.cell }, params: { ...piece.params } };
}
