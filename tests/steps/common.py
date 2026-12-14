"""Step definitions. Steps are plain language (see README glossary); each is registered for
Given/When/Then so the Gherkin keyword never matters."""
import json, re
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


# ---------------------------------------------------------------- setup
@step(r'a fresh browser profile')
def _fresh(env): env.new_page()


@step(r'the app is open on the Library tab|the app is open')
def _open_lib(env): open_hash(env, '#library')


@step(r'I am on the "(?P<tab>[^"]+)" tab|I open the "(?P<tab2>[^"]+)" tab|I tap the "(?P<tab3>[^"]+)" tab')
def _tab(env, tab=None, tab2=None, tab3=None):
    name = tab or tab2 or tab3
    key = {'Library': 'library', 'My Lists': 'lists', 'About': 'about'}[name]
    go_tab(env, key)


@step(r'I reload the page|I reload')
def _reload(env):
    env.page.reload(); wait_ready(env)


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


# ---------------------------------------------------------------- layout and console
@step(r'the browser console shows no errors or unhandled rejections')
def _no_errors(env): assert not env.console_errors, env.console_errors
