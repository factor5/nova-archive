---
name: new-task
description: Start any new task in nova-archive on a fresh branch from origin/main. Use at the start of every task that will change files, before the first edit.
---

1. `git status --porcelain`. If there are uncommitted changes that are not yours, stop and ask the author.
2. `git fetch origin main`.
3. Pick a short, descriptive kebab-case branch name for the task (`dune-storm-waves`, `games-worm-speed`, `agent-conventions`). Never reuse a branch that already had a PR merged; never reuse the session's fixed `ccr-…` branch.
4. `git switch -c <name> origin/main`.
5. Read the README for the area you will touch (see CLAUDE.md), then start.
