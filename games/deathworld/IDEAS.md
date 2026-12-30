# Wildward: ideas

Every idea for Wildward, built or not, in one place: the ideas the agent drafted on 2026-12-29, after the author played the first six waves twice and asked for "as much as possible ideas for improvements", the author's own ideas since then (marked **the author**, refined by the agent), and the ideas put off earlier (until then in `POSTPONED.md`). Ideas sit in parent groups (gameplay, controls and interface, visual, sound, technical), then in lettered groups. The numbers stay fixed, so the author can pick ideas by number; a new idea takes the next free number.

## How this list works
- **DONE:** built. `README.md` says how it works now.
- **PLANNED:** already a step of the build order (`README.md` section 10). It is listed so that the ideas around it make sense; what is written here beyond the spec is only a proposal.
- **PICKED:** the author has decided to build it; its section of `README.md` says how, and it is built in its own PR.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest), *After playtest 2* (the scope rule, `../README.md` 9.3) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **NOT RECOMMENDED:** the agent advises against it; kept so it is not proposed again.
- **The author:** the author's own idea. Wanted, but how it works is still open: what stands after "To decide" is for its Q&A.
- **FIX:** something in the game today that the author found wrong or unclear.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR with a phone playtest and a row in the playtest log (`../README.md`, "No code before decisions"). A visual group gets a prototype of a few styles to pick from first.
- The rules of the design still hold: a creature reacts only to what it can see, hear or smell; the player never kills directly (152 may change this); nothing is random once a wave starts; about 10 moving units at most; a game stays close to 5 minutes; sound effects only (`README.md` sections 1 to 7).
- Size is the agent's rough guess: **S** small, **M** medium, **L** large. Reduced motion applies to everything that moves: it stays still, or shows its end state.

## What the game is like today
Read from the code, and from playing each wave by script on its own with a fresh town: once with no tools, and 120 times for each kind of use with tools at random junctions and taps at random moments (2026-12-29). These are facts about the rules; how it feels is for the author to say.

- **Three of the six waves need no help.** In waves 1, 2 and 4 the Hunters find the herds by themselves and nobody is lost if you do nothing (in wave 4 the gates take damage). In waves 1 and 2 doing nothing is the best play there is: with tools at random places the gates were hit in up to half of the tries.
- **Waves 3, 5 and 6 are the real game.** Doing nothing loses people in each of them, because at least one Hunter finds no prey.
- **A fed Hunter is a harmless Hunter.** One plan therefore fits every wave: bring a herd to every Hunter. A lost Grazer costs nothing, so there is no reason to protect a herd.
- **Every game is the same game.** The map, the six waves and all arrival times never change, so a plan that worked once always works.
- **The score has a ceiling.** The most is 20 people, and once you have 20 there is nothing left to beat.
- **Two parts of the map do nothing yet.** Soft soil waits for the Burrowers, and creatures never enter a dead end unless a light draws them in.
- **The game is silent,** apart from the sounds every game shares. A siren blast is only a ring.

## The author's wishes
From the author's notes of 2026-12-29, after the second playtest, and of 2026-12-30, with the place of each in this list.

| Wish | Ideas |
|---|---|
| The drawn, cartoon look stays, but with much more detail and movement: "My idea is the game to fill more live" | 155, with 96 to 102, 107 to 112, 117 to 120, 122 to 124 |
| A help section, "like the one in the spice run" | 156 |
| A setting for how hard the game is | 7 |
| The town defends its gates itself, and what happens at a gate can be seen | 152, 157, with 69, 117 and 136 |
| A button that makes everything move faster | 80 |
| North, west and east "don't bring any value to the game" | 158 |
| A Hunter near the town freezes when the siren sounds | 153 |
| Grazers sit on a light and then leave for no visible reason | 154, with 71 |
| Not clear when a creature stops attacking a gate | 159, with 71 |
| The town starts as a small village and gets upgrades with each wave it survives: a "sense of purpose to continue the game and to see how the town progresses" (2026-12-30) | 160, 163, with 115, 118 and 152 |
| A high-tech town instead of a "medieval fortress": "the most important thing" (2026-12-30) | 164, with 160 |
| The land is bright at first, grows darker with the people's aggression, and bright again once they understand it (2026-12-30) | 166, with 160, 163 and 164 |
| An offer after every wave, a frame that follows the mood, longer waves in several groups (2026-12-30) | 167, 168, 169 |
| Two or three races to choose from, each with its own look and tools (2026-12-30) | 165, with 64 |
| New tools are revealed one after another, and new creatures with them, in balance with what the player can do (2026-12-30) | 161, 162, with 13, 24, 25 and 86 |

## Where the agent would start
A proposal only; the author picks.

1. **Done: make the rules clear** (153, 154, 159, 158, 80, 156): the siren near a gate, patience you can see, no compass names, the speed button and the help. All small, and every later playtest gains from them.
2. **Decide the progression** (160 to 169) before anything that hangs on it, first of all the look of the town (164): it says when the cannons, the barricade, the trap and the new animals come, and how long a game is.
3. **The town defends itself** (152, 157) together with **waves that ask something** (1, 2) and **the difficulty** (7): cannons change how hard every wave is, so the numbers are set once, for all of them.
4. **Life in the picture** (155), one group at a time: first the creatures, then water and trees, then the town.
5. **The sound of the siren and the animals** (133 to 137).
6. **Variety** (13, 24, 25, 34): the barricade, the trap, the animals and the maps, in the order of the build plan, then twists on them.

## Status

