# End of a run

Type: grilling
Status: resolved
Blocked by: 07

## Question

What happens when the net opens on the last day, and when can a run end early (everyone dead, the village collapsed)? With the ending shapes out of scope, what does the end screen show: the living, the dead by name, families kept together, the state of the village? Is there a score for the engine's best-score slot, and if so what number?

From [Village resilience](07-village-resilience.md): how villagers who **fled** count at the end, neither saved nor dead.

## Answer

2026-12-13, in one round. The author accepted every recommendation ("yes all").

**The net opens after day 8.** Day 8 is played in full and its dusk runs (burials, the plague, fleeing). The net then opens in place of the 9th dawn report, and the run ends. Every villager still in the village at that moment is **living**, Sick and Critical included: their state is shown, but they count.

**Ending early.** A run ends before the net only when nobody is left in the village (every villager dead or fled), at the dusk where that happens. Low cooperation does not end a run (it acts through fleeing), nor does the plague burning out (incubation is hidden, so the player cannot know it has). The historian cannot leave early.

**The score is the living.** The engine's best-score slot holds the number of living villagers at the end, 0 to 24, with `scoreLabel` "Living". An empty village scores 0. No combined score: its weights would be tuning, and what survival cost is shown around the number instead.

**Fled at the end.** Fled villagers are neither living nor dead. They never add to the score and have a line of their own at the end ("Fled: 3, the Brook End household").

**A whole household.** A household is **whole** at the end when none of its members died and it has not fled (a household gone from the village is not kept together). Whole households are counted on the end screen and do not change the score.

**The reckoning, then the engine screen.** At the end the game draws a short **reckoning** before the engine's game-over screen: each named villager's fate by name, each household as living, dead and fled counts, the final cooperation, and which roles the village still has. It is a plain record, with no ending shape and no verdict (ending shapes are out of scope). The engine screen then shows the reason, the score and one detail line, for example "9 dead · 3 fled · 4 of 8 households whole".

**Two reasons.** A run ends for one of two reasons: the net opens, or the village is empty. Their words (headings, tips) belong to [Plot moments and in-game text](12-plot-and-text.md).

**Handed on.** To [The phone screen](10-phone-screen.md): the reckoning's layout. To [Plot moments and in-game text](12-plot-and-text.md): the words for the two reasons and the tips.

**Terms** (the net, living, whole household, reckoning) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
