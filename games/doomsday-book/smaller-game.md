# The Weight of the Living: the smaller game (decided, not built)

Decisions from the author's Q&A that started on 2027-01-02 and is still going on. The author's aim: simplify the game "instead of adding new rules. Maybe removing some stuff from the game and applying some from the game theory." **Nothing here is built**, and [`README.md`](README.md) still describes the game as it is today. The build waits for a plan the author has approved: "Don't rush with the build. Lets examine and test options and make a plan then."

## 1. Why
Simple robot players played today's rules on the same 300 villages (average living, out of 24):

| How the robot plays | Living |
|---|---|
| Does nothing | 5.0 |
| Only tends, critical patients first | 19.2 |
| The same, then moves patients to the Sick-house | 19.8 |
| The same as the second, but also cancels Mass | 18.5 |
| The same as the second, then quarantines homes with sick people | 15.5 |

One habit gets most of the way. Examine and burying never helped in the ways tried, and quarantine usually hurt. Switching off Mass, refusals or food changed the best robot's 19.8 by 0.3 or less, while losing the steward's chest cost it 2.7. So several systems are a lot to learn and change little. The households also never react to how they are treated: the player is the only player.

## 2. Decided by the author (2027-01-02)
| # | Decision |
|---|---|
| Q1 | **Food goes:** the granary, hunger, Deliver food, Carry food and the last bread dilemma. |
| Q2 | **Work orders, Examine and Mass go.** Edwin still buries the dead; the historian buries when he cannot. |
| Q3 | **Trust replaces cooperation and willingness:** each household is **trusting**, **wary** or **afraid**, always shown. Tending its people raises trust; quarantine lowers it. |
| Q4 | **Every home has a face:** one named person who speaks for it. Five exist; East Row, West Row and Brook End each get one. Characters matter as people. Most lose their jobs: "not a bad thing". Edwin's burying and Hugh's medicine chest stay. |
| Q5 | **A wary home hides its sick.** It shows a "?", and the historian finds out by walking there. No new action. |
| Q6 | **An afraid home flees the next evening**, so there is one day to win it back. |
| Q7 | **The start varies:** some homes trusting, some wary, different in every run: "i dont want to always start from one and a same state". |
| Q8 | **Trust falls when a known sick person is left untreated that day**, and no longer when someone dies. |
| Q9 | **Quarantine costs trust only for a home with no known sick.** A home with a sick person the historian knows about accepts it. |
| Q10 | **A small set of hand-made maps**, for example four, with the families placed in different homes each run. |
| Q12 | **A face shows what its home remembers:** one of three expressions (warm, doubtful, frightened) and one line about what the historian did. |
| Q13 | **Three new faces:** Maud (East Row, a widow bringing up the children with her brother), Simon (West Row, a young carpenter and new father), Alys (Brook End, the midwife). Any name used in the novel is changed. |
| Q14 | **When a face dies, another adult of the home speaks for it**, with the same trust and memory; if only children are left, the eldest. |

What stays: hours, walking, medicine, the plague's course, and four actions: Tend, Move to the Sick-house, Quarantine, Bury.

## 3. What the simulation showed (200 to 300 villages each)
Robots show whether choices are balanced, never whether the game is fun; that is for the author's playtests.

**How far to trust these numbers:** the tables in this section come from about a dozen hand-written habits. Gaps under about half a villager are close to chance and mean "about equal". Stronger robots (section 4) later overturned two of the conclusions here: quarantine with the Q9 price, and tempers. The method for all games is in [`../evaluating-a-game.md`](../evaluating-a-game.md).

### Quarantine (Q9)
All with Q7 and Q8. "With quarantine" treats the sickest, then quarantines homes with sick people, then moves patients and visits.

| Price in trust | With quarantine | Without | Lock up everyone |
|---|---|---|---|
| Always | 13.1 | 15.5 | 12.0 |
| Only for a wary or afraid home | 14.6 | 15.5 | 13.3 |
| **Only for a home with no known sick** | **15.8** | 15.5 | 12.4 |

### Maps (Q10)
The author's wish: "a dynamic village map. This could bring more options. A dynamic or predefined set with maps." With the last quarantine price above, sickest first, then family first:

