---
name: prototype
description: Build a throwaway prototype to answer a design question. Use when the author wants to sanity-check whether a state model or logic feels right, or explore what a UI should look like.
---

# Prototype

A prototype is **throwaway code that answers a question**. The question decides the shape.

## Pick a branch

Identify which question is being answered, using the author's prompt, the surrounding code, or by asking if the author is around:

- **"Does this logic / state model feel right?"** → read [LOGIC.md](LOGIC.md).
- **"What should this look like?"** → read [UI.md](UI.md).

The two branches produce very different artifacts, so getting this wrong wastes the whole prototype. If the question is genuinely ambiguous and the author isn't reachable, default to whichever branch better matches the surrounding code (a backend module → logic; a page or component → UI) and state the assumption at the top of the prototype.

## Rules that apply to both

1. **Throwaway from day one, and clearly marked as such.** Locate the prototype code close to where it will actually be used (next to the module or page it's prototyping for) so context is obvious, but name it so a casual reader can see it's a prototype, not production. For throwaway UI routes, obey whatever routing convention the project already uses; don't invent a new top-level structure.
2. **Trivial to run.** A UI prototype on a real page runs with `python3 -m http.server 8000` from the repo root, opened at `?variant=A`. A logic demo is a single HTML file the author opens on the phone. Either way, no thinking required to start it.
3. **No persistence by default.** State lives in memory. Persistence is the thing the prototype is _checking_, not something it should depend on. If the question explicitly involves a database, hit a scratch DB or a local file with a clear "PROTOTYPE, wipe me" name.
4. **Skip the polish.** No tests, no error handling beyond what makes the prototype _runnable_, no abstractions. The point is to learn something fast.
5. **Surface the state.** After every action (logic) or on every variant switch (UI), print or render the full relevant state so the author can see what changed.
6. **Capture it when done.** Fold any validated decision into the real code, then capture the prototype itself as a **primary source**: commit it to a throwaway branch, out of main, and leave a context pointer to that branch in the wayfinder ticket or the game README. Capture the answer too (the verdict and the question it settled, in the author's words) there. The main branch keeps only the validated decision.

## In this repo

- **The author reviews on a phone**, and GitHub Pages serves only `main`, so a prototype on a branch can't be opened there. Hand it over as **one self-contained HTML file** that works at phone size (390 x 844) with touch: send it with SendUserFile (`display: render`), or publish it as a private Artifact when that tool is available. For a UI question, also send phone-size screenshots of each variant (Playwright, `deviceScaleFactor: 2`).
- **Throwaway branch:** `prototype/<name>`, pushed, never merged and never given a PR. Nothing from it reaches `main` except the validated decision, rebuilt properly with `/implement`.
- **Never committed to `main`:** a prototype is not a beta game. A rough playable build in `beta` is the real first build, and comes after `/grill-me`.
- You can't judge feel: the prototype answers the question only when the author has tried it.