| Group | Status |
|---|---|
| **Gameplay** | |
| A (1 to 11), waves and balance | 7 wanted by the author; the rest not picked yet |
| B (12 to 23, 152 to 154), tools and the town's defence | 152 wanted by the author; 153 and 154 built; 13 planned (step 5); the rest not picked yet |
| C (24 to 33), animals | 24 and 25 planned (step 6); 26 and 27 postponed; 33 picked for wave 12; the rest not picked yet |
| D (34 to 45), maps and routes | 34 planned (step 7); the rest not picked yet |
| E (46 to 53), weather, day and night | 46 postponed; the rest not picked yet |
| F (54 to 67), score, goals and replay | 60 to 62 and 64 to 66 postponed; 63 picked; 67 not recommended; the rest not picked yet |
| Q (160 to 169), progression, story and races | 160 to 162 and 164 to 169 wanted by the author; 163 is the agent's, in the form the author chose; the look (164) is picked, and the rest is being decided on the wayfinder map [Wildward in five chapters](https://github.com/factor5/nova-archive/issues/313) |
| **Controls and interface** | |
| G (68 to 76, 157, 159), reading the creatures | 68, 71 and 159 built; 157 wanted by the author; the rest not picked yet |
| H (77 to 85), placing and using tools | 77 and 80 built; 85 not recommended; the rest not picked yet |
| I (86 to 95, 156, 158), preview, report and learning | 156 and 158 built; the rest not picked yet |
| **Visual** | |
| J (96 to 105, 155), the creatures and life in the picture | 155 and 96 wanted by the author; the rest not picked yet |
| K (106 to 114), the map and the land | 107 and 108 wanted by the author as part of 155; 106 dropped; the rest not picked yet |
| L (115 to 121), the town and its gates | Not picked yet |
| M (122 to 126), light and siren | Not picked yet |
| N (127 to 132), frame, panel and menus | 127 replaced by 168; the rest not picked yet |
| **Sound** | |
| O (133 to 144), sound and vibration | Planned as part of step 8; 144 not recommended; nothing picked yet |
| **Technical** | |
| P (145 to 151), under the hood | Not picked yet |

## Gameplay

### A. Waves and balance
1. **S** **No free waves.** New entries and times for waves 1, 2 and 4, so that each needs at least one good decision. Wave 1 stays the easiest: one light in the right place is enough.
2. **S** **Lost Grazers cost something.** A herd that leaves whole brings a bonus, or the town lives from the herds and a lost Grazer counts against it. Feeding every Hunter is then no longer free.
3. **S** **One wave, one question.** Each wave teaches one trick you need again later: bait a Hunter, hold a herd, switch between two lights, turn a Hunter back, save a gate.
4. **M** **Waves put together from parts.** Each run picks its waves from a larger list with rising difficulty, chosen before the wave starts, so the preview stays honest and nothing is random during play.
5. **M** **Overlapping waves.** Late in the game the next group arrives before the last one has left, if you ask for it. More danger, more score.
6. **S** **Skip the quiet end.** Once every creature left on the map is on its way out and none can do harm, a button ends the wave at once. Goes with the speed button (80).
7. **S** **Difficulty: Easy, Normal and Hard** **(the author, 2026-12-29)** in Settings, where the shared setting for it is ready; the best score is kept for each. Normal is the game as the author has approved it. Easy: stronger gates, a fourth blast, Hunters give up sooner. Hard: Hunters arrive earlier, gates are weaker, the hint for the wave after is hidden. *To decide:* what Easy and Hard change, once Normal is settled (`../README.md` 4.8).
8. **S** **A seventh wave by choice.** After wave six you may stop with your score or risk one more, harder wave.
9. **M** **Endless mode:** waves go on, a little harder each time, until the town is empty. The score is the number of waves.
10. **S** **Mending is a choice.** Between waves you mend one gate fully instead of both by half.
11. **M** **Nature remembers.** An entry that was used a lot is quiet in the next wave, and creatures that were scared by the siren somewhere avoid that place for one wave. You see it in the preview.

