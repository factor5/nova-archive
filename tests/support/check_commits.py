#!/usr/bin/env python3
"""Commit hygiene for a branch: linear history and the repository's subject style.

Usage: python3 tests/support/check_commits.py [BASE]   (BASE defaults to origin/main)

Checks every commit in BASE..HEAD:
- no merge commits (main is linear; PRs merge by rebase),
- no fixup!/squash!/WIP commits left over,
- the subject starts with a capital letter or a lower-case area prefix (docs:, tests:, ci:),
  as in "Spice Run: level 8 storm waves", "docs: Spice Run playtest log row", "Bump app version to 47 (...)".
Exit 1 on failure.
"""
import os, re, subprocess, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
base = sys.argv[1] if len(sys.argv) > 1 else 'origin/main'
out = subprocess.run(['git', '-C', R, 'log', '--format=%h%x00%p%x00%s', '%s..HEAD' % base], capture_output=True, text=True)
if out.returncode:
    sys.exit('check_commits: base %r not found; run: git fetch origin main' % base)
bad = []
for line in out.stdout.splitlines():
    sha, parents, subj = line.split('\0')
    if len(parents.split()) > 1: bad.append('%s is a merge commit: rebase onto %s instead' % (sha, base))
    if re.match(r'(fixup!|squash!|amend!|wip\b)', subj, re.I): bad.append('%s %r: squash it before pushing' % (sha, subj))
    elif not re.match(r'([A-Z0-9]|(docs|tests|ci): \S)', subj): bad.append('%s %r: start with a capital letter or docs:/tests:/ci:' % (sha, subj))
for b in bad: print('check_commits: ' + b)
sys.exit(1 if bad else 0)
