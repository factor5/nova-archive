"""Steps for games/doomsday-book/tests/doomsday-book.feature (Hold the Bleed). Shared helpers and steps (turning the phone, the
sound log, game-over screen, best score) come from tests/steps/games.py and the other games' steps.
The board and the cards are drawn in the canvas; the game state gives every house's, road's and card's position in canvas
pixels (state().ui.w is the canvas width in those pixels), so taps go to their centres. The logic scenarios load the game's own
rules (games/doomsday-book/village.js) in the page and play many runs."""
from playwright.sync_api import expect
from steps.common import step, T
from steps.common import go_book
from steps.games import state, start_playing, phase, hook, beta_on, BOOK_OF, GAME

MODS = "Promise.all([import(new URL('games/doomsday-book/village.js', location.href)), import(new URL('games/doomsday-book/tuning.js', location.href))])"
NONE = {'board': 0, 'tend': 0, 'move': 0, 'bury': 0, 'seal': 0, 'grief': 0}
TUNING = {   # test tuning only: which cards are in the deck, and how long a run is
    'a short run of Board up cards': {'days': 3, 'deck': dict(NONE, board=4)},
    'a deck of Move cards': {'deck': dict(NONE, move=4)},
    'a deck of only grief': {'deck': dict(NONE, grief=4)},
    'a deadly plague': {'days': 40, 'deathsPerNight': 9, 'deck': dict(NONE, board=60)},   # cards never played; grief cannot fill a hand
}


def tap(env, x, y):
    """Tap at (x, y) in canvas pixels."""
    b = env.page.locator('#gCanvas').bounding_box()
    sx = b['width'] / state(env)['ui']['w']
    env.page.mouse.click(b['x'] + x * sx, b['y'] + y * sx)


def tap_card(env, kind):
    s = state(env)
    slot = next(j for j, c in enumerate(s['hand']) if c['kind'] == kind)
    c = s['ui']['cards'][slot]
    tap(env, c['x'], c['y'])
    env.page.wait_for_function("__gameState().sel===%d" % slot, timeout=T)


def end_day(env):
    s = state(env)
    e = s['ui']['end']
    tap(env, e['x'], e['y'])
    env.page.wait_for_function("(s=>s.ended||(s.mode==='day'&&s.day>%d))(__gameState())" % s['day'], timeout=T * 3)


@step(r'I am playing "Hold the Bleed"(?: (?P<fast>very fast))? with seed (?P<seed>\d+) and (?P<kind>a short run of Board up cards|a deck of Move cards|a deck of only grief|a deadly plague) from the Doomsday Book book page')
def _playing(env, fast, seed, kind):
    if kind == 'a deck of only grief':   # the run ends at the first dawn, so it never stays in the play phase
        hook(env, 1, int(seed), {'tuning': TUNING[kind]})
        beta_on(env)
        go_book(env, BOOK_OF['Hold the Bleed'])
        env.page.click('#playBtn')
        phase(env, 'start')
        env.page.click('#gPanel button:text-is("Start")')
        return
    start_playing(env, 'Hold the Bleed', 8 if fast else 1, int(seed), {'tuning': TUNING[kind]})


@step(r'I play a Board up card on the road the first arrow runs along')
def _board(env):
    s = state(env)
    env.road = s['arrows'][0]['road']
    tap_card(env, 'board')
    r = state(env)['roads'][env.road]
    tap(env, r['x'], r['y'])
    env.page.wait_for_function("__gameState().boarded[%d]" % env.road, timeout=T)


@step(r'that road is boarded and no arrow runs along it')
def _boarded(env):
    s = state(env)
    assert s['boarded'][env.road] and all(a['road'] != env.road for a in s['arrows']), s['arrows']
    assert len(s['hand']) == 3 and s['sel'] == -1, s['hand']


@step(r'I end the day')
def _end(env): end_day(env)


@step(r'the plague spread at dusk and day 2 begins')
def _day2(env):
    s = state(env)
    assert s['day'] == 2 and s['mode'] == 'day' and len(s['hand']) == 4, s
    assert any(e['type'] == 'spread' for e in s['history'][0]['ev']), s['history']


