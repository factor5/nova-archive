# Source design: Doomsday Book (the author's document)

The author's design direction, exported from a design conversation and handed to the map on 2026-12-12. Converted from .docx unchanged in content. It is **input, not decisions**: a decision is made only when a ticket resolves it.

## Contents

- 1\. Starting concept and identified problems

- 2\. Alternative directions explored

- 3\. Chosen direction

- 4\. Core game concept and design pillars

- 5\. Core gameplay loop

- 6\. Village and population simulation

- 7\. Resource and action systems

- 8\. Plague and information model

- 9\. Moral decision system

- 10\. Village collapse and campaign progression

- 11\. Outcomes and endings

- 12\. Prototype scope and technical model

- 13\. Open design decisions

- Appendix: Original concept breakdown

## 1. Starting concept and identified problems

The project began as a small game inspired by Connie Willis’s Doomsday Book. The protagonist is a historian from future Oxford stranded in a plague village in 1348. She understands how the plague spreads, is immune to it, and nurses the dying while waiting for the time net to reopen.

The initial design, titled Hold the Bleed, used a fixed village board, deterministic infection spread, a small action-card deck and a survival tally. The intended emotional premise was strong: the protagonist can predict where the plague will go, but has only a few terrible ways to stop it.

The concern raised in the conversation was that the implementation felt like a conventional optimization puzzle rather than a compelling experience of hopelessness. The player could learn the fixed map and solve the infection system mathematically. Houses and population counts risked turning people into abstract units, while grief cards punished deaths without necessarily creating meaningful emotional consequences.

## Key design diagnosis

| **Original element**         | **Concern identified**                                                                 |
|------------------------------|----------------------------------------------------------------------------------------|
| Fixed 3×3 village            | May become a memorized puzzle.                                                         |
| Perfectly predictable spread | Can remove uncertainty and make play overly mathematical.                              |
| Cards as primary actions     | Can make the experience feel abstract and detached.                                    |
| Houses as units              | Can reduce villagers to population counters.                                           |
| Grief cards                  | Punish the player for deaths without necessarily creating meaningful choices.          |
| Alive score                  | Encourages optimization of survivors rather than consideration of what survival costs. |

The central proposed shift: the player should not merely manage infection. The player should manage the collapse of a community. The plague is the mechanism driving that collapse.

## 2. Alternative directions explored

## A. The Last Winter

A village-survival strategy game. The player keeps the village functioning while systems deteriorate. Daily situations include sick families, an exhausted gravedigger, a baker unable to work, a priest demanding gatherings, food shortages and villagers considering flight.

Its defining mechanic is community dependency: villagers have roles, and the village relies on them. Losing a baker, farmer, priest or gravedigger creates cascading consequences beyond the loss of one life.

## B. No One Comes

A more intimate narrative-survival experience focused on a handful of characters. The player manages relationships, trust, health and emotional states. The central pressure comes from being unable to fulfil every request: stay with a dying child or help the gravedigger, tell the truth or offer reassurance, comfort one person or prevent another crisis.

## C. The Impossible Choice

A tactical management game retaining the board-and-card structure but introducing competing emergencies, imperfect information and irreversible deadlines. The player might close a well and deprive the village of water, stop church gatherings and lose the priest’s trust, or move a family and expose those helping them.

## D. The Book of the Dead

A narrative strategy/roguelite direction in which the historian documents villagers’ names, relationships, memories and stories. Time spent preserving a story is time not spent helping someone survive. The historian’s role as a witness becomes a central mechanic.

## Chosen synthesis

The recommended direction combined the community collapse of The Last Winter, the personal stakes of No One Comes, and the difficult tactical decisions of The Impossible Choice. The user then selected strategy as the primary identity and moral dilemmas as the dominant emotional experience.

## 3. Chosen direction

**A turn-based tactical survival strategy game in which the player must decide who receives scarce resources, who gets protected, and who must be sacrificed.**

Moral choices should not be arbitrary dialogue options or a separate morality meter. They should emerge naturally from the strategy systems: too little medicine for all patients, too little food for all households, too few hours to visit every location, and too few healthy villagers to perform essential work.

The desired player experience is not that every death means the player played badly. It is that the player understands what ideally needs to be done, but cannot afford to do everything.

## 4. Core game concept and design pillars

You arrive in a small English village during the Black Death. The population is approximately 25–30 people. Some are healthy, some infected and some dying. The villagers have their own beliefs and fears; they may attribute the disease to bad air, divine punishment or other causes.

The protagonist understands the disease but has limited time, supplies and influence. Her objective is to keep as many people alive as possible until the time net reopens, while deciding what she is willing to sacrifice. There is no perfect outcome.

