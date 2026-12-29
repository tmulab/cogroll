// Registro de soluções de referência (fixtures) por nível — usado pela prova de solução
// do editor (P8) e pela suíte de fixtures. Lê as fixtures existentes de src/levels/
// (não as mutua). Níveis sem fixture (sandbox_free) não aparecem aqui.
import { tutorialSolution } from '../levels/tutorial.ts';
import { challenge1Solution } from '../levels/challenge1.ts';
import { windSolution } from '../levels/wind.ts';
import { pack2Solution } from '../levels/pack2-challenge.ts';
import type { Piece } from './scene.ts';

export type SolutionSpec = {
  assetId: string;
  cell: { c: number; r: number };
  anchorHeightSteps: number;
  yawQuarterTurns: number;
  params?: Record<string, unknown>;
};

export const LEVEL_SOLUTIONS: Record<string, SolutionSpec[]> = {
  tutorial_0: tutorialSolution,
  level_001: challenge1Solution,
  wind_001: windSolution,
  pack2_001: pack2Solution,
};

export function hasSolution(levelId: string): boolean {
  return levelId in LEVEL_SOLUTIONS;
}

// Converte a fixture de referência em peças (mesma forma do helper de QA dos testes).
export function solutionPieces(levelId: string): Piece[] {
  const specs = LEVEL_SOLUTIONS[levelId];
  if (!specs) return [];
  return specs.map((spec, i) => ({
    id: `sol_${i}`,
    assetId: spec.assetId,
    cell: spec.cell,
    anchorHeightSteps: spec.anchorHeightSteps,
    yawQuarterTurns: spec.yawQuarterTurns,
    params: { ...(spec.params ?? {}) },
  }));
}