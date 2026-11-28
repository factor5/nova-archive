"""Collects the BDD scenarios: tests/features/ plus each game's own games/<slug>/tests/."""
import glob, os
from pytest_bdd import scenarios
scenarios('features')
for _d in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'games', '*', 'tests'))):
    scenarios(os.path.abspath(_d))
