/* PROTOTYPE, throwaway, never merged (branch prototype/doomsday-report-list). Improvement idea 24: one report list in place of
   the Report and Actions tabs. Question: how does a line show its actions (A1 a row that expands, A2 small action icons on the
   line), and what shape is a line (S1 today's groups with an icon, S2 one row per household with its people as icons, S3 icons
   only)? Variants behind ?variant= (now, A1-S1, A2-S1, A1-S2, A2-S2, A1-S3, A2-S3). Decided already (round 1): work orders as a
   section at the top, open at dawn and folded in the day; a map tap pins the chosen place as an open row under them.
   Runs the real simulation from a fixed seed (?seed=37&day=4 by default); the map is a stand-in, not the Phaser map. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {createPanel} from './panel.js';

const VARIANTS = ['A2-S2', 'A2-S3', 'A2-S1', 'A1-S1', 'A1-S2', 'A1-S3', 'now'];   // the author's favourites first (2026-12-17)
const NAMES = {now: 'today: two tabs', A1: 'expanding row', A2: 'icons on the line', S1: 'groups + icons', S2: 'household rows', S3: 'icons only'};
let q;
try { q = new URLSearchParams(location.search); } catch (e) { q = new URLSearchParams(''); }   // a file viewer may give no usable address
let variant = VARIANTS.includes(q.get('variant')) ? q.get('variant') : 'A2-S2';
const seed = +(q.get('seed') || 37), days = +(q.get('day') || 4) - 1;

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------------------------------------------------------- the run: real simulation, scripted to the chosen dawn */
let s = S.newRun(seed);
const answerCards = () => {
  while (s.cards.length) {
    const c = s.cards[0];
    s = S.step(s, {type: 'answer', card: c, choice: S.CARDS[c].find(x => S.canDo(s, {type: 'answer', card: c, choice: x}))}).state;
  }
};
for (let d = 0; d < days; d++) {
  answerCards();
  s = S.step(s, {type: 'startDay'}).state;
  s = S.step(s, {type: 'endDay'}).state;
}
const ui = {phase: s.cards.length ? 'dawn' : 'dawn', tab: 'report', sel: null, open: [], msg: '', picker: null, dusk: null, motion: false,
  row: null, ordersOpen: true, tip: null, pin: null};   // pin: the place tapped on the map, pinned at the top of the list
if (q.get('phase') === 'day') { answerCards(); s = S.step(s, {type: 'startDay'}).state; ui.phase = 'day'; ui.ordersOpen = false; }

/* ---------------------------------------------------------------- page */
const app = document.getElementById('app');
app.innerHTML = `<div class="ph"><div class="hdr"></div><div class="map"></div><div class="dbp"></div><div class="dbp"></div></div>
  <div class="sw"><button type="button" data-sw="-1">‹</button><span></span><button type="button" data-sw="1">›</button></div>`;
const [hdrEl, mapEl, realEl, panelEl] = app.querySelector('.ph').children;   // realEl: today's panel; panelEl: the new list
const swLabel = app.querySelector('.sw span');

const real = createPanel(realEl, {onAction: send, onUi: nowUi});

function nowUi(cmd, d) {   // the tabs variant, as game.js drives it today
  if (cmd === 'select') { ui.sel = d.place; ui.tab = 'actions'; ui.msg = ''; }
  else if (cmd === 'tab') ui.tab = d.tab === 'actions' ? 'actions' : 'report';
  else if (cmd === 'fold') ui.open = ui.open.includes(d.group) ? ui.open.filter(g => g !== d.group) : [...ui.open, d.group];
  else if (cmd === 'orders') ui.picker = {list: true};
  else if (cmd === 'pick') ui.picker = {kind: d.kind};
  else if (cmd === 'pickTarget') ui.picker = {...ui.picker, target: ui.picker.kind === 'bury' ? +d.target : d.target};
  else if (cmd === 'closePicker') ui.picker = null;
  else if (cmd === 'sleep') { sleep(); return; }
  redraw();
}

function send(a) {
  const why = S.why(s, a);
  if (why) { ui.msg = W.REASON[why]; redraw(); return; }
  const r = S.step(s, a);
  s = r.state;
  if (a.type === 'endDay') {
    const {lines} = W.duskLines(r.events, s);
    Object.assign(ui, {phase: 'dusk', dusk: {day: s.end ? s.end.day : s.day - 1, lines}, sel: null, pin: null, picker: null, msg: '', row: null});
    redraw(); return;
  }
  const e = r.events[0];
  ui.msg = e && e.type !== 'started' ? W.EVENT[e.type](e, s) : '';
  if (a.type === 'startDay') { ui.phase = 'day'; ui.tab = 'actions'; ui.sel = ui.pin = null; ui.ordersOpen = false; ui.row = null; }
  if (e && (e.type === 'ordered' || e.type === 'orderCancelled')) ui.picker = null;
  redraw();
}
function sleep() {
  if (s.end) { ui.msg = 'The run has ended (prototype: reload to start again).'; ui.phase = 'dawn'; redraw(); return; }
  Object.assign(ui, {phase: 'dawn', tab: 'report', open: [], sel: null, pin: null, row: null, ordersOpen: true, msg: '', tip: null});
  redraw();
}