| **Pillar**         | **Design principle**                                           |
|--------------------|----------------------------------------------------------------|
| Scarcity           | There is never enough time, food, medicine or manpower.        |
| Consequences       | Decisions have persistent and sometimes cascading effects.     |
| Moral conflict     | Saving one person can put another at risk.                     |
| Strategic planning | Preparation can prevent disasters, but cannot eliminate them.  |
| Inevitability      | The situation deteriorates even when the player performs well. |

## 5. Core gameplay loop

| **Phase**           | **Purpose**                                                                                            |
|---------------------|--------------------------------------------------------------------------------------------------------|
| Dawn – Assess       | Review infection, resources, deaths, requests and emerging threats.                                    |
| Planning – Allocate | Choose how to spend time, food, medicine, manpower and cooperation.                                    |
| Day – Execute       | Visit locations, treat patients, organize burials, quarantine, move people, negotiate and investigate. |
| Dusk – Resolve      | Progress infection, recovery and death; consume food; resolve work and social consequences.            |
| Night – Reflect     | Receive reports, update the journal and historical record, and prepare for the next day.               |

The simulation should be largely deterministic. Uncertainty should come primarily from incomplete information and unknown individual circumstances, not arbitrary random outcomes.

## 6. Village and population simulation

Use a fixed village map, expanded from the original nine-house board to approximately 10–12 locations. The map remains compact and learnable, but it represents a functioning community rather than a pure infection puzzle.

| **Location**        | **Function**                                    |
|---------------------|-------------------------------------------------|
| Church              | Religious gatherings and community influence.   |
| Manor               | Food storage, authority and supplies.           |
| Infirmary           | Treatment and patient care.                     |
| Well                | Water supply and possible contamination source. |
| Bakery              | Food processing and distribution.               |
| Gravedigger’s house | Burial capacity and labour.                     |
| Farm                | Food production.                                |
| Cottages            | Households and population.                      |

Start with approximately 25–30 villagers in 8–10 households. Use 5–7 individually modelled named characters; other villagers can be represented more simply.

Suggested villager attributes:

- Health

- Infection status

- Hunger

- Fatigue

- Trust in the protagonist

- Occupation

- Family relationships

Occupations should matter to the simulation. Losing the baker reduces baking capacity; losing the farmer reduces food production; losing the priest can make cooperation harder; losing the gravedigger reduces burial capacity. The player must consider both the person and the role they fulfil.

## 7. Resource and action systems

## Primary resources

| **Resource**          | **Purpose**                                                                |
|-----------------------|----------------------------------------------------------------------------|
| Time                  | The protagonist’s available working hours; consumed by actions and travel. |
| Food                  | Daily consumption; hunger weakens people and increases vulnerability.      |
| Medicine and supplies | Scarce materials for treatment, nursing, sanitation and interventions.     |
| Manpower              | Healthy villagers available for work, transport and support.               |
| Cooperation           | The village’s willingness to follow instructions and help one another.     |

Keep resources deliberately limited. Avoid turning the game into an accounting exercise. Money is not recommended as a primary resource.

Resources and actions are separate constraints: the player may have medicine but not enough time to visit patients, or time to organize a burial but not enough manpower to dig graves.

## Actions and time budget

Replace the original card system with a combination of personal working hours, resource costs and delegated work. An initial tuning target is eight working hours per day.

| **Action**               | **Indicative time** | **Additional cost**  |
|--------------------------|---------------------|----------------------|
| Visit a house            | 1 hour              | Travel               |
| Examine a patient        | 1 hour              | None                 |
| Tend a patient           | 2 hours             | Medicine or supplies |
| Organize burial          | 2 hours             | Manpower             |
| Deliver food             | 1 hour              | Food                 |
| Quarantine a house       | 1 hour              | Cooperation          |
| Investigate infection    | 2 hours             | None                 |
| Organize sanitation      | 2 hours             | Manpower             |
| Negotiate with villagers | 1–2 hours           | None                 |
| Organize food production | 2 hours             | Manpower             |

These are starting balance values, not final numbers.

## Delegation

The protagonist can organize villagers to distribute food, coordinate burials, persuade people to isolate or increase food production. Delegation consumes manpower but can reduce the protagonist’s direct time cost. Assigned villagers may refuse, work inefficiently, become infected or abandon their assignment because of personal circumstances.

Initial constraint: eight personal working hours, two delegated work orders per day, and a limited number of simultaneous activities.

## 8. Plague and information model

Retain the protagonist’s medical knowledge, but replace exact infection arrows with a risk and exposure model. The player should understand more than the villagers, but should not be omniscient.

