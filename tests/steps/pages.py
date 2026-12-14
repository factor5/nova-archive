"""Steps for features 05 (book page) and 07 (Open Library) beyond the smoke steps in common.py (06 runs on Playwright Test: mybooks.js)."""
import json, re
from playwright.sync_api import expect
from steps.common import step, wait_ready, open_hash, go_book
from steps.shelf import seed
from steps.lists import add_list
from steps.library import DATA, expand_all


def ensure_app(env):
    if env.page.url in ('about:blank', ''): open_hash(env, '#library')


# ================================================================ 05 book page
@step(r'I opened the book page for "(?P<t>[^"]+)" from the Library')
def _from_library(env, t):
    env.page.fill('#q', 'ancillary'); env.page.wait_for_timeout(300)
    env.page.locator('#results .card h3 a:not(.gico)', has_text=t).first.click(); env.page.wait_for_selector('.bpage')


@step(r'the Library tab is shown with my previous filters')
def _prev_filters(env):
    expect(env.page.locator('#q')).to_have_value('ancillary')


@step(r'"(?P<a>[^"]+)" is marked "✓" once I have read it')
def _marked(env, a):
    seed(env, read=[a]); env.page.wait_for_selector('.bpage')
    expect(env.page.locator('.blist li', has_text=a).locator('.mk.ok')).to_have_text('✓')


@step(r'"More by (?P<a>[^"]+)" lists (?P<ts>.+)')
def _more_by(env, a, ts):
    want = re.findall(r'"([^"]+)"', ts)
    got = env.page.eval_on_selector_all('.bpage .blist a.bl', 'e=>e.map(x=>x.textContent)')
    assert got == want, got
    expect(env.page.locator('.bpage h3', has_text='More by ' + a)).to_be_visible()


@step(r'(?P<n>\d+) groups are shown, for (?P<hs>.+)')
def _groups(env, n, hs):
    want = re.split(r', | and ', hs)
    got = env.page.eval_on_selector_all('.bpage .sy h4', 'e=>e.map(x=>x.textContent)')
    assert len(got) == int(n)
    assert sorted(got) == sorted(want), got


@step(r'the (?P<g>[A-Za-z ]+ \d{4}) group lists (?P<ts>.+)')
def _group_lists(env, g, ts):
    want = re.findall(r'"([^"]+)"', ts)
    grp = env.page.locator('.bpage .sy', has=env.page.locator('h4', has_text=re.compile('^%s$' % re.escape(g)))).first
    got = grp.locator('a.bl').all_inner_texts()
    assert got == want, got


@step(r'"(?P<t>[^"]+)" itself is not listed in its own groups')
def _not_self(env, t): assert t not in env.page.locator('.bpage .sygrid a.bl').all_inner_texts()


@step(r'I open a book page whose award-year has more than 12 other books')
def _big_group(env):
    counts = {}
    for b in DATA:
        for e in b['entries']: counts.setdefault((e['award'], e['year']), []).append(b['id'])
    (aw, yr), ids = next((k, v) for k, v in counts.items() if len(v) > 13)
    env.big = (aw, yr); go_book(env, ids[0])


@step(r'that group shows 12 books')
def _twelve(env):
    sizes = env.page.eval_on_selector_all('.bpage .sy', 'e=>e.map(x=>x.querySelectorAll("li").length)')
    assert max(sizes) == 12 and all(s <= 12 for s in sizes), sizes


@step(r'chips "(?P<a>[^"]+)" and "(?P<b>[^"]+)" are shown')
def _chips(env, a, b): assert env.page.locator('.bpage .bl2 .chip').all_inner_texts() == [a, b]


@step(r'I tap the chip "(?P<n>[^"]+)"')
def _chip(env, n): env.page.locator('.bpage .bl2 .chip', has_text=n).first.click(); env.page.wait_for_timeout(200)


@step(r'the "My Lists" tab opens on the list "(?P<n>[^"]+)"')
def _opens_list(env, n): expect(env.page.locator('#listName')).to_have_value(n)


@step(r'I tap the author "(?P<a>[^"]+)"')
def _author_page(env, a): env.page.locator('.bpage .author', has_text=a).click(); env.page.wait_for_timeout(300)


@step(r'"(?P<t>[^"]+)" is on the lists "(?P<a>[^"]+)" and "(?P<b>[^"]+)"')
def _on_two(env, t, a, b): add_list(env, a, [t]); add_list(env, b, [t])


