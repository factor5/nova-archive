# The Weight of the Living: improvement ideas (open)

**Where this comes from:** the author's playtest of 2026-12-16: the game "has quite steep learning curve. I think it needs either some tutorial or hints, or some simplifications and improvements." This file holds every idea raised in answer, Claude's (A to D) and the author's (E), so we can work through them. **None of them is decided.** Each one goes through a Q&A with the author (`/grill-me`) before any code; decisions then move into [`README.md`](README.md), ideas put off move to [`POSTPONED.md`](POSTPONED.md), and this file's status table records what became of each idea.

**Open question for the author:** where did you get stuck most: knowing what to do each day, understanding what happened at dusk, or the number of rules?

## Why it is hard to learn
Many of the rules are hidden, and most of the results come a day or two after the move that caused them. What the player does today usually shows only at dusk or later, and the dusk screen says *what* happened, rarely *why*. There are also many separate rules to learn at once:

- **Six infection states**, one of them (Incubating) hidden.
- **Hidden numbers:** each villager's threshold and each household's willingness.
- **Three stocks**, plus cooperation, which eight different things move up or down.
- **Five roles** that stop while their holder is ill.
- **Two kinds of work order**, where helpers can refuse.
- **Hunger** that doubles exposure, and **quarantine** with its side effects.

**A house rule to settle first:** `../README.md` section 2 says the audience is the author, with "no tutorials, no onboarding". The author is the one finding the curve steep, so the rule does not argue against help, but changing it is the author's decision. The scope rule (`../README.md` 9.3) and difficulty-after-success-test (section 4.8 there) also bear on some ideas below.

## A. Make the rules visible
1. **A "Tonight" preview** before End day: "Agnes turns Critical tonight if untended", "the body at the Farm costs −1 cooperation", "the granary runs short tomorrow". It turns the hidden delays into a to-do list, and the player still chooses.
2. **Reasons on dusk lines:** "Brook End: one fell sick (was at the Well with a sick man)". Exposure marks already record a cause, so the dusk lines can reuse it.
3. **Countdowns on report lines:** "Sick: 2 days to tend", "Critical: dies tonight if untended", in place of counting untended dusks in one's head.
4. **A roles strip:** the five named villagers, each shown as working or stopped, with what is lost ("No baker: half rations").
5. **Cause and effect on cooperation:** tapping the cooperation number lists today's changes and what lowers it.

## B. Teach while playing
6. **First-time hints:** one line the first time something happens in a run (first sick villager, first body, first refusal, first hunger, first lost role), saying the rule in one sentence, dismissible.
7. **A "?" rules sheet:** one scrolling page with the whole rule set in short, opened from the panel.
8. **A better How to play:** the current 3 lines leave out tending, Critical, roles and cooperation; 5 or 6 lines could cover the core loop.
9. **An in-story adviser:** at dawn, Father Osric or Hugh suggests one priority ("the Farm's sick man needs tending today"): a hint without a tutorial.
10. **A reckoning that explains the run:** the main causes of death (for example "Well: 6, household: 4") and the first role lost, in place of a general tip.
11. **A guided first run:** a fixed village with step-by-step prompts for day 1. It teaches the most, but it is the most work and clashes most with the house rules; best left for last.

## C. Make the game simpler
12. **Remove Examine:** it only catches a villager on their last incubating day, so it is the weakest action, and one less to learn.
13. **Show willingness** once a household has refused, or always, so refusals stop being a surprise.
14. **One threshold for everyone** in place of hidden values from 1 to 3, so exposure becomes predictable.
15. **Simpler food:** drop the Starving level, or the sharing-rule dilemma.
16. **Merge Deliver food and Carry food** into one idea, "feed a household", done by the historian or by a helper.
17. **Fewer ways to change cooperation:** for example only bodies, quarantine, Osric and tending.
18. **A shorter first village:** for example 5 days and about 12 villagers. Difficulty settings come after the success test, so this would replace the current village rather than be an option.

## D. Make it easier to play
19. **Act from a report line:** "Go and tend · 2½ h" walks there and tends in one tap.
20. **Counts on the map:** small numbers at each place for the sick and the dead, and a pulse on places that are urgent tonight.
21. **Full cost on buttons,** walk included: "Tend · 2 h + ½ h walk".

**Left out on purpose:** undo. It breaks the first pillar (README 1.1): spent time is never got back.

## E. The author's ideas (2026-12-16)
In the author's words where quoted.

