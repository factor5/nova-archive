#!/usr/bin/env python3
"""Which browser scenarios a branch's changes can affect.

    python3 tools/affected.py [BASE]                    prints ALL, NONE or a pytest -m expression such as "shell or game_dune"
    python3 tools/affected.py [BASE] --why              also explains each changed file on stderr
    python3 tools/affected.py [BASE] --playwright       prints the Playwright Test runs instead: NONE, or one line per project,
                                                        "<project> [feature files...]" (no files: the whole project)
    python3 tools/affected.py --playwright --all        every Playwright project (what FULL=1 runs)

BASE defaults to origin/main. Changes are everything since the merge base, plus uncommitted and untracked files.
tools/check.sh uses this to run only the scenarios a change can reach; FULL=1 (and every push to main) runs them all.

Markers (set in tests/conftest.py): fNN one app feature file, app all of 01-12, shell 13-games, game_<slug> one game
(hyphens become underscores), f13 the shell plus every game. Unknown paths select ALL: when in doubt, run everything.
While the scenarios move to Playwright Test (plans/playwright-test-migration/map.md), the feature files listed in
playwright.config.js run there, in the projects app, shell and game-<slug>, and the same markers pick those projects.
"""
import os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ALL = 'ALL'
GAMES = 'f13'                       # the shell and every game
ALL_GAMES_PATHS = ('games/engine/', 'js/games.js', 'tests/steps/games.py', 'tests/steps/games.js')
EVERYTHING = ('tests/conftest.py', 'tests/test_features.py', 'tests/pytest.ini', 'tests/requirements.txt',
              'tests/steps/common.py', 'tests/steps/__init__.py', '.python-version', '.nvmrc', 'tools/affected.py',
              'package.json', 'package-lock.json', 'playwright.config.js', 'tests/fixtures.js', 'tests/support/serve.mjs')
NO_BROWSER = ('tools/', 'tests/support/check_', 'tests/support/gen_facts.py', '.claude/', '.github/', '.gitignore')
VERSION_FILES = {'index.html', 'sw.js'}


def marker(slug): return 'game_' + slug.replace('-', '_')


def scope(path):
    """The scopes one changed path can affect: a set of markers, {ALL}, or an empty set."""
    if path.endswith('.md'): return set()                                   # docs
    if path in EVERYTHING: return {ALL}
    if path.startswith(NO_BROWSER): return set()                            # covered by the fast checks
    if path.startswith(ALL_GAMES_PATHS): return {GAMES}
    if path == 'games/catalog.js': return {'shell'}                         # the game whose game.json changed is added by its own path
    m = re.match(r'games/([^/]+)/', path)
    if m: return {'shell', marker(m.group(1))}                              # the shell scenarios launch real games, so they run too
    m = re.match(r'tests/features/(\d\d)-[^/]+\.feature$', path)
    if m: return {'shell'} if m.group(1) == '13' else {'f' + m.group(1)}
    if path.startswith(('tests/steps/', 'tests/fixtures/', 'tests/support/')): return {'app'}
    return {ALL}                                                            # app code, data, icons, sw.js, anything new


def scopes(paths, version_only=()):
    """The union of the scopes of all changed paths; {ALL} when anything selects everything. version_only: files whose only change is the version bump."""
    s = set()
    for p in paths:
        if p not in version_only: s |= scope(p)
    return {ALL} if ALL in s else s


def select(paths, version_only=()):
    """Combine the scopes of all changed paths into ALL, NONE or a -m expression."""
    s = scopes(paths, version_only)
    if ALL in s: return ALL
    if not s: return 'NONE'
    if GAMES in s: s = {x for x in s if x != 'shell' and not x.startswith('game_')}
    return ' or '.join(sorted(s))


def playwright_features(config=None):
    """The feature files each Playwright project runs, read from PORTED in playwright.config.js: {project: [paths]}."""
    text = config if config is not None else open(os.path.join(ROOT, 'playwright.config.js'), encoding='utf-8').read()
    m = re.search(r'const PORTED = \{(.*?)\n\};', text, re.S)
    if not m: return {}
    return {k.strip("'"): re.findall(r"'([^']+\.feature)'", v) for k, v in re.findall(r"('[^']+'|[\w-]+):\s*\[([^\]]*)\]", m.group(1))}


def playwright_runs(s, ported):
    """The Playwright runs for a set of scopes: [(project, feature files)], where no files means the whole project."""
    runs = []
    for proj, files in sorted(ported.items()):
        if ALL in s: runs.append((proj, [])); continue
        if proj == 'app': whole, picked = 'app' in s, [f for f in files if re.search(r'/(\d\d)-', f) and 'f' + re.search(r'/(\d\d)-', f).group(1) in s]
        elif proj == 'shell': whole, picked = bool(s & {'shell', GAMES}), []
        else: whole, picked = bool(s & {marker(proj[len('game-'):]), GAMES}), []
        if whole: runs.append((proj, []))
        elif picked: runs.append((proj, picked))
    return runs


def format_runs(runs):
    return '\n'.join(' '.join([p] + f) for p, f in runs) if runs else 'NONE'


def normalize(path, text):
    """Blank out the numbers tools/bump.py changes, so a bump alone compares equal."""
    if path == 'index.html':
        text = re.sub(r'\?v=\d+', '?v=N', text)
        return re.sub(r'(<meta name="app-version" content=")\d+', r'\1N', text)
    return re.sub(r"VERSION = 'nova-v\d+'", "VERSION = 'nova-vN'", text)


def git(*a):
    return subprocess.run(('git',) + a, cwd=ROOT, capture_output=True, text=True, check=True).stdout


def changed(base):
    mb = git('merge-base', base, 'HEAD').strip()
    paths = set(git('diff', '--name-only', mb).split()) | set(git('ls-files', '--others', '--exclude-standard').split())
    version_only = set()
    for p in VERSION_FILES & paths:
        try: old = git('show', '%s:%s' % (mb, p))
        except subprocess.CalledProcessError: continue
        if os.path.exists(os.path.join(ROOT, p)) and normalize(p, old) == normalize(p, open(os.path.join(ROOT, p)).read()):
            version_only.add(p)
    return sorted(paths), version_only


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    base = args[0] if args else 'origin/main'
    pw = '--playwright' in sys.argv
    if '--all' in sys.argv:
        print(format_runs(playwright_runs({ALL}, playwright_features())) if pw else ALL); return
    try: paths, vo = changed(base)
    except subprocess.CalledProcessError:
        print('affected: cannot compare with %s, selecting everything' % base, file=sys.stderr)
        paths, vo = ['?'], set()
    if '--why' in sys.argv:
        for p in paths:
            s = 'version bump only' if p in vo else (', '.join(sorted(scope(p))) or 'no scenarios')
            print('  %-50s %s' % (p, s), file=sys.stderr)
    print(format_runs(playwright_runs(scopes(paths, vo), playwright_features())) if pw else select(paths, vo))


if __name__ == '__main__':
    main()
