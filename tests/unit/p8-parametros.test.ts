// Testes unitários dos parâmetros por peça (P8): specs com as faixas dos mecanismos,
// valor efetivo (params > locks > fallback), clamp, Editor.place/setParams e
// preservação em export/import de montagem.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PARAM_SPECS, clampParam, effectiveParam, paramSpecs } from '../../src/domain/params.ts';
import {
  SPRING_K_RANGE, COMPRESSION_RANGE, ANGLE_RANGE,
  CHALLENGE_SPRING_K, CHALLENGE_COMPRESSION, CHALLENGE_ANGLE_DEG,
} from '../../src/mechanisms/spring.ts';
import {
  AIR_SPEED_RANGE, NOZZLE_YAW_OFFSET_RANGE, DEFAULT_AIR_SPEED, DEFAULT_NOZZLE_YAW_OFFSET_DEG,
} from '../../src/mechanisms/wind.ts';
import { Editor } from '../../src/build/editor.ts';
import { tutorialLevel } from '../../src/levels/tutorial.ts';
import { authoringInventory } from '../../src/persistence/custom-levels.ts';
import { createSave, importAssembly } from '../../src/persistence/save.ts';
import type { Piece } from '../../src/domain/scene.ts';

const board = tutorialLevel.board;
const rules = tutorialLevel.rules;

test('P8 P-01: specs da mola usam as faixas de spring.ts', () => {
  const specs = paramSpecs('spring_launcher');
  assert.equal(specs.length, 3);
  const k = specs.find(s => s.key === 'springK')!;
  assert.deepEqual([k.min, k.max], SPRING_K_RANGE);
  const c = specs.find(s => s.key === 'compression')!;
  assert.deepEqual([c.min, c.max], COMPRESSION_RANGE);
  const a = specs.find(s => s.key === 'angleDeg')!;
  assert.deepEqual([a.min, a.max], ANGLE_RANGE);
  assert.equal(k.fallback, CHALLENGE_SPRING_K);
  assert.equal(c.fallback, CHALLENGE_COMPRESSION);
  assert.equal(a.fallback, CHALLENGE_ANGLE_DEG);
  assert.deepEqual(PARAM_SPECS.spring_launcher!.map(s => s.key), ['springK', 'compression', 'angleDeg']);
});

test('P8 P-02: specs do soprador usam as faixas de wind.ts', () => {
  const specs = paramSpecs('fan');
  assert.equal(specs.length, 2);
  const air = specs.find(s => s.key === 'airSpeed')!;
  assert.deepEqual([air.min, air.max], AIR_SPEED_RANGE);
  assert.equal(air.fallback, DEFAULT_AIR_SPEED);
  const off = specs.find(s => s.key === 'nozzleYawOffsetDeg')!;
  assert.deepEqual([off.min, off.max], NOZZLE_YAW_OFFSET_RANGE);
  assert.equal(off.fallback, DEFAULT_NOZZLE_YAW_OFFSET_DEG);
});

test('P8 P-03: assets sem parâmetros não têm specs', () => {
  assert.deepEqual(paramSpecs('straight_track'), []);
  assert.deepEqual(paramSpecs('goal'), []);
  assert.deepEqual(paramSpecs('asset_inexistente'), []);
});

test('P8 P-04: effectiveParam segue piece.params > locks > fallback', () => {
  // params vencem locks (mesma ordem de merge de springParams/fanParams)
  assert.equal(effectiveParam('spring_launcher', 'springK', { springK: 30 }, { springK: 10 }), 30);
  // sem params, o lock vale
  assert.equal(effectiveParam('spring_launcher', 'springK', {}, { springK: 10 }), 10);
  // sem nada, o fallback do mecanismo
  assert.equal(effectiveParam('spring_launcher', 'springK', {}, undefined), CHALLENGE_SPRING_K);
  // valor não numérico cai no fallback
  assert.equal(effectiveParam('fan', 'airSpeed', { airSpeed: 'rápido' }, undefined), DEFAULT_AIR_SPEED);
});

test('P8 P-05: clampParam mantém dentro da faixa', () => {
  const k = paramSpecs('spring_launcher').find(s => s.key === 'springK')!;
  assert.equal(clampParam(k, 100), SPRING_K_RANGE[1]);
  assert.equal(clampParam(k, 1), SPRING_K_RANGE[0]);
  assert.equal(clampParam(k, 20), 20);
  assert.equal(clampParam(k, NaN), k.fallback);
});

test('P8 P-06: Editor.place aceita params e setParams faz merge', () => {
  const editor = new Editor(board, [], authoringInventory(), rules, true);
  const placed = editor.place('spring_launcher', { c: 1, r: 1 }, 0, 0, { springK: 25, compression: 0.03 });
  assert.equal(placed.ok, true);
  assert.deepEqual(editor.pieces[0].params, { springK: 25, compression: 0.03 });
  const id = placed.ok ? placed.piece.id : 'x';
  assert.equal(editor.setParams(id, { angleDeg: 40 }), true);
  assert.deepEqual(editor.pieces[0].params, { springK: 25, compression: 0.03, angleDeg: 40 });
  // id desconhecido devolve false
  assert.equal(editor.setParams('piece_999', { springK: 10 }), false);
});

test('P8 P-07: move e rotate preservam params', () => {
  const editor = new Editor(board, [], authoringInventory(), rules, true);
  const placed = editor.place('fan', { c: 2, r: 2 }, 0, 0, { airSpeed: 6 });
  assert.equal(placed.ok, true);
  const id = placed.ok ? placed.piece.id : '';
  editor.move(id, { c: 3, r: 2 }, 0);
  editor.rotate(id);
  assert.deepEqual(editor.pieces[0].params, { airSpeed: 6 });
});

test('P8 P-08: export/import de montagem preserva params', () => {
  const piece: Piece = {
    id: 'p1', assetId: 'spring_launcher', cell: { c: 1, r: 1 },
    anchorHeightSteps: 0, yawQuarterTurns: 0, params: { springK: 35, compression: 0.02 },
  };
  const text = JSON.stringify(createSave(tutorialLevel, [piece]));
  const result = importAssembly(text);
  assert.equal(result.ok, true);
  if (!result.ok || result.kind !== 'assembly') return;
  assert.deepEqual(result.save.placed[0].params, { springK: 35, compression: 0.02 });
});