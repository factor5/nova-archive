"""Shared game steps for the games' own features while they still run on pytest-bdd (13-games has moved to
tests/steps/games.js). Game-specific steps live with each game, in games/<slug>/tests/.

The game reads window.__gameTest = {seed, speed, game} when it first loads: a fixed seed makes runs repeatable,
speed > 1 runs the game faster so a whole run fits in a test, game holds test-only options for the game itself. window.__gameState() then returns the game state,
and window.__gameAudio() the sound log (names of sounds played and 'vibrate:<name>'), the audio state and the settings.
navigator.vibrate is replaced by a stub, so the vibration switch shows in every browser and nothing really vibrates."""
import json, os
from playwright.sync_api import expect
from steps.common import step, go_tab, go_book, T

SEED = 7
BOOK_OF = {'Spice Run': 'Dune', 'Long Tour': 'The Forever War', 'Icebreaker': 'Neuromancer', 'The Weight of the Living': 'Doomsday Book'}
GAME = '#gameRoot'


def hook(env, speed=1, seed=SEED, game=None):
    """game: test-only options passed to the game as `test` (games/engine/README.md, test hook)."""
    js = 'window.__gameTest={seed:%d,speed:%s,game:%s};navigator.vibrate=function(){return true};' % (seed, speed, json.dumps(game or {}))
    env.page.context.add_init_script(js)
    env.page.evaluate(js)


def state(env): return env.page.evaluate('window.__gameState && window.__gameState()')


def audio(env): return env.page.evaluate('window.__gameAudio && window.__gameAudio()')


def phase(env, p): expect(env.page.locator(GAME)).to_have_attribute('data-phase', p, timeout=T)


CATALOG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'games', 'catalog.js')


def catalog():
    """The generated catalog (games/catalog.js) as a list of game manifests."""
    src = open(CATALOG, encoding='utf-8').read()
    return json.loads(src[src.index('['):src.rindex(']') + 1])


def beta_on(env):
    """Turn the beta switch on, if the About page offers it (only while some game is in beta)."""
    go_tab(env, 'about')
    if env.page.locator('#gamesToggle').count(): env.page.check('#gamesToggle')


@step(r'the About page offers the beta switch only if a game is in beta')
def _switch_if_beta(env):
    go_tab(env, 'about')
    want = any(g['status'] == 'beta' for g in catalog())
    expect(env.page.locator('#gamesToggle')).to_have_count(1 if want else 0)


def start_playing(env, game, speed, seed=SEED, opts=None):
    hook(env, speed, seed, opts)
    beta_on(env)
    go_book(env, BOOK_OF[game])
    env.page.click('#playBtn')
    phase(env, 'start')
    env.page.click('#gPanel button:text-is("Start")')
    phase(env, 'play')


@step(r'the book page shows the game "(?P<t>[^"]+)" with a Play button')
def _game_panel(env, t):
    expect(env.page.locator('#bookGame')).to_contain_text(t)
    expect(env.page.locator('#playBtn')).to_be_visible()


@step(r'I tap Play')
def _tap_play(env):
    env.page.click('#playBtn')
    expect(env.page.locator(GAME)).to_be_visible()


@step(r'I tap the game button "(?P<b>[^"]+)"')
def _game_btn(env, b):
    if b == 'Pause': env.page.click(GAME + ' [data-g=pause]')
    elif b == 'Sound': env.page.click(GAME + ' [data-g=sound]')
    elif b == '← Book': env.page.click(GAME + ' .gbar [data-g=back]')
    else: env.page.click('#gPanel button:text-is("%s")' % b)


@step(r'the score is 0')
def _score0(env): expect(env.page.locator('#gScore')).to_have_text('0')


@step(r'I am playing "(?P<g>[^"]+)"(?P<fast> fast)? from (?:its|the (?P<b>.+)) book page')
def _playing(env, g, fast, b=None):
    assert b in (None, BOOK_OF[g]), (g, b)
    start_playing(env, g, 3 if fast else 1)


@step(r'the game over screen shows the score and "Play again"')
def _over(env):
    expect(env.page.locator('#gFinal')).to_be_visible()
    expect(env.page.locator('#gPanel button', has_text='Play again')).to_be_visible()


@step(r'the game panel shows the best score')
def _best(env):
    assert env.final >= 1, 'the run should have scored'
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookBest')).to_have_text('Best: %d' % env.final)


