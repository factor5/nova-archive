/* Icebreaker: the player's input (README 10.5), on the canvas's own pointer events in CSS pixels; Phaser input is not used.
   It knows fingers and cells, never the rules: cellAt(x, y) turns a point into a cell (-1 outside the grid), and on says what the
   fingers do:
     touch(cell) -> boolean   a finger came down; true if it now holds the tile, so that finger is followed until it goes
     slide(cell)              the holding finger moved, and is over this cell
     release()                the holding finger was lifted
     cancel()                 the phone took the holding finger away (a system gesture): not the player letting go (README 10.4) */
export function makeInput(canvas, cellAt, on) {
  let holder = null;   // the pointer id of the holding finger
  const cell = e => { const r = canvas.getBoundingClientRect(); return cellAt(e.clientX - r.left, e.clientY - r.top); };
  const down = e => {
    e.preventDefault();
    if (!on.touch(cell(e))) return;
    holder = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* the pointer may already be gone */ }
  };
  const move = e => { if (e.pointerId === holder) on.slide(cell(e)); };
  const up = e => { if (e.pointerId === holder) { holder = null; on.release(); } };
  const cancel = e => { if (e.pointerId === holder) { holder = null; on.cancel(); } };
  const all = {pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel};
  for (const [type, fn] of Object.entries(all)) canvas.addEventListener(type, fn);
  return {destroy() { for (const [type, fn] of Object.entries(all)) canvas.removeEventListener(type, fn); }};
}
