/* Wildward: what people have built (README sections 7 and 17): the town, the bridges, the tools and the turrets, painted in code. All of it
   grows with the town: `age` is 0 for what came with the ship, 1 for steel, 2 for the stronghold. Plain canvas work in the map's units. */
import {C, PATH_WIDE, TOOL} from '../tuning.js';
import {animal} from './creatures.js';

const TAU = Math.PI * 2, INK = 'rgb(22,32,42)', SHADE = 'rgba(8,10,14,.5)', STEEL = ['#626d75', '#7f8b94', '#b4bfc6'], HULL = '#e6ebee', TRIM = '#ee8a3a';
const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;
const oval = (c, x, y, rx, colour, ry = rx) => { c.fillStyle = colour; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
function poly(c, points, fill, edge) {
  c.beginPath(); points.forEach(p => c.lineTo(...p)); c.closePath();
  c.fillStyle = fill; c.fill();
  if (edge) { c.strokeStyle = INK; c.lineWidth = edge; c.lineJoin = 'round'; c.stroke(); }
}
const six = (x, y, r, ry = r) => Array.from({length: 6}, (_, i) => [x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * ry]);
function glow(c, x, y, r, colour, a) { const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, css(colour, a)); g.addColorStop(1, css(colour, 0)); oval(c, x, y, r, g); }
function bar(c, from, to, width, colour) { c.lineCap = 'round'; for (const [w, f] of [[width + 1.6, INK], [width, colour]]) { c.lineWidth = w; c.strokeStyle = f; c.beginPath(); c.moveTo(...from); c.lineTo(...to); c.stroke(); } }
const within = (c, x, y, turn, draw) => { c.save(); c.translate(x, y); c.rotate(turn); draw(); c.restore(); };

