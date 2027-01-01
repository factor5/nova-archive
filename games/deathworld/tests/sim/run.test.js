// The player's tools, the gates and the waves (README sections 1, 2 and 5). The numbers here are the tests' own, so that a change
// of the game's tuning never breaks them. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';
import {reaches} from '../../sim/tools.js';

const TUNE = {
  people: 20, moves: 1, regrows: 0.25, keep: 1.2,
  grazers: {walk: 20, run: 34, smell: 200, sight: 70, calms: 3, look: 60, eats: 6, patience: 40, pushes: 0.05, takes: 0.5},
  hunter: {walk: 24, run: 46, sight: 120, calms: 2, reach: 9, eats: 3, patience: 50, hits: 0.1, takes: 6},
  light: {reach: 120}, siren: {reach: 130, blasts: 3, panics: 4, backsOff: 4},
  barricade: {closes: 1, lasts: 12, back: 2, near: 16}, trap: {back: 2, cries: 150, near: 20, sniffs: 5},
};
const tuned = (over = {}) => Object.fromEntries(Object.entries(TUNE).map(([k, v]) => [k, typeof v === 'object' ? {...v, ...over[k]} : over[k] ?? v]));
const herd = (from, at = 0, count = 5) => ({species: 'grazers', from, at, count}), hunter = (from, at = 0) => ({species: 'hunter', from, at});
const start = (waves, {tune = TUNE, map = MAP} = {}) => startRun(map, waves, tune);
function until(run, fn, each = () => {}) {
  for (let n = 0; !fn(run); n++) { assert.ok(n < 60 * 600, 'it never happened'); run.step(); each(run); }
  return run;
}
const one = (run, id = 0) => run.world.creatures.find(c => c.id === id);
const at = (c, node) => Math.hypot(c.x - MAP.nodes[node].x, c.y - MAP.nodes[node].y) < 1;
const ended = run => run.phase !== 'wave';
const noMeadow = {...MAP, meadow: []};

test('a run goes through prepare, wave and report, and is won after the last report', () => {
  const r = start([[herd('north')], [herd('west')]]);
  assert.equal(r.phase, 'prepare');
  assert.equal(r.next(), false);
  r.start();
  assert.equal(r.phase, 'wave');
  until(r, ended);
  assert.equal(r.phase, 'report');
  assert.deepEqual([r.report.lost, r.report.creatures.length], [0, 1]);
  r.next();
  assert.deepEqual([r.phase, r.wave], ['prepare', 1]);
  r.start();
  until(r, ended);
  assert.equal(r.report.creatures[0].from, 'west');
  r.next();
  assert.deepEqual([r.phase, r.won, r.people], ['over', true, 20]);
});

test('Grazers come to a light and stay until it goes out, then come to the next one', () => {
  const r = start([[herd('north')]], {map: noMeadow});
  r.place('light1', 'a');
  r.place('light2', 'c');
  r.toggle('light2');
  r.start();
  until(r, r => one(r) && at(one(r), 'a') && !one(r).legs.length);
  for (let i = 0; i < 120; i++) r.step();
  assert.ok(at(one(r), 'a'));
  r.toggle('light1');
  r.toggle('light2');
  until(r, r => at(one(r), 'c') && !one(r).legs.length);
  until(r, ended);   // its patience ends although the light is still on
  assert.equal(r.report.creatures[0].end, 'out');
});

test('a light that is off, or behind a forest, draws no herd', () => {
  const behind = {...noMeadow, forest: [{x: 130, y: 36, rx: 60, ry: 8}, {x: 180, y: 300, rx: 900, ry: 200}]};
  for (const [map, off] of [[noMeadow, true], [behind, false]]) {
    const r = start([[herd('north')]], {map});
    r.place('light1', 'b');
    if (off) r.toggle('light1');
    r.start();
    until(r, r => one(r) && r.world.creatures[0].y > 20, r => { if (one(r)) assert.notEqual(one(r).goal.kind, 'light'); });
  }
});

