# Village resilience

Type: grilling
Status: resolved
Blocked by: 02, 05, 06

## Question

How does the village fall apart? The source proposes Village Resilience (food production, manpower, burial capacity, cooperation) with a feedback loop: fewer workers, less food, more hunger, more sickness, fewer burials, less cooperation. Is resilience a number shown to the player, or only the visible state of those parts? Which links of the loop are in the first build, and what does an unburied body or a closed bakery actually do?

From [Resources and cooperation](06-resources-and-cooperation.md): what unburied bodies do to cooperation, whether and when villagers flee, and anything else a collapse of cooperation does.

## Answer

2026-12-13, in one round. The author accepted every recommendation ("yes all").

**No resilience number.** The village's ability to sustain itself is the visible state of its parts: rations in the granary, able hands, unburied bodies and cooperation. No score sums them and no rule reads one; "resilience" is a design word, not a term on screen. The source's loop is already wired by earlier decisions (lost roles, half rations without Joan, no grain without Walter, hunger doubling exposure, refusals through willingness); this ticket adds neglect and flight.

**Burial.** While Edwin works he buries 2 bodies each dusk (tuning, first guess), oldest first. The Bury action and Bury work orders add to that. A body stays where the villager died, in their household or at the Sick-house; one at the Sick-house exposes no household but still needs burying and still counts as neglect.

**Neglect.** At each dusk where any body has lain unburied since an earlier dusk, cooperation falls by 1: one fall per dusk, however many bodies. A dusk with no body left over costs nothing, so bodies alone never spiral.

**Fleeing.** At dusk, while cooperation is 1 or less, one household flees: the least willing one (highest hidden willingness) that is not quarantined and has no named villager. All its members leave the village: they no longer eat, work or take part in the plague. **Fled** is a fate of its own, neither saved nor dead; how it counts is for [End of a run](09-end-of-run.md). Quarantine holds a household in, so it cannot flee, at quarantine's usual cooperation cost.

**Nothing else.** A collapse of cooperation works only through refusals and fleeing. There is no fear stat: unburied bodies stand for the source's "neglect and fear".

**Dusk order (complete).** Work orders → roles (Edwin buries, the Farm adds grain) → households fetch and eat, and hunger levels move → the plague → cooperation changes (including neglect) → fleeing → dawn report. A body buried today exposes no one tonight; a household flees on the cooperation the dusk ends with.

**Handed on.** To [End of a run](09-end-of-run.md): how fled villagers count at the end.

**Terms** (body, burial, neglect, fled) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
