"""Steps for games/neuromancer/tests/neuromancer.feature (Icebreaker). Shared helpers and steps (turning the phone) come from tests/steps/games.py.
Tiles are drawn in the canvas; the game state gives the grid layout in canvas pixels, so taps go to a cell's centre.
The logic scenarios load the game's own grid module (games/neuromancer/grid.js) in the page."""
from playwright.sync_api import expect
from steps.common import step, T
from steps.games import state, start_playing, phase, GAME

GRID = "import(new URL('games/neuromancer/grid.js', location.href))"


def rot1(m): return ((m << 1) | (m >> 3)) & 15


def taps_to(m, sol):
    for q in range(4):
        if m == sol: return q
        m = rot1(m)
    raise AssertionError('tile cannot reach its solution', m, sol)


def scale(env):
    return env.page.locator('#gCanvas').bounding_box(), env.page.evaluate("document.getElementById('gCanvas').getBoundingClientRect().width / (document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2))")


def cell_xy(env, s, i):
    b, sx = scale(env)
    L, n = s['layout'], s['n']
    return b['x'] + (L['x0'] + (i % n + 0.5) * L['cs']) * sx, b['y'] + (L['y0'] + (i // n + 0.5) * L['cs']) * sx


def tap(env, s, i, times=1):
    x, y = cell_xy(env, s, i)
    for _ in range(times): env.page.mouse.click(x, y)


def wait_grid(env, g, timeout=60000):
    env.page.wait_for_function("(()=>{const s=__gameState();return s&&((s.g===%d&&s.mode==='play')||!s.alive)})()" % g, timeout=timeout)
    s = state(env)
    assert s['alive'], ('died before grid', g, s)
    return s


def solve(env):
    """Turn every unlocked path tile to its solution, starting at the entry."""
    s = state(env)
    for i in s['path']:
        c = s['cells'][i]
        if not c['lock']: tap(env, s, i, taps_to(c['m'], c['sol']))


@step(r'I am playing "Icebreaker" (?P<speed>fast|very fast) with seed (?P<seed>\d+) from the Neuromancer book page')
def _playing_seed(env, speed, seed): start_playing(env, 'Icebreaker', 3 if speed == 'fast' else 6, int(seed))


@step(r'I solve the grid')
def _solve(env):
    solve(env)


@step(r'the core is cracked, the score is 1 and the clock has more time')
def _cracked(env):
    env.page.wait_for_function("__gameState().cores===1", timeout=T)
    expect(env.page.locator('#gScore')).to_have_text('1')


@step(r'grid (?P<g>\d+) is under way')
def _grid(env, g):
    s = wait_grid(env, int(g))
    assert s['added'] > 0, ('the cracked grid should have added time', s)


@step(r'I tap the grid card until it goes')
def _tap_card(env):
    env.page.wait_for_function("__gameState().mode==='card'", timeout=T)
    b = env.page.locator('#gCanvas').bounding_box()
    for _ in range(100):
        if state(env)['mode'] != 'card': break
        env.page.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] * 0.8)
        env.page.wait_for_timeout(100)


@step(r'the card was ended by the tap')
def _by_tap(env): assert state(env)['cardEnd'] == 'tap', state(env)['cardEnd']


@step(r'I solve grids until grid (?P<g>\d+)')
def _until(env, g):
    for n in range(1, int(g)):
        wait_grid(env, n); solve(env)
    wait_grid(env, int(g))


@step(r'I wait for the clock to run out')
def _run_out(env):
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=60000)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'the run ends with the heading "(?P<h>[^"]+)" and a tip')
def _heading(env, h):
    phase(env, 'over')
    expect(env.page.locator('#gPanel h2')).to_contain_text(h)
    expect(env.page.locator('#gPanel .gtip')).to_be_visible()


@step(r'I tap a tile that is not locked')
def _tap_free(env):
    s = state(env)
    env.i = next(i for i, c in enumerate(s['cells']) if not c['lock'] and not c['black'])
    env.before = s['cells'][env.i]['m']
    tap(env, s, env.i)


@step(r'that tile has turned a quarter turn clockwise')
def _turned(env):
    assert state(env)['cells'][env.i]['m'] == rot1(env.before)


@step(r'I tap a locked tile')
def _tap_locked(env):
    s = state(env)
    env.i = next(i for i, c in enumerate(s['cells']) if c['lock'])
    env.before, env.breakers = s['cells'][env.i]['m'], s['breakers']
    tap(env, s, env.i)


@step(r'that tile has not turned and is still locked')
def _not_turned(env):
    c = state(env)['cells'][env.i]
    assert c['m'] == env.before and c['lock'], c