test('Hunters ignore a light', () => {
  const paths = [false, true].map(lit => {
    const r = start([[hunter('north')]]), way = [];
    if (lit) r.place('light1', 'b');
    r.start();
    until(r, ended, r => { if (one(r)) way.push([one(r).x, one(r).y]); });
    return way;
  });
  assert.deepEqual(paths[0], paths[1]);
});

test('a forest blocks light but not sound, and a rock sound but not light', () => {
  const wall = {x: 50, y: 0, rx: 5, ry: 20}, [from, to] = [{x: 0, y: 0}, {x: 100, y: 0}];
  const map = (forest, rock) => ({forest, rock});
  assert.deepEqual(['light', 'siren'].map(k => reaches(map([wall], []), k, from, to, 120)), [false, true]);
  assert.deepEqual(['light', 'siren'].map(k => reaches(map([], [wall]), k, from, to, 120)), [true, false]);
  assert.equal(reaches(map([], []), 'light', from, to, 90), false);
  assert.equal(reaches(map([wall], []), 'light', from, {x: 0, y: 100}, 120), true);
});

test('Grazers that hear the siren panic and run from it, then calm down', () => {
  const r = start([[herd('north')]]);
  r.place('siren', 'b');
  r.start();
  until(r, r => one(r) && at(one(r), 'a') || (one(r)?.y > 60));
  const far = c => Math.hypot(c.x - MAP.nodes.b.x, c.y - MAP.nodes.b.y), before = far(one(r));
  assert.equal(r.blast(), true);
  assert.deepEqual([one(r).mood, one(r).state], ['alarmed', 'fleeing']);
  until(r, r => one(r).mood === 'calm');
  assert.ok(far(one(r)) > before);
  assert.notEqual(one(r).state, 'fleeing');
});

test('a Hunter that hears the siren backs off, then goes on; so does one that eats or leaves', () => {
  const r = start([[hunter('north')]]);
  r.place('siren', 'e');
  r.start();
  until(r, r => one(r)?.y > 100);
  r.blast();
  assert.equal(one(r).state, 'fleeing');
  until(r, r => one(r).state !== 'fleeing');
  assert.equal(one(r).goal.kind, 'gate');

  const fed = start([[herd('north'), hunter('north', 3)]]);
  fed.place('siren', 'g');
  fed.start();
  until(fed, r => one(r, 1)?.state === 'eating');
  const hears = r => reaches(MAP, 'siren', MAP.nodes.g, one(r, 1), TUNE.siren.reach);
  assert.ok(hears(fed));
  fed.blast();
  assert.deepEqual([one(fed, 1).state, one(fed, 1).sign.why], ['fleeing', 'siren']);
  until(fed, r => one(r, 1).state !== 'fleeing');
  assert.equal(one(fed, 1).state, 'leaving');   // it has eaten, and does not go for the town
  until(fed, hears);
  fed.blast();
  assert.equal(one(fed, 1).state, 'fleeing');
});

test('a Hunter that has lost its patience runs from the siren too, and still leaves', () => {
  const r = start([[hunter('north')]], {tune: tuned({hunter: {patience: 3}})});
  r.place('siren', 'a');
  r.start();
  until(r, r => one(r)?.state === 'leaving');
  r.blast();
  assert.equal(one(r).state, 'fleeing');
  until(r, r => one(r).state !== 'fleeing');
  assert.equal(one(r).state, 'leaving');
  until(r, ended);
  assert.equal(r.report.lost, 0);
});

test('a herd that hears the siren still runs from a Hunter it sees', () => {
  // the Hunter follows it down one path, the siren sounds ahead of it: it must not turn back into the Hunter
  const r = start([[herd('north'), hunter('north', 2)]], {tune: tuned({hunter: {run: 30}})});
  r.place('siren', 'e');
  r.start();
  until(r, r => one(r)?.state === 'fleeing' && one(r).path === one(r, 1).path && one(r).legs.length);
  const [c, h] = [one(r), one(r, 1)];
  r.blast();
  assert.ok(!c.legs.length || (h.s - c.s) * (c.legs[0].to - c.s) < 0 || h.path !== c.path);
});