@step(r'I end every day (?:until the net opens|without playing a card)')
def _end_all(env):
    for _ in range(60):
        if state(env)['ended']:
            break
        end_day(env)
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=T)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'the run ends with the heading "(?P<h>[^"]+)"')
def _heading(env, h):
    phase(env, 'over')
    expect(env.page.locator('#gPanel h2')).to_contain_text(h)


@step(r'the score is the number of villagers still alive')
def _score(env):
    s = state(env)
    alive = sum(h['n'] for h in s['houses'] if h['state'] in ('well', 'sick', 'sealed'))
    assert s['over'] == 'net' and s['day'] == s['days'] and env.final == alive == s['alive'] and alive >= 1, (env.final, s['over'], alive)
    expect(env.page.locator('#gScore')).to_have_text(str(alive))


@step(r'I tap a Move card, then a well family, then an empty house')
def _move(env):
    tap_card(env, 'move')
    s = state(env)
    env.src = next(i for i, h in enumerate(s['houses']) if h['state'] == 'well' and h['n'] > 0)
    env.dst = next(i for i, h in enumerate(s['houses']) if h['state'] == 'empty')
    env.n = s['houses'][env.src]['n']
    tap(env, s['houses'][env.src]['x'], s['houses'][env.src]['y'])
    env.page.wait_for_function("__gameState().moveFrom===%d" % env.src, timeout=T)
    tap(env, s['houses'][env.dst]['x'], s['houses'][env.dst]['y'])
    env.page.wait_for_function("__gameState().houses[%d].state==='empty'" % env.src, timeout=T)


@step(r'the family lives in the house that was empty, and its old house is empty')
def _moved(env):
    h = state(env)['houses']
    assert h[env.dst]['state'] == 'well' and h[env.dst]['n'] == env.n and h[env.src]['n'] == 0, (h[env.src], h[env.dst])


@step(r'the Move card has left the hand')
def _hand(env):
    s = state(env)
    assert len(s['hand']) == 3 and s['sel'] == -1 and s['moveFrom'] == -1 and s['discard'] == 1, s['hand']


@step(r'I play (?P<count>\d+) runs with random cards on random targets')
def _runs(env, count):
    """Each run is played to its end with the game's own rules. Each day a random number of cards from the hand are played on
    random targets (some cannot go there and are refused); every dusk and every play is checked as it happens."""
    env.report = env.page.evaluate("""async count => { const [V, T] = await %s, C = T.C;
      const r = {runs: 0, notArrows: 0, badSpread: 0, multi: 0, badSource: 0, noSpread: 0, griefWrong: 0, buryWrong: 0, buries: 0,
        cardsWrong: 0, revived: 0, noDeaths: 0, aliveWrong: 0};
      const total = V.HOUSES.reduce((s, h) => s + h.n, 0);
      for (let s = 1; s <= count; s++) {
        const run = V.newRun(s, C), R = V.rng(s * 7919), kept = V.allCards(run).filter(c => c.kind !== 'grief').map(c => c.id);
        const start = V.allCards(run).length; let spread = 0, lastAlive = V.alive(run); r.runs++;
        const check = () => { const now = V.allCards(run).map(c => c.id);   // every card once; the action cards never lost
          if (new Set(now).size !== now.length || now.length !== start + run.griefAdded - run.griefRemoved || kept.some(id => !now.includes(id))) r.cardsWrong++; };
        while (!run.over) {
          for (let k = R() * 6 | 0; k > 0 && run.hand.length; k--) {
            const slot = R() * run.hand.length | 0, kind = run.hand[slot].kind, n = V.HOUSES.length;
            const t = kind === 'board' ? {road: R() * V.ROADS.length | 0} : kind === 'move' ? {from: R() * n | 0, to: R() * n | 0} : {house: R() * n | 0};
            const griefBefore = V.allCards(run).filter(c => c.kind === 'grief').length;
            const ev = V.play(run, slot, t);
            if (ev && kind === 'bury') { r.buries++;
              const after = V.allCards(run).filter(c => c.kind === 'grief').length;
              if (after !== Math.max(0, griefBefore - 1)) r.buryWrong++; }
            check();
          }
          const shown = JSON.stringify(V.arrows(run)), before = run.h.map(p => ({...p})), boarded = run.boarded.slice();
          const griefBefore = run.griefAdded;
          const ev = V.dusk(run), sp = ev.filter(e => e.type === 'spread');
          if (JSON.stringify(sp.map(({type, ...a}) => a)) !== shown) r.notArrows++;
          const from = {};
          for (const e of sp) { spread++;
            const [a, b] = V.ROADS[e.road];
            if (boarded[e.road] || !((a === e.from && b === e.to) || (a === e.to && b === e.from)) || before[e.to].state !== 'well' || before[e.to].n < 1) r.badSpread++;
            const st = before[e.from].state; if (st !== 'sick' && st !== 'dead') r.badSource++;
            if (st === 'sick') { from[e.from] = (from[e.from] || 0) + 1; if (from[e.from] > 1) r.multi++; } }
          const deaths = ev.filter(e => e.type === 'death').length;
          if (run.griefAdded - griefBefore !== deaths * C.griefPerDeath) r.griefWrong++;
          check();
          const a = V.alive(run); if (a > lastAlive || a !== total - run.deaths) r.revived++; lastAlive = a;
          if (!run.over) V.dawn(run);
          check();
        }
        if (!spread) r.noSpread++;
        if (!run.deaths) r.noDeaths++;
      } return r; }""" % MODS, int(count))
    assert env.report['runs'] == int(count), env.report


