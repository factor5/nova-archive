#!/usr/bin/env python3
"""Which browser scenarios a branch's changes can affect, as a pytest -m expression.

    python3 tools/affected.py [BASE]          prints ALL, NONE or an expression such as "shell or game_dune"
    python3 tools/affected.py [BASE] --why    also explains each changed file on stderr

BASE defaults to origin/main. Changes are everything since the merge base, plus uncommitted and untracked files.
tools/check.sh uses this to run only the scenarios a change can reach; FULL=1 (and every push to main) runs them all.

Markers (set in tests/conftest.py): fNN one app feature file, app all of 01-12, shell 13-games, game_<slug> one game
(hyphens become underscores), f13 the shell plus every game. Unknown paths select ALL: when in doubt, run everything.
"""
import os, re, subprocess, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
ALL = 'ALL'
GAMES = 'f13'                       # the shell and every game
ALL_GAMES_PATHS = ('games/engine/', 'js/games.js', 'tests/steps/games.py')
EVERYTHING = ('tests/conftest.py', 'tests/test_features.py', 'tests/pytest.ini', 'tests/requirements.txt',
              'tests/steps/common.py', 'tests/steps/__init__.py', '.python-version', '.nvmrc', 'tools/affected.py')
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


def select(paths, version_only=()):
    """Combine the scopes of all changed paths into ALL, NONE or a -m expression. version_only: files whose only change is the version bump."""
    s = set()
    for p in paths:
        if p not in version_only: s |= scope(p)
    if ALL in s: return ALL
    if not s: return 'NONE'
    if GAMES in s: s = {x for x in s if x != 'shell' and not x.startswith('game_')}
    return ' or '.join(sorted(s))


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
    try: paths, vo = changed(base)
    except subprocess.CalledProcessError:
        print('affected: cannot compare with %s, selecting everything' % base, file=sys.stderr)
        print(ALL); return
    if '--why' in sys.argv:
        for p in paths:
            s = 'version bump only' if p in vo else (', '.join(sorted(scope(p))) or 'no scenarios')
            print('  %-50s %s' % (p, s), file=sys.stderr)
    print(select(paths, vo))


if __name__ == '__main__':
    main()
