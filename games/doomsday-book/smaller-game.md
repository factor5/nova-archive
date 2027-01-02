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

What stays: hours, walking, medicine, the plague's course, and four actions: Tend, Move to the Sick-house, Quarantine, Bury.

## 3. What the simulation showed (200 to 300 villages each)
Robots show whether choices are balanced, never whether the game is fun; that is for the author's playtests.

- **Hiding works only with a mixed start** (Q7). Visiting "?" homes after treating patients raised the living from 12.9 to 17.0; visiting all of them first dropped it to 12.4. When every home starts trusting, visiting gained nothing.
- **Free quarantine breaks the game:** locking up everyone on day 1 was then the best plan in 92% of villages.
- **Q8 creates the choice between the sickest patient and the family about to leave.** When a death lowered trust, both ways of playing saved 17.0. With Q8 they save 15.5 and 15.7, and family first is better in 30% of villages and worse in 22%.

### Quarantine (Q9, open)
All with Q7 and Q8. "With quarantine" treats the sickest, then quarantines homes with sick people, then moves patients and visits.

| Price in trust | With quarantine | Without | Lock up everyone |
|---|---|---|---|
| Always | 13.1 | 15.5 | 12.0 |
| Only for a wary or afraid home | 14.6 | 15.5 | 13.3 |
| **Only for a home with no known sick** | **15.8** | 15.5 | 12.4 |

### Maps (Q10, open)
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

Family first does about as well as reading the faces in most of these, so tempers add rules to learn and little to decide.

## 4. Still to discuss
- Q9, Q10 and Q11 above (Q9 and Q10 were put to the author on 2027-01-02 and not answered in words; later tests assume the recommended answers).
- The eight faces: who the three new ones are, how a face shows what its home remembers, and what happens when the face dies.
- What Osric, Joan and Walter mean to the village without their jobs.
- The steward's chest under the new trust rule.
- Balance: numbers of doses, hours and starting cases, and whether the game is now too hard.
- Which of the open ideas in [`improvement-ideas.md`](improvement-ideas.md) and [`POSTPONED.md`](POSTPONED.md) no longer apply.
