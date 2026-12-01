#!/usr/bin/env python3
"""PreToolUse hook for Edit/Write: generated files are never edited by hand."""
import json, os, sys
GENERATED = {
    'data.json': 'edit tools/raw.txt (or the alias tables in tools/parse.py) and run python3 tools/parse.py',
    'games/catalog.js': "edit the game's games/<slug>/game.json and run python3 tools/bump.py",
}
inp = json.load(sys.stdin).get('tool_input') or {}
path = inp.get('file_path') or inp.get('notebook_path') or ''
root = os.environ.get('CLAUDE_PROJECT_DIR') or os.getcwd()
rel = os.path.relpath(os.path.abspath(path), root).replace(os.sep, '/') if path else ''
if rel in GENERATED:
    print('Blocked by .claude/hooks/guard_edit.py: %s is generated; %s.' % (rel, GENERATED[rel]), file=sys.stderr)
    sys.exit(2)
