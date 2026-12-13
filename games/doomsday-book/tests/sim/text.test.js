/* Every word exists (README 9.1): scenes/text.js has wording for every action type, event type, reason and end reason the
   simulation exports, and for every place, named villager, mark and card option. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {S, SEEDS, allActions} from './helpers.js';
import * as W from '../../scenes/text.js';

test('words for every action, event, reason and end reason', () => {
  for (const a of S.ACTION_TYPES) assert.ok(W.ACTION[a], `action ${a}`);
  for (const e of S.EVENT_TYPES) assert.equal(typeof W.EVENT[e], 'function', `event ${e}`);
  for (const r of S.REASONS) assert.ok(W.REASON[r], `reason ${r}`);
  for (const r of S.END_REASONS) assert.ok(W.END[r], `end ${r}`);
});

test('words for every place, named villager, role and card option', () => {
  for (const p of S.PLACES) assert.ok(W.PLACE[p.id], p.id);
  for (const n of S.NAMED) { assert.ok(W.NAME[n.id], n.id); assert.ok(W.ROLE[n.role], n.role); }
  for (const [card, choices] of Object.entries(S.CARDS)) for (const c of choices) assert.ok(W.CARD[card].options[c], `${card} ${c}`);
});

test('every event a run produces reads as words', () => {
  for (const seed of SEEDS.slice(0, 15)) {
    let s = S.newRun(seed);
    for (let guard = 0; guard < 400 && !s.end; guard++) {
      const can = allActions(s).filter(a => S.canDo(s, a));
      const a = can.find(x => x.type === 'answer') || can.find(x => x.type === 'startDay') ||
        can[(guard * 7) % can.length];
      const {state, events} = S.step(s, a);
      for (const e of events) {
        const t = W.EVENT[e.type](e, state);
        assert.equal(typeof t, 'string');
        assert.ok(t.length && !t.includes('undefined') && !t.includes('NaN'), `${e.type}: ${t}`);
      }
      for (const v of state.people) if (v.mark) assert.ok(W.MARK[v.mark], v.mark);
      s = state;
    }
  }
});
