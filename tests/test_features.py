"""Collects the BDD scenarios: tests/features/ plus each game's own games/<slug>/tests/.

Feature files already moved to Playwright Test (listed in playwright.config.js) are left out: each file runs on one runner.
"""
import glob, os, sys
from pytest_bdd import scenarios
_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.dirname(_HERE)
sys.path.insert(0, os.path.join(_ROOT, 'tools'))
from affected import playwright_features
_PORTED = {os.path.join(_ROOT, f) for fs in playwright_features().values() for f in fs}


# scenarios() puts the tests in the module that calls it, so it is called here at module level, never from a helper
for _folder in [os.path.join(_HERE, 'features')] + sorted(glob.glob(os.path.join(_ROOT, 'games', '*', 'tests'))):
    _files = sorted(glob.glob(os.path.join(_folder, '*.feature')))
    _left = [f for f in _files if f not in _PORTED]
    if _left == _files: scenarios(_folder)
    elif _left: scenarios(*_left)
