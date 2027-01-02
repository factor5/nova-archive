/* Wildward: the chapters (README section 20): which waves each has, how many people it starts with, and what is saved after it.
   No Phaser and no page (DI-19); every number comes in: chapters (../tuning.js, CHAPTERS), tune (CREATURES) and known, the ids of all offers.
   saved: what an earlier game has left, {starts: [people at the start of each chapter reached], picks, kills: for each
   wave played, what was picked before it and how many a turret killed in it (offers.js)}, or null; games from before the offers have neither. After the last chapter
   there is one start more than chapters, so a chapter that is added later can go on from there. */
export function makeStory(chapters, saved, {people, arrive, least}, known = []) {
  const old = saved?.starts, good = Array.isArray(old) && old.every(n => Number.isInteger(n) && n > 0);
  const starts = [people, ...good ? old.slice(1, chapters.length + 1) : []];
  const list = (all, fits) => good && Array.isArray(all) && all.every(fits) ? all : [];
  let past = {picks: list(saved?.picks, p => p === null || known.includes(p)), kills: list(saved?.kills, n => Number.isInteger(n) && n >= 0)};
  const first = chapters.map((_, i) => chapters.slice(0, i).reduce((n, c) => n + c.waves.length, 0));   // each chapter's first wave, from 0
  /* A chapter that has got another wave since it was finished is not finished any more. Games from before the offers, which have no kills, only know chapters that stayed as they were. */
  const played = past.kills.length, all = chapters.reduce((n, c) => n + c.waves.length, 0);
  while (played && starts.length > 1 && (first[starts.length - 1] ?? all) > played) starts.pop();
  return {
    chapters, first, starts,
    waves: chapters.flatMap(c => c.waves),
    of: wave => first.findLastIndex(n => n <= wave),
    ends: wave => first.includes(wave + 1),   // the wave closes a chapter that another one follows
    finished: () => starts.length > chapters.length,
    /* Whether anybody was lost in the chapters before c. */
    lostBefore: c => starts.slice(1, c + 1).some((n, i) => n !== starts[i] + arrive),
    /* What was picked and killed before chapter c. */
    before: c => ({picks: past.picks.slice(0, first[c]), kills: past.kills.slice(0, first[c])}),
    saved: () => ({starts: [...starts], ...past}),
    /* Chapter c is won with so many people left and so many picks and kills up to now; gives what is to be saved. */
    won(c, left, now = {picks: [], kills: []}) {
      starts.splice(c + 1, starts.length, Math.max(least, left + arrive));
      past = now;
      return this.saved();
    },
  };
}
