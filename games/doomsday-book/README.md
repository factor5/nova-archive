# The Weight of the Living (*Doomsday Book*)

This folder is the game's self-contained package. General rules and the process are in [`../README.md`](../README.md); the engine contract is in [`../engine/README.md`](../engine/README.md). The words the game uses are in [`GLOSSARY.md`](GLOSSARY.md), ideas put off for later in [`POSTPONED.md`](POSTPONED.md). Improvement ideas for the learning curve, still open, are in [`improvement-ideas.md`](improvement-ideas.md). A simpler version of the game, decided with the author from 2027-01-02 on and not built yet, is in [`smaller-game.md`](smaller-game.md).

This spec was agreed with the author in a Q&A from 2026-12-12 to 2026-12-13 (wayfinder effort [`plans/doomsday-village/`](../../plans/doomsday-village/map.md), which keeps the reasons behind each decision). It was written from scratch; the core build (section 11, step 1) replaced everything else in this folder.

## 1. Overview
| | |
|---|---|
| Book | *Doomsday Book*, Connie Willis (`doomsday-book--connie-willis`; Hugo 1993, Nebula 1992, Locus 1993) |
| Game | The Weight of the Living: a turn-based survival strategy game in a plague village |
| Slug | `doomsday-book` (unchanged) |
| Status | `beta`: core build (build plan step 1, section 11); the author plays it next |
| Renderer | Phaser 4 (`"renderer": "phaser"` in `game.json`; section 6) |
| Identity and text for the engine | `game.json` |
| Glue between the layers | `game.js` |
| Rules and simulation (no Phaser) | `sim/`, tuning in `sim/tuning.js` |
| Drawing, panel, words | `scenes/`, the HTML panel in `scenes/panel.js` with its icons in `scenes/icons.js`, every player-facing word in `scenes/text.js` |
| Sound and vibration | `sounds.js` (section 10) |
| Frame and panel styles | `frame.css` (section 5) |
| Tests | `tests/sim/*.test.js` (Node), `tests/doomsday-book.feature`, `tests/steps.js` (Playwright Test, project `game-doomsday-book`) (section 9) |
| Balance script | `tools/balance.mjs` (section 9.4), never served |

**Why this game:** a stranded historian who cannot catch the plague spends scarce hours, food, medicine, hands and goodwill on a village that can, deciding who to save and who to let go. There is never enough, and no perfect outcome.

**Scale (author, 2026-12-12):** 8 days, 24 villagers, 10 locations, 5 named villagers. A run may take longer than the usual 2 to 5 minutes: "just recommendation and not mandatory rule, so stick to this plan and lets see how it goes".

**Phone first:** portrait and landscape, touch only.

### 1.1 Pillars
- **"The player can change their plans at any moment, but cannot get back the time already spent."** (the author, 2026-12-13): "That gives you flexibility, meaningful decisions and a natural source of tension without burdening the mobile interface with a complicated planning system." Every action and screen is checked against it: are plans still changeable, and is spent time final?
- From the author's [source design](../../plans/doomsday-village/source-design.md) (section 4): **scarcity** (never enough time, food, medicine or manpower), **consequences** (decisions carry over and cascade), **moral conflict** (saving one can put another at risk), **strategic planning** (preparation prevents some disasters, never all) and **inevitability** (the village gets worse even when played well).
- **Morality comes out of the systems**, not a morality score: every hard choice is one the rules create anyway.
- **Learnable rules, unreadable people.** No dice: the rules are fixed and can be mastered, but each run's hidden start and each villager's hidden thresholds are set by a fresh seed, so a run cannot be memorised.

## 2. Plot moments (approved by the author, 2026-12-13)
Written from scratch in our own words, with no names from the novel (`../README.md` 5). Source: the plot section of the novel's Wikipedia article, read as a reference only; it is complete and covers both timelines to the end. The game uses only the village half.

| # | Moment | In the game |
|---|---|---|
| 1 | A young historian from a future Oxford is sent back to study the Middle Ages. A mistake in the settings lands her decades late, in the plague year. | Background (intro) |
| 2 | She wakes ill in a manor village, not knowing where the way home lies, and over the winter feasts slowly finds a place among its people. | Background |
| 3 | The way home is shut from the other side, and the day set for her return passes. | Background (intro) |
| 4 | A traveller brings the plague. Her own time's medicine protects her, and she nurses the sick beside the village priest. | Where a run starts |
| 5 | Nearly everyone she has come to know dies, and one flees. In the end, help from her own time comes for her. | The outcome the player may change; the net opening ends the run |

The villagers are invented people and roles.

## 3. Text in the game
Drafts, corrected at the first playtest. Player text speaks to "you"; the spec and the glossary say "the historian". Engine text goes in `game.json`; every word the game draws or shows in its panel is in `scenes/text.js`.

