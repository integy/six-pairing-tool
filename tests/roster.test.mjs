import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../public/teams/', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL(name, dir), 'utf8'));

const HOME = 'morning';
const OPPONENTS = ['king-crimson', 'old-seafood', 'hk-academy', 'lik-chi', 'tok-kyu'];
const ALL = [HOME, ...OPPONENTS];

test('manifest lists the Morning娘 main team plus the five event opponents', () => {
  const manifest = read('manifest.json');
  assert.deepEqual(manifest.map(m => m.key), ALL);
  const files = readdirSync(dir).filter(x => x.endsWith('-team.json')).sort();
  assert.deepEqual(files, ALL.map(k => `${k}-team.json`).sort());
});

test('every team is exactly 6v6 with name, army and a score object', () => {
  for (const key of ALL) {
    const team = read(`${key}-team.json`);
    assert.equal(team.key, key);
    assert.ok(team.name, `${key} missing name`);
    assert.equal(team.players.length, 6, `${key} must be 6v6`);
    for (const p of team.players) {
      assert.ok(p.name && p.army, `${key} player missing name/army`);
      assert.equal(typeof p.scores, 'object');
    }
  }
});

test('force dispositions use canonical keys', () => {
  const valid = new Set(['reconnaissance', 'priority-assets', 'disruption', 'take-and-hold', 'purge-the-foe']);
  for (const key of ALL) {
    for (const p of read(`${key}-team.json`).players) {
      assert.ok(p.forceDisposition, `${key}/${p.name} missing forceDisposition`);
      assert.ok(valid.has(p.forceDisposition), `${key}/${p.name}: ${p.forceDisposition}`);
    }
  }
});

test('any score present is a 1-5 rating in half steps against a real opponent name', () => {
  const home = read(`${HOME}-team.json`);
  const names = new Set(OPPONENTS.flatMap(k => read(`${k}-team.json`).players.map(p => p.name)));
  for (const p of home.players) {
    for (const [opp, v] of Object.entries(p.scores || {})) {
      assert.ok(names.has(opp), `unknown opponent ${opp} on ${p.name}`);
      assert.ok(v >= 1 && v <= 5 && (v * 2) % 1 === 0, `${p.name} vs ${opp}: ${v}`);
    }
  }
  for (const key of OPPONENTS) {
    for (const p of read(`${key}-team.json`).players) assert.deepEqual(p.scores, {}, `${key}/${p.name}`);
  }
});
