/* Which pictures are kept and which are made again (scenes/studio.js), with a made-up theme that draws nothing. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createStudio} from '../../scenes/studio.js';

const spec = (W, n) => ({W, H: 1, D: 1, n, cs: 1, step: 0});
function made(studio, sp) { for (let i = 0; !studio.want(sp); i++) { assert.ok(i < 100, 'never made'); studio.work(0); } }
const theme = () => ({parts: [function* () {}], sheets: ({W, n}) => [{key: `${W},${n}`, make: function* () { return {frames: {}}; }}]});

test('making the next grid\'s pictures never drops those of the grid in play, also after the phone was turned and turned back', () => {
  const studio = createStudio(theme(), () => 0), upright = spec(1, 4), onItsSide = spec(2, 4);
  made(studio, upright); made(studio, onItsSide);
  assert.ok(studio.want(upright));
  made(studio, spec(1, 5));
  assert.ok(studio.want(upright));
});

test('the parts are made once, also when the game opens again', () => {
  let times = 0;
  const t = {...theme(), parts: [function* () { times++; }]};
  made(createStudio(t, () => 0), spec(1, 4));
  made(createStudio(t, () => 0), spec(1, 5));
  assert.equal(times, 1);
});