test('a Hunter near or at a gate runs back from the siren, past it if that is the only way, and comes again', () => {
  const far = c => Math.hypot(c.x - MAP.nodes.northGate.x, c.y - MAP.nodes.northGate.y), past = Math.hypot(MAP.nodes.l.x - MAP.nodes.northGate.x, MAP.nodes.l.y - MAP.nodes.northGate.y);
  for (const there of [c => far(c) < 45 && c.state !== 'attacking', c => c.state === 'attacking']) {
    const r = start([[hunter('north')]], {tune: tuned({hunter: {hits: 0.01}})});
    r.place('siren', 'l');
    r.start();
    until(r, r => one(r) && there(one(r)));
    r.blast();
    let most = 0;
    until(r, r => one(r).state !== 'fleeing', r => {
      most = Math.max(most, far(one(r)));
      assert.ok(one(r).legs.length || one(r).state !== 'fleeing', 'it never stands still');
    });
    assert.ok(most > past + 10);
    until(r, r => one(r).state === 'attacking');
  }
});

test('a creature shows why it changed its mind: it heard the siren, saw prey or ran out of patience', () => {
  const r = start([[hunter('north'), herd('west', 12)]], {tune: tuned({hunter: {hits: 0.001, sight: 900}}), map: {...MAP, forest: []}});
  r.place('siren', 'c');
  r.start();
  until(r, r => one(r)?.y > 40);
  assert.equal(one(r).sign, null);
  r.blast();
  assert.deepEqual(one(r).sign, {why: 'siren', t: r.world.t});
  until(r, r => one(r).goal?.kind === 'prey');
  assert.equal(one(r).sign.why, 'prey');

  const alone = start([[hunter('west')]], {tune: tuned({hunter: {hits: 0.001}})});
  alone.start();
  until(alone, r => one(r)?.state === 'attacking');
  assert.equal(one(alone).sign, null);
  until(alone, r => one(r).state === 'leaving');
  assert.equal(one(alone).sign.why, 'patience');

  const herds = start([[herd('north')]], {map: noMeadow, tune: tuned({grazers: {patience: 8}})});   // it shows that once, also when the siren stops it on its way out
  herds.place('light1', 'a');
  herds.place('siren', 'e');
  herds.start();
  until(herds, r => one(r)?.sign?.why === 'patience');
  until(herds, r => one(r).y > 100 || one(r).x > 180);
  herds.blast();
  assert.equal(one(herds).sign.why, 'siren');
  until(herds, r => one(r).state === 'leaving');
  assert.equal(one(herds).sign.why, 'siren');
});

test('a Hunter that has eaten, and a herd that leaves an empty meadow, show no lost patience', () => {
  const r = start([[herd('north'), hunter('north', 3)], [herd('north')]]);
  r.start();
  until(r, r => one(r, 1)?.state === 'leaving');
  assert.notEqual(one(r, 1).sign?.why, 'patience');
  until(r, ended);
  const w = start([[herd('north')]], {tune: tuned({grazers: {patience: 90}})});
  w.start();
  until(w, r => one(r)?.state === 'leaving');
  assert.equal(one(w).sign, null);
});

test('the siren has its blasts for one wave, and gets them back for the next', () => {
  const r = start([[herd('north')], [herd('north')]]);
  assert.equal(r.blast(), false);
  r.place('siren', 'k');
  assert.equal(r.blast(), false);
  r.start();
  assert.deepEqual([1, 2, 3, 4].map(() => r.blast()), [true, true, true, false]);
  until(r, ended);
  r.next();
  r.start();
  assert.equal(r.blast(), true);
});

test('tools go to free junctions only: at will before a wave, one move during it, none in the report', () => {
  const r = start([[herd('north')], [herd('north')]]);
  assert.deepEqual([r.place('light1', 'a'), r.place('light1', 'b'), r.place('light2', 'b'), r.place('light2', 'northGate'), r.place('siren', 'hollow')], [true, true, false, false, false]);
  r.start();
  assert.deepEqual([r.place('light1', 'b'), r.place('light1', 'c'), r.place('light2', 'd')], [false, true, false]);
  assert.deepEqual(r.world.lights.map(l => l.node), ['c']);
  until(r, ended);
  assert.equal(r.place('light1', 'a'), false);
  r.next();
  assert.equal(r.place('light1', 'a'), true);
});

