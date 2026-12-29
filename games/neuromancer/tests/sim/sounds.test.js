/* The themes' own sounds (README 9.2): whole, never how loud, how high or how long. How they sound only the author's ear can tell. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {SOUND} from '../../tuning.js';
import {THEMES} from '../../scenes/themes.js';
import {VOICES} from '../../sounds/index.js';
import {make, stepsOf} from '../../sounds/kit.js';

const BUZZ = ['lock', 'join', 'crack', 'brk', 'creep', 'arm', 'beat', 'burn', 'dead', 'start', 'best'];   // the moments that vibrate

test('every theme has a voice, and every voice a theme', () => assert.deepEqual(Object.keys(VOICES).sort(), Object.keys(THEMES).sort()));

for (const [id, voice] of Object.entries(VOICES)) {
  test(`${id} has a sound for every moment, in every step, that can be heard and played`, () => {
    assert.equal(voice.id, id);
    assert.deepEqual(Object.keys(voice.make).sort(), Object.keys(SOUND.loud).sort());
    for (const name of Object.keys(voice.make)) for (let n = 0; n < stepsOf(name); n++) {
      const top = make(voice, name, n, 1).reduce((m, v) => Math.max(m, Math.abs(v)), 0);   // NaN if a single sample is
      assert.ok(top > 0 && top <= 1, `${name} ${n}: ${top}`);
    }
  });
  test(`${id} has a vibration for every moment that has one`, () => {
    for (const name of BUZZ) {
      const p = [typeof voice.buzz[name] === 'function' ? voice.buzz[name](.5) : voice.buzz[name]].flat();
      assert.ok(p.length % 2 === 1 && p.every(ms => ms > 0), `${name}: ${p}`);   // on, off, on …: ends on
    }
  });
}
