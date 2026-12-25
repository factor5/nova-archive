/* Deadly Zone: the HTML controls under the field (README section 5): the status line, the chosen gate, four order buttons, the
   light and the repair, always in the same place; the report between waves; the final report. Buttons carry data-order, data-light,
   data-repair, data-start and data-next (never data-g: the engine acts on those). It only shows the state; taps go back through
   on(action). Styles: frame.css (.game-deathworld .dz…). */
import * as S from '../sim/index.js';
import * as W from './text.js';
import {svg} from './icons.js';

export function createControls(root, {on}) {
  root.innerHTML = `<div class="dzmap"></div>
    <section class="dzcard" aria-live="polite" hidden></section>
    <div class="dzpanel">
      <div class="dzstat"><span class="dzpeople">${W.UI.people} <b></b></span><span class="dzwave"></span>
        <span class="dzpower" role="meter" aria-label="${W.UI.power}" aria-valuemin="0" aria-valuemax="100"><em>${W.UI.power}</em><i><u></u></i></span></div>
      <div class="dzgate"><b></b><span></span></div>
      <div class="dzorders" role="group">${S.ORDERS.map(o => `<button type="button" data-order="${o}">${svg(o)}<span>${W.ORDER[o]}</span></button>`).join('')}</div>
      <div class="dztools"><button type="button" data-light>${svg('light')}<span><b></b><small></small></span></button><button type="button" data-repair>${svg('repair')}<span>${W.UI.repair}</span></button></div>
    </div>
    <section class="dzfinal" hidden></section>`;
  const q = x => root.querySelector(x), panel = q('.dzpanel'), card = q('.dzcard'), final = q('.dzfinal');
  const el = {people: q('.dzpeople b'), wave: q('.dzwave'), power: q('.dzpower'), bar: q('.dzpower u'), gate: q('.dzgate b'), wall: q('.dzgate span'),
    orders: [...root.querySelectorAll('[data-order]')], light: q('[data-light]'), lightText: q('[data-light] b'), lightDoes: q('[data-light] small'), repair: q('[data-repair]')};

  const click = e => {
    const b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    const d = b.dataset;
    if (e.detail) b.blur();   // a tap or mouse click: the keys stay the game's, so Enter starts the wave
    if (d.order) on({type: 'order', order: d.order});
    else if ('light' in d) on({type: 'light'});
    else if ('repair' in d) on({type: 'repair'});
    else if ('start' in d) on({type: 'start'});
    else if ('next' in d) on({type: 'next'});
  };
  root.addEventListener('click', click);

  const text = (n, t) => { if (n.textContent !== t) n.textContent = t; };
  const attr = (n, k, v) => { if (n.getAttribute(k) !== v) n.setAttribute(k, v); };
  let carded = null, finished = false;

  return {
    map: q('.dzmap'), card,
    render(s, sel) {
      if (s.end) {
        if (!finished) { finished = true; panel.inert = true; card.hidden = true; final.innerHTML = finalReport(s); final.hidden = false; final.querySelector('button').focus({preventScroll: true}); }
        return;
      }
      const g = s.gates[sel], T = S.tuning, p = Math.round(s.power / T.power.full * 100);
      text(el.people, String(s.people));
      text(el.wave, W.UI.wave(s.wave + 1) + W.UI.of(S.WAVES));
      attr(el.power, 'aria-valuenow', String(p));
      attr(el.bar, 'style', `width:${p}%`);
      el.power.classList.toggle('low', p < 25);
      text(el.gate, W.GATE[sel]);
      text(el.wall, g.broken ? W.UI.broken : '');
      for (const b of el.orders) {
        const o = b.dataset.order;
        attr(b, 'aria-pressed', String(o === g.order));
        b.classList.toggle('next', o === g.next);
        b.classList.toggle('dead', (s.power <= 0 && S.POWERED.includes(o)) || (g.broken && o === 'guard'));
      }
      const last = g.lit && !S.canDo(s, {type: 'light', gate: sel, on: false});
      attr(el.light, 'aria-pressed', String(g.lit));
      el.light.disabled = last;
      text(el.lightText, `${W.UI.light} ${last ? W.UI.on + ', ' + W.UI.last : g.lit ? W.UI.on : W.UI.off}`);
      text(el.lightDoes, g.lit ? W.UI.lightOn : W.UI.lightOff);
      el.repair.disabled = !S.canDo(s, {type: 'repair', gate: sel});
      const key = s.phase === 'between' ? s.wave : null;
      if (key !== carded) {
        carded = key; card.hidden = key === null;
        card.innerHTML = key === null ? '' : `<h2>${s.report ? W.UI.report : W.UI.getReady}</h2>${W.report(s.report).map(l => `<p>${l}</p>`).join('')}
          <button type="button" class="dzgo" data-start>${W.UI.start} ${s.wave + 1}</button>`;
      }
    },
    destroy() { root.removeEventListener('click', click); root.remove(); },
  };
}

