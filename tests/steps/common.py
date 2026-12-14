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


BOOK = {  # ids of the books used in scenarios
    'Dune': 'dune--frank-herbert', 'Hyperion': 'hyperion--dan-simmons', 'Neuromancer': 'neuromancer--william-gibson',
    'Ancillary Justice': 'ancillary-justice--ann-leckie',
}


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


# ---------------------------------------------------------------- reading status


def _tap_on(env, b, t):
    env.searched = False
    btn(scope(env, t), b).click(); env.page.wait_for_timeout(150)
    if getattr(env, 'searched', False) and env.page.locator('#q').count():
        env.page.fill('#q', ''); env.page.wait_for_timeout(200)  # leave the filters as we found them


@step(r'"(?P<t>[^"]+)" is still read')
def _still_read(env, t): expect(btn(card(env, t), '✓ Read')).to_be_visible()


# ---------------------------------------------------------------- book page
def go_book(env, title):
    open_hash(env, '#book/' + bid(title))


@step(r'I open the book page for "(?P<t>[^"]+)"')
def _open_book(env, t): go_book(env, t)


@step(r'I open the address "(?P<h>[^"]+)" directly|I open the address "(?P<h2>[^"]+)"')
def _open_addr(env, h=None, h2=None): open_hash(env, h or h2)


@step(r'the address ends with "(?P<h>[^"]+)"')
def _addr(env, h): assert env.page.url.endswith(h), env.page.url


@step(r'the page heading reads "(?P<t>[^"]+)"')
def _heading(env, t): expect(env.page.locator('.bhead h2')).to_have_text(t)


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


# ---------------------------------------------------------------- layout and console
@step(r'a (?P<w>\d+) px wide screen')
def _width(env, w): env.page.set_viewport_size({'width': int(w), 'height': 800}); env.page.wait_for_timeout(100)


@step(r'the browser console shows no errors or unhandled rejections')
def _no_errors(env): assert not env.console_errors, env.console_errors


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
