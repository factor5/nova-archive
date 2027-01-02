/* Wildward: the game's HTML (README section 7): the panel below the map, or beside it on a wide screen, with the wave, the
   people, the tools and one large button; and on the map the places to tap, the labels of the ways in, the report and the key.
   It shows the run and turns taps into the run's own calls (sim/run.js); no rule is decided here. */
import {MAP} from '../sim/map.js';
import {KEY, LABEL, MORE, SOON, TURN, coming, comingBy, deeds, hint, news} from './text.js';
import {pictured, toolPicture} from './built.js';
import {portrait} from './creatures.js';
import {makeCards} from './cards.js';
import {samPicture} from './sam.js';
import {SAYS} from './diary.js';
import {KEY_SPAN, landAt} from '../tuning.js';

const ICON = 30, SMALL = 22, HELD = 54;   // CSS pixels: a picture in the key and on a tool's button; one in a label; the tool in the player's hand
const LATE = 1;   // seconds of the wave before the button of the turn can be pressed: it takes the place of another, and there is no way back
const SLIP = 10, NEAR = 48;   // CSS pixels: a tap that moves farther is a drag; a held tool goes to a junction this near
const NAME = {light1: 'Light 1', light2: 'Light 2', siren: 'Siren', barricade: 'Barricade', trap: 'Trap', siren2: 'Siren 2'};
const TRAP = 'The trap closes by itself on the first animal that steps in.';
const spans = t => ({barricade: 44, trap: 40}[t.kind] ?? 32);   // how many of the map's units its picture shows
const density = () => Math.min(2, window.devicePixelRatio || 1);
/* Paints a small picture: `span` of the map's units across `size` CSS pixels. */
function picture(cv, size, span, paint) {
  const side = Math.round(size * density()), c = cv.getContext('2d');
  cv.width = cv.height = side;
  cv.style.width = cv.style.height = size + 'px';
  c.translate(side / 2, side / 2); c.scale(side / span, side / span);
  paint(c);
}

/* run; story (sim/story.js); look(): the look (lookAt, ../tuning.js) that the map has; sam(): whether Sam is there; done(): the run has ended by the last
   report's button or, with the diary, its last page's; told, town, harms, places, saves, keeps, toStart: see cards.js. */
