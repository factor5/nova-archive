---
name: tdd
description: Test-driven development with nova-archive's Gherkin scenarios (pytest-bdd + Playwright). Use when building a feature or fixing a bug test-first, when the author mentions "red-green-refactor", or when /implement reaches a seam worth a test.
---

# Test-Driven Development

TDD is the red → green loop. This skill is the reference that makes that loop produce tests worth keeping: what a good test is, where tests go, the anti-patterns, and the rules of the loop. Every section applies on every cycle: consult them before and during the loop, not after.

When exploring the codebase, read `GLOSSARY.md` (if it exists) so test names and interface vocabulary match the project's domain language, and respect ADRs in the area you're touching.

## What a good test is

Tests verify behavior through public interfaces, not implementation details. Code can change entirely; tests shouldn't. A good test reads like a specification: "user can checkout with valid cart" tells you exactly what capability exists, and it survives refactors because it doesn't care about internal structure.

See [tests.md](tests.md) for examples and [mocking.md](mocking.md) for mocking guidelines.

## Seams: where tests go

A **seam** is the public boundary you test at: the interface where you observe behavior without reaching inside. Tests live at seams, never against internals.

**Test only at pre-agreed seams.** Before writing any test, write down the seams under test and confirm them with the author. No test is written at an unconfirmed seam. You can't test everything, so agreeing the seams up front is how testing effort lands on the critical paths and complex logic instead of every edge case.

Ask: "What's the public interface, and which seams should we test?" Give each proposed seam a one-line note on what it catches and what it misses.

When the shape of that interface is itself in question (how deep the module is, where the seam belongs, what the interface should expose), call the Skill tool with "codebase-design" for the vocabulary. It is the shared source of the module, interface, depth, seam, adapter, leverage and locality terms, and it is a reference to consult, not a session to run.

## Anti-patterns

- **Implementation-coupled**: mocks internal collaborators, tests private methods, or verifies through a side channel (querying the database instead of using the interface). The tell: the test breaks when you refactor but behavior hasn't changed.
- **Tautological**: the assertion recomputes the expected value the way the code does (`expect(add(a, b)).toBe(a + b)`, a snapshot derived by hand the same way, a constant asserted equal to itself), so it passes by construction and can never disagree with the code. Expected values must come from an independent source of truth: a known-good literal, a worked example, the spec.
- **Mock drift**: a boundary mock returns, raises or writes something the real dependency never would, so the test passes against behaviour that doesn't exist. Take the mock's behaviour from an independent source of truth too: a recorded response, the dependency's docs or types, a contract test.
- **Horizontal slicing**: writing all tests first, then all implementation. Bulk tests verify _imagined_ behavior: you test the _shape_ of things rather than user-facing behavior, the tests go insensitive to real changes, and you commit to test structure before understanding the implementation. Work in **vertical slices** instead: one test → one implementation → repeat, each test a **tracer bullet** that responds to what the last cycle taught you.

## Rules of the loop

- **Red before green.** Write the failing test first, then only enough code to pass it. Don't anticipate future tests or add speculative features.
- **One slice at a time.** One seam, one test, one minimal implementation per cycle.
- **Refactoring is not part of the loop.** It belongs to the review stage (see the `review-two-axis` skill), not the red → green implementation cycle.

## In this repo

The overrides below win over anything above (CLAUDE.md "Tests", `tests/README.md`, `games/README.md` 9.1).

- **A test is a Gherkin scenario.** App scenarios live in `tests/features/NN-<area>.feature` with steps in `tests/steps/`; a game's live in `games/<slug>/tests/<slug>.feature` with steps in `steps.js` (or `steps_<slug>.py` for a game still on pytest-bdd). A feature file listed in `playwright.config.js` (`PORTED`) runs on Playwright Test with JavaScript steps in `tests/steps/*.js` and, for a game, its `tests/steps.js`; the others still run on pytest-bdd with Python steps (`tests/README.md`, "Automated runner"). Reuse existing step wording before adding a step. Each scenario gets a new `@AREA-NN` id: unique across all files, never reused, retired ids stay retired.
- **The seams that exist:** the app through its test hooks (`data-testid` selectors, `tests/README.md` "Test hooks"); a game through `window.__gameState()` for what it shows and `window.__gameTest = {seed, speed}` for time and randomness. Don't reach into a game's internals past those.
- **What earns a test:** wiring and logic that could break silently (the run ends, the score is kept, a control moves the player). **Never tuning values** (speeds, ranges, curves, durations): they change after every playtest and the author's playtests check them.
- **No fixed waits.** Wait for a condition (`expect(...)`, `expect.poll`, `page.wait_for_function`, a game state), never `wait_for_timeout`, `waitForTimeout` or `time.sleep`; `check_waits.py` only lets their count go down.
- **Boundaries are already mocked:** Firebase and Open Library by the files in `tests/support/mocks/`, the clock by the "browser clock" step, randomness by the seed. Don't add other mocks.
- **The loop:** red is `python -m pytest tests -k "<ID>"` (or, for a ported feature, `npx bddgen && npx playwright test --grep @<ID>`) failing for the right reason; green is the same command passing; then the affected set with `tools/check.sh` at the end. A behaviour change updates its existing scenario in the same PR rather than adding a near-duplicate.

The TypeScript examples in [tests.md](tests.md) and [mocking.md](mocking.md) show the principles; translate them into scenarios and steps here.
