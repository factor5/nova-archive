"""Helpers from 01-library-browsing.feature that unported features still use (01 itself runs on Playwright Test: library.js)."""
import json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(ROOT, 'data.json')))


def expand_all(env):
    """Click 'Show more' until every card/group is rendered."""
    for _ in range(40):
        m = env.page.locator('[data-act="more"]')
        if not m.count(): return
        m.first.click(); env.page.wait_for_timeout(60)