| Map | Sickest first | Family first |
|---|---|---|
| Today's | 15.5 | 15.7 |
| Today's, the homes shuffled | 15.8 | 16.1 |
| One long road | 15.5 | 15.7 |
| Every place one short walk from the green | 16.4 | 16.9 |
| A river with one bridge, one well | 15.9 | 16.1 |
| A river with one bridge, a well on each side | 20.2 | 20.6 |

The roads alone change little. **Who shares a well** changes a lot, because it decides who can infect whom.

### Tempers for the faces (Q11, open)
Three tempers were tried: **forgiving** (lets the first neglect pass), **grudging** (needs two helps to win back a step of trust) and **follower** (copies what happens to a neighbour). "Reads the faces" is a robot that uses the tempers to choose whom to treat. With Q7, Q8 and the last quarantine price above:

| Village | Sickest first | Reads the faces |
|---|---|---|
| Everyone the same | 15.5 | 15.8 |
| Two of each, two plain | 15.2 | 15.3 |
| Half grudging | 13.4 | 14.1 |
| Half followers | 14.9 | 15.4 |
| Half forgiving | 16.8 | 17.1 |

Among these simple habits tempers decide little. A robot that looks ahead gets more out of them (section 4).

## 4. What the stronger robots found (2027-01-02)
One robot **learns** its own habit over thousands of villages, and one **looks ahead**, guessing what it can't see. Averages of 1,500 new villages for habits, 200 for looking ahead.

**A trick under Q9.** The learning robot saved 21.9 of 24, against 19.1 for the best hand-written habit. It locks up 6 of the 8 homes early, half of them healthy and mostly trusting ones, then visits them every day. A trusting home only turns wary, and a locked home costs nothing after that. The look-ahead robot saved 23.0 and everybody in 65% of villages. Rules tried against it, each learned again:

| Quarantine rule | Learned habit |
|---|---|
| Q9 as decided: any home, and a home with no known sick loses trust | 21.9 |
| At most two homes at a time | 21.0 |
| A locked healthy home loses trust every evening | 19.0 (never uses quarantine) |
| **Only a home with a known sick person can be quarantined** | **19.5** (locks 4.7 homes, no trick found) |
| No quarantine at all | 19.1 |

**With "only a home with a known sick person":**
- Visiting is the most valuable action: never visiting drops the learned habit from 19.5 to 13.6. Never quarantining costs 1.4, and never using the Sick-house 0.8.
- Looking ahead saves 21.2, which is 1.4 (margin 0.3) more than the learned habit on the same villages, so thinking pays.
- **Burying was never worth its hours** for any strong robot.
- **Too easy:** the look-ahead robot saves everybody in 33% of villages. With one more hidden sick person at the start, the learned habit saves 17.6, and everybody in only 1%; "sickest first" saves 15.3, and quarantine and the Sick-house each become worth more than a villager.
- **Trust is still light:** the learned habit loses almost nothing (0.2) if it ignores trust when choosing whom to treat. Hiding carries the trust rule; the fear of a family leaving does little.

**Tempers matter to a strong player.** The look-ahead robot that knows the tempers, against the same robot believing everyone is alike:

| Village | Knows | Doesn't | Difference |
|---|---|---|---|
| Two forgiving, two grudging, two followers, two plain | 20.3 | 19.6 | 0.7 (margin 0.4) |
| Half grudging | 20.4 | 19.3 | 1.2 (margin 0.4) |

## 5. Still to discuss
- Quarantine again: only for a home with a known sick person? It would replace Q9.
- One more hidden sick person at the start?
- Whether Bury stays an action or Edwin's work alone.
- Q11: whether the faces have different tempers (the author on 2027-01-02: "not sure"). Perhaps grudging alone, the one that matters most.
- What Osric, Joan and Walter mean to the village without their jobs.
- The steward's chest under the new trust rule.
- Balance: numbers of doses, hours and starting cases, and whether the game is now too hard.
- Which of the open ideas in [`improvement-ideas.md`](improvement-ideas.md) and [`POSTPONED.md`](POSTPONED.md) no longer apply.

## 6. Plan so far
1. Settle what is left in section 5.
2. Check the three new names against the novel, then sketch the eight faces with their three expressions, in two or three styles side by side, for the author to choose.
3. Write the build plan for the author's approval. No code before that.
