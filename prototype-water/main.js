/* PROTOTYPE, throwaway: the switcher round the real game (README 10.14). The looks are in look.js. */
import {open} from '../games/engine/shell.js';
import G from '../games/dune/game.json';
import {P} from './look.js';

const $ = q => document.querySelector(q), q = new URLSearchParams(location.search);
const STYLES = {0: "Today's look", A: 'A: clean and smooth', B: 'B: worn and dusty'}, SK = ['0', 'A', 'B'];
// a level for each light; the storm stands still, far off or close
const SCENES = {night: ['Night', 7, -20], day: ['Day', 3, -20], storm: ['Night storm', 8, 215], daystorm: ['Day storm', 3, 215]};
const OPTS = {ring: 'Ring on rock', slow: 'Slow motion', still: 'Less motion'};
const MOMENTS = {reset: 'Put back', pour: 'Pour', dry: 'Dry out', worm: 'Worm in water'}, MORE = {plant: 'Plant', end: 'Runs out', eat: 'Worm eats it', bury: 'Storm takes'};
P.style = STYLES[q.get('variant')] ? q.get('variant') : 'A';
P.ring = q.get('ring') === '1';
let scene = SCENES[q.get('scene')] ? q.get('scene') : 'night', still = false;
const H = () => globalThis.__P;

/* Nobody dies: what would have taken you is sent away. */
globalThis.__spare = (s, by) => {
  s = structuredClone(s);
  if (by === 'storm') s.player.y = Math.min(s.h - 30, s.storm + 60); else far(s);
  return s;
};
function far(s) { s.worms.forEach((w, i) => Object.assign(w, {x: (i % 2 === 0) === (s.player.x < s.w / 2) ? s.w - 5 : 5, y: s.h - 8, dive: 'up', diveT: 9, state: 'roam', search: 0, stuck: 0, tx: s.w / 2, ty: s.h * 0.92, speed: 20})); }
/* The flask on the sand and the device on its rock, both close to the player. */
function lay(s) {
  const y = s.storm > 0 ? Math.min(s.h - 140, s.storm + 90) : s.h * 0.45, o = s.rocks[0];
  s.flask = {x: s.w * 0.27, y}; s.device = {x: o.x - 4, y: o.y - 5};
  s.carried = s.carriedDevice = false; s.puddle = s.beacon = null;
  s.player.x = s.w * 0.48; s.player.y = Math.min(s.h - 60, y + 75); s.ride = null;
}
function setScene(k) {
  scene = k;
  const {S, area} = H(), [, level, storm] = SCENES[k], s = S.newRun(4242 + level, area(), {difficulty: 'easy', level});
  s.tuning.stormSpeed = s.tuning.stormPush = 0; s.storm = storm; s.tuning.stormStart = Math.max(-20, storm);
  const y = storm > 0 ? Math.min(s.h - 140, storm + 90) : s.h * 0.45;
  s.rocks = [{x: s.w * 0.72, y, r: 32}];
  s.spice = s.spice.filter(p => p.y > storm + 20 && Math.hypot(p.x - s.w * 0.72, p.y - y) > 45);
  lay(s); far(s); H().set(s); H().tell({type: 'levelStarted', level, by: 'tap'});
}
function moment(k) {
  const {S, send, set} = H(); let s = structuredClone(H().get());
  if (s.mode !== 'play') return;
  const sand = () => { s.ride = null; if (S.onRock(s)) { s.player.x = s.w * 0.4; s.player.y = Math.min(s.h - 60, s.player.y + 60); } };
  const act = type => { sand(); far(s); s.carried = s.carried || type === 'pour'; s.carriedDevice = s.carriedDevice || type === 'plant'; if (type === 'pour') { s.puddle = null; s.flask = null; } else { s.beacon = null; s.device = null; } set(s); if (S.canDo(s, {type})) send({type}); s = structuredClone(H().get()); };
  const aside = p => { s.player.x = p.x > s.w / 2 ? p.x - 75 : p.x + 75; s.player.y = Math.min(s.h - 40, p.y + 45); };
  const near = (p, d) => { const w = s.worms[0], a = -0.5; Object.assign(w, {x: p.x - Math.cos(a) * d, y: p.y - Math.sin(a) * d, dir: a, dive: 'up', diveT: 20, stuck: 0, state: 'roam', search: 0, tx: p.x, ty: p.y, speed: 45}); };
  if (k === 'reset') { lay(s); far(s); }
  if (k === 'pour') { act(k); return; }
  if (k === 'plant') { act(k); aside(s.beacon); }
  if (k === 'dry') { if (!s.puddle) act('pour'); aside(s.puddle); s.puddle.t = 4; }
  if (k === 'worm') { if (!s.puddle) act('pour'); aside(s.puddle); near(s.puddle, 60); }
  if (k === 'end') { if (!s.beacon) act('plant'); far(s); aside(s.beacon); s.beacon.t = 2.5; }
  if (k === 'eat') { if (!s.beacon) act('plant'); aside(s.beacon); near(s.beacon, 60); }
  if (k === 'bury') { if (s.storm < 100) { setScene(scene === 'day' ? 'daystorm' : 'storm'); s = structuredClone(H().get()); } else if (!s.flask || !s.device) lay(s); s.flask.y = s.device.y = s.storm + 4; set(s); setTimeout(() => { const n = structuredClone(H().get()); n.storm += 6; H().set(n); setTimeout(() => { const m = structuredClone(H().get()); m.storm -= 6; H().set(m); }, 400); }, 700); return; }
  set(s);
}
function show() {
  const row = (id, all, on) => { $(id).innerHTML = Object.entries(all).map(([k, v]) => `<button data-k="${k}" aria-pressed="${on(k)}">${Array.isArray(v) ? v[0] : v}</button>`).join(''); };
  $('#pv').textContent = STYLES[P.style];
  row('#ps', SCENES, k => k === scene); row('#po', OPTS, k => k === 'still' ? still : P[k]); row('#pm', MOMENTS, () => false); row('#pn', MORE, () => false);
  globalThis.__slow = P.slow ? 0.25 : 1; H().view.reducedMotion = still;
  try { history.replaceState(null, '', `?variant=${P.style}&scene=${scene}&ring=${P.ring ? 1 : 0}`); } catch (e) { /* a sandboxed frame */ }
}
const turn = d => { P.style = SK[(SK.indexOf(P.style) + d + 3) % 3]; show(); };
const live = () => { if ($('#gameRoot').dataset.phase === 'paused') $('[data-g=resume]')?.click(); };
document.addEventListener('click', e => {
  const b = e.target.closest('#proto button,#more'); if (!b) return;
  live();
  const k = b.dataset.k, row = b.parentNode.id;
  if (b.id === 'pl') turn(-1); else if (b.id === 'pr' || b.id === 'pv') turn(1);
  else if (b.id === 'px') document.body.classList.add('bare'); else if (b.id === 'more') document.body.classList.remove('bare');
  else if (row === 'ps') setScene(k); else if (row === 'po') { if (k === 'still') still = !still; else P[k] = !P[k]; } else moment(k);
  show();
});
await open(G, {best: () => 203, saveBest: () => false, back() {}, prefs: {sound: false, vibrate: false}, savePrefs() {}, settings: {}, saveSettings() {}});
$('[data-g=go]').click(); setScene(scene); show();
