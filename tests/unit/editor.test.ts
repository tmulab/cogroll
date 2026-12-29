import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG, rotateCellOffset, rotateDir, rotatePlanar } from '../../src/domain/catalog.ts';
import {
  Editor, matchingPorts, occupiedCells, snapHeightSteps, validatePlacement, worldPort,
} from '../../src/build/editor.ts';
import { tutorial, tutorialSolution } from '../../src/levels/tutorial.ts';
import type { Piece } from '../../src/domain/scene.ts';

function piece(assetId: string, c: number, r: number, steps = 0, yaw = 0): Piece {
  return { id: `p_${assetId}_${c}_${r}`, assetId, cell: { c, r }, anchorHeightSteps: steps, yawQuarterTurns: yaw, params: {} };
}

test('U-01: yaw rotaciona offsets e direções cardeais exatamente', () => {
  assert.deepEqual(rotatePlanar(1, 0, 0), [1, 0]);
  assert.deepEqual(rotatePlanar(1, 0, 1), [0, 1]);   // +X -> +Z
  assert.deepEqual(rotatePlanar(0, 1, 1), [-1, 0]);  // +Z -> -X
  assert.deepEqual(rotatePlanar(1, 0, 2), [-1, 0]);
  assert.deepEqual(rotatePlanar(1, 0, 3), [0, -1]);
  assert.deepEqual(rotateCellOffset(1, 0, 1), [0, 1]);
  assert.deepEqual(rotateDir(1, 0, 1), [0, 1]);
  assert.deepEqual(rotateDir(-1, 0, 2), [1, 0]);
});

test('U-01: porta do mundo respeita yaw e altura de ancoragem', () => {
  const start = piece('ball_start', 0, 3, 2, 0);
  const out = worldPort(start, 'port_out_e')!;
  assert.ok(Math.abs(out.center.x - 0.2) < 1e-9);
  assert.ok(Math.abs(out.center.y - 0.15) < 1e-9);
  assert.ok(Math.abs(out.center.z - 0.7) < 1e-9);
  assert.deepEqual(out.dir, { dx: 1, dz: 0 });

  const slope = piece('slope_track', 1, 3, 1, 0);
  const inlet = worldPort(slope, 'port_in_w')!;
  assert.ok(Math.abs(inlet.center.x - 0.2) < 1e-9);
  assert.ok(Math.abs(inlet.center.y - 0.15) < 1e-9);
  assert.deepEqual(inlet.dir, { dx: -1, dz: 0 });
  assert.notEqual(matchingPorts(start, slope), null);
});

test('U-02: validação rejeita limites, sobreposição e altura excessiva', () => {
  const board = tutorial.board;
  const rules = tutorial.rules;
  const start = tutorial.fixedPieces[0];
  assert.equal(validatePlacement(piece('slope_track', 7, 3), [start], board, rules).ok, false);
  assert.equal(validatePlacement(piece('slope_track', 0, 3), [start], board, rules).ok, false);
  assert.equal(validatePlacement(piece('slope_track', 5, 3, 3), [start], board, rules).ok, false);
  assert.equal(validatePlacement(piece('slope_track', 1, 3), [start], board, rules).ok, true);
});

test('U-02: inventário limita quantidade e ocupação é calculada', () => {
  const editor = new Editor(tutorial.board, tutorial.fixedPieces, tutorial.inventory, tutorial.rules);
  assert.equal(editor.available('slope_track'), 2);
  assert.ok(editor.place('slope_track', { c: 1, r: 3 }, 1).ok);
  assert.ok(editor.place('slope_track', { c: 2, r: 3 }, 0).ok);
  assert.equal(editor.available('slope_track'), 0);
  assert.equal(editor.place('slope_track', { c: 3, r: 3 }, 0).ok, false);
  const cells = occupiedCells(piece('straight_track', 2, 3));
  assert.deepEqual(cells, [{ c: 2, r: 3 }]);
});

test('E-01: encaixe calcula a altura de ancoragem correta', () => {
  const start = tutorial.fixedPieces[0];
  assert.equal(snapHeightSteps('slope_track', 0, { c: 1, r: 3 }, [start]), 1);
  const slope1 = piece('slope_track', 1, 3, 1, 0);
  assert.equal(snapHeightSteps('slope_track', 0, { c: 2, r: 3 }, [start, slope1]), 0);
  assert.equal(snapHeightSteps('straight_track', 0, { c: 3, r: 3 }, [start, slope1]), 0);
});

test('E-01: undo/redo preservam o estado da montagem', () => {
  const editor = new Editor(tutorial.board, tutorial.fixedPieces, tutorial.inventory, tutorial.rules);
  assert.ok(editor.place('slope_track', { c: 1, r: 3 }, 1).ok);
  assert.equal(editor.pieces.length, 1);
  editor.undo();
  assert.equal(editor.pieces.length, 0);
  editor.redo();
  assert.equal(editor.pieces.length, 1);
  assert.equal(editor.pieces[0].yawQuarterTurns, 0);
  assert.ok(editor.remove(editor.pieces[0].id));
  assert.equal(editor.pieces.length, 0);
  editor.undo();
  assert.equal(editor.pieces.length, 1);
  assert.equal(editor.available('slope_track'), 1);
});

