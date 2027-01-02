// The words and the pictures that go with them (README sections 7 and 16). Run: node --test games/deathworld/tests/sim/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PICTURES} from '../../scenes/howto.js';
import {LABEL, coming, comingBy, deeds, hint, news} from '../../scenes/text.js';
import {MAP} from '../../sim/map.js';

const herd = (from, count = 5) => ({species: 'grazers', from, count, at: 0}), hunter = from => ({species: 'hunter', from, at: 0});

test('every line of How to play has its picture', () => {
  const {helpMore} = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url)));
  assert.equal(PICTURES.length, helpMore.length);
});

test('the preview and the hint tell what comes, and no compass names', () => {
  const wave = [herd('north'), hunter('east'), hunter('east'), hunter('west')];
  assert.deepEqual(comingBy(wave).map(coming), ['Herd of 5', 'A Hunter', '2 Hunters']);
  assert.equal(hint(wave), 'many Hunters');
  assert.equal(hint([herd('west'), herd('north'), hunter('east')]), 'a few herds');
  assert.equal(hint([hunter('east')]), 'a Hunter');
});

test('the label of each way in lies on the map, upright and on its side', () => {
  const room = 40;   // a label needs at least as much between its corner and the edge of the map
  for (const [from, {upright, turned}] of Object.entries(LABEL)) for (const [how, [x, y, dx, dy]] of Object.entries({upright, turned})) {
    const [across, down, wide, high] = how === 'turned' ? [y, MAP.width - x, MAP.height, MAP.width] : [x, y, MAP.width, MAP.height];
    assert.ok((dx ? across : wide - across) > room && (dy ? down : high - down) > room, `${from}, ${how}`);
  }
});

test('the news of a red wave tell who is angry', () => assert.match(news({what: 'roused', who: ['hunter', 'grazers', 'burrower']}), /made a herd, a Hunter and a Burrower angry/));

test('the news of a closed barricade tell who is inside', () => {
  const says = inside => news({what: 'closed', inside});
  assert.match(says(['hunter', 'grazers', 'grazers']), /with 2 herds and a Hunter inside/);
  assert.match(says([]), /nothing inside/);
  assert.match(says(null), /bridge is closed/);
});

test('the news and the report do not name a gate', () => {
  const r = {species: 'hunter', count: 1, from: 'north', caught: 0, hurt: {northGate: 0.4, westGate: 1}, broke: ['westGate'], took: 5, end: 'town'};
  assert.equal(news({what: 'broke', gate: 'westGate'}, r), 'A Hunter broke a gate!');
  assert.deepEqual(deeds(r), {species: 'hunter', who: 'Hunter', heads: null, did: 'Attacked a gate, broke a gate and got in, 5 people lost'});
  assert.deepEqual(deeds({...r, species: 'grazers', count: 4, hurt: {}, broke: [], took: 0, end: 'out'}), {species: 'grazers', who: 'Herd of 4', heads: 4, did: 'Left unharmed'});
  assert.equal(deeds({...r, species: 'grazers', count: 4, hurt: {}, broke: [], took: 0, trapped: 1, end: 'out'}).did, 'Lost 1 to the trap and left');
  assert.equal(deeds({...r, species: 'grazers', count: 4, caught: 3, hurt: {}, broke: [], took: 0, trapped: 1, end: 'caught'}).did, 'Lost 3 to Hunters and lost 1 to the trap');
  assert.equal(deeds({...r, hurt: {}, broke: [], took: 0, beaten: 1, end: 'out'}).did, 'Met the Guardian and left');
  assert.deepEqual(deeds({...r, species: 'guardian', hurt: {}, broke: ['northGate'], took: 5, beat: 1, end: null}), {species: 'guardian', who: 'Guardian', heads: null, did: 'Chased off a Hunter, broke a gate and 5 people lost'});
  assert.equal(deeds({...r, hurt: {}, broke: [], took: 0, trapped: 1, end: 'trapped'}).did, 'Was held in the trap');
});

test('a Burrower is named in the preview, the news and the report', () => {
  const burrower = {species: 'burrower', from: 'soil', at: 0};
  assert.deepEqual(comingBy([herd('north'), burrower]).map(coming), ['Herd of 5', 'A Burrower']);
  const r = {species: 'burrower', count: 1, from: 'soil', caught: 0, hurt: {northGate: 0.4}, broke: [], took: 0, end: 'out'};
  assert.equal(news({what: 'broke', gate: 'northGate'}, r), 'A Burrower broke a gate!');
  assert.deepEqual(deeds(r), {species: 'burrower', who: 'Burrower', heads: null, did: 'Weakened a gate and left'});
  assert.equal(deeds({...r, hurt: {northGate: 1}, broke: ['northGate']}).did, 'Broke a gate and left');
  assert.equal(deeds({...r, hurt: {}, driven: 2}).did, 'Was sent away by the siren and left');
});

test('the giant is not named before it comes, and then in the news and the report', () => {
  assert.deepEqual(comingBy([herd('north'), {species: 'giant', from: 'north', at: 9}]).map(coming), ['Herd of 5 and something very big']);
  const r = {species: 'giant', count: 1, from: 'north', caught: 0, hurt: {}, broke: ['northGate'], took: 2, end: 'out'};
  assert.equal(news({what: 'broke', gate: 'northGate'}, r), 'The giant broke a gate!');
  assert.match(news({what: 'roused', who: ['giant']}), /made the giant angry/);
  assert.equal(deeds(r).did, 'Broke a gate and went back up the valley, 2 people lost');
  assert.equal(deeds({...r, broke: [], took: 0}).did, 'Went back up the valley');
});