/* ---------------------------------------------------------------- header and stand-in map */
function header() {
  hdrEl.innerHTML = `<b>${esc(W.UI.day(s.day))}</b> · ${ui.phase === 'day' ? esc(W.fmtH(s.hours)) + ' left' : ui.phase} · ` +
    `food ${s.granary} · med ${s.medicine} · coop ${s.coop} · living ${S.living(s)}`;
}
function map() {
  const pts = Object.fromEntries(S.PLACES.map(p => [p.id, p]));
  let h = '<svg viewBox="0 0 100 62" preserveAspectRatio="xMidYMid meet">';
  for (const [a, b, k] of S.ROADS) {
    h += `<line x1="${pts[a].x * 90 + 5}" y1="${pts[a].y * 52 + 4}" x2="${pts[b].x * 90 + 5}" y2="${pts[b].y * 52 + 4}" class="road${k === 'far' ? ' far' : ''}"/>`;
  }
  for (const p of S.PLACES) {
    const x = p.x * 90 + 5, y = p.y * 52 + 4, hh = s.households[p.id];
    const ill = s.people.some(v => S.placeOf(v) === p.id && S.ill(v));
    h += `<g class="pl${ui.sel === p.id ? ' sel' : ''}${hh && hh.quarantined ? ' q' : ''}" data-place="${p.id}">` +
      `<circle cx="${x}" cy="${y}" r="5.5" class="hit"/><rect x="${x - 2.6}" y="${y - 2}" width="5.2" height="4" class="hs"/>` +
      `<path d="M${x - 3.2} ${y - 1.8}L${x} ${y - 4.4}L${x + 3.2} ${y - 1.8}Z" class="hs"/>` +
      (ill ? `<circle cx="${x}" cy="${y + .4}" r=".9" class="ill"/>` : '') +
      (ui.sel === p.id ? `<circle cx="${x}" cy="${y - .6}" r="5" class="ring"/>` : '') +
      (s.at === p.id ? `<circle cx="${x - 4.6}" cy="${y + 1}" r="1.1" class="you"/>` : '') +
      `<text x="${x}" y="${y + 5.6}">${esc(W.PLACE[p.id])}</text></g>`;
  }
  mapEl.innerHTML = h + '</svg><div class="maphint">stand-in map: tap a place</div>';
}
mapEl.addEventListener('click', e => {
  const g = e.target.closest('[data-place]');
  if (!g || ui.phase === 'dusk') return;
  ui.sel = ui.pin = g.dataset.place; ui.msg = ''; ui.tab = 'actions'; ui.row = null; ui.tip = null;
  redraw();
  const sc = panelEl.querySelector('.scroll'); if (sc) sc.scrollTop = 0;
});

/* ---------------------------------------------------------------- icons */
// a person or a house, outlined in the state's colour, with the state's symbol as a badge (never colour alone, README 5.2)
const ST = {healthy: ['#6d7a73', ''], mark: ['#c4c068', 'ring'], sick: ['#bf672f', 'dot'], critical: ['#d2443a', 'dot'],
  recovered: ['#7da587', 'ring'], dead: ['#8a9590', 'cross'], hunger: ['#b08f55', 'bowl'], fled: ['#8aa0b8', 'dash'], q: ['#d27b6c', 'x']};
