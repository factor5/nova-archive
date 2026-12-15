/* The HTML panel over the Phaser map (README 5.1, 6.3): at dawn and in the day, two tabs (Report: this morning's report;
   Actions: planning at dawn, the chosen place in the day) or the dilemma card in their place; the dusk lines; the order picker. It never works out a rule: it asks the simulation's query helpers and sends actions.
   Every button carries its action as data attributes (data-act="tend" data-villager="7"), which the tests click; buttons that
   only change the view carry data-ui. It never uses data-g, which the engine reserves. Every word comes from text.js. */
import * as S from '../sim/index.js';
import * as W from './text.js';

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attrs = o => Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');

/* A button: act is a simulation action (sent as data attributes), or ui a view command. */
function btn(label, {act, ui, data = {}, sub, cls = '', off = false, s}) {
  const a = act ? {act: act.type, ...flat(act)} : {ui, ...data};
  const why = act && s ? S.why(s, act) : null;
  const dis = off || !!why;
  return `<button type="button" class="dbb ${cls}${dis ? ' off' : ''}"${attrs(a)}${dis ? ' aria-disabled="true"' : ''}>` +
    `${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
}
function flat(a) {
  const o = {};
  for (const [k, v] of Object.entries(a)) {
    if (k === 'type') continue;
    if (k === 'target' && v && typeof v === 'object') { o['pin-kind'] = v.kind; o['pin-id'] = v.id; } else o[k] = v;
  }
  return o;
}

/* Reads an action back from a button's data attributes. */
export function actionOf(el) {
  const d = el.dataset, a = {type: d.act};
  const num = k => (d[k] == null ? undefined : +d[k]);
  if (d.household) a.household = d.household;
  if (d.villager != null) a.villager = num('villager');
  if (d.to) a.to = d.to;
  if (d.kind) a.kind = d.kind;
  if (d.from) a.from = d.from;
  if (d.index != null) a.index = num('index');
  if (d.card) a.card = d.card;
  if (d.choice) a.choice = d.choice;
  if (d.pinKind) a.target = {kind: d.pinKind, id: d.pinKind === 'villager' ? +d.pinId : d.pinId};
  if (d.target != null) a.target = a.kind === 'bury' ? +d.target : d.target;
  return a;
}

const stateClass = v => (v.state === 'incubating' ? 'healthy' : v.state);
const shownMark = v => S.alive(v) && !S.ill(v) && v.state !== 'recovered' && v.mark;
const pinned = (s, kind, id) => s.pins.some(p => p.kind === kind && p.id === id);

export function createPanel(root, {onAction, onUi}) {
  const scrollOf = {};
  let key = '', morning = null;   // this morning's report lines, kept through the day (README 5.1)
  const click = e => {
    if (e.target.classList.contains('dbmodal')) { onUi('closePicker', {}); return; }   // a tap beside the picker closes it
    const b = e.target.closest('button[data-act], button[data-ui], .rep[data-ui]');
    if (!b || !root.contains(b)) return;
    if (b.dataset.act) onAction(actionOf(b));
    else onUi(b.dataset.ui, b.dataset);
  };
  root.addEventListener('click', click);

  function render(s, ui) {
    const sc = root.querySelector('.scroll');
    if (sc) scrollOf[key] = sc.scrollTop;
    const wife = S.edwinsWife(s.people);
    if (ui.phase === 'dawn' || !morning || morning.day !== s.day) morning = {day: s.day, lines: morningLines(s)};
    const ctx = {s, ui, wifeId: wife ? wife.id : -1, morning: morning.lines};
    // the view the panel shows: the dilemma card takes the whole panel in place of both tabs until it is answered (README 5.1)
    const view = ui.phase === 'dawn' && s.cards.length ? 'card'
      : ui.phase === 'dawn' || ui.phase === 'day' ? (ui.tab === 'report' ? 'report' : ui.phase === 'dawn' ? 'planning' : 'place') : ui.phase;
    key = view + (view === 'place' ? ':' + (ui.sel || s.at) : '');
    const top = view === 'report' || view === 'planning' || view === 'place' ? tabs(ui.tab) : '';
    let body = '', bar = '';
    if (view === 'card') body = card(ctx, s.cards[0]);
    else if (view === 'report') body = report(ctx);
    else if (view === 'planning') body = planning(ctx);
    else if (view === 'place') body = place(ctx, ui.sel || s.at);
    if (ui.phase === 'dawn') bar = btn(W.ACTION.startDay, {act: {type: 'startDay'}, cls: 'primary', s});
    else if (ui.phase === 'day') {
      bar = btn(W.UI.ordersBtn(s.orders.length, S.maxOrders(s)), {ui: 'orders'}) + btn(W.ACTION.endDay, {act: {type: 'endDay'}, cls: 'strong', s});
    } else if (ui.phase === 'dusk') {
      body = `<div class="ttl"><h2>${esc(W.UI.duskSub)}</h2><span class="dim sm">${esc(W.UI.day(ui.dusk.day))}</span></div>` +
        ui.dusk.lines.map((t, i) => `<div class="dl${ui.motion ? ' anim' : ''}" style="animation-delay:${(0.3 + i * 0.35).toFixed(2)}s"><i></i><span>${esc(t)}</span></div>`).join('');
      bar = btn(W.UI.sleep, {ui: 'sleep', cls: 'primary'});
    } else if (ui.phase === 'reckoning') bar = btn(W.UI.continue, {ui: 'continue', cls: 'primary'});
    root.className = 'dbp phase-' + ui.phase;
    root.innerHTML = top + (body ? `<div class="scroll">${body}</div>` : '') + (ui.msg ? `<div class="dbtoast" role="status">${esc(ui.msg)}</div>` : '') +
      `<div class="dbbar">${bar}</div>` + (ui.picker ? `<div class="dbmodal"><div class="dbcard">${picker(ctx)}</div></div>` : '');
    const now = root.querySelector('.scroll');
    if (now) now.scrollTop = scrollOf[key] || 0;
  }

  return {render, destroy() { root.removeEventListener('click', click); root.innerHTML = ''; }};
}

/* ---------------------------------------------------------------------------------------------- pieces */
function name(ctx, v) {
  if (v.named) return `${W.NAME[v.named]}, ${W.ROLE[W.ROLE_OF[v.named]]}`;
  return v.id === ctx.wifeId ? W.UI.wife : v.adult ? W.UI.adult : W.UI.child;
}

function summary(s, h) {
  return W.householdLine(S.tally(s, h), S.members(s, h).filter(shownMark).map(v => v.mark));
}

/* Pinned things head every list (README 4.5): a stable sort with pinned first. */
const pinFirst = (list, isPinned) => [...list.filter(isPinned), ...list.filter(x => !isPinned(x))];
const pinnedAt = (s, place) => pinned(s, 'household', place) || s.pins.some(p => p.kind === 'villager' && S.placeOf(s.people[p.id]) === place);

/* The fixed tab bar at the top of the panel, always the same two tabs (README 5.1). */
function tabs(open) {
  return `<div class="dbtabs" role="tablist">` + ['report', 'actions'].map(t =>
    `<button type="button" role="tab" class="dbtab${t === open ? ' open' : ''}" aria-selected="${t === open}" data-ui="tab" data-tab="${t}">${esc(W.UI.tab[t])}</button>`).join('') + '</div>';
}

/* The dawn report, worked out from the state at dawn and kept as plain values through the day (README 5.1): last night's
   changes, then the standing lines in folded groups, most urgent first. A line is [kind, {place, villager}, words]. */
const GROUPS = ['bodies', 'sick', 'hunger', 'marks'];
function morningLines(s) {
  const n = s.news, P = s.people;
  const night = [], g = {bodies: [], sick: [], hunger: [], marks: []};
  for (const id of n.died) night.push(['dead', P[id], W.UI.died(W.lead(P[id]))]);
  for (const hh of n.fled) night.push(['fled', {home: hh}, W.UI.fledLine(hh)]);
  for (const id of n.fell) night.push(['sick', P[id], W.UI.fell(W.lead(P[id]))]);   // on day 1, the villager who starts Sick
  for (const id of n.critical) night.push(['crit', P[id], W.UI.critical(W.lead(P[id]))]);
  for (const id of n.recovered) night.push(['rec', P[id], W.UI.recovered(W.lead(P[id]))]);
  const bodies = P.filter(S.body);
  for (const hh of [...new Set(bodies.map(S.placeOf))]) {
    g.bodies.push(['dead', {home: hh}, W.UI.bodiesAt(hh, bodies.filter(b => S.placeOf(b) === hh).length)]);
  }
  // each villager shows once: one who fell sick or turned critical last night is not also still sick; Critical first
  const still = P.filter(v => S.ill(v) && !n.fell.includes(v.id) && !n.critical.includes(v.id));
  for (const v of [...still.filter(v => v.state === 'critical'), ...still.filter(v => v.state !== 'critical')]) {
    g.sick.push([v.state === 'critical' ? 'crit' : 'sick', v, W.UI.ill(W.lead(v), W.STATE[v.state], v.inSick)]);
  }
  for (const hh of S.HOUSEHOLDS) {
    const lvl = s.households[hh].hunger;
    if (lvl && !s.households[hh].fled) g.hunger.push(['hunger', {home: hh}, W.UI.hungerLine(hh, lvl)]);
  }
  for (const v of P.filter(shownMark)) g.marks.push(['mark', v, W.UI.markLine(W.lead(v), v.mark)]);
  const out = ([k, v, t]) => [k, {place: v.inSick ? 'sick' : v.home, villager: v.id}, t];
  return {night: night.map(out), groups: GROUPS.map(k => [k, g[k].map(out)]).filter(([, l]) => l.length)};
}

/* Report: this morning's dawn report, readable all day. Last night is always open; each group is a heading with its count
   that a tap opens or folds. A line picks its place and opens Actions; pinned lines go first within their part. */
function report(ctx) {
  const {s, ui, morning} = ctx;
  const isPinned = ([, o]) => pinnedAt(s, o.place) || (o.villager != null && pinned(s, 'villager', o.villager));
  const lines = list => pinFirst(list, isPinned).map(([k, {place: at}, t]) =>
    `<div class="rep${ui.sel === at ? ' sel' : ''}" data-ui="select" data-place="${esc(at)}"><i class="k-${k}"></i><span>${esc(t)}</span></div>`).join('');
  let h = `<div class="ttl"><h2>${esc(W.UI.report)}</h2><span class="dim sm">${esc(W.UI.reportHint)}</span></div>`;
  h += `<h3 class="rgh">${esc(W.UI.night)}</h3>` + (morning.night.length ? lines(morning.night) : `<p class="dim">${esc(W.UI.noNews)}</p>`);
  for (const [k, list] of morning.groups) {
    const open = ui.open.includes(k);
    h += `<button type="button" class="rgrp${open ? ' open' : ''}" data-ui="fold" data-group="${k}" aria-expanded="${open}">` +
      `${esc(W.UI.groupHead(W.UI.group[k], list.length))}</button>`;
    if (open) h += `<div class="rgl" data-group="${k}">${lines(list)}</div>`;
  }
  if (S.massAhead(s)) h += `<p class="dim sm">${esc(W.UI.massDay)}</p>`;
  return h;
}

/* Actions at dawn: the chosen place's Pin buttons, the work orders and the pins. */
function planning(ctx) {
  const {s, ui} = ctx;
  let h = '';
  const sel = ui.sel;
  if (sel && s.households[sel]) {
    const has = pinned(s, 'household', sel);
    h += btn(has ? W.UI.unpinPlace(sel) : W.UI.pinPlace(sel), {act: {type: has ? 'unpin' : 'pin', target: {kind: 'household', id: sel}}, cls: 'wide' + (has ? ' on' : ''), s});
    for (const v of S.members(s, sel).filter(S.alive)) {   // any villager can be pinned (README 4.5)
      const p = pinned(s, 'villager', v.id);
      h += btn(p ? W.UI.unpinName(name(ctx, v)) : W.UI.pinName(name(ctx, v)), {act: {type: p ? 'unpin' : 'pin', target: {kind: 'villager', id: v.id}}, cls: 'wide' + (p ? ' on' : ''), s});
    }
  } else h += `<p class="dim">${esc(W.UI.pinHint)}</p>`;
  return h + orders(ctx) + pins(ctx);
}

function card(ctx, which) {
  const {s} = ctx, c = W.CARD[which];
  let h = `<div class="dilemma" data-card="${which}"><h2>${esc(c.title)}</h2>` + c.body(s).map(t => `<p>${esc(t)}</p>`).join('');
  for (const choice of S.CARDS[which]) {
    const act = {type: 'answer', card: which, choice};
    if (!S.canDo(s, act)) continue;
    h += btn(c.options[choice].label, {act, sub: c.options[choice].effect, cls: 'wide', s});
  }
  return h + '</div>';
}

function orders(ctx) {
  const {s} = ctx, full = s.orders.length >= S.maxOrders(s);
  let h = `<div class="ttl"><h3>${esc(W.UI.orders)} ${s.orders.length}/${S.maxOrders(s)}</h3><span class="dim sm">${esc(W.UI.ordersHint)}</span></div>`;
  s.orders.forEach((o, i) => {
    const what = o.kind === 'bury' ? `${W.ACTION.bury}: ${W.who(s.people[o.target])}` : W.UI.carryTo(o.target);
    h += `<div class="ord"><span>${esc(what)} · ${esc(W.UI.helperFrom(o.from))}</span>${btn('✕', {act: {type: 'cancelOrder', index: i}, cls: 'pin', s})}</div>`;
  });
  return h + `<div class="row2">${btn(W.UI.orderBury, {ui: 'pick', data: {kind: 'bury'}, off: full})}${btn(W.UI.orderCarry, {ui: 'pick', data: {kind: 'carry'}, off: full})}</div>`;
}

function pins(ctx) {
  const {s} = ctx;
  const names = s.pins.map(p => (p.kind === 'household' ? W.PLACE[p.id] : W.NAME[s.people[p.id].named] || W.who(s.people[p.id])));
  return `<div class="ttl"><h3>${esc(W.UI.pins)} ${s.pins.length}/${S.tuning.pins}</h3></div><p class="${names.length ? 'pinc' : 'dim'}">${esc(names.length ? names.join(' · ') : W.UI.pinsNone)}</p>`;
}

function place(ctx, loc) {
  const {s} = ctx, here = s.at === loc, c = S.walkCost(s.at, loc), hh = s.households[loc];
  let h = `<div class="ttl"><h2>${esc(W.PLACE[loc])}</h2><span class="${here ? 'acc' : 'dim'} sm">${esc(here ? W.UI.here : W.UI.away(c))}</span></div>`;
  if (!here) h += btn(W.UI.walkHere(c), {act: {type: 'walk', to: loc}, cls: 'primary wide', s});
  const sub = a => { const k = S.cost(s, a); const bits = [k.hours ? W.fmtH(k.hours) : W.UI.free];
    if (k.medicine) bits.push(W.UI.costMedicine(k.medicine)); if (k.rations) bits.push(W.UI.costRations(k.rations));
    if (k.coop) bits.push(W.UI.costCoop(k.coop)); return bits.join(' · '); };
  const act = a => btn(W.ACTION[a.type], {act: a, sub: sub(a), s});
  if (hh) {
    const pin = pinned(s, 'household', loc) ? ' ★' : '';
    h += `<div class="hh"><div class="dim">${esc(W.PLACE[loc])} ${esc(W.UI.household)}${pin} · ${esc(summary(s, loc))}</div>` +
      `<div class="${hh.quarantined ? 'warn' : 'dim'}">${esc(W.HUNGER[hh.hunger])}${hh.quarantined ? ' · ' + esc(W.UI.quarantined) : ''} · ${esc(W.UI.willingness(hh.known ? hh.willingness : null))}</div></div>`;
    if (!hh.fled) {
      h += `<div class="row3">${act({type: 'examine', household: loc})}${act({type: 'deliver', household: loc})}` +
        (hh.quarantined ? btn(W.ACTION.lift, {act: {type: 'lift', household: loc}, sub: W.UI.free, s}) : act({type: 'quarantine', household: loc})) + '</div>';
    }
  } else if (loc === 'well') h += `<p class="dim">${esc(W.UI.nobodyWell)}</p>`;
  else if (loc === 'sick') h += `<p class="dim">${esc(W.UI.sickHouse)}</p>`;
  if (loc === 'church' && S.massAhead(s)) {
    h += `<p class="dim sm">${esc(W.UI.massDay)}</p>` + btn(W.ACTION.cancelMass, {act: {type: 'cancelMass'}, sub: sub({type: 'cancelMass'}), cls: 'wide', s});
  }
  const people = pinFirst(s.people.filter(v => S.placeOf(v) === loc && v.state !== 'fled' && !(v.state === 'dead' && v.buried)), v => pinned(s, 'villager', v.id));
  if (loc === 'sick' && !people.length) h += `<p class="faint">${esc(W.UI.noPatients)}</p>`;
  for (const v of people) {
    const acts = [];
    if (S.ill(v)) { acts.push({type: 'tend', villager: v.id}); if (!v.inSick) acts.push({type: 'move', villager: v.id}); }
    if (S.body(v)) acts.push({type: 'bury', villager: v.id});
    const mk = shownMark(v);
    const word = v.state === 'dead' ? W.UI.unburied : W.STATE[v.state] + (v.tended ? ', ' + W.UI.tendedToday : '') + (v.fever ? ', ' + W.UI.fever : '');
    const pin = pinned(s, 'villager', v.id) ? ' ★' : '';
    h += `<div class="pv" data-villager-row="${v.id}"><i class="sd s-${stateClass(v)}${mk ? ' mk' : ''}"></i><div class="who"><b class="${v.named ? '' : 'un'}">` +
      `${esc(name(ctx, v))}${pin}${loc === 'sick' ? ' · ' + esc(W.PLACE[v.home]) : ''}</b><span class="${mk ? 'mark' : 'dim'}">${esc(word)}${mk ? ' · ' + esc(W.UI.marked(v.mark)) : ''}</span></div>` +
      `<div class="vacts">${acts.map(act).join('')}</div></div>`;
  }
  return h;
}

function picker(ctx) {
  const {s, ui} = ctx, p = ui.picker;
  let h = '';
  if (p.list) {
    h = orders(ctx);
  } else if (p.target == null) {
    if (p.kind === 'bury') {
      h = `<h2>${esc(W.UI.pickBury)}</h2>`;
      const bodies = s.people.filter(v => S.body(v) && !s.orders.some(o => o.kind === 'bury' && o.target === v.id));
      h += bodies.length ? bodies.map(v => btn(`${W.Who(v)} · ${W.PLACE[S.placeOf(v)]}`, {ui: 'pickTarget', data: {target: v.id}, cls: 'wide'})).join('') : `<p class="dim">${esc(W.UI.nothing)}</p>`;
    } else {
      h = `<h2>${esc(W.UI.pickCarry)}</h2>`;
      h += pinFirst(S.HOUSEHOLDS.filter(x => !s.households[x].fled && S.members(s, x).some(S.alive)), x => pinnedAt(s, x)).map(x => {
        const hh = s.households[x];
        return btn(`${W.PLACE[x]} · ${W.HUNGER[hh.hunger]}${hh.quarantined ? ' · ' + W.UI.quarantined : ''}`, {ui: 'pickTarget', data: {target: x}, cls: 'wide'});
      }).join('');
    }
  } else {
    h = `<h2>${esc(W.UI.pickFrom)}</h2>`;
    for (const x of pinFirst(S.HOUSEHOLDS, x => pinnedAt(s, x))) {
      const hh = s.households[x];
      if (hh.fled) continue;
      const a = {type: 'order', kind: p.kind, target: p.target, from: x};
      h += btn(`${W.PLACE[x]} · ${W.UI.willingness(hh.known ? hh.willingness : null)}`, {act: a, cls: 'wide', s});
    }
  }
  return h + btn(p.list ? W.UI.close : W.UI.cancel, {ui: 'closePicker', cls: 'ghost wide'});
}
