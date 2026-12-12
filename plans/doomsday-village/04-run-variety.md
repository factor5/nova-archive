# What varies between runs

Type: grilling
Status: resolved
Blocked by: 01, 03

## Question

The author's main complaint about the earlier design was a puzzle that could be learned and solved. With a fixed map and mostly deterministic rules, what keeps a run from being memorized? Options to put to the author: a seeded hidden start (who is incubating), seeded villager circumstances (who flees, who refuses work), shuffled household make-up, or nothing (accept learning as mastery). Whatever varies must be driven by a seed so tests can fix it (`window.__gameTest`).

Already seeded by [The plague model](03-plague-model.md): each villager's hidden threshold and who goes to the Well each day.

## Answer

2026-12-12, the author accepted every recommendation in one round ("all yes").

**Principle.** Two parts come from [the author's source design](source-design.md): a fixed, learnable village map (section 6; procedural villages put off, section 12) and largely deterministic rules, with uncertainty from incomplete information and unknown individual circumstances (section 5). Decided here (the agent's proposal, accepted by the author): each **run** also differs in a hidden start set by its seed. The source names a fixed map as a memorization risk (section 1); the seeded start is this ticket's answer to it, so the rules can be mastered but a run cannot be memorized.

2026-12-12, wording corrected at the author's request ("was this on the new concept? i think it was not"): the first version presented the whole principle as one decision. The author chose to keep the decision and ask about seeded individual circumstances in [Resources and cooperation](06-resources-and-cooperation.md).

**Starting sickness.** On day 1, one **starting case** is Sick and shown on the first dawn report, and 1 or 2 more are Incubating, hidden, in other households. The seed picks them; the counts are tuning values. Day 1 gives a clue to act on while the unseen danger sits elsewhere.

**Who can be a starting case.**

- Every starting case is in a different household.
- The visible Sick villager is never a named villager, so no role is lost on day 1.
- A named villager may be one of the hidden Incubating cases.

No filter that rejects unfair starts: finding them is a job for the balance simulation (the map's fog).

**Household make-up** (adults and children in each household) stays fixed, as the first guess in the tuning values, not seeded.

**Nothing else is seeded in the first build.** Fleeing, refusing work and other personal circumstances are not set here; if [Time, actions and delegation](05-time-and-actions.md) or [Resources and cooperation](06-resources-and-cooperation.md) add any, they follow cooperation by rule, and anything that ever needs chance comes from the run's seed.

**The seed.** Every Play and Play again draws a fresh random seed, never shown to the player. Tests fix it with `window.__gameTest`. Together with [The plague model](03-plague-model.md), the seed sets: each villager's threshold, who goes to the Well each day, and the starting cases.

**Postponed here** (in the postponed list): household make-up shuffled per run; showing the seed or a "play this village again" option.

**Terms** (run, starting case) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
