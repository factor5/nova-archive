/* Wildward: what the people choose to build between waves, and the harm it does to the valley (README section 26). Before some waves
   the town has an offer of two things; the pick helps from that wave on, or in that wave only. Harm counts from the wave after: each
   harmful pick is one, each creature that a turret has killed `kill` of one. Nothing takes it away. No Phaser and no page (DI-19);
   every number comes in as `plan` (../tuning.js, OFFERS): before: for each wave, from 0, the two offers or null; harmful: ids; kill;
   extra: for each wave the Hunters that harm brings, one for each whole harm; away: for each wave the place in its list of the
   Hunter that a hunting party takes; gates: in the order in which they get a turret.
   saved: {picks, kills}, for each wave so far what was picked before it and how many a turret killed in it. */
export function makeTown(plan, saved) {
  const picks = [...saved?.picks ?? []], kills = [...saved?.kills ?? []];
  const count = (id, waves) => picks.slice(0, waves).filter(p => p === id).length;
  const harm = wave => picks.slice(0, wave).filter(p => plan.harmful.includes(p)).length + plan.kill * kills.slice(0, wave).reduce((sum, n) => sum + n, 0);
  const fill = (list, wave, none) => { while (list.length < wave) list.push(none); };   // no holes, so that it can be saved
  return {
    harm,
    /* The harm as a share of all that could be picked before this wave, 0 to 1. */
    share: wave => Math.min(1, harm(wave) / Math.max(1, plan.before.slice(0, wave).filter(Boolean).length)),
    offer: wave => picks[wave] ? null : plan.before[wave] ?? null,   // still to be answered
    picked: wave => picks[wave] ?? null,
    times: (id, wave) => count(id, wave + 1),   // how often it was picked by then
    pick(wave, id) { fill(picks, wave, null); picks[wave] = id; },
    killed(wave, n) { fill(kills, wave, 0); kills[wave] = n; },
    kills: wave => kills[wave] ?? 0,
    /* The creatures of a wave, `all` of them without any harm or help. */
    creatures: (wave, all) => [...all.filter((_, i) => picks[wave] !== 'party' || i !== plan.away[wave]), ...(plan.extra[wave] ?? []).slice(0, Math.floor(harm(wave)))],
    blasts: wave => count('blast', wave + 1),
    moves: wave => picks[wave] === 'move' ? 1 : 0,
    turrets: wave => plan.gates.slice(0, count('turret', wave + 1)),
    /* What is saved with the chapter that ends with this wave. */
    saved: wave => ({picks: picks.slice(0, wave + 1), kills: kills.slice(0, wave + 1)}),
  };
}