/* Anger from the start of the run to its end, as points in a w × h box: [{x, y}]. */
function curve(history, w, h) {
  const v = [S.tuning.anger.start, ...history.map(x => x.anger)];
  return v.map((a, i) => ({x: v.length > 1 ? w * i / (v.length - 1) : 0, y: h * (1 - a)}));
}
const n1 = v => v.toFixed(1);

function finalReport(s) {
  const w = 280, h = 96, p = curve(s.history, w, h), step = w / s.history.length;
  const line = p.map((q, i) => i ? `C${n1((p[i - 1].x + q.x) / 2)} ${n1(p[i - 1].y)} ${n1((p[i - 1].x + q.x) / 2)} ${n1(q.y)} ${n1(q.x)} ${n1(q.y)}` : `M${n1(q.x)} ${n1(q.y)}`).join('');
  const marks = s.history.map((x, i) => {
    const cx = step * (i + 0.5);
    return `<text x="${n1(cx)}" y="${h + 46}" class="dzn">${i + 1}</text>` + (x.needless
      ? `<circle cx="${n1(cx)}" cy="${h + 20}" r="${n1(Math.min(11, 7 + x.needless / 6))}" fill="url(#dzm)"/><text x="${n1(cx)}" y="${h + 24}" class="dzk">${x.needless}</text>` : '');
  }).join('');
  return `<div class="dzfin"><h2>${W.FINAL.title}</h2><p class="dzbig">${s.end.won ? W.REASON.won : W.REASON.lost}. ${s.end.people ? W.FINAL.people(s.end.people) : ''}</p>
    <p class="dzcap">${W.FINAL.chart}</p>
    <svg viewBox="-6 -6 ${w + 12} ${h + 58}" role="img" aria-label="${W.FINAL.chart}: ${s.history.map(x => Math.round(x.anger * 100) + '%').join(', ')}. ${W.FINAL.marks}: ${s.history.map(x => x.needless).join(', ')}.">
      <defs><linearGradient id="dza" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a3c" stop-opacity=".85"/><stop offset=".6" stop-color="#b4632e" stop-opacity=".4"/><stop offset="1" stop-color="#2c6a50" stop-opacity=".12"/></linearGradient>
      <radialGradient id="dzm"><stop offset="0" stop-color="#ff6a4a"/><stop offset=".7" stop-color="#c23a26"/><stop offset="1" stop-color="#c23a26" stop-opacity="0"/></radialGradient></defs>
      <path d="${line}L${w} ${h}L0 ${h}Z" fill="url(#dza)"/>${marks}</svg>
    <p class="dzcap"><i class="dzdot"></i>${W.FINAL.marks}</p>
    <p class="dzline">${W.FINAL.line(s.history)}</p>
    <button type="button" class="dzgo" data-next>${W.UI.next}</button></div>`;
}
