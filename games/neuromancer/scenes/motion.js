/* Icebreaker: what moves on the grid for looks only (README 10.4): a turned tile swinging round and the frost flash where creeping
   ICE locked a tile. It hears the simulation's events with the tick they came on and reads the time from the ticks, so it stops
   with the run on a pause and at its end. With reduced motion (still) nothing swings or flashes. No Phaser, no page. */
import {seconds} from '../sim/index.js';

export function motion({turnSpeed, flashSeconds}, still) {
  const turns = new Map(), flashes = new Map();   // cell -> {left, tick}; cell -> tick
  /* Quarter turns a tile still has to swing before it stands as the state has it. */
  const left = (cell, tick) => {
    const t = turns.get(cell);
    return t ? Math.max(0, t.left - turnSpeed * seconds(tick - t.tick)) : 0;
  };
  return {
    event(e, tick) {
      if (e.type === 'gridStarted') { turns.clear(); flashes.clear(); }
      else if (still) return;
      else if (e.type === 'turned') turns.set(e.cell, {left: left(e.cell, tick) + 1, tick});
      else if (e.type === 'crept') flashes.set(e.cell, tick);
    },
    left,
    /* How much of a cell's frost flash is left: 1 as the tile locks, 0 when it is over or there is none. */
    flash: (cell, tick) => (flashes.has(cell) ? Math.max(0, 1 - seconds(tick - flashes.get(cell)) / flashSeconds) : 0),
  };
}