### B. Tools and the town's defence
12. **S** **A light draws moths, a dark night draws Hunters.** With both lights off, Hunters see less far; with a light on, they notice the herd that stands in it from farther away. A light then has a price.
13. **PLANNED** (step 5) **The barricade and the trap,** as in `README.md` section 5.
14. **S** **Coloured or dimmed light.** A second tap makes a light weak: it reaches half as far, for work close to a gate.
15. **M** **Scent.** A bag of scent on a path draws Hunters for a while, the way light draws Grazers. The first tool that speaks to Hunters directly.
16. **M** **Salt lick or hay.** Bait that holds a herd for a fixed time and then is gone, also in the dark.
17. **M** **Smoke.** Drifts along one path and hides what is behind it from Hunters and from herds, like a forest you can place.
18. **M** **A drum.** A soft sound that pushes Grazers slowly without panic: the calm brother of the siren.
19. **M** **A decoy herd.** A figure of a Grazer that fools a Hunter once, until it comes close.
20. **S** **One tool from three.** Before each wave you choose one extra tool from three offered, and it is yours for that wave only.
21. **M** **Tools you improve.** After waves two and four you choose a small gain: a light that reaches farther, a fourth blast, a second move.
22. **S** **Lights that run down.** A lamp burns for a set time in each wave, so you switch it off when nobody looks at it.
152. **M** **The town defends its gates** **(the author, 2026-12-29)**: "like cannons or turrets. Those should not be too powerful so that to be able to kill everything that comes". One small cannon on the wall beside each gate turns to what attacks the gate and fires slowly, with smoke and a flash. It buys time and never wins a wave alone; steering stays the game. *To decide:* what a hit does. (a) It drives off: after two or three hits a Hunter gives up and leaves, and nothing dies; this fits the rule that the player never kills. (b) It kills after several hits; more natural, but then the rule changes and the last Hunters may solve themselves. The agent suggests (a). Also to decide: a limited number of shots in each wave, whether a panicked herd is fired at, and the start screen's line "The town has no guns", which must change.
153. **DONE** (`README.md` 16, part 1) **S** **The siren near a gate** **(the author, 2026-12-29)**: "the hunter just stops ... just freezes for a while. Then directs towards the gate again". Checked in the code on 2026-12-29: it works as it was built, but the rule is poor. A Hunter never runs from the siren to a gate, and when the siren stands on its only other way it has nowhere to go, so it stands for five seconds. New rule: a Hunter that hears the siren always runs, back the way it came and past the siren if it must, far enough that you win real time; one that is attacking a gate lets go of it at once. *To decide:* whether each further blast works less well on the same Hunter, so that three blasts cannot hold it for a whole wave.
154. **DONE** (`README.md` 16, part 1) **S** **What a light does is easy to see** **(the author, 2026-12-29)**: "they just stop on top of the light and sit there ... At some point they start moving again, but this feels like unusual behavior". It was meant this way: a herd stays at a light until the light goes out or its patience ends, 40 seconds after it came in, and then it leaves whether the light is on or not. Nothing shows that. Now: the herd gathers in a circle round the lamp, grazes and looks up at it; its patience shows (71); shortly before it leaves it grows restless, and then a sign says that the light no longer interests it. *To decide:* whether a herd should stay for a shorter time, such as 10 seconds at each light, so that a light leads it on instead of parking it.
23. **S** **Bells on the paths.** Cheap markers that ring when something passes, useful once fog or night hides part of the map (47, 48).

### C. Animals
24. **PLANNED** (step 6) **Guardians,** which hold a territory and turn on whatever is nearest when enraged.
25. **PLANNED** (step 6) **Burrowers,** which cross under soft soil and weaken a gate from below.
26. **POSTPONED** **Creepers,** plants that spread towards disturbed ground.
27. **POSTPONED** **Killing changes what comes later:** fewer Grazers bring hungrier Hunters, fewer Hunters bring larger herds.
28. **M** **Flyers.** A flock that ignores the paths, flies straight between perches and lands where a light burns. Its shadow scares herds.
29. **M** **A pack.** Three small Hunters that move as one unit, need more than one catch, and split up when the siren sounds.
30. **S** **A mother and her young.** A small slow herd. A Hunter prefers it, and a panicked mother turns against the Hunter.
31. **S** **A lead animal.** One herd has a bold leader: it ignores the first Hunter it sees, and without the leader the herd panics at everything.
32. **M** **Scavengers.** They come for what a Hunter leaves behind, quarrel with it, and so hold it on the spot for longer.
33. **PICKED** (waves 12 and 15, see 166) **L** **A giant.** Once in a run something huge crosses the whole map. Nothing stops it, everything flees it, and you have one wave of warning to clear its way past the town.

### D. Maps and routes
34. **PLANNED** (step 7) **A new map for every game,** from the generator, with the checks in `README.md` section 3.
35. **M** **A few hand-made maps first.** Three or four, each with its own idea: one bridge, two rivers, a town in the middle, a long gorge. They also show the generator what a good map is.
36. **S** **Pick your map.** Before the first wave you see two small maps and choose one.
37. **S** **A map has a name and a number,** shown at the end, so the same one can be played again or sent to somebody.
38. **M** **Landscapes.** Marsh, high plain, burnt forest, snow, coast. Each changes the look and one rule, such as snow in which tracks stay visible.
39. **M** **Narrow paths and wide paths.** Two groups cannot pass each other on a narrow one, so a herd can block a Hunter.
40. **S** **One-way slopes.** A steep path creatures only run down.
41. **M** **A bridge that breaks.** It carries a few crossings, then the route is gone for the rest of the wave.
42. **S** **Tall grass.** Hides a herd from a Hunter until it is near, but slows it down.
43. **S** **Watering places.** A second lure besides meadows: every animal comes to drink, and while they drink nobody hunts.
44. **M** **The land changes between waves.** A flood closes a bridge, a fallen tree opens a way, a meadow burns down. You see it in the preview.
45. **S** **Dead ends worth using.** A den with old bones in which a Hunter rests for a while, so that leading one in is a plan of its own.

### E. Weather, day and night
46. **POSTPONED** **Earthquakes,** before which every creature flees together towards the wall without attacking.
47. **M** **Night waves.** Lights reach farther, but you see only what stands in light, near the town, or howls.
48. **S** **Fog.** Light and sight reach half as far, sound as far as ever: the wave of the siren.
49. **S** **Rain.** Meadows regrow faster and scent (15) is washed away; the river runs high and slows down who crosses.
50. **S** **Wind.** An arrow shows its direction; smells and sounds carry farther with it.
51. **M** **A thunderstorm.** Lightning strikes at places you were shown before the wave, and works there like a blast of the siren.
52. **S** **Time of day through a run.** Wave one at dawn, wave six at night. It can be only a look, or carry 47 with it.
53. **S** **Seasons.** Spring has many small herds, winter has few and hungry Hunters. One season for each game.

