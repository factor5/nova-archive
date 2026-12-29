{
const $ = q => document.querySelector(q), real = player;
/* What is being tried: the turn (a, b, c or first) and all the other sounds (simple or first). */
const pick = {turn: 'c', rest: 'simple'}, TURN = {a: 'Click, whirr, thunk', b: 'Thunk only', c: 'Click, thunk', first: 'First version'}, REST = {simple: 'Simple', first: 'First version'};
const isTurn = n => n === 'release' || n === 'spin' || n === 'lock', simple = n => pick[isTurn(n) ? 'turn' : 'rest'] !== 'first';
const P = Object.create(real, {play: {value: (n, o = {}) => real.play(n, {...o, simple: simple(n)})}, theme: {get: () => real.theme}, state: {get: () => real.state}, refused: {get: () => real.refused}, buzzOn: {get: () => real.buzzOn, set: v => { real.buzzOn = v; }}});
const bz = k => pick.rest === 'simple' && k in real.theme.simpleBuzz ? real.theme.simpleBuzz[k] : real.theme.buzz[k];
const THEMES = [network, foundry, biomech];
let token = 0, timers = [], notes = {};
const later = (s, f) => timers.push(setTimeout(f, s * 1000));
const stopAll = () => { token++; timers.forEach(clearTimeout); timers = []; P.hush(); $('#board').classList.remove('dead', 'danger'); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vary = () => .955 + Math.random() * .09;

/* ---- the moments ---- */
const LINE = 1.5;   // seconds the light runs, here
const M = [
  ['The turn', [
    ['turn', 'A tile turns', 'Release, turning, heavy lock', () => turnSound()],
    ['join', 'Tiles join the line', 'Six joins, each fuller and heavier', () => { for (let i = 0; i < 6; i++) later(i * .75, () => { P.play('join', {n: i}); P.buzz(bz('join')); }); }],
    ['deny', 'Refused', 'A short dead knock', () => P.play('deny')],
  ]],
  ['The core', [
    ['crack', 'Light runs, core cracks', 'Builds up, a breath of silence, release', () => liveSound(LINE)],
    ['grid', 'A new grid arrives', '', () => P.play('grid')],
  ]],
  ['ICE', [
    ['hold', 'Hold to break locked ICE', 'Keep pressing for half a second', null],
    ['creep', 'Creeping ICE locks a tile', '', () => { P.play('creep'); P.buzz(bz('creep')); }],
    ['arm', 'Black ICE arms', 'A rising growl over the low threat', () => { const b = P.play('bed', {loop: true}); P.play('arm'); P.buzz(bz('arm')); later(1.5, () => b.stop(.5)); }],
  ]],
  ['The end', [
    ['ten', 'The last 10 seconds', 'Faster and heavier, then the poison wins', () => lastTen()],
    ['dead', 'Out of time', 'The heart stumbles and stops', () => dead()],
    ['burn', 'Burned by black ICE', 'Violent, then cut to silence', () => burn()],
  ]],
  ['Menus', [
    ['start', 'Start', '', () => { P.play('start'); P.buzz(bz('start')); }],
    ['pause', 'Pause and resume', '', () => { P.play('pause'); later(1.1, () => P.play('resume')); }],
    ['click', 'Button', '', () => P.play('click')],
    ['best', 'You pass your best score', 'During the run', () => { P.play('best'); P.buzz(bz('best')); }],
    ['newbest', 'New best score', 'On the game-over screen', () => { P.play('newbest'); P.buzz(bz('best')); }],
  ]],
];
function turnSound() {
  const [up, turn, down] = P.theme.turn, r = vary();
  if (!still && pick.turn !== 'b') P.play('release', {rate: r});
  if (!still && (pick.turn === 'a' || pick.turn === 'first')) P.play('spin', {at: up, rate: .3 / turn * r});
  P.play('lock', {at: still ? 0 : up + turn + down - .02, rate: r});
  later(still ? 0 : .605, () => P.buzz(bz('lock')));
}
function liveSound(d) {
  P.play('run', {d}); P.buzz(bz('live'));
  later(d + .07, () => { P.play('crack'); P.buzz(bz('crack')); });
}
function lastTen() {
  const bed = P.play('bed', {loop: true, g: 1.2}); let t = 0;
  for (let i = 0; t < 10; i++) { const l = t / 10, n = Math.min(9, Math.floor(l * 10)); later(t, () => { P.play('beat', {n}); P.buzz(P.theme.buzz.beat(l).map(Math.round)); say(`${Math.ceil(10 - n)} s left`); }); t += 1.05 - .6 * l; }
  $('#board').classList.add('danger');
  later(10, () => { bed.stop(.3); say('Out of time'); dead(); });
}
function dead() { $('#board').classList.remove('danger'); P.play('dead'); P.buzz(bz('dead')); $('#board').classList.add('dead'); later(5.4, () => $('#board').classList.remove('dead')); }
function burn() { P.play('burn'); P.buzz(bz('burn')); later(1.36, () => { P.hush(); $('#board').classList.add('dead'); }); later(2.8, () => $('#board').classList.remove('dead')); }

/* ---- a row of tiles to play ---- */
const N = 5; let tiles = [], joined = 0, busy = false;
const say = s => { $('#say').textContent = s; };
function newRow(sound) {
  busy = false; joined = 0;
  tiles = Array.from({length: N}, (_, i) => ({q: i === 2 && Math.random() < .4 ? 0 : 1, moving: 0}));
  $('#row').innerHTML = tiles.map((t, i) => `<button class="tile" data-i="${i}" aria-label="Tile ${i + 1}"><span class="plate" style="transform:rotate(${t.q * 90}deg)"><i></i></span></button>`).join('');
  if (sound) { P.play('grid'); say('A new grid arrives. Turn every tile level.'); }
  light();
}
const level_ = t => t.q % 2 === 0 && !t.moving;
function light() {
  let n = 0; while (n < N && level_(tiles[n])) n++;
  document.querySelectorAll('.tile').forEach((e, i) => e.classList.toggle('lit', i < n));
  return n;
}
function check() {
  const n = light();
  for (let i = pick.rest === 'simple' ? Math.max(joined, n - 1) : joined; i < n; i++) later(pick.rest === 'simple' ? 0 : (i - joined) * .11, () => { P.play('join', {n: Math.min(5, i + 1)}); P.buzz(bz('join')); });
  const gained = n - joined; joined = n;
  if (n === N && !busy) {
    busy = true; say('The line goes live');
    later(.35 + gained * .11, () => { $('#row').classList.add('live'); liveSound(LINE); });
    later(.42 + gained * .11 + LINE, () => { $('#row').classList.replace('live', 'cracked'); say('Core cracked'); });
    later(4.4 + LINE, () => { $('#row').classList.remove('cracked'); newRow(true); });
  }
}
$('#row').addEventListener('pointerdown', e => {
  const b = e.target.closest('.tile'); if (!b) return; P.wake();
  if (busy) { P.play('deny'); return; }
  turnTile(+b.dataset.i);
});
$('#row').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !busy && e.target.dataset.i) { e.preventDefault(); P.wake(); turnTile(+e.target.dataset.i); } });
function turnTile(i) {
  const t = tiles[i], el = document.querySelectorAll('.plate')[i], [up, turn] = P.theme.turn, a = t.q * 90;
  t.q++; t.moving++; joined = Math.min(joined, light()); turnSound();
  const row = tiles, done = () => { t.moving--; el.style.transform = `rotate(${t.q * 90}deg)`; if (row === tiles) check(); };
  if (still) { done(); return; }
  const T = .625;
  el.animate([{transform: `rotate(${a}deg) scale(1)`}, {transform: `rotate(${a}deg) scale(1.13)`, offset: up / T}, {transform: `rotate(${a + 90}deg) scale(1.13)`, offset: (up + turn) / T, easing: 'ease-in'}, {transform: `rotate(${a + 90}deg) scale(1)`}], {duration: T * 1000}).onfinish = done;
}