22. **Nicer houses on the map:** houses on a lighter background, a bit bigger and better drawn: "they really look ugly now". Not about the learning curve, but part of the same round.
23. **Household bars on the map:** a few household stats shown as small bars beside each house, so the places that need attention show at a glance, "so that i don't need to click around constantly", or read the long report and tap through it. Close to idea 20 (counts on the map).
24. **One report list in place of the Report and Actions tabs.** The author proposed the tabs (issue #88, README 5.1) but now finds "it hurts the UX": each tap on a report line opens the Actions tab, and going back to the report needs another tap. The proposal: drop the Actions tab and keep the report, with these changes:
    - **An icon before each line:** a house for a household, a person (face or torso) for a villager, with a coloured outline or background for the state (healthy, sick, and so on).
    - **Tapping a line acts in place:** it still finds the house on the map, and also shows that target's actions without leaving the list. Options to choose from: inline icons or words on the line, a row that expands with the actions, or a side panel that does not cover the report.
    - **Richer lines:** today a line is a bullet and up to two lines of text. Each line could show the target's name and its people as state icons, colour-coded, so the state is seen rather than read. The reason ("lives with the sick") shows on tapping an icon, or in the expanded row. The aim: "make things more obvious and not force the user to always read the text".
    - This could make the Actions tab unnecessary. It reverses a decision recorded in README 5.1, so it needs the author's Q&A like any other; it also overlaps ideas 3 (countdowns on lines) and 19 (act from a report line).
    - **Q&A round 1 (author, 2026-12-17):**
      - **Scope:** idea 24 on its own; ideas 3 (countdowns) and 19 (walk and act in one tap) stay open for their own Q&A. A target's actions keep a Walk button, as the Actions tab has today.
      - **Work orders:** a section at the top of the list, "Work orders 1/2", open at dawn and folded in the day, with the same orders and Bury / Carry food buttons as today.
      - **A tap on the map:** the chosen place shows as an open row pinned at the top of the list, under the work orders, until another place is chosen; it works for places with no report line.
      - **Waiting for a prototype:** how a line shows its actions (Claude's recommendation: a row that expands under the line, one open at a time; the author wants to see small action icons on each line first), and the line's shape (Claude's recommendation: keep Last night and the folded groups, with a leading house or person icon in the state's colour and symbol, a short name and state, and the reason in the open row; against one row per household with its people as icons, or icons with no text). The prototype (built 2026-12-17) is on the branch `prototype/doomsday-report-list`, never merged: `games/doomsday-book/proto-report.html` runs the real simulation (seed 37, day 4) with a stand-in map, and `?variant=` switches between `now` (today's tabs) and A1 or A2 crossed with S1, S2 or S3. 
      - **The author's verdict on the prototype (2026-12-17):** A2-S2 wins, icons on the line with one row per household, "mainly because i like the grouping". The others, in the author's words: A1-S1 "looks too crowded when expanded and hard to understand"; A1-S2 "better because of the grouping, but still crowded"; A1-S3 "doesnt look ok with the shorted text on the icons, looks simple, but too much"; A2-S1 "too much duplication. the place is stated 3 times" (selected on the map, written on the Last night row, and again below the row when tapped); A2-S3 "no". Still open: A2-S2's Last night list "still has the repetition like in a2-s1".

## Suggested order (Claude's, for the author to change)
Start with **1 to 3** (the Tonight preview, reasons at dusk, countdowns) and **6** (first-time hints): together they answer "what should I do now?" and "why did that happen?" without removing a rule. Add **12** (remove Examine) for one rule fewer. Leave the bigger simplifications (**14 to 18**) until the author has played with better feedback, since the game may feel very different once what is coming can be seen.

## Status
| # | Idea | Status |
|---|---|---|
| 1 | Tonight preview | open |
| 2 | Reasons on dusk lines | open |
| 3 | Countdowns on report lines | open |
| 4 | Roles strip | open |
| 5 | Cooperation cause and effect | open |
| 6 | First-time hints | open |
| 7 | "?" rules sheet | open |
| 8 | Better How to play | open |
| 9 | In-story adviser | open |
| 10 | Reckoning that explains the run | open |
| 11 | Guided first run | open |
| 12 | Remove Examine | open |
| 13 | Show willingness | open |
| 14 | One threshold for everyone | open |
| 15 | Simpler food | open |
| 16 | Merge Deliver and Carry food | open |
| 17 | Fewer cooperation changes | open |
| 18 | Shorter first village | open |
| 19 | Act from a report line | open |
| 20 | Counts on the map | open |
| 21 | Full cost on buttons | open |
| 22 | Nicer houses on the map | built 2026-12-16 (README 5.2): look B and the ring family, from the prototype |
| 23 | Household bars on the map | open |
| 24 | One report list in place of the two tabs | in Q&A: scope, work orders and map tap decided 2026-12-17; prototype verdict A2-S2 (icons on the line, household rows) |
