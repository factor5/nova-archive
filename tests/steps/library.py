"""Helpers and steps from 01-library-browsing.feature that unported features still use (01 itself runs on Playwright Test: library.js)."""
import json, os
from steps.common import step

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'data.json')))


def expand_all(env):
    """Click 'Show more' until every card/group is rendered."""
    for _ in range(40):
        m = env.page.locator('[data-act="more"]')
        if not m.count(): return
        m.first.click(); env.page.wait_for_timeout(60)


@step(r'nothing overflows the screen horizontally')
def _no_over(env): assert env.page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0
