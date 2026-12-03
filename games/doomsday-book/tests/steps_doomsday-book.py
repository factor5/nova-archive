"""Steps for games/doomsday-book/tests/doomsday-book.feature (Slippage). Shared helpers and steps (turning the phone, the sound log,
game-over screen, best score) come from tests/steps/games.py and the other games' steps.
Houses are drawn in the canvas; the game state gives the layout (world origin and scale in canvas pixels), so taps go to a house's
centre. The logic scenarios load the game's own village module (games/doomsday-book/village.js) in the page."""
from playwright.sync_api import expect
from steps.common import step, T
from steps.games import state, start_playing, phase, GAME

MODS = "Promise.all([import(new URL('games/doomsday-book/village.js', location.href)), import(new URL('games/doomsday-book/tuning.js', location.href))])"
SHORT = {'runSeconds': 40}                                                 # a shorter run, so a test reaches the net opening
DEADLY = {'rise': 1, 'spreadAfter': 0.3, 'lostAfter': 1.5, 'runSeconds': 600}   # nobody tended: everyone is lost long before the net


def house_xy(env, s, i):
    b = env.page.locator('#gCanvas').bounding_box()
    sx = env.page.evaluate("document.getElementById('gCanvas').getBoundingClientRect().width / (document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2))")
    L, h = s['layout'], s['houses'][i]
    return b['x'] + (L['ox'] + h['x'] * L['s']) * sx, b['y'] + (L['oy'] + h['y'] * L['s']) * sx


def tap_house(env, i):
    env.page.mouse.click(*house_xy(env, state(env), i))
    env.i = i


@step(r'I am playing "Slippage" very fast with seed (?P<seed>\d+) and (?P<kind>a short run|a deadly plague) from the Doomsday Book book page')
def _playing(env, seed, kind):
    start_playing(env, 'Slippage', 6, int(seed), {'tuning': SHORT if kind == 'a short run' else DEADLY})


@step(r'I tap the house where the plague started')
def _tap_first(env): tap_house(env, state(env)['first'])


@step(r'the historian walks there and its fever goes down until it breaks')
def _tends(env):
    env.page.wait_for_function("__gameState().me.at===%d" % env.i, timeout=T)
    f0 = state(env)['houses'][env.i]['fever']
    env.page.wait_for_function("(s=>s.houses[%d].fever<%r||s.breaks>0)(__gameState())" % (env.i, f0), timeout=T)
    env.page.wait_for_function("__gameState().breaks>0", timeout=T)
    s = state(env)
    assert s['houses'][env.i]['state'] != 'lost' and s['me']['at'] == env.i, s


@step(r'I wait for the net to open')
def _net(env):
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=60000)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'the run ends with the heading "(?P<h>[^"]+)"')
def _heading(env, h):
    phase(env, 'over')
    expect(env.page.locator('#gPanel h2')).to_contain_text(h)


@step(r'the score is the number of villagers still alive')
def _score(env):
    s = state(env)
    alive = sum(1 for h in s['houses'] if h['state'] != 'lost')
    assert s['over'] and s['t'] >= s['runSeconds'] and env.final == alive == s['alive'] and alive >= 1, (env.final, s)
    expect(env.page.locator('#gScore')).to_have_text(str(alive))


@step(r'I tap a house that is not where she stands')
def _tap_other(env):
    s = state(env)
    tap_house(env, next(i for i, h in enumerate(s['houses']) if i != s['me']['at'] and i != s['first']))


@step(r'the historian walks to that house and stays there')
def _walked(env):
    env.page.wait_for_function("__gameState().me.at===%d" % env.i, timeout=T)
    s = state(env)
    assert s['arrivals'] == 1 and s['me']['to'] == env.i, s['me']


@step(r'I tap no house')
def _no_tap(env): env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=60000)


@step(r'the final score is 0')
def _zero(env): expect(env.page.locator('#gFinal')).to_have_text('0')


@step(r'the run ended before the net opened')
def _early(env):
    s = state(env)
    assert s['alive'] == 0 and s['t'] < s['runSeconds'] and len(s['lost']) == len(s['houses']), s


@step(r'I run (?P<count>\d+) villages with the historian tending a random house now and then')
def _villages(env, count):
    """Each village runs a full nursing phase in steps of 1/30 s. Every few seconds the historian moves to a random house (or
    stays away); every step's events and every villager's state are checked as they happen."""
    env.report = env.page.evaluate("""async count => { const [V, T] = await %s, C = T.C, r = {bad: 0, notWell: 0, spreads: 0, lost: 0, revived: 0, villages: 0, asym: 0};
      V.HOUSES.forEach((h, i) => h.n.forEach(j => { if (!V.HOUSES[j].n.includes(i)) r.asym++; }));
      for (let s = 1; s <= count; s++) {
        const v = V.makeVillage(s, C), R = V.rng(s * 7919), lost = new Set(), dt = 1 / 30; let at = -1; r.villages++;
        for (let t = 0; t < C.runSeconds; t += dt) {
          if (R() < dt / 4) at = R() < 0.2 ? -1 : Math.floor(R() * V.HOUSES.length);
          const before = v.h.map(p => p.state);
          for (const e of V.stepVillage(v, dt, at, C)) {
            if (e.type === 'spread') { r.spreads++; if (!V.HOUSES[e.from].n.includes(e.to)) r.bad++; if (before[e.to] !== 'well' || e.to === at) r.notWell++; }
            if (e.type === 'lost') { r.lost++; lost.add(e.i); }
          }
          for (const i of lost) if (v.h[i].state !== 'lost') r.revived++;
        }
      } return r; }""" % MODS, int(count))
    assert env.report['villages'] == int(count), env.report


@step(r"every house's neighbours list it as a neighbour too")
def _sym(env): assert env.report['asym'] == 0, env.report


@step(r'every time the plague passed on, it went to a house next door that was well and where she was not standing')
def _next_door(env): assert env.report['bad'] == 0 and env.report['notWell'] == 0, env.report


@step(r'the plague passed on in some of the villages')
def _some_spread(env): assert env.report['spreads'] > 0, env.report


@step(r'every villager who was lost stayed lost to the end of the run')
def _stay_lost(env): assert env.report['revived'] == 0, env.report


@step(r'villagers were lost in some of the villages')
def _some_lost(env): assert env.report['lost'] > 0, env.report


@step(r'the run goes on with the whole village on the screen')
def _village_on_screen(env):
    phase(env, 'play')
    s = state(env)
    w, h = env.page.evaluate("[document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2), document.getElementById('gCanvas').height / Math.min(devicePixelRatio, 2)]")
    L = s['layout']
    assert not s['over'] and L['ox'] >= 0 and L['oy'] >= 0 and L['ox'] + 360 * L['s'] <= w + 1 and L['oy'] + 360 * L['s'] <= h + 1, (L, w, h)
    assert w > h, (w, h)