/* ---- the list, with a mark for what is wrong ---- */
$('#list').innerHTML = M.map(([h, xs]) => `<h2>${h}</h2><ul>${xs.map(([id, name, what]) => `<li><button class="go" id="go-${id}" data-id="${id}"><b>${name}</b>${what ? `<small>${what}</small>` : ''}</button><button class="mark" data-id="${id}" aria-pressed="false" aria-label="Mark ${name} as not right">Not right</button></li>`).join('')}</ul>`).join('');
const all = Object.fromEntries(M.flatMap(([, xs]) => xs).map(x => [x[0], x]));
$('#list').addEventListener('click', e => {
  const g = e.target.closest('.go'), m = e.target.closest('.mark');
  if (m) { const k = keyOf(P.theme.id, m.dataset.id); notes[k] = !notes[k]; marks(); }
  if (g && all[g.dataset.id][3]) { P.wake(); stopAll(); say(all[g.dataset.id][1]); all[g.dataset.id][3](); vib(); }
});
/* A mark belongs to the theme, the sound and the version it was heard in. */
function keyOf(theme, id) { return [theme, id, id === 'turn' ? pick.turn : pick.rest].join(':'); }
function marks() {
  document.querySelectorAll('.mark').forEach(m => m.setAttribute('aria-pressed', !!notes[keyOf(P.theme.id, m.dataset.id)]));
  const picked = `Turn: ${TURN[pick.turn]}. Other sounds: ${REST[pick.rest]}.`;
  $('#verdict').value = picked + '\n' + THEMES.map(t => { const bad = Object.keys(all).filter(id => notes[keyOf(t.id, id)]).map(id => all[id][1].toLowerCase()); return `${t.name}: ${bad.length ? 'not right: ' + bad.join(', ') : 'nothing marked'}`; }).join('\n');
}
/* holding locked ICE */
{ const h = $('#go-hold'); let s = null, tm = 0;
  const end = () => { if (!s) return; clearTimeout(tm); s.stop(.06); s = null; P.play('deny'); say('Let go too early'); };
  const down = () => { if (s) return; P.wake(); stopAll(); say('It strains'); s = P.play('strain'); tm = setTimeout(() => { s.stop(.03); s = null; P.play('brk'); P.buzz(bz('brk')); say('The ICE breaks'); vib(); }, 500); };
  h.addEventListener('pointerdown', down); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) h.addEventListener(x, end);
  h.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat) down(); }); h.addEventListener('keyup', end); h.addEventListener('contextmenu', e => e.preventDefault()); }