### F. Score, goals and replay
54. **S** **A score with more room.** People count most, then unbroken gates, blasts not used and herds that left whole, so that a perfect run can still be beaten.
55. **S** **Stars for each wave:** nobody lost, no gate touched, no siren used. Shown in the report and on the last screen.
56. **M** **Map of the day.** The same map and waves for one day, made from the date, with its own best score on this device.
57. **S** **Small challenges:** win without the siren, win with one light, feed no Hunter.
58. **S** **Replay a wave.** After a lost run you may play the last wave again for practice, without a score.
59. **M** **A field guide.** Each animal gets a page once you have seen it do something new: what it wants, what scares it, what you have noticed. It explains the rules through play.
60. **POSTPONED** **A campaign** in which the town disturbs nature less and less.
61. **POSTPONED** **Stages** in place of one run of six waves, each with a mechanic and a plot moment.
62. **POSTPONED** **Winning early** by calming the planet.
63. **PICKED** (chapters 3 to 5, see 166) **Psychic abilities** that give information and influence rather than power to kill.
64. **POSTPONED** **The outsiders** as a different way to play.
65. **POSTPONED** **A lasting settlement** between missions.
66. **POSTPONED** **Gates that open and close to let creatures pass,** and **passive defences** such as an extra wall or a water channel.
67. **NOT RECOMMENDED** **Weapons in the player's hand,** such as aiming or buying guns. They would turn it into the usual tower defence; steering is what makes this game its own. Cannons that the town fires by itself are another matter: 152.

### Q. Progression, story and races
The author: "we need to give something new periodically so that we keep the interest of the player." The first four belong together: what the town, the tools and the animals gain at the same moment decides how hard the next wave is.

160. **L** **The town grows** **(the author, 2026-12-30)**: "in the beginning, the town can be just a simple village without a border, or the border can be very weak, and the village can be small, just 2 or 3 houses". With each wave it survives it gets something, so that you want to see what it becomes. A first order to talk about, in the look of 164: a few modules and an energy fence with gaps; more modules and people; a closed fence with real gates; a sensor tower, which shows more of the wave to come; a stronger force field or armour; the cannons (152) as automatic turrets. You see it being built between the waves (118). *To decide:*
    - whether the next upgrade comes by itself or you choose one of two;
    - what a bad wave does: no upgrade, a smaller one, or a burnt house that must be rebuilt first;
    - what the first village has in place of gates, since a Hunter must have something to attack: the fence, or the houses themselves;
    - whether the town starts anew in each game or is kept from game to game (65), and what the score counts once the number of people grows.
161. **M** **New tools one at a time** **(the author, 2026-12-30)**: "after 1, 2 or 3 waves, the next tool can be revealed". The first wave has one light; the siren, the second light, the barricade and the trap (13) come later, each with a short card that shows what it does. The game then teaches itself (86) and the start screen gets shorter. The order is in 162. *To decide:* whether every game starts with one light again or a player who knows the game may start with more.
162. **M** **A new animal for a new tool** **(the author, 2026-12-30)**: "with the next tool that gives the player more options for defense, additional creatures can be introduced as well". Each new animal is a question that the newest tool helps to answer, for example Burrowers (25) once you have the siren, and Guardians (24) once you can close a path. Never both in the same wave: first the tool with animals you know, then the new animal. Decided by the author the same day, one new thing in each of the first twelve waves (chapter 5, waves 13 to 15, is decided on its own); every tool comes by itself, in this order, and the offers (167) are extra:

    | Chapter | Waves | New |
    |---|---|---|
    | 1, arrival | 1, 2, 3 | One light, herds and a Hunter; the siren; the second light |
    | 2, steel | 4, 5, 6 | A second group in a wave; the barricade; Guardians |
    | 3, fire | 7, 8, 9 | The trap; the second siren; Burrowers |
    | 4, anger | 10, 11, 12 | Three groups; all animals together; the giant (33) and the turn (166) |

    Before the wave a small card shows the new thing, with a picture and one or two sentences; it stays in How to play.
163. **M** **A longer game in chapters** (the agent; what 160 to 162 need). Six waves in five minutes are too few for five or six upgrades, four or five tools and two new animals. Three ways: (a) about ten to twelve waves in one game, ten minutes or more; (b) chapters of three or four waves (61), each ending with a bigger town, saved so that you can go on later; (c) six waves as today, with what you have reached kept for the next game. **The author chose (b)** (2026-12-30): "I like the idea for 5 chapters by 3 waves", 15 waves in all, saved after each chapter. **What is kept, decided the same day:** the people, the picks from the offers, the town and the planet's anger. Who loses everybody plays the chapter again from its start, with what they had then; in wave 12 only from the moment of the button (166). New people come with every chapter, so each starts with at least 10. The player may go back to any finished chapter and play on from there, after a question, since it replaces what came after. The score counts at the end: the people who are safe, plus how gentle the player was; the best is kept, and during the game only the people show. Once the game is finished, a new one can start from any chapter. The rule for the balance: every wave must be winnable with what you have at that moment, and a script can check it for each step.