test('E-01: rotação incrementa yaw, rejeita id inexistente e completa o ciclo', () => {
  const editor = new Editor(tutorial.board, tutorial.fixedPieces, tutorial.inventory, tutorial.rules);
  assert.ok(editor.place('slope_track', { c: 1, r: 3 }, 1).ok);
  assert.equal(editor.rotate('p_does_not_exist').ok, false);
  assert.equal(editor.pieces[0].yawQuarterTurns, 0);
  assert.ok(editor.rotate(editor.pieces[0].id).ok);
  assert.equal(editor.pieces[0].yawQuarterTurns, 1);
  editor.rotate(editor.pieces[0].id);
  editor.rotate(editor.pieces[0].id);
  editor.rotate(editor.pieces[0].id);
  assert.equal(editor.pieces[0].yawQuarterTurns, 0);
});

test('E-01: rotação bloqueada pelo nível não altera a peça', () => {
  const editor = new Editor(tutorial.board, tutorial.fixedPieces, tutorial.inventory, {
    ...tutorial.rules, allowRotation: false,
  });
  assert.ok(editor.place('straight_track', { c: 1, r: 3 }, 0).ok);
  const before = editor.pieces[0].yawQuarterTurns;
  assert.equal(editor.rotate(editor.pieces[0].id).ok, false);
  assert.equal(editor.pieces[0].yawQuarterTurns, before);
});

test('catálogo mínimo P2+P3+P4 cobre start, rampa, reta, curva, mola, ponte, tubo, soprador e chegada', () => {
  for (const id of ['ball_start', 'slope_track', 'straight_track', 'curved_track', 'spring_launcher', 'bridge', 'transparent_tube', 'fan', 'goal']) {
    assert.ok(CATALOG[id], `falta ${id}`);
  }
  assert.deepEqual(
    Object.values(CATALOG).filter(a => a.placeable).map(a => a.id),
    [
      'straight_track', 'slope_track', 'curved_track', 'spring_launcher', 'bridge',
      'transparent_tube', 'fan', 'funnel',
      'conveyor_belt', 'trampoline', 'side_puncher', 'bumper_prism',
      'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad',
    ],
  );
  assert.equal(tutorialSolution.length, 3);
});

test('U-01: curved_track rotaciona portas W->S pelas 4 orientações', () => {
  const expected: Array<[[number, number], [number, number]]> = [
    [[-1, 0], [0, 1]],
    [[0, -1], [-1, 0]],
    [[1, 0], [0, -1]],
    [[0, 1], [1, 0]],
  ];
  for (let yaw = 0; yaw < 4; yaw++) {
    const curve = piece('curved_track', 2, 2, 0, yaw);
    const inW = worldPort(curve, 'port_in_w')!;
    const outS = worldPort(curve, 'port_out_s')!;
    assert.deepEqual([inW.dir.dx, inW.dir.dz], expected[yaw][0]);
    assert.deepEqual([outS.dir.dx, outS.dir.dz], expected[yaw][1]);
  }
  const straightW = piece('straight_track', 2, 3, 0, 1);
  const curve0 = piece('curved_track', 2, 2, 0, 0);
  assert.notEqual(matchingPorts(curve0, straightW), null);
  assert.equal(matchingPorts(curve0, piece('straight_track', 2, 3, 0, 0)), null);
  assert.equal(matchingPorts(curve0, piece('straight_track', 2, 3, 1, 1)), null);
});

test('U-02/E-01: peças fixas, não-placáveis, mover e limpeza de redo', () => {
  const editor = new Editor(tutorial.board, tutorial.fixedPieces, tutorial.inventory, tutorial.rules);
  assert.equal(editor.place('ball_start', { c: 1, r: 1 }, 0).ok, false);
  assert.equal(editor.place('goal', { c: 1, r: 1 }, 0).ok, false);
  assert.equal(editor.rotate('start').ok, false);
  assert.equal(editor.move('goal', { c: 5, r: 3 }, 0).ok, false);
  assert.equal(editor.remove('start'), false);

  const p = editor.place('straight_track', { c: 1, r: 1 }, 0);
  assert.ok(p.ok);
  assert.equal(editor.move(p.piece.id, { c: 0, r: 3 }, 0).ok, false, 'não sobrepõe fixa');
  assert.equal(editor.move(p.piece.id, { c: 7, r: 1 }, 0).ok, false, 'não sai do board');
  assert.ok(editor.move(p.piece.id, { c: 2, r: 2 }, 1).ok);
  assert.deepEqual(editor.pieces[0].cell, { c: 2, r: 2 });
  editor.undo();
  assert.deepEqual(editor.pieces[0].cell, { c: 1, r: 1 });
  assert.equal(editor.canRedo(), true);
  assert.ok(editor.place('slope_track', { c: 3, r: 1 }, 0).ok);
  assert.equal(editor.canRedo(), false, 'nova edição limpa a pilha de refazer');
});
