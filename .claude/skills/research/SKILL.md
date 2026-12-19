---
name: research
description: Investigate a question against high-trust primary sources and capture the findings as a Markdown file in the repo. Use when the author wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
---

Spin up a **background agent** to do the research, so you keep working while it reads. Start it with a fresh context window.

Its job:

1. Investigate the question against **primary sources** (official docs, source code, specs, first-party APIs), not a secondary write-up of them. Follow every claim back to the source that owns it.
2. Write the findings to a single Markdown file, citing each claim's source.
3. Save it where the repo already keeps such notes: for a wayfinder ticket, the ticket's answer comment if short, else `research/<slug>.md` on a pushed, never-merged `research/<slug>` branch from `origin/main`, linked from the answer (`.claude/skills/wayfinder/SKILL.md`, Research); otherwise the README of the area it serves (a short dated section) or a file next to it; say where.
4. For a game's book: use the book's public plot (`games/README.md` 5.1) and stay within the copyright stance in 5.2: summarise in your own words, never copy passages.
5. This environment allows only some hosts. If a primary source is blocked, say so in the findings and name it; never fall back to an unsourced claim.

When it finishes, commit the file as `docs: <area or effort> research: <question in a few words>` on the task branch.