function badge(kind, col) {
  if (kind === 'dot') return `<circle cx="17" cy="17" r="4.2" fill="${col}" stroke="#0c110f" stroke-width="1.2"/>`;
  if (kind === 'ring') return `<circle cx="17" cy="17" r="3.6" fill="#0c110f" stroke="${col}" stroke-width="1.6"/>`;
  if (kind === 'cross') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M17 13.6v7M14.4 15.6h5.2" stroke="${col}" stroke-width="1.6"/>`;
  if (kind === 'bowl') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M13.6 16h6.8a3.4 3 0 0 1-6.8 0z" fill="${col}"/>`;
  if (kind === 'x') return `<circle cx="17" cy="17" r="4.4" fill="#0c110f"/><path d="M14.8 14.8l4.4 4.4M19.2 14.8l-4.4 4.4" stroke="${col}" stroke-width="1.6"/>`;
  return '';
}
function personIcon(st, size = 22) {
  const [col, b] = ST[st] || ST.healthy;
  const dash = st === 'dead' ? ' stroke-dasharray="2 1.4"' : '';
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 22 22" aria-label="${st}"><circle cx="9" cy="6.5" r="3.6" fill="none" stroke="${col}" stroke-width="1.7"${dash}/>` +
    `<path d="M2.5 19.5c.6-4.6 3.2-7 6.5-7s5.9 2.4 6.5 7" fill="none" stroke="${col}" stroke-width="1.7"${dash}/>${badge(b, col)}</svg>`;
}
function houseIcon(st, size = 22) {
  const [col, b] = ST[st] || ST.healthy;
  const dash = st === 'fled' ? ' stroke-dasharray="2 1.6"' : '';
  return `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 22 22" aria-label="${st}"><path d="M2.5 10L9.5 3.5L16.5 10V19H2.5Z" fill="none" stroke="${col}" stroke-width="1.7" stroke-linejoin="round"${dash}/>` +
    `<rect x="7.5" y="13" width="4" height="6" fill="${col}" opacity=".55"/>${badge(b, col)}</svg>`;
}
// small action icons for A2, drawn in code
const AI = {
  walk: '<path d="M7 4.5c1.6 0 2.2 2 1.8 4.4-.3 1.8-1.2 2.4-2.2 2.1S5 9.6 5.2 7.6 5.8 4.5 7 4.5zM6.3 12.5l2.4.5-.4 2.2c-.2 1-1.5 1-1.9.2zM15 8.5c1.2 0 1.8 1.9 1.5 4.1-.3 1.8-1.1 2.4-2 2.1s-1.6-1.4-1.4-3.4.8-2.8 1.9-2.8zM13.8 16.4l2.3.5-.4 2.1c-.2.9-1.5.9-1.9.2z" fill="currentColor"/>',
  tend: '<path d="M11 3.5v15M3.5 11h15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
  move: '<path d="M3 11L11 4l8 7v8H3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M7 14h7M11.5 11.5L14 14l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  bury: '<path d="M11 2.5v10" stroke="currentColor" stroke-width="1.8"/><path d="M7.5 12.5h7l-.8 5.5L11 20l-2.7-2-.8-5.5z" fill="currentColor"/><path d="M8.5 3h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  examine: '<circle cx="9.5" cy="9.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M13.5 13.5l5 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  deliver: '<path d="M3.5 10h15a7.5 6 0 0 1-15 0z" fill="currentColor"/><path d="M8 7.5c0-1.5 1-2 1-3.5M12 7.5c0-1.5 1-2 1-3.5" stroke="currentColor" stroke-width="1.3" fill="none"/>',
  quarantine: '<path d="M3 6v12M19 6v12" stroke="currentColor" stroke-width="2"/><path d="M3 8c4 3 12 3 16 0M3 13c4 3 12 3 16 0" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  lift: '<path d="M3 6v12M19 6v12" stroke="currentColor" stroke-width="2"/><path d="M3 8c2 2 4 2.5 6 2.5M19 8c-2 2-4 2.5-6 2.5" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  cancelMass: '<path d="M11 2.5v6M8 5h6M5 20V11l6-3 6 3v9z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 4l14 15" stroke="currentColor" stroke-width="1.6"/>',
};

/* ---------------------------------------------------------------- targets and their actions */
const STATE_OF = v => (S.body(v) ? 'dead' : v.state === 'critical' ? 'critical' : v.state === 'sick' ? 'sick' : v.state === 'recovered' ? 'recovered'
  : S.alive(v) && v.mark ? 'mark' : 'healthy');
function hhState(h) {
  const hh = s.households[h];
  if (!hh) return 'healthy';
  if (hh.fled) return 'fled';
  if (hh.quarantined) return 'q';
  if (s.people.some(v => v.home === h && S.body(v))) return 'dead';
  if (hh.hunger) return 'hunger';
  if (S.members(s, h).some(v => S.ill(v) && !v.inSick)) return 'sick';
  return 'healthy';
}
const villagerActs = v => [...(S.ill(v) ? [{type: 'tend', villager: v.id}, ...(v.inSick ? [] : [{type: 'move', villager: v.id}])] : []),
  ...(S.body(v) ? [{type: 'bury', villager: v.id}] : [])];