@step(r'I press and hold that tile')
def _hold(env):
    x, y = cell_xy(env, state(env), env.i)
    m = env.page.mouse
    m.move(x, y); m.down()
    env.page.wait_for_function("!__gameState().cells[%d].lock" % env.i, timeout=T)
    m.up()


@step(r'it is no longer locked and one icebreaker is spent')
def _broken(env):
    s = state(env)
    assert not s['cells'][env.i]['lock'] and s['breakers'] == env.breakers - 1, s['breakers']


@step(r'black ICE has gone live')
def _armed(env):
    env.page.wait_for_function("__gameState().armed", timeout=T)
    assert any(c['black'] for c in state(env)['cells'])


@step(r'I turn tiles so that the live line touches the black ICE')
def _touch(env):
    """Plan in the page with the game's own grid logic: solve from the entry, and at the first path tile that can point into
    black ICE while it is live, turn it that way."""
    s = state(env)
    taps = env.page.evaluate("""async s => { const G = await %s;
      const g = {n: s.n, r0: s.r0, r1: s.r1, path: s.path, cells: s.cells.map(c => ({...c}))}, taps = [];
      for (const i of g.path) {
        const c = g.cells[i];
        if (c.lock) continue;
        let m = c.m;
        for (let q = 1; q < 4; q++) { m = G.rot1(m); const old = c.m; c.m = m; const hit = G.touches(g, G.live(g)); c.m = old; if (hit) { taps.push([i, q]); return taps; } }
        let q = 0; while (c.m !== c.sol) { c.m = G.rot1(c.m); q++; }
        if (q) taps.push([i, q]);
      }
      return null; }""" % GRID, s)
    assert taps, 'no way to touch black ICE on this grid: choose another seed'
    for i, q in taps: tap(env, s, i, q)


@step(r'I generate (?P<count>\d+) grids of each size with locked and black ICE')
def _generate(env, count):
    env.report = env.page.evaluate("""async count => { const G = await %s; const r = {unsolved: 0, wrongLock: 0, blackOnPath: 0, badStart: 0, grids: 0};
      for (const n of [4, 5, 6]) for (let s = 1; s <= count; s++) {
        const g = G.makeGrid(G.gridSeed(s, n * 100), {n, locked: 4, black: 3}); r.grids++;
        const lv0 = G.live(g); if (G.solved(g, lv0) || G.touches(g, lv0)) r.badStart++;
        for (const i of g.path) { const c = g.cells[i]; if (c.black) r.blackOnPath++; if (c.lock && c.m !== c.sol) r.wrongLock++; c.m = c.sol; }
        const lv = G.live(g); if (!G.solved(g, lv) || G.touches(g, lv)) r.unsolved++;
      } return r; }""" % GRID, int(count))
    assert env.report['grids'] == 3 * int(count), env.report


@step(r'each grid is solved by turning its path tiles to the solution')
def _all_solved(env): assert env.report['unsolved'] == 0, env.report


@step(r'no locked tile on a solution path is turned the wrong way')
def _locks_ok(env): assert env.report['wrongLock'] == 0, env.report


@step(r'no black ICE sits on a solution path')
def _black_ok(env): assert env.report['blackOnPath'] == 0, env.report


@step(r'no grid starts solved or with a live line touching black ICE')
def _start_ok(env): assert env.report['badStart'] == 0, env.report


@step(r'I let creeping ICE lock every tile it can on (?P<count>\d+) generated grids')
def _creep(env, count):
    env.report = env.page.evaluate("""async count => { const G = await %s; let bad = 0, picks = 0;
      for (let s = 1; s <= count; s++) {
        const g = G.makeGrid(G.gridSeed(s, 7), {n: 6, locked: 4, black: 3}), R = G.rng(s);
        for (;;) { const i = G.creepPick(g, R); if (i < 0) break; const c = g.cells[i]; picks++;
          if (c.path || c.black || c.lock) { bad++; break; } c.lock = true; }
      } return {bad, picks}; }""" % GRID, int(count))


@step(r'it never picks a tile on the solution path, black ICE or a tile already locked')
def _creep_ok(env): assert env.report['bad'] == 0 and env.report['picks'] > 0, env.report


@step(r'the run goes on with the whole grid on the screen')
def _goes_on(env):
    phase(env, 'play')
    s = state(env)
    w, h = env.page.evaluate("[document.getElementById('gCanvas').width / Math.min(devicePixelRatio, 2), document.getElementById('gCanvas').height / Math.min(devicePixelRatio, 2)]")
    L, n = s['layout'], s['n']
    assert s['alive'] and L['x0'] >= 0 and L['y0'] >= 0 and L['x0'] + n * L['cs'] <= w + 1 and L['y0'] + n * L['cs'] <= h + 1, (L, w, h)
