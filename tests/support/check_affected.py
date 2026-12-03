#!/usr/bin/env python3
"""Checks tools/affected.py, which picks the browser scenarios a change can reach (tests/README.md, "Affected scenarios").

A wrong rule would quietly skip scenarios, so every kind of path is pinned here. Exit code 1 on any failure.
"""
import glob, os, sys
sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from affected import select, normalize, ALL

CASES = [
    # (changed paths, files changed only by the version bump, expected selection)
    (['README.md', 'games/dune/README.md', 'tools/parse.py', 'tests/support/check_repo.py', '.claude/hooks/x.sh'], (), 'NONE'),
    (['games/dune/game.js', 'games/dune/tests/steps_dune.py'], (), 'game_dune or shell'),
    (['games/doomsday-book/game.js', 'games/catalog.js'], (), 'game_doomsday_book or shell'),
    (['games/dune/game.js', 'index.html', 'sw.js'], ('index.html', 'sw.js'), 'game_dune or shell'),   # a game PR with its version bump
    (['games/dune/game.js', 'index.html'], (), ALL),                                                 # index.html really changed
    (['games/engine/shell.js'], (), 'f13'),
    (['js/games.js', 'games/dune/game.js'], (), 'f13'),
    (['tests/steps/games.py'], (), 'f13'),
    (['tests/features/05-book-page.feature'], (), 'f05'),
    (['tests/features/13-games.feature'], (), 'shell'),
    (['tests/steps/lists.py', 'tests/features/05-book-page.feature'], (), 'app or f05'),
    (['js/app.js'], (), ALL), (['css/app.css'], (), ALL), (['data.json'], (), ALL), (['sw.js'], (), ALL),
    (['tests/conftest.py'], (), ALL), (['tests/steps/common.py'], (), ALL), (['tools/affected.py'], (), ALL),
    (['some/new/thing.txt'], (), ALL),                                                               # unknown: run everything
    ([], (), 'NONE'),
]

fails = []
for paths, vo, want in CASES:
    got = select(paths, vo)
    if got != want: fails.append('%s -> %r, expected %r' % (paths, got, want))

# a bump alone must compare equal, a real change must not
html = '<link href="css/app.css?v=41"><meta name="app-version" content="41"><script src="js/app.js?v=41"></script>'
if normalize('index.html', html) != normalize('index.html', html.replace('41', '42')): fails.append('index.html: a version bump alone is seen as a change')
if normalize('index.html', html) == normalize('index.html', html.replace('app.js', 'main.js')): fails.append('index.html: a real change is hidden')
sw = "const VERSION = 'nova-v41';\nconst SHELL = ['./'];"
if normalize('sw.js', sw) != normalize('sw.js', sw.replace('41', '42')): fails.append('sw.js: a version bump alone is seen as a change')
if normalize('sw.js', sw) == normalize('sw.js', sw.replace("'./'", "'./', 'x.js'")): fails.append('sw.js: a precache change is hidden')

# every game package selects its own marker, the one tests/conftest.py gives its scenarios
for d in sorted(glob.glob(os.path.join(ROOT, 'games', '*', 'tests'))):
    slug = os.path.basename(os.path.dirname(d))
    want = 'game_%s or shell' % slug.replace('-', '_')
    if select(['games/%s/game.js' % slug]) != want: fails.append('game %s does not select %r' % (slug, want))

for f in fails: print('FAIL', f)
print('affected selection: %d cases, %s' % (len(CASES), 'FAILED' if fails else 'ok'))
sys.exit(1 if fails else 0)
