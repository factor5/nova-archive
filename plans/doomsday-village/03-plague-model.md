# The plague model

Type: grilling
Status: resolved
Blocked by: 01

## Question

How does the plague work, and what does the player see? Settle the infection states (the source: healthy, exposed, incubating, sick, critical, recovered, dead), the routes of spread (household, crowded places, gatherings, caregiving) and the rule for each, how long each stage lasts, whether the historian's care changes the odds, and exactly which clues the dawn report shows versus what stays hidden. "Mostly deterministic, uncertainty from incomplete information": confirm, and say whether any dice remain.

## Answer

2026-12-12, the author accepted every recommendation over three rounds ("all yes").

**Infection states (6).** Healthy, Incubating, Sick, Critical, Recovered, Dead. The source's "Exposed" is not a state: a villager either carries the plague or does not, and exposure is what the historian *knows*, shown as an **exposure mark**. The word is **healthy**, never "well", which is a location.

**No dice.** Every day a villager shares a route with a Sick, Critical or Incubating villager adds 1 **exposure** per such person (a home with two sick adds 2; sizes in tuning). A villager becomes Incubating once their exposure reaches their own hidden **threshold** (1 to 3, set by the run's seed). The rules are learnable; a person is not. Exposure clears after a few days with no contact (the number in tuning), so isolation pays off and the village does not all fall ill on its own. Everything is seeded, so tests can fix it (`window.__gameTest`).

**Course of the illness.** Incubating and Sick each last a fixed number of days (tuning). Then care decides, by rule, not by odds:

| State | Tended | Untended |
|---|---|---|
| Sick | recovers | turns Critical |
| Critical | back to Sick | dies at dusk |

Recovered villagers are immune. A critical patient costs two days of tending: that is the weight of triage. Children and adults follow the same course in the first build (age differences are postponed). What tending costs (hours, medicine) belongs to [Time, actions and delegation](05-time-and-actions.md) and [Resources and cooperation](06-resources-and-cooperation.md).

**Routes of spread (5).**

1. **Household**: Sick and Critical villagers expose everyone at home; Incubating villagers expose their own household too (the hidden route).
2. **Crowded places**: everyone at the same location that day exposes each other. Each household sends one adult to the Well every day, chosen by the seed; at a working place, its household plus any helpers sent there by work orders (those belong to [Time, actions and delegation](05-time-and-actions.md)). No other daily movement.
3. **Gatherings**: a church service exposes everyone who attends.
4. **Caregiving**: a villager nursing sick kin in another household is exposed.
5. **Unburied dead** expose their household; anything else a body does belongs to [Village resilience](07-village-resilience.md).

**Who goes out.** Villagers in 1348 do not know to stay home: Sick villagers keep working and fetching water, Critical villagers are bedridden, and only a quarantine keeps a household in (its costs belong to later tickets). The historian is immune and carries nothing.

**The dawn report.**

- **Shown**: who is Sick or Critical, deaths, recoveries, and exposure marks with their cause ("was at the Well with a sick man", "nursed her brother", "attended Mass"). A mark stays until that villager's exposure clears, so marks build up and rising risk can be read without seeing a threshold. For the 19 unnamed villagers, marks show in the household counts ("East Row: 2 healthy (1 marked: Well), 1 sick"); the layout belongs to [The phone screen](10-phone-screen.md).
- **Hidden**: who is Incubating, and every threshold.
- **Examine** reveals incubation only on the villager's last day before symptoms (an early fever): her knowledge helps without making her all-knowing.

**Postponed here** (in the postponed list): age changing the course of the illness.

**Terms** (healthy, incubating, sick, critical, recovered, exposure, exposure mark, dawn report) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
