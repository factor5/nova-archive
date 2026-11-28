"""Steps for games/forever-war/tests/forever-war.feature (Long Tour). Shared helpers and steps (moving, turning the phone) come from tests/steps/games.py."""
from playwright.sync_api import expect
from steps.common import step, T
from steps.games import state, phase, start_playing, GAME


@step(r'I am playing "Long Tour" very fast with seed (?P<seed>\d+) from the The Forever War book page')
def _playing_seed(env, seed): start_playing(env, 'Long Tour', 6, int(seed))


@step(r'I drag to the left on the play area and hold')
def _drag(env):
    env.x0 = state(env)['x']
    b = env.page.locator('#gCanvas').bounding_box()
    cx, cy = b['x'] + b['width'] * 0.6, b['y'] + b['height'] * 0.6
    m = env.page.mouse
    m.move(cx, cy); m.down(); m.move(cx - 80, cy, steps=6)
    env.page.wait_for_timeout(500)


def wait_mode(env, mode, tour=None, timeout=60000):
    js = "(()=>{const s=__gameState();return s&&(s.mode==='%s'%s||!s.alive)})()" % (mode, (' && s.tour===%d' % tour) if tour else '')
    env.page.wait_for_function(js, timeout=timeout)
    s = state(env)
    assert s['alive'], ('died before', mode, tour, s)
    return s


def pick_safely(env):
    """Pick armour when it is offered (a test run should get through), otherwise the first card."""
    s = state(env)
    env.page.keyboard.press(str(s['offer'].index('armour') + 1) if 'armour' in s['offer'] else '1')


@step(r'I survive the first tour')
def _first_tour(env):
    """Standing still in the middle: the rifle holds off the first tour's enemies."""
    env.years0 = state(env)['years']
    wait_mode(env, 'pick', 1)


@step(r'the jump card adds between 20 and 300 years to the score')
def _jump(env):
    s = state(env)
    assert 20 <= s['years'] - env.years0 <= 300, s
    expect(env.page.locator('#gScore')).to_have_text(str(s['years']))


@step(r'I pick upgrade 1')
def _pick1(env):
    env.offer = state(env)['offer']
    env.page.keyboard.press('1')
    wait_mode(env, 'fight', 2)


@step(r'I tap the second upgrade card')
def _tap_card(env):
    """The cards are drawn in the canvas; the game state gives their rectangles in canvas pixels."""
    env.page.wait_for_function('__gameState().cards.length===2', timeout=T)
    s = state(env); env.offer = s['offer']; env.up0 = s['upgrades']
    b = env.page.locator('#gCanvas').bounding_box()
    sx = b['width'] / env.page.evaluate("document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2)")
    c = s['cards'][1]
    env.page.mouse.click(b['x'] + (c['x'] + c['w'] / 2) * sx, b['y'] + (c['y'] + c['h'] / 2) * sx)


@step(r'that upgrade is applied')
def _applied(env):
    s = wait_mode(env, 'fight', 2)
    n = env.offer[1]
    assert s['upgrades'][n] == env.up0[n] + 1, (n, env.up0, s['upgrades'])


@step(r'tour (?P<n>\d+) is under way')
def _tour(env, n):
    s = state(env)
    assert s['tour'] == int(n) and s['mode'] == 'fight' and s['alive'], s


@step(r'I charge the enemy until the run ends')
def _charge(env):
    """Walk into the nearest enemy until the armour runs out."""
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    for _ in range(1500):
        s = state(env)
        if not s['alive']: break
        keys = set()
        if s['enemies']:
            e = min(s['enemies'], key=lambda p: (p['x'] - s['x']) ** 2 + (p['y'] - s['y']) ** 2)
            dx, dy = e['x'] - s['x'], e['y'] - s['y']
            if abs(dx) > 3: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
            if abs(dy) > 3: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(40)
    hold(set())
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=T)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'the game over heading reads "Killed in action" with a tip')
def _kia(env):
    expect(env.page.locator('#gPanel h2')).to_contain_text('Killed in action')
    expect(env.page.locator('#gPanel .gtip')).to_be_visible()


@step(r'I survive until tour (?P<n>\d+)')
def _until(env, n):
    for t in range(1, int(n)):
        wait_mode(env, 'pick', t)
        pick_safely(env)
    wait_mode(env, 'fight', int(n))


@step(r'tour (?P<n>\d+) is a stasis field and the weapon is the blade')
def _stasis(env, n):
    s = state(env)
    assert s['tour'] == int(n) and s['stasis'] and s['weapon'] == 'blade', s


@step(r'the tour goes on with the player on the screen')
def _goes_on(env):
    phase(env, 'play')
    st = state(env)
    c = env.page.locator('#gCanvas').bounding_box()
    assert st['alive'], st
    # world units: the shorter side is 360, so the world is 360 high and wider than tall
    assert 0 <= st['x'] <= 360 * c['width'] / c['height'] + 1 and 0 <= st['y'] <= 361, (st, c)
