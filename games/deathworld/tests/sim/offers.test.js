// The offers between waves, the harm they do and the turret (README section 26). The numbers here are the tests' own, so that a
// change of the game's tuning never breaks them. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {reaches} from '../../sim/tools.js';
import {makeTown} from '../../sim/offers.js';
import {startRun} from '../../sim/run.js';
import {makeStory} from '../../sim/story.js';
import {deeds} from '../../scenes/text.js';
import {OFFER} from '../../scenes/diary.js';
import {CHAPTERS, CREATURES, OFFERS, lookAt} from '../../tuning.js';

const hunter = (from, at) => ({species: 'hunter', from, at}), herd = (count, from, at) => ({species: 'grazers', count, from, at});
const PLAN = {
  before: [null, ['party', 'move'], ['turret', 'blast'], ['party', 'move'], ['turret', 'blast']], harmful: ['party', 'turret'], kill: 0.5, turret: 'northGate', electric: 'westGate', burn: 0, plant: {x: 300, y: 150, rx: 20, ry: 20},
  away: [null, 1, null, 0, null], extra: [[], [], [hunter('east', 9)], [hunter('west', 7), hunter('east', 8)], [hunter('west', 7), hunter('east', 8)]],
};
const WAVE = [herd(4, 'north', 0), hunter('west', 1)], waves = [WAVE, WAVE, WAVE, WAVE, WAVE];
const TUNE = {...CREATURES, moves: 1, siren: {...CREATURES.siren, blasts: 2}, turret: {aims: 1}};
const SIREN = [{id: 'siren', kind: 'siren', from: 0}];
const run = (from, saved, all = waves) => startRun(MAP, all, TUNE, {from, tools: SIREN, town: makeTown(PLAN, saved)});
function play(r) { r.start(); for (let n = 0; r.phase === 'wave'; n++) { assert.ok(n < 60 * 600); r.step(); } }

test('a wave with an offer waits for the pick, and takes only one of the two', () => {
  const r = run(1);
  assert.deepEqual(r.offer, ['party', 'move']);
  assert.equal(r.start(), false);
  assert.equal(r.pick('turret'), false);
  assert.equal(r.pick('party'), true);
  assert.equal(r.offer, null);
  assert.equal(r.pick('move'), false, 'the pick stands');
  assert.equal(r.start(), true);
  assert.equal(run(0).offer, null);
});

test('a hunting party takes its Hunter out of the next wave, and the preview knows it', () => {
  const r = run(1);
  assert.equal(r.expected().flat().length, 2);
  r.pick('party');
  assert.deepEqual(r.expected().flat().map(c => c.species), ['grazers']);
});

test('wheels give a move in one wave, a second horn a blast in every wave from then on', () => {
  const move = run(1);
  move.pick('move');
  move.start();
  assert.equal(move.moves, 2);
  assert.equal(run(2, {picks: [null, 'move']}).tools[0].blasts, 2);
  const blast = run(2);
  blast.pick('blast');
  assert.equal(blast.tools[0].blasts, 3);
  assert.equal(run(3, {picks: [null, null, 'blast']}).tools[0].blasts, 3);
});

test('harm counts from the wave after the pick, brings Hunters up to the limit, and what a turret kills adds to it', () => {
  const t = makeTown(PLAN, null), hunters = (t, wave) => t.creatures(wave, WAVE).length - WAVE.length;
  t.pick(1, 'party');
  assert.deepEqual([t.harm(1), t.harm(2)], [0, 1]);
  assert.deepEqual([hunters(t, 2), hunters(makeTown(PLAN, {picks: [null, 'move']}), 2)], [1, 0]);
  t.pick(2, 'turret');
  t.killed(2, 1);
  assert.deepEqual([t.harm(2), t.harm(3)], [1, 2.5]);
  t.killed(3, 9);
  assert.equal(hunters(t, 4), 2);
  assert.deepEqual([t.share(4), makeTown(PLAN, {picks: [null, 'move', 'blast']}).share(3), makeTown(PLAN, null).share(0)], [1, 0, 0]);
  assert.equal(makeTown(PLAN, {picks: [null, null, null, 'party', 'blast']}).share(5), 0.5, 'only what was picked counts');
});

test('a turret kills the Hunter that attacks its gate, and nobody at another gate', () => {
  const strong = {...TUNE, hunter: {...TUNE.hunter, hits: 0.01, patience: 400}};
  for (const [picks, shot] of [[[null, null, 'turret'], true], [[null, null, 'blast'], false]]) {
    const r = startRun(MAP, [WAVE, WAVE, WAVE, [hunter('north', 0)]], strong, {from: 3, tools: SIREN, town: makeTown({...PLAN, before: []}, {picks})});
    assert.equal(r.world.gates.northGate.turret, shot);
    assert.equal(r.world.gates.westGate.turret, false);
    r.start();
    for (let n = 0; n < 60 * 90 && r.phase === 'wave'; n++) r.step();
    const [record] = r.world.records;
    assert.deepEqual([record.hurt.northGate > 0, record.end === 'shot', r.world.kills, r.town.saved(3).kills[3]], [true, shot, +shot, +shot]);
    if (shot) assert.match(deeds(record).did, /was shot/);
  }
});