| **Infection state** | **Description**                          |
|---------------------|------------------------------------------|
| Healthy             | No known infection.                      |
| Exposed             | Has had contact with an infected person. |
| Incubating          | Infected but without symptoms.           |
| Sick                | Showing symptoms.                        |
| Critical            | Severe illness.                          |
| Recovered           | Survived and recovered.                  |
| Dead                | Deceased.                                |

Transmission can occur through close contact, shared households, crowded locations, gatherings and caregiving. Interventions include isolation, separating households, restricting gatherings, sanitation and reducing unnecessary contact.

These interventions have costs. Isolation can reduce exposure but also prevent people from receiving food and assistance unless delivery is organized separately.

At dawn, provide observations such as new symptoms, recent visits to infected households, exposure at gatherings and caregiving contacts. These clues support informed decisions without revealing every latent infection.

## 9. Moral decision system

Do not create a separate morality score. Morality should emerge from decisions made within the existing systems.

## A. Who deserves treatment?

The player may have three doses for five sick villagers. Prioritization can be based on likelihood of recovery, severity, age, importance to village functions or family support. These criteria conflict; there should be no universally optimal answer.

## B. Individual survival versus collective survival

Quarantining an infected family can protect neighbours but requires food, water and care. Allowing them to remain in the community may preserve their access to support while increasing exposure risk.

## C. Personal relationships versus strategic priorities

A critically ill gravedigger may be essential to burial operations. Spending hours treating him can mean abandoning other patients. Saving him may preserve a critical village function, but the cost is borne by identifiable people.

## D. Authority versus consent

The protagonist has knowledge but little political power. She can persuade, negotiate, offer incentives, request cooperation, work through local leaders or impose restrictions. Forced quarantine may reduce infection risk but damage cooperation.

## Illustrative dilemma: The last bread

The granary contains enough food for one more day of normal consumption. The farmer proposes rationing; the manor steward demands his customary share; three sick households have almost no food.

- Equal rationing: everyone receives less; this preserves a sense of fairness but may weaken vulnerable people.

- Prioritize sick households: improve their survival chances, but healthy workers may become hungry and less productive.

- Preserve food for essential workers: protect production and distribution, but leave some families with almost nothing.

- Take control of the manor’s stores: gain supplies, but risk resistance and loss of cooperation.

The decision should affect food, health, manpower, trust and future cooperation. There is no morality score and no universally correct answer.

## 10. Village collapse and campaign progression

## Village resilience

Introduce Village Resilience: the village’s ability to sustain itself. It represents functioning infrastructure, available labour, food production, burial capacity and social cooperation. It should not be merely another name for population or morale.

Possible tracked dimensions include food production, available manpower, burial capacity and community cooperation. Their interactions create a feedback loop:

1.  Fewer healthy villagers reduce production and labour.

2.  Reduced production creates food shortages.

3.  Hunger increases vulnerability.

4.  More sickness further reduces available workers.

5.  Fewer workers mean fewer burials and neglected tasks.

6.  Neglect and fear reduce cooperation.

7.  Reduced cooperation makes future interventions harder.

The player must preserve the village’s ability to function tomorrow, not just respond to today’s emergencies. Sometimes it will be too late.

## Campaign structure

| **Act**                | **Days** | **Situation**                                                                                                | **Strategic challenge**                                                        |
|------------------------|----------|--------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------|
| I – The first signs    | 1–3      | Village still functions; population is suspicious but cooperative; infection is limited.                     | Establish priorities before deterioration.                                     |
| II – The dying village | 4–8      | Infection spreads; key villagers become sick; food and labour become scarce; tensions rise.                  | Preserve essential functions while accepting that some people cannot be saved. |
| III – The last days    | 9–12     | Village barely functions; supplies are nearly exhausted; people have died or fled; protagonist is exhausted. | Decide what remains worth protecting before the time net reopens.              |

The proposed campaign length is 10–12 days. Avoid artificial difficulty spikes; difficulty should emerge from accumulated consequences.

## 11. Outcomes and endings

Move away from a binary alive-count score. Evaluate outcomes across several dimensions, without necessarily displaying them as five numerical scores.

| **Outcome dimension** | **What it represents**                                     |
|-----------------------|------------------------------------------------------------|
| Lives preserved       | How many people survived.                                  |
| Families preserved    | How many families remained together.                       |
| Village functioning   | Whether essential social structures survived.              |
| Stories preserved     | Whether the protagonist documented people and their lives. |
| Personal cost         | What the protagonist sacrificed to help others.            |

Possible ending shapes include:

- The survivors: a handful survive, but the village is abandoned.

- The caretaker: few survive, but the protagonist manages to care for them until the end.

