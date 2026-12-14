"""Step definitions. Steps are plain language (see README glossary); each is registered for
Given/When/Then so the Gherkin keyword never matters."""
import json, re
import pytest
from playwright.sync_api import expect
from pytest_bdd import given, when, then, parsers

T = 6000  # ms


def step(pattern):
    def deco(fn):
        for k in (given, when, then):
            k(parsers.re('^' + pattern + '$'), stacklevel=2)(fn)
        return fn
    return deco


FILTERS = {'Show': '#result', 'Status': '#read', 'Source': '#source', 'Decade': '#decade', 'Group by': '#group', 'Sort': '#sort'}
BOOK = {  # ids of the books used in scenarios
    'Dune': 'dune--frank-herbert', 'Hyperion': 'hyperion--dan-simmons', 'Neuromancer': 'neuromancer--william-gibson',
    'Ancillary Justice': 'ancillary-justice--ann-leckie',
}


def P(env): return env.page
_IDS = {}


def bid(t):
    """Book id for a title: the few named ones, else the unique book with that title in data.json."""
    if t in BOOK: return BOOK[t]
    if not _IDS:
        import os
        for b in json.load(open(os.path.join(os.path.dirname(__file__), '..', '..', 'data.json'))):
            _IDS.setdefault(b['title'], []).append(b['id'])
    ids = _IDS.get(t)
    return ids[0] if ids and len(ids) == 1 else t


def saved(env):
    env.page.wait_for_timeout(800)  # persistence is debounced (700 ms)
    raw = env.page.evaluate("localStorage.getItem('nova-archive-v1')")
    return json.loads(raw) if raw else {}


def wait_ready(env):
    env.page.wait_for_selector('#results .card, .lside, .bpage, .about, .empty', timeout=T)


TAB_READY = {'library': '#q', 'lists': '.lside', 'about': '.about'}


def go_tab(env, key):
    """Click a tab and wait until that page has actually rendered (not the one we left)."""
    env.page.click('nav.tabs a[data-tab="%s"]' % key)
    env.page.wait_for_selector(TAB_READY[key], timeout=T)
    if key == 'library': env.page.wait_for_selector('#results .card', timeout=T)


def open_hash(env, h):
    env.page.goto(env.base_url + h)
    env.page.wait_for_load_state('load')
    wait_ready(env)


def card(env, title):
    """Locator for the card of a book, searching for it if it is not on the current page."""
    page = env.page
    loc = page.locator('#results .card', has=page.locator('h3 a:not(.gico)', has_text=re.compile('^%s$' % re.escape(title))))
    if loc.count() == 0 and page.locator('#q').count():
        page.fill('#q', title); env.searched = True
        try: loc.first.wait_for(state='visible', timeout=3000)
        except Exception: pass
    env.last_card = loc.first; env.last_title = title
    return loc.first


def li(env, title):
    page = env.page
    return page.locator('#app .item', has=page.locator('.t a', has_text=re.compile('^%s$' % re.escape(title)))).first


def scope(env, title):
    """The element holding a book's buttons: a list item if the lists page shows it, else its card."""
    page = env.page
    if page.locator('#app .item').count(): return li(env, title)
    return card(env, title)


def btn(root, label):
    return root.get_by_role('button', name=label, exact=True).first


def dialog(env): return env.page.locator('#ovRoot .modal')


def ids_of(env, selector):
    return env.page.eval_on_selector_all(selector, 'els=>els.map(e=>e.textContent.trim())')


# ---------------------------------------------------------------- setup
@step(r'a fresh browser profile')
def _fresh(env): env.new_page()


@step(r'the app is open on the Library tab|the app is open')
def _open_lib(env): open_hash(env, '#library')


@step(r'the app has been opened once online')
def _opened_once(env): open_hash(env, '#library')


@step(r'I am on the "(?P<tab>[^"]+)" tab|I open the "(?P<tab2>[^"]+)" tab|I tap the "(?P<tab3>[^"]+)" tab')
def _tab(env, tab=None, tab2=None, tab3=None):
    name = tab or tab2 or tab3
    key = {'Library': 'library', 'My Lists': 'lists', 'About': 'about'}[name]
    go_tab(env, key)