test('a turret shoots a Hunter before a herd that pushes against the same gate', () => {
  const tune = {...TUNE, hunter: {...TUNE.hunter, hits: 0.01, sight: 0, reach: 0, patience: 400}, grazers: {...TUNE.grazers, pushes: 0.0001}};
  const r = startRun(MAP, [[herd(5, 'west', 0), hunter('north', 0)]], tune, {tools: SIREN, town: makeTown({...PLAN, before: []}, {picks: ['turret']})});
  r.start();
  r.step();
  const [grazers, beast] = r.world.creatures;
  for (let n = 0; !r.world.kills; n++) {
    assert.ok(n < 60 * 90);
    r.step();
    // the siren has driven the herd to the gate that the Hunter is at
    if (beast.state !== 'attacking' || beast.legs.length) continue;
    const siren = {path: beast.path, s: beast.s ? 0 : 1000, x: MAP.nodes.l.x, y: MAP.nodes.l.y};   // on the path to the gate
    Object.assign(grazers, {path: beast.path, s: beast.s, x: beast.x, y: beast.y, state: 'fleeing', mood: 'alarmed', startled: 9, upset: 9, legs: [], fear: [siren], heard: siren});
  }
  const [a, b] = r.world.records;
  assert.ok(a.hurt.northGate > 0 && b.hurt.northGate > 0, JSON.stringify([a, b]));
  assert.deepEqual([a.shot, b.shot], [undefined, 1]);
});

test('a turret is silent once its gate is broken', () => {
  const weak = {...TUNE, turret: {aims: 3}, hunter: {...TUNE.hunter, hits: 0.5}};
  const r = startRun(MAP, [[hunter('north', 0)]], weak, {tools: SIREN, town: makeTown({...PLAN, before: []}, {picks: []})});
  r.world.gates.northGate.turret = true;
  play(r);
  assert.deepEqual([r.world.kills, r.world.records[0].end], [0, 'town']);
});

const gates = (picks, tune = TUNE, wave = [hunter('north', 0)]) => startRun(MAP, [wave], tune, {tools: SIREN, town: makeTown({...PLAN, before: [], turret: 'northGate', electric: 'northGate'}, {picks})});
test('an electric gate throws back what attacks it, kills nothing, and has to charge before the next shock', () => {
  const r = gates(['electric'], {...TUNE, electric: {charges: 3}, hunter: {...TUNE.hunter, patience: 90}});
  r.start();
  const shocks = [];
  for (let n = 0; r.phase === 'wave'; n++) {
    assert.ok(n < 60 * 600);
    r.step();
    const {what, t} = r.world.log.at(-1);
    if (what === 'shock' && shocks.at(-1) !== t) { shocks.push(t); assert.equal(r.world.creatures[0].state, 'fleeing'); }
  }
  assert.ok(shocks.length > 1, `${shocks.length} shocks`);
  shocks.slice(1).forEach((t, i) => assert.ok(t - shocks[i] >= 3));
  const [record] = r.world.records;
  assert.deepEqual([record.shocked, r.world.kills, record.end], [shocks.length, 0, 'out']);
  assert.match(deeds(record).did, /got a shock/);
});

test('a herd runs from a shock even past the Hunter that drove it to the gate', () => {
  const r = gates(['electric'], {...TUNE, hunter: {...TUNE.hunter, reach: 0}}, [herd(4, 'north', 0), hunter('north', 0)]);
  r.start(); r.step();
  const [grazers, beast] = r.world.creatures, {ways} = r.world, path = ways.paths.findIndex(p => p.to === 'northGate'), end = ways.paths[path].length;
  const put = (c, s) => Object.assign(c, {path, s, legs: []}, ways.point({path, s}));
  put(grazers, end); put(beast, end - 25);
  Object.assign(grazers, {state: 'fleeing', mood: 'alarmed', upset: 3, seen: [beast.id], fear: [{...ways.point(beast), path, s: end - 25}]});
  beast.prey = grazers;
  for (let n = 0; n < 60; n++) r.step();
  assert.equal(r.world.records[0].shocked, 1);
  assert.ok(grazers.path !== path || grazers.s < end - 20, JSON.stringify([grazers.path, grazers.s, end]));
});

test('mended gates are whole at once', () => {
  const r = startRun(MAP, waves, TUNE, {from: 1, tools: SIREN, town: makeTown({...PLAN, before: [null, ['electric', 'mend']]}, null)});
  for (const g of Object.values(r.world.gates)) g.strength = 0.2;
  r.pick('mend');
  assert.deepEqual(Object.values(r.world.gates).map(g => g.strength), [1, 1]);
});