test('a herd leaves for a light that was moved', () => {
  const r = start([[herd('north')]], {map: noMeadow});
  r.place('light1', 'a');
  r.start();
  until(r, r => one(r) && at(one(r), 'a'));
  r.place('light1', 'c');
  until(r, r => at(one(r), 'c'));
});

test('a Hunter breaks a gate, gets in and costs people; the run is lost when nobody is left', () => {
  const r = start([[hunter('west'), hunter('west', 2)]], {tune: tuned({people: 10})});
  r.start();
  until(r, r => r.people === 4);
  assert.equal(Object.values(r.world.gates).filter(g => g.strength === 0).length, 1);
  assert.equal(r.phase, 'wave');
  until(r, ended);
  assert.deepEqual([r.phase, r.won, r.people], ['over', false, 0]);
});

test('a whole gate keeps a Hunter out until its patience ends', () => {
  const r = start([[hunter('west')]], {tune: tuned({hunter: {hits: 0.001}})});
  r.start();
  until(r, ended);
  const [c] = r.report.creatures;
  assert.deepEqual([r.report.lost, c.end, c.broke.length, Object.keys(c.hurt).length], [0, 'out', 0, 1]);
});

test('a panicked herd pushes against the gate it is driven to, and gets in once it breaks', () => {
  const r = start([[herd('north')]], {map: {...noMeadow, forest: []}, tune: tuned({grazers: {pushes: 0.5}, light: {reach: 900}})});
  r.place('light1', 'l');
  r.place('siren', 'h');
  r.start();
  until(r, r => one(r) && at(one(r), 'l'));
  r.blast();
  until(r, ended);
  const [c] = r.report.creatures;
  assert.deepEqual([c.broke, c.end, c.took, r.people], [['northGate'], 'town', 3, 17]);
});

test('a herd pushes against a gate only while a Hunter follows it, and else turns back', () => {
  for (const sight of [120, 0]) {   // a Hunter that sees nothing follows nobody, but the herd fears it all the same
    const r = start([[herd('north'), hunter('north', 14)]], {map: {...noMeadow, forest: []}, tune: tuned({grazers: {pushes: 0.001}, hunter: {sight, hits: 0, reach: 0}, light: {reach: 900}})});
    let came = false;
    r.place('light1', 'l');
    r.start();
    until(r, ended, r => { came ||= !!one(r) && at(one(r), 'northGate'); });
    const [c] = r.report.creatures;
    assert.deepEqual([came, Object.keys(c.hurt).length, c.end], [true, sight ? 1 : 0, 'out'], `sight ${sight}`);
  }
});

test('between waves half of the damage to a gate is mended and the meadows regrow a little', () => {
  const r = start([[herd('north'), hunter('west')], [herd('north')]], {tune: tuned({hunter: {hits: 0.02, sight: 0}})});
  r.start();
  until(r, ended);
  const gate = Object.values(r.world.gates).find(g => g.strength < 1), left = gate.strength, meadow = r.world.meadows.find(m => m.grass === 0);
  assert.ok(left > 0 && gate.hit > 0);
  r.next();
  assert.equal(gate.hit, -Infinity);   // time stands still between waves: the last blow must not look like a new one
  assert.ok(Math.abs(gate.strength - (left + 1) / 2) < 1e-9);
  assert.equal(meadow.grass, 0.25);
  assert.ok(r.world.meadows.every(m => m.grass <= 1));
});

test('the same waves and the same actions always play out the same', () => {
  const play = () => {
    const r = start([[herd('north'), herd('west', 2), hunter('east', 4), hunter('north', 9)], [hunter('west')]]);
    r.place('light1', 'e'); r.place('light2', 'i'); r.place('siren', 'h');
    for (const [act, n] of [['start', 0], ['blast', 500], ['toggle', 300], ['blast', 400]]) { for (let i = 0; i < n; i++) r.step(); r[act](act === 'blast' ? 'siren' : 'light1'); }
    until(r, ended);
    return [r.people, r.world.t, r.world.log, r.report, r.world.gates];
  };
  assert.deepEqual(play(), play());
});

