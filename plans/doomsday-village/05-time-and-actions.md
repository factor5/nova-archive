# Time, actions and delegation

Type: grilling
Status: resolved
Blocked by: 01, 03

## Question

How does a day's work happen? Settle the historian's day (the source: 8 hours), the list of actions with their costs and targets (visit, examine, tend, bury, deliver food, quarantine, investigate, sanitation, negotiate, food production), how travel is charged, and delegation (the source: 2 work orders a day; helpers may refuse, slack, fall ill or leave). Is the day planned up front and then run, or acted out one action at a time? Which actions are in the first build?

## Answer

2026-12-12 to 2026-12-13, over three rounds. The author accepted every recommendation except the shape of the day, where they asked to see both options in detail and then chose: "Option A, with delegation and morning priorities borrowed from Option B."

**The pillar** (the author's words): "The player can change their plans at any moment, but cannot get back the time already spent." In their reasoning: "That gives you flexibility, meaningful decisions and a natural source of tension without burdening the mobile interface with a complicated planning system." It goes into the README as one of the game's pillars, and every later action or screen is tested against it: are plans still changeable, and is spent time final?

**The day.** Dawn report → **dawn planning** → the day → **dusk**.

- **Dawn planning**: she gives the day's work orders and **pins** up to 3 households or villagers as today's priorities. A pin is only a reminder (it heads the lists and is marked on the map); no rule reads it. Then "Start the day".
- **The day**: she acts one action at a time and each resolves at once (Examine's answer shows straight away, so it can change the rest of the day), until the hours run out or she taps **End day**.
- **Turned down for later**: the source's "plan, then watch" day (build the whole day as a list, then watch it run). It is in the postponed list in case days feel too easy to fix up as you go.

**Hours.** 8 a day, counted in half-hours (tuning). Hours left at dusk are lost; she cannot start an action she lacks the hours to finish.

**Travel.** She stands at one location and starts each day at the Sick-house. Tapping a place walks her the shortest way: a near road costs ½ hour, a far road 1 hour (tuning). There is no Visit action: going there is the visit.

**Actions (6 in the first build).** Each is done where its target is. Costs other than hours are named here and sized in [Resources and cooperation](06-resources-and-cooperation.md).

| Action | Hours | Other cost | Does |
|---|---|---|---|
| Examine a household | 1 | none | catches anyone on their last incubating day ([The plague model](03-plague-model.md)) |
| Tend one patient | 2 | medicine | that patient counts as tended at dusk |
| Move a Sick or Critical villager to the Sick-house | 1 | none | see below |
| Bury one body | 2 | none | removes an unburied body |
| Deliver food to a household | 1 | food | that household gets the food |
| Quarantine a household | 1 | cooperation | see below |

Investigate, Sanitation, Negotiate and Organise food production wait in the postponed list: none has a rule in the plague model to act on yet.

**The Sick-house.** A villager moved there leaves the household route, so they no longer expose their family; she tends them there with no travel. They stay until they recover or die. Their household's exposure clears by the plague rule.

**Quarantine.** Lasts until she lifts it, which is free and done from anywhere. A quarantined household goes nowhere: no Well, no work, and a named villager's role there stops (quarantine the Bakery and Joan stops baking). Its people eat only what is delivered; what hunger does is for [Resources and cooperation](06-resources-and-cooperation.md).

**Work orders.** 2 a day while Hugh works, 1 otherwise ([The villager model](02-villager-model.md)). Given in dawn planning or at any time in the day, from anywhere, at no hours; changed or cancelled freely until End day, since orders cost no time. Each sends one healthy adult, a **helper**, from a household she picks to do one task, carried out at dusk; the helper is exposed at that place (the crowded-place route). Two kinds: **Bury** (one body) and **Carry food** (from the granary to a household). A helper fails only by being Sick or by refusing (the refusal rule is for [Resources and cooperation](06-resources-and-cooperation.md)); no slacking, no random walking off.

**Mass.** One service, on day 7, attended by every household that is not quarantined (the gathering route). She can ask Father Osric to cancel it: 1 hour at the Church, at a cooperation cost sized in [Resources and cooperation](06-resources-and-cooperation.md).

**Dusk order.** Work orders, then roles (food, burial), then the plague (exposure, then the course of illness using today's tending, then deaths), then the dawn report. Hunger and resilience slot in once [Resources and cooperation](06-resources-and-cooperation.md) and [Village resilience](07-village-resilience.md) decide them.

**Handed on.** To [Resources and cooperation](06-resources-and-cooperation.md): the refusal rule, medicine per tend, food per delivery, the cooperation cost of quarantine and of cancelling Mass. To [The phone screen](10-phone-screen.md): dawn planning and pins. The map's fog on the historian's own limits graduates to [The historian's own limits](17-historians-limits.md).

**Postponed here** (in the postponed list): "plan, then watch"; Investigate; Sanitation; Negotiate; Organise food production.

**Terms** (dawn planning, the day, dusk, hour, pin, work order, helper, quarantine, Mass) are in [the game's glossary](../../games/doomsday-book/GLOSSARY.md).
