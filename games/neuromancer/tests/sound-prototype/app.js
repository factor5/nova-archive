{
const $ = q => document.querySelector(q), P = player;
const bz = k => k in P.theme.simpleBuzz ? P.theme.simpleBuzz[k] : P.theme.buzz[k];
const THEMES = [network, foundry, neon, glass, biomech, synapse, coolant, plague, hollow, station], byId = Object.fromEntries(THEMES.map(t => [t.id, t]));
const APPROVED = ['network', 'foundry', 'biomech'];
for (const t of THEMES) t.simpleBuzz ??= t.buzz;
/* What the author marked and guessed stays on this device, so a call or a closed page loses nothing. */
const KEY = 'icebreaker-sounds-3', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
const notes = saved.notes || {}; let guesses = saved.guesses || [];
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({notes, guesses})); } catch (e) {} };
let timers = [];
const later = (s, f) => timers.push(setTimeout(f, s * 1000));
const stopAll = () => { timers.forEach(clearTimeout); timers = []; P.hush(); $('#board').classList.remove('dead', 'danger'); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vary = () => .955 + Math.random() * .09;

/* ---- the moments ---- */
const LINE = 1.5;   // seconds the light runs, here
const M = [
  ['The turn', [
    ['turn', 'A tile turns', 'A click, silence, a heavy thunk', () => turnSound()],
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
function turnSound(quiet) {
  const [up, turn, down] = P.theme.turn, r = vary();
  if (!still) P.play('release', {rate: r});
  P.play('lock', {at: still ? 0 : up + turn + down - .02, rate: r});
  if (!quiet) later(still ? 0 : .605, () => P.buzz(bz('lock')));
}
function liveSound(d) {
  P.play('run', {d}); P.buzz(bz('live'));
  later(d + .07, () => { P.play('crack'); P.buzz(bz('crack')); });
}
function lastTen() {
  const bed = P.play('bed', {loop: true, g: 1.2}); let t = 0;
  for (let i = 0; t < 10; i++) { const l = t / 10, n = Math.min(9, Math.floor(l * 10)); later(t, () => { P.play('beat', {n}); P.buzz(bz('beat')(l).map(Math.round)); say(`${Math.ceil(10 - n)} s left`); }); t += 1.05 - .6 * l; }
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
  if (n > joined) { P.play('join', {n: Math.min(5, n)}); P.buzz(bz('join')); }   // several at once make one sound, the fullest
  joined = n;
  if (n === N && !busy) {
    busy = true; say('The line goes live');
    later(.35, () => { $('#row').classList.add('live'); liveSound(LINE); });
    later(.42 + LINE, () => { $('#row').classList.replace('live', 'cracked'); say('Core cracked'); });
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
  if (m) { const k = P.theme.id + ':' + m.dataset.id; if (notes[k]) delete notes[k]; else notes[k] = 1; keep(); marks(); }
  if (g && all[g.dataset.id][3]) { P.wake(); stopAll(); say(all[g.dataset.id][1]); all[g.dataset.id][3](); vib(); }
});
const mixups = () => { const m = {}; for (const [was, said] of guesses) if (was !== said && said) { const k = `${byId[was].name} taken for ${byId[said].name}`; m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]); };
function marks() {
  document.querySelectorAll('.mark').forEach(m => m.setAttribute('aria-pressed', !!notes[P.theme.id + ':' + m.dataset.id]));
  document.querySelectorAll('#themes button').forEach(b => { const n = Object.keys(notes).filter(k => k.startsWith(b.dataset.id + ':')).length; b.querySelector('small').textContent = n ? `${n} not right` : APPROVED.includes(b.dataset.id) ? 'approved' : 'new'; });
  const lines = THEMES.map(t => { const bad = Object.keys(all).filter(id => notes[t.id + ':' + id]).map(id => all[id][1].toLowerCase()); return `${t.name}: ${bad.length ? 'not right: ' + bad.join(', ') : 'nothing marked'}`; });
  const right = guesses.filter(([a, b]) => a === b).length, mix = mixups();
  lines.push(guesses.length ? `Blind test: ${right} of ${guesses.length} right.` + (mix.length ? ' ' + guesses.filter(([a, b]) => b && a !== b).map(([a, b, m]) => `${byId[a].name} taken for ${byId[b].name} (${ASK[m]})`).join(', ') + '.' : '') : 'Blind test: not done');
  const lost = guesses.filter(([, b]) => !b).map(([a, , m]) => `${byId[a].name} (${ASK[m]})`); if (lost.length) lines.push('Could not tell: ' + lost.join(', '));
  $('#verdict').value = lines.join('\n');
}
/* holding locked ICE */
{ const h = $('#go-hold'); let s = null, tm = 0;
  const end = () => { if (!s) return; clearTimeout(tm); s.stop(.06); s = null; P.play('deny'); say('Let go too early'); };
  const down = () => { if (s) return; P.wake(); stopAll(); say('It strains'); s = P.play('strain'); tm = setTimeout(() => { s.stop(.03); s = null; P.play('brk'); P.buzz(bz('brk')); say('The ICE breaks'); vib(); }, 500); };
  h.addEventListener('pointerdown', down); for (const x of ['pointerup', 'pointerleave', 'pointercancel']) h.addEventListener(x, end);
  h.addEventListener('keydown', e => { if (e.key === ' ' && !e.repeat) down(); }); h.addEventListener('keyup', end); h.addEventListener('contextmenu', e => e.preventDefault()); }

/* ---- the blind test: twenty sounds, every theme twice, once with a small moment and once with a big one ---- */
const ASK = {turn: 'a tile turns', join: 'tiles join the line', creep: 'creeping ICE locks a tile', grid: 'a new grid arrives', crack: 'the core cracks', brk: 'locked ICE breaks', arm: 'black ICE arms', burn: 'burned by black ICE'};
const SMALL = ['turn', 'join', 'creep', 'grid'], BIG = ['crack', 'brk', 'arm', 'burn'];
const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let round = null, chosen = neon;
function hear(id, m) { stopAll(); P.set(byId[id]); if (m === 'turn') turnSound(true); else P.play(m, m === 'join' ? {n: 4} : {}); }
function startRound() {
  const deal = pool => { const a = mix([...pool, ...pool, ...mix([...pool])]); return THEMES.map((t, i) => [t.id, a[i]]); };
  const qs = mix([...deal(SMALL), ...deal(BIG)]);
  for (let i = 1; i < qs.length; i++) if (qs[i][0] === qs[i - 1][0]) { const j = (i + 5) % qs.length; [qs[i], qs[j]] = [qs[j], qs[i]]; }
  round = {qs, i: 0, right: 0, said: null}; ask(); hear(...qs[0]);
}
function ask() {
  const [id, m] = round.qs[round.i], open = round.said === null;
  $('#q').textContent = `Sound ${round.i + 1} of ${round.qs.length}: ${ASK[m]}`;
  $('#b-main').textContent = 'Play it again';
  $('#names').hidden = false; $('#b-main').hidden = !open; $('#after').hidden = open;
  document.querySelectorAll('#names button').forEach(b => { b.disabled = !open; b.className = open ? '' : b.dataset.id === id ? 'right' : b.dataset.id === round.said ? 'wrong' : ''; });
  if (open) { $('#told').textContent = `${round.right} right so far`; return; }
  const name = byId[id].name, other = round.said && round.said !== id;
  $('#told').textContent = round.said === id ? `Right, ${name}.` : other ? `It was ${name}, not ${byId[round.said].name}.` : `It was ${name}.`;
  $('#h-was').textContent = 'Hear ' + name; $('#h-said').hidden = !other; if (other) $('#h-said').textContent = 'Hear ' + byId[round.said].name;
  $('#next').textContent = round.i + 1 < round.qs.length ? 'Next sound' : 'See the result';
}
function result() {
  const n = round.right; round = null; stopAll();
  $('#q').textContent = `${n} of 20 right`; $('#names').hidden = true; $('#after').hidden = true; $('#b-main').hidden = false; $('#b-main').textContent = 'Another round';
  const m = mixups(); $('#told').textContent = m.length ? 'Mixed up, all rounds: ' + m.map(([k, c]) => k + (c > 1 ? ` (${c})` : '')).join(', ') + '.' : 'No theme was taken for another.';
}
function idle() { round = null; $('#q').textContent = 'Which theme is it?'; $('#told').textContent = 'Twenty sounds, two from each theme. Close your eyes, listen, then tap a name. There is no vibration here, as it would give the theme away.'; $('#names').hidden = true; $('#after').hidden = true; $('#b-main').hidden = false; $('#b-main').textContent = 'Start'; }
$('#names').innerHTML = THEMES.map(t => `<button data-id="${t.id}">${t.name}</button>`).join('') + '<button data-id="" id="unsure">I can\'t tell</button>';
$('#names').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !round || round.said !== null) return; const [id, m] = round.qs[round.i]; round.said = b.dataset.id; if (round.said === id) round.right++; guesses.push([id, round.said, m]); keep(); marks(); ask(); });
$('#b-main').addEventListener('click', () => { P.wake(); if (round) hear(...round.qs[round.i]); else startRound(); });
$('#h-was').addEventListener('click', () => { P.wake(); hear(...round.qs[round.i]); });
$('#h-said').addEventListener('click', () => { P.wake(); hear(round.said, round.qs[round.i][1]); });
$('#next').addEventListener('click', () => { P.wake(); round.i++; round.said = null; if (round.i >= round.qs.length) { result(); return; } ask(); hear(...round.qs[round.i]); });
let sure = 0; $('#forget').addEventListener('click', () => { if (Date.now() - sure > 4000) { sure = Date.now(); $('#forget').textContent = 'Tap again to clear all'; setTimeout(() => { $('#forget').textContent = 'Clear marks and guesses'; }, 4000); return; } sure = 0; for (const k in notes) delete notes[k]; guesses = []; keep(); $('#forget').textContent = 'Cleared'; marks(); if (!round) idle(); });
/* The blind test wears no theme's colours. */
function view(v) {
  const blind = v === 'blind'; $('#listen').hidden = blind; $('#blind').hidden = !blind;
  document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  if (blind) { stopAll(); document.documentElement.dataset.look = 'blind'; if (round) ask(); else idle(); } else { choose(chosen); warm(); }
}
$('#views').addEventListener('click', e => { const v = e.target.dataset.v; if (v) { P.wake(); view(v); } });
/* ---- themes ---- */
$('#themes').innerHTML = THEMES.map(t => `<button data-id="${t.id}">${t.name}<small></small></button>`).join('');
function choose(t) {
  chosen = t; stopAll(); P.set(t); document.documentElement.dataset.look = t.id; $('#voice').textContent = t.voice;
  document.querySelectorAll('#themes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === t.id));
  $('#row').className = ''; newRow(false); marks(); say('Turn every tile level to join the line.');
}
$('#themes').addEventListener('click', e => { const t = byId[e.target.closest('button')?.dataset.id]; if (t) { choose(t); P.wake(); P.play('start'); P.buzz(bz('start')); vib(); warm(); } });
/* Work the sounds out ahead, a few at a time, so none starts late. */
function warm() {
  if (P.state === 'none') return;   // nothing can be made before the first tap
  const me = P.theme, jobs = [['run', 0, LINE]]; for (const n of Object.keys(me.simple)) if (n !== 'run' && n !== 'spin') for (let i = 0; i < (VARIANTS[n] || 1); i++) jobs.push([n, i]);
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
view('listen'); vib();
window.__proto = {P, all, THEMES, tiles: () => tiles, joined: () => joined, round: () => round, guesses: () => guesses};
}
