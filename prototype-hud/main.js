/* PROTOTYPE, throwaway: the switcher round the real game. Styles and meters are in games/dune/prototype-hud.js. */
import {open} from '../games/engine/shell.js';
import G from '../games/dune/game.json';
import {P} from '../games/dune/prototype-hud.js';
import {C as LOOK} from '../games/dune/tuning.js';

const $ = q => document.querySelector(q), q = new URLSearchParams(location.search);
const STYLES = {0: "Today's HUD", B: 'B, as in round 1', C: 'B, round 2'}, SK = ['0', 'B', 'C'];
const ICONS = {rider: 'Rider', hooks: 'Hooks', rearing: 'Worm', saddle: 'Saddle'}, MORE = {small: 'Smaller', labels: 'Labels'};
// a level for each light; the storm stands still, far off or over the HUD
const SCENES = {day: ['Day', 1, -20], night: ['Night', 6, -20], storm: ['Storm', 3, 210], late: ['Night storm', 10, 210]};
const MOMENTS = {loud: 'Loud', left: 'One left', best: 'New best', rock: 'On rock', ride: 'Ride'};
P.style = STYLES[q.get('variant')] ? q.get('variant') : 'C';
if (ICONS[q.get('icon')]) P.icon = q.get('icon');
if (q.get('small')) P.size = 19;
let scene = SCENES[q.get('scene')] ? q.get('scene') : 'day';
P.loud = false;

/* Nobody dies: what would have taken you is sent away. */
globalThis.__spare = (s, by) => {
  s = structuredClone(s);
  if (by === 'storm') s.player.y = Math.min(s.h - 30, s.storm + 60);
  else for (const w of s.worms) if (Math.hypot(w.x - s.player.x, w.y - s.player.y) < 90) Object.assign(w, {x: s.player.x < s.w / 2 ? s.w : 0, y: s.h * 0.9, state: 'roam', search: 0, tx: s.w / 2, ty: s.h * 0.8});
  return s;
};
function setScene(k) {
  scene = k; P.loud = false;
  const H = globalThis.__P, [, level, storm] = SCENES[k], s = H.S.newRun(4242 + level, H.area(), {difficulty: 'easy', level});
  s.tuning.stormSpeed = 0; s.tuning.stormPush = 0; s.storm = storm; s.tuning.stormStart = Math.max(-20, storm);
  s.carried = true; s.carriedDevice = true; s.flask = s.device = null;
  s.levelSpice = level === 1 ? 5 : 11 % H.S.target(s); s.score = 57;
  if (storm > 0) { s.player.y = s.h * 0.72; s.spice = s.spice.filter(p => p.y > storm + 20); }
  $('#gScore').textContent = 57;
  H.set(s); H.tell({type: 'levelStarted', level, by: 'tap'});
}
function moment(k) {
  const H = globalThis.__P, s = structuredClone(H.get());
  if (s.mode !== 'play') return;
  if (k === 'loud') { P.loud = !P.loud; return; }
  if (k === 'left') s.levelSpice = H.S.target(s) - (H.S.target(s) - s.levelSpice === 1 ? 4 : 1);
  if (k === 'best') P.bestAt = performance.now();
  if (k === 'rock') { const o = s.rocks[0]; if (H.S.onRock(s)) { s.player.x = Math.min(s.w - 20, o.x + o.r + 30); } else if (o) { s.player.x = o.x; s.player.y = o.y; } s.ride = null; }
  if (k === 'ride' && !s.ride) {
    P.loud = false; s.noise = 0;
    if (H.S.onRock(s)) { s.player.x = s.w / 2; s.player.y = Math.max(s.storm + 80, s.h * 0.6); }
    const w = s.worms[0]; Object.assign(w, {x: Math.min(s.w - 20, s.player.x + 34), y: s.player.y - 14, dive: 'up', diveT: 20, stuck: 8, state: 'roam', search: 0});
  }
  H.set(s);
}
function show() {
  const row = (id, all, on) => { $(id).innerHTML = Object.entries(all).map(([k, v]) => `<button data-k="${k}" aria-pressed="${on(k)}"${id === '#pm' && P.style !== 'C' ? ' disabled' : ''}>${Array.isArray(v) ? v[0] : v}</button>`).join(''); };
  $('#pv').textContent = STYLES[P.style];
  LOOK.btnR = P.style === 'C' ? P.size : 28;
  row('#pm', {...ICONS, ...MORE}, k => k === P.icon || (k === 'small' && P.size === 19) || (k === 'labels' && P.labels)); row('#ps', SCENES, k => k === scene); row('#pe', MOMENTS, k => k === 'loud' && P.loud);
  try { history.replaceState(null, '', `?variant=${P.style}&icon=${P.icon}&scene=${scene}`); } catch (e) { /* a sandboxed frame */ }
}
const turn = d => { P.style = SK[(SK.indexOf(P.style) + d + 3) % 3]; show(); };
const live = () => { if ($('#gameRoot').dataset.phase === 'paused') $('[data-g=resume]')?.click(); };
document.addEventListener('click', e => {
  const b = e.target.closest('#proto button,#more'); if (!b) return;
  live();
  const k = b.dataset.k, row = b.parentNode.id;
  if (b.id === 'pl') turn(-1); else if (b.id === 'pr' || b.id === 'pv') turn(1);
  else if (b.id === 'px') document.body.classList.add('bare'); else if (b.id === 'more') document.body.classList.remove('bare');
  else if (row === 'pm') { if (k === 'small') P.size = P.size === 19 ? 23 : 19; else if (k === 'labels') P.labels = !P.labels; else { P.icon = k; if (!globalThis.__P.view.buttons().some(b => b.id === 'ride')) moment('ride'); } } else if (row === 'ps') setScene(k); else moment(k);
  show();
});
await open(G, {best: () => 203, saveBest: () => false, back() {}, prefs: {sound: false, vibrate: false}, savePrefs() {}, settings: {}, saveSettings() {}});
$('[data-g=go]').click(); setScene(scene); show();