export function makePanel(layer, run, story, {look, sam, done, told, town, harms, places, saves, keeps, toStart}) {
  const {waves} = story;
  /* Every place where a tool may stand, and its name for a screen reader. */
  const stands = Object.fromEntries([...run.junctions.map((id, i) => [id, {...MAP.nodes[id], label: `Junction ${i + 1}`}]), ...run.deadEnds.map((id, i) => [id, {...MAP.nodes[id], label: `Dead end ${i + 1}`}]),
    ...Object.entries(run.spots).map(([id, {x, y}]) => [id, {x, y, label: id.replace('bridge', 'Bridge ').replace('mouth', 'Mouth of dead end ')}])]);
  const root = document.createElement('div');
  root.className = 'dz';
  root.innerHTML = `<div class="dzmap"></div>
    <div class="dzon">${Object.entries(stands).map(([id, {label}]) => `<button type="button" class="dzspot" data-node="${id}" aria-label="${label}"></button>`).join('')}
      ${Object.keys(LABEL).map(id => `<div class="dzfrom" role="img" data-from="${id}"></div>`).join('')}<canvas class="dzheld" aria-hidden="true" hidden></canvas></div>
    <div class="dzpanel">
      <div class="dzhud"><span>Wave <b data-is="wave"></b> of ${waves.length}</span><span>People <b data-is="people"></b></span><button type="button" class="dzbtn dzfast" data-do="fast" aria-label="Double speed while held" aria-pressed="false"><svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true"><path d="M1 1l9 7-9 7zM12 1l9 7-9 7z" fill="currentColor"/></svg></button><button type="button" class="dzbtn" data-do="key">Key</button></div>
      <p class="dzinfo" aria-live="polite"></p>
      <div class="dztools">${run.tools.map(t => `<button type="button" class="dzbtn dztool" data-tool="${t.id}"><canvas aria-hidden="true"></canvas><b>${NAME[t.id]}</b><span></span></button>`).join('')}</div>
      <button type="button" class="gbtn dzgo" data-do="go"></button>
    </div>
    <div class="dzcard dzreport" role="region" aria-label="Report" hidden></div>
    <div class="dzcard dzstory" role="region" aria-label="Story" hidden></div>
    <div class="dzcard dzkeys" role="region" aria-label="Key" hidden><ul class="dzkey" aria-label="What the map shows">${KEY.map(k => `<li><canvas data-key="${k.id}" aria-hidden="true"></canvas>${k.label}</li>`).join('')}</ul>
      <button type="button" class="gbtn" data-do="key">Close the key</button></div>`;
  layer.appendChild(root);
  const $ = q => root.querySelector(q), all = q => [...root.querySelectorAll(q)];
  let chosen = 'light1', moving = false, key = false, fast = false, said = '', group = 0, soon = false, seen = 0, last = '', placed = null;   // said: the latest news of the wave; placed: the tool that the last tap put down
  let drag = null, dragged = false, side = false;   // side: the map lies on its side; drag: {id, x, y, held, node}: a tool under the finger, held once it has moved, and the free junction it would go to
  const cards = makeCards($('.dzstory'), run, story, {told, look, turned: () => side, town, harms, places, saves, keeps, toStart});
  const pictures = {};   // what each tool's button shows now
  const tool = id => run.tools.find(t => t.id === id);
  const offered = () => run.phase === 'wave' && run.turn !== null && run.down === null, quiet = () => run.phase === 'wave' && run.down !== null, pressable = () => offered() && run.world.t - run.turn >= LATE;
  const waiting = () => run.tools.find(t => run.ready(t) && !t.at);   // the next one that has no place yet

  /* Before a wave: choose a tool, then tap a place for it; a tap on the chosen light switches it. During a wave a tap switches a light,
     sounds the siren or closes the barricade at once, unless the player is moving one. */
  function tapTool(id) {
    const t = tool(id);
    if (run.phase === 'prepare') { if (chosen === id && t.kind === 'light') run.toggle(id); chosen = id; }
    else if (moving) { if (run.ready(t)) chosen = chosen === id ? null : id; }   // not the closed barricade or the full trap
    else if (t.kind === 'light') run.toggle(id);
    else if (t.kind === 'siren') run.blast(id);
    else if (t.kind === 'barricade') run.close();
    else if (run.ready(t)) said = TRAP;
  }
  function tapSpot(node) {
    const there = run.tools.find(t => t.at === node);
    if (there) return tapTool(there.id);
    if (!chosen || !run.place(chosen, node)) return;
    placed = chosen;
    if (run.phase === 'wave') { moving = false; chosen = null; }
    else chosen = waiting()?.id ?? chosen;
  }
  function go() {
    if (drag?.held) return;   // another finger or a key: first the tool in the hand
    const card = cards.now();
    if (run.phase === 'fled') { card.main[1](); seen = run.world.log.length; group = run.group; soon = run.soon; said = ''; }
    else if (card) { card.main[1]?.(); ready(); }
    else if (run.phase === 'prepare') { run.start(); chosen = null; moving = false; said = ''; group = 0; seen = run.world.log.length; }
    else if (offered()) { if (pressable()) run.lay(); }
    else if (run.phase === 'wave') { moving = !moving && run.moves > 0; chosen = null; }
    else if (run.phase === 'report' && !cards.lastPage()) { run.next(); ready(); if (run.phase === 'over') done(); }
  }
  function ready() { chosen = (waiting() || run.tools[0]).id; }   // a wave is about to be prepared

  /* A dead end, its mouth and the next junction lie so close that their places overlap: the finger means the nearest. */
  const under = e => { const far = s => { const b = s.getBoundingClientRect(); return Math.hypot(b.x + b.width / 2 - e.clientX, b.y + b.height / 2 - e.clientY); }; return all('.dzspot').filter(s => !s.disabled).reduce((a, b) => far(b) < far(a) ? b : a); };

  /* Dragging: a tool, from the map or from its button, goes to the junction it is let go on; anywhere else nothing changes. During
     a wave that is one of its moves, the same as with the large button. */
  const picked = el => el.dataset.tool || run.tools.find(t => t.at && t.at === el.dataset.node)?.id;
  function letGo() { drag = null; $('.dzheld').hidden = true; }
  root.addEventListener('pointerdown', e => {
    dragged = false;
    const on = e.target.closest('button'), b = on?.dataset.node ? under(e) : on, id = b && !b.disabled && picked(b);
    if (!id || !run.ready(tool(id)) || !e.isPrimary || !['prepare', 'wave'].includes(run.phase)) return;
    drag = {id, x: e.clientX, y: e.clientY, held: false, node: null};
    b.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove', e => {
    if (!drag || !e.isPrimary) return;
    if (!drag.held) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLIP) return;
      dragged = true;
      if (run.phase === 'wave' && !run.moves) { drag = null; said = 'No moves left in this wave.'; return refresh(); }
      const t = tool(drag.id);
      drag.held = true;
      chosen = null; placed = null;
      picture($('.dzheld'), HELD, spans(t), c => toolPicture(c, pictured(t), look().age));
    }
    const on = $('.dzon').getBoundingClientRect(), x = e.clientX - on.left, y = e.clientY - on.top;
    const far = s => Math.hypot(parseFloat(s.style.left) - x, parseFloat(s.style.top) - y);
    const near = all('.dzspot').filter(s => run.places(tool(drag.id)).includes(s.dataset.node) && !run.tools.some(t => t.at === s.dataset.node && t.id !== drag.id)).reduce((a, b) => far(b) < far(a) ? b : a);
    const there = far(near) < NEAR && near.dataset.node !== tool(drag.id).at ? near : null, held = $('.dzheld');
    drag.node = there?.dataset.node ?? null;
    Object.assign(held.style, {left: there ? there.style.left : x + 'px', top: there ? there.style.top : y + 'px'});
    held.hidden = false;
    refresh();
  });
  root.addEventListener('pointerup', e => {
    if (!drag || !e.isPrimary) return;
    const {id, held, node} = drag;
    letGo();
    if (!held) return;   // a tap: the click does it
    if (node && run.place(id, node)) { placed = id; moving = false; }
    if (run.phase === 'prepare') chosen = (waiting() || tool(id)).id;
    refresh();
  });
  for (const lost of ['pointercancel', 'lostpointercapture']) root.addEventListener(lost, e => { if (e.isPrimary && drag) { letGo(); refresh(); } });

  /* The wave waits while the key covers the map, and while the player moves a tool: it is in the hand, or being chosen. */
  const held = () => key || (run.phase === 'wave' && (moving || !!drag?.held));

  /* The speed button works only while it is held, by a finger or by Space or Enter. The end is heard on the window, so that it also
     counts when the finger has left the button or the game has been paused meanwhile. */
  const quick = $('.dzfast'), ends = new AbortController(), quicken = on => { if (fast !== on) { fast = on; refresh(); } };
  let finger = null;
  quick.addEventListener('pointerdown', e => { if (e.button === 0) { finger = e.pointerId; quicken(true); } });
  quick.addEventListener('contextmenu', e => e.preventDefault());   // a long press opens no menu
  quick.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') quicken(true); });
  quick.addEventListener('blur', () => { if (finger === null) quicken(false); });
  const release = e => { if (e.pointerId === finger) { finger = null; quicken(false); } };
  for (const end of ['pointerup', 'pointercancel']) window.addEventListener(end, release, {signal: ends.signal});
  window.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { if (finger === null) quicken(false); } }, {signal: ends.signal});
  window.addEventListener('blur', () => { finger = null; quicken(false); }, {signal: ends.signal});

  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || (dragged && e.detail)) { dragged = false; return; }   // the click that ends a drag is no tap; a key press (detail 0) is
    placed = null;
    if (b.dataset.tool) tapTool(b.dataset.tool);
    else if (b.dataset.node) tapSpot(e.detail ? under(e).dataset.node : b.dataset.node);
    else if (b.dataset.do === 'key') key = !key;
    else if (b.dataset.do === 'go') go();
    else if (b.dataset.other) { cards.other(b.dataset.other); ready(); }
    refresh();
  });

  const state = t => {
    if (run.down !== null) return 'Off';
    if (t.kind === 'barricade' && t.used && run.world.shut) return run.world.closed() ? 'Closed' : 'Closing';
    if (t.held) return 'Full';
    if (!run.ready(t)) return t.back < waves.length ? `Wave ${t.back + 1}` : 'Used';
    if (!t.at) return 'To place';
    if (t.kind === 'light') return t.on ? 'On' : 'Off';
    return t.kind === 'siren' ? `${t.blasts} ${t.blasts === 1 ? 'blast' : 'blasts'}` : t.kind === 'trap' ? 'Ready' : 'Open';
  };
  /* What the Guardian thinks of a light or a siren at that junction, or null. */
  function disturbs(id, node) {
    const g = run.world.guardian, {kind, on} = tool(id);
    if (!g || !MAP.nodes[node] || !(kind === 'light' ? on : kind === 'siren') || !g.near(kind, node)) return null;
    return kind === 'light' ? `${NAME[id]} shines on the Guardian there, and annoys it.` : `The Guardian hears ${NAME[id]} there, and a blast enrages it.`;
  }
  function info() {
    const waits = held() ? 'The game waits. ' : '';
    if (drag?.held) return `${waits}${drag.node && disturbs(drag.id, drag.node) || 'Let go on a ring. Anywhere else, it stays where it was.'}`;
    if (cards.now()) return '';
    if (run.phase === 'prepare') {
      const t = chosen && tool(chosen), after = run.after() ? `Then ${hint(run.after())}.` : 'This is the last wave.';
      const put = placed ? tool(placed) : t, warning = put?.at && disturbs(put.id, put.at);
      if (warning) return warning;
      if (!t || !run.ready(t)) return after;
      if (t.kind === 'barricade') return t.at ? `Tap it during the wave to close it. ${after}` : 'The barricade goes on a bridge, or at the mouth of a dead end. Tap a ring.';
      if (t.kind === 'trap') return t.at ? `It closes by itself. ${after}` : `${TRAP} Tap a ring.`;
      return !t.at ? `${after} Tap a ring to place ${NAME[t.id]}.` : t.kind === 'light' ? `${after} Tap ${NAME[t.id]} again to switch it ${t.on ? 'off' : 'on'}.` : after;
    }
    if (quiet()) return TURN.quiet;
    if (moving) return waits + (chosen ? 'Now tap the ring to move it to.' : 'Tap the tool that you want to move.');
    if (offered()) return TURN.offered;
    if (run.phase === 'wave') return said || `${tool('barricade').given ? 'Tap a tool to use it.' : tool('siren').given ? 'Tap a light to switch it, or the siren to sound it.' : 'Tap a light to switch it.'}${run.moves ? ` Drag a tool to move it (${run.moves} left).` : ''}`;
    return '';
  }
  const GO = {prepare: () => `Start wave ${run.wave + 1}`, wave: () => offered() ? TURN.button : quiet() ? '' : moving ? 'Do not move' : run.moves ? `Move a tool (${run.moves} left)` : 'No moves left', report: () => !told && run.wave + 1 === waves.length ? 'See the result' : run.wave + 1 === waves.length || story.ends(run.wave) ? 'End the chapter' : 'Prepare the next wave', chapter: () => '', fled: () => '', over: () => ''};

  /* Brings the HTML up to date with the run; cheap when nothing has changed. */
  function refresh() {
    if (offered() && moving) { moving = false; chosen = null; }   // the turn has taken its button
    if (['report', 'fled', 'over'].includes(run.phase) || quiet()) { moving = false; chosen = null; if (drag) letGo(); }
    const {log, records} = run.world;
    for (; seen < log.length; seen++) said = news(log[seen], records[log[seen].id]) || said;
    if (soon !== run.soon) { soon = run.soon; if (soon) said = SOON; }
    if (group !== run.group) { group = run.group; if (group) said = MORE; }
    const card = cards.now(), covered = key || !!card;
    const now = JSON.stringify([card, run.expected().map(g => g.length), run.group, run.soon, run.phase, run.wave, run.people, run.moves, chosen, moving, key, fast, said, drag?.held, drag?.node, placed, run.tools.map(t => [t.at, t.on, t.blasts, t.used, t.held]), !!run.world.shut, run.world.closed(), !!run.world.guardian, !!run.world.giant, run.turn, run.down, pressable()]);
    if (now === last) return;
    last = now;
    root.dataset.phase = run.phase;
    $('[data-is=wave]').textContent = run.wave + 1;
    $('[data-is=people]').textContent = run.people;
    const words = info();
    if ($('.dzinfo').innerHTML !== words) $('.dzinfo').innerHTML = words;
    $('.dzfast').setAttribute('aria-pressed', fast);
    const n = run.tools.filter(t => t.given).length;
    $('.dztools').style.setProperty('--n', n);
    $('.dztools').toggleAttribute('data-six', n > 5);
    for (const t of run.tools) {
      $(`[data-tool=${t.id}]`).hidden = !t.given;
      const b = $(`[data-tool=${t.id}]`), what = pictured(t), {age} = look();
      b.querySelector('span').textContent = state(t);
      b.toggleAttribute('data-chosen', chosen === t.id);
      b.toggleAttribute('data-busy', (t.kind === 'barricade' && t.used && !!run.world.shut) || !!t.held);
      b.disabled = covered || run.phase === 'report' || !run.ready(t) || (run.phase === 'wave' && !moving && (!t.at || t.blasts === 0));
      if (pictures[t.id] !== what + age) { pictures[t.id] = what + age; picture(b.querySelector('canvas'), ICON, spans(t), c => toolPicture(c, what, age)); }
    }
    const placing = drag?.held ? tool(drag.id) : chosen && (run.phase === 'prepare' || moving) ? tool(chosen) : null, rings = placing && run.ready(placing) ? run.places(placing) : [];
    for (const s of all('.dzspot')) {
      const there = run.tools.find(t => t.at === s.dataset.node), free = !there && !card && rings.includes(s.dataset.node);
      s.toggleAttribute('data-free', free);
      s.toggleAttribute('data-tool-here', !!there);
      s.disabled = covered || run.phase === 'report' || !(free || (there && (run.ready(there) || there.used)));   // a tap on the closed barricade does nothing, and must not reach the light behind it
      s.setAttribute('aria-label', `${stands[s.dataset.node].label}${there ? `: ${NAME[there.id]}` : ''}`);
    }
    $('.dzgo').toggleAttribute('data-turn', offered());
    $('.dzgo').toggleAttribute('data-quiet', quiet());
    $('.dzgo').textContent = card ? card.main[0] : GO[run.phase]();
    $('.dzgo').disabled = key || (!!card && !card.main[1]) || (run.phase === 'wave' && (offered() ? !pressable() : !run.moves));
    labels();
    $('.dzkeys').hidden = !key;
    $('[data-key=guardian]').parentElement.hidden = !run.world.guardian;
    for (const [id, from] of [['alarmed', false], ['afraid', true], ['angry', true]]) $(`[data-key=${id}]`).parentElement.hidden = run.world.feels !== from;
    $('[data-key=giant]').parentElement.hidden = !run.world.giant;
    $('[data-key=sam]').parentElement.hidden = !sam();
    $('[data-key=burrower]').parentElement.hidden = !run.creatures.some(c => c.species === 'burrower');
    $(`[data-node=${MAP.lair.node}]`).toggleAttribute('data-guardian', !!run.world.guardian);   // the ring goes round it
    $('.dzreport').hidden = run.phase !== 'report' || covered;
    $('.dzstory').hidden = !card || key;
    if (card) cards.draw(card);
    if (run.phase === 'report') report();
  }

  /* At each way in: what is still to come from there, before the wave and during it, a row for each group. The row of a group whose
     turn it is not yet is paler; shortly before a later group comes, its ways in blink. */
  function labels() {
    const rows = run.expected().map(comingBy), turn = run.group + (run.soon ? 1 : 0);   // the last group whose row is not pale
    for (const el of all('.dzfrom')) {
      const here = rows.map((ways, i) => ({w: ways.find(w => w.from === el.dataset.from), later: i > turn, soon: run.soon && i === turn})).filter(r => r.w), is = JSON.stringify(here);
      el.hidden = !here.length;
      if (el.dataset.is === is) continue;
      el.dataset.is = is;
      el.toggleAttribute('data-three', here.length > 2);   // smaller, so that it covers no junction
      el.toggleAttribute('data-soon', here.some(r => r.soon));
      if (!here.length) continue;
      el.innerHTML = here.map(({w, later}) => `<div${later ? ' data-later' : ''}>${[...w.herds.map(n => ['grazers', n]), ...w.hunters ? [['hunter', w.hunters]] : [], ...w.burrowers ? [['burrower', w.burrowers]] : []].map(([s, n]) => `<span><canvas data-show="${s}" aria-hidden="true"></canvas>${n}</span>`).join('')}${w.giant ? '<span data-big>?</span>' : ''}</div>`).join('');
      el.setAttribute('aria-label', here.map(({w, later}) => (later ? 'Next group: ' : '') + coming(w)).join('. '));
      for (const cv of el.querySelectorAll('canvas')) picture(cv, SMALL, 26, c => portrait(c, cv.dataset.show));
    }
  }
  function report() {
    const {lost, creatures, seen: saw} = run.report;
    $('.dzreport').innerHTML = `<h3>Wave ${run.wave + 1}: ${lost ? `${lost} ${lost === 1 ? 'person' : 'people'} lost` : 'nobody lost'}</h3>
      <ul>${creatures.toSorted((a, b) => (b.species === 'giant') - (a.species === 'giant')).map(deeds).map(d => `<li><span role="img" aria-label="${d.who}"><canvas data-show="${d.species}"></canvas>${d.heads ?? ''}</span> ${d.did}</li>`).join('')}</ul>${sam() ? `<p class="dzsays">“${SAYS[saw]}”</p>` : ''}`;
    $('.dzsays')?.prepend(samPicture(56));
    for (const cv of all('.dzreport [data-show]')) picture(cv, SMALL + 4, 28, c => portrait(c, cv.dataset.show));
  }

  return {
    root, refresh,
    drop() { if (drag) { letGo(); refresh(); } },   // the tool in the player's hand stays where it was
    destroy() { ends.abort(); root.remove(); },
    area: $('.dzmap'),
    /* Whether the player is placing this tool, and where: at the junction it stands on or, in the player's hand, the one it would go to. */
    showing(t) {
      if (drag?.held) return t.id === drag.id ? drag.node : null;
      return t.id === chosen || t.id === placed ? t.at : null;
    },
    speed: () => fast ? 2 : 1,   // how many times faster the wave runs
    held,
    /* Puts what stands on the map where the map lies now. */
    laid(box, k, turned) {
      side = turned;
      const on = $('.dzon');
      Object.assign(on.style, {left: box.x + 'px', top: box.y + 'px', width: box.width + 'px', height: box.height + 'px'});
      const put = (el, x, y, dx, dy) => { el.style.left = (turned ? y : x) * k + 'px'; el.style.top = (turned ? MAP.width - x : y) * k + 'px'; el.style.transform = `translate(${-100 * dx}%, ${-100 * dy}%)`; };
      for (const s of all('.dzspot')) { const {x, y} = stands[s.dataset.node]; put(s, x, y, 0.5, 0.5); }
      for (const el of all('.dzfrom')) { const [x, y, dx, dy] = LABEL[el.dataset.from][turned ? 'turned' : 'upright']; put(el, x, y, dx, dy); }
    },
    /* The key's pictures are cut out of the painted map, turned as the map is, so they always match it. */
    painted(paint, turned) {
      const px = paint.width / MAP.width, s = KEY_SPAN * px;
      for (const k of KEY) picture($(`[data-key=${k.id}]`), ICON, KEY_SPAN, c => {
        c.save();
        if (turned) c.rotate(-Math.PI / 2);
        c.drawImage(paint, k.x * px - s / 2, k.y * px - s / 2, s, s, -KEY_SPAN / 2, -KEY_SPAN / 2, KEY_SPAN, KEY_SPAN);
        c.restore();
        if (k.show) portrait(c, k.show, landAt(look().land));
      });
    },
  };
}
