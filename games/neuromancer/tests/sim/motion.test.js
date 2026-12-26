/* What moves for looks only (README 10.4), logic only and no tuning values: it follows the simulation's ticks and events. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {ticksFor} from './helpers.js';
import {motion} from '../../scenes/motion.js';

const LOOK = {turnSpeed: 10, flashSeconds: 1};   // made up: a quarter turn takes a tenth of a second
const quarter = ticksFor(0.1), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('a turned tile swings a quarter turn as ticks pass, and quick taps add up', () => {
  const m = motion(LOOK, false);
  m.event({type: 'turned', cell: 2}, 100);
  near(m.left(2, 100), 1); near(m.left(2, 100 + quarter / 2), 0.5); near(m.left(1, 100), 0);
  m.event({type: 'turned', cell: 2}, 100 + quarter / 2);
  near(m.left(2, 100 + quarter / 2), 1.5);
  near(m.left(2, 100 + 5 * quarter), 0);
});

test('a frost flash fades where creeping ICE locked a tile, and nowhere else', () => {
  const m = motion(LOOK, false);
  m.event({type: 'crept', cell: 4}, 10);
  near(m.flash(4, 10), 1); near(m.flash(4, 10 + ticksFor(0.5)), 0.5); near(m.flash(4, 10 + ticksFor(2)), 0); near(m.flash(3, 10), 0);
});

test('a new grid starts still', () => {
  const m = motion(LOOK, false);
  m.event({type: 'turned', cell: 0}, 5); m.event({type: 'crept', cell: 1}, 5); m.event({type: 'gridStarted', number: 2}, 5);
  near(m.left(0, 5), 0); near(m.flash(1, 5), 0);
});

test('nothing swings or flashes with reduced motion', () => {
  const m = motion(LOOK, true);
  m.event({type: 'turned', cell: 0}, 5); m.event({type: 'crept', cell: 1}, 5);
  near(m.left(0, 5), 0); near(m.flash(1, 5), 0);
});
