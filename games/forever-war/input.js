/* Long Tour: the player's input, shaped into the move value the simulation's tick takes (README 10.5).
   Touch: one floating joystick on the canvas's own pointer events, in CSS pixels; the base follows the thumb; a second finger
   is ignored. Keyboard: the game's own window listeners, read by e.key (arrows, WASD); held keys clear on blur and on release().
   While a finger is on the joystick, the joystick wins. Keys 1 and 2 call onPick(0 | 1); the glue sends them only while the
   upgrade choice shows.

   shapeJoystick(dx, dy, tuning) and shapeKeys(held) are pure, and tested in Node; makeInput wires them to a canvas. */

const NONE = {x: 0, y: 0, amount: 0};
const KEYS = {ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down'};

/* The thumb's offset from the base (CSS pixels): nothing within joyDead, full speed at joyR, curved in between. */
export function shapeJoystick(dx, dy, {joyR, joyDead, joyCurve}) {
  const len = Math.hypot(dx, dy);
  if (len < joyDead) return NONE;
  return {x: dx / len, y: dy / len, amount: Math.pow(Math.min(1, (len - joyDead) / (joyR - joyDead)), joyCurve)};
}

/* Held directions ('left', 'right', 'up', 'down'): full speed, diagonals as unit vectors, opposite keys cancel out. */
export function shapeKeys(held) {
  const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  const y = (held.has('down') ? 1 : 0) - (held.has('up') ? 1 : 0);
  if (!x && !y) return NONE;
  const l = Math.hypot(x, y);
  return {x: x / l, y: y / l, amount: 1};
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

/* Wire the input to a canvas. Returns move() for every tick, joystick() for drawing ({touch, ox, oy, dx, dy, amount}:
   touch counts the touches, positions are in CSS pixels; or null),
   letGo() to let go of the joystick (jump card, pause), release() to let go of the joystick and clear held keys (end of play;
   blur does it too), and destroy() to remove every listener. A key held through the jump card keeps moving the player after
   the pick, as in the KAPLAY game. */
export function makeInput(canvas, tuning, {onPick} = {}) {
  const held = new Set();
  let joy = null, touches = 0;   // joy: {id, touch, ox, oy, dx, dy}
  const at = e => { const r = canvas.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };

  const down = e => {
    if (joy) return;   // one thumb
    const p = at(e);
    joy = {id: e.pointerId, touch: ++touches, ox: p.x, oy: p.y, dx: 0, dy: 0};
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
    if (e.key === '1' || e.key === '2') { if (onPick) onPick(+e.key - 1); return; }
    const d = directionOf(e.key);
    if (d) { held.add(d); if (e.key.startsWith('Arrow')) e.preventDefault(); }
  };
  const keyup = e => { const d = directionOf(e.key); if (d) held.delete(d); };
  const letGo = () => { joy = null; };
  const release = () => { joy = null; held.clear(); };

  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', release);

  return {
    move: () => joy ? shapeJoystick(joy.dx, joy.dy, tuning) : shapeKeys(held),
    joystick: () => joy && {touch: joy.touch, ox: joy.ox, oy: joy.oy, dx: joy.dx, dy: joy.dy,
      amount: shapeJoystick(joy.dx, joy.dy, tuning).amount},
    letGo, release,
    destroy() {
      release();
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', release);
    },
  };
}
