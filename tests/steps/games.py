"""Steps for 13-games.feature: the shared game shell (beta switch, Play, pause, back, best score, frame, layout).
Game-specific steps live with each game, in games/<slug>/tests/.
The shell scenarios need a beta game to drive the beta switch whatever the real catalog holds, so they serve a test copy of the
game catalog in which Icebreaker (Neuromancer) is beta (step 'Icebreaker is a beta game in a test catalog').

The game reads window.__gameTest = {seed, speed, game} when it first loads: a fixed seed makes runs repeatable,
speed > 1 runs the game faster so a whole run fits in a test, game holds test-only options for the game itself. window.__gameState() then returns the game state,
and window.__gameAudio() the sound log (names of sounds played and 'vibrate:<name>'), the audio state and the settings.
navigator.vibrate is replaced by a stub, so the vibration switch shows in every browser and nothing really vibrates."""
import json, os, re
from playwright.sync_api import expect
from steps.common import step, go_tab, go_book, card, T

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


@step(r'(?P<title>[^ ]+) is a beta game in a test catalog')
def _test_catalog(env, title):
    games = catalog()
    for g in games:
        if g['title'] == title: g['status'] = 'beta'
    assert any(g['status'] == 'beta' for g in games), title
    body = '/* test catalog */\nexport default ' + json.dumps(games) + ';\n'
    env.page.route(re.compile(r'.*/games/catalog\.js(\?.*)?$'), lambda r: r.fulfill(status=200, content_type='application/javascript', body=body))
    env.page.reload(); env.page.wait_for_selector('#results', timeout=T)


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


@step(r'games \(beta\) are switched on')
def _beta_on(env): hook(env); beta_on(env)


@step(r'"Show games \(beta\)" is on')
def _beta_is_on(env): expect(env.page.locator('#gamesToggle')).to_be_checked()


@step(r'I switch games \(beta\) off')
def _beta_off(env): env.page.uncheck('#gamesToggle')


@step(r'the book page shows no game')
def _no_game(env):
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookGame')).to_have_count(0)


@step(r'the book page shows the game "(?P<t>[^"]+)" with a Play button')
def _game_panel(env, t):
    expect(env.page.locator('#bookGame')).to_contain_text(t)
    expect(env.page.locator('#playBtn')).to_be_visible()


@step(r'I tap Play')
def _tap_play(env):
    env.page.click('#playBtn')
    expect(env.page.locator(GAME)).to_be_visible()


@step(r'the game screen shows "(?P<t>[^"]+)" with a play area')
def _screen(env, t):
    expect(env.page.locator(GAME + ' .gtitle')).to_have_text(t)
    box = env.page.locator('#gCanvas').bounding_box()
    assert box and box['width'] > 100 and box['height'] > 100, box


@step(r'the game shows its start screen with "Start" and "Back to book"')
def _start_screen(env):
    phase(env, 'start')
    for label in ('Start', 'Back to book'):
        expect(env.page.locator('#gPanel button', has_text=label)).to_be_visible()


@step(r'I tap the game button "(?P<b>[^"]+)"')
def _game_btn(env, b):
    if b == 'Pause': env.page.click(GAME + ' [data-g=pause]')
    elif b == 'Sound': env.page.click(GAME + ' [data-g=sound]')
    elif b == '← Book': env.page.click(GAME + ' .gbar [data-g=back]')
    else: env.page.click('#gPanel button:text-is("%s")' % b)


@step(r'the game is running')
def _running(env): phase(env, 'play')


@step(r'the game is paused')
def _paused(env): phase(env, 'paused')


@step(r'the game does not move while paused')
def _frozen(env):
    a = state(env)['t']; env.page.wait_for_timeout(500); b = state(env)['t']
    assert a == b, (a, b)


@step(r'the score is 0')
def _score0(env): expect(env.page.locator('#gScore')).to_have_text('0')


@step(r'the game screen is closed')
def _closed(env): expect(env.page.locator(GAME)).to_have_count(0)


@step(r"the game's text is drawn from a texture of the running game")
def _font_tex(env):
    """Every font KAPLAY has cached (_fonts) holds its glyphs in a texture of the running game's graphics context (_k.gfx.ggl),
    not of a game that was closed: a texture of a closed game draws every glyph as a black block (GM-92)."""
    env.page.evaluate("import('/games/engine/vendor/kaplay.mjs').then(m=>{window.__kaplayMod=m})")
    env.page.wait_for_function("""(()=>{const m=window.__kaplayMod,f=Object.values(m._fonts);
      return f.length>0&&f.every(x=>x.font.tex.ctx===m._k.gfx.ggl)})()""", timeout=T)