test('with the tools in use every wave still ends, and no creature trembles', () => {
  const junctions = start([[]]).junctions;
  junctions.forEach((node, n) => {
    const r = start([[herd('north'), herd('west', 3), hunter('east', 4), hunter('west', 11)]]), was = {};
    r.place('light1', node); r.place('light2', junctions[(n + 5) % 12]); r.place('siren', junctions[(n + 8) % 12]);
    r.start();
    let i = 0, heard = -9;
    until(r, ended, r => {
      if (++i % 420 === 0) { r.blast(); heard = r.world.t; }
      if (i % 300 === 0) { r.toggle(i % 600 ? 'light1' : 'light2'); heard = r.world.t; }
      for (const {id, species, path, state, legs: [leg]} of r.world.creatures) if (leg) {
        const way = Math.sign(leg.to - leg.from), p = was[id], same = p && p.path === path && p.state === state, turned = same && p.way !== way;
        const quick = turned && r.world.t - p.at < 0.5;   // once is a herd between two dangers, twice in a row is trembling
        if (quick && r.world.t - heard > 0.5) assert.ok(!p.quick, `${species} at ${r.world.t}, ${node}`);
        was[id] = {path, state, way, at: turned ? r.world.t : same ? p.at : -1, quick: turned ? quick : same && p.quick};
      }
    });
    assert.ok(r.world.records.every(c => ['out', 'town', 'caught', 'trapped'].includes(c.end)), node);
  });
});

/* ---------------------------------------------------------------- the barricade (README section 29) */
const closes = (r, spot) => { r.place('barricade', spot); r.start(); };
const shut = r => r.world.log.some(l => l.what === 'closed');

test('a Hunter that comes to the closed barricade goes round over another bridge', () => {
  const way = use => {
    const r = start([[hunter('north')]], {tune: tuned({hunter: {hits: 0}, barricade: {lasts: 90}})}), crossed = new Set();
    closes(r, 'bridge2');
    if (use) r.close();
    until(r, ended, r => { const c = one(r); if (c) for (const [id, s] of Object.entries(r.spots)) if (Math.hypot(c.x - s.x, c.y - s.y) < 3) crossed.add(id); });
    return [...crossed];
  };
  assert.deepEqual(way(false).slice(0, 1), ['bridge2']);
  assert.ok(!way(true).includes('bridge2') && way(true).length, String(way(true)));
});

test('the barricade takes a moment to close, opens again by itself, and is gone until it comes back', () => {
  const r = start([[herd('north')], [herd('north')], [herd('north')]], {tune: tuned({barricade: {lasts: 3}})});
  const barricade = r.tools.find(t => t.kind === 'barricade');
  assert.deepEqual([r.close(), r.place('barricade', 'a'), r.place('barricade', 'north'), r.place('light1', 'bridge1'), r.place('barricade', 'bridge1')], [false, false, false, false, true]);
  r.start();
  assert.equal(r.close(), true);
  assert.deepEqual([r.close(), r.place('barricade', 'bridge2'), shut(r)], [false, false, false]);
  until(r, shut);
  until(r, r => !r.world.shut);
  assert.deepEqual([barricade.at, r.close(), r.place('barricade', 'bridge2')], [null, false, false]);
  until(r, ended);
  r.next();
  assert.equal(r.place('barricade', 'bridge2'), false);
  r.start();
  until(r, ended);
  r.next();
  assert.equal(r.place('barricade', 'bridge2'), true);
  r.start();
  until(r, ended);
  assert.equal(barricade.at, 'bridge2');   // not used, so it stays where it is
});