164. **L** **A high-tech town** **(the author, 2026-12-30)**: "The most important thing", because now "the town looks like some medieval fortress. While the genre of the book is science fiction ... high-tech. They travel with spaceships and other futuristic vehicles". Thatch, posts and wooden gates go; the drawn, cartoon style of the map stays (155). Three sketches on the real map, each at the start, after a few waves and fully grown: (A) a landing site with a ship, white modules and an energy fence; (B) a colony of glass domes and greenhouses under a force field; (C) a steel stronghold with armour plates, orange lights and a landing pad. **The author chose C** (2026-12-30): "I have always imagined the planet and the town more darker and fearsome". How dark the planet is follows the story (166). **PICKED** (2026-12-30): the look of the six waves is its own step (PR 320), and by the author's wish "the bridges and everything human made on the map", lights and siren included, grow with the town and "look like a real thing and not just a mark on a crossroad". *To decide:* whether the leafy frame changes with it; and the words, since "village" and "wall" may no longer fit. The look is our own, with no names or designs from the novel (`README.md` 15).
166. **L** **The story: bright, dark, bright again** **(the author, 2026-12-30)**: "in the beginning the planet is bright and peaceful", then the people arrive "with their steel fences, spaceships and vehicles, they start killing creatures, burn the vegetation, the planet responds to the human aggression with anger. Everything becomes darker with time. The town grows with time, more stronger, and so with the planet's life anger against the humans." In the end they understand that "their aggression against the planet's life is the reason", and "everything becomes brighter again". This ties the group together: the stronger the town (160), the darker the land and the harder the waves (162), until the turn. A first draft of chapters (163), sketched on the real map:
    1. **Arrival:** a ship and a few modules on bright land; mostly herds.
    2. **Steel:** the first walls; Hunters come.
    3. **Fire:** the forest near the town is burnt, a strip with no cover and no food; hungry animals look for the town.
    4. **Anger:** the full stronghold with turrets on an almost black land; every animal at once.
    5. **Understanding:** weapons down, gates open, life returns.
    **Decided by the author** (2026-12-30): the player makes the aggressive choices, such as burning a forest or adding a turret, which help now and make the planet angrier; it always gets darker, but the player's choices decide how dark, and whether the bright ending is reached; the last chapter is a real one with the weapons off, in which animals are guided past open gates; the look comes first, as its own step. That step leaves out burnt forests and turrets, which come when they do something (a forest hides herds and blocks light), and the bright ending, which comes with the last chapter.
    **The turn and the ending, decided by the author** (2026-12-30). The trigger comes from the author: "In the book, this is the psy abilities of the main character, who learned that the human behavior is the reason for the throubles". It is our own character with a new name, not Jason dinAlt.
    - **Hints:** the newcomer arrives in chapter 3 and says after a wave what the animals feel. In chapter 4 the player sees red waves go out from the town's own turrets and siren, and the animals they reach grow angry.
    - **Wave 12** is overwhelming by design and can't be won; the giant (33) comes behind the others. When the gates begin to fall, one button appears: "Put the weapons down". Pressed, everything goes silent, a calm wave spreads from the town, and the animals leave. Not pressed, the town falls: a short dark ending, in which the people leave in their ship and the land stays black, and then back to that moment.
    - **Waves 13 and 14:** the siren, the barricade, the trap and the turrets are gone. Wave 13 has only the newcomer; the two lights come back in wave 14, where a Hunter scares the herd that follows, so the herd is left at a lit lamp while the newcomer calms the Hunter. The newcomer is the tool: tap a junction and they walk there, calm animals near them follow, and the player leads them to an exit. Fright makes the animals stop following. The newcomer can't be hurt; an angry animal only sends them back to the town. With each group led out more houses begin to believe.
    - **Wave 15** is as big as wave 12, but now "the whole town already knows and emits peasfull thoughts". The player leads the newcomer to the middle of the town, the calm grows from house to house, and all animals turn and leave. The giant goes last, through the open town, and the land blooms behind it.
    - The bright ending is never closed: after an aggressive game chapter 5 is harder, with more animals that trust the people less. The land brightens after each of waves 13, 14 and 15, and the gentler the whole game was, the more flowers, animals and light the last picture has.
    - A rough version of wave 13 was played by the author (branch `prototype/wildward-wave-13`): "Calming the animals works ok i think. Lets keep it this way". Its rules stand: herds arrive angry and walk to an open gate, grow calm near the newcomer in a few seconds, follow, and grow angry again when left alone or when an angry herd comes close.
    *To decide:* what exactly angers and calms the planet, and how this fits the rule that a creature reacts only to what it can see, hear or smell (`README.md` 4). It brings back, in a new form, the anger of the planet from the first version, and belongs with 27 and 60 to 62.
167. **L** **An offer after every wave** **(the author, 2026-12-30)**: between two waves the town offers two things and you pick one, a strong one that angers the planet or a weaker, gentle one. With about a dozen waves before the last chapter it needs many offers: "i should come up with a lot of ideas for the 15 waves". The first eight, agreed with the author, come first; the rest are the agent's, to pick from.

    | Strong, but angers the planet | Gentle, but weaker |
    |---|---|
    | A turret at a gate: shoots what attacks it | Both gates mended completely |
    | Burn a forest: light passes, and Hunters see herds there | One more siren blast in every wave |
    | An electric gate: hurts and drives off what touches it | One more move in the next wave |
    | A hunting party: one Hunter fewer in the next wave | Plant a meadow: herds stay there longer |
    | Blow up a bridge: one route closed for a chapter | A look-out: the preview shows two waves |
    | Drain the river: every tool reaches farther across the dry bed | A brighter lamp: one light reaches farther |
    | Poison bait: the first Hunter that eats it dies | Salt stones at a junction: a herd stops there once, with no light |
    | A drone: during a wave, one shot at any animal | A scent trail: Hunters follow it past the town once |
    | A mine on a path: goes off under the first that steps on it | Quiet engines: the first Hunter of the wave comes later |
    | Traps with teeth: the trap (13) kills instead of holding | A second way out of a dead end: animals leave sooner |

