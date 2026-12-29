// What the creatures do on the hand-made map (README sections 4 and 6). The numbers here are the tests' own, so that a change of
// the game's tuning never breaks them. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {creatures} from '../../sim/creatures.js';

const TUNE = {
  keep: 1.2,
  grazers: {walk: 20, run: 34, smell: 200, sight: 70, calms: 3, look: 60, eats: 6, patience: 60, pushes: 0, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 50, hits: 0, takes: 4},   // no harm to the gates, so that these tests see only behaviour
  light: {reach: 120}, siren: {reach: 130, blasts: 3, panics: 4, backsOff: 4},
};
const herd = (from, at = 0, count = 5) => ({species: 'grazers', from, at, count}), hunter = (from, at = 0) => ({species: 'hunter', from, at});
const run = (group, {map = MAP, tune = TUNE} = {}) => creatures(map, group, tune);
/* Step until fn(world) is true; `each` sees every step. Fails after ten minutes of game time. */
function until(world, fn, each = () => {}) {
  while (!fn(world)) { assert.ok(world.t < 600, 'it never happened'); world.step(); each(world); }
  return world;
}
const one = (world, id = 0) => world.creatures.find(c => c.id === id);
const whats = (world, id = 0) => world.log.filter(l => l.id === id).map(l => l.what);
const ENTRIES = ['north', 'west', 'east'];
const mixes = ENTRIES.flatMap(a => ENTRIES.flatMap(b => ENTRIES.flatMap(c => [4, 11].map(at => [herd(a), herd(b, 3), hunter(c, at), hunter(a, at + 9)]))));

test('undisturbed Grazers stay calm, eat a meadow empty and leave by a way out', () => {
  for (const from of ENTRIES) {
    const w = run([herd(from)]), states = new Set();
    until(w, w => w.over(), w => w.creatures.forEach(c => { states.add(c.state); assert.equal(c.mood, 'calm'); }));
    for (const s of ['drawn', 'eating', 'leaving']) assert.ok(states.has(s), `${from}: ${s}`);
    assert.ok(w.meadows.some(m => m.grass === 0), from);
    assert.deepEqual(whats(w), ['in', 'out']);
  }
});

test('Grazers that see a Hunter take fright and run, and calm down when it is gone', () => {
  const w = run([herd('north'), hunter('east', 6)], {tune: {...TUNE, hunter: {...TUNE.hunter, run: 24, patience: 14}}});
  until(w, w => one(w)?.state === 'fleeing');
  assert.equal(one(w).mood, 'alarmed');
  assert.ok(until(w, w => one(w).mood === 'calm') && one(w).state !== 'fleeing');
});

test('a Hunter with no prey goes to a gate, attacks it, and leaves when its patience ends', () => {
  for (const from of ENTRIES) {
    const w = run([hunter(from)]);
    until(w, w => one(w)?.state === 'attacking');
    assert.ok(['northGate', 'westGate'].some(id => Math.hypot(one(w).x - MAP.nodes[id].x, one(w).y - MAP.nodes[id].y) < 1), from);
    until(w, w => w.over());
    assert.deepEqual(whats(w), ['in', 'out']);
  }
});

test('a Hunter on its way to the town turns to prey that it sees', () => {
  const w = run([herd('north'), hunter('east', 6)]);
  until(w, () => one(w, 1)?.goal?.kind === 'gate');
  until(w, () => one(w, 1)?.goal?.kind === 'prey');
  assert.equal(one(w, 1).mood, 'alarmed');
});

test('a Hunter whose prey escapes from the map goes for the town', () => {
  const w = run([herd('north'), hunter('north', 14)]);
  until(w, () => one(w, 1)?.goal?.kind === 'prey');
  until(w, w => whats(w).includes('out'));
  assert.ok(!whats(w, 1).includes('catch'));
  until(w, () => { assert.ok(one(w, 1), 'it left with its prey'); return one(w, 1).goal.kind === 'gate'; });
});

