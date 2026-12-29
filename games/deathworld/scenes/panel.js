/* Deadly Zone: the game's HTML (README section 7): the panel below the map, or beside it on a wide screen, with the wave, the
   people, the tools and one large button; and on the map the places to tap, the labels of the ways in, the report and the key.
   It shows the run and turns taps into the run's own calls (sim/run.js); no rule is decided here. */
import {MAP} from '../sim/map.js';
import {FROM, KEY, LABEL, coming, comingBy, deeds, hint, news} from './text.js';
import {toolPicture} from './tools.js';
import {portrait} from './creatures.js';
import {KEY_SPAN} from '../tuning.js';

const ICON = 34, SMALL = 22;   // CSS pixels: a picture in the key and on a tool's button; one in a label
const NAME = {light1: 'Light 1', light2: 'Light 2', siren: 'Siren'};
const density = () => Math.min(2, window.devicePixelRatio || 1);
/* Paints a small picture: `span` of the map's units across `size` CSS pixels. */
function picture(cv, size, span, paint) {
  const side = Math.round(size * density()), c = cv.getContext('2d');
  cv.width = cv.height = side;
  cv.style.width = cv.style.height = size + 'px';
  c.translate(side / 2, side / 2); c.scale(side / span, side / span);
  paint(c);
}