168. **M** **The frame follows the mood** **(the author, 2026-12-30)**: "i feel that the frame look can contribute to the overall feeling too". Decided the same day: the frame is the planet's voice and changes with the land, bright again at the end (not steel that covers the leaves). The author: the ornaments are "some stylized vegetation on one side and an animal on the other, where initially they look cool and peacefull then darker and scary". Sketched so: a flower that withers and becomes a toothed mouth, and a friendly beast that turns wary, then furious. The author's answer: they "look too funny at first, they fit at this phase, but later we will do a redesign with much more details". So the first version is built like the sketch, and a detailed redesign follows with the life in the picture (155).
169. **M** **Longer waves in several groups** **(the author, 2026-12-30)**: "have more lengthier waves, like after some time, more creatures can come". A second group comes when the first is half done, so a plan has to last or change, and the lights, the siren and the moves have to be saved for it. It also makes later chapters harder without making any animal stronger. Decided the same day: chapter 1 has one group, as now; chapters 2 and 3 have two, the second coming while the first is still on the map; chapter 4 has three. The preview shows the later groups too, marked "later", and their way in blinks shortly before they come. Each new group brings one more move. A wave lasts at most about two minutes, in chapter 4. The last chapter is decided on its own ticket.
165. **L** **Races to choose from** **(the author, 2026-12-30)**: "2 or 3 different races which the player can choose to play with, and each race can have different look and tools", for "a high replayability". The humans have today's lights and siren. For each race the same four needs are met in another way, so that every map and wave stays playable: something that draws, something that drives off, something that blocks, and something of its own. Drafts by the agent, only to talk about:
    - **Humans:** machines and energy. Lights draw herds, the siren drives off, a force-field barrier blocks, and turrets guard the gates.
    - **The outsiders** (64; in the book people outside the walls live safely among the same wildlife): a town that is grown, with a living hedge. Scent draws, a drum or a call drives off, thorns block, and they can calm one animal. No turrets.
    - **A third people,** not from the book: for example one that works with illusions. A false herd draws Hunters instead of Grazers, a false predator drives herds off.
    *To decide:* the races, and whether a new one is earned by finishing with the one before. The agent suggests building the humans completely first, with their look and tools kept together as one package in the code, and the second race only when that game is fun: each race needs its own pictures, tools, help and balance, so it is nearly the work of the first again.

## Controls and interface

### G. Reading the creatures
68. **DONE** (`README.md` 16, part 1) **S** **A sign above a creature** for a moment when it changes its mind: an eye when it sees prey, an ear when it hears the siren, a leaf for a meadow, a lamp for a light.
69. **S** **A gate calls for help.** When something heads for a gate, the gate pulses before it is reached, and an arrow points to it.
70. **S** **Tap a creature** to read one line: what it wants, how much patience it has, what it fears now.
71. **DONE** (`README.md` 16, part 1) **S** **Patience you can see.** The ring round a creature runs down like a clock, so you know when a Hunter will give up a gate and when a herd will leave a light. It answers two of the author's questions (154, 159).
72. **S** **Hungry and fed Hunters look different** at a glance, since only the hungry ones matter.
73. **M** **What if.** While you hold a tool over a junction, the herds that would come to it show their new line faintly.
74. **S** **Signs besides colour.** Calm and alarmed also differ in shape, a smooth and a jagged ring, for eyes that mix up colours.
75. **S** **Lines for fewer creatures.** A setting shows the goal lines of all, only of Hunters, or only of the creature you tapped.
76. **S** **Sight shown on demand.** Holding a finger on a Hunter shows how far it sees.
157. **M** **A fight at the gate that you can see** **(the author, 2026-12-29)**: "the creatures come at the gates and something happens and people dies, but this is not represented in any way". The Hunter leaps at the gate and claws it, splinters fly and the gate shakes with each hit; when it breaks, the Hunter runs inside, people run, and the number of people falls one by one beside the gate ("-1") instead of all at once in the panel. Goes with 117 (gates that break in steps), 115 (people in the streets) and 136 (the sound of the hits).
159. **DONE** (`README.md` 16, part 1) **S** **Why a creature leaves a gate** **(the author, 2026-12-29)**: "not clear to me when a creature that currently attacks a gate stops doing that and moves away". Today there are three reasons: its patience ends, 45 seconds after it came onto the map; it sees prey; or it hears the siren. Each gets its own sign above the creature for a moment (68): a yawn, an eye, an ear. The ring that runs down (71) shows the first one in advance.

### H. Placing and using tools
77. **DONE** **Drag a tool to move it** (2026-12-29, `README.md` section 7).
78. **S** **The held tool floats above the finger,** if the finger hides the junction; or a small round window shows what is under it.
79. **M** **Slow time.** While you hold a tool, the wave runs at a third of its speed. Or: holding the empty map slows time for a few seconds in each wave.
80. **DONE** (`README.md` 16, part 2) **S** **A speed button** **(the author, 2026-12-29)**: "This can be like a button which, once pressed, the creatures start moving faster". Everything in the wave runs at double speed until you tap it again: creatures, patience, blasts and gates alike, so a wave plays out exactly the same, only sooner. It is off when a run starts and then keeps its setting from wave to wave. *To decide:* only double, or triple too; and whether it drops back to normal by itself when a gate is attacked.
81. **S** **Take back** the last placement before a wave, and "same as last wave" is shown as the starting point.
82. **S** **Bigger targets.** Tools on the map react to a tap a little farther away when no other junction is near.
83. **S** **Left hand.** On a phone on its side the panel can stand on the left.
84. **S** **Keys on a computer:** 1 and 2 for the lights, space for the siren, Enter to start a wave.
85. **NOT RECOMMENDED** **Zoom and scroll.** The whole map on one screen is a strength on a phone (`README.md` section 7).

