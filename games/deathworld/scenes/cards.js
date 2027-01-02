/* Wildward: the story's cards over the map (README sections 20, 24 and 26): the diary's page before a wave and at the end of a chapter, an
   offer of two things to build (section 26), and a hint to what is new. Each has one main answer, which is the panel's large button, and may have others on the card itself. */
import {mapOf, pictureOf} from './howto.js';
import {samPicture} from './sam.js';
import {HINTS, people} from './text.js';
import {DARK, DIARY, FIRED, HARMS, OFFER, fate, worn} from './diary.js';

/* el: the card's element; run (sim/run.js); story (sim/story.js); told: whether the diary is shown; look(): the look (lookAt, ../tuning.js)
   that the map has; town(c): the town (sim/offers.js) as chapter c starts, or null; harms(id): whether an offer does harm; places: {id: the oval of the land that an offer changes}; turned(): whether the map lies on its side; saves(): whether the chapter's end is saved; keeps: whether this run saves at all; toStart(): goes to the start screen; asks first if something would be lost. */
export function makeCards(el, run, story, {told, look, turned, town, harms, places, saves, keeps, toStart}) {
  let read = -1, hint = false, closing = false, shown = '', others = [], liked = null;   // liked: the offer that the player has tapped, not yet confirmed; hint: the hint of the wave's page is open; closing: the last chapter's end is shown; read: the last wave whose page was read
  const left = () => `${people(run.people).replace(/^o/, 'O')} left.`;   // at the start of a line
  const title = c => `chapter ${c + 1}: ${story.chapters[c].name}`;
  function enter(c) { read = -1; liked = null; run.enter(story.first[c], story.starts[c], town(c)); }

  /* A page of the diary, as it is for a gentle town or a harmful one. */
  function written({title, page, gentle, fire}) {
    const now = gentle && look().gentle ? gentle : page;
    return {title, page: fire && run.town?.burnt(run.wave) ? [fire[look().gentle ? 1 : 0], ...now.slice(1)] : now};
  }

  /* The diary's page at the end of chapter c, and in figures what the player needs to know. */
  function ending(c, lines, main, others) {
    const {title: day, page} = written(DIARY[c].end), had = story.starts[c] ?? story.starts[0];
    return {part: `End of ${title(c)}`, title: day, page: [...run.town?.kills(run.wave) ? [FIRED] : [], ...page, fate(c, run.people < had, story.lostBefore(c))], lines, main, others};
  }
  /* {part: a small line above the title, title, page: the diary's words, lines: [text or [picture, text]],
     main: [label, what it does], others: the same, and true for a small button, options: [{id, chosen, turned: the way its small map lies}] of an offer}; all but title, lines and main may be left
     out. A main without something to do is not ready yet. */
  function now() {
    if (run.phase === 'fled') return {title: '', page: DARK.page, lines: [], main: [DARK.button, () => run.back()]};
    if (run.phase === 'chapter') {
      const c = story.of(run.wave), next = story.starts[c + 1];
      return ending(c, [`${left()} ${next - run.people} more arrive, so the next chapter starts with ${next}.`, ...saves() ? ['Your game is saved.'] : []],
        [`Go on to chapter ${c + 2}`, () => enter(c + 1)], [['Stop here', toStart]]);
    }
    if (closing) return ending(story.of(run.wave), [`${left()}${keeps ? ' The result saves your game.' : ''}`], ['See the result', () => { closing = false; run.next(); }]);
    if (!told || run.phase !== 'prepare' || read === run.wave) return null;
    if (run.offer) return {
      title: 'Before the next night', page: [OFFER[run.offer[0]].ask], lines: [], options: run.offer.map(id => ({id, chosen: id === liked, turned: !!places[id] && turned()})),
      main: liked ? [`Choose ${OFFER[liked].name.toLowerCase()}`, () => { run.pick(liked); liked = null; }] : ['Choose one', null],
    };
    const c = story.of(run.wave), at = run.wave - story.first[c], picked = run.town?.picked(run.wave), ask = HINTS[run.wave], close = () => { read = run.wave; hint = false; };
    const day = written(DIARY[c].pages[at]);
    if (hint) return {...ask, main: ['Got it', close]};
    return {
      part: at ? '' : `Chapter ${c + 1}: ${story.chapters[c].name}`, title: day.title, page: [...at && run.town?.kills(run.wave - 1) ? [FIRED] : [], ...day.page, ...picked ? [OFFER[picked].page] : []], lines: [],
      main: ['Go on', close], others: ask ? [[ask.title, () => { hint = true; }, true]] : [],
    };
  }

  function draw(card) {
    const is = JSON.stringify(card);
    if (is === shown) return;
    shown = is;
    others = card.others ?? (card.options ?? []).map(({id}) => ['', () => { liked = id; }]);
    const head = `${card.part ? `<p class="dzpart">${card.part}</p>` : ''}${card.title ? `<h3${card.page ? ' class="dzday"' : ''}>${card.title}</h3>` : ''}`, sam = run.phase !== 'fled' && card.page?.some(l => /\bSam\b/.test(l));   // the page speaks of him
    el.innerHTML = `${sam ? `<div class="dzmet"><div>${head}</div></div>` : head}${(card.page ?? []).map(l => `<p class="dzpage">${l}</p>`).join('')}${card.lines.map(l => `<p class="dzline">${Array.isArray(l) ? l[1] : l}</p>`).join('')}
      ${(card.options ?? []).map(({id, chosen}, i) => `<button type="button" class="gbtn ghost dzoffer" data-other="${i}" aria-pressed="${chosen}"><b>${OFFER[id].name}</b><span>${OFFER[id].does}${id === 'mend' ? ` ${worn(Math.min(...Object.values(run.world.gates).map(g => g.strength)))}` : ''}</span>${harms(id) ? `<span class="dzharm">${HARMS}</span>` : ''}</button>`).join('')}${(card.others ?? []).map(([label, , small], i) => `<button type="button" class="gbtn ghost${small ? ' dzsmall' : ''}" data-other="${i}">${label}</button>`).join('')}`;
    if (sam) el.querySelector('.dzmet').append(samPicture(72));
    card.lines.forEach((l, i) => {
      if (!Array.isArray(l)) return;
      const p = el.querySelectorAll('.dzline')[i];
      p.classList.add('dzhow');
      p.prepend(pictureOf(l[0], look()));
    });
    el.querySelectorAll('.dzoffer').forEach((b, i) => { const {id, turned} = card.options[i]; b.prepend(places[id] ? mapOf(run.world.map, places[id], look(), turned) : pictureOf(OFFER[id].picture, look())); });
    for (const p of el.querySelectorAll('.dzharm')) p.prepend(pictureOf('leaf', look()));
  }

  return {
    now, draw,
    /* The last chapter's end comes after its last report and before the result; true if it is shown now. */
    lastPage() { return closing = told && run.phase === 'report' && run.wave === story.waves.length - 1; },
    other(i) { others[i]?.[1](); },
  };
}
