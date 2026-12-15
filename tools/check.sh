#!/usr/bin/env bash
# The one way to verify a change. CI, the agent Stop hook and people all run this.
#   tools/check.sh             fast checks, then the smoke and regression scenarios this branch's changes can affect
#   tools/check.sh full        the same with every scenario (what CI runs on main); FULL=1 does the same for any mode
#   tools/check.sh fast        browser-free checks only (seconds)
#   tools/check.sh smoke       fast checks + the affected smoke scenarios
#   tools/check.sh regression  the affected regression scenarios only
#   tools/check.sh area <project>  one Playwright project's affected smoke, then regression scenarios, no fast checks
#                              (one CI job per area: tests / app, tests / shell, tests / game-<slug>)
#   tools/check.sh game <slug>     one game: its simulation tests, then all its smoke and regression scenarios
# BASE=<ref> compares the branch with another base (default origin/main). SELECT_BASE=<ref> sets only the base
# tools/affected.py uses to pick scenarios (CI passes the pull request's base commit).
# Scenarios run on Playwright Test, one project per area (playwright.config.js; needs npm ci once).
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-all}"; base="${BASE:-origin/main}"; only=''
[ "$mode" = full ] && { mode=all; FULL=1; }
case "$mode" in
  all|fast|smoke|regression) ;;
  area) only="${2:?usage: tools/check.sh area <project>}" ;;
  game) slug="${2:?usage: tools/check.sh game <slug>}"; only="game-$slug"
        [ -f "games/$slug/game.json" ] || { echo "check.sh: no game games/$slug" >&2; exit 2; } ;;
  *) echo "check.sh: unknown mode $mode (all, full, fast, smoke, regression, area <project>, game <slug>)" >&2; exit 2 ;;
esac
export PYTHONDONTWRITEBYTECODE=1
step() { printf '\n== %s\n' "$1"; }

if [ "$mode" = game ]; then
  if [ -d "games/$slug/tests/sim" ]; then step "Simulation tests: games/$slug"; node --test "games/$slug/tests/sim"/*.test.js; fi
elif [ "$mode" != regression ] && [ "$mode" != area ]; then
step 'Facts match the data';            python3 tests/support/gen_facts.py --check
step 'Repository checks';               python3 tests/support/check_repo.py
step 'Affected-scenario selection';     python3 tests/support/check_affected.py
step 'No new fixed waits in tests';     python3 tests/support/check_waits.py
# Simulation tests in Node (games/<slug>/tests/sim/*.test.js): for each game changed since the base, or every game with FULL=1.
for t in games/*/tests/sim; do
  [ -d "$t" ] || continue; g="${t%/tests/sim}"
  if [ -n "${FULL:-}" ] || ! git rev-parse -q --verify "$base" >/dev/null \
     || [ -n "$( { git diff --name-only "$base"...HEAD; git status --porcelain --untracked-files=all | cut -c4-; } | grep "^$g/" )" ]; then
    step "Simulation tests: $g";        node --test "$t"/*.test.js
  fi
done
if git rev-parse -q --verify "$base" >/dev/null; then
  step "Version bump against $base";    python3 tests/support/check_bump.py "$base"
  step "Commits since $base";           python3 tests/support/check_commits.py "$base"
else
  echo "warning: $base not found, skipping bump and commit checks (git fetch origin main)" >&2
fi
fi
[ "$mode" = fast ] && exit 0

if [ "$mode" = game ] || [ -n "${FULL:-}" ]; then sel="$(python3 tools/affected.py --all)"
else
  step "Scenarios affected by changes since ${SELECT_BASE:-$base}"
  sel="$(python3 tools/affected.py "${SELECT_BASE:-$base}" --why)"
  echo "selected: $(echo "$sel" | paste -sd ';' -)   (tools/check.sh full runs every scenario)"
fi
if [ -n "$only" ]; then
  # one project: keep its line ("<project> [feature files]"); a project that does not exist is an error, not a pass
  python3 tools/affected.py --all | grep -qx -- "$only" || { echo "check.sh: no Playwright project $only (playwright.config.js)" >&2; exit 2; }
  sel="$(echo "$sel" | awk -v p="$only" '$1 == p')"; [ -n "$sel" ] || sel=NONE
fi
if [ "$sel" != NONE ]; then
  [ -d node_modules/playwright-bdd ] || { echo 'check.sh: Playwright Test is not installed; run: npm ci' >&2; exit 1; }
  npx bddgen >/dev/null
fi
# Playwright fails on an empty run unless told not to: nothing to run is a pass. @manual and @wip never reach it
# (playwright.config.js leaves them out). Every project runs, so a failure in one does not hide the others' results;
# the step fails at the end if any did.
scenarios() {
  local grep="$1" proj files failed=''
  if [ "$sel" = NONE ]; then echo 'no browser scenarios affected'; return 0; fi
  while read -r proj files; do
    # shellcheck disable=SC2086  # files is a list of feature files (filters), split on purpose
    npx playwright test --project "$proj" "$grep" @smoke --pass-with-no-tests $files || failed="${failed:+$failed, }$proj"
  done <<< "$sel"
  [ -z "$failed" ] || { printf '\ncheck.sh: scenarios failed in %s\n' "$failed" >&2; return 1; }
}
if [ "$mode" != regression ]; then
step "Smoke scenarios${only:+ ($only)}";      scenarios --grep
fi
[ "$mode" = smoke ] && exit 0
step "Regression scenarios${only:+ ($only)}"; scenarios --grep-invert