@step(r'I reload the page|I reload')
def _reload(env):
    env.page.reload(); wait_ready(env)


# ---------------------------------------------------------------- library assertions
@step(r'I tap "(?P<t>[^"]+)"')
def _tap(env, t):
    page = env.page
    root = dialog(env) if dialog(env).count() else page
    target = root.get_by_role('button', name=t, exact=True)
    if target.count() == 0: target = root.get_by_role('button', name=t)
    if target.count() == 0: target = root.get_by_text(t, exact=True)
    target.first.click()
    page.wait_for_timeout(120)


@step(r'the page is scrolled to the top')
def _top(env): assert env.page.evaluate('window.scrollY') < 5


# ---------------------------------------------------------------- reading status


def _tap_on(env, b, t):
    env.searched = False
    btn(scope(env, t), b).click(); env.page.wait_for_timeout(150)
    if getattr(env, 'searched', False) and env.page.locator('#q').count():
        env.page.fill('#q', ''); env.page.wait_for_timeout(200)  # leave the filters as we found them


@step(r'I started reading "(?P<t>[^"]+)"')
def _started(env, t): _tap_on(env, '▶ Start', t)


@step(r'"(?P<t>[^"]+)" is still read')
def _still_read(env, t): expect(btn(card(env, t), '✓ Read')).to_be_visible()


@step(r'the dialog closes')
def _dlg_closed(env): expect(dialog(env)).to_have_count(0, timeout=T)


# ---------------------------------------------------------------- lists
def make_list(env, name):
    if not env.page.locator('#newListName').count():
        go_tab(env, 'lists')
    env.page.fill('#newListName', name)
    env.page.click('[data-act="newlist"]'); env.page.wait_for_timeout(150)


def add_to_list(env, title, name):
    go_tab(env, 'library')
    card(env, title).get_by_role('button', name=re.compile(r'^＋ List')).first.click()
    dialog(env).locator('[data-act]', has_text=name).first.click()
    dialog(env).get_by_role('button', name='Done').click()
    env.page.wait_for_timeout(100)


# ---------------------------------------------------------------- book page
def go_book(env, title):
    open_hash(env, '#book/' + bid(title))


@step(r'I open the book page for "(?P<t>[^"]+)"')
def _open_book(env, t): go_book(env, t)


@step(r'I tap the title "(?P<t>[^"]+)" on its card')
def _title_card(env, t): card(env, t).locator('h3 a:not(.gico)').click(); env.page.wait_for_selector('.bpage')


@step(r'I tap the title in the book preview dialog')
def _title_dlg(env):
    card(env, 'Ancillary Justice').locator('h3 a:not(.gico)')  # ensure present
    env.page.evaluate("localStorage.setItem('nova-archive-v1', JSON.stringify({v:2,read:[],lists:[],reading:{'ancillary-justice--ann-leckie':Date.now()},meta:{},custom:[]}))")
    env.page.reload(); wait_ready(env)
    env.page.locator('#nowReading .ncard').click()
    dialog(env).locator('a.bl, h3 a:not(.gico)').first.click(); env.page.wait_for_selector('.bpage')


@step(r'I tap the title in a reading list')
def _title_list(env):
    make_list(env, 'L'); add_to_list(env, 'Ancillary Justice', 'L')
    go_tab(env, 'lists')
    env.page.locator('#app .litem').first.click()
    li(env, 'Ancillary Justice').locator('a.bl').click(); env.page.wait_for_selector('.bpage')


@step(r'I open the address "(?P<h>[^"]+)" directly|I open the address "(?P<h2>[^"]+)"')
def _open_addr(env, h=None, h2=None): open_hash(env, h or h2)


@step(r'the address ends with "(?P<h>[^"]+)"')
def _addr(env, h): assert env.page.url.endswith(h), env.page.url


@step(r'the page heading reads "(?P<t>[^"]+)"')
def _heading(env, t): expect(env.page.locator('.bhead h2')).to_have_text(t)


