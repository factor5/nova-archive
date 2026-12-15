/* The Weight of the Living (Doomsday Book): the glue between the three layers (README 6.1). The only file that knows the
   simulation (sim/), the scenes (scenes/) and the engine: it holds the current state, sends actions to step, hands the events to
   the scenes and the sounds, and reports the score and the end to the engine. */
import * as S from './sim/index.js';
import * as W from './scenes/text.js';
import {createPanel} from './scenes/panel.js';
import {mapScene, headerScene} from './scenes/map.js';
import {cardScene, reckonScene, reckoning} from './scenes/cards.js';
import {sounds} from './sounds.js';

const KEYS = ['db-map', 'db-reckon', 'db-hdr', 'db-card'];

export default function start(game, {Phaser, fit, seed, canvas, layer, reducedMotion, audio, best = 0, onScore, onGameOver, test = {}}) {
  let s = test.state ? JSON.parse(JSON.stringify(test.state)) : S.newRun(seed);
  const ui = {phase: s.phase === 'day' ? 'day' : 'dawn', tab: s.phase === 'day' ? 'actions' : 'report', sel: null, picker: null, msg: '', dusk: null, busy: false,
    motion: !reducedMotion, opened: false, open: []};   // open: the report groups opened today (README 5.1)
  const snd = sounds(audio, S.tuning.sound);
  const dpr = () => Math.min(2, window.devicePixelRatio || 1);

  // the HTML layer: an empty header and map area over the canvas, and the panel (README 6.3)
  const root = document.createElement('div');
  root.className = 'dbl';
  root.innerHTML = '<div class="dbh"></div><div class="dbm"></div><div class="dbp"></div><div class="dbk" aria-hidden="true"></div>';   // dbk: the panel's iron corners (README 5.3)
  layer.appendChild(root);
  const [hdrEl, mapEl, panelEl] = root.children;

  const view = {
    version: 0, boxes: {}, reducedMotion, canvas, dpr, best,
    get: () => ({s, ui}),
    fit: (cam, box) => fit(cam, box),
    onPlace: id => { if (ui.busy || ui.phase === 'dusk' || ui.phase === 'reckoning') return; ui.sel = id; ui.tab = 'actions'; ui.msg = ''; redraw(); },
  };
  const box = el => {
    const r = el.getBoundingClientRect(), l = layer.getBoundingClientRect();
    return {x: r.left - l.left, y: r.top - l.top, width: r.width, height: r.height};
  };
  const measure = () => {
    if (layer.hidden) return;
    view.boxes = {hdr: box(hdrEl), map: box(mapEl), reckon: box(mapEl)};
    view.version++;
  };
  const ro = new ResizeObserver(measure);
  ro.observe(root); ro.observe(mapEl);

  const scenes = new Proxy({}, {get: (_, k) => game.scene.getScene(k)});   // looked up when used: Phaser may still be booting
  const add = (key, cls) => game.scene.add(key, cls, true);
  add('db-map', mapScene(Phaser, view));
  add('db-reckon', reckonScene(Phaser, view));
  add('db-hdr', headerScene(Phaser, view));
  add('db-card', cardScene(Phaser, view));
  const later = (ms, fn) => { const sc = scenes['db-map']; if (sc && sc.time) sc.time.delayedCall(ms, fn); else fn(); };

  const panel = createPanel(panelEl, {onAction: send, onUi});
  function redraw() {
    root.classList.toggle('reckon', ui.phase === 'reckoning');
    panel.render(s, ui);
    view.version++;
  }

  /* A title card, or with reduced motion none: mid() and done() run at once. */
  function card(title, mid, done = () => {}) {
    const sc = scenes['db-card'];
    // no card: unlock taps too, since the first dawn locks them before the card scene may have booted
    if (reducedMotion || !sc || !sc.show) { ui.busy = false; mid(); redraw(); done(); return; }
    ui.busy = true;
    snd.swell();
    sc.show(title, () => { mid(); redraw(); }, () => { ui.busy = false; done(); redraw(); });
  }

  function send(a) {
    if (ui.busy) return;
    const why = S.why(s, a);
    if (why) { ui.msg = W.REASON[why]; snd.knock(); redraw(); return; }
    const r = S.step(s, a);
    s = r.state;
    onScore(S.living(s));
    if (a.type === 'endDay') { toDusk(r.events); return; }
    const e = r.events[0];
    ui.msg = e && e.type !== 'started' ? W.EVENT[e.type](e, s) : '';
    if (a.type === 'startDay') { ui.phase = 'day'; ui.tab = 'actions'; ui.sel = null; }   // Start day opens Actions (README 5.1)
    if (e && (e.type === 'ordered' || e.type === 'orderCancelled')) ui.picker = ui.picker && ui.picker.list ? ui.picker : null;
    if (e && (e.type === 'answered' || e.type === 'chestGiven') && s.cards.length) snd.drone();
    snd.event(e);
    if (e && e.type === 'walked') {
      ui.sel = null; ui.busy = !reducedMotion;
      snd.steps(e.path.length - 1);
      scenes['db-map'].walk(e.path, () => { ui.busy = false; redraw(); });
    }
    redraw();
  }

  function toDusk(events) {
    const {lines, deaths} = W.duskLines(events, s);
    const day = s.end ? s.end.day : s.day - 1;
    card(W.CARDS_TITLE.dusk, () => {
      Object.assign(ui, {phase: 'dusk', dusk: {day, lines}, sel: null, picker: null, msg: ''});
      snd.phase('dusk');
    }, () => {
      // one bell for each death as its line is read out (README 10)
      for (const i of deaths) later(ui.motion ? 300 + i * 350 : i * 400, () => snd.bell());
    });
  }

  function onUi(cmd, d) {
    if (ui.busy) return;
    if (cmd === 'select') { ui.sel = d.place; ui.tab = 'actions'; ui.msg = ''; }   // a report line opens Actions on its place
    else if (cmd === 'tab') ui.tab = d.tab === 'actions' ? 'actions' : 'report';
    else if (cmd === 'fold') ui.open = ui.open.includes(d.group) ? ui.open.filter(g => g !== d.group) : [...ui.open, d.group];
    else if (cmd === 'orders') ui.picker = {list: true};
    else if (cmd === 'pick') ui.picker = {kind: d.kind};
    else if (cmd === 'pickTarget') ui.picker = {...ui.picker, target: ui.picker.kind === 'bury' ? +d.target : d.target};
    else if (cmd === 'closePicker') ui.picker = null;
    else if (cmd === 'sleep') { sleep(); return; }
    else if (cmd === 'continue') { finish(); return; }
    ui.msg = cmd === 'pickTarget' || cmd === 'pick' ? '' : ui.msg;
    redraw();
  }

  function sleep() {
    if (s.end) {
      card(W.CARDS_TITLE[s.end.reason], () => { Object.assign(ui, {phase: 'reckoning', msg: ''}); snd.phase('night'); });
      return;
    }
    card(W.CARDS_TITLE.dawn(s.day), () => {
      Object.assign(ui, {phase: 'dawn', tab: 'report', msg: '', sel: null, open: []});   // dawn opens on Report, its groups folded
      snd.phase('dawn');
      if (s.cards.length) snd.drone();
    });
  }

  function finish() {
    const d = reckoning(s);
    onGameOver(S.living(s), W.END[s.end.reason], {detail: W.RECKON.detail(d.dead, d.fled, d.whole, d.homes.length)});
  }

  onScore(S.living(s));
  redraw();

  return {
    phase(p) {
      snd.run(p === 'play');
      if (p === 'play') {
        // the engine shows the HTML layer just after this call, so the map box is measured on the next frame
        const first = !ui.opened && ui.phase === 'dawn';   // the first dawn's title card, once the map box is known
        ui.opened = true;
        if (first && !reducedMotion) ui.busy = true;        // no taps in the frame before the card starts
        requestAnimationFrame(() => {
          measure();
          if (first) card(W.CARDS_TITLE.dawn(s.day), () => { snd.phase('dawn'); if (s.cards.length) snd.drone(); });
        });
      }
    },
    destroy() {
      ro.disconnect();
      panel.destroy();
      root.remove();
      snd.stop();
      for (const k of KEYS) if (game.scene.getScene(k)) game.scene.remove(k);
    },
    state() {
      const points = {};
      const map = scenes['db-map'];
      for (const p of S.PLACES) points[p.id] = map && map.pointOf ? map.pointOf(p.id) : null;
      // the title card scene's Phaser state, so a test that times out can say whether the card got stuck or the frames were slow
      // (issue #94): from/to are the loop frames the card started and finished on, frame and fps the loop's now
      const cs = scenes['db-card'];
      const loop = cs && cs.sys ? cs.sys.game.loop : null;
      const card = cs && cs.sys ? {status: cs.sys.settings.status, active: cs.sys.isActive(), paused: cs.sys.isPaused(),
        on: !!cs.on, from: cs.from ?? null, to: cs.to ?? null, frame: loop.frame, fps: Math.round(loop.actualFps)} : null;
      return {...s, phase: ui.phase, simPhase: s.phase, ui: {busy: ui.busy, tab: ui.tab, open: ui.open, sel: ui.sel, picker: ui.picker, msg: ui.msg,
        dusk: ui.dusk, points, living: S.living(s), card}};
    },
  };
}