test('a burnt forest lets light through and hides nothing, from the pick on and in every later wave', () => {
  const {x, y, rx} = MAP.forest[PLAN.burn], from = {x: x - rx - 9, y}, to = {x: x + rx + 9, y}, through = map => reaches(map, 'light', from, to, 500);
  const plan = {...PLAN, before: [null, ['burn', 'plant']]}, r = startRun(MAP, waves, TUNE, {from: 1, tools: SIREN, town: makeTown(plan, null)});
  assert.equal(through(r.world.map), false);
  r.pick('burn');
  assert.equal(through(r.world.map), true);
  assert.equal(through(makeTown(plan, {picks: [null, 'burn']}).land(4, MAP)), true);
  assert.equal(through(MAP), false, 'the map itself has not changed');
  // a Hunter close to a herd that stands in the forest
  const town = picks => makeTown({...plan, before: []}, {picks}), prey = [];
  for (const picks of [[], ['burn']]) {
    const w = startRun(MAP, [[herd(4, 'north', 0), hunter('north', 0)]], {...TUNE, hunter: {...TUNE.hunter, reach: 0}}, {tools: SIREN, town: town(picks)});
    w.start(); w.step();
    const [grazers, beast] = w.world.creatures;
    const line = w.world.ways.paths.findIndex(p => p.from === 'b' && p.to === 'd');
    Object.assign(grazers, {path: line, s: 44, legs: []}, w.world.ways.point({path: line, s: 44}));
    Object.assign(beast, {path: line, s: 0, legs: [], prey: null, trail: null}, w.world.ways.point({path: line, s: 0}));
    w.step();
    prey.push(beast.prey === grazers);
  }
  assert.deepEqual(prey, [false, true]);
});

test('a new meadow is there from the pick on, and the others keep the grass they have', () => {
  const r = startRun(MAP, waves, TUNE, {from: 1, tools: SIREN, town: makeTown({...PLAN, before: [null, ['burn', 'plant']]}, null)});
  r.world.meadows[1].grass = 0.3;
  r.pick('plant');
  assert.deepEqual(r.world.meadows.map(m => m.grass), [1, 0.3, 1, 1]);
  assert.deepEqual([r.world.meadows[3].x, r.world.meadows[3].y], [PLAN.plant.x, PLAN.plant.y]);
  r.enter(0, 9, makeTown(PLAN, null));
  assert.equal(r.world.meadows.length, 3, 'a chapter played again forgets it');
});

test('picks and kills are saved with the chapter, and playing one again forgets what came in it', () => {
  const chapters = [{name: 'One', waves: [WAVE, WAVE]}, {name: 'Two', waves: [WAVE, WAVE]}], tune = {people: 12, arrive: 3, least: 8}, ids = Object.keys(OFFER);
  const s = makeStory(chapters, null, tune, ids), town = makeTown(PLAN, s.before(0));
  town.pick(1, 'party');
  town.killed(1, 2);
  const saved = JSON.parse(JSON.stringify(s.won(0, 12, town.saved(1))));
  assert.deepEqual(saved, {starts: [12, 15], picks: [null, 'party'], kills: [0, 2]});
  const later = makeStory(chapters, saved, tune, ids);
  assert.deepEqual(later.before(1), {picks: [null, 'party'], kills: [0, 2]});
  assert.deepEqual(later.before(0), {picks: [], kills: []});
  assert.deepEqual(makeStory(chapters, {starts: [12, 15]}, tune, ids).before(1), {picks: [], kills: []}, 'saved before there were offers');
  assert.deepEqual(makeStory(chapters, {starts: [12, 15], picks: ['<b>'], kills: [-1]}, tune, ids).before(1), {picks: [], kills: []});
});

test('every offer of the game has its words, and its tables fit the waves', () => {
  const all = CHAPTERS.flatMap(c => c.waves);
  assert.equal(OFFERS.before.length, all.length);
  assert.equal(OFFERS.extra.length, all.length);
  OFFERS.before.forEach((pair, wave) => {
    for (const id of pair ?? []) assert.ok(OFFER[id]?.page, id);
    if (pair) assert.ok(OFFER[pair[0]].ask);
    if (pair?.includes('burn')) assert.ok(MAP.forest[OFFERS.burn] && OFFERS.plant.rx);
    if (pair?.includes('party')) assert.equal(all[wave][OFFERS.away[wave]].species, 'hunter');
    assert.ok(OFFERS.extra[wave].length <= [1, 2, 3, 3][Math.floor(wave / CHAPTERS[0].waves.length)]);
  });
});

test('harm makes the look of a wave darker, and nothing else about the town', () => {
  const soft = lookAt(4, 0), hard = lookAt(4, 1);
  assert.ok(soft.land < hard.land);
  assert.deepEqual([soft.gentle, hard.gentle, soft.age, soft.row], [true, false, hard.age, 4]);
});
