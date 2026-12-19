/* Every word exists (README 10.7): scenes/text.js has words for every key the simulation names (flavour lines, traits,
   upgrades, what killed you), and every game-over heading has its tip in game.json. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {S, SEEDS, run, until} from './helpers.js';
import * as W from '../../scenes/text.js';

const TIPS = JSON.parse(readFileSync(new URL('../../game.json', import.meta.url), 'utf8')).tips;

test('a flavour line for every line the jump card can name', () => {
  assert.equal(W.LINES.length, S.LINES);
  for (const l of W.LINES) assert.ok(typeof l === 'string' && l.length);
});

test('an intel line for every trait, a name and a description for every upgrade', () => {
  for (const tr of S.TRAITS) assert.ok(W.INTEL[tr], tr);
  for (const u of S.UPGRADES) assert.ok(W.UPGRADE[u] && W.UPGRADE[u].name && W.UPGRADE[u].desc, u);
});

test('a game-over heading for every kind of enemy and everything else that kills, in and out of a stasis field, each with its tip', () => {
  for (const k of [...S.KINDS, ...S.OTHER_KILLERS]) for (const stasis of [false, true]) {
    const h = W.killed(k, stasis);
    assert.ok(h && h.startsWith('Killed in action'), `${k} ${stasis}`);
    assert.ok(TIPS[h], `tip for "${h}"`);
  }
});

test('the events of real runs read as words', () => {
  for (const seed of SEEDS.slice(0, 5)) {
    let s = run(seed);
    for (let tour = 0; tour < 6 && !s.end; tour++) {
      const r = until(s, x => x.mode === 'pick');
      for (const e of r.events) {
        if (e.type === 'jumped') {
          assert.ok(W.LINES[e.line], `line ${e.line}`);
          for (const tr of e.traits) assert.ok(W.INTEL[tr], tr);
          for (const u of e.offer) assert.ok(W.UPGRADE[u], u);
        }
        if (e.type === 'died') assert.ok(TIPS[W.killed(e.by, e.stasis)], `${e.by} ${e.stasis}`);
      }
      s = r.state;
      if (!s.end) s = S.step(s, {type: 'pick', card: 0}).state;
    }
  }
});