@step(r'every dusk spread exactly along the arrows shown before it')
def _arrows(env): assert env.report['notArrows'] == 0, env.report


@step(r'every spread went along an open road to a well house with people in it')
def _open(env): assert env.report['badSpread'] == 0, env.report


@step(r'a sick house spread to at most one house, and a sealed, well or empty house to none')
def _sources(env): assert env.report['multi'] == 0 and env.report['badSource'] == 0, env.report


@step(r'the plague spread in most runs')
def _spread_most(env): assert env.report['noSpread'] < env.report['runs'] / 2, env.report   # a Seal on day 1 can stop it at once


@step(r'every dusk added one grief card for each death')
def _grief(env): assert env.report['griefWrong'] == 0, env.report


@step(r'every Bury took one grief card away while there was one')
def _bury(env): assert env.report['buryWrong'] == 0 and env.report['buries'] > 0, env.report


@step(r'the cards in the draw pile, hand and discards are always the starting deck plus the grief added, less the grief taken')
def _cards(env): assert env.report['cardsWrong'] == 0, env.report


@step(r'no one who died came back')
def _dead(env): assert env.report['revived'] == 0, env.report


@step(r'people died in every run')
def _deaths(env): assert env.report['noDeaths'] == 0, env.report


@step(r'the final score is 0')
def _zero(env): expect(env.page.locator('#gFinal')).to_have_text('0')


@step(r'the run ended before the net opened, with no one left alive')
def _early(env):
    s = state(env)
    assert s['over'] == 'silent' and s['alive'] == 0 and s['day'] < s['days'] and s['deaths'] == s['total'], s


@step(r'the run goes on with the whole village and the cards on the screen')
def _on_screen(env):
    phase(env, 'play')
    s = state(env)
    u = s['ui']
    assert not s['ended'] and u['w'] > u['h'], u
    assert u['ox'] >= 0 and u['oy'] >= 0 and u['ox'] + 360 * u['s'] <= u['w'] + 1 and u['oy'] + 360 * u['s'] <= u['h'] + 1, u
    for c in u['cards'] + [u['end']]:
        assert c['x'] - c['w'] / 2 >= 0 and c['x'] + c['w'] / 2 <= u['w'] + 1 and c['y'] + c['h'] / 2 <= u['h'] + 1, c
        # no card over the village
        assert c['x'] - c['w'] / 2 >= u['ox'] + 360 * u['s'] or c['y'] - c['h'] / 2 >= u['oy'] + 360 * u['s'], (c, u)
