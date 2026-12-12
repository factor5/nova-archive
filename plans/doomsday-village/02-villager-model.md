# The villager model

Type: grilling
Status: resolved
Blocked by: 01

## Question

Which villager attributes are real in the first build (the source lists health, infection status, hunger, fatigue, trust, occupation, family), and which are cut to keep it from being an accounting exercise? Are the 5 named villagers modelled differently from the other 19 (the source: "other villagers can be represented more simply"), and how? What does losing each occupation do to the village (baker, farmer, priest, gravedigger, …)?

## Answer

2026-12-12, the author accepted every recommendation ("all yes"), and asked that the ideas put off here are never lost: "i dont want to loose the initial ideas that we postpone now. i need a clear and guaranteed way to return to them at some point", and "returning to them will be my choise". They are in [the game's postponed list](../../games/doomsday-book/POSTPONED.md).

**What a villager is.** Every one of the 24 villagers has an infection state (its stages are for [The plague model](03-plague-model.md)), a household, and is an adult or a child. Nothing else in the first build:

- **Health is the infection state.** No hit points, no separate health number, no "weakened" flag. Anything hunger does to the odds is settled in [Resources and cooperation](06-resources-and-cooperation.md).
- **Hunger belongs to the household**, one level per home (8, not 24), because food goes out to households.
- **No villager fatigue.** The "exhausted gravedigger" shows as burial falling behind. The historian's own limits stay in the map's fog.
- **Adult or child.** [Resources and cooperation](06-resources-and-cooperation.md) decides whether only healthy adults count as manpower, [The plague model](03-plague-model.md) whether age changes the odds. The split per household is a first guess in the tuning values.
- **Trust** (per villager, village, or both) is for [Resources and cooperation](06-resources-and-cooperation.md).

**The other 19.** Each is tracked separately in the simulation (infection, adult or child, household) with no name and no role; the screen shows them as household counts ("East Row: 2 well, 1 sick, 1 dead"). The source's warning applies: households must not become mere population counters.

**Named villagers.** The same infection rules as everyone, plus a name, a role and short lines of text. Nothing else in the simulation; their requests and pressures belong to [The two dilemmas](08-two-dilemmas.md).

**Roles.** A role stops once its holder shows symptoms and returns if they recover. Amounts belong to later tickets.

| Named villager | Role | While working | When lost |
|---|---|---|---|
| Walter | farmer | the Farm adds food each day | no new food |
| Joan | baker | grain becomes bread at the Bakery | less food reaches households each day |
| Hugh | steward | runs the Manor's granary and organises helpers: one of the day's work orders | one work order fewer |
| Father Osric | priest | holds the village together | cooperation drifts down each day |
| Edwin | gravedigger | buries the dead | burial stops unless someone is sent to do it |

**No one takes over a lost role.** It is gone until its holder recovers: the sharpest form of "the person and the role", to be revisited after a playtest.

**Grief.** When someone in a named villager's household or close kin dies (Joan's sister is Edwin's wife), that named villager does not work the next day. This is how one death reaches two households.

**Postponed here** (each in the postponed list): a separate health number or "weakened" flag; hunger per villager; villager fatigue; invented first names for the 19; someone taking over a lost role; grief lowering cooperation.

**Terms** (role, adult, child, grief) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