- **Title:** *The Weight of the Living* (the author's, 2026-12-12).
- **Genre:** "Turn-based survival strategy".
- **Blurb:** "A plague village, eight winter days, and a stranger who cannot fall ill. Spend your hours, food and medicine on the people you can save before the net opens."
- **Intro:** "You came from a far future to study this village, and the way home closed behind you. Now the plague is here. You cannot catch it; they can. The net opens in eight days."
- **How to play** (no tuning numbers, so they don't go stale):
  1. "Each dawn brings news of the sick and the dead. Give the day's work orders, then start the day."
  2. "Tap a place to walk there, then tend, examine, quarantine, feed or bury. Spent hours never come back."
  3. "At dusk the plague moves on. Keep the dead buried and the village willing, or households will flee."
- **Score label:** "Living".
- **End reasons** (the game-over heading) and their tips, each stating a rule rather than a number:
  - **The net opens**: "Tip: the sick pass it to everyone at home. Move them to the Sick-house early."
  - **The village is empty**: "Tip: every body left past dusk costs the village's goodwill, and a village with none left runs. Keep the dead buried."
- **Title cards:** "Dawn · Day 3", "Dusk", "The net opens".
- **Dusk screen:** heading "Dusk"; each event one short line in the past tense, in dusk order, naming the household or named villager, with numbers where there are any ("A helper from Brook End buried a body." "Joan baked: rations went to the granary." "Brook End: one fell sick."); the button reads "Sleep until dawn". The build writes the full set of lines from the rules.
- **Dilemma cards** (section 4.9) are written in the build in the same voice.
- **Nothing else:** no dates, milestone lines, Oxford scenes or comparison with the novel's ending (`../README.md` 5.3).

## 4. Design sheet

### 4.1 The village (fixed)
The map and the rules are the same in every run.

**Locations (10):** seven working places and three cottage clusters: **Church**, **Manor** (holds the granary), **Sick-house** (a barn the historian takes over; not an "infirmary"), **Well**, **Bakery**, **Gravedigger's house**, **Farm**, **East Row**, **West Row**, **Brook End**.

**Roads:** a small graph; each road is *near* or *far*. The Well stands on the green at the centre, with the Church, Bakery and Sick-house around it. The Manor, the Gravedigger's house and the three cottage clusters are near; the Farm is far.

**Households (8, 24 villagers):**

| Household home | Villagers | Adults + children (first guess) |
|---|---|---|
| Manor | 4 | 2 + 2 |
| Farm | 4 | 2 + 2 |
| Bakery | 3 | 2 + 1 |
| Gravedigger's house | 2 | 2 + 0 (Edwin and his wife) |
| Church (the priest) | 1 | 1 + 0 |
| East Row | 4 | 2 + 2 |
| West Row | 3 | 2 + 1 |
| Brook End | 3 | 2 + 1 |

Nobody lives at the Well or the Sick-house. In all, 15 adults and 9 children. The split is a fixed first guess in tuning, not seeded (author, 2026-12-13): every household but the Church has two adults, so it can send a helper or a Well-goer while a named villager works.

**Named villagers (5):** **Father Osric** (priest, Church), **Hugh** (steward, Manor), **Joan** (baker, Bakery), **Walter** (farmer, Farm), **Edwin** (gravedigger, Gravedigger's house). One tie crosses households: Edwin's wife is Joan's sister.

### 4.2 Villagers
Every villager has an **infection state** (4.3), a **household**, and is an **adult** or a **child**. Nothing else:
- Health is the infection state: no hit points, no "weakened" flag.
- **Hunger belongs to the household** (4.7), not the villager.
- No villager fatigue: an overworked gravedigger shows as burial falling behind.

**The other 19** are tracked one by one in the simulation (state, adult or child, household) with no name or role; the screen shows them as household counts ("East Row: 2 healthy (1 marked: Well), 1 sick, 1 dead"). Households must not become mere population counters.

**Named villagers** follow the same infection rules, plus a name, a role and a few lines of text. A **role** stops while its holder shows symptoms (Sick or Critical) or their household is quarantined, and returns when they recover or the quarantine is lifted. **No one takes over a lost role.**

| Named villager | While working | When the role stops |
|---|---|---|
| Walter (farmer) | the Farm adds grain to the granary each dusk | no new food |
| Joan (baker) | households get full rations | every household gets half rations |
| Hugh (steward) | runs the granary and organises helpers: 2 work orders a day | 1 work order a day |
| Father Osric (priest) | holds the village together | cooperation −1 each dusk |
| Edwin (gravedigger) | buries 2 bodies each dusk | no burials unless the historian or a helper buries |

**Grief:** when someone in a named villager's household or close kin dies (Joan's sister is Edwin's wife), that named villager does not work the next day. So one death reaches two households.

### 4.3 The plague
**Infection states (6):** **Healthy**, **Incubating**, **Sick**, **Critical**, **Recovered** (immune), **Dead**. "Exposed" is not a state but what the historian knows, shown as an **exposure mark**. The word is "healthy", never "well" (a location).

**Exposure, no dice.** Each dusk, a villager who shared a route that day with an Incubating, Sick or Critical villager gains 1 **exposure** per such person (doubled while their household is Hungry or Starving, 4.7). When exposure reaches the villager's hidden **threshold** (1 to 3, set by the seed) they become Incubating. Exposure, and its mark, clear after 2 dusks with no contact (tuning), so isolation pays off.

**Routes of spread (5):**
1. **Household**: Sick and Critical villagers expose everyone at home; Incubating villagers expose their household too (the hidden route).
2. **Crowded places**: everyone at the same location that day exposes each other. Each household sends one adult to the Well every day, chosen by the seed; a working place holds its household plus any helpers sent there by work orders. No other daily movement.
3. **Gatherings**: Mass exposes everyone who attends.
4. **Caregiving**: a villager nursing sick kin in another household is exposed.
5. **Unburied dead** expose their household.

In 1348 nobody knows to stay home: Sick villagers keep working and fetching water, Critical villagers are bedridden, and only quarantine keeps a household in. The historian is immune and carries nothing.

**Course of the illness.** Incubating lasts 2 days, then the villager falls Sick (tuning). Care decides the rest by rule, at each dusk (author, 2026-12-13):

| State | Tended that day | Untended |
|---|---|---|
| Sick | recovers at that dusk, on whichever day of the illness | after 2 untended dusks, turns Critical |
| Critical | back to Sick (its 2 untended dusks start again) | dies at dusk |

So a Sick villager is a window of 2 days to tend, and a Critical one costs two days of tending. A tended Sick villager in a Starving household does not recover but stays Sick: tending holds them, and their untended dusks do not count up. Children and adults follow the same course.

**The dawn report** shows who is Sick or Critical, deaths, recoveries, and exposure marks with their cause ("was at the Well with a sick man", "nursed her brother", "attended Mass"). A mark stays until that villager's exposure clears. Hidden: who is Incubating, and every threshold. **Examine** reveals incubation only on a villager's last day before symptoms.

### 4.4 What varies between runs
Every Play and Play again draws a fresh random seed, never shown; tests fix it with `window.__gameTest`. The seed sets each villager's threshold, who goes to the Well each day, each household's hidden willingness (4.7) and the **starting cases**:
- On day 1 one villager is Sick and shown on the first dawn report, and 1 or 2 more are Incubating, hidden.
- Every starting case is in a different household. The visible Sick one is never a named villager; a named villager may be one of the hidden Incubating ones.
- No filter rejects unfair starts; the balance script (9.4) looks for them.

Nothing else is seeded. Anything that ever needs chance draws from the run's seed.

### 4.5 A day
**Dawn report → dilemma card, if one is due (4.9) → dawn planning → the day → dusk.**

- **Dawn planning:** give the day's work orders. Then "Start the day".
- **No pins** (author, 2026-12-15: pins were "useless and only clutter the interface"). The game once let the historian pin up to 3 households or villagers as a reminder; they are dropped for good, not postponed.
- **The day:** one action at a time, each resolving at once (Examine's answer shows straight away), until the hours run out or the player taps **End day**.
- **Hours:** 8 a day, counted in half-hours. An action cannot start without the hours to finish it. Hours left at dusk are lost.
- **Travel:** the historian starts each day at the Sick-house. Tapping a place and walking takes the shortest way: a near road costs ½ hour, a far road 1 hour. There is no Visit action: going there is the visit.

**Actions (6):** each is done where its target is.

| Action | Hours | Other cost | Does |
|---|---|---|---|
| Examine a household | 1 | none | catches anyone on their last incubating day |
| Tend one patient | 2 | 1 medicine | that patient counts as tended at dusk |
| Move a Sick or Critical villager to the Sick-house | 1 | none | they leave the household route and stay until they recover or die; she tends them there without walking |
| Bury one body | 2 | none | removes an unburied body |
| Deliver food to a household | 1 | one day of that household's rations from the granary | the household is fed tonight; +1 cooperation if it was Hungry or Starving |
| Quarantine a household | 1 | −2 cooperation, once | see below |

**Quarantine** lasts until lifted, which is free and done from anywhere. A quarantined household goes nowhere: no Well, no work, no Mass, no fleeing, and a named villager's role there stops. Its people eat only what is delivered or carried to them.

**Work orders:** 2 a day while Hugh works, 1 otherwise. Given in dawn planning or at any time in the day, from anywhere, at no hours, and changed or cancelled freely until End day. Each sends one **helper** from a household the player picks to do one task, carried out at dusk; the helper is exposed at the task's own place: the body's household for Bury, the receiving household for Carry food (author, 2026-12-13). Two kinds: **Bury** (one body) and **Carry food** (one day of rations from the granary to a household). A helper is any adult who is not Sick or Critical, not in a quarantined or Starving household, and not a named villager; children never help. The screen counts them as **able hands**. A household **refuses** while cooperation is below its hidden willingness: the player learns this at once, when giving the order ("West Row won't send anyone"), can pick another household, and that household's willingness is then known. An accepted order stands even if cooperation falls later that day.

**Mass:** one service, on day 7, attended by every household not quarantined. The historian can ask Father Osric to cancel it: 1 hour at the Church, −3 cooperation.

### 4.6 Dusk
The panel lists the evening's events in this order, and the simulation runs them in this order:
1. **Work orders** are carried out.
2. **Roles:** Edwin buries 2 bodies, oldest first; the Farm adds grain.
3. **Food:** every household not quarantined fetches its rations through the Bakery (half rations without Joan; a short granary is shared by the sharing rule, 4.9); hunger levels move.
4. **The plague:** exposure, then the course of illness using today's tending, then deaths.
5. **Cooperation** changes, including neglect.
6. **Fleeing.**
7. The run ends here if the village is empty or day 8 is over (4.10); otherwise the **dawn report**.

A body buried today exposes no one tonight; a household flees on the cooperation the dusk ends with.

### 4.7 Resources and cooperation
Three stocks: **food**, **medicine** and **cooperation**. **Manpower is not a stock**: it is the able hands, and it shrinks as people fall ill.

**Food** is one village stock, the **granary** at the Manor, counted in **rations**: one ration feeds one villager for one day, so a household eats one per living member. The Farm adds grain each dusk while Walter works. Households fetch their rations at dusk with no action needed. Deliver food and Carry food each move one day of that household's rations out of the granary, which matters mainly for quarantined homes; the historian delivers at the household, with no trip to the Manor.

**Hunger:** each household is **Fed**, **Hungry** or **Starving**. A dusk with short or no rations drops it one level; a dusk with full rations raises it one level.

| Level | Effect |
|---|---|
| Fed | none |
| Hungry | each contact adds double exposure |
| Starving | as Hungry; its adults cannot be helpers, and tending its Sick does not make them recover |

Nobody dies of hunger alone in 8 days: hunger works through the plague.

**Medicine:** one stock; one Tend uses 1. No refill except the steward's chest (4.9).

**Cooperation:** one village-wide score, 0 to 10, shown. No trust per villager.

| Lowers | Amount |
|---|---|
| Quarantining a household (when it starts) | −2 |
| Cancelling Mass | −3 |
| Taking the steward's chest | −3 |
| Each dusk Father Osric cannot work | −1 |
| A household falling to Starving | −1 |
| Neglect: a dusk with any body unburied since an earlier dusk (once per dusk, however many bodies) | −1 |

| Raises | Amount |
|---|---|
| The historian delivers food herself to a Hungry or Starving household | +1 |
| A patient she tended recovers | +1 |

Only help people can see, given in person, wins trust back. Quarantine stays possible at any level.

**Willingness:** the seed gives each household a hidden bar from 2 to 6. Cooperation below it means refusal (work orders, Hugh and the chest).

### 4.8 How the village falls apart
There is no resilience number: the village's ability to carry on is the visible state of its parts (rations, able hands, unburied bodies, cooperation). The loop is wired by the rules above: lost roles, half rations, no grain, hunger doubling exposure, refusals. Two more rules:

- **Bodies** lie where the villager died, at home or in the Sick-house, until buried. One in the Sick-house exposes no household but still needs burying and still counts as neglect. A body left past a dusk costs cooperation (4.7).
- **Fleeing:** at dusk, while cooperation is 1 or less, one household flees: the least willing one (highest willingness) that is not quarantined and has no named villager. All its members leave: they no longer eat, work or take part in the plague. **Fled** is a fate of its own, neither living nor dead.

A collapse works only through refusals and fleeing. There is no fear stat.

### 4.9 The two dilemmas
A **dilemma** is a card at dawn, after the dawn report and before dawn planning: the situation in a few lines and 2 or 3 options, each stating its effect plainly with numbers where there are any. The player must choose to go on; choosing costs no hours. Each comes **at most once per run**, and only when its condition is met, so a run may have neither.

**The last bread**: the first dawn on which the granary cannot give every household what it would fetch that night. The answer sets the **sharing rule** for every short granary for the rest of the run; the hunger rules carry the price.

| Option | A short granary goes |
|---|---|
| Equal shares | the same fraction to every household |
| Sick first | in full to households with a Sick or Critical villager; the rest share what is left |
| Workers first | in full to the households of the five named villagers; the rest share what is left |

**The steward's chest**: Hugh keeps the lord's private store at the Manor, 4 doses. It comes the first dawn after medicine reaches 0.
- **Ask Hugh**: he gives it if cooperation is at or above the Manor's willingness; his answer shows at once. If he refuses, the card offers the other two options.
- **Take it**: the 4 doses always, −3 cooperation.
- **Leave it**: nothing changes.

Nothing else needs a card: cancelling Mass is an action, a sick gravedigger emerges from the rules, and quarantine against consent is priced by cooperation.

### 4.10 End of a run
- **The net opens** after day 8: day 8 is played in full and its dusk runs, then the net opens in place of the 9th dawn report.
- **The village is empty**: the run ends early, at that dusk, only when every villager is dead or fled. Low cooperation and the plague burning out never end a run. The historian cannot leave early.
- **Score: the living.** Every villager still in the village at the end counts, Sick and Critical included: 0 to 24, `scoreLabel` "Living". No combined score.
- **Fled** villagers never count and get a line of their own ("Fled: 3, the Brook End household").
- A household is **whole** when none of its members died and it has not fled; whole households are shown, not scored.
- **The reckoning**, a Phaser scene before the engine's game-over screen: the living as a large number, each named villager's fate by name, cooperation as a bar, the roles the village still has, and each household as dots for living, dead and fled. A plain record, with no ending shape or verdict. Then the engine screen shows the reason, the score and one detail line ("9 dead · 3 fled · 4 of 8 households whole").

### 4.11 The historian
Always 8 hours a day: long days and the deaths she sees cost her nothing in the first build. She is outside the village's economy (no rations, no hunger, no household), immune, carries nothing, and cannot leave early. Her only limits are her hours, the roads she walks and the supplies she spends.

### 4.12 Left out on purpose
Until the author has played the core loop twice (`../README.md` 9.3): no ending shapes, no three-act campaign, no journal or Book of the Dead, no saving. A run does not survive closing the game; Restart ends it at once, and going back to the start screen asks first, as in the other games. Every idea put off is in [`POSTPONED.md`](POSTPONED.md) with its return trigger.

## 5. Screen, look and frame

### 5.1 The phone screen (prototyped, 2026-12-13)
- **Map and panel:** the village map on top in portrait, on the left in landscape; the panel below it, or on the right. The map, the header, the title cards and the reckoning are Phaser; the **panel** and the work-order picker are HTML over the canvas (section 6.3), for the phone's own scrolling and wrapping text. Lists may scroll.
- **One list, no tabs, at dawn and in the day** (author, 2026-12-17, improvement idea 24: the Report and Actions tabs of issue #88 "hurt the UX": each tap on a report line opened Actions, and going back to the report took another tap). The panel is one scrolling list above the fixed button bar. Chosen from a prototype (below): A2-S2, action icons on the line and one row per household, "mainly because i like the grouping". The aim: "make things more obvious and not force the user to always read the text".
  - **Work orders** come first: a folded section, "Work orders 1/2", open at dawn and folded in the day, holding the orders and the Bury / Carry food buttons as before.
  - **The hint** "Tap an icon to act; hold it to see what it does." shows under it every day (author: "always").
  - **Last night** comes next, the changes only (issue #89): who died, fled, fell sick, turned critical or recovered. Each change is one line with an icon in front and nothing repeated: "Farm: Walter fell sick", "Farm: a child fell sick", "Farm: an adult died, unburied". No reason line under it and no action icons on it (the author: the prototype's line stated the place "3 times", "This is just bad"). Tapping a line highlights its household's row and scrolls to it. A night with no changes shows "A quiet night." On the first dawn the villager who starts Sick shows here as "fell sick" (author, 2026-12-15).
  - **The folded groups are gone** (Unburied, Still sick, Hungry, Exposure marks): "the rows already show it".
  - **One row per household**, all 8 every day, quiet ones included; a fled household has no row. The Sick-house has a row while it has patients. Rows are sorted by urgency once at dawn and keep that order all day, so a row never jumps while it is tapped. A row shows:
    - a house icon, the household's name, a tag for hunger or quarantine, and the household's action icons on the right;
    - its people below as person icons, each in its state's colour with the state's symbol (5.2), a named villager's name under the icon; a body shows until it is buried.
  - **A tap on a person icon** opens a small bubble under the row: who they are, their state, the reason for an exposure mark ("lives with the sick"), and their action icons. One bubble at a time.
  - **Action icons,** drawn in code: for a household, walk (amber, with the hours, only while the historian is elsewhere), Examine, Deliver food, Quarantine or Lift quarantine; for a person, Tend, Move to the Sick-house, Bury. A tap acts at once; holding an icon shows its name and cost; an action that is not possible says why, as before ("Walk there first."). Cancel Mass stays a worded button in the Church's row while Mass is ahead.
  - **A tap on the map** highlights that place's row and scrolls to it; no copy of it is pinned at the top (this replaced a pinned row, decided the same day before the rows were chosen). The Well, and the Sick-house with no patients, show a short note at the top of the list instead.
  - **At dawn** no action icons: the rows and bubbles show who is where and in what state; the icons appear after Start the day.
  - Past days are not shown: a day-by-day history waits with the journal (`POSTPONED.md`). The dusk screen is unchanged.
  - **Left open on purpose:** countdowns on lines and walking and acting in one tap (improvement ideas 3 and 19), each for its own Q&A.
  - **Build choices, not the author's** (to change after a playtest): urgency ranks Critical, then bodies, then Sick, hunger, marks; the icons' drawings; the bubble shows one person at a time. Made in the build (2026-12-17): the Sick-house is ranked with the households at dawn and its row shows only while it has patients; it has no action icons (Tend needs no walk there); a row shows both tags when hungry and quarantined; a household's willingness shows only in the order picker; the Orders button stays in the button bar; a fled household chosen on the map gets a note like the Well's; holding an icon for 0.45 s shows its name and cost above the button bar for 1.6 s (`sim/tuning.js`, `panel`).
  - **Prototype:** the branch `prototype/doomsday-report-list` (never merged) holds `proto-report.html` with the real simulation, a stand-in map and seven versions behind `?variant=`: today's tabs, and A1 (a row that expands) or A2 (icons on the line) crossed with S1 (groups with icons), S2 (household rows) or S3 (icons only). The author's verdict on the others: A1-S1 "too crowded when expanded and hard to understand"; A1-S2 "better because of the grouping, but still crowded"; A1-S3 "looks simple, but too much"; A2-S1 "too much duplication"; A2-S3 "no".
- **The dilemma card**, when one is due, takes the whole panel in place of the list until it is answered.
- **Top bar on an upright phone** (author, 2026-12-13, issue #90: the title was squeezed to "The Weight ..." beside the score and buttons): on a portrait phone the score ("Living 24 · Best 17") moves out of the engine's top bar onto a third line of the game's header strip, and the bar keeps back, the whole title, sound and pause. Landscape is unchanged. The author then chose (same day, after a review found the title still cut on the pause, start, reckoning and game-over screens) to hide the bar's score on every portrait screen: the reckoning and the game-over panel show the score themselves; the start panel shows no best score on a portrait phone. Build choices, not the author's: "phone" means up to 600 px wide; the best in the strip is the best when the run started (the engine's `best` option), like the bar's.
- **Dusk is a screen of its own:** after End day the panel lists the evening's events in dusk order, the sky sinks to night, and "Sleep until dawn" starts the next day.
- Primary source: the prototype on the branch `prototype/doomsday-phone-screen`, never merged; the build is written fresh.

### 5.2 The look
Set by the prototype and two reference pictures from the author (a storm-dark plague village with candlelit windows; a thatched village at dusk with torches and crows). Misty and dark, with amber light. Shapes drawn in code, no image files.

- **Colours:** storm green-grey, cold fog, black trees. **Amber only for light**: lit windows, fire, "you" and the main button.
- **The sky follows the turn:** a cold, misty dawn with a low amber horizon; a pale storm-grey day that warms as hours are spent; an amber dusk; a near-black night where lit windows glow brightest. Fog and clouds drift; window glows flicker.
- **Fire:** a pyre on the open ground east of the Well, and torches along the roads, lit from dusk through the night and smouldering at dawn.
- **Crows:** a flock crosses the sky now and then; one or two sit in the bare trees, changing with each phase.
- **Transitions:** title cards over drifting mist, the sky blending between phases, "you" walking along the roads. All motion stops when the phone asks for reduced motion.
- **The places on the map** (author, 2026-12-16, improvement idea 22: the houses "really look ugly now"; look and rings chosen from the prototype the same day):
  - **Each place has its own building**, so it can be known without reading its label: a church with a tower and cross (the tower on its left, clear of the Manor's name above), a larger Manor with two chimneys, the Bakery with a smoking chimney and oven glow, a barn for the Sick-house, a farmhouse with a field and a haystack, a stone well under a small roof, the Gravedigger's house with a spade, and three cottages for each Row (a stream at Brook End).
  - **Look B, "frosted silhouettes"** (the author's pick of three): dark buildings with snow on the roofs and amber windows, lit while anyone there is alive, each on a faint pale disc of snowy ground; the rest of the map stays dark. Still drawn in code, no image files.
  - **About twice today's size,** as large as fits without places overlapping on an upright phone; the place name below grows from 10 to 12 px, still dim, amber for the chosen place, and sits low enough that no ring touches it. "you" stands to the left of the place.
  - **One family of rings, ornate and half see-through** (the author: today's ellipse is replaced by "something more decorative and maybe semi-transparent"): a ring of small dots with a thin line inside it, and its colour and ornaments say what it marks:
    - **The chosen place:** amber, with four small diamonds at the top, bottom and sides.
    - **Quarantine:** red, with four small crosses instead of diamonds; the rope and stakes stay in front of the door. A quarantined place that is also chosen has both rings, amber outside and red inside.
    - **Fled:** a faint grey ring broken into four arcs, no ornaments, in place of the diagonal line; the windows are dark. Inside the amber ring when chosen.
    - Sick households keep only the mark on the door, with no ring; rings for household state on the map wait with idea 23 (household bars).
  - **The other signs below stay,** scaled to the new size.
  - **Prototype:** the branch `prototype/doomsday-map-houses` (never merged) holds the three looks (A snowy clearings, B frosted silhouettes, C storybook three-quarter view) and the markers tried on B (B1 lantern glow, B2 ornate ring, B3 iron corners, B4 the ring family), behind `?variant=`. The build is written fresh in the same PR as these decisions, with no new tests (how it looks is not tested; GM-108 and GM-110 keep checking that tapping a place picks it). It leaves room for household bars only if idea 23 is later decided.
- **Villagers on the map:** no figures except "you". Each place shows signs: a sickness mark on the door while anyone there is Sick or Critical; a lit window while anyone there is alive; a rope and stake across the door under quarantine (the window still lit), with the red ring above; a lantern at the Sick-house while anyone lies there.
- **Infection states in the panel:** a symbol and a word, never colour alone. Healthy: nothing. Exposure mark: small open ring. Sick: amber-brown dot. Critical: deep red dot. Recovered: pale ring. Dead: small cross. Incubating is hidden and has no symbol.
- **Deaths, restrained:** a body is a shrouded shape where the villager died until buried, then a grave mound in the churchyard. No wounds or symptoms drawn.
- **Dilemma card:** a darker slate card with an amber edge, filling the dawn panel until answered (5.1), its options as buttons.
- **Lettering:** system fonts only. A Georgia-style serif for headings, title cards and the score; the phone's sans-serif for the panel's lists and buttons.

### 5.3 Decorative frame
`frame.css`, loaded only when the game opens; CSS and inline SVG only, written fresh. Dark, weathered timber with iron corner brackets and a thin amber line inside. The engine's start, pause, game-over and Settings panels use the same dark slate as the HTML panel, whose styles also live here.

The HTML panel carries the frame's look (author, 2026-12-13, issue #88):
- **Button bar:** a timber beam like the top bar. (The tab bar went with the tabs, 2026-12-17, 5.1.)
- **The panel:** small iron corner brackets with rivets, like the frame's, and a thin amber line inside its edge.
- **The dilemma card and the work-order picker:** the same iron corners and thin amber line.

## 6. Architecture
Phaser 4 replaces KAPLAY, for this game first (author, 2026-12-12; [ADR 0001](../../docs/adr/0001-phaser-and-three-layers.md)); every other game has moved since.

### 6.1 Three layers
In the author's words: "your game simulation can be tested independently of Phaser. You could even replace the rendering engine later without rewriting the game rules."

- **Domain and simulation (`sim/`):** one pure function `step(state, action) → {state, events}`, plus `newRun(seed, settings) → state`. State is plain data (no classes or functions) and every step returns a new state. Randomness comes from the simulation's own seeded generator, its position kept in the state; the same seed and actions always give the same run. Pure query helpers (`canDo(state, action)`, `cost(state, action)`) let scenes preview without repeating a rule. A disallowed action makes `step` throw. Events and state carry ids and numbers (`{type: "died", villager: 7}`), never words. Tuning numbers live in `sim/tuning.js`. The simulation has no clock.
- **Presentation (`scenes/`):** scenes never work out rules. They draw the current state, play a step's events in order (animation, sound, vibration) and turn taps into actions. Taps on the map and the panel are ignored while events play. All player-facing text is in `scenes/text.js`.
- **Glue (`game.js`):** the only file that knows all three layers. It holds the current state, sends actions to `step`, hands events to the scenes, and reports score and game over to the engine.
- **Infrastructure:** only what the engine gives every game: settings, sound and vibration preferences, best score, the test hook. No saving (4.12).

### 6.2 Phaser inside the engine
- A game opts in with `"renderer": "phaser"` in `game.json`. The engine owns the one Phaser instance: it sizes the canvas to CSS size times device pixel ratio, at most 2 (scale mode `NONE`), gives the game `fit(camera, box)`, which zooms a camera so the box (the map area) shows 360 world units on its shorter side, runs Phaser with `noAudio: true` (the engine's `audio.js` keeps all sound and preferences), and calls `start(game, {Phaser, fit, layer, seed, settings, audio, onScore, onGameOver, test, …})`. The game adds its own scenes.
- **Play again** restarts the scenes with a fresh simulation state on the same Phaser instance; closing the game destroys Phaser once (recreating it leaks WebGL contexts).
- **Pause** stops all scenes from updating; resume restarts them. The test hook's `speed` multiplies Phaser's clock. Neither touches the simulation.
- The official build, vendored as `games/engine/vendor/phaser-4.3.0.mjs` (4.3.0 is the first to remove its window listeners on destroy); an upgrade is its own PR. A custom build (225 KB against 409 KB gzipped) is revisited once the screens settle.
- The engine size limit (`../README.md` 4.1) is raised for Phaser: it loads only when the game opens and the service worker caches it. `sw.js` needs no change.
- No Phaser `DOMElement`s.

### 6.3 The HTML panel layer
- The engine adds one empty element to the stage, between the canvas and its own panel, passes it to `start` as `layer`, and removes it on close. Any game may fill it; the game never touches the shell's other elements.
- The layer is shown only in play: hidden, unfocusable and untappable on start, pause, settings and game over, and it never paints over the engine's panel.
- The game's CSS splits the layer into an empty map area (taps pass through to the canvas) and the panel: stacked in portrait, side by side in landscape. On every resize Phaser's camera fits the 360-unit world into the map area's box.
- `scenes/panel.js` redraws the panel from the state after each step, keeping its scroll position (and scrolling the chosen place's row into view once after a map tap or a Last night line); every word comes from `scenes/text.js`, escaped; a tap sends its action through the same callback as the Phaser scenes. It never uses `data-g`, which the engine reserves. Every button carries its action as data attributes (`data-act="tend" data-villager="7"`).

### 6.4 Checks
- A repo check on `sim/`: imports only from `sim/`; no `window`, `document`, `Math.random` or `Date.now`.
- The layering check DI-17 is fixed to catch double-quoted imports too.
- The engine README and `../README.md` gain `renderer`, `layer` and the raised size limit with the build.

## 7. Tuning
All values live in `sim/tuning.js`, with comments. They are first guesses, checked by the author's playtests and the balance script, never by tests.

| Value | First guess |
|---|---|
| Days until the net opens | 8 |
| Hours a day | 8, in half-hours |
| Near road, far road | ½ hour, 1 hour |
| Examine, Tend, Move, Bury, Deliver food, Quarantine, cancel Mass | 1, 2, 1, 2, 1, 1, 1 hours |
| Work orders a day | 2 with Hugh, 1 without |
| Mass | day 7 |
| Exposure per contact | 1 (2 while Hungry or Starving) |
| Threshold per villager | 1 to 3 |
| Days without contact for exposure to clear | 2 |
| Days Incubating | 2 |
| Untended dusks before Sick turns Critical | 2 |
| Starting cases | 1 Sick (shown), 1 or 2 Incubating (hidden) |
| Adults and children per household | Manor 2+2, Farm 2+2, Bakery 2+1, Gravedigger's house 2+0, Church 1+0, East Row 2+2, West Row 2+1, Brook End 2+1 (15 adults, 9 children) |
| Granary at the start | 72 rations (3 days) |
| Farm grain a dusk while Walter works | 18 rations (a full village eats 24) |
| Rations without Joan | half |
| Medicine at the start | 10; 1 per Tend |
| The steward's chest | 4 doses |
| Cooperation | starts at 6, 0 to 10 |
| Cooperation changes | quarantine −2, cancel Mass −3, take the chest −3, Osric not working −1 a dusk, a household falling to Starving −1, neglect −1 a dusk, food delivered in person to a Hungry or Starving household +1, a tended patient recovers +1 |
| Willingness per household | 2 to 6 |
| Edwin's burials a dusk | 2 |
| Fleeing | at cooperation 1 or less, one household a dusk |
| Holding an action icon (panel) | 0.45 s to show its name and cost, shown for 1.6 s |

## 8. Playtest log
| Round | Feedback | Change | PR |
|---|---|---|---|
| Issue #87 | The day transition's big text is mostly covered by the panel. | Title cards cover the map area only, with the text centred there and shrunk if the map is narrow; the panel stays visible. | |
| Issue #88 | The household's Examine / Deliver / Quarantine row sat below a long list and needed scrolling every time. | Report and Actions tabs at dawn and in the day (5.1); timber tab and button bars, iron corners and an amber line on the panel, the dilemma card and the picker (5.3). | |
| 2026-12-16, author | The game has a steep learning curve; it needs a tutorial or hints, or simplifications and improvements. | No change yet: 24 ideas gathered in [`improvement-ideas.md`](improvement-ideas.md) for a Q&A. | |
| 2026-12-17, author (idea 24) | The Report and Actions tabs hurt the UX: a report line opens Actions and going back takes another tap; too much text to read. | One list in place of the tabs (5.1): work orders folded in the day, Last night as one line per change, a row per household with its people as state icons, action icons on the row and in a person's bubble. | |
| — | "It doesn't sit well on landscape mode. Better make it look one and the same like in the portrait mode" (2026-12-20, all games, after the new Settings panel) | Every panel (start, pause, game over, Settings) looks the same on a phone on its side as upright: Settings panes stacked with Done at the bottom, buttons in a column; a panel too tall scrolls (`../README.md` 4.8) | this PR |

## 9. Game-specific tests
Rules and logic that could break silently, never tuning values (`../README.md` 9.1); no fixed waits.

### 9.1 Simulation tests (Node)
`tests/sim/*.test.js`, one file per rule area, run with `node --test` (Node from `.nvmrc`, no new dependencies). `tools/check.sh` (fast and full) and CI run them whenever anything under `games/doomsday-book/` changes.
- Actions and time: no action starts without the hours to finish it; spent hours stay spent; a disallowed action makes `step` throw, and `canDo` agrees with `step`.
- Plague: a villager in the Sick-house leaves the household route; quarantine stops the household's role, the Well and work.
- Resources: a refusal is known at once; half rations without Joan.
- Resilience: an unburied body costs cooperation per dusk; the least willing household flees at low cooperation.
- Dilemmas: each card at most once, and only on its condition.
- Dusk: the order in 4.6.
- End of a run: the net opens after day 8's dusk; the run ends early only when the village is empty; the score counts Sick and Critical, never the fled.
- Run start: one visible Sick and 1 or 2 hidden Incubating, each in a different household.
- **Invariants over about 50 fixed seeds**, played by a simple scripted player and checked after every step: villagers always add up to 24; the dead stay dead; `step` never changes the state it was given; the state round-trips through JSON unchanged; the same seed and actions give the same run.
- **No numbers in tests:** a test reads what it needs from `sim/tuning.js` ("Tend's cost minus half an hour") and never states a tuning number.
- **Every word exists:** `scenes/text.js` has wording for every action type, event type and end reason the simulation exports.

### 9.2 Browser scenarios
`tests/doomsday-book.feature`, new ids from GM-101:
1. `@smoke` Fixed seed: dawn planning, Start the day, one panel action, End day, dusk, the next dawn.
2. A panel tap reaches the simulation: Tend lowers hours and medicine and marks the patient tended.
3. `@smoke` Start on day 8, End day: the reckoning, then the engine screen with the score as "Living"; the best score is kept.
4. A dilemma card shows in the dawn panel and the chosen answer reaches the simulation.
5. `@mobile` Turning the phone keeps the run, with the panel below the map in portrait and beside it in landscape.
6. Motion on, once: with motion allowed and the test hook's speed high, dawn reaches the next dawn (a transition that never ends would stall the day); plus a check that reduced motion skips the title cards.
7. One scenario taps a place on the Phaser map through a test hook that gives that place's screen point; every other scenario uses the panel's data attributes.
8. The panel's one list (rewritten 2026-12-17, idea 24): no tabs; dawn shows Work orders open, Last night and the household rows, without action icons; in the day Work orders are folded and the rows carry action icons; the dilemma card shows in place of the list until answered (GM-110, GM-104).
9. The list's taps (rewritten 2026-12-17, idea 24): a Last night line and a map tap highlight that household's row; a person icon opens their bubble; an action icon reaches the simulation (Tend lowers hours and medicine). No counts, row order or tuning numbers are checked (GM-112, issue #89).
10. An upright phone shows the whole title and no score in the top bar, also on the pause screen, and the header strip makes room for the score; landscape shows the score in the bar (GM-111, issue #90).
11. `@manual` The playtest on the phone (`../README.md` 9.2).

The engine's `layer` is tested inside a Doomsday scenario (pause hides the panel, resume shows it); it moves to the shell's feature once a second game uses the layer.

### 9.3 Test hooks
- `window.__gameState()` returns the simulation state as is, plus the phase.
- `window.__gameTest = {seed, speed, game: {state}}`: `game.state` starts a run from a given state. A starting state is built before the page loads by replaying the real simulation (a seed, then End day seven times), then given small named changes ("medicine is 0"); never a hand-written JSON state.

### 9.4 Balance script
`tools/balance.mjs`, run as `node games/doomsday-book/tools/balance.mjs [seeds]`, in its own PR right after the core build and run once before the first playtest. It imports only `sim/`, is not in `check.sh`, CI or the served files, and stays in the repo for later playtests. It is never a test and never changes `tuning.js`.
- **Five players:** do nothing (End day every day); random allowed actions; tend first (the sickest, until medicine runs out); quarantine first (any household that shows sickness); examine then act. Each also played with every dilemma answer.
- **Report:** a plain text table, no pass or fail. Per strategy over N seeds: the living (lowest, median, highest), how often each end reason happened, households fled, and the 5 worst seeds as candidate unfair starts. Two warnings are flagged: "do nothing" scoring near the best strategy, and one strategy beating every other on most seeds.
- The report goes into the PR or the playtest log row, not a file. Any tuning change it suggests is listed for the author to choose.

## 10. Sound and vibration
Effects only, made in code on the engine's audio service; the volume and timing of each is tuning.
- **Continuous:** wind all the time, stronger at night; fire crackling from dusk; a crow's caw now and then.
- **Short:** soft footsteps in snow while walking; a muffled thud for each action done; a low knock when someone refuses; one bell toll for each death read out at dusk; a soft swell under each title card; a low drone under a dilemma card.
- **Vibration:** one short pulse for each death read out at dusk, and nothing else.

## 11. Build plan
1. ~~**Core build**~~ done (`/implement`, one PR): remove everything else in this folder and the old scenarios (their ids join the retired list in `../README.md` 9.1); add the engine's `renderer`, Phaser and `layer`; the `sim/` check and the DI-17 fix; `sim/`, `scenes/`, `game.js`, `game.json`, `frame.css`, `sounds.js` and the tests in section 9; status `beta`.
2. **Balance script** (its own PR), run once; the report goes to the author.
3. **Playtest rounds** on the author's phone, each recorded in section 8, with the ideas waiting on **Next playtest** in [`POSTPONED.md`](POSTPONED.md) put to the author.
4. After two playtests, the scope rule lifts (`../README.md` 9.3) and the **After playtest 2** ideas come back to the author.

### 11.1 Choices made in the core build (for the author to confirm or change)
The spec left these open; the build picked the simplest reading, and each is one place in `sim/index.js` to change.
- *Ask Hugh for the chest* needs Hugh alive; *Cancel Mass* does not need Osric alive.
- Moving a patient to the Sick-house leaves the historian where she is.
- A work order's helper is the first able adult of the household (no random pick); a household may send several helpers, up to its able hands.
- Incubating villagers get marks too, so a mark never gives away who is incubating.
- A household whose named villager has died no longer counts as having one: it can flee (4.8 "has no named villager").
- With Osric dead, Mass on day 7 is still held, and can still be cancelled; say if a dead priest should mean no Mass.
- The reckoning's "roles the village still has" counts each named villager still alive, even if Sick or quarantined at the end.