function householdActs(h) {
  const hh = s.households[h];
  if (!hh || hh.fled) return [];
  return [{type: 'examine', household: h}, {type: 'deliver', household: h}, hh.quarantined ? {type: 'lift', household: h} : {type: 'quarantine', household: h}];
}
const walkAct = loc => (s.at === loc ? null : {type: 'walk', to: loc});
function costText(a) {
  if (a.type === 'walk') return W.fmtH(S.walkCost(s.at, a.to));
  const k = S.cost(s, a), bits = [k.hours ? W.fmtH(k.hours) : W.UI.free];
  if (k.medicine) bits.push(W.UI.costMedicine(k.medicine));
  if (k.rations) bits.push(W.UI.costRations(k.rations));
  if (k.coop) bits.push(W.UI.costCoop(k.coop));
  return bits.join(' · ');
}
const label = a => (a.type === 'walk' ? 'Walk' : W.ACTION[a.type]);
const dataOf = a => Object.entries(a).map(([k, v]) => k === 'type' ? ` data-act="${v}"` : ` data-${k}="${esc(v)}"`).join('');
function wordBtn(a) {
  const why = S.why(s, a);
  return `<button type="button" class="dbb${why ? ' off' : ''}${a.type === 'walk' ? ' primary' : ''}"${dataOf(a)}>${esc(a.type === 'walk' ? W.UI.walkHere(S.walkCost(s.at, a.to)) : label(a))}` +
    `${a.type === 'walk' ? '' : `<small>${esc(costText(a))}</small>`}</button>`;
}
function iconBtn(a) {
  const why = S.why(s, a);
  return `<button type="button" class="aib${why ? ' off' : ''}${a.type === 'walk' ? ' walk' : ''}"${dataOf(a)} data-tip="${esc(label(a) + ' · ' + costText(a))}" aria-label="${esc(label(a))}">` +
    `<svg viewBox="0 0 22 22" width="20" height="20">${AI[a.type]}</svg>${a.type === 'walk' ? `<em>${esc(W.fmtH(S.walkCost(s.at, a.to)).replace(' h', ''))}</em>` : ''}</button>`;
}
const acts = (list, icons) => list.filter(Boolean).map(icons ? iconBtn : wordBtn).join('');
const canAct = () => ui.phase === 'day';

function who(v) {
  if (v.named) return W.NAME[v.named];
  const wife = S.edwinsWife(s.people);
  return wife && wife.id === v.id ? W.UI.wife : v.adult ? W.UI.adult : W.UI.child;
}
function stateWord(v) {
  if (S.body(v)) return W.UI.unburied;
  return W.STATE[v.state] + (v.tended ? ', ' + W.UI.tendedToday : '') + (v.inSick ? ', ' + W.UI.inSick : '');
}
const reason = v => (S.alive(v) && !S.ill(v) && v.state !== 'recovered' && v.mark ? W.MARK[v.mark] : '');

/* A place, open: its household and people, with actions in the day (words for A1, icons for A2). focus puts one villager first. */
function placeView(loc, {icons, focus = null, pinned = false}) {
  const hh = s.households[loc], here = s.at === loc;
  let h = `<div class="pvh"><b>${esc(W.PLACE[loc])}</b><span class="${here ? 'acc' : 'dim'} sm">${esc(here ? W.UI.here : W.UI.away(S.walkCost(s.at, loc)))}</span>` +
    (pinned ? '<button type="button" class="unpin" data-pv="unpin" aria-label="close">✕</button>' : '') + '</div>';
  if (hh) h += `<div class="dim sm">${esc(W.householdLine(S.tally(s, loc), S.members(s, loc).filter(reason).map(v => v.mark)))} · ${esc(W.HUNGER[hh.hunger])}` +
    `${hh.quarantined ? ' · ' + esc(W.UI.quarantined) : ''} · ${esc(W.UI.willingness(hh.known ? hh.willingness : null))}</div>`;
  if (canAct()) {
    const top = [walkAct(loc), ...householdActs(loc), ...(loc === 'church' && S.massAhead(s) ? [{type: 'cancelMass'}] : [])].filter(Boolean);
    if (top.length) h += `<div class="${icons ? 'aiset' : 'acts'}">${acts(top, icons)}</div>`;
  } else h += `<div class="faint sm">Start the day to act.</div>`;
  let people = s.people.filter(v => S.placeOf(v) === loc && v.state !== 'fled' && !(v.state === 'dead' && v.buried));
  if (focus != null) people = [...people.filter(v => v.id === focus), ...people.filter(v => v.id !== focus)];
  for (const v of people) {
    const r = reason(v);
    h += `<div class="pp${v.id === focus ? ' focus' : ''}">${personIcon(STATE_OF(v), 20)}<div class="who"><b>${esc(who(v))}${loc === 'sick' ? ' · ' + esc(W.PLACE[v.home]) : ''}</b>` +
      `<span class="${r ? 'mark' : 'dim'}">${esc(stateWord(v))}${r ? ' · ' + esc(r) : ''}</span></div>` +
      (canAct() ? `<div class="${icons ? 'aiset' : 'acts'}">${acts(villagerActs(v), icons)}</div>` : '') + '</div>';
  }
  if (loc === 'well') h += `<p class="dim sm">${esc(W.UI.nobodyWell)}</p>`;
  if (loc === 'sick' && !people.length) h += `<p class="faint sm">${esc(W.UI.noPatients)}</p>`;
  return h;
}