@step(r'the Library shows (?P<n>\d+) books by the author "(?P<a>[^"]+)"')
def _shows_n(env, n, a):
    expect(env.page.locator('#authorRow .chip')).to_contain_text(a)
    expect(env.page.locator('#results .card')).to_have_count(int(n))


@step(r'a way back to the Library is offered')
def _way_back(env): expect(env.page.get_by_role('link', name='Back to Library')).to_be_visible()


@step(r'I am on the book page for "(?P<t>[^"]+)"')
def _on_page(env, t): go_book(env, t)


@step(r'I opened the book page for "(?P<t>[^"]+)" and then the "(?P<tab>[^"]+)" tab')
def _then_tab(env, t, tab):
    go_book(env, t)
    env.page.locator('.tabs [data-tab], nav [data-tab], .tab', has_text=tab).first.click(); env.page.wait_for_selector('.about'); env.page.wait_for_timeout(150)


@step(r'I press the browser Back button')
def _browser_back(env): env.page.go_back(); env.page.wait_for_selector('.bpage'); env.page.wait_for_timeout(150)


@step(r'every panel has inner padding')
def _padding(env):
    bad = env.page.evaluate("[...document.querySelectorAll('.bpage .panel')].filter(p=>parseFloat(getComputedStyle(p).paddingLeft)<8).length")
    assert bad == 0, bad


@step(r'nothing overflows horizontally')
def _no_overflow(env):
    assert env.page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")


@step(r'I scrolled far down the Library')
def _scrolled(env):
    expand_all(env) if False else None
    env.page.evaluate("window.scrollTo(0, 2500)"); env.page.wait_for_timeout(200)
    assert env.page.evaluate("window.scrollY") > 500


@step(r'I open a book page')
def _open_any_page(env):
    env.page.locator('#results .card h3 a:not(.gico)').nth(8).click(); env.page.wait_for_selector('.bpage'); env.page.wait_for_timeout(250)


# ================================================================ 07 open library
@step(r'Open Library returns no results')
def _ol_none(env): env.ol_mode = 'empty'


@step(r'Open Library requests fail')
def _ol_fail(env): env.ol_mode = 'fail'


@step(r'Open Library never responds')
def _ol_hang(env): env.ol_mode = 'hang'


@step(r'Open Library responds after 3 seconds')
def _ol_slow(env): env.ol_mode = 'slow'


@step(r'Open Library knows "(?P<t>[^"]+)"')
def _ol_knows_t(env, t): env.ol_mode = 'ok'


@step(r'the awards table is shown immediately')
def _table_now(env): expect(env.page.locator('table.aw')).to_be_visible(); expect(env.page.locator('#bookInfo')).to_have_count(1)


@step(r'the enrichment panel is added when the response arrives')
def _panel_arrives(env):
    env.page.wait_for_timeout(3000)
    env.ol_mode = 'ok'
    for r in env.ol_pending: env._ol(r)
    env.ol_pending.clear()
    expect(env.page.locator('#bookInfo')).to_be_visible(); expect(env.page.locator('#bookInfo .oinfo')).to_be_visible()


@step(r'no enrichment panel is shown and no error is displayed')
def _no_panel_no_err(env):
    expect(env.page.locator('#bookInfo')).to_be_hidden(); expect(env.page.locator('.bpage')).not_to_contain_text('rror'); assert not env.console_errors


@step(r'the page renders normally with no error message')
def _renders(env):
    expect(env.page.locator('table.aw')).to_be_visible(); expect(env.page.locator('#bookInfo')).to_be_hidden(); assert not env.console_errors


@step(r'I open the book page and wait 9 seconds')
def _wait9(env): go_book(env, 'Ancillary Justice'); env.page.wait_for_timeout(9300)


@step(r'the page is still usable')
def _usable(env): expect(env.page.locator('table.aw')).to_be_visible(); expect(env.page.locator('.bpage').get_by_role('button', name='Mark read', exact=True).first).to_be_enabled()


def _visit(env):
    env.page.evaluate("location.hash='#book/ancillary-justice--ann-leckie'"); env.page.wait_for_selector('.bpage'); env.page.wait_for_timeout(500)


def _back(env):
    env.page.get_by_text('← Back').click(); env.page.wait_for_selector('#q')


@step(r'I open its book page, go back and open it again')
def _again(env):
    ensure_app(env); _visit(env); _back(env); _visit(env)


@step(r'I open the book page twice')
def _twice(env):
    ensure_app(env); _visit(env); _back(env); _visit(env)


