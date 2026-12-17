/* The HTML panel over the Phaser map (README 5.1, 6.3): at dawn and in the day one scrolling list (work orders, Last night, a row
   per household with its people as icons and its action icons), or the dilemma card in its place; the dusk lines; the order picker.
   It never works out a rule: it asks the simulation's query helpers and sends actions.
   Every button carries its action as data attributes (data-act="tend" data-villager="7"), which the tests click; buttons that
   only change the view carry data-ui. It never uses data-g, which the engine reserves. Every word comes from text.js; every icon
   from icons.js. */
import * as S from '../sim/index.js';
import * as W from './text.js';
import * as I from './icons.js';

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
    o[k] = v;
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
  if (d.target != null) a.target = a.kind === 'bury' ? +d.target : d.target;
  return a;
}

const shownMark = v => S.alive(v) && !S.ill(v) && v.state !== 'recovered' && v.mark;
/* A villager's state as the panel shows it (incubating is hidden: it reads as healthy, or marked). */
const look = v => (S.body(v) ? 'dead' : v.state === 'critical' || v.state === 'sick' || v.state === 'recovered' ? v.state
  : shownMark(v) ? 'mark' : 'healthy');
/* Who is shown at a place: everyone there but the fled and the buried. */
const peopleAt = (s, loc) => s.people.filter(v => S.placeOf(v) === loc && v.state !== 'fled' && !(v.state === 'dead' && v.buried));

export function createPanel(root, {onAction, onUi}) {
  const scrollOf = {};
  let key = '', morning = null, revealed = 0;   // morning: this morning's lines and row order, kept through the day (README 5.1)
  let holdT = null, held = null, tipT = null;

  /* Holding an action icon shows its name and cost instead of acting (README 5.1). */
  const down = e => {
    const b = e.target.closest('.aib');
    clearTimeout(holdT);
    held = null;
    if (!b) return;
    holdT = setTimeout(() => { held = b; showTip(b.dataset.tip); }, S.tuning.panel.hold);
  };
  const up = () => clearTimeout(holdT);
  const menu = e => { if (e.target.closest('.aib')) e.preventDefault(); };   // no long-press menu on a phone
  function showTip(text) {
    const bar = root.querySelector('.dbbar');
    if (!bar) return;
    let el = bar.querySelector('.dbtip');   // above the button bar, inside the panel in both orientations
    if (!el) { el = document.createElement('div'); el.className = 'dbtip'; el.setAttribute('role', 'status'); bar.appendChild(el); }
    el.textContent = text;
    clearTimeout(tipT);
    tipT = setTimeout(() => el.remove(), S.tuning.panel.tip);
  }
  const click = e => {
    if (e.target.classList.contains('dbmodal')) { onUi('closePicker', {}); return; }   // a tap beside the picker closes it
    const b = e.target.closest('button[data-act], button[data-ui], .rep[data-ui]');
    if (!b || !root.contains(b)) return;
    if (held && held === b) { held = null; return; }   // the end of a hold: the name showed, nothing is done
    held = null;
    if (b.dataset.act) onAction(actionOf(b));
    else onUi(b.dataset.ui, b.dataset);
  };
  root.addEventListener('click', click);
  root.addEventListener('pointerdown', down);
  const ENDS = ['pointerup', 'pointercancel', 'pointerleave'];   // the end of a press: no hold
  for (const t of ENDS) root.addEventListener(t, up);
  root.addEventListener('contextmenu', menu);

  function render(s, ui) {
    const sc = root.querySelector('.scroll');
    if (sc) scrollOf[key] = sc.scrollTop;
    const wife = S.edwinsWife(s.people);
    if ((ui.phase === 'dawn' || ui.phase === 'day') && (!morning || morning.day !== s.day)) morning = morningOf(s);   // once a dawn
    const ctx = {s, ui, wifeId: wife ? wife.id : -1, morning, live: ui.phase === 'day'};
    // the view the panel shows: the dilemma card takes the whole panel in place of the list until it is answered (README 5.1)
    const view = ui.phase === 'dawn' && s.cards.length ? 'card' : ui.phase === 'dawn' || ui.phase === 'day' ? 'list' : ui.phase;
    key = view + ':' + s.day;
    let body = '', bar = '';
    if (view === 'card') body = card(ctx, s.cards[0]);
    else if (view === 'list') body = list(ctx);
    if (ui.phase === 'dawn') bar = btn(W.ACTION.startDay, {act: {type: 'startDay'}, cls: 'primary', s});
    else if (ui.phase === 'day') {
      bar = btn(W.UI.ordersBtn(s.orders.length, S.maxOrders(s)), {ui: 'orders'}) + btn(W.ACTION.endDay, {act: {type: 'endDay'}, cls: 'strong', s});
    } else if (ui.phase === 'dusk') {
      body = `<div class="ttl"><h2>${esc(W.UI.duskSub)}</h2><span class="dim sm">${esc(W.UI.day(ui.dusk.day))}</span></div>` +
        ui.dusk.lines.map((t, i) => `<div class="dl${ui.motion ? ' anim' : ''}" style="animation-delay:${(0.3 + i * 0.35).toFixed(2)}s"><i></i><span>${esc(t)}</span></div>`).join('');
      bar = btn(W.UI.sleep, {ui: 'sleep', cls: 'primary'});
    } else if (ui.phase === 'reckoning') bar = btn(W.UI.continue, {ui: 'continue', cls: 'primary'});
    root.className = 'dbp phase-' + ui.phase;
    root.innerHTML = (body ? `<div class="scroll">${body}</div>` : '') + (ui.msg ? `<div class="dbtoast" role="status">${esc(ui.msg)}</div>` : '') +
      `<div class="dbbar">${bar}</div>` + (ui.picker ? `<div class="dbmodal"><div class="dbcard">${picker(ctx)}</div></div>` : '');
    const now = root.querySelector('.scroll');
    if (!now) return;
    now.scrollTop = scrollOf[key] || 0;
    // a map tap or a Last night line asks once to bring the chosen place's row into view (ui.scrollAsks counts those asks)
    if (ui.scrollAsks !== revealed) {
      revealed = ui.scrollAsks;
      const el = now.querySelector('.hr.sel, .note');
      if (el && (el.offsetTop < now.scrollTop || el.offsetTop + el.offsetHeight > now.scrollTop + now.clientHeight)) now.scrollTop = el.offsetTop - 6;
    }
  }

  return {render, destroy() {
    clearTimeout(holdT); clearTimeout(tipT);
    root.removeEventListener('click', click);
    root.removeEventListener('pointerdown', down);
    for (const t of ENDS) root.removeEventListener(t, up);
    root.removeEventListener('contextmenu', menu);
    root.innerHTML = '';
  }};
}