/* ---------------------------------------------------------------- the report's lines (as today: Last night + groups) */
let morning = null;
function lines() {
  if (!morning || morning.day !== s.day) {
    const n = s.news, P = s.people, night = [], g = {bodies: [], sick: [], hunger: [], marks: []};
    const V = (v, st, short) => ({key: 'v' + v.id, kind: 'v', v, place: S.placeOf(v), st, short});
    for (const id of n.died) night.push(V(P[id], 'dead', 'died'));
    for (const h of n.fled) night.push({key: 'f' + h, kind: 'h', h, place: h, st: 'fled', short: 'fled'});
    for (const id of n.fell) night.push(V(P[id], 'sick', 'fell sick'));
    for (const id of n.critical) night.push(V(P[id], 'critical', 'critical'));
    for (const id of n.recovered) night.push(V(P[id], 'recovered', 'recovered'));
    for (const h of [...new Set(P.filter(S.body).map(S.placeOf))]) g.bodies.push({key: 'b' + h, kind: 'h', h, place: h, st: 'dead', short: `${P.filter(v => S.body(v) && S.placeOf(v) === h).length} unburied`});
    const still = P.filter(v => S.ill(v) && !n.fell.includes(v.id) && !n.critical.includes(v.id));
    for (const v of [...still.filter(v => v.state === 'critical'), ...still.filter(v => v.state !== 'critical')]) g.sick.push(V(v, v.state, v.state));
    for (const h of S.HOUSEHOLDS) if (s.households[h].hunger && !s.households[h].fled) g.hunger.push({key: 'h' + h, kind: 'h', h, place: h, st: 'hunger', short: W.HUNGER[s.households[h].hunger].toLowerCase()});
    for (const v of P.filter(v => S.alive(v) && !S.ill(v) && v.state !== 'recovered' && v.mark)) g.marks.push(V(v, 'mark', 'marked'));
    morning = {day: s.day, night, groups: ['bodies', 'sick', 'hunger', 'marks'].map(k => [k, g[k]]).filter(([, l]) => l.length)};
  }
  return morning;
}
const lineName = L => (L.kind === 'h' ? W.PLACE[L.h] : L.v.named ? W.NAME[L.v.named] : `${W.PLACE[L.v.home]}: ${L.v.adult ? 'adult' : 'child'}`);
const lineIcon = (L, size) => (L.kind === 'h' ? houseIcon(L.st, size) : personIcon(L.st, size));
const lineActs = L => (L.kind === 'h' ? [walkAct(L.place), ...householdActs(L.h)] : [walkAct(L.place), ...villagerActs(L.v)]);
function lineReason(L) {
  if (L.kind === 'h') return L.st === 'dead' ? 'Unburied bodies expose the household.' : L.st === 'hunger' ? 'Hungry: exposure doubles.' : L.st === 'fled' ? 'They left for good.' : '';
  const r = reason(L.v);
  return r ? r[0].toUpperCase() + r.slice(1) + '.' : stateWord(L.v)[0].toUpperCase() + stateWord(L.v).slice(1) + (L.v.inSick ? '' : ` · at ${W.PLACE[L.place]}`) + '.';
}

/* ---------------------------------------------------------------- the new list */
function orders() {
  const full = s.orders.length >= S.maxOrders(s);
  let h = `<button type="button" class="rgrp${ui.ordersOpen ? ' open' : ''}" data-pv="orders">${esc(W.UI.orders)} ${s.orders.length}/${S.maxOrders(s)}</button>`;
  if (!ui.ordersOpen) return h;
  h += '<div class="rgl">';
  s.orders.forEach((o, i) => {
    const what = o.kind === 'bury' ? `${W.ACTION.bury}: ${W.who(s.people[o.target])}` : W.UI.carryTo(o.target);
    h += `<div class="ord"><span>${esc(what)} · ${esc(W.UI.helperFrom(o.from))}</span><button type="button" class="dbb x" data-act="cancelOrder" data-index="${i}">✕</button></div>`;
  });
  return h + `<div class="row2"><button type="button" class="dbb${full ? ' off' : ''}" data-ui="pick" data-kind="bury">${esc(W.UI.orderBury)}</button>` +
    `<button type="button" class="dbb${full ? ' off' : ''}" data-ui="pick" data-kind="carry">${esc(W.UI.orderCarry)}</button></div><div class="faint sm">${esc(W.UI.ordersHint)}</div></div>`;
}
function pinned(icons) {
  if (!ui.pin) return '';
  return `<div class="pin">${placeView(ui.pin, {icons, pinned: true})}</div>`;
}