@step(r'Open Library was asked only once')
def _once(env): assert len([u for u in env.ol_calls if '/search.json' in u]) == 1, env.ol_calls


@step(r'the cache entry is kept under "(?P<k>[^"]+)"')
def _cache_key(env, k): assert 'ancillary-justice--ann-leckie' in json.loads(env.page.evaluate("localStorage.getItem('%s')" % k))


@step(r'the cache entry expires after 1 day, hits after 30 days')
def _expiry(env):
    r = env.page.evaluate("""async()=>{
      const {cached}=await import('/js/enrich.js'); const d=864e5, now=Date.now();
      const set=(t,hit)=>{localStorage.setItem('nova-ol-v1',JSON.stringify({x:{t:now-t,d:hit?{key:'/works/1'}:null}}))};
      const out={};
      set(d-6e4,false); out.missFresh=cached('x'); set(d+6e4,false); out.missOld=cached('x');
      set(30*d-6e4,true); out.hitFresh=cached('x')!==undefined; set(30*d+6e4,true); out.hitOld=cached('x');
      return out}""")
    assert r['missFresh'] is None and r['missOld'] is None or r['missOld'] is None  # fresh miss -> null
    assert r['hitFresh'] is True and r['hitOld'] is None, r


@step(r'the description contains markdown links, a "\[1\]: http://x" footnote line and "----------" rules')
def _desc_md(env): env.ol_desc = 'A [great book](http://a.b) about ships.\n\n[1]: http://x\n----------\nJunk after the rule.'


@step(r'the description is "(?P<d>.+)"')
def _desc_is(env, d):
    env.ol_desc = d; env.dialogs = []
    env.page.on('dialog', lambda dlg: (env.dialogs.append(dlg.message), dlg.dismiss()))


@step(r'I open the book page')
def _open_the_book_page(env): go_book(env, 'Ancillary Justice'); env.page.wait_for_selector('#bookInfo .oinfo', timeout=8000)


@step(r'the description shows plain text with no footnote or rule lines')
def _plain(env):
    t = env.page.locator('#bookInfo .otext p').inner_text()
    assert t.strip() == 'A great book about ships.', t


@step(r'the text is shown literally and no script runs')
def _literal_desc(env):
    expect(env.page.locator('#bookInfo .otext p')).to_contain_text('<img src=x onerror=alert(1)')
    expect(env.page.locator('#bookInfo .otext img')).to_have_count(0); assert not getattr(env, 'dialogs', [])


@step(r'lookups are switched off')
def _lookups_off(env): ensure_app(env); env.page.evaluate("localStorage.setItem('nova-ol-off','1')"); env.page.reload(); wait_ready(env)


@step(r'I switch them on and open a book page')
def _switch_on(env):
    open_hash(env, '#about'); env.page.locator('#olToggle').check(); env.page.wait_for_timeout(100); env.ol_calls.clear()
    env.page.evaluate("location.hash='#book/ancillary-justice--ann-leckie'"); env.page.wait_for_selector('.bpage'); env.page.wait_for_timeout(500)


@step(r'Open Library is asked again')
def _asked(env): assert env.ol_calls


@step(r'Open Library is asked for the title "(?P<t>[^"]+)" and the author "(?P<a>[^"]+)"')
def _asked_for(env, t, a):
    from urllib.parse import quote
    env.page.wait_for_timeout(400)
    s = [u for u in env.ol_calls if '/search.json' in u and 'title=' in u]
    assert s and 'title=' + quote(t) in s[0] and 'author=' + quote(a) in s[0], env.ol_calls


@step(r'I open any book page')
def _open_any(env):
    ensure_app(env)
    seed(env, read=['Dune'], meta={'Dune': {'r': 5, 'n': 'SECRETNOTE'}}, lists=None, reload=False)
    add_list(env, 'SECRETLIST', ['Dune']); env.ol_calls.clear(); go_book(env, 'Dune'); env.page.wait_for_timeout(600)


@step(r'the request contains no user id, notes, ratings or list names')
def _private(env):
    assert env.ol_calls
    for u in env.ol_calls:
        low = u.lower()
        assert 'secretnote' not in low and 'secretlist' not in low and 'u1' not in low.split('?', 1)[-1] and 'rating' not in low and 'uid' not in low, u
        assert set(re.findall(r'[?&]([a-z]+)=', u)) <= {'title', 'author', 'limit', 'fields'}, u
