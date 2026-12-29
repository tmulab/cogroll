// Testes unitários do módulo i18n (CogRoll pt-BR / en): paridade total de chaves,
// interpolação, cobertura de catálogo/parâmetros, persistência e zero menção à marca antiga.
import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOG } from '../../src/domain/catalog.ts';
import { PARAM_SPECS } from '../../src/domain/params.ts';
import {
  assetLabel, en, getLocale, initLocale, LOCALE_KEY, paramLabel, ptBR, setLocale, t,
} from '../../src/i18n/index.ts';

const storage = new Map<string, string>();
(globalThis as unknown as { localStorage: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => { storage.set(k, v); },
  removeItem: (k: string) => { storage.delete(k); },
};

test('i18n: paridade total de chaves entre pt-BR e en', () => {
  const ptKeys = Object.keys(ptBR).sort();
  const enKeys = Object.keys(en).sort();
  assert.deepEqual(enKeys, ptKeys);
  for (const k of ptKeys) {
    assert.ok(ptBR[k as keyof typeof ptBR].length > 0, `pt-BR vazio em ${k}`);
    assert.ok(en[k as keyof typeof en].length > 0, `en vazio em ${k}`);
  }
});

test('i18n: marca atual é CogRoll e não há referências a whizzball/wizzball', () => {
  assert.equal(ptBR.brand, 'CogRoll');
  assert.equal(en.brand, 'CogRoll');
  const allText = [...Object.values(ptBR), ...Object.values(en)].join('\n');
  assert.doesNotMatch(allText, /wh?izzball/i);
});

test('i18n: cobertura de todos os assets do catálogo e parâmetros ajustáveis', () => {
  setLocale('pt-BR');
  for (const id of Object.keys(CATALOG)) {
    assert.notEqual(assetLabel(id), id, `falta label pt-BR para asset ${id}`);
  }
  setLocale('en');
  for (const id of Object.keys(CATALOG)) {
    assert.notEqual(assetLabel(id), id, `falta label en para asset ${id}`);
  }
  for (const specs of Object.values(PARAM_SPECS)) {
    for (const s of specs) {
      setLocale('pt-BR');
      assert.notEqual(paramLabel(s.key), s.key, `falta param pt-BR para ${s.key}`);
      setLocale('en');
      assert.notEqual(paramLabel(s.key), s.key, `falta param en para ${s.key}`);
    }
  }
});

test('i18n: interpolação, persistência em localStorage e initLocale', () => {
  setLocale('pt-BR');
  assert.equal(getLocale(), 'pt-BR');
  assert.equal(storage.get(LOCALE_KEY), 'pt-BR');
  assert.equal(t('editor.flash.cell', { c: 2, r: 4 }), 'Célula (2, 4)');

  setLocale('en');
  assert.equal(getLocale(), 'en');
  assert.equal(storage.get(LOCALE_KEY), 'en');
  assert.equal(t('editor.flash.cell', { c: 2, r: 4 }), 'Cell (2, 4)');

  assert.equal(initLocale(), 'en');
  setLocale('pt-BR');
  assert.equal(initLocale(), 'pt-BR');
});
