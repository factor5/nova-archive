/* PROTOTYPE, throwaway: draws calm.js on the game's own map (scenes/paint.js) with plain canvas and turns taps into its calls. */
import {MAP} from '../../games/deathworld/sim/map.js';
import {paintMap} from '../../games/deathworld/scenes/paint.js';
import {toolPicture} from '../../games/deathworld/scenes/built.js';
import {portrait} from '../../games/deathworld/scenes/creatures.js';
import {startWave, TICK, RULES} from './calm.js';

const $ = q => document.querySelector(q), cv = $('#map'), c = cv.getContext('2d'), TAU = Math.PI * 2;
const BLUE = '#7fe3ff', RED = '#ff4a55', DARK = 'rgba(12,14,10,.8)';
const LANDS = [5, 4, 3, 2];   // the land's look (../tuning.js, LOOKS) after 0, 2, 4 and 6 herds led out; the town stays as it was built
const spots = Object.keys(MAP.nodes).filter(id => !MAP.nodes[id].kind), HERD = [[0, 0], [8, 3], [-7, 4.5], [1, -7.5], [-8, -4], [1, 8.5]];
let w, chosen, fast = false, k = 1, px = 1, lands = [], land = 0, landAt = 0, was = 0, owed = 0, said = '', floats = [], tapped = null, seen = 0;

function grazer() { const g = document.createElement('canvas'), n = Math.ceil(30 * px); g.width = g.height = n; const x = g.getContext('2d'); x.scale(px, px); x.translate(15, 15); return {g, x}; }
let animal;
function paintAnimal() {   // one animal cut out of the game's herd picture: the herd is five of them, so draw only the first
  const {g, x} = grazer();
  x.save(); x.beginPath(); x.rect(-6.6, -3.6, 13.6, 7.6); x.clip(); portrait(x, 'grazers'); x.restore();
  animal = g;
}
function size() {
  const box = $('#stage').getBoundingClientRect(), dpr = Math.min(2.5, devicePixelRatio || 1);
  k = Math.min(box.width / MAP.width, box.height / MAP.height);
  cv.style.width = MAP.width * k + 'px'; cv.style.height = MAP.height * k + 'px';
  const next = Math.min(4, k * dpr);
  if (Math.abs(next - px) < 0.01 && lands.length) return;
  px = next; cv.width = Math.round(MAP.width * px); cv.height = Math.round(MAP.height * px);
  lands = LANDS.map(l => paintMap(MAP, px, l));
  paintAnimal();
}
function reset() {
  w = startWave(MAP); chosen = 0; land = landAt = 0; floats = []; seen = 0; owed = 0; tapped = null;
  said = 'Put your two lamps on junctions. A blue herd stops at a lit lamp and waits there, so you can fetch another one.';
  $('#end').hidden = true;
  show();
}
const arc = (x, y, r, from, to, colour, width) => { c.strokeStyle = colour; c.lineWidth = width; c.beginPath(); c.arc(x, y, r, from, to); c.stroke(); };
const disc = (x, y, r, colour) => { c.fillStyle = colour; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function glow(x, y, r, colour, a) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, colour); g.addColorStop(1, 'rgba(127,227,255,0)'); c.globalAlpha = a; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1; }
function route(legs, colour) {
  if (!legs.length) return;
  const pts = w.ways.trace(legs);
  for (const [wide, f] of [[3.6, DARK], [1.8, colour]]) { c.strokeStyle = f; c.lineWidth = wide; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(p => c.lineTo(p.x, p.y)); c.stroke(); }
}