@step(r'I go back in the browser')
def _back(env): env.page.go_back(); env.page.wait_for_selector('.bpage', timeout=T)


@step(r'I am playing "(?P<g>[^"]+)"(?P<fast> fast)? from (?:its|the (?P<b>.+)) book page')
def _playing(env, g, fast, b=None):
    assert b in (None, BOOK_OF[g]), (g, b)
    start_playing(env, g, 3 if fast else 1)


@step(r'the page becomes hidden')
def _hidden(env):
    env.page.evaluate("Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))")


@step(r'the game over screen shows the score and "Play again"')
def _over(env):
    expect(env.page.locator('#gFinal')).to_be_visible()
    expect(env.page.locator('#gPanel button', has_text='Play again')).to_be_visible()


@step(r'the game panel shows the best score')
def _best(env):
    assert env.final >= 1, 'the run should have scored'
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookBest')).to_have_text('Best: %d' % env.final)


@step(r'the framed play area fills the screen below the top bar')
def _fills(env):
    vw, vh = env.page.viewport_size['width'], env.page.viewport_size['height']
    bar = env.page.locator(GAME + ' .gbar').bounding_box()
    c = env.page.locator('#gCanvas').bounding_box()
    frame = 40   # the decorative frame may take up to this many pixels on each side
    assert c['width'] >= vw - 2 * frame and c['y'] >= bar['y'] + bar['height'] - 1, (bar, c, vw, vh)
    assert c['y'] - (bar['y'] + bar['height']) <= frame and vh - (c['y'] + c['height']) <= frame and c['x'] + c['width'] <= vw, (bar, c, vw, vh)


@step(r'the game screen has its decorative frame')
def _frame(env):
    assert env.page.evaluate("!!(document.querySelector('link[data-game-css]')||{}).sheet"), 'frame stylesheet did not load'
    expect(env.page.locator(GAME + ' .gc.tl')).to_be_visible()


@step(r'nothing on the game screen overflows horizontally')
def _no_overflow(env):
    d = env.page.evaluate("[document.documentElement.scrollWidth-document.documentElement.clientWidth, (e=>e.scrollWidth-e.clientWidth)(document.getElementById('gameRoot'))]")
    assert d[0] <= 0 and d[1] <= 0, d


@step(r'the sound is (?P<v>on|off)')
def _sound(env, v):
    expect(env.page.locator(GAME + ' [data-g=sound]')).to_have_attribute('aria-pressed', 'false' if v == 'on' else 'true')
    assert audio(env)['sound'] == (v == 'on')


@step(r'the game makes no sound')
def _silent(env):
    n = len(audio(env)['log'])
    env.page.click(GAME + ' [data-g=pause]'); phase(env, 'paused')
    env.page.click('#gPanel button:text-is("Resume")'); phase(env, 'play')
    env.page.wait_for_timeout(300)
    log = audio(env)['log']
    assert len(log) == n, log[n:]
    env.page.wait_for_function("__gameAudio().state!=='running'", timeout=T)


@step(r'I press the key "(?P<key>[^"]+)"')
def _press(env, key): env.page.keyboard.press(key)


@step(r'the game audio is (?P<v>stopped|running)')
def _audio_state(env, v):
    env.page.wait_for_function("__gameAudio().state%s'running'" % ('!==' if v == 'stopped' else '==='), timeout=T)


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


@step(r'the card for "(?P<t>[^"]+)" shows (?P<no>no|a) game icon')
def _card_icon(env, t, no):
    c = card(env, t)
    expect(c).to_be_visible()
    expect(c.locator('.gico')).to_have_count(0 if no == "no" else 1)


@step(r'I tap the game icon on the card for "(?P<t>[^"]+)"')
def _tap_icon(env, t): card(env, t).locator('.gico').click()


@step(r'the Game panel is in view')
def _panel_in_view(env):
    expect(env.page.locator('.bpage')).to_be_visible()
    expect(env.page.locator('#bookGame')).to_be_in_viewport(timeout=T)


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
