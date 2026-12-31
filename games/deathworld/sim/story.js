/* Wildward: the chapters (README section 20): which waves each has, how many people it starts with, and what is saved after it.
   No Phaser and no page (DI-19); every number comes in: chapters (../tuning.js, CHAPTERS) and tune (CREATURES).
   saved: what an earlier game has left, {starts: [people at the start of each chapter reached]}, or null. After the last chapter
   there is one start more than chapters, so a chapter that is added later can go on from there. */
export function makeStory(chapters, saved, {people, arrive, least}) {
  const old = saved?.starts, good = Array.isArray(old) && old.every(n => Number.isInteger(n) && n > 0);
  const starts = [people, ...good ? old.slice(1, chapters.length + 1) : []];
  const first = chapters.map((_, i) => chapters.slice(0, i).reduce((n, c) => n + c.waves.length, 0));   // each chapter's first wave, from 0
  return {
    chapters, first, starts,
    waves: chapters.flatMap(c => c.waves),
    of: wave => first.findLastIndex(n => n <= wave),
    ends: wave => first.includes(wave + 1),   // the wave closes a chapter that another one follows
    finished: () => starts.length > chapters.length,
    /* Whether anybody was lost in the chapters before c. */
    lostBefore: c => starts.slice(1, c + 1).some((n, i) => n !== starts[i] + arrive),
    /* Finishing chapter c again would replace what is saved after it. */
    replaces: c => c + 1 < starts.length,
    /* Chapter c is won with so many people left; gives what is to be saved. */
    won(c, left) {
      starts.splice(c + 1, starts.length, Math.max(least, left + arrive));
      return {starts: [...starts]};
    },
  };
}
