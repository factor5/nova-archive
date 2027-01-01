/* Icebreaker: the grid card, as HTML in the engine's layer (README 10.6): "CORE CRACKED", the time added, a flavour line, an
   icebreaker gained and what is new on the next grid. Words from text.js, styles from frame.css (.game-neuromancer .ibc).
   The bar shrinks as the card's time runs out; "Tap to continue" shows once the card may be left. It only shows the state: a
   pointerdown anywhere on the card goes back through onGoOn(). */
import * as S from '../sim/index.js';
import * as W from './text.js';

export function createCard(layer, {onGoOn}) {
  const el = document.createElement('div');
  el.className = 'ibc';
  el.hidden = true;
  el.innerHTML = `<div class="ibc-words"></div><div class="ibc-foot"><span class="ibc-track"><i class="ibc-bar"></i></span><p class="ibc-tap"></p></div>`;
  layer.appendChild(el);
  const [words, bar, tap] = ['words', 'bar', 'tap'].map(c => el.querySelector('.ibc-' + c));
  tap.textContent = W.CARD.tap;
  const down = e => { e.preventDefault(); onGoOn(); };
  el.addEventListener('pointerdown', down);
  const row = (name, text) => {
    const p = document.createElement('p');
    p.className = 'ibc-' + name;
    p.textContent = text;
    return p;
  };
  let shown = 0;   // the number of the grid whose card shows, or 0

  return {
    /* Show the card for this state (only in the card mode); its words change only with the grid. */
    render(s) {
      const number = s.mode === 'card' ? s.grid.number : 0;
      if (number !== shown) {
        shown = number;
        el.hidden = !number;
        if (number) words.replaceChildren(row('title', W.CARD.title), row('added', W.CARD.added(Math.round(S.seconds(s.card.added)))),
          row('line', W.LINES[s.card.line]), ...(s.card.gained ? [row('gained', W.CARD.gained(s.card.gained))] : []), ...s.card.news.map(k => row('news', W.NEWS[k] ?? W.SPECIAL[k].news)));
      }
      if (!number) return;
      bar.style.width = (100 * Math.max(0, 1 - s.modeTicks / s.card.ticks)).toFixed(2) + '%';
      tap.style.visibility = S.canDo(s, {type: 'goOn'}) ? 'visible' : 'hidden';
    },
    destroy() { el.removeEventListener('pointerdown', down); el.remove(); },
  };
}
