# Evaluating a game's choices with robot players

A way to check, before and after building, whether a game's choices are real: no plan that always wins, no useless action, no rule that costs the player learning and changes nothing. It was worked out with the author on [*The Weight of the Living*](doomsday-book/smaller-game.md) (2027-01-02) and is meant for every game.

**What it cannot tell you:** whether a game is fun, tense or too cruel. Only the author's playtests on the phone decide that (`README.md` 9.2). Use this to arrive at a playtest with fewer broken rules.

## 1. Where it comes from
- **Monte Carlo simulation:** play hundreds of random starts and compare the averages.
- **Empirical game-theoretic analysis:** when a game is too big to solve, compare a set of strategies by simulating them ([survey](https://arxiv.org/abs/2403.04018)).
- **Restricted play:** forbid one thing and see how much the result changes; that is what the thing is worth ([Jaffe and others, 2012](https://researchr.org/publication/JaffeMALKP12)).
- **Game theory's questions:** is there a dominant strategy, is there a dominated (useless) option, does hidden information matter, do repeated dealings change what is wise?

In a game for one player whose opponents follow fixed rules, this is one player's decisions, not a full game between players, so there is no Nash equilibrium to look for. If the opponents choose too, give them several strategies as well and compare every pair in a table.

## 2. When it fits
| Game | Fit |
|---|---|
| Turn-based, with resources, hidden information or several plans | Very good |
| Real-time strategy, such as tower defence | Good for what to build and when; not for reflexes |
| Skill and reflex games | Poor for the play itself; still useful for costs, upgrades and level order |

It needs rules that run without the screen: the game's `sim/` folder (`README.md` 4.0), or a small throwaway simulation while the game is only on paper.

## 3. The steps
1. **Write the question down first**, for example "is quarantine ever worth it?", and what answer would make you change a rule.
2. **Make the rules playable by a program**, with a seed, so that every robot meets the same starts. If two versions of the simulation exist, play the same habit in both and check that the averages agree.
3. **Write simple habits:** do nothing, one habit per action ("treat the sickest first"), one per plan a player might try, and a few silly extremes ("lock up everyone"). A robot may use only what the player can see.
4. **Play 200 to 1,500 starts per habit** and compare (section 4).
5. **Forbid one thing at a time**, an action or a rule, and measure the change.
6. **Let a robot learn its own habit.** Score every possible action with adjustable weights, and let the program improve the weights over many runs (the cross-entropy method). Test the result on starts it never trained on. This finds the tricks nobody wrote down.
7. **Let a robot look ahead.** Before each action it guesses what it cannot see, plays each option to the end many times and takes the best. A second version that sees everything shows how much the hidden information is worth.
8. **Read how the best robots play**, not only their score: which actions they use, how often, and which they never touch. A strange habit that scores well is a broken rule.
9. **Change one rule, then repeat from step 4, learning again.** A habit learned under the old rules says little about the new ones.
10. **Write the result down** in the game's own folder: the question, the table, and what was decided.

Steps 1 to 5 take a short session and catch the large problems. Do steps 6 to 8 before a build plan is approved: in *The Weight of the Living* they overturned two conclusions drawn from the simple habits.

## 4. What to look at
| Sign | What it suggests |
|---|---|
| "Do nothing" scores near the best | The player's choices don't matter |
| One simple habit scores near the strong robots | A dominant strategy; the rest is decoration |
| One plan is best on most starts | The same problem, seen start by start |
| Forbidding an action changes nothing | A useless action: remove it or give it a purpose |
| Forbidding a rule changes nothing | A rule to learn for no gain: remove it |
| The strong robot does something odd and wins | A loophole |
| The strong robot often gets a perfect score | Too easy for a game about hard choices |
| Seeing everything barely helps | The hidden information is decoration, or easy to find out |
| At many decisions, two different actions are nearly equal | Good if the player can see a reason for each; bad if it only means the choice doesn't matter |

## 5. How far to trust a number
- **Compare on the same starts** and look at the difference on each start. Report it with its margin: twice the standard deviation of the differences, divided by the square root of the number of starts.
- **A gap smaller than its margin means "about equal".** Say so; don't rank the two.
- **If many versions were tried, be stricter:** some will look better by luck. Play the winner again on new starts.
- **The best robot is only the best one found.** A loophole that is found is real; finding none proves nothing.
- **"Balanced enough" is a judgement,** and it is the author's.

## 6. House rules
- Simulations suggest; the author decides. Nothing is tuned because a robot said so.
- No test may pin these numbers (`README.md` 9.1): they change with every tuning round.
- Balance scripts are never served with the app and never run in CI.
- Keep the report short: the question, one small table, what it means in plain words, and how sure it is.
