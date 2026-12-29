# Wildward: ideas

Every idea for Wildward, built or not, in one place: the ideas the agent drafted on 2026-12-29, after the author played the first six waves twice and asked for "as much as possible ideas for improvements", and the ideas put off earlier (until then in `POSTPONED.md`). Ideas sit in parent groups (gameplay, controls and interface, visual, sound, technical), then in lettered groups. The numbers stay fixed, so the author can pick ideas by number; a new idea takes the next free number.

## How this list works
- **DONE:** built. `README.md` says how it works now.
- **PLANNED:** already a step of the build order (`README.md` section 10). It is listed so that the ideas around it make sense; what is written here beyond the spec is only a proposal.
- **PICKED:** the author has decided to build it; its section of `README.md` says how, and it is built in its own PR.
- **POSTPONED:** the author put it off rather than dropped it. It waits in the **Postponed** table below with where it came from, why it waits and its **return trigger**: *Next playtest* (looked at after any playtest), *After playtest 2* (the scope rule, `../README.md` 9.3) or *When <decision> is made*. When a trigger comes, the agent lists the ideas waiting on it and the author decides for each: keep waiting, drop it, or start on it now. Nothing leaves the table without the author's answer, and nothing on it is built without one (`../README.md`, "Postponed ideas"). Any option turned down "for later" in a Q&A or a wayfinder ticket is added here in the same commit.
- **NOT RECOMMENDED:** the agent advises against it; kept so it is not proposed again.
- **Unmarked:** not picked yet.
- **Dropped:** moves to the **Dropped** table with the date and the author's reason; never deleted.
- Every idea the author picks goes through a spec Q&A first, then its own build PR with a phone playtest and a row in the playtest log (`../README.md`, "No code before decisions"). A visual group gets a prototype of a few styles to pick from first.
- The rules of the design still hold: a creature reacts only to what it can see, hear or smell; the player never kills directly; nothing is random once a wave starts; about 10 moving units at most; a game stays close to 5 minutes; sound effects only (`README.md` sections 1 to 7).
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

## Where the agent would start
A proposal only; the author picks. The card in the thread about the next build step stands beside it.

1. **Make every wave ask something** (1, 2, 3): new numbers for waves 1, 2 and 4, and a price for lost Grazers. Small changes, and steps 5 to 7 gain from them.
2. **The sound of the siren and the animals** (133 to 137): the largest gap between what happens and what you notice.
3. **Show why** (68, 69, 71): small signs above a creature and at the gates, so that a loss is always understood.
4. **Variety** (13, 24, 25, 34): the barricade, the trap, the animals and the maps, in the order of the build plan, then twists on them.

## Status

| Group | Status |
|---|---|
| **Gameplay** | |
| A (1 to 11), waves and balance | Not picked yet |
| B (12 to 23), tools | 13 planned (step 5); the rest not picked yet |
| C (24 to 33), animals | 24 and 25 planned (step 6); 26 and 27 postponed; the rest not picked yet |
| D (34 to 45), maps and routes | 34 planned (step 7); the rest not picked yet |
| E (46 to 53), weather, day and night | 46 postponed; the rest not picked yet |
| F (54 to 67), score, goals and replay | 60 to 66 postponed; 67 not recommended; the rest not picked yet |
| **Controls and interface** | |
| G (68 to 76), reading the creatures | Not picked yet |
| H (77 to 85), placing and using tools | 77 built; 85 not recommended; the rest not picked yet |
| I (86 to 95), preview, report and learning | Not picked yet |
| **Visual** | |
| J (96 to 105), the creatures | Not picked yet |
| K (106 to 114), the map and the land | Not picked yet |
| L (115 to 121), the town and its gates | Not picked yet |
| M (122 to 126), light and siren | Not picked yet |
| N (127 to 132), frame, panel and menus | Not picked yet |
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
6. **S** **Call the wave early.** During a quiet end of a wave a button sends the rest of the way out at double speed.
7. **S** **Difficulty: Easy, Normal and Hard,** through the shared setting. Easy has a fourth blast and stronger gates; Hard has earlier Hunters and hides the hint for the wave after.
8. **S** **A seventh wave by choice.** After wave six you may stop with your score or risk one more, harder wave.
9. **M** **Endless mode:** waves go on, a little harder each time, until the town is empty. The score is the number of waves.
10. **S** **Mending is a choice.** Between waves you mend one gate fully instead of both by half.
11. **M** **Nature remembers.** An entry that was used a lot is quiet in the next wave, and creatures that were scared by the siren somewhere avoid that place for one wave. You see it in the preview.

