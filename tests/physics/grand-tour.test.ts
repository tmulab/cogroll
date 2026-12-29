// Teste de integração da máquina "Grand Tour da Oficina" (17 peças, todos os 7 tipos
// placáveis, 2 molas e 2 sopradores simultâneos) terminando capturada dentro do copo goal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { Editor } from '../../src/build/editor.ts';
import { cellCenter } from '../../src/domain/catalog.ts';
import { sandboxDocument } from '../../src/levels/sandbox.ts';
import { importAssembly } from '../../src/persistence/save.ts';
import { createSceneSession } from '../../src/physics/scene.ts';

test('Grand Tour: 17 peças, 7 tipos, 2 molas e 2 sopradores terminam capturadas no goal', async t => {
  const raw = fs.readFileSync('docs/oficina-grand-tour.json', 'utf8');
  const parsed = importAssembly(raw);
  assert.equal(parsed.ok, true, 'JSON do Grand Tour deve importar sem erros');
  assert.equal(parsed.kind, 'assembly');
  const placed = parsed.save.placed;
  assert.equal(placed.length, 17);

  const editor = new Editor(sandboxDocument.board, sandboxDocument.fixedPieces, sandboxDocument.inventory, sandboxDocument.rules);
  for (const p of placed) {
    const r = editor.place(p.assetId, p.cell, p.anchorHeightSteps, p.yawQuarterTurns, p.params);
    assert.ok(r.ok, `peça ${p.id} (${p.assetId}) rejeitada pelo Editor: ${r.ok ? '' : r.reasons.join('; ')}`);
  }

  const used = new Set(placed.map(p => p.assetId));
  const ORIGINAL_7 = ['straight_track', 'slope_track', 'curved_track', 'spring_launcher', 'bridge', 'transparent_tube', 'fan'];
  for (const id of ORIGINAL_7) assert.ok(used.has(id), `faltou peça do tipo ${id}`);

  const goalPiece = sandboxDocument.fixedPieces.find(p => p.assetId === 'goal')!;
  const goalCenter = cellCenter(goalPiece.cell.c, goalPiece.cell.r);

  const session = await createSceneSession(sandboxDocument, editor.pieces);
  t.after(session.dispose);
  const runOnce = () => {
    session.run();
    const firedIds = new Set<string>();
    for (let i = 0; i < 2000 && session.snapshot().phase === 'running'; i++) {
      session.step();
      for (const sp of session.snapshot().mechanisms.springs) {
        if (sp.phase === 'launched') firedIds.add(sp.pieceId);
      }
    }
    return { end: session.snapshot(), firedCount: firedIds.size };
  };

  const first = runOnce();
  assert.equal(first.firedCount, 2, `esperado 2 molas disparando, disparou ${first.firedCount}`);
  assert.equal(first.end.phase, 'solved', `esperado phase=solved, obteve ${first.end.phase} em (${first.end.position.x.toFixed(3)}, ${first.end.position.y.toFixed(3)}, ${first.end.position.z.toFixed(3)})`);
  const dist = Math.hypot(first.end.position.x - goalCenter.x, first.end.position.z - goalCenter.z);
  assert.ok(dist <= 0.048, `bola deve ficar contida dentro do copo verde (dist=${dist.toFixed(4)} m <= 0.048 m)`);

  session.reset();
  const second = runOnce();
  assert.equal(second.firedCount, 2, 'segunda execução após reset deve disparar as 2 molas');
  assert.equal(second.end.phase, 'solved', 'segunda execução deve ser capturada no goal');
  assert.equal(second.end.tick, first.end.tick, 'execução após reset deve ser determinística');
});
