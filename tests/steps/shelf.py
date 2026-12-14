"""Helpers from 02-reading-status and 03-ratings-and-notes that unported features still use
(02 and 03 themselves run on Playwright Test: shelf.js)."""
import time
from steps.common import bid, wait_ready


def seed(env, read=(), reading=None, meta=None, lists=None, reload=True):
    """Put state straight into the saved data (fast and deterministic), then reload."""
    cur = env.page.evaluate("JSON.parse(localStorage.getItem('nova-archive-v1')||'{}')")
    cur.setdefault('v', 2); cur['updatedAt'] = int(time.time() * 1000)
    cur['read'] = sorted(set(cur.get('read', [])) | {bid(t) for t in read})
    cur['reading'] = {**cur.get('reading', {}), **{bid(k): v for k, v in (reading or {}).items()}}
    m = cur.get('meta', {})
    for k, v in (meta or {}).items(): m.setdefault(bid(k), {}).update(v)
    cur['meta'] = m; cur.setdefault('lists', []); cur.setdefault('custom', [])
    env.page.evaluate("o=>localStorage.setItem('nova-archive-v1', JSON.stringify(o))", cur)
    if reload: env.page.reload(); wait_ready(env)