/* --- the town, from above ----------------------------------------------------------------------------------------------------- */
function ship(c, x, y, size, turn) {
  within(c, x, y, turn, () => {
    c.scale(size, size);
    poly(c, [[1.5, -19], [8.5, -5], [18.5, 15], [7.5, 14], [5.5, 20], [-2.5, 20], [-4.5, 14], [-15.5, 15], [-5.5, -5]], SHADE);
    poly(c, [[5, -4], [18, 12], [5, 11]], '#9aa7b0', 1.4); poly(c, [[-5, -4], [-18, 12], [-5, 11]], '#c4ced5', 1.4);
    c.beginPath(); c.moveTo(0, -23); c.quadraticCurveTo(9, -8, 6, 15); c.lineTo(-6, 15); c.quadraticCurveTo(-9, -8, 0, -23);
    c.fillStyle = HULL; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.6; c.stroke();
    oval(c, 0, -9, 2.9, INK, 4.6); oval(c, 0, -9, 2, '#63c9ee', 3.6);
    c.fillStyle = TRIM; c.fillRect(-5.6, 4, 11.2, 2.6);
  });
}
function module(c, x, y, turn) {
  within(c, x, y, turn, () => {
    for (const [dx, dy, w, h, f] of [[1.4, 2.4, 17, 10, SHADE], [0, 0, 19, 12, INK], [0, 0, 17, 10, '#aab6be'], [0, -2, 17, 6, HULL]]) { c.fillStyle = f; c.beginPath(); c.roundRect(dx - w / 2, dy - h / 2, w, h, 3); c.fill(); }
    c.fillStyle = TRIM; c.fillRect(-5.5, -5, 2.4, 10); c.fillStyle = '#4fb7df'; c.fillRect(1, -1.6, 4.5, 3);
  });
}
function block(c, x, y, r, bright) {
  poly(c, six(x + 1.5, y + 2.5, r + 1), SHADE); poly(c, six(x, y, r + 1), INK); poly(c, six(x, y, r), STEEL[1]); poly(c, six(x - 0.6, y - 0.9, r * 0.68), bright ? '#a9b4bb' : '#8e9aa3');
  for (let i = 0; i < 3; i++) oval(c, x + Math.cos(i * 2.1) * r * 0.36, y + Math.sin(i * 2.1) * r * 0.36, 1.2, '#ffc46a');   // lit windows
}
/* look: lookAt (../tuning.js). */
export function town(c, map, look) {
  const t = map.town, at = (a, f = 1) => [t.x + Math.cos(a) * t.rx * f, t.y + Math.sin(a) * t.ry * f], along = a => Math.atan2(Math.cos(a) * t.ry, -Math.sin(a) * t.rx);
  oval(c, t.x + 3, t.y + 5, t.rx + 4, 'rgba(10,12,10,.4)', t.ry + 4);
  oval(c, t.x, t.y, t.rx, look.age ? '#4a5157' : '#8c9a62', t.ry);
  c.strokeStyle = 'rgba(20,24,28,.4)'; c.lineWidth = 0.7;
  for (const f of [0.35, 0.68]) { c.beginPath(); c.ellipse(t.x, t.y, t.rx * f, t.ry * f, 0, 0, TAU); c.stroke(); }
  for (let i = 0; i < look.modules; i++) { const a = [2.3, 0.6, 3.4, 5.6][i]; module(c, ...at(a, 0.6), a + TAU / 4); }
  for (let i = 0; i < look.blocks; i++) block(c, ...at(i * TAU / look.blocks + 0.35, 0.64), 9.2, i % 2);
  if (look.middle === 'pad') {
    oval(c, t.x, t.y, 15, INK); oval(c, t.x, t.y, 13.6, STEEL[0]);
    c.strokeStyle = '#ffc46a'; c.lineWidth = 1.2; c.beginPath(); c.arc(t.x, t.y, 11.5, 0, TAU); c.stroke();
    if (!look.gone) ship(c, t.x, t.y, 0.55, -0.5);
  } else if (look.middle === 'ship') ship(c, t.x, t.y, look.age ? 0.75 : 1, 0.3);
  else block(c, t.x, t.y, 13, 1);

  // the border: posts, then plates of steel between them, then towers
  const posts = look.age ? 20 : 10;
  for (let i = 0; i < posts; i++) { const [x, y] = at(i / posts * TAU); oval(c, x + 0.8, y + 1.4, 4, SHADE); oval(c, x, y, 3.9, INK); oval(c, x, y, 2.9, '#8b979f'); oval(c, x - 0.4, y - 0.5, 1.4, look.age ? '#ffd9a0' : '#d2fff2'); }
  for (let i = 0; i < 20; i++) if ((i * 7 % 20) / 20 < look.wall) {
    const a = (i + 0.5) * TAU / 20, h = look.thick;
    within(c, ...at(a), along(a), () => {
      for (const [x, y, w, d, f] of [[-8, 2 - h / 2, 17, h, SHADE], [-8.6, -h / 2 - 1, 17.2, h + 2, INK], [-7.6, -h / 2, 15.2, h, STEEL[1]], [-7.6, -h / 2, 15.2, h * 0.35, STEEL[2]]]) { c.fillStyle = f; c.fillRect(x, y, w, d); }
      if (h > 6) { c.fillStyle = '#ffa24a'; c.fillRect(-2.5, h / 2 - 2.4, 5, 1.4); }
    });
  }
  for (let i = 0; i < look.towers; i++) { const [x, y] = at([-0.75, 2, 0.35, 3.9, 1.2, 2.75][i]); poly(c, six(x + 1, y + 2, 8.6), SHADE); poly(c, six(x, y, 8.4), INK); poly(c, six(x, y, 7.2), STEEL[1]); poly(c, six(x, y, 5), STEEL[2]); glow(c, x, y, 9, C.gate, 0.7); oval(c, x, y, 2, '#fff0c8'); }

  for (const g of Object.values(map.nodes)) if (g.kind === 'gate') {
    glow(c, g.x, g.y, 26, C.gate, 0.6);
    within(c, g.x, g.y, Math.atan2((g.y - t.y) / t.ry ** 2, (g.x - t.x) / t.rx ** 2) + TAU / 4, () => {   // across the way in
      const d = [3.5, 4.5, 6][look.age];
      c.fillStyle = INK; c.fillRect(-13, -d, 26, 2 * d);
      c.fillStyle = css(C.gate);
      if (look.age) for (let x = -10; x < 10; x += 3.4) c.fillRect(x, 1.2 - d, 2.3, 2 * d - 2.4); else for (const y of [-1.8, 0.6]) c.fillRect(-10, y, 20, 1.2);   // two beams, then bars
      for (const x of [-14, 14]) { const r = 6 + look.age; poly(c, six(x, 0, r), INK); poly(c, six(x, 0, r - 1.6), STEEL[2]); oval(c, x, 0, 2, css(C.gate)); }
    });
  }
  if (look.gone) { c.save(); c.globalCompositeOperation = 'source-atop'; oval(c, t.x, t.y, t.rx + 26, 'rgba(8,8,13,.84)', t.ry + 26); c.restore(); }   // no light is on
}

