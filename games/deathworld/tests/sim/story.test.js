// The chapters and what is saved between them (README section 20). The numbers here are the tests' own, so that a change of the
// game's tuning never breaks them. Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAP} from '../../sim/map.js';
import {startRun} from '../../sim/run.js';
import {makeStory} from '../../sim/story.js';
import {HINTS} from '../../scenes/text.js';
import {DIARY, fate} from '../../scenes/diary.js';
import {CHAPTERS, CREATURES, LOOKS, TOOLS} from '../../tuning.js';

const TUNE = {people: 12, arrive: 3, least: 8};
const chapters = [{name: 'One', waves: ['a', 'b']}, {name: 'Two', waves: ['c', 'd']}, {name: 'Three', waves: ['e']}];
const story = saved => makeStory(chapters, saved, TUNE);

test('a story knows the chapter of each wave and where chapters end', () => {
  const s = story(null);
  assert.deepEqual(s.waves, ['a', 'b', 'c', 'd', 'e']);
  assert.deepEqual([0, 1, 2, 3, 4].map(s.of), [0, 0, 1, 1, 2]);
  assert.deepEqual([0, 1, 2, 3, 4].map(s.ends), [false, true, false, true, false]);
});

test('new people come with each chapter, and always enough for the least it starts with', () => {
  assert.deepEqual(story(null).won(0, 10).starts, [12, 13]);
  assert.deepEqual(story(null).won(0, 1).starts, [12, 8]);
});

test('finishing a chapter again replaces all that came after it', () => {
  const s = story({starts: [12, 13, 14, 15]});
  assert.equal(s.finished(), true);
  assert.deepEqual(s.won(0, 12).starts, [12, 15]);
  assert.equal(s.finished(), false);
});

test('saved data that makes no sense starts a new story', () => {
  for (const bad of [null, {}, {starts: 'x'}, {starts: [12, null]}, {starts: [12, 0]}, {starts: [12, '<b>']}]) assert.deepEqual(story(bad).starts, [12]);
});

test('a finished chapter that has got one more wave since then has to be played again, with the people it started with', () => {
  const kills = n => Array(n).fill(0), starts = [12, 13, 14, 15];
  assert.deepEqual(story({starts, kills: kills(5)}).starts, starts);
  const s = story({starts, kills: kills(4), picks: []});
  assert.deepEqual([s.starts, s.finished()], [[12, 13, 14], false]);
  assert.deepEqual(story({starts: [12, 13, 14], kills: kills(4)}).starts, [12, 13, 14]);
  assert.deepEqual(story({starts}).starts, starts, 'a game from before the offers does not know its waves');
});

test('a chapter starts with whole gates, full meadows and no tool placed, and with the tools it has by then', () => {
  const herd = from => ({species: 'grazers', from, at: 0, count: 4}), tools = [{id: 'light1', kind: 'light', from: 0}, {id: 'siren', kind: 'siren', from: 1}];
  const r = startRun(MAP, [[herd('north')], [herd('west')]], CREATURES, {tools, ends: wave => wave === 0});
  assert.equal(r.place('siren', 'b'), false, 'the siren is not there yet');
  assert.equal(r.place('light1', 'a'), true);
  r.start();
  for (let n = 0; r.phase === 'wave'; n++) { assert.ok(n < 60 * 600); r.step(); }
  r.world.gates.northGate.strength = 0;
  r.next();
  assert.equal(r.phase, 'chapter');
  assert.equal(r.start(), false);
  r.enter(1, 9);
  assert.deepEqual([r.phase, r.wave, r.people, r.tools.map(t => t.at)], ['prepare', 1, 9, [null, null]]);
  assert.deepEqual([r.world.lights.length, r.world.gates.northGate.strength, r.world.meadows.every(m => m.grass === 1)], [0, 1, true]);
  assert.equal(r.place('siren', 'b'), true);
});

test('every wave has a look, and every tool comes with a wave that has a hint', () => {
  assert.equal(LOOKS.length, CHAPTERS.flatMap(c => c.waves).length);
  for (const t of TOOLS) assert.ok(HINTS[t.from], t.id);
});

test('a chapter knows whether people were lost before it', () => {
  assert.deepEqual([0, 1, 2].map(story({starts: [12, 15, 17]}).lostBefore), [false, false, true]);
});

test('the diary has a page before every wave and at the end of every chapter, and its last line tells who is left', () => {
  assert.deepEqual(DIARY.map(c => c.pages.length), CHAPTERS.map(c => c.waves.length));
  for (const c of DIARY) for (const p of [...c.pages, c.end]) assert.ok(p.title && p.page.length, JSON.stringify(p));
  for (const c of [0, 1]) assert.equal(new Set([[false, false], [true, false], ...c ? [[false, true], [true, true]] : []].map(([lost, before]) => fate(c, lost, before))).size, c ? 4 : 2);
});