@step(r'the start screen shows "(?P<t>[^"]+)"')
def _start_shows(env, t):
    phase(env, 'start')
    expect(env.page.locator('#gPanel button', has_text=t)).to_be_visible()


@step(r'the sound log includes "(?P<names>[^"]+)"')
def _log_has(env, names):
    """Comma-separated names; "a|b" means either a or b."""
    log = set(audio(env)['log'])
    for want in [n.strip() for n in names.split(',')]:
        assert any(alt in log for alt in want.split('|')), (want, sorted(log))


# Steps any game can use: they need only x in the game state and the canvas.
@step(r'I hold the right arrow key for a moment')
def _hold_right(env):
    env.x0 = state(env)['x']
    env.page.keyboard.down('ArrowRight'); env.page.wait_for_timeout(600); env.page.keyboard.up('ArrowRight')


@step(r'the player has moved (?P<d>right|left)')
def _moved(env, d):
    x = state(env)['x']
    assert (x > env.x0 + 10) if d == 'right' else (x < env.x0 - 10), (env.x0, x)


@step(r'I turn the phone to landscape')
def _landscape(env):
    env.page.set_viewport_size({'width': 844, 'height': 390})
    env.page.wait_for_timeout(600)


@step(r'the play area fills the wider screen')
def _wide(env):
    c = env.page.locator('#gCanvas').bounding_box()
    assert c['width'] >= 844 - 80 and c['width'] > c['height'], c


# Settings panel (GM-21, GM-44 and the games' own settings scenarios): one row per setting, choices are buttons with aria-pressed.
SETTING = '#gPanel .gset[aria-label="%s"]'


@step(r'the setting "(?P<name>[^"]+)" is "(?P<v>[^"]+)"')
def _setting_is(env, name, v):
    expect(env.page.locator(GAME + '[data-panel=settings]')).to_have_count(1)
    expect(env.page.locator(SETTING % name + ' button[aria-pressed=true]')).to_have_text(v)


@step(r'I set "(?P<name>[^"]+)" to "(?P<v>[^"]+)"')
def _set(env, name, v):
    env.page.click(SETTING % name + ' button:text-is("%s")' % v)
    expect(env.page.locator(SETTING % name + ' button[aria-pressed=true]')).to_have_text(v)


@step(r'the settings offer only "(?P<names>[^"]+)"')
def _settings_offer(env, names):
    got = env.page.locator('#gPanel .gset').evaluate_all('els => els.map(e => e.getAttribute("aria-label"))')
    assert got == [n.strip() for n in names.split(',')], got


@step(r'the start screen says "(?P<t>[^"]+)"')
def _start_says(env, t):
    phase(env, 'start')
    expect(env.page.locator('#gPanel p', has_text=t)).to_be_visible()


@step(r'the pause screen says the new settings start with the next run')
def _pause_note(env):
    phase(env, 'paused')
    expect(env.page.locator('#gPanel .gnote')).to_contain_text('next run')


@step(r'the game runs on "(?P<d>easy|normal|hard)"')
def _runs_on(env, d):
    phase(env, 'play')
    st = state(env)
    assert st['difficulty'] == d and st['alive'], st


@step(r'the game panel shows the best score on "(?P<d>[^"]+)"')
def _best_on(env, d):
    assert env.final >= 1, 'the run should have scored'
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookBest')).to_have_text('Best: %s %d' % (d, env.final))


@step(r'the game panel fits without scrolling')
def _panel_fits(env):
    d = env.page.evaluate("(e => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth])(document.getElementById('gPanel'))")
    assert d[0] <= 1 and d[1] <= 1, (d, env.page.viewport_size)


# Playtest tools (About page): the games' extra settings for testing (games/engine/README.md, Settings)
@step(r'the playtest tools are switched on')
def _playtest_on(env):
    go_tab(env, 'about')
    env.page.check('#playtestToggle')


@step(r'the game over screen says the best score is not saved')
def _over_test(env):
    expect(env.page.locator('#gFinal')).to_be_visible()
    expect(env.page.locator('#gPanel .gtest')).to_have_text('Test run: the best score is not saved')
    expect(env.page.locator('#gPanel', has_text='New best score!')).to_have_count(0)


@step(r'the game panel shows no best score')
def _no_best(env):
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookBest')).to_have_count(0)
