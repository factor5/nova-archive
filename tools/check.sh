#!/usr/bin/env bash
# The one way to verify a change. CI, the agent Stop hook and people all run this.
#   tools/check.sh          everything: fast checks, then smoke and regression scenarios
#   tools/check.sh fast     browser-free checks only (seconds)
#   tools/check.sh smoke    fast checks + smoke scenarios
# BASE=<ref> compares the branch with another base (default origin/main).
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:-all}"; base="${BASE:-origin/main}"
export PYTHONDONTWRITEBYTECODE=1
step() { printf '\n== %s\n' "$1"; }

step 'Facts match the data';            python3 tests/support/gen_facts.py --check
step 'Repository checks';               python3 tests/support/check_repo.py
step 'No new fixed waits in tests';     python3 tests/support/check_waits.py
if git rev-parse -q --verify "$base" >/dev/null; then
  step "Version bump against $base";    python3 tests/support/check_bump.py "$base"
  step "Commits since $base";           python3 tests/support/check_commits.py "$base"
else
  echo "warning: $base not found, skipping bump and commit checks (git fetch origin main)" >&2
fi
[ "$mode" = fast ] && exit 0

step 'Smoke scenarios';                 python3 -m pytest tests -m "smoke and not manual" -n auto -p no:cacheprovider
[ "$mode" = smoke ] && exit 0
step 'Regression scenarios';            python3 -m pytest tests -m "not smoke and not manual and not wip" -n auto -p no:cacheprovider
