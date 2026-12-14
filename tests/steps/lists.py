"""Helpers and steps from 04-reading-lists.feature that unported features still use (04 itself runs on Playwright Test: lists.js)."""
import time
from playwright.sync_api import expect
from steps.common import step, bid, wait_ready


def add_list(env, name, titles):
    """Create a list straight in the saved data and reload."""
    cur = env.page.evaluate("JSON.parse(localStorage.getItem('nova-archive-v1')||'{}')")
    lists = cur.get('lists', [])
    lists.append({'id': 'seed%d' % (len(lists) + 1), 'name': name, 'books': [bid(t) for t in titles]})
    cur.update({'v': 2, 'lists': lists, 'updatedAt': int(time.time() * 1000)})
    env.page.evaluate("o=>localStorage.setItem('nova-archive-v1', JSON.stringify(o))", cur)
    env.page.reload(); wait_ready(env)


@step(r'the book page for "(?P<t>[^"]+)" is shown')
def _bp_shown(env, t):
    expect(env.page.locator('.bpage')).to_be_visible(); expect(env.page.locator('.bpage h2').first).to_contain_text(t)
