/* Spice Run: the player's input, shaped into the move value the simulation's tick takes (README 12.5), in Long Tour's shape but the
   game's own (each game's controls stay tweakable on their own).
   Touch: one floating joystick on the canvas's own pointer events, in CSS pixels; the base follows the thumb; a second finger is
   ignored, except on a button. Two fingers as in the KAPLAY game: a touch on a button (Pour, Plant, Ride, Dismount) presses it and
   never starts the joystick, so one thumb can steer while the other presses. A joystick finger held through the vision card stays
   held and steers again once the card goes (the card is HTML above the canvas, so a tap on it never reaches here).
   Keyboard: the game's own window listeners, read by e.key: arrows and WASD walk, held Shift runs; Space pours, E plants, R rides or
   dismounts. Held keys clear on blur and on release(). While a finger is on the joystick, the joystick wins.

   shapeJoystick, shapeKeys, follow, directionOf and hitButton are pure, and tested in Node; makeInput wires them to a canvas. */

const NONE = {x: 0, y: 0, amount: 0};
const KEYS = {ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down'};
const ACTIONS = {' ': 'water', e: 'device', r: 'ride'};   // the button each key presses
export const WALK = 0.34;   // the keyboard's walking speed without Shift, as a share of full speed (silent: below quietBelow)
export const PAD = 6;       // a touch this far outside a button's circle still presses it

/* The thumb's offset from the base (CSS pixels): nothing within joyDead, full speed at joyR, curved in between. */
export function shapeJoystick(dx, dy, {joyR, joyDead, joyCurve}) {
  const len = Math.hypot(dx, dy);
  if (len < joyDead) return NONE;
  return {x: dx / len, y: dy / len, amount: Math.pow(Math.min(1, (len - joyDead) / (joyR - joyDead)), joyCurve)};
}

/* Held directions ('left', 'right', 'up', 'down'): diagonals as unit vectors, opposite keys cancel out; walking, or running with
   'run' (Shift) held. */
export function shapeKeys(held) {
  const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
  if (!x && !y) return NONE;
  const l = Math.hypot(x, y);
  return {x: x / l, y: y / l, amount: held.has('run') ? 1 : WALK};
}

/* The joystick's base following the thumb: when the thumb is further than joyR from the base, the base moves after it.
   Returns the new base and the thumb's offset from it. */
export function follow(base, thumb, joyR) {
  let dx = thumb.x - base.x, dy = thumb.y - base.y;
  const len = Math.hypot(dx, dy);
  if (len <= joyR) return {ox: base.x, oy: base.y, dx, dy};
  const f = 1 - joyR / len, ox = base.x + dx * f, oy = base.y + dy * f;
  return {ox, oy, dx: thumb.x - ox, dy: thumb.y - oy};
}

export const directionOf = key => KEYS[key.length === 1 ? key.toLowerCase() : key];
export const actionOf = key => ACTIONS[key.length === 1 ? key.toLowerCase() : key];

/* The button ({id, x, y, r}, CSS pixels) under a touch at (x, y), or null. */
export const hitButton = (buttons, x, y) => buttons.find(b => Math.hypot(x - b.x, y - b.y) < b.r + PAD) || null;

/* Wire the input to a canvas. buttons() gives the buttons showing now ({id, x, y, r} in CSS pixels); onPress(id) is called for a
   button touched or its key pressed ('water', 'device', 'ride' or 'dismount'; R gives 'ride' and the glue sends dismount while
   riding), and returns true while the game takes that key now (as the KAPLAY game: Space while playing, alive and not riding, with or
   without water to pour), so Space then does not scroll the page. Returns move() for every tick, joystick() for
   drawing ({ox, oy, dx, dy} in CSS pixels, or null), release() to let go of the joystick and clear held keys (end of play; blur
   does it too), and destroy() to remove every listener. */
export function makeInput(canvas, tuning, {buttons = () => [], onPress = () => false} = {}) {
  const held = new Set();
  let joy = null;   // {id, ox, oy, dx, dy}
  const at = e => { const r = canvas.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };

  const down = e => {
    const p = at(e), b = hitButton(buttons(), p.x, p.y);
    if (b) { onPress(b.id); e.preventDefault(); return; }
    if (joy) return;   // one thumb
    joy = {id: e.pointerId, ox: p.x, oy: p.y, dx: 0, dy: 0};
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* the pointer may already be gone */ }
    e.preventDefault();
  };
  const move = e => {
    if (!joy || e.pointerId !== joy.id) return;
    Object.assign(joy, follow({x: joy.ox, y: joy.oy}, at(e), tuning.joyR));
    e.preventDefault();
  };
  const up = e => { if (joy && e.pointerId === joy.id) joy = null; };
  const keydown = e => {
    if (e.key === 'Shift') { held.add('run'); return; }
    const d = directionOf(e.key);
    if (d) { held.add(d); if (e.key.startsWith('Arrow')) e.preventDefault(); return; }
    const a = actionOf(e.key);
    if (a && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && onPress(a) && e.key === ' ') e.preventDefault();
  };
  const keyup = e => {
    if (e.key === 'Shift') { held.delete('run'); return; }
    const d = directionOf(e.key);
    if (d) held.delete(d);
  };
  const release = () => { joy = null; held.clear(); };

  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', release);

  return {
    move: () => joy ? shapeJoystick(joy.dx, joy.dy, tuning) : shapeKeys(held),
    joystick: () => joy && {ox: joy.ox, oy: joy.oy, dx: joy.dx, dy: joy.dy},
    release,
    destroy() {
      release();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', release);
    },
  };
}
