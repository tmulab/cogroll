import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Ajv2020 } from 'ajv/dist/2020.js';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'));

test('kit 0.1.0 local: nível, peças e referências do rascunho', () => {
  const schema = read('specs/level.schema.json');
  const level = read('levels/level_001_draft.json');
  const fixture = read('levels/level_001_fixture_draft.json');
  const catalog = read('specs/asset_catalog.json');
  const ajv = new Ajv2020({ allErrors: true });
  const validate = ajv.compile(schema);
  assert.equal(validate(level), true, ajv.errorsText(validate.errors));
  assert.equal(validate({ ...level, fixedPieces: [{}] }), false);
  const validatePiece = ajv.compile({ $defs: schema.$defs, $ref: '#/$defs/piece' });
  assert.equal(fixture.levelId, level.id);
  assert.equal(fixture.status, 'candidate_not_run');
  assert.equal(level.status, 'draft_unvalidated');
  assert.ok(fixture.candidatePlacedPieces.length > 0);
  for (const piece of fixture.candidatePlacedPieces) {
    assert.equal(validatePiece(piece), true, ajv.errorsText(validatePiece.errors));
  }
  const ids = new Set(catalog.assets.map((asset: { id: string }) => asset.id));
  assert.equal(ids.size, 12);
  assert.equal(ids.size, catalog.assets.length);
  for (const item of [...level.fixedPieces, ...level.inventory, ...fixture.candidatePlacedPieces]) {
    assert.ok(ids.has(item.assetId), `Asset desconhecido: ${item.assetId}`);
  }
});