/* run, waves; done(): the run has ended by the last report's button. */
export function makePanel(layer, run, waves, done) {
  const root = document.createElement('div');
  root.className = 'dz';
  root.innerHTML = `<div class="dzmap"></div>
    <div class="dzon">${run.junctions.map((id, i) => `<button type="button" class="dzspot" data-node="${id}" aria-label="Junction ${i + 1}"></button>`).join('')}
      ${Object.keys(FROM).map(id => `<div class="dzfrom" data-from="${id}"></div>`).join('')}</div>
    <div class="dzpanel">
      <div class="dzhud"><span>Wave <b data-is="wave"></b> of ${waves.length}</span><span>People <b data-is="people"></b></span><button type="button" class="dzbtn" data-do="key">Key</button></div>
      <p class="dzinfo" aria-live="polite"></p>
      <div class="dztools">${run.tools.map(t => `<button type="button" class="dzbtn dztool" data-tool="${t.id}"><canvas aria-hidden="true"></canvas><b>${NAME[t.id]}</b><span></span></button>`).join('')}</div>
      <button type="button" class="gbtn dzgo" data-do="go"></button>
    </div>
    <div class="dzcard dzreport" role="region" aria-label="Report" hidden></div>
    <div class="dzcard dzkeys" role="region" aria-label="Key" hidden><ul class="dzkey" aria-label="What the map shows">${KEY.map(k => `<li><canvas data-key="${k.id}" aria-hidden="true"></canvas>${k.label}</li>`).join('')}</ul>
      <button type="button" class="gbtn" data-do="key">Close the key</button></div>`;
  layer.appendChild(root);
  const $ = q => root.querySelector(q), all = q => [...root.querySelectorAll(q)];
  let chosen = 'light1', moving = false, key = false, said = '', seen = 0, last = '', placed = null;   // said: the latest news of the wave; placed: the tool that the last tap put down
  const pictures = {};   // what each tool's button shows now
  const tool = id => run.tools.find(t => t.id === id);

  /* Before a wave: choose a tool, then tap a junction; a tap on the chosen light switches it. During a wave a tap switches a light
     or sounds the siren at once, unless the player is moving one. */
  function tapTool(id) {
    const t = tool(id);
    if (run.phase === 'prepare') { if (chosen === id && t.kind === 'light') run.toggle(id); chosen = id; }
    else if (moving) chosen = chosen === id ? null : id;
    else if (t.kind === 'light') run.toggle(id);
    else run.blast();
  }
  function tapSpot(node) {
    const there = run.tools.find(t => t.at === node);
    if (there) return tapTool(there.id);
    if (!chosen || !run.place(chosen, node)) return;
    placed = chosen;
    if (run.phase === 'wave') { moving = false; chosen = null; }
    else chosen = run.tools.find(t => !t.at)?.id ?? chosen;   // on to the next one that has no place yet
  }
  function go() {
    if (run.phase === 'prepare') { run.start(); chosen = null; moving = false; said = ''; seen = run.world.log.length; }
    else if (run.phase === 'wave') { moving = !moving && run.moves > 0; chosen = null; }
    else if (run.phase === 'report') { run.next(); chosen = (run.tools.find(t => !t.at) || run.tools[0]).id; if (run.phase === 'over') done(); }
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    placed = null;
    if (b.dataset.tool) tapTool(b.dataset.tool);
    else if (b.dataset.node) tapSpot(b.dataset.node);
    else if (b.dataset.do === 'key') key = !key;
    else if (b.dataset.do === 'go') go();
    refresh();
  });

  const state = t => {
    if (moving) return chosen === t.id ? 'Tap a junction' : 'Move this?';
    if (!t.at) return run.phase === 'prepare' ? (chosen === t.id ? 'Tap a junction' : 'Not placed') : 'Not placed';
    if (t.kind === 'light') return (t.on ? 'On' : 'Off') + (run.phase === 'prepare' && chosen === t.id ? ` (tap: ${t.on ? 'off' : 'on'})` : '');
    return `${t.blasts} ${t.blasts === 1 ? 'blast' : 'blasts'} left`;
  };
  function info() {
    if (run.phase === 'prepare') return `${coming(waves[run.wave])}<br><i>${waves[run.wave + 1] ? `Then ${hint(waves[run.wave + 1])}.` : 'This is the last wave.'}</i>`;
    if (moving) return chosen ? 'Now tap the junction to move it to.' : 'Tap the light or the siren that you want to move.';
    if (run.phase === 'wave') return said || 'Tap a light to switch it on or off. Tap the siren to sound it.';
    return '';
  }
  const GO = {prepare: () => `Start wave ${run.wave + 1}`, wave: () => moving ? 'Do not move' : run.moves ? 'Move one tool' : 'Tool moved', report: () => run.wave + 1 < waves.length ? 'Prepare the next wave' : 'See the result', over: () => ''};

  /* Brings the HTML up to date with the run; cheap when nothing has changed. */
  function refresh() {
    if (run.phase === 'report' || run.phase === 'over') { moving = false; chosen = null; }
    const {log, records} = run.world;
    for (; seen < log.length; seen++) said = news(log[seen], records[log[seen].id]) || said;
    const now = JSON.stringify([run.phase, run.wave, run.people, run.moves, chosen, moving, key, said, run.tools.map(t => [t.at, t.on, t.blasts])]);
    if (now === last) return;
    last = now;
    root.dataset.phase = run.phase;
    $('[data-is=wave]').textContent = run.wave + 1;
    $('[data-is=people]').textContent = run.people;
    const words = info();
    if ($('.dzinfo').innerHTML !== words) $('.dzinfo').innerHTML = words;
    for (const t of run.tools) {
      const b = $(`[data-tool=${t.id}]`), what = t.kind === 'siren' ? 'siren' : t.on ? 'light' : 'dark';
      b.querySelector('span').textContent = state(t);
      b.toggleAttribute('data-chosen', chosen === t.id);
      b.disabled = key || run.phase === 'report' || (run.phase === 'wave' && !moving && (!t.at || t.blasts === 0));
      if (pictures[t.id] !== what) { pictures[t.id] = what; picture(b.querySelector('canvas'), ICON, 32, c => toolPicture(c, what)); }
    }
    for (const s of all('.dzspot')) {
      const there = run.tools.find(t => t.at === s.dataset.node), free = !there && !!chosen && (run.phase === 'prepare' || moving);
      s.toggleAttribute('data-free', free);
      s.disabled = key || run.phase === 'report' || !(free || there);
      s.setAttribute('aria-label', `Junction ${run.junctions.indexOf(s.dataset.node) + 1}${there ? `: ${NAME[there.id]}` : ''}`);
    }
    $('.dzgo').textContent = GO[run.phase]();
    $('.dzgo').disabled = key || (run.phase === 'wave' && !run.moves);
    labels();
    $('.dzkeys').hidden = !key;
    $('.dzreport').hidden = run.phase !== 'report' || key;
    if (run.phase === 'report') report();
  }

  /* At each way in, before a wave: its name and what comes from there. */
  function labels() {
    const wave = run.phase === 'prepare' ? comingBy(waves[run.wave]) : [];
    for (const el of all('.dzfrom')) {
      const w = wave.find(w => w.from === el.dataset.from), is = JSON.stringify(w ?? null);
      el.hidden = run.phase !== 'prepare';
      el.toggleAttribute('data-coming', !!w);
      if (el.dataset.is === is) continue;
      el.dataset.is = is;
      el.innerHTML = `<b>${FROM[el.dataset.from]}</b>${w ? [...w.herds.map(n => ['grazers', n]), ...w.hunters ? [['hunter', w.hunters]] : []].map(([s, n]) => `<span><canvas data-show="${s}" aria-hidden="true"></canvas>${n}</span>`).join('') : ''}`;
      for (const cv of el.querySelectorAll('canvas')) picture(cv, SMALL, 26, c => portrait(c, cv.dataset.show));
    }
  }
  function report() {
    const {lost, creatures} = run.report;
    $('.dzreport').innerHTML = `<h3>Wave ${run.wave + 1}: ${lost ? `${lost} ${lost === 1 ? 'person' : 'people'} lost` : 'nobody lost'}</h3>
      <ul>${creatures.map(deeds).map(([who, did]) => `<li><b>${who}</b> ${did}</li>`).join('')}</ul>`;
  }

  return {
    root, refresh,
    area: $('.dzmap'),
    showing: id => id === chosen || id === placed,
    held: () => key,   // the key covers the map, so the wave waits
    /* Puts what stands on the map where the map lies now. */
    laid(box, k, turned) {
      const on = $('.dzon');
      Object.assign(on.style, {left: box.x + 'px', top: box.y + 'px', width: box.width + 'px', height: box.height + 'px'});
      const put = (el, x, y, dx, dy) => { el.style.left = (turned ? y : x) * k + 'px'; el.style.top = (turned ? MAP.width - x : y) * k + 'px'; el.style.transform = `translate(${-100 * dx}%, ${-100 * dy}%)`; };
      for (const s of all('.dzspot')) { const n = MAP.nodes[s.dataset.node]; put(s, n.x, n.y, 0.5, 0.5); }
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
        if (k.show) portrait(c, k.show);
      });
    },
  };
}
