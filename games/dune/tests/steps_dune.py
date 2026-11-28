"""Steps for games/dune/tests/dune.feature (Spice Run). Shared helpers come from tests/steps/games.py."""
from playwright.sync_api import expect
from steps.common import step, T
from steps.games import state, phase, GAME


@step(r'I hold the right arrow key for a moment')
def _hold_right(env):
    env.x0 = state(env)['x']
    env.page.keyboard.down('ArrowRight'); env.page.wait_for_timeout(600); env.page.keyboard.up('ArrowRight')


@step(r'the player has moved (?P<d>right|left)')
def _moved(env, d):
    x = state(env)['x']
    assert (x > env.x0 + 10) if d == 'right' else (x < env.x0 - 10), (env.x0, x)


@step(r'I drag far to the left on the play area and hold')
def _drag(env):
    env.x0 = state(env)['x']
    b = env.page.locator('#gCanvas').bounding_box()
    cx, cy = b['x'] + b['width'] * 0.6, b['y'] + b['height'] * 0.6
    m = env.page.mouse
    m.move(cx, cy); m.down(); m.move(cx - 120, cy, steps=6)
    env.page.wait_for_timeout(500)


@step(r"the noise meter is above the worm's hearing level")
def _loud(env):
    n = state(env)['noise']; env.page.mouse.up()
    assert n > 0.3, n


@step(r'I wait for the run to end')
def _until_over(env):
    """Walk to the nearest spice once (so the score is above 0), then stand still until the storm or the worm ends the run."""
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    for _ in range(600):
        s = state(env)
        if not s['alive'] or s['score'] >= 1: break
        sp = min(s['spice'], key=lambda p: (p['x'] - s['x']) ** 2 + (p['y'] - s['y']) ** 2)
        dx, dy = sp['x'] - s['x'], sp['y'] - s['y']
        keys = set()
        if abs(dx) > 4: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
        if abs(dy) > 4: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(40)
    hold(set())
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=60000)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'I turn the phone to landscape')
def _landscape(env):
    env.page.set_viewport_size({'width': 844, 'height': 390})
    env.page.wait_for_timeout(600)


@step(r'the game is still running with the player on the screen')
def _still_running(env):
    phase(env, 'play')
    st = state(env)
    c = env.page.locator('#gCanvas').bounding_box()
    assert st['alive'] and st['y'] > st['storm'], st
    # world units: the shorter side is 360, so the world is 360 high and wider than tall
    assert 0 <= st['x'] <= 360 * c['width'] / c['height'] + 1 and 0 <= st['y'] <= 361, (st, c)


@step(r'the play area fills the wider screen')
def _wide(env):
    c = env.page.locator('#gCanvas').bounding_box()
    assert c['width'] >= 844 - 80 and c['width'] > c['height'], c


def drag_from_middle(env, dx, at=0.5):
    b = env.page.locator('#gCanvas').bounding_box()
    cx, cy = b['x'] + b['width'] * at, b['y'] + b['height'] * 0.6
    env.page.mouse.move(cx, cy); env.page.mouse.down(); env.page.mouse.move(cx + dx, cy, steps=6)
    return cx + dx, cy


@step(r'I drag far to the right, then move my thumb back a little to the left and hold')
def _drag_turn(env):
    # start at 20% of the width, push 260 px right (past the 110 px edge, so the base follows),
    # then come back 200 px: a clear left drag if the base followed (a fixed base would still be 60 px to the left of the thumb)
    x, y = drag_from_middle(env, 140, at=0.2)
    env.page.mouse.move(x + 120, y, steps=6)
    env.page.wait_for_timeout(200)
    env.x0 = state(env)['x']
    env.page.mouse.move(x + 120 - 200, y, steps=4)
    env.page.wait_for_timeout(500)


@step(r'the player has moved left since the turn')
def _left_since(env):
    x = state(env)['x']; env.page.mouse.up()
    assert x < env.x0 - 10, (env.x0, x)
