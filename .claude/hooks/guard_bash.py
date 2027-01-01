#!/usr/bin/env python3
"""PreToolUse hook for Bash: enforce the git rules in CLAUDE.md before a command runs.

Blocks (exit 2, reason on stderr, which Claude sees):
- pushes to main, remote branch deletions, and force pushes, except --force-with-lease to the branch you are on,
- commits made while on main,
- merges that would create a merge commit (main is linear, PRs merge by rebase).
"""
import json, re, shlex, subprocess, sys

def block(why):
    print('Blocked by .claude/hooks/guard_bash.py: ' + why + ' See CLAUDE.md, "Git and pull requests".', file=sys.stderr)
    sys.exit(2)

cmd = (json.load(sys.stdin).get('tool_input') or {}).get('command', '')
branch = subprocess.run(['git', 'branch', '--show-current'], capture_output=True, text=True).stdout.strip()

# split on shell separators, then look at each git invocation on its own
for part in re.split(r'&&|\|\||;|\||\n', cmd):
    try: words = shlex.split(part)
    except ValueError: words = part.split()
    while words and ('=' in words[0] or words[0] in ('sudo', 'env', 'command', 'time')): words = words[1:]
    if len(words) < 2 or words[0] != 'git': continue
    i = 1
    while i < len(words) and words[i].startswith('-'):   # git -C dir, git -c k=v
        i += 2 if words[i] in ('-C', '-c') else 1
    if i >= len(words): continue
    sub, args = words[i], words[i + 1:]
    if sub == 'push':
        refs = [a for a in args if not a.startswith('-')][1:]
        if any(a in ('--force', '--mirror', '--delete', '--prune', '--all', '--branches') or re.match(r'-[a-zA-Z]*[fd]', a) for a in args) \
           or any(r.startswith(('+', ':')) for r in refs):
            block('no plain force pushes or remote branch deletions; after a rebase use git push --force-with-lease origin <your branch>.')
        # the branch is named in full: HEAD could be another branch by the time a longer command gets here
        if any(a.startswith('--force-with-lease') for a in args) and (branch in ('', 'main') or refs != [branch]):
            block('--force-with-lease only to the task branch you are on, by its name, in a command of its own: git push --force-with-lease origin <your branch>.')
        if any(r.split(':')[-1] in ('main', 'refs/heads/main') for r in refs) or (not refs and branch == 'main'):
            block('never push to main; push a new branch and open a pull request.')
    elif sub == 'commit' and branch == 'main':
        block('do not commit on main; start a new branch from origin/main first (git switch -c <name> origin/main).')
    elif sub == 'merge' and not any(a in ('--ff-only', '--abort', '--continue', '--quit') for a in args):
        block('no merge commits; use git rebase origin/main, or git merge --ff-only.')
    elif sub == 'pull' and not any(a in ('--ff-only', '--rebase', '-r') for a in args):
        block('git pull may create a merge commit; use git pull --ff-only or git pull --rebase.')
sys.exit(0)