test('a light in a dead end draws a herd in, and the barricade behind it keeps a Hunter out', () => {
  for (const use of [true, false]) {
    const r = start([[herd('north'), hunter('north', 14)]], {map: noMeadow, tune: tuned({grazers: {patience: 60}, hunter: {hits: 0}, barricade: {lasts: 90}})});
    r.place('light1', 'hollow');
    closes(r, 'mouth1');
    until(r, r => one(r) && at(one(r), 'hollow'));
    if (use) { r.close(); until(r, shut); assert.deepEqual(r.world.log.find(l => l.what === 'closed').inside, ['grazers']); }
    until(r, r => !one(r, 1) && r.world.t > 20);
    assert.equal(r.world.records[0].caught, use ? 0 : 1);
  }
});

test('creatures shut in a dead end wait, and leave when it opens', () => {
  const r = start([[herd('north', 0, 1), hunter('north', 12)]], {map: noMeadow, tune: tuned({grazers: {sight: 0}, hunter: {patience: 30}, barricade: {lasts: 25}})});
  r.place('light1', 'hollow');
  closes(r, 'mouth1');
  until(r, r => one(r, 1) && Math.hypot(one(r, 1).x - MAP.nodes.hollow.x, one(r, 1).y - MAP.nodes.hollow.y) < 14);
  r.close();
  until(r, r => one(r, 1).state === 'waiting');
  until(r, r => !r.world.shut, r => assert.ok(one(r, 1), 'it is still inside'));
  assert.equal(one(r, 1).state, 'leaving');
  until(r, ended);
  assert.equal(r.people, 20);
});

test('with the barricade closed anywhere, at any time, every wave still ends and no creature trembles', () => {
  const spots = Object.keys(MAP.spots);
  spots.forEach((spot, n) => [3, 9, 15, 22].forEach(when => {
    const r = start([[herd('north'), herd('west', 3), hunter('east', 4), hunter('west', 11), hunter('north', 14)]]), turns = {};
    r.place('light1', n % 2 ? 'hollow' : 'gorge'); r.place('light2', r.junctions[(n * 3 + when) % 12]); r.place('siren', r.junctions[(n * 5 + when + 1) % 12]);
    closes(r, spot);
    let i = 0;
    until(r, ended, r => {
      if (++i === when * 60) r.close();
      if (i === when * 60 + 300) r.blast();
      for (const {id, path, legs: [leg]} of r.world.creatures) if (leg) {
        const way = Math.sign(leg.to - leg.from), t = turns[id] ??= {path, way, at: []};
        if (t.path === path && t.way !== way) t.at.push(r.world.t);
        Object.assign(t, {path, way});
        assert.ok(t.at.filter(at => r.world.t - at < 1).length < 4, `${id} at ${r.world.t}, ${spot}, ${when}`);
      }
    });
    assert.ok(r.world.records.every(c => ['out', 'town', 'caught', 'trapped'].includes(c.end)), spot);
  }));
});

test('a herd at the closed barricade runs from the siren, also past it', () => {
  const r = start([[herd('west')]], {map: {...MAP, meadow: [MAP.meadow[1]], forest: []}, tune: tuned({barricade: {lasts: 90}, light: {reach: 900}})});
  r.place('siren', 'h');
  closes(r, 'bridge2');
  until(r, r => one(r)?.state === 'eating');
  r.close();
  r.place('light1', 'e');
  until(r, r => one(r).path === r.spots.bridge2.path && one(r).barred);
  const c = one(r), from = {x: c.x, y: c.y};
  r.blast();
  until(r, r => c.mood === 'calm');
  assert.ok(Math.hypot(c.x - from.x, c.y - from.y) > 30, 'it has run');
});

/* ---------------------------------------------------------------- the trap and the second siren (README section 30) */
test('the trap holds a Hunter until the wave is over, and comes back later', () => {
  const r = start([[hunter('north'), hunter('north', 6)], [herd('north')], [herd('north')]], {tune: tuned({hunter: {hits: 0}})}), trap = r.tools.find(t => t.kind === 'trap');
  r.place('trap', 'b');
  r.start();
  until(r, r => r.world.trap.held);
  r.step();
  assert.deepEqual([trap.held, one(r), r.place('trap', 'c')], ['hunter', undefined, false]);
  until(r, r => one(r, 1) && Math.hypot(one(r, 1).y - MAP.nodes.h.y) < 5);   // the second one walks past it
  until(r, ended);
  assert.deepEqual(r.report.creatures.map(c => c.end), ['trapped', 'out']);
  r.next();
  assert.deepEqual([r.world.trap, trap.at, r.place('trap', 'b')], [null, null, false]);
  r.start(); until(r, ended); r.next();
  assert.equal(r.place('trap', 'b'), true);
  r.start(); r.step(); r.place('trap', 'd');
  until(r, ended);
  assert.deepEqual([trap.at, r.world.trap.held], ['d', null]);   // not sprung: it stays
});

