import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pack = JSON.parse(
  readFileSync(new URL('../src/data/layouts.json', import.meta.url), 'utf8'),
);
const layouts = pack.layouts;
const CODES = ['TH', 'PF', 'DI', 'RE', 'PA'];

test('layout pack covers all 15 pairings with three layouts each', () => {
  const ids = layouts.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate layout ids');
  for (let i = 0; i < CODES.length; i++) {
    for (let j = i; j < CODES.length; j++) {
      const key = [CODES[i], CODES[j]].sort().join('-');
      for (const v of ['A', 'B', 'C']) {
        assert.ok(ids.includes(`${key}-${v}`), `missing ${key}-${v}`);
      }
    }
  }
  assert.equal(layouts.length, 45);
});

test('geometry is quantised, closed polygons with sane bounds', () => {
  assert.equal(pack.quant, 20);
  for (const l of layouts) {
    assert.equal(l.w, 60);
    assert.equal(l.h, 44);
    assert.ok(l.zones.length >= 2, `${l.id} needs deployment zones`);
    const pieces = l.areas.flatMap(a => a.p);
    assert.ok(pieces.length > 5, `${l.id} has too few terrain pieces`);
    for (const p of pieces) {
      assert.ok(p.q.length % 2 === 0 && p.q.length >= 6, `${l.id} bad point array`);
      for (let i = 0; i < p.q.length; i += 2) {
        const x = p.q[i] / pack.quant;
        const y = p.q[i + 1] / pack.quant;
        assert.ok(x >= -1 && x <= 61 && y >= -1 && y <= 45, `${l.id} point outside board: ${x},${y}`);
      }
    }
  }
});

test('objective areas match the mission objective count', () => {
  const expected = {
    'DI-DI': 5, 'DI-PA': 6, 'DI-PF': 6, 'DI-RE': 6, 'DI-TH': 6,
    'PA-PA': 5, 'PA-PF': 6, 'PA-RE': 5, 'PA-TH': 6,
    'PF-PF': 6, 'PF-RE': 6, 'PF-TH': 6,
    'RE-RE': 6, 'RE-TH': 5,
    'TH-TH': 5,
  };
  for (const l of layouts) {
    const key = l.m.join('-');
    if (expected[key] === undefined) continue;
    const objs = l.areas.filter(a => a.obj).length;
    assert.equal(objs, expected[key], `${l.id} objective count`);
  }
});

test('attacker and defender edges are declared', () => {
  for (const l of layouts) {
    assert.ok(['top', 'bottom', 'left', 'right'].includes(l.atk), `${l.id} attacker edge`);
    assert.ok(['top', 'bottom', 'left', 'right'].includes(l.def), `${l.id} defender edge`);
    assert.ok(l.label.length > 3, `${l.id} label`);
  }
});