/* --- a bridge, from above, its middle at (0, 0), lying along x over a river `wide` across --------------------------------------- */
export function bridge(c, wide, age) {
  const long = wide + 8, deep = PATH_WIDE + [2, 4, 6][age], rect = (x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  rect(-long / 2 + 1, -deep / 2 + 3, long, deep, 'rgba(6,16,26,.45)');
  if (!age) {   // floats, with light panels laid over them
    for (const x of [-9, 0, 9]) { oval(c, x, -deep / 2, 3.4, INK, 2.6); oval(c, x, deep / 2, 3.4, INK, 2.6); oval(c, x, -deep / 2, 2.5, TRIM, 1.7); oval(c, x, deep / 2, 2.5, TRIM, 1.7); }
    rect(-long / 2 - 0.8, -deep / 2 - 0.8, long + 1.6, deep + 1.6, INK);
    for (let i = 0; i < 4; i++) rect(-long / 2 + i * long / 4, -deep / 2, long / 4 - 0.9, deep, i % 2 ? '#cdd6da' : HULL);
    return;
  }
  rect(-long / 2 - 1, -deep / 2 - 1, long + 2, deep + 2, INK); rect(-long / 2, -deep / 2, long, deep, age > 1 ? '#4d565d' : STEEL[0]);
  for (let x = -long / 2 + 1.5; x < long / 2 - 1; x += 3) rect(x, -deep / 2 + 3, 1.2, deep - 6, STEEL[1]);   // the grating
  for (const k of [-1, 1]) {
    const y = k * (deep / 2 - 1.3);
    rect(-long / 2, y - 1.2, long, 2.4, STEEL[2]);
    if (age > 1) for (const x of [-long / 2, 0, long / 2]) { poly(c, six(x, y, 4), INK); poly(c, six(x, y, 2.9), STEEL[1]); oval(c, x, y, 1.3, '#ffc46a'); }
    else for (const x of [-long / 2 + 2, 0, long / 2 - 2]) oval(c, x, y, 1.1, '#ffc46a');
  }
}

/* --- the tools, seen from the side a little, standing on a junction at (0, 0); turned so that up is up on the screen ------------- */
function stand(c, age) {
  oval(c, 1.5, 7.6, [6.5, 6.5, 9][age], SHADE, [2.6, 3, 4][age]);
  if (!age) { for (const p of [[-5, 7], [5, 7], [0, 8.4]]) bar(c, [0, 0], p, 1.1, STEEL[2]); return bar(c, [0, 0], [0, -6], 1.6, HULL); }
  const r = [0, 5.4, 7.6][age];
  poly(c, six(0, 7, r + 1, r * 0.55 + 1), INK); poly(c, six(0, 7, r, r * 0.55), STEEL[0]); poly(c, six(0, 6, r * 0.8, r * 0.4), STEEL[1]);
  if (age === 1) return bar(c, [0, 5], [0, -7], 2.4, STEEL[2]);
  poly(c, [[-4.4, 6], [-2.6, -5], [2.6, -5], [4.4, 6]], STEEL[1], 1.2); poly(c, [[-4.4, 6], [-2.6, -5], [-0.6, -5], [-1.4, 6]], STEEL[2]);
  c.fillStyle = '#ffa24a'; for (const y of [-2, 1.4]) c.fillRect(0.2, y, 1.8, 1.4);
  poly(c, six(0, -5, 6.6, 2.6), STEEL[0], 1.2);
}
function lamp(c, x, y, r, lit) {
  oval(c, x, y, r + 1, INK); oval(c, x, y, r, STEEL[2]); oval(c, x, y, r - 1, css(lit ? C.lamp : C.lampOff));
  if (lit) oval(c, x, y, (r - 1) * 0.55, 'rgb(255,255,240)'); else oval(c, x - r * 0.25, y - r * 0.25, r * 0.22, 'rgba(255,255,255,.35)');
}
function horn(c, x, y, k, size) {   // k: 1 to the right, -1 to the left
  c.save(); c.translate(x, y); c.scale(k * size, size);
  poly(c, [[-1, -1.4], [3, -1.8], [8, -4.6], [8, 4.6], [3, 1.8], [-1, 1.4]], css(C.siren), 1.3 / size);
  poly(c, [[3, -1.8], [8, -4.6], [8, -1.6], [3, -0.6]], 'rgba(255,255,255,.35)');
  oval(c, 8, 0, 2, INK, 5); oval(c, 8, 0, 1.1, '#7c2418', 3.9);
  c.restore();
}
/* The gun over a gate; `turn` is where it points, 0 to the right. */
export function turretPicture(c, age, turn = -Math.PI / 2) {
  const r = 7 + age;
  poly(c, six(1.2, 2.4, r + 1), SHADE); poly(c, six(0, 0, r + 1), INK); poly(c, six(0, 0, r), STEEL[1]); poly(c, six(0, 0, r * 0.72), STEEL[0]);
  within(c, 0, 0, turn, () => {
    for (const y of [-2.4, 2.4]) { bar(c, [2, y], [r + 7, y], 2.2, STEEL[2]); bar(c, [r + 5, y], [r + 7, y], 2.6, STEEL[0]); }
    poly(c, [[-5, -4.6], [3, -4.6], [6, 0], [3, 4.6], [-5, 4.6]], STEEL[2], 1.3);
    oval(c, 0, 0, 2.5, INK); oval(c, 0, 0, 1.6, TRIM);
  });
}
/* The barricade from above, across a path that runs up and down: posts, and plates between them once it is shut. */
function barricade(c, shut, age) {
  const wide = 15, r = 5 + age * 0.7;
  c.fillStyle = SHADE; c.fillRect(-wide, 0, 2 * wide, 7);
  if (shut) for (let x = -wide + 3; x < wide; x += 6) poly(c, [[x - 3, 4.5], [x - 3, -3.5], [x, -8], [x + 3, -3.5], [x + 3, 4.5]], STEEL[2], 1.3);
  c.fillStyle = INK; c.fillRect(-wide, -2, 2 * wide, 5);
  c.fillStyle = shut ? '#ffa24a' : STEEL[0]; c.fillRect(-wide, -0.8, 2 * wide, 2.6);
  for (const x of [-wide, wide]) { poly(c, six(x, 0, r + 1), INK); poly(c, six(x, 0, r - 0.4), STEEL[1]); glow(c, x, 0, 6, shut ? C.siren : C.shock, 0.7); oval(c, x, 0, 2.1, css(shut ? C.siren : C.shock)); }
}
/* The trap: a ring on the ground with its bars folded out, or closed over the animal that it holds. */
function trap(c, held, age) {
  const ribs = [-1, -0.45, 0.45, 1], wide = 13 + age * 0.5, colour = held ? C.siren : C.shock;
  oval(c, 1, 8, wide + 1.5, SHADE, 6.4);
  for (const [w, f] of [[3.8, INK], [2, STEEL[2]]]) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.ellipse(0, 6, wide, 5.4, 0, 0, TAU); c.stroke(); }
  if (held) { c.save(); c.translate(0, 3); const big = {hunter: 0.85, guardian: 0.6}[held] ?? 1.35; c.scale(big, big); animal(c, held); c.restore(); }
  c.lineCap = 'round';
  for (const [w, f] of [[3.2, INK], [1.5, STEEL[2]]]) for (const k of ribs) {
    c.strokeStyle = f; c.lineWidth = w; c.beginPath(); c.moveTo(k * wide, 6 + (1 - Math.abs(k)) * 4.6);
    if (held) c.quadraticCurveTo(k * wide, -11, 0, -13.5); else c.lineTo(k * (wide + 5), 1 - (1 - Math.abs(k)) * 2);
    c.stroke();
  }
  const [x, y] = held ? [0, -14] : [0, 11];
  glow(c, x, y, 7, colour, 0.7); oval(c, x, y, 2.8, INK); oval(c, x, y, 1.9, css(colour));
}
/* what: 'light', 'dark' (a light that is off), 'siren', 'barricade', 'barred' (one that is shut), 'trap', 'trap-grazers', 'trap-hunter' or 'trap-guardian' (with what it holds). */
export function toolPicture(c, what, age) {
  if (what === 'barricade' || what === 'barred') return barricade(c, what === 'barred', age);
  if (what.startsWith('trap')) return trap(c, what.split('-')[1], age);
  const lit = what === 'light';
  if (lit) { glow(c, 0, 5, TOOL * 1.5, C.lamp, 0.55); glow(c, 0, -8, TOOL * 1.05, C.lamp, 0.8); }
  stand(c, age);
  if (what === 'siren') {
    if (!age) horn(c, -2.5, -8, 1, 0.95);
    else if (age === 1) { horn(c, 1, -8.4, 1, 0.95); horn(c, -1, -8.4, -1, 0.95); }
    else { horn(c, 1.6, -9.4, 1, 1.2); horn(c, -1.6, -9.4, -1, 1.2); glow(c, 0, -13, 6, C.siren, 0.8); oval(c, 0, -12.6, 2.9, INK); oval(c, 0, -12.6, 1.9, css(C.siren)); }
    return;
  }
  if (!age) { poly(c, [[-4.6, -13.4], [4.6, -13.4], [4.6, -4.6], [-4.6, -4.6]], HULL, 1.4); c.fillStyle = TRIM; c.fillRect(-4.6, -6.4, 9.2, 1.6); lamp(c, 0, -9.4, 3.2, lit); }
  else if (age === 1) { bar(c, [-5, -8.6], [5, -8.6], 1.8, STEEL[2]); for (const x of [-5.4, 5.4]) lamp(c, x, -9, 3.8, lit); }
  else { lamp(c, 0, -10.4, 5.6, lit); for (const x of [-7, 7]) lamp(c, x, -7, 2.6, lit); }
}
/* Which of those pictures shows a tool (sim/run.js) as it is now. */
export const pictured = t => t.kind === 'light' ? (t.on ? 'light' : 'dark') : t.kind === 'barricade' ? (t.used ? 'barred' : 'barricade') : t.held ? `trap-${t.held}` : t.kind;