### I. Preview, report and learning
86. **M** **The first game teaches itself.** Wave one asks for one light, wave two introduces the switch, wave three the siren, each with one line and one pointing ring; the start screen then needs two sentences instead of five.
87. **S** **Scouting.** A tap on a way in shows the order and the time in which its creatures arrive.
88. **S** **The likely way.** Before a wave a faint trail shows where each creature would go if you did nothing.
89. **M** **A report you can watch.** The last seconds before a loss play again, slowly.
90. **S** **The reason for each loss** in one line: "The Hunter from the east never saw a herd." It says what happened, not what to do.
91. **S** **A line of time under the map** with a mark for each arrival, catch and hit on a gate.
92. **S** **Praise in the report:** "Your light held 5 Grazers for 12 seconds", "The siren saved the north gate".
93. **S** **Compare with last time.** The last screen shows this run beside your best, wave by wave.
94. **S** **One tip for each way of losing** instead of one for all.
156. **DONE** (`README.md` 16, part 2) **S** **How to play** **(the author, 2026-12-29)**: "a dedicated help section in the settings, like the one in the spice run". In Spice Run it is a button on the start and pause screens that opens a panel of its own; the shared shell has it ready. The start screen then keeps two or three lines, and the panel holds the rest in short parts with pictures from the game: the animals and what they want, the light, the siren, moving a tool, the gates, the signs and colours (today's **Key**). *To decide:* the button beside Settings as in Spice Run, or a row inside Settings.
158. **DONE** (`README.md` 16, part 2) **S** **No compass names** **(the author, 2026-12-29)**: "the directions north, east, west, south don't bring any value to the game". The labels at the ways in keep only the pictures and numbers of who comes; the line under the map no longer repeats them and only tells about the wave after; the report shows each creature's picture instead of "from the north". The gates become "upper gate" and "side gate", or are only pointed at.
95. **M** **Share a result** as a small picture: the map, the score and the marks of the six waves.

## Visual

### J. The creatures and life in the picture
155. **L** **The picture comes alive** **(the author, 2026-12-29)**: "It looks like a cartoon, and it looks good, but I need much more details and animations ... The trees are just drawn and don't move. The water in the river is also static". The style stays. What is drawn once today gets layers that move: creatures with legs, trees whose crowns sway one by one, a river that flows with foam at the fords, grass in the wind, smoke from chimneys. Built one group at a time, each from a short prototype: creatures (96 to 100), water and land (107 to 112), town and gates (115 to 120, 157), light and siren (122 to 124). A phone must keep its 60 frames a second, so it is measured with each group.
96. **M** **Walking animals** (part of 155; the author: "Now they look like a static icon that just moves around"). Each animal is drawn from parts with a movement for each thing it does. Grazers: walk, run, eat with the head down, look up, stand frightened. Hunters: prowl, run, leap, eat, claw at a gate, shake the head after a blast. The steps match the speed, so that no foot slides, and they turn with a bend of the body.
97. **S** **Herds of individuals:** sizes, colours and one odd animal in each herd that you recognise again.
98. **S** **Panic you can see.** Ears back, dust, wide eyes, and the herd draws apart; calm brings it together again.
99. **S** **A Hunter that stalks.** It goes low and slow while it follows, and leaps for the catch.
100. **S** **Funny moments,** since the author liked that it "looks funny": a Grazer that trips, a Hunter that shakes its head after a blast, a full Hunter that waddles.
101. **S** **Tracks** that stay for some seconds and show who came along here.
102. **S** **Creatures come into view gently** out of the trees at the edge, with a shiver of the leaves a moment before.
103. **M** **Strange animals.** This is another planet: six legs, scales, a sail on the back, soft glowing spots, instead of cattle and big cats.
104. **S** **Shadows** that follow the time of day (52).
105. **S** **The catch, kept friendly:** a tumble in a cloud of dust, then the Hunter with its meal, no blood.

### K. The map and the land
107. **S** **Moving water** with ripples round the bridges, and a splash when somebody crosses.
108. **S** **Wind in grass and trees** that runs over the map as a slow wave.
109. **S** **Birds that fly up** from a forest when something enters it. Pretty, and useful to know.
110. **S** **Meadows eaten blade by blade** and growing back between waves in a short, visible moment.
111. **S** **Depth:** trees and rocks that stand up from the ground, and paths that go under the crowns.
112. **S** **Small life** that changes nothing: insects, fish under a bridge, a snail on the frame.
113. **S** **The town leaves traces.** Trampled ground and torn earth stay on the paths that were used most, until the end of the run.
114. **S** **The edge of the map fades** into forest or mist instead of ending in a straight line.

### L. The town and its gates
115. **S** **People in the streets.** One small figure for each person left; they run indoors when a gate is hit.
116. **S** **Windows that light up** at night (47), one for each few people, and go dark with every loss.
117. **S** **Gates that break in steps:** cracks, splinters, a hanging wing, then a hole, beside the ring that shows it now.
118. **S** **Mending you can see** between waves: people with hammers and new, lighter boards.
119. **S** **The town watches.** Heads on the wall turn towards the nearest danger.
120. **S** **A cheer** from the wall when a wave ends without a loss.
121. **S** **A loss that is felt but quiet:** a bell, a flag at half mast, no screaming and no bodies.

### M. Light and siren
122. **S** **Real light.** The lamp lights up the ground it reaches and trees throw long shadows, so its reach explains itself.
123. **S** **A lamp that flickers on and off** with a warm-up of a blink, and moths around it.
124. **S** **The blast moves the land:** grass bends, leaves fall and birds rise where the ring passes; rock stops it visibly.
125. **S** **A siren with a shape:** a horn on a pole that turns, with three small lamps for the blasts that are left.
126. **S** **Tools are carried.** When you move one, a small figure runs with it along the wall and sets it up, for looks only.

### N. Frame, panel and menus
127. **M** **A frame of its own.** The dark leaves come from the first version. New: a palisade of rough posts, or leaves that grow a little thicker with each wave. *Replaced by 168 (2026-12-30): the leaves gave way to a plant and an animal.*
128. **S** **The start screen lives.** A herd wanders behind the panel, and a tap on it makes it look up.
129. **S** **An icon for the game** on its card in the Games tab.
130. **S** **Six marks for six waves** along the top of the panel in place of "Wave 1 of 6": posts of a fence that stand or lie.
131. **S** **People as a picture** beside the number, with a short shake when it falls.
132. **S** **The last screen shows the town** as it is left: lights in the windows, whole or broken gates.

## Sound

### O. Sound and vibration
133. **S** **The siren howls.** A rising tone with an echo, a little different for each of the three blasts, so you hear which one was the last.
134. **S** **A lamp clicks** on and off, with a faint hum for the first second.
135. **S** **Each animal has a voice:** a soft low for a calm herd, a cry in panic, a growl when a Hunter has seen prey. You hear a change without looking.
136. **S** **Hits on a gate** as dull knocks that grow sharper as the gate gives way, and a crash at the end.
137. **S** **A bell for the town:** once when a gate is first attacked, twice when somebody is lost.
138. **S** **Left and right.** With headphones a sound comes from its side of the map.
139. **S** **A quiet land.** Wind, water and insects, very soft, only between waves and while nothing happens.
140. **S** **Hoofs** that grow louder with the size of a herd and with panic.
141. **S** **A wave begins and ends** with a short call of its own, and the last wave with a deeper one.
142. **S** **Vibration** for three things only: a blast, a broken gate, a tool that snaps to a junction.
143. **S** **The shared sounds in this game's mood:** wood and horn for buttons, start, pause and a new best score.
144. **NOT RECOMMENDED** **Music.** The games have sound effects only (`../README.md` section 2).

## Technical

### P. Under the hood
145. **S** **A bot that plays,** kept in `tools/`: it plays each wave with many plans and says which are free, unfair or have only one answer. The facts at the top of this file came from such a script. The map generator (34) needs it anyway.
146. **S** **Playtest settings:** start at wave N, more people, slow speed, so the author can try a late wave without playing the first ones.
147. **S** **A record of a run.** Since nothing is random, the taps and their times are enough to play it again; it carries 58, 89 and 95.
148. **S** **Continue later.** A run left between two waves can be taken up again.
149. **M** **Animals as data.** One table for each species with what it wants, fears and hears, before Guardians and Burrowers are added, so a new animal is mostly a new entry.
150. **S** **Rest for the battery.** Before a wave and in the report nothing moves, so the picture is drawn less often.
151. **S** **A short measure of a new wave** in the tests: it can be survived, and with no tools it cannot. No exact numbers, only these two facts.

## Postponed
Ideas 27 and 60 came to their trigger, *After playtest 2*, on 2026-12-29: the author has now played the new game twice. The author's call on each is still open.

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 27. Killing changes which creatures come later: fewer Grazers bring hungrier Hunters, fewer Hunters bring larger herds | Q&A, 2026-12-29 | Simpler rules first; scarce traps matter more | After playtest 2 (has come) |
| 60. A campaign in which the town disturbs nature less and less | The author's design file | Scope rule (`../README.md` 9.3) | After playtest 2 (has come) |
| 26. Creepers: plants that spread towards disturbed ground | The author's design file | They behave like terrain, not like animals | When the four animals work |

### From the first version
These were put off for the first version (branch `archive/deadly-zone-first-version`), and most rest on its rules. The author decides whether any fits the new game; until then they wait here so that none is lost.

| Idea | From | Why it waits | Return trigger |
|---|---|---|---|
| 61. Stages in place of one run of six waves, for example 5 stages of 3 waves, which "would allow gradual revealing" of the truth instead of only in the final report; the author's notes suggest one per plot moment, each adding a mechanic | Spec Q&A and the author's concept notes, 2026-12-25 | Scope rule: no levels before the core loop has been played twice | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 46. Earthquakes: before a quake every creature flees together towards the wall without attacking, and shooting them is a terrible mistake; a possible climax for a stage | Spec Q&A, 2026-12-25 | The basics must work first | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 66. Opening and closing gates to let creatures pass | The author's concept notes, 2026-12-25 | Lights already redirect creatures with one tap | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 62. Winning early by calming the planet | Spec Q&A, 2026-12-25 | A fixed number of waves is the simplest test of the idea | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 64. The outsiders as a different way to play | The author's concept notes, 2026-12-25 | Needs the stages | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 65. A lasting settlement between missions (infrastructure, specialists, research) | The author's concept notes, 2026-12-25 | Close to a second game; adaptation and anger already carry decisions forward | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 66. Passive defences beside the active orders: an extra wall, a water channel, psychic defence later | The author, build Q&A, 2026-12-25 | The first playtests should test only whether holding back is fun | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
| 106. A new look, picked from a prototype of three styles: a painted field map, a model landscape, a dark planet that glows | Ideas list, 2026-12-29 | 2026-12-29 | The author: "I somehow liked the appearance of the game as it is drawn now. It looks like a cartoon, and it looks good"; more detail and movement instead (155) |
