/* Wildward: what the people choose to build between waves, and the harm it does to the valley (README section 26). Before some waves
   the town has an offer of two things; the pick helps from that wave on, or in that wave only. Harm counts from the wave after: each
   harmful pick is one, each creature that a turret has killed `kill` of one. Nothing takes it away. No Phaser and no page (DI-19);
   every number comes in as `plan` (../tuning.js, OFFERS): before: for each wave, from 0, the two offers or null; harmful: ids; kill;
   extra: for each wave the Hunters that harm brings, one for each whole harm; away: for each wave the place in its list of the
   Hunter that a hunting party takes; turret and electric: the gate that gets it;
   burn: the place in the map's list of the forest that burns; plant: the new meadow.
   saved: {picks, kills}, for each wave so far what was picked before it and how many a turret killed in it. */
export function makeTown(plan, saved) {
  const picks = [...saved?.picks ?? []], kills = [...saved?.kills ?? []];
  const count = (id, waves) => picks.slice(0, waves).filter(p => p === id).length;
  const harm = wave => picks.slice(0, wave).filter(p => plan.harmful.includes(p)).length + plan.kill * kills.slice(0, wave).reduce((sum, n) => sum + n, 0);
  const has = (id, wave) => count(id, wave + 1) > 0;
  const lands = {};   // the map with and without each change, always the same object
  const fill = (list, wave, none) => { while (list.length < wave) list.push(none); };   // no holes, so that it can be saved
  return {
    harm,
    /* The harm for each pick before this wave, 0 to 1: how dark it is. */
    share: wave => Math.min(1, harm(wave) / Math.max(1, picks.slice(0, wave).filter(Boolean).length)),
    offer: wave => picks[wave] ? null : plan.before[wave] ?? null,   // still to be answered
    picked: wave => picks[wave] ?? null,
    pick(wave, id) { fill(picks, wave, null); picks[wave] = id; },
    killed(wave, n) { fill(kills, wave, 0); kills[wave] = n; },
    kills: wave => kills[wave] ?? 0,
    /* The creatures of a wave, `all` of them without any harm or help. */
    creatures: (wave, all) => [...all.filter((_, i) => picks[wave] !== 'party' || i !== plan.away[wave]), ...(plan.extra[wave] ?? []).slice(0, Math.floor(harm(wave)))],
    blasts: wave => count('blast', wave + 1),
    moves: wave => picks[wave] === 'move' ? 1 : 0,
    turret: wave => has('turret', wave) ? plan.turret : null,   // the gate that has it
    burnt: wave => has('burn', wave),
    electric: wave => has('electric', wave) ? plan.electric : null,
    /* The map as the picks have changed it. */
    land(wave, map) {
      const burnt = this.burnt(wave), planted = has('plant', wave);
      if (!burnt && !planted) return map;
      return lands[[burnt, planted]] ??= {...map, forest: map.forest.map((f, i) => burnt && i === plan.burn ? {...f, burnt} : f), meadow: planted ? [...map.meadow, {...plan.plant, planted}] : map.meadow};
    },
    /* What is saved with the chapter that ends with this wave. */
    saved: wave => ({picks: picks.slice(0, wave + 1), kills: kills.slice(0, wave + 1)}),
  };
}
