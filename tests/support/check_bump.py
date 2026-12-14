#!/usr/bin/env python3
"""A branch that changes what the app serves must raise the app version (tools/bump.py).

Usage: python3 tests/support/check_bump.py [BASE]      (BASE defaults to origin/main)

Compares the working tree (committed, staged, unstaged and untracked files) with the merge base
of BASE. If any served file changed, VERSION in sw.js must be higher than at the merge base.
Docs (*.md), tests, tools, CI and agent config never need a bump. Exit 1 on failure.
"""
import os, re, subprocess, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
def git(*a): return subprocess.run(['git', '-C', R] + list(a), capture_output=True, text=True)

base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
mb = git('merge-base', base, 'HEAD')
if mb.returncode:
    sys.exit('check_bump: base %r not found; run: git fetch origin main' % base)
mb = mb.stdout.strip()
changed = set(git('diff', '--name-only', mb).stdout.split()) | set(git('ls-files', '--others', '--exclude-standard').stdout.split())

NO_BUMP = re.compile(r'(^|/)[^/]*\.md$|^(tests|tools|\.github|\.claude|import)/|^games/[^/]+/tests/|^\.[^/]+$|^LICENSE$|^package(-lock)?\.json$|^playwright\.config\.js$')
served = sorted(f for f in changed if not NO_BUMP.search(f))
# sw.js alone changing its VERSION is the bump itself, not a change that needs one
VER = re.compile(r"VERSION = 'nova-v(\d+)'")
def version(src): return int(VER.search(src).group(1))
old = version(git('show', '%s:sw.js' % mb).stdout)
new = version(open(os.path.join(R, 'sw.js')).read())
if served and new <= old:
    print('check_bump: these served files changed but the app version is still %d:' % new)
    for f in served: print('  ' + f)
    sys.exit('Run python3 tools/bump.py (once per pull request) and commit the result.')
print('check_bump: ok (%d served file(s) changed, version %d -> %d)' % (len(served), old, new))
