#!/usr/bin/env bash
# The one way to verify a change. CI, the agent Stop hook and people all run this.
#   tools/check.sh             fast checks, then the smoke and regression scenarios this branch's changes can affect
#   tools/check.sh full        the same with every scenario (what CI runs on main); FULL=1 does the same for any mode
#   tools/check.sh fast        browser-free checks only (seconds)
#   tools/check.sh smoke       fast checks + the affected smoke scenarios
#   tools/check.sh regression  the affected regression scenarios only (the CI regression job)
# BASE=<ref> compares the branch with another base (default origin/main). SELECT_BASE=<ref> sets only the base
# tools/affected.py uses to pick scenarios (CI passes the pull request's base commit).
# Scenarios run on two runners while they move to Playwright Test (plans/playwright-test-migration/map.md): pytest-bdd,
# and Playwright Test for the feature files listed in playwright.config.js (needs npm ci once).
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-all}"; base="${BASE:-origin/main}"
[ "$mode" = full ] && { mode=all; FULL=1; }
export PYTHONDONTWRITEBYTECODE=1
step() { printf '\n== %s\n' "$1"; }

if [ "$mode" != regression ]; then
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

if [ -n "${FULL:-}" ]; then sel=ALL; pwsel="$(python3 tools/affected.py --playwright --all)"
else
  step "Scenarios affected by changes since ${SELECT_BASE:-$base}"
  sel="$(python3 tools/affected.py "${SELECT_BASE:-$base}" --why)"
  pwsel="$(python3 tools/affected.py "${SELECT_BASE:-$base}" --playwright)"
  echo "selected: $sel   (tools/check.sh full runs every scenario)"
  echo "Playwright Test: $(echo "$pwsel" | paste -sd ';' -)"
fi
if [ "$pwsel" != NONE ]; then
  [ -d node_modules/playwright-bdd ] || { echo 'check.sh: Playwright Test is not installed; run: npm ci' >&2; exit 1; }
  npx bddgen >/dev/null
fi
# pytest exits 5 when the selection holds no scenario of that kind, Playwright fails on an empty run unless told not to:
# nothing to run is a pass. @manual and @wip never reach Playwright (playwright.config.js leaves them out).
# Both runners always run, so a failure in one does not hide the other's results; the step fails at the end if either did.
scenarios() {
  local m="$1" pwgrep="$2" proj files failed='' rc
  if [ "$sel" = NONE ]; then echo 'pytest: no browser scenarios affected'
  else
    [ "$sel" = ALL ] || m="$1 and ($sel)"
    python3 -m pytest tests -m "$m" -n auto -p no:cacheprovider || { rc=$?; [ "$rc" -eq 5 ] || failed='pytest'; }
  fi
  if [ "$pwsel" = NONE ]; then echo 'Playwright Test: no scenarios affected'
  else
    while read -r proj files; do
      # shellcheck disable=SC2086  # files is a list of feature files (filters), split on purpose
      npx playwright test --project "$proj" "$pwgrep" @smoke --pass-with-no-tests $files || failed="${failed:+$failed, }Playwright Test ($proj)"
    done <<< "$pwsel"
  fi
  [ -z "$failed" ] || { printf '\ncheck.sh: scenarios failed in %s\n' "$failed" >&2; return 1; }
}
if [ "$mode" != regression ]; then
step 'Smoke scenarios';                 scenarios "smoke and not manual" --grep
fi
[ "$mode" = smoke ] && exit 0
step 'Regression scenarios';            scenarios "not smoke and not manual and not wip" --grep-invert