function person(x, y, t, walking) {   // the newcomer: a cloak and a face in the game's thick outline, a little larger than life
  const bob = walking ? Math.abs(Math.sin(t * 9)) * 1.6 : Math.sin(t * 2) * 0.4;
  disc(x, y + 1, 5.5, 'rgba(10,8,4,.4)');
  c.save(); c.translate(x, y - 7 - bob); c.lineJoin = 'round'; c.strokeStyle = '#1d1209'; c.lineWidth = 1.5;
  c.fillStyle = '#e9f7fb'; c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(7, 0, 7, 9); c.quadraticCurveTo(0, 11.5, -7, 9); c.quadraticCurveTo(-7, 0, 0, -5); c.fill(); c.stroke();
  c.fillStyle = '#4fb6d6'; c.beginPath(); c.moveTo(-1.6, -2); c.lineTo(1.6, -2); c.lineTo(2.4, 10); c.lineTo(-2.4, 10); c.fill();
  c.fillStyle = '#f0c49a'; c.beginPath(); c.arc(0, -7, 4.3, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#3a2a22'; c.beginPath(); c.arc(0, -8.2, 4.4, Math.PI * 0.98, TAU * 1.01); c.fill();
  disc(-1.5, -6.4, 0.7, '#1d1209'); disc(1.5, -6.4, 0.7, '#1d1209');
  c.restore();
}

function herd(h, t) {
  const r = 15, calm = h.mood === 'calm', wish = h.legs[0] && w.ways.trace(h.legs)[1];
  if (wish && Math.hypot(wish.x - h.x, wish.y - h.y) > 0.5) { const a = Math.atan2(wish.y - h.y, wish.x - h.x), d = Math.atan2(Math.sin(a - (h.turn ?? a)), Math.cos(a - (h.turn ?? a))); h.turn = (h.turn ?? a) + d * 0.12; }
  disc(h.x, h.y, r, calm ? 'rgba(127,227,255,.28)' : 'rgba(255,74,85,.32)');
  arc(h.x, h.y, r, 0, TAU, DARK, 3.6);
  arc(h.x, h.y, r, 0, TAU, calm ? 'rgba(127,227,255,.35)' : RED, 1.9);
  const part = calm ? h.trust / RULES.trust : h.calm;
  if (part > 0) arc(h.x, h.y, r, -TAU / 4, -TAU / 4 + part * TAU, BLUE, calm ? 2 : 3);
  for (let i = 0; i < h.count; i++) {
    const [x, y] = HERD[i], beat = t * (calm ? 5 : 11) + i * 2.1, a = h.turn ?? 0, u = x + Math.sin(beat) * 0.7, v = y + Math.cos(beat / 2) * 0.6;
    c.save(); c.translate(h.x + u * Math.cos(a) - v * Math.sin(a), h.y + u * Math.sin(a) + v * Math.cos(a)); c.rotate(a + Math.sin(beat) * 0.08); c.drawImage(animal, -15, -15, 30, 30); c.restore();
  }
  if (h.lamp) { arc(h.x, h.y, r, 0, TAU, '#ffe070', 2.6); label(h.x, h.y - 24, 'waits', '#ffe070', 12); }
  if (calm && !h.follows && !h.lamp) label(h.x, h.y - 23, '?', BLUE, 15);
}
function label(x, y, text, colour, pt = 13) { c.font = `800 ${pt}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(12,14,10,.9)'; c.lineWidth = 4; c.strokeText(text, x, y); c.fillStyle = colour; c.fillText(text, x, y); }

function draw(now) {
  const t = now / 1000, g = w.guide, town = MAP.town;
  c.setTransform(px, 0, 0, px, 0, 0);
  const i = Math.min(LANDS.length - 1, Math.floor(land)), f = land - i;
  c.drawImage(lands[i], 0, 0, MAP.width, MAP.height);
  if (f > 0) { c.globalAlpha = f; c.drawImage(lands[i + 1], 0, 0, MAP.width, MAP.height); c.globalAlpha = 1; }
  // the houses that believe: blue lights round the town, one part for each herd led out
  if (w.out) glow(town.x, town.y, 60 + 34 * w.out / w.total, 'rgba(127,227,255,.9)', 0.25 + 0.45 * w.out / w.total);
  for (let n = 0; n < w.total * 2; n++) { const a = n / w.total / 2 * TAU - TAU / 4, on = n < w.out * 2, x = town.x + Math.cos(a) * 33, y = town.y + Math.sin(a) * 28; if (on) glow(x, y, 9, BLUE, 0.9); disc(x, y, 2.6, '#1d1209'); disc(x, y, 1.8, on ? '#d8f8ff' : '#5a3a3a'); }
  // where a tap may send the newcomer
  for (const id of [...spots, ...w.exits]) if (w.going || !w.exits.includes(id)) { const n = MAP.nodes[id], x = Math.max(12, Math.min(348, n.x)); c.setLineDash([4, 3]); arc(x, n.y, 11, 0, TAU, w.guide.to === id ? '#fff' : 'rgba(255,255,255,.55)', w.guide.to === id ? 2.6 : 1.5); c.setLineDash([]); }
  for (const l of w.lamps) if (l.at) { const n = MAP.nodes[l.at]; if (l.on) { const s = c.createRadialGradient(n.x, n.y, 0, n.x, n.y, RULES.lamp); s.addColorStop(0, 'rgba(255,224,112,.4)'); s.addColorStop(1, 'rgba(255,224,112,.05)'); c.fillStyle = s; c.beginPath(); c.arc(n.x, n.y, RULES.lamp, 0, TAU); c.fill(); arc(n.x, n.y, RULES.lamp, 0, TAU, 'rgba(255,224,112,.5)', 1); } }
  // the calm that goes out from the newcomer
  glow(g.x, g.y, RULES.near, 'rgba(127,227,255,.75)', 0.45);
  const beat = (t * 0.6) % 1; arc(g.x, g.y, RULES.near, 0, TAU, 'rgba(127,227,255,.6)', 1.2); arc(g.x, g.y, RULES.near * beat, 0, TAU, `rgba(200,245,255,${0.6 * (1 - beat)})`, 1.6);
  for (const h of w.herds) if (h.mood === 'angry') route(h.legs, RED);
  route(g.legs, '#ffffff');
  for (const l of w.lamps) if (l.at) { const n = MAP.nodes[l.at]; c.save(); c.translate(n.x, n.y); toolPicture(c, l.on ? 'light' : 'dark', 2); c.restore(); }
  for (const h of w.herds) herd(h, t);
  person(g.x, g.y, t, g.legs.length > 0);
  // what comes next, and from where
  for (const from of ['north', 'east', 'west']) {
    const next = w.waiting.find(h => h.from === from); if (!next) continue;
    const n = MAP.nodes[from], left = next.at - w.t, soon = w.going && left < 5, x = {north: 122, east: 334, west: 28}[from], y = n.y + {north: 14, east: 22, west: -22}[from];
    c.globalAlpha = soon ? 0.6 + 0.4 * Math.sin(t * 9) : 1; label(x, y, w.going ? `${next.count} in ${Math.max(0, Math.ceil(left))}` : `${next.count}`, soon ? '#ffb27a' : '#f6ead4', 12); c.globalAlpha = 1;
  }
  for (const m of floats) { const age = t - m.t; label(m.x, m.y - 18 - age * 10, m.text, m.colour, 15); }
  floats = floats.filter(m => t - m.t < 2);
}

const SAYS = {waits: () => ['', BLUE, 'A herd waits at the lamp and stays calm there. Come back and switch the lamp off: then it follows you again.'], calm: h => ['Calm', BLUE, `A herd of ${h.count} has calmed down. It follows while you stay near.`], out: h => ['Free!', BLUE, 'The herd is free, and more houses believe.'],
  town: h => [`-${h.took}`, RED, `An angry herd ran through the open gate: ${h.took} people hurt.`], left: () => ['!', RED, 'A herd was alone too long and is angry again.'], scared: () => ['!', RED, 'An angry herd came too close and scared a calm one.']};
function news(now) {
  for (; seen < w.news.length; seen++) { const n = w.news[seen], [text, colour, line] = SAYS[n.what](n); floats.push({x: Math.max(24, Math.min(336, n.x)), y: Math.max(34, n.y), text, colour, t: now / 1000}); said = line; show(); }
}
function show() {
  $('#people').textContent = w.people; $('#out').textContent = `${w.out} of ${w.total}`;
  $('#say').textContent = said;
  w.lamps.forEach((l, i) => { const b = $(`#lamp${i}`); b.querySelector('span').textContent = !l.at ? (chosen === i && !w.going ? 'Tap a junction' : 'Not placed') : l.on ? (w.going ? (n => n ? `${n} waiting (tap: off)` : 'On (tap: off)')(w.herds.filter(h => h.lamp === l.at).length) : 'Placed') : 'Off (tap: on)'; b.toggleAttribute('data-chosen', !w.going && chosen === i); b.disabled = w.going && !l.at; const p = b.querySelector('canvas'), x = p.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 72, 72); x.translate(36, 36); x.scale(2.25, 2.25); toolPicture(x, l.on ? 'light' : 'dark', 2); });
  $('#go').classList.toggle('big', !w.going); $('#go').textContent = w.going ? 'Start again' : 'Start wave 13';
}
function end() {
  const lost = RULES.people - w.people;
  $('#end h2').textContent = w.out === w.total ? 'Everyone believes' : w.people ? 'The wave is over' : 'Everyone is hurt';
  $('#end p').textContent = `${w.out} of ${w.total} herds led out. ${lost ? `${lost} of ${RULES.people} people hurt.` : 'Nobody was hurt.'}`;
  $('#end').hidden = false;
}

$('#stage').addEventListener('pointerdown', e => {   // the whole stage: the ways out lie on the map's edge
  if (e.target.closest('#end')) return;
  const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / k, y = (e.clientY - b.top) / k, may = w.going ? [...spots, ...w.exits] : spots;
  const id = may.map(id => [id, Math.hypot(MAP.nodes[id].x - x, MAP.nodes[id].y - y)]).sort((a, b) => a[1] - b[1])[0];
  if (!id || id[1] > 44 || w.over) return;
  if (w.going) w.go(id[0]);
  else {
    const there = w.lamps.findIndex(l => l.at === id[0]);
    if (there >= 0) chosen = there;
    else { w.lamps[chosen].at = id[0]; const free = w.lamps.findIndex(l => !l.at); if (free >= 0) chosen = free; }
  }
  show();
});
[0, 1].forEach(i => $(`#lamp${i}`).addEventListener('click', () => { const l = w.lamps[i]; if (w.going) l.on = !l.on; else chosen = i; show(); }));
$('#go').addEventListener('click', () => { if (w.going) return reset(); w.going = true; said = 'Tap a junction: the newcomer walks there. Red herds calm down near them.'; show(); });
$('#again').addEventListener('click', reset);
const quick = on => { fast = on; $('#fast').setAttribute('aria-pressed', on); };
$('#fast').addEventListener('pointerdown', () => quick(true)); for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, () => quick(false));
$('#fast').addEventListener('contextmenu', e => e.preventDefault());
new ResizeObserver(size).observe($('#stage'));

function frame(now) {
  const dt = Math.min(0.1, (now - was) / 1000); was = now;
  if (w.going && !w.over) for (owed += dt * (fast ? 2 : 1); owed >= TICK; owed -= TICK) w.step();
  landAt = Math.min(LANDS.length - 1, w.out / 2); land += Math.max(-1, Math.min(1, (landAt - land) * 4)) * dt * 0.6; if (Math.abs(landAt - land) < 0.01) land = landAt;
  news(now); draw(now);
  if (w.over && $('#end').hidden) end();
  requestAnimationFrame(frame);
}
size(); reset(); requestAnimationFrame(frame);
window.__wave = () => w;