@step(r'the awards table has (?P<n>\d+) rows')
def _aw_rows(env, n): expect(env.page.locator('table.aw tbody tr')).to_have_count(int(n))


@step(r'the rows are ordered newest year first')
def _newest_first(env):
    years = [int(re.search(r'(19|20)\d\d', r).group(0)) for r in env.page.locator('table.aw tbody tr').all_inner_texts()]
    assert years == sorted(years, reverse=True), years


@step(r'a winning row shows "★ Winner" on one line')
def _winner_nowrap(env):
    c = env.page.locator('table.aw tbody tr', has_text='★ Winner').first.locator('td', has_text='Winner').first
    assert env.page.evaluate("e=>getComputedStyle(e).whiteSpace", c.element_handle()) == 'nowrap' or c.bounding_box()['height'] < 40


@step(r'the Hugo 2014 row is a winner')
def _hugo(env):
    expect(env.page.locator('table.aw tbody tr', has_text='2014').filter(has_text='Hugo').first).to_contain_text('Winner')


@step(r'the page shows "✓ Read", five stars and a "Finished on" date')
def _shelf_read(env):
    expect(env.page.locator('.bpage').get_by_role('button', name='✓ Read').first).to_be_visible()
    expect(env.page.locator('.bpage .st')).to_have_count(5)
    expect(env.page.locator('#pageFin')).to_be_visible()


@step(r'I tap "Mark read"')
def _mark_read_page(env): env.page.locator('.bpage').get_by_role('button', name='Mark read', exact=True).first.click(); env.page.wait_for_timeout(150)


@step(r'I tap star (?P<n>\d)')
def _star_page(env, n): env.page.locator('.bpage .st').nth(int(n) - 1).click(); env.page.wait_for_timeout(100)


@step(r'(?P<n>\d) stars are filled')
def _filled_page(env, n): expect(env.page.locator('.bpage .st.on')).to_have_count(int(n))


@step(r'I tap "▶ Start" on a different unread book\'s page')
def _start_other(env):
    go_book(env, 'Hyperion'); env.page.locator('.bpage').get_by_role('button', name='▶ Start').click(); env.page.wait_for_timeout(150)


@step(r'the "Now reading" row shows that book')
def _row_that(env): expect(env.page.locator('#nowReading .nt')).to_have_text('Hyperion')


# ---------------------------------------------------------------- my books
def add_book(env, title, author, year=''):
    if env.page.url in ('about:blank', ''): open_hash(env, '#library')
    go_tab(env, 'library')
    env.page.click('[data-act="addbook"]')
    env.page.fill('#abT', title); env.page.fill('#abA', author); env.page.fill('#abY', year)
    env.page.click('[data-act="absave"]'); env.page.wait_for_timeout(250)


@step(r'the message "(?P<m>[^"]+)" is shown')
def _abmsg(env, m):
    expect(env.page.locator('#abMsg, #cbMsg, #abRes, .empty').filter(has_text=m).first).to_be_visible()


@step(r'I added "(?P<t>[^"]+)" by "(?P<a>[^"]+)"')
def _added(env, t, a): add_book(env, t, a)


@step(r'I open its book page')
def _open_its(env):
    cid = saved(env)['custom'][0]['id']; open_hash(env, '#book/' + cid)


# ---------------------------------------------------------------- open library
@step(r'Open Library knows "(?P<t>[^"]+)" by "(?P<a>[^"]+)"')
def _ol_knows(env, t, a):
    env.ol_mode = 'ok'


@step(r'Open Library is mocked')
def _ol_mocked(env): pass


@step(r'a cover image, a description and subject chips appear')
def _enriched(env):
    expect(env.page.locator('#bookInfo img')).to_be_visible(timeout=T)
    expect(env.page.locator('#bookInfo')).not_to_be_empty()


@step(r'a "Open Library" attribution link is shown')
def _ol_attr(env): expect(env.page.locator('#bookInfo a', has_text='Open Library').first).to_be_visible()


@step(r'I open the "About" tab and switch off Open Library lookups')
def _ol_off(env):
    open_hash(env, '#about')
    env.page.locator('#olToggle').uncheck()
    env.page.wait_for_timeout(100)


