import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(
  readFileSync(new URL('../src/data/missions.json', import.meta.url), 'utf8'),
);
const FDS = ['reconnaissance', 'priority-assets', 'disruption', 'take-and-hold', 'purge-the-foe'];

test('mission pack metadata names the current Rulebook-era deck', () => {
  assert.match(data.pack.name, /2026-27/);
  assert.match(data.pack.eventCompanion, /v1\.4/);
  assert.match(data.pack.eventCompanion, /2026/);
  assert.ok(data.pack.layoutNote.length > 40, 'layout note should explain the A/B/C layouts');
  assert.ok(data.pack.layoutUrl.startsWith('https://'));
});

test('every disposition has metadata and all five mission slots', () => {
  assert.deepEqual(Object.keys(data.dispositions).sort(), [...FDS].sort());
  for (const fd of FDS) {
    const d = data.dispositions[fd];
    assert.ok(d.name && d.shortName && d.tagClass && d.color, `${fd} metadata incomplete`);
    assert.deepEqual(Object.keys(data.missions[fd]).sort(), [...FDS].sort(), `${fd} mission row incomplete`);
  }
});

test('every mission has a card image, scoring and a timing tag', () => {
  for (const fd of FDS) {
    for (const opp of FDS) {
      const m = data.missions[fd][opp];
      assert.ok(m.name, `${fd}/${opp} missing name`);
      assert.ok(m.image.startsWith('mission-cards/'), `${fd}/${opp} bad image path`);
      assert.ok(m.scoring.length >= 2, `${fd}/${opp} needs at least two scoring lines`);
      const joined = m.scoring.join(' ');
      assert.match(joined, /\d VP/, `${fd}/${opp} has no VP value`);
      assert.match(joined, /\[(End of|Any round|1st|2nd|Start|End of battle|Passive|Consecration)/,
        `${fd}/${opp} has no timing marker`);
    }
  }
});

test('Determined Acquisition carries the December 2026 rescoring', () => {
  const m = data.missions['take-and-hold'].disruption;
  assert.equal(m.name, 'Determined Acquisition');
  const joined = m.scoring.join(' ');
  assert.match(joined, /scores once per turn/, 'new "once per turn" clause missing');
  assert.match(joined, /2 VP — Control one or more objectives/, 'new 2 VP any-round clause missing');
  assert.match(joined, /excluding your home objective/);
});

test('missions with a special action expose it', () => {
  const actions = FDS.flatMap(fd => FDS.map(opp => data.missions[fd][opp]))
    .filter(m => m.action);
  assert.ok(actions.length >= 8, `expected several action missions, got ${actions.length}`);
  for (const m of actions) assert.match(m.action, /—/, `${m.name} action text looks truncated`);
});
