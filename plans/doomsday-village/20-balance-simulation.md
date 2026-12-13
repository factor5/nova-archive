# Balance simulation

Type: grilling
Status: resolved

## Question

Does the first build come with a balance simulation, a throwaway script (never a test pinning tuning) that plays many seeded runs with simple strategies to look for dominant strategies and unfair seeded starts ([What varies between runs](04-run-variety.md))? If so: which strategies, what it reports, where it lives (outside the served game), and whether it runs before the first playtest or only when a playtest asks. Graduated from the map's fog now that the rules exist; it can reuse the scripted player of the seed invariants in [Tests for the first build](19-tests-for-the-first-build.md).

## Answer (2026-12-13)

The author accepted every recommendation in one round ("agree all"). Facts behind them: the seed invariants in [Tests for the first build](19-tests-for-the-first-build.md) already play about 50 seeds with a simple scripted player; [What varies between runs](04-run-variety.md) left finding unfair starts to this script; the service worker caches a fixed list of files, so a Node script in the game folder is never loaded by players.

**When.** A balance script comes with the first build, in its own small PR right after the core build, and runs once before the author's first playtest, so that playtest is not spent on a broken economy or a run that cannot be won. Turned down: waiting for a playtest to ask for it, and no script at all.

**Strategies.** Five simple players:
- do nothing: End day every day;
- random: random allowed actions (the same player as the seed invariants);
- tend first: tend the sickest until medicine runs out;
- quarantine first: quarantine any household that shows sickness;
- examine then act: Examine, then quarantine or tend what it finds.

Each strategy is also played with every dilemma answer as a variant (The last bread: equal, sick first, workers first; The steward's chest: ask Hugh, take it, leave it).

**Report.** A plain text table and nothing else; no pass or fail. Per strategy over N seeds: the living (lowest, median, highest), how often each end reason happened, households fled, and the 5 worst seeds as candidate unfair starts. Two warning signs are flagged: "do nothing" scoring near the best strategy, and one strategy beating every other on most seeds. Whether a number is a problem is the author's call, never a threshold in code.

**Where.** `games/doomsday-book/tools/balance.mjs`, run as `node games/doomsday-book/tools/balance.mjs [seeds]`. It imports only `sim/`; it is not in `check.sh`, CI or the game's served files, and it stays in the repo so later playtests can run it again. It is never a test and pins no tuning value.

**Results.** The report is pasted into the PR or into the playtest log row, not committed as a file. Any tuning change it suggests is listed for the author to choose, as with playtest notes; the script never changes `tuning.js`.
