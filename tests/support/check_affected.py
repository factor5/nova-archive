#!/usr/bin/env python3
"""Checks tools/affected.py, which picks the browser scenarios a change can reach (tests/README.md, "Affected scenarios").

A wrong rule would quietly skip scenarios, so every kind of path is pinned here. Exit code 1 on any failure.
"""
import glob, os, re, sys
sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from affected import normalize, scopes, playwright_runs, playwright_features, format_runs

# A made-up FEATURES list, so the rules are pinned whatever the real config holds: four app files, the shell, two games.
FEATURES = {'app': ['tests/features/01-library-browsing.feature', 'tests/features/05-book-page.feature', 'tests/features/08-themes.feature', 'tests/features/11-navigation-and-accessibility.feature'], 'shell': ['tests/features/13-games.feature'],
            'game-dune': ['games/dune/tests/dune.feature'], 'game-doomsday-book': ['games/doomsday-book/tests/doomsday-book.feature']}
EVERY = 'app\ngame-doomsday-book\ngame-dune\nshell'
GAMES = 'game-doomsday-book\ngame-dune\nshell'
CASES = [
    # (changed paths, files changed only by the version bump, expected runs: one line per project, "project [feature files]")
    (['README.md', 'games/dune/README.md', 'tools/parse.py', 'tests/support/check_repo.py', '.claude/hooks/x.sh', '.python-version'], (), 'NONE'),
    (['games/dune/game.js', 'games/dune/tests/steps.js'], (), 'game-dune'),
    (['games/doomsday-book/game.js', 'games/catalog.js'], (), 'app tests/features/01-library-browsing.feature tests/features/11-navigation-and-accessibility.feature\ngame-doomsday-book'),
    (['games/dune/game.js', 'index.html', 'sw.js'], ('index.html', 'sw.js'), 'game-dune'),   # a game PR with its version bump
    (['games/dune/game.js', 'index.html'], (), EVERY),                                                 # index.html really changed
    (['games/neuromancer/game.js'], (), 'NONE'),                                                       # a game with no project here
    (['games/catalog.js'], (), 'app tests/features/01-library-browsing.feature tests/features/11-navigation-and-accessibility.feature'),
    (['tests/fixtures/games/test-beta/game.js'], (), 'shell'), (['tests/fixtures/games/README.md'], (), 'NONE'),
    (['games/engine/shell.js'], (), GAMES), (['js/games.js', 'games/dune/game.js'], (), 'app tests/features/11-navigation-and-accessibility.feature\n' + GAMES), (['tests/steps/games.js'], (), GAMES),
    (['tests/features/08-themes.feature'], (), 'app tests/features/08-themes.feature'),
    (['tests/features/13-games.feature'], (), 'shell'),
    (['tests/features/02-reading-status.feature'], (), 'NONE'),                                         # not in this made-up list
    (['tests/steps/sync.js', 'tests/features/05-book-page.feature'], (), 'app'),
    (['tests/steps/themes.js'], (), 'app'), (['tests/fixtures/facts.json'], (), 'app'), (['tests/support/mocks/openlibrary.json'], (), 'app'),
    (['js/app.js'], (), EVERY), (['css/app.css'], (), EVERY), (['data.json'], (), EVERY), (['sw.js'], (), EVERY),
    (['tests/steps/common.js'], (), EVERY),                                                            # every project loads it
    (['tools/affected.py'], (), EVERY), (['package.json'], (), EVERY), (['package-lock.json'], (), EVERY), (['.nvmrc'], (), EVERY),
    (['playwright.config.js'], (), EVERY), (['tests/fixtures.js'], (), EVERY), (['tests/support/serve.mjs'], (), EVERY),
    (['some/new/thing.txt'], (), EVERY),                                                               # unknown: run everything
    ([], (), 'NONE'),
]

fails = []
for paths, vo, want in CASES:
    got = format_runs(playwright_runs(scopes(paths, vo), FEATURES))
    if got != want: fails.append('%s -> %r, expected %r' % (paths, got, want))

# FEATURES is read from playwright.config.js: every listed file exists, and every feature file in the repository is listed
# exactly once, under the right project (a file left out would never run)
real = playwright_features()
listed = [f for fs in real.values() for f in fs]
for proj, files in real.items():
    for f in files:
        if not os.path.exists(os.path.join(ROOT, f)): fails.append('playwright.config.js: %s lists a missing file %s' % (proj, f))
on_disk = sorted(os.path.relpath(f, ROOT).replace(os.sep, '/') for f in
                 glob.glob(os.path.join(ROOT, 'tests', 'features', '*.feature')) + glob.glob(os.path.join(ROOT, 'games', '*', 'tests', '*.feature')))
for f in on_disk:
    if listed.count(f) != 1: fails.append('playwright.config.js: %s is listed %d times in FEATURES, expected once' % (f, listed.count(f)))
    m = re.match(r'games/([^/]+)/', f)
    want = 'game-' + m.group(1) if m else ('shell' if f.endswith('/13-games.feature') else 'app')
    if f in real.get(want, []) or listed.count(f) != 1: continue
    fails.append('playwright.config.js: %s belongs in the project %s' % (f, want))
if format_runs([('app', ['tests/features/08-themes.feature']), ('game-dune', [])], as_json=True) != '["app", "game-dune"]':
    fails.append('format_runs --json does not list the project names')
if format_runs([], as_json=True) != '[]': fails.append('format_runs --json of no runs is not an empty list')
cfg = "const FEATURES = {\n  app: ['tests/features/08-themes.feature'],\n  'game-dune': ['games/dune/tests/dune.feature'],\n};"
if playwright_features(cfg) != {'app': ['tests/features/08-themes.feature'], 'game-dune': ['games/dune/tests/dune.feature']}:
    fails.append('playwright_features does not read a FEATURES block: %r' % playwright_features(cfg))

# a bump alone must compare equal, a real change must not
html = '<link href="css/app.css?v=41"><meta name="app-version" content="41"><script src="js/app.js?v=41"></script>'
if normalize('index.html', html) != normalize('index.html', html.replace('41', '42')): fails.append('index.html: a version bump alone is seen as a change')
if normalize('index.html', html) == normalize('index.html', html.replace('app.js', 'main.js')): fails.append('index.html: a real change is hidden')
sw = "const VERSION = 'nova-v41';\nconst SHELL = ['./'];"
if normalize('sw.js', sw) != normalize('sw.js', sw.replace('41', '42')): fails.append('sw.js: a version bump alone is seen as a change')
if normalize('sw.js', sw) == normalize('sw.js', sw.replace("'./'", "'./', 'x.js'")): fails.append('sw.js: a precache change is hidden')

for f in fails: print('FAIL', f)
print('affected selection: %d cases, %s' % (len(CASES), 'FAILED' if fails else 'ok'))
sys.exit(1 if fails else 0)