/* ---------------------------------------------------------------------------------------------- this morning */
/* Worked out from the state at dawn and kept through the day (README 5.1): last night's changes as lines [look, place, words],
   and the order of the rows, most urgent first, fixed for the day so a row never jumps while it is tapped. */
function morningOf(s) {
  const n = s.news, P = s.people, night = [];
  const line = (v, change, st) => night.push({look: st, house: false, place: v.home, text: W.UI.nightLine(v, change)});   // its household's row
  for (const id of n.died) line(P[id], S.body(P[id]) ? W.UI.change.diedUnburied : W.UI.change.died, 'dead');
  for (const hh of n.fled) night.push({look: 'fled', house: true, place: hh, text: W.UI.fledLine(hh)});
  for (const id of n.fell) line(P[id], W.UI.change.fell, 'sick');   // on day 1, the villager who starts Sick
  for (const id of n.critical) line(P[id], W.UI.change.critical, 'critical');
  for (const id of n.recovered) line(P[id], W.UI.change.recovered, 'recovered');
  // urgency, a build choice (README 5.1): Critical, then bodies, then Sick, hunger, marks; ties keep the village's order
  const rank = loc => {
    const ppl = peopleAt(s, loc), c = st => ppl.filter(v => look(v) === st).length;
    return c('critical') * 1000 + c('dead') * 100 + c('sick') * 10 + (s.households[loc] && s.households[loc].hunger ? 5 : 0) + c('mark') * 0.1;
  };
  const order = [...S.HOUSEHOLDS, 'sick'].map((loc, i) => [loc, rank(loc), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).map(([loc]) => loc);
  return {day: s.day, night, order};
}

/* ---------------------------------------------------------------------------------------------- the list */
function list(ctx) {
  const {s, ui, morning} = ctx;
  let h = note(ctx) + orders(ctx) + `<p class="hint faint sm">${esc(W.UI.hint)}</p>`;
  h += `<h3 class="rgh">${esc(W.UI.night)}</h3>`;
  h += morning.night.length ? morning.night.map(L => `<div class="rep${ui.sel === L.place ? ' sel' : ''}" data-ui="select" data-place="${esc(L.place)}">` +
    `${L.house ? I.house(L.look, 20) : I.person(L.look, 20)}<span>${esc(L.text)}</span></div>`).join('') : `<p class="dim">${esc(W.UI.noNews)}</p>`;
  h += '<div class="rows">';
  for (const loc of morning.order) {
    if (loc === 'sick' ? !peopleAt(s, 'sick').length : s.households[loc].fled) continue;   // a fled household has no row
    h += row(ctx, loc);
  }
  return h + '</div>';
}

/* A short note at the top for a chosen place with no row: the Well, an empty Sick-house, a household that fled (README 5.1). */
function note(ctx) {
  const {s, ui} = ctx, loc = ui.sel;
  let t = null;
  if (loc === 'well') t = W.UI.nobodyWell;
  else if (loc === 'sick' && !peopleAt(s, 'sick').length) t = `${W.UI.sickHouse} ${W.UI.noPatients}`;
  else if (s.households[loc] && s.households[loc].fled) t = W.UI.fledHere(loc);
  return t ? `<p class="note">${esc(t)}</p>` : '';
}

/* Work orders: a folded section, open at dawn and folded in the day (README 5.1). */
function orders(ctx) {
  const {s, ui} = ctx, open = ui.ordersOpen;
  const h = `<button type="button" class="rgrp${open ? ' open' : ''}" data-ui="ordersFold" aria-expanded="${open}">` +
    `${esc(W.UI.ordersHead(s.orders.length, S.maxOrders(s)))}</button>`;
  return open ? h + `<div class="rgl orders">${orderList(ctx)}</div>` : h;
}

function orderList(ctx) {
  const {s} = ctx, full = s.orders.length >= S.maxOrders(s);
  let h = '';
  s.orders.forEach((o, i) => {
    const what = o.kind === 'bury' ? `${W.ACTION.bury}: ${W.who(s.people[o.target])}` : W.UI.carryTo(o.target);
    h += `<div class="ord"><span>${esc(what)} · ${esc(W.UI.helperFrom(o.from))}</span>${btn('✕', {act: {type: 'cancelOrder', index: i}, cls: 'x', s})}</div>`;
  });
  return h + `<div class="row2">${btn(W.UI.orderBury, {ui: 'pick', data: {kind: 'bury'}, off: full})}${btn(W.UI.orderCarry, {ui: 'pick', data: {kind: 'carry'}, off: full})}</div>` +
    `<div class="faint sm">${esc(W.UI.ordersHint)}</div>`;
}

/* A household's state for its house icon: the most urgent thing about it. */
function houseLook(s, loc) {
  const hh = s.households[loc];
  if (!hh) return 'healthy';
  if (hh.quarantined) return 'quarantined';
  const ppl = peopleAt(s, loc);
  if (ppl.some(S.body)) return 'dead';
  if (hh.hunger) return 'hunger';
  if (ppl.some(S.ill)) return 'sick';
  return 'healthy';
}

/* One row: a house icon, the name, tags, the household's action icons; its people as icons; the bubble of a tapped person. */
function row(ctx, loc) {
  const {s, ui, live} = ctx, hh = s.households[loc], ppl = peopleAt(s, loc);
  const tags = hh ? [hh.hunger ? W.HUNGER[hh.hunger] : null, hh.quarantined ? W.UI.quarantined : null].filter(Boolean) : [];
  const acts = !live || !hh ? [] : [s.at === loc ? null : {type: 'walk', to: loc}, {type: 'examine', household: loc}, {type: 'deliver', household: loc},
    hh.quarantined ? {type: 'lift', household: loc} : {type: 'quarantine', household: loc}].filter(Boolean);
  let h = `<div class="hr${ui.sel === loc ? ' sel' : ''}" data-row="${loc}"><div class="hrt">${I.house(houseLook(s, loc), 20)}<b>${esc(W.PLACE[loc])}</b>` +
    tags.map(t => `<span class="tag">${esc(t)}</span>`).join('') + (acts.length ? `<span class="aiset">${acts.map(a => icon(ctx, a)).join('')}</span>` : '') + '</div>';
  if (loc === 'church' && S.massAhead(s)) {
    h += `<p class="dim sm">${esc(W.UI.massDay)}</p>` + (live ? btn(W.ACTION.cancelMass, {act: {type: 'cancelMass'}, sub: cost(s, {type: 'cancelMass'}), cls: 'wide', s}) : '');
  }
  h += `<div class="ppl">` + (ppl.map(v => `<button type="button" class="pi${ui.bubble === v.id ? ' on' : ''}" data-ui="person" data-person="${v.id}" ` +
    `aria-label="${esc(name(ctx, v) + ', ' + stateWord(v))}" aria-expanded="${ui.bubble === v.id}">${I.person(look(v), 24)}` +
    `${v.named ? `<em>${esc(W.SHORT[v.named])}</em>` : ''}</button>`).join('') || `<span class="faint sm">${esc(W.householdLine(S.tally(s, loc), []))}</span>`) + '</div>';
  const v = ui.bubble != null ? s.people[ui.bubble] : null;
  if (v && ppl.includes(v)) h += bubble(ctx, v);
  return h + '</div>';
}

/* A tapped person's bubble: who, their state, the reason for an exposure mark, their action icons in the day (README 5.1). */
function bubble(ctx, v) {
  const {live} = ctx, mk = shownMark(v);
  const acts = !live ? [] : [...(S.ill(v) ? [{type: 'tend', villager: v.id}, ...(v.inSick ? [] : [{type: 'move', villager: v.id}])] : []),
    ...(S.body(v) ? [{type: 'bury', villager: v.id}] : [])];
  return `<div class="bub" data-villager-row="${v.id}"><div class="who"><b class="${v.named ? '' : 'un'}">${esc(name(ctx, v))}` +
    `${v.inSick ? ' · ' + esc(W.PLACE[v.home]) : ''}</b><span class="${mk ? 'mark' : 'dim'}">${esc(stateWord(v))}${mk ? ' · ' + esc(W.UI.marked(v.mark)) : ''}</span></div>` +
    (acts.length ? `<span class="aiset">${acts.map(a => icon(ctx, a)).join('')}</span>` : '') + '</div>';
}

/* An action icon: a tap acts at once (or says why not), holding it shows its name and cost. Walk is amber, with its hours. */
function icon(ctx, a) {
  const {s} = ctx, why = S.why(s, a), walk = a.type === 'walk', hours = walk ? S.walkCost(s.at, a.to) : 0;
  const label = walk ? W.UI.walk : W.ACTION[a.type];
  const tip = W.UI.iconTip(label, walk ? W.fmtH(hours) : cost(s, a));
  return `<button type="button" class="aib${walk ? ' walk' : ''}${why ? ' off' : ''}"${attrs({act: a.type, ...flat(a)})}${why ? ' aria-disabled="true"' : ''} ` +
    `aria-label="${esc(label)}" title="${esc(tip)}" data-tip="${esc(tip)}">${I.action(a.type)}` +
    `${walk ? `<em>${esc(W.fmtHours(hours))}</em>` : ''}</button>`;
}

function cost(s, a) {
  const k = S.cost(s, a), bits = [k.hours ? W.fmtH(k.hours) : W.UI.free];
  if (k.medicine) bits.push(W.UI.costMedicine(k.medicine));
  if (k.rations) bits.push(W.UI.costRations(k.rations));
  if (k.coop) bits.push(W.UI.costCoop(k.coop));
  return bits.join(' · ');
}

/* ---------------------------------------------------------------------------------------------- pieces */
function name(ctx, v) {
  if (v.named) return `${W.NAME[v.named]}, ${W.ROLE[W.ROLE_OF[v.named]]}`;
  return v.id === ctx.wifeId ? W.UI.wife : v.adult ? W.UI.adult : W.UI.child;
}

function stateWord(v) {
  if (v.state === 'dead') return W.UI.unburied;
  return W.STATE[v.state] + (v.tended ? ', ' + W.UI.tendedToday : '') + (v.fever ? ', ' + W.UI.fever : '') + (v.inSick ? ', ' + W.UI.inSick : '');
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

function picker(ctx) {
  const {s, ui} = ctx, p = ui.picker;
  let h = '';
  if (p.list) {
    h = `<div class="ttl"><h3>${esc(W.UI.ordersHead(s.orders.length, S.maxOrders(s)))}</h3></div>` + orderList(ctx);
  } else if (p.target == null) {
    if (p.kind === 'bury') {
      h = `<h2>${esc(W.UI.pickBury)}</h2>`;
      const bodies = s.people.filter(v => S.body(v) && !s.orders.some(o => o.kind === 'bury' && o.target === v.id));
      h += bodies.length ? bodies.map(v => btn(`${W.Who(v)} · ${W.PLACE[S.placeOf(v)]}`, {ui: 'pickTarget', data: {target: v.id}, cls: 'wide'})).join('') : `<p class="dim">${esc(W.UI.nothing)}</p>`;
    } else {
      h = `<h2>${esc(W.UI.pickCarry)}</h2>`;
      h += S.HOUSEHOLDS.filter(x => !s.households[x].fled && S.members(s, x).some(S.alive)).map(x => {
        const hh = s.households[x];
        return btn(`${W.PLACE[x]} · ${W.HUNGER[hh.hunger]}${hh.quarantined ? ' · ' + W.UI.quarantined : ''}`, {ui: 'pickTarget', data: {target: x}, cls: 'wide'});
      }).join('');
    }
  } else {
    h = `<h2>${esc(W.UI.pickFrom)}</h2>`;
    for (const x of S.HOUSEHOLDS) {
      const hh = s.households[x];
      if (hh.fled) continue;
      const a = {type: 'order', kind: p.kind, target: p.target, from: x};
      h += btn(`${W.PLACE[x]} · ${W.UI.willingness(hh.known ? hh.willingness : null)}`, {act: a, cls: 'wide', s});
    }
  }
  return h + btn(p.list ? W.UI.close : W.UI.cancel, {ui: 'closePicker', cls: 'ghost wide'});
}