// S1: Last night + folded groups, each line an icon, a short name and state; actions per A
function lineS1(L, A) {
  const open = ui.row === L.key, sel = ui.sel === L.place;
  let h = `<div class="ln${open ? ' open' : ''}${sel ? ' sel' : ''}" data-row="${L.key}" data-place="${L.place}">${lineIcon(L, 22)}` +
    `<span class="lt"><b>${esc(lineName(L))}</b> <span class="dim">${esc(L.short)}</span></span>`;
  if (A === 'A2' && canAct()) h += `<span class="aiset">${acts(lineActs(L), true)}</span>`;
  h += '</div>';
  if (open) {
    if (A === 'A1') h += `<div class="exp">${`<div class="why">${esc(lineReason(L))}</div>`}${placeView(L.place, {icons: false, focus: L.kind === 'v' ? L.v.id : null})}</div>`;
    else h += `<div class="why2">${esc(lineReason(L))}</div>`;
  }
  return h;
}
function groupsWith(render) {
  const m = lines();
  let h = `<h3 class="rgh">${esc(W.UI.night)}</h3>` + (m.night.length ? render(m.night) : `<p class="dim">${esc(W.UI.noNews)}</p>`);
  for (const [k, list] of m.groups) {
    const open = ui.open.includes(k);
    h += `<button type="button" class="rgrp${open ? ' open' : ''}" data-ui="fold" data-group="${k}">${esc(W.UI.groupHead(W.UI.group[k], list.length))}</button>`;
    if (open) h += `<div class="rgl">${render(list)}</div>`;
  }
  return h;
}

// S2: Last night, then one row per household (and the Sick-house), most urgent first, its people as state icons
function rank(loc) {
  const ppl = s.people.filter(v => S.placeOf(v) === loc);
  return ppl.filter(v => v.state === 'critical').length * 100 + ppl.filter(S.body).length * 50 + ppl.filter(v => v.state === 'sick').length * 10 +
    (s.households[loc] && s.households[loc].hunger ? 5 : 0) + ppl.filter(v => STATE_OF(v) === 'mark').length;
}
function rowS2(loc, A) {
  const key = 'p' + loc, open = ui.row === key, hh = s.households[loc];
  const ppl = s.people.filter(v => S.placeOf(v) === loc && v.state !== 'fled' && !(v.state === 'dead' && v.buried));
  const order = ['critical', 'dead', 'sick', 'mark', 'recovered', 'healthy'];
  ppl.sort((a, b) => order.indexOf(STATE_OF(a)) - order.indexOf(STATE_OF(b)));
  const tag = hh ? (hh.fled ? 'fled' : hh.quarantined ? 'quarantined' : hh.hunger ? W.HUNGER[hh.hunger].toLowerCase() : '') : '';
  let h = `<div class="hr${open ? ' open' : ''}${ui.sel === loc ? ' sel' : ''}" data-row="${key}" data-place="${loc}">` +
    `<div class="hrt">${hh ? houseIcon(hhState(loc), 20) : houseIcon('healthy', 20)}<b>${esc(W.PLACE[loc])}</b>${tag ? `<span class="tag">${esc(tag)}</span>` : ''}` +
    (A === 'A2' && canAct() ? `<span class="aiset">${acts([walkAct(loc), ...householdActs(loc)], true)}</span>` : '') + '</div>' +
    `<div class="ppl">${ppl.map(v => `<button type="button" class="pi${ui.tip === v.id ? ' on' : ''}" data-person="${v.id}" aria-label="${esc(who(v) + ', ' + stateWord(v))}">${personIcon(STATE_OF(v), 24)}` +
      `${v.named ? `<em>${esc(W.NAME[v.named].replace('Father ', ''))}</em>` : ''}</button>`).join('') || '<span class="faint sm">nobody</span>'}</div></div>`;
  if (open && A === 'A1') h += `<div class="exp">${placeView(loc, {icons: false})}</div>`;
  const tipV = ui.tip != null && s.people[ui.tip];
  if (A === 'A2' && tipV && S.placeOf(tipV) === loc) {
    const r = reason(tipV);
    h += `<div class="bub"><b>${esc(who(tipV))}</b> <span class="${r ? 'mark' : 'dim'}">${esc(stateWord(tipV))}${r ? ' · ' + esc(r) : ''}</span>` +
      (canAct() ? `<span class="aiset">${acts([walkAct(loc), ...villagerActs(tipV)], true)}</span>` : '') + '</div>';
  }
  return h;
}
function listS2(A) {
  const m = lines();
  let h = `<h3 class="rgh">${esc(W.UI.night)}</h3>` + (m.night.length ? m.night.map(L => lineS1(L, A)).join('') : `<p class="dim">${esc(W.UI.noNews)}</p>`);
  const locs = [...S.HOUSEHOLDS.filter(x => !s.households[x].fled), ...(s.people.some(v => v.inSick && v.state !== 'dead') ? ['sick'] : [])];
  locs.sort((a, b) => rank(b) - rank(a));
  h += `<h3 class="rgh">Households</h3>` + locs.map(l => rowS2(l, A)).join('');
  const fled = S.HOUSEHOLDS.filter(x => s.households[x].fled);
  if (fled.length) h += `<p class="faint sm">Fled: ${esc(fled.map(x => W.PLACE[x]).join(', '))}</p>`;
  return h;
}

