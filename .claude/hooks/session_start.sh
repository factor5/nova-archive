#!/usr/bin/env bash
# SessionStart hook: start every session from the same state. What it prints is added to Claude's context.
cd "${CLAUDE_PROJECT_DIR:-$(dirname "$0")/../..}" || exit 0
# cloud sessions: make sure the pinned test stack is installed (a quick no-op when it already is)
if [ "${CLAUDE_CODE_REMOTE:-}" = true ]; then
  python3 -m pip install -q --disable-pip-version-check -r tests/requirements.txt >/dev/null 2>&1 \
    || echo 'warning: could not install tests/requirements.txt; run it by hand before testing.'
  # Playwright Test (package.json); the browser is already in /opt/pw-browsers
  npm ci --silent --no-audit --no-fund >/dev/null 2>&1 \
    || echo 'warning: npm ci failed; run it by hand before testing.'
fi
git fetch -q origin main 2>/dev/null || echo 'warning: git fetch origin main failed; origin/main may be stale.'
branch="$(git branch --show-current)"
echo "Repository state: branch '${branch:-detached}', $(git rev-list --count HEAD..origin/main 2>/dev/null || echo '?') commit(s) behind origin/main, $(git status --porcelain | wc -l) uncommitted file(s)."
echo 'Rules: CLAUDE.md. Each new task starts on a new branch from origin/main (skill /new-task). Verify with tools/check.sh.'
