/* Which sound comes when (sounds.js), for the moments that wait for another one. No lengths and no loudness: tuning.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {SOUND} from '../../tuning.js';
import {sounds} from '../../sounds.js';

/* The sounds of a game whose seconds pass only as the test says; played: their names, each with its second. */
function table(t) {
  let now = 0;
  t.mock.method(performance, 'now', () => now * 1000);
  const played = [], audio = {ctx: null, sound: true, play: name => played.push([name, now]), vibrate() {}};
  const snd = sounds(audio, {theme: 'network', still: false, arming: 1});
  const idle = {playing: true, moving: true, landings: 0, stones: 0, joined: 0, fewest: 0, whole: 5, held: false, toArmed: null, toCrack: null, toShard: null, low: null};
  return {
    snd, names: () => played.map(([name]) => name), at: name => played.find(p => p[0] === name)?.[1],
    /* Let seconds pass, a frame at a time; going(s): what goes on s seconds from now. */
    pass(seconds, going = () => ({})) { const from = now; for (let s = 0; s <= seconds; s += 1 / 60) { now = from + s; snd.frame({...idle, ...going(s)}); } },
  };
}
const cracked = gained => ({type: 'cracked', gained});
const LONG = SOUND.gainAfter + SOUND.bestAfter + 1;

test('frost that starts, is shaken off or locks its tile has a sound for each', t => {
  const {snd, names} = table(t);
  snd.events([{type: 'frosting'}, {type: 'shaken'}, {type: 'crept'}]);
  assert.deepEqual(names(), ['frost', 'shake', 'creep']);
  snd.events([{type: 'broke'}, {type: 'shaken'}]);
  assert.deepEqual(names().slice(3), ['brk'], 'frost that goes with its lock');
});

test('a brittle tile sounds as it turns to stone, once, and as it comes free', t => {
  const {snd, names, pass} = table(t);
  snd.events([{type: 'set'}]);
  assert.deepEqual(names(), [], 'the tile is still in the air');
  pass(1, s => ({stones: +(s > .5)}));
  snd.events([{type: 'freed'}]);
  assert.deepEqual(names(), ['creep', 'brk']);
});

test('a new icebreaker sounds after the crack, and after a best score passed with it; without one there is no such sound', t => {
  const won = table(t);
  won.snd.events([cracked(1)]); won.pass(LONG);
  assert.deepEqual(won.names(), ['crack', 'gain']);
  const best = table(t);
  best.snd.shared.best(); best.snd.events([cracked(1)]); best.pass(LONG);
  assert.deepEqual(best.names(), ['crack', 'best', 'gain']);
  const paused = table(t);
  paused.snd.shared.best(); paused.snd.events([cracked(1)]); paused.pass(2 * LONG, () => ({playing: false, moving: false}));
  assert.deepEqual(paused.names(), ['crack'], 'a pause holds them');
  paused.pass(LONG);
  assert.ok(paused.at('best') < paused.at('gain'));
  const none = table(t);
  none.snd.events([cracked(0)]); none.pass(LONG);
  assert.deepEqual(none.names(), ['crack']);
});

test('the shard on a finished line sounds once, before the crack, and later the further the light has to run to it', t => {
  const whole = 4, take = lit => { const g = table(t); g.pass(whole, s => ({toCrack: whole - s, toShard: lit === null ? null : Math.max(0, lit - s)})); return g; };
  const near = take(0), far = take(2);
  for (const g of [near, far]) assert.equal(g.names().filter(n => n === 'shard').length, 1);
  assert.ok(near.at('shard') < far.at('shard') && far.at('shard') < 2, `${near.at('shard')}, ${far.at('shard')}`);
  assert.ok(!take(null).names().includes('shard'));
});