// S3: icons only, a grid of chips per group (a tiny place tag under each); a tap opens the chip's detail under the grid
const TAG = {manor: 'Man', farm: 'Frm', bakery: 'Bak', grave: 'Grv', church: 'Chu', east: 'E', west: 'W', brook: 'Brk', sick: 'S-h', well: 'Wel'};
function chipsS3(list, A) {
  let h = `<div class="chips">${list.map(L => `<button type="button" class="chip${ui.row === L.key ? ' on' : ''}" data-row="${L.key}" data-place="${L.place}">` +
    `${lineIcon(L, 28)}<em>${esc(L.kind === 'v' && L.v.named ? W.NAME[L.v.named].replace('Father ', '') : TAG[L.place])}</em></button>`).join('')}</div>`;
  const L = list.find(x => x.key === ui.row);
  if (L) {
    h += `<div class="exp"><div class="lt"><b>${esc(lineName(L))}</b> <span class="dim">${esc(L.short)}</span></div><div class="why">${esc(lineReason(L))}</div>` +
      (canAct() ? `<div class="${A === 'A2' ? 'aiset' : 'acts'}">${acts(lineActs(L), A === 'A2')}</div>` : '<div class="faint sm">Start the day to act.</div>') + '</div>';
  }
  return h;
}

function newList() {
  const [A, Sh] = variant.split('-');
  let h = orders() + pinned(A === 'A2');
  if (A === 'A2' && canAct()) h += '<p class="faint sm hint">Tap an icon to act; hold it to see what it does.</p>';
  if (Sh === 'S1') h += groupsWith(list => list.map(L => lineS1(L, A)).join(''));
  else if (Sh === 'S2') h += listS2(A);
  else h += groupsWith(list => chipsS3(list, A));
  return h;
}

function picker() {
  const p = ui.picker;
  let h;
  if (p.target == null) {
    if (p.kind === 'bury') {
      h = `<h2>${esc(W.UI.pickBury)}</h2>` + s.people.filter(v => S.body(v) && !s.orders.some(o => o.kind === 'bury' && o.target === v.id))
        .map(v => `<button type="button" class="dbb wide" data-ui="pickTarget" data-target="${v.id}">${esc(W.Who(v) + ' · ' + W.PLACE[S.placeOf(v)])}</button>`).join('');
    } else {
      h = `<h2>${esc(W.UI.pickCarry)}</h2>` + S.HOUSEHOLDS.filter(x => !s.households[x].fled && S.members(s, x).some(S.alive))
        .map(x => `<button type="button" class="dbb wide" data-ui="pickTarget" data-target="${x}">${esc(W.PLACE[x] + ' · ' + W.HUNGER[s.households[x].hunger])}</button>`).join('');
    }
  } else {
    h = `<h2>${esc(W.UI.pickFrom)}</h2>` + S.HOUSEHOLDS.filter(x => !s.households[x].fled).map(x => wordBtn({type: 'order', kind: p.kind, target: p.target, from: x})
      .replace(/>[^<]*<small>[^<]*<\/small>/, `>${esc(W.PLACE[x] + ' · ' + W.UI.willingness(s.households[x].known ? s.households[x].willingness : null))}`).replace('class="dbb', 'class="dbb wide')).join('');
  }
  return h + `<button type="button" class="dbb ghost wide" data-ui="closePicker">${esc(W.UI.cancel)}</button>`;
}

function renderNew() {
  const sc = panelEl.querySelector('.scroll'), top = sc ? sc.scrollTop : 0;
  let body, bar;
  if (ui.phase === 'dusk') {
    body = `<div class="ttl"><h2>${esc(W.UI.duskSub)}</h2></div>` + ui.dusk.lines.map(t => `<div class="dl"><i></i><span>${esc(t)}</span></div>`).join('');
    bar = `<button type="button" class="dbb primary" data-ui="sleep">${esc(W.UI.sleep)}</button>`;
  } else {
    body = newList();
    bar = ui.phase === 'dawn' ? `<button type="button" class="dbb primary" data-act="startDay">${esc(W.ACTION.startDay)}</button>`
      : `<button type="button" class="dbb strong" data-act="endDay">${esc(W.ACTION.endDay)}</button>`;
  }
  panelEl.className = 'dbp phase-' + ui.phase;
  panelEl.innerHTML = `<div class="scroll">${body}</div>` + (ui.msg ? `<div class="dbtoast" role="status">${esc(ui.msg)}</div>` : '') +
    `<div class="dbbar">${bar}</div>` + (ui.picker ? `<div class="dbmodal"><div class="dbcard">${picker()}</div></div>` : '') +
    (ui.tipText ? `<div class="tipx">${esc(ui.tipText)}</div>` : '');
  const now = panelEl.querySelector('.scroll'); if (now) now.scrollTop = top;
}