for (const [k, names] of [['turn', TURN], ['rest', REST]]) {
  const box = $('#pick-' + k), show = () => box.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick[k]));
  box.innerHTML = Object.entries(names).map(([v, n]) => `<button data-v="${v}">${n}</button>`).join(''); show();
  box.addEventListener('click', e => { const v = e.target.dataset.v; if (!v) return; P.wake(); stopAll(); pick[k] = v; show(); marks(); if (k === 'turn') turnSound(); else liveSound(LINE); });
}
/* ---- themes ---- */
$('#themes').innerHTML = THEMES.map(t => `<button data-id="${t.id}">${t.name}</button>`).join('');
function choose(t) {
  stopAll(); P.set(t); document.documentElement.dataset.look = t.id; $('#voice').textContent = t.voice;
  document.querySelectorAll('#themes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === t.id));
  $('#row').className = ''; newRow(false); marks(); say('Turn every tile level to join the line.');
}
$('#themes').addEventListener('click', e => { const t = THEMES.find(t => t.id === e.target.dataset.id); if (t) { choose(t); P.wake(); P.play('start'); P.buzz(bz('start')); vib(); warm(); } });
/* Work the sounds out ahead, a few at a time, so none starts late. */
function warm() {
  const me = P.theme, jobs = [['run', 0, LINE, true], ['run', 0, LINE]]; for (const s of [true, false]) for (const n of Object.keys(me.make)) if (n !== 'run') for (let i = 0; i < (VARIANTS[n] || 1); i++) jobs.push([n, i, undefined, s]);
  const next = () => { if (P.theme !== me || !jobs.length) return; P.get(...jobs.shift()); setTimeout(next, 0); }; next();
}
document.addEventListener('pointerdown', () => { P.wake(); warm(); }, {once: true, capture: true});
$('#stop').addEventListener('click', () => { stopAll(); $('#row').className = ''; newRow(false); say('Stopped'); });
$('#buzz').addEventListener('click', () => { P.buzzOn = !P.buzzOn; $('#buzz').setAttribute('aria-pressed', P.buzzOn); if (P.buzzOn) P.buzz(60); vib(); });
function vib() { $('#vib').textContent = !navigator.vibrate ? 'This device or browser cannot vibrate from a web page (iPhones never do).' : P.refused ? 'The browser refused to vibrate here. Open the page directly in Chrome.' : ''; }
$('#copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#verdict').value); $('#copy').textContent = 'Copied'; } catch (e) { $('#verdict').select(); $('#copy').textContent = 'Select and copy the text'; } });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll(); });
const trouble = s => { $('#trouble').textContent = s; };
addEventListener('error', e => trouble('Sound error: ' + e.message));
document.addEventListener('click', () => setTimeout(() => { if (!$('#trouble').textContent.startsWith('Sound error')) trouble(P.state === 'running' ? '' : `The browser has not started the sound yet (${P.state}). Tap once more.`); }, 700));
choose(network); vib();
window.__proto = {P, pick, all, tiles: () => tiles, joined: () => joined};
}