- The witness: many die, but their stories and identities are preserved.

- The failure: the village collapses completely.

- The impossible success: many survive, but at tremendous personal cost.

The protagonist’s return to the future should connect the village’s individual lives to her role as a historian. The village may be historically insignificant, but the people she encountered are not.

## 12. Prototype scope and technical model

## Prototype 1 – The village under pressure

| **Element**      | **Initial scope**                                                                                                  |
|------------------|--------------------------------------------------------------------------------------------------------------------|
| Campaign         | 8 days                                                                                                             |
| Villagers        | 24                                                                                                                 |
| Map locations    | 10                                                                                                                 |
| Named characters | 5                                                                                                                  |
| Moral dilemmas   | At least 8                                                                                                         |
| Core systems     | Map, households, infection, time budget, resources, delegation, cooperation, resilience, consequences and endings. |

Explicitly postpone procedural villages, complex dialogue trees, character skill trees, sophisticated economic simulation, multiple playable characters, elaborate crafting and complex random events.

## Technical architecture

Keep the simulation model independent of the UI. A useful core model includes Village, Villager, Location, Resources, DailyBudget, GameAction and GameState. Prefer a deterministic transition of the form:

**GameState + GameAction → New GameState + Events**

This supports simulation tests, reproducible scenarios, day replay, balance tuning and automated runs to discover dominant strategies. If one strategy consistently dominates, the dilemmas may not be sufficiently balanced.

## 13. Open design decisions

| **Question**                                  | **Recommended direction**                                                                                                       |
|-----------------------------------------------|---------------------------------------------------------------------------------------------------------------------------------|
| Can the player deliberately sacrifice people? | Yes. Knowingly denying treatment because another person is more valuable to the village should be a central strategic mechanic. |
| How deterministic should the simulation be?   | Mostly deterministic, with incomplete information. Players should learn the rules rather than lose to arbitrary hidden rolls.   |
| Does the protagonist have authority?          | Very limited authority. She has knowledge, not political power; she must persuade, negotiate, organize and sometimes deceive.   |

## Final design statement

**A turn-based survival strategy game where the player manages the limited resources of a plague-stricken medieval village, making irreversible decisions about who to save, who to sacrifice, and what remains of the community when the plague is over.**

Design priorities:

8.  Meaningful scarcity and action economy.

9.  Individual villagers and their dependencies.

10. Cascading consequences.

11. Moral dilemmas embedded in strategic decisions.

12. Progressive village collapse.

13. Narrative presentation and atmosphere.

The statistics should support the decisions, not become the objective. The intended emotional response is: “I know what I should have done. I just couldn’t afford to do it.”

## Appendix: Original concept breakdown

The following is a concise record of the starting design supplied with the conversation, retained to show what the new direction is evolving from.

## Hold the Bleed – original idea

A historian from future Oxford is stranded in a plague village in 1348. She understands how plague spreads and is immune to it, but that does not save anyone. Each day she can see where the plague will go next, but has only a few ways to stop it. Deaths clog her deck with grief until she can barely act.

## Original board and rules

- One fixed village on a 3×3 grid, with 9 houses, 12 roads and 22 people.

- The plague starts in the middle house, which contains four people.

- House states: Well, Sick, Sealed, Dead and Empty.

- At dawn, draw four cards; arrows show exactly where the plague will spread at dusk.

- At dusk, plague spreads along unblocked arrows; untended sick houses and sealed houses lose one person; each death adds a grief card.

- A sick house spreads to one well neighbour along an open road: the one with the most people.

- A house containing unburied dead spreads along every open road.

- Boarded roads and sealed houses stop all spread.

## Original cards

| **Card** | **Count**       | **Effect**                                                                           |
|----------|-----------------|--------------------------------------------------------------------------------------|
| Board up | 3               | Closes a road for the rest of the run.                                               |
| Tend     | 2               | Prevents deaths in a sick house for one night; two nights of tending allow recovery. |
| Move     | 2               | Moves a well family into an empty house.                                             |
| Bury     | 2               | Clears a house of the dead and removes one grief card.                               |
| Seal     | 1               | Stops spread from a sick house; everyone inside dies, one per night.                 |
| Grief    | Added per death | Does nothing and takes up a hand slot.                                               |

Original ending: the net opens after day 10; the score is the number of people alive. A hand of only grief cards or a completely dead village results in a score of zero.

Original tone: winter, frozen ground, dark timber houses, sackcloth cards, restrained non-graphic deaths, sparse sounds such as hammering, digging, murmurs, bells and the sound of the time net opening.

Original deferred features: map phase for finding the return point, random villages, difficulty settings, extra cards and the Oxford half of the story.