test('the trap takes one Grazer of a herd, and its cries hold up a Hunter for a while', () => {
  const visit = node => {
    const r = start([[herd('north', 0, 5), hunter('north', 24)]], {map: noMeadow, tune: tuned({hunter: {hits: 0.001, sight: 0}})});
    if (node) r.place('trap', node);
    r.start();
    let sniffed = 0, came = null;
    until(r, ended, r => { const h = one(r, 1); if (h?.state === 'sniffing') sniffed++; if (h?.state === 'attacking') came ??= r.world.t; });
    return {sniffed: sniffed / 60, came, herd: r.report.creatures[0]};
  };
  const without = visit(null), trapped = visit('a');
  assert.deepEqual([trapped.herd.trapped, trapped.herd.end, without.sniffed], [1, 'out', 0]);
  assert.ok(Math.abs(trapped.sniffed - TUNE.trap.sniffs) < 0.1, String(trapped.sniffed));
  assert.ok(trapped.came > without.came + TUNE.trap.sniffs - 1, JSON.stringify([trapped, without]));
});

test('a herd of one is gone once it is in the trap, and the wave still ends', () => {
  const r = start([[herd('north', 0, 1)]]);
  r.place('trap', 'a');
  r.start();
  until(r, ended);
  assert.deepEqual([r.report.lost, r.report.creatures[0].end], [0, 'trapped']);
});

test('each siren has its own blasts, and sounds where it stands', () => {
  const r = start([[hunter('north')]]), [one1, two] = ['siren', 'siren2'].map(id => r.tools.find(t => t.id === id));
  r.place('siren', 'j'); r.place('siren2', 'a');
  r.start();
  until(r, r => one(r)?.y > 30);
  r.blast('siren');
  assert.notEqual(one(r).state, 'fleeing');
  r.blast('siren2');
  assert.deepEqual([one(r).state, one1.blasts, two.blasts], ['fleeing', 2, 2]);
});

test('with a trap anywhere every wave still ends, and no creature stays behind', () => {
  for (const node of start([[]]).junctions) {
    const r = start([[herd('north'), herd('west', 3), hunter('east', 4), hunter('west', 11), hunter('north', 20)]]);
    r.place('trap', node); r.place('light1', node === 'e' ? 'b' : 'e'); r.place('barricade', 'bridge2');
    r.start();
    let i = 0;
    until(r, ended, r => { if (++i === 700) r.close(); if (i === 1500) r.place('light2', 'f'); });
    assert.ok(r.world.records.every(c => ['out', 'town', 'caught', 'trapped'].includes(c.end)), node);
  }
});

test('a Hunter that followed a herd out of hearing does not come back to the cries', () => {
  const r = start([[herd('north'), herd('east', 3), hunter('west', 4), hunter('north', 7), hunter('east', 9)]], {tune: tuned({hunter: {hits: 0, patience: 120}})});
  r.place('trap', 'c'); r.place('light1', 'a');
  r.start();
  const drawn = new Set();
  until(r, ended, r => {
    for (const c of r.world.creatures) {
      if (c.goal?.kind !== 'cry') { drawn.delete(c); continue; }
      if (!drawn.has(c)) assert.ok(Math.hypot(c.x - MAP.nodes.c.x, c.y - MAP.nodes.c.y) < TUNE.trap.cries + 2, `from ${Math.round(c.x)}, ${Math.round(c.y)}`);
      drawn.add(c);
    }
  });
  assert.equal(r.world.trap.held, 'grazers');
});