@step(r'no request to openlibrary\.org is made')
def _no_ol(env): assert not env.ol_calls, env.ol_calls


@step(r'no enrichment panel is shown')
def _no_panel(env): expect(env.page.locator('#bookInfo')).to_be_hidden()


@step(r'the flag "nova-ol-off" is saved')
def _ol_flag(env): assert env.page.evaluate("localStorage.getItem('nova-ol-off')")


# ---------------------------------------------------------------- sync
@step(r'I am signed out')
def _signed_out(env): pass


@step(r'I mark "(?P<t>[^"]+)" read and reload')
def _mark_reload(env, t):
    _tap_on(env, 'Mark read', t); env.page.wait_for_timeout(800); env.page.reload(); wait_ready(env)


@step(r'the status shows "(?P<s>[^"]+)"')
def _status(env, s): expect(env.page.locator('#syncTxt')).to_have_text(s, timeout=T)


@step(r'I tap the sign-in icon button')
def _signin(env): env.page.click('#authBtn'); env.page.wait_for_timeout(500)


@step(r'the button becomes a sign-out icon')
def _signout_icon(env): expect(env.page.locator('#authBtn')).to_have_attribute('aria-label', re.compile('sign out', re.I))



# ---------------------------------------------------------------- offline / sw
@step(r'a service worker for the app scope is active')
def _sw_active(env):
    assert env.page.evaluate("navigator.serviceWorker.ready.then(r=>!!r.active)")


@step(r'the network goes offline and I reload')
def _offline_reload(env):
    env.page.evaluate("navigator.serviceWorker.ready")
    env.page.wait_for_timeout(800)
    env.ctx.set_offline(True)
    env.page.reload(); wait_ready(env)


@step(r'the Library loads with 1329 books')
def _lib1329(env): expect(env.page.locator('#count')).to_contain_text('1329 books match', timeout=T)


@step(r'I can mark a book read and the change persists')
def _offline_mark(env):
    _tap_on(env, 'Mark read', 'Ancillary Justice'); env.page.wait_for_timeout(200)
    assert 'ancillary-justice--ann-leckie' in saved(env)['read']


# ---------------------------------------------------------------- navigation
@step(r'the "(?P<tab>[^"]+)" tab is marked current')
def _current(env, tab):
    key = {'Library': 'library', 'My Lists': 'lists', 'About': 'about'}[tab]
    expect(env.page.locator('nav.tabs a[data-tab="%s"]' % key)).to_have_class(re.compile(r'\bon\b'))


@step(r'the page shows "(?P<m>[^"]+)"')
def _page_shows(env, m):
    if m == 'the search box': expect(env.page.locator('#q')).to_be_visible()
    else: expect(env.page.locator('main').first).to_contain_text(m)


@step(r'I scrolled down (?P<n>\d+) px')
def _scrolled(env, n):
    env.page.evaluate('window.scrollTo(0,%s)' % n); env.page.wait_for_timeout(300)


@step(r'a back-to-top button is visible')
def _totop_vis(env): expect(env.page.locator('#toTop')).to_be_visible()


@step(r'I tap it')
def _tap_it(env): env.page.click('#toTop'); env.page.wait_for_timeout(400)


@step(r'the page is at the top and the button hides')
def _at_top(env):
    assert env.page.evaluate('window.scrollY') < 5
    expect(env.page.locator('#toTop')).to_be_hidden()


# ---------------------------------------------------------------- data integrity (browser-free)
_REPORT = {}


@pytest.fixture
def repo_check():
    """Runs tests/support/check_repo.py once per test session and returns its output lines."""
    import subprocess, sys, os
    def run():
        if 'lines' not in _REPORT:
            r = subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), '..', 'support', 'check_repo.py')], capture_output=True, text=True)
            _REPORT['lines'] = r.stdout.splitlines()
        return _REPORT['lines']
    return run


def _di(repo_check, tag):
    bad = [l for l in repo_check() if tag in l]
    assert not bad, '\n'.join(bad)