test('a herd is drawn only by meadows it can smell', () => {
  const w = run([herd('north')], {tune: {...TUNE, grazers: {...TUNE.grazers, smell: 0}}});
  until(w, w => w.over(), w => { if (one(w)) assert.equal(one(w).goal.kind, 'exit'); });
});

test('a herd between Hunters does not tremble: one that runs gets somewhere, one that cannot stands still', () => {
  // the first one ends at a junction with a Hunter on two of its paths
  const caught = [herd('west'), herd('north', 3), hunter('east', 2), hunter('west', 11)];
  const between = {keep: 1.2, grazers: {...TUNE.grazers, run: 36, sight: 75, eats: 9}, hunter: {...TUNE.hunter, run: 44, eats: 4, patience: 45}};
  for (const [group, tune] of [[caught, between], ...mixes.map(m => [m, TUNE])]) {
    const w = run(group, {tune}), from = {};
    until(w, w => w.over(), w => {
      for (const {id, x, y, state, legs} of w.creatures) {
        if (state !== 'fleeing' || !legs.length) delete from[id];
        else if (!from[id] || Math.hypot(x - from[id].x, y - from[id].y) > 3) from[id] = {x, y, t: w.t};
        else assert.ok(w.t - from[id].t < 0.5, `${id} at ${w.t}: ${JSON.stringify(group)}`);
      }
    });
  }
});

test('a Hunter catches one Grazer, eats it and leaves', () => {
  const w = run([herd('north', 0, 5), hunter('north', 3)]);
  until(w, w => whats(w, 1).includes('catch'));
  assert.equal(one(w).count, 4);
  assert.equal(one(w, 1).state, 'eating');
  until(w, w => one(w, 1).state !== 'eating');
  assert.equal(one(w, 1).state, 'leaving');
  until(w, w => w.over());
  assert.deepEqual(whats(w, 1), ['in', 'catch', 'out']);
});

test('a herd is gone when its last Grazer is caught', () => {
  const w = run([herd('north', 0, 1), hunter('north', 3)]);
  until(w, w => w.over());
  assert.deepEqual(whats(w), ['in']);
  assert.ok(whats(w, 1).includes('catch'));
});

test('a forest hides prey from Hunters', () => {
  const everywhere = {...MAP, forest: [{x: 180, y: 280, rx: 900, ry: 900}]}, blind = {...TUNE, hunter: {...TUNE.hunter, reach: 0}};
  const w = run([herd('north'), hunter('east', 6)], {map: everywhere, tune: blind});
  until(w, w => w.over(), w => { if (one(w, 1)) assert.notEqual(one(w, 1).goal?.kind, 'prey'); });
});

test('whatever comes in, all of it leaves, none runs into a dead end or back out by a way in', () => {
  for (const group of mixes) {
    const w = run(group), name = JSON.stringify(group);
    until(w, w => w.over(), w => {
      for (const c of w.creatures) for (const id of ['hollow', 'gorge']) assert.ok(![w.ways.paths[c.path].from, w.ways.paths[c.path].to].includes(id), `${id}: ${name}`);
    });
  }
});

test('nothing jitters: a creature never turns round twice on a path within half a second in the same state', () => {
  for (const group of mixes) {
    const w = run(group), was = {};
    until(w, w => w.over(), w => {
      for (const {id, species, path, state, legs: [leg]} of w.creatures) if (leg) {
        const way = Math.sign(leg.to - leg.from), p = was[id], same = p && p.path === path && p.state === state, turned = same && p.way !== way;
        if (turned) assert.ok(w.t - p.at > 0.5, `${species} at ${w.t}: ${JSON.stringify(group)}`);
        was[id] = {path, state, way, at: turned ? w.t : same ? p.at : -1};
      }
    });
  }
});

test('the same map, group and tuning always play out the same', () => {
  const play = () => { const w = until(run(mixes[5]), w => w.over()); return [w.t, w.log, w.meadows]; };
  assert.deepEqual(play(), play());
});