/* clicks in the new list (the real panel handles its own clicks for variant "now") */
let pressT = null, pressed = false;
panelEl.addEventListener('pointerdown', e => {
  const b = e.target.closest('.aib'); if (!b) return;
  pressed = false;
  pressT = setTimeout(() => { pressed = true; ui.tipText = b.dataset.tip; renderNew(); setTimeout(() => { ui.tipText = null; renderNew(); }, 1600); }, 450);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(t => panelEl.addEventListener(t, () => clearTimeout(pressT)));
panelEl.addEventListener('contextmenu', e => { if (e.target.closest('.aib')) e.preventDefault(); });
panelEl.addEventListener('click', e => {
  if (e.target.classList.contains('dbmodal')) { ui.picker = null; renderNew(); return; }
  const actB = e.target.closest('[data-act]');
  if (actB) {
    if (actB.classList.contains('aib') && pressed) { pressed = false; return; }   // a long press only shows the label
    const d = actB.dataset, a = {type: d.act};
    for (const k of ['household', 'to', 'kind', 'from']) if (d[k]) a[k] = d[k];
    for (const k of ['villager', 'index']) if (d[k] != null) a[k] = +d[k];
    if (d.target != null) a.target = a.kind === 'bury' ? +d.target : d.target;
    send(a); return;
  }
  const u = e.target.closest('[data-ui]');
  if (u) {
    const d = u.dataset;
    if (d.ui === 'fold') ui.open = ui.open.includes(d.group) ? ui.open.filter(g => g !== d.group) : [...ui.open, d.group];
    else if (d.ui === 'pick') { if (s.orders.length < S.maxOrders(s)) ui.picker = {kind: d.kind}; }
    else if (d.ui === 'pickTarget') ui.picker = {...ui.picker, target: ui.picker.kind === 'bury' ? +d.target : d.target};
    else if (d.ui === 'closePicker') ui.picker = null;
    else if (d.ui === 'sleep') { sleep(); return; }
    redraw(); return;
  }
  const pv = e.target.closest('[data-pv]');
  if (pv) { if (pv.dataset.pv === 'unpin') ui.pin = ui.sel = null; else ui.ordersOpen = !ui.ordersOpen; redraw(); return; }
  const pi = e.target.closest('[data-person]');
  if (pi) {   // S2: a person icon
    const id = +pi.dataset.person, v = s.people[id];
    ui.sel = S.placeOf(v);
    if (variant.startsWith('A2')) ui.tip = ui.tip === id ? null : id;
    else ui.row = 'p' + S.placeOf(v);
    redraw(); return;
  }
  const row = e.target.closest('[data-row]');
  if (row) { ui.row = ui.row === row.dataset.row ? null : row.dataset.row; ui.sel = row.dataset.place; ui.msg = ''; redraw(); }
});

/* ---------------------------------------------------------------- switcher */
function setVariant(v) {
  variant = v;
  try { const u = new URL(location.href); u.searchParams.set('variant', v); history.replaceState(null, '', u); } catch (e) { /* not in every viewer */ }
  ui.row = null; ui.tip = null; ui.tab = ui.phase === 'day' ? 'actions' : 'report';
  redraw();
}
app.querySelector('.sw').addEventListener('click', e => {
  const b = e.target.closest('[data-sw]'); if (!b) return;
  setVariant(VARIANTS[(VARIANTS.indexOf(variant) + +b.dataset.sw + VARIANTS.length) % VARIANTS.length]);
});
addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') setVariant(VARIANTS[(VARIANTS.indexOf(variant) + (e.key === 'ArrowRight' ? 1 : -1) + VARIANTS.length) % VARIANTS.length]);
});

function redraw() {
  header(); map();
  const [A, Sh] = variant.split('-');
  swLabel.textContent = variant === 'now' ? `now · ${NAMES.now}` : `${variant} · ${NAMES[A]}, ${NAMES[Sh]}`;
  const useReal = variant === 'now' || (ui.phase === 'dawn' && s.cards.length);   // the dilemma card shows as today
  realEl.hidden = !useReal; panelEl.hidden = !!useReal;
  if (useReal) real.render(s, ui); else renderNew();
}
window.__proto = {get: () => ({s, ui, variant}), setVariant, send, select: p => { ui.sel = p; ui.tab = 'actions'; redraw(); }};
redraw();
