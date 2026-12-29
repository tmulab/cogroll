// Prova de solução automática (P8): cada fixture de nível vence headless e cada
// composição de falha perde. O registro (src/domain/solutions.ts) é o mesmo usado
// pelos botões "Provar solução"/"Provar fixture" do editor. Cobertura por família
// de peça: tabela auditada em docs/P8-prova-solucao.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSceneSession } from '../../src/physics/scene.ts';
import { toSceneDocument, type LevelDocument, type Piece } from '../../src/domain/scene.ts';
import { tutorialLevel, tutorialSolution, tutorialFailures } from '../../src/levels/tutorial.ts';
import { challenge1Level, challenge1Solution, challenge1Failures } from '../../src/levels/challenge1.ts';
import { windLevel, windSolution, windFailures } from '../../src/levels/wind.ts';
import { LEVEL_SOLUTIONS, hasSolution, solutionPieces } from '../../src/domain/solutions.ts';

type Spec = {
  assetId: string;
  cell: { c: number; r: number };
  anchorHeightSteps: number;
  yawQuarterTurns: number;
  params?: Record<string, unknown>;
};

function toPieces(specs: Spec[]): Piece[] {
  return specs.map((spec, i) => ({
    id: `fix_${i}`,
    assetId: spec.assetId,
    cell: spec.cell,
    anchorHeightSteps: spec.anchorHeightSteps,
    yawQuarterTurns: spec.yawQuarterTurns,
    params: { ...(spec.params ?? {}) },
  }));
}

async function runToEnd(session: Awaited<ReturnType<typeof createSceneSession>>, limit = 7200) {
  session.run();
  let guard = 0;
  while (session.snapshot().phase === 'running' && guard < limit) { session.step(); guard++; }
  return session.snapshot();
}

const CASES: Array<{ level: LevelDocument; solution: Spec[]; failures: Array<{ name: string; pieces: Spec[] }> }> = [
  { level: tutorialLevel, solution: tutorialSolution, failures: tutorialFailures },
  { level: challenge1Level, solution: challenge1Solution, failures: challenge1Failures },
  { level: windLevel, solution: windSolution, failures: windFailures },
];

test('P8 S-01: registro de soluções cobre os 4 níveis com fixture', () => {
  assert.ok(hasSolution('tutorial_0'));
  assert.ok(hasSolution('level_001'));
  assert.ok(hasSolution('wind_001'));
  assert.ok(hasSolution('pack2_001'));
  assert.ok(!hasSolution('sandbox_free'));
  assert.deepEqual(Object.keys(LEVEL_SOLUTIONS).sort(), ['level_001', 'pack2_001', 'tutorial_0', 'wind_001']);
});

test('P8 S-02: solutionPieces converte specs em peças com params', () => {
  const pieces = solutionPieces('level_001');
  assert.equal(pieces.length, 3);
  assert.deepEqual(pieces.map(p => p.assetId), ['slope_track', 'slope_track', 'spring_launcher']);
  assert.equal(pieces[2].params.springK, 20);
  assert.equal(pieces[2].params.compression, 0.025);
  assert.deepEqual(solutionPieces('sandbox_free'), []);
});

for (const { level, solution, failures } of CASES) {
  test(`P8 S-03: fixture de ${level.id} resolve headless`, async t => {
    const session = await createSceneSession(toSceneDocument(level), toPieces(solution));
    t.after(session.dispose);
    const end = await runToEnd(session);
    assert.equal(end.phase, 'solved', `${level.id}: fase ${end.phase} no tick ${end.tick}`);
  });

  test(`P8 S-04: falhas de ${level.id} não resolvem headless`, async t => {
    for (const failure of failures) {
      const session = await createSceneSession(toSceneDocument(level), toPieces(failure.pieces));
      t.after(session.dispose);
      const end = await runToEnd(session);
      assert.notEqual(end.phase, 'solved', `${level.id} / ${failure.name}: resolveu inesperadamente`);
    }
  });
}