### B. Tools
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
33. **L** **A giant.** Once in a run something huge crosses the whole map. Nothing stops it, everything flees it, and you have one wave of warning to clear its way past the town.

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
44. **M** **The land changes between waves.** A flood closes a ford, a fallen tree opens a way, a meadow burns down. You see it in the preview.
45. **S** **Dead ends worth using.** A den with old bones in which a Hunter rests for a while, so that leading one in is a plan of its own.

### E. Weather, day and night
46. **POSTPONED** **Earthquakes,** before which every creature flees together towards the wall without attacking.
47. **M** **Night waves.** Lights reach farther, but you see only what stands in light, near the town, or howls.
48. **S** **Fog.** Light and sight reach half as far, sound as far as ever: the wave of the siren.
49. **S** **Rain.** Meadows regrow faster and scent (15) is washed away; fords run high and slow down who crosses.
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
63. **POSTPONED** **Psychic abilities** that give information and influence rather than power to kill.
64. **POSTPONED** **The outsiders** as a different way to play.
65. **POSTPONED** **A lasting settlement** between missions.
66. **POSTPONED** **Gates that open and close to let creatures pass,** and **passive defences** such as an extra wall or a water channel.
67. **NOT RECOMMENDED** **Weapons of any kind.** They would turn it into the usual tower defence; steering is what makes this game its own.

## Controls and interface

### G. Reading the creatures
68. **S** **A sign above a creature** for a moment when it changes its mind: an eye when it sees prey, an ear when it hears the siren, a leaf for a meadow, a lamp for a light.
69. **S** **A gate calls for help.** When something heads for a gate, the gate pulses before it is reached, and an arrow points to it.
70. **S** **Tap a creature** to read one line: what it wants, how much patience it has, what it fears now.
71. **S** **Patience you can see.** The ring round a creature runs down like a clock, so you know when a Hunter will give up.
72. **S** **Hungry and fed Hunters look different** at a glance, since only the hungry ones matter.
73. **M** **What if.** While you hold a tool over a junction, the herds that would come to it show their new line faintly.
74. **S** **Signs besides colour.** Calm and alarmed also differ in shape, a smooth and a jagged ring, for eyes that mix up colours.
75. **S** **Lines for fewer creatures.** A setting shows the goal lines of all, only of Hunters, or only of the creature you tapped.
76. **S** **Sight shown on demand.** Holding a finger on a Hunter shows how far it sees.

### H. Placing and using tools
77. **DONE** **Drag a tool to move it** (2026-12-29, `README.md` section 7).
78. **S** **The held tool floats above the finger,** if the finger hides the junction; or a small round window shows what is under it.
79. **M** **Slow time.** While you hold a tool, the wave runs at a third of its speed. Or: holding the empty map slows time for a few seconds in each wave.
80. **S** **Fast forward.** Double speed while nothing threatens the town; it ends by itself when a Hunter turns towards a gate.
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
95. **M** **Share a result** as a small picture: the map, the score and the marks of the six waves.

## Visual

### J. The creatures
96. **M** **Walking animals.** Legs that step, a tail that swings, heads that go down to eat, in place of a picture that sways.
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
106. **L** **A new look, picked from a prototype.** Three styles on the real map: a painted field map on old paper, a warm model landscape with soft shadows, a dark planet with plants that glow.
107. **S** **Moving water** with ripples round the stones of the fords, and a splash when somebody crosses.
108. **S** **Wind in grass and trees** that runs over the map as a slow wave.
109. **S** **Birds that fly up** from a forest when something enters it. Pretty, and useful to know.
110. **S** **Meadows eaten blade by blade** and growing back between waves in a short, visible moment.
111. **S** **Depth:** trees and rocks that stand up from the ground, and paths that go under the crowns.
112. **S** **Small life** that changes nothing: insects, fish at a ford, a snail on the frame.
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
127. **M** **A frame of its own.** The dark leaves come from the first version. New: a palisade of rough posts, or leaves that grow a little thicker with each wave.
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
| 63. Psychic abilities after the discovery, giving information and influence rather than killing power | The author's concept notes, 2026-12-25 | Needs the stages and the gradual reveal | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 64. The outsiders as a different way to play | The author's concept notes, 2026-12-25 | Needs the stages | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 65. A lasting settlement between missions (infrastructure, specialists, research) | The author's concept notes, 2026-12-25 | Close to a second game; adaptation and anger already carry decisions forward | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |
| 66. Passive defences beside the active orders: an extra wall, a water channel, psychic defence later | The author, build Q&A, 2026-12-25 | The first playtests should test only whether holding back is fun | When the balance is settled (due after playtest 2, 2026-12-25; kept waiting) |

## Dropped

| Idea | From | Dropped | Reason |
|---|---|---|---|
