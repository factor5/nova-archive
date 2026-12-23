/* Spice Run: the vision card between levels, as HTML in the engine's layer (README 12.6), like Long Tour's jump card: a dark
   backdrop, "LEVEL n CLEARED", the spice, the vision line and what comes next. Words from text.js, styles from frame.css
   (.game-dune .dsc). The shrinking bar is a CSS width set each frame; "Tap to continue" shows once the card may be left. It only
   shows the state: a pointerdown anywhere on the card, or any key but the engine's own, goes back through onGoOn(). */
import * as S from '../sim/index.js';
import * as W from './text.js';

/* Keys that never leave the card: the engine's own (pause, sound), Shift and Tab. Held keys repeating never do either. */
export const STAY = /^(Escape|p|P|m|M|Shift|Tab)$/;
export const leavesCard = e => !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !STAY.test(e.key);

export function createCard(layer, {onGoOn}) {
  const el = document.createElement('div');
  el.className = 'dsc';
  el.hidden = true;
  el.innerHTML = `<div class="dsc-box">
      <p class="dsc-title"></p><p class="dsc-spice"></p><p class="dsc-line"></p><p class="dsc-next"></p>
    </div><div class="dsc-foot"><span class="dsc-track"><i class="dsc-bar"></i></span><p class="dsc-tap"></p></div>`;
  layer.appendChild(el);
  const $ = c => el.querySelector('.dsc-' + c);
  const parts = {title: $('title'), spice: $('spice'), line: $('line'), next: $('next'), tap: $('tap'), bar: $('bar')};
  parts.tap.textContent = W.CARD.tap;
  const down = e => { e.preventDefault(); onGoOn(); };
  const key = e => { if (!el.hidden && leavesCard(e)) onGoOn(); };
  el.addEventListener('pointerdown', down);
  window.addEventListener('keydown', key);
  let shown = '';

  return {
    /* Show the card for this state (only in the card mode); its words change only when the level does. */
    render(s) {
      const on = s.mode === 'card' && !s.end;
      el.hidden = !on;
      if (!on) { shown = ''; return; }
      if (shown !== String(s.level)) {
        shown = String(s.level);
        parts.title.textContent = W.CARD.cleared(s.level);
        parts.spice.textContent = W.CARD.spice(s.score);
        parts.line.textContent = W.lineAfter(s.level);
        const next = S.bringsNews(s.level + 1) ? W.newsFor(s.level + 1) : '';
        parts.next.textContent = next;
        parts.next.hidden = !next;
      }
      parts.bar.style.width = (100 * Math.max(0, 1 - s.card.t / s.card.last)).toFixed(2) + '%';
      parts.tap.style.visibility = s.card.t >= s.tuning.cardSkipAfter ? 'visible' : 'hidden';
    },
    destroy() { el.removeEventListener('pointerdown', down); window.removeEventListener('keydown', key); el.remove(); },
  };
}
