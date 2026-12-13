"""Steps for games/doomsday-book/tests/doomsday-book.feature (The Weight of the Living). Shared helpers and steps (turning the
phone, the game buttons, the best score) come from tests/steps/games.py.
The panel is HTML over the Phaser map: its buttons carry their action as data attributes (data-act="tend" data-villager="7";
view-only buttons carry data-ui), so steps click those. window.__gameState() returns the simulation state with the view's
phase ('dawn', 'day', 'dusk', 'reckoning') and ui (busy, sel, points: each place's screen point in page pixels; card: the title card scene's Phaser status, for failure messages).
A later start is built by replaying the real simulation with tests/start-state.mjs and passed as __gameTest.game.state."""
import json, os, subprocess, time
from playwright.sync_api import expect, TimeoutError as PlaywrightTimeout
from steps.common import step, T
from steps.games import state, start_playing, phase, GAME

HERE = os.path.dirname(os.path.abspath(__file__))
TITLE = 'The Weight of the Living'


def js_export(module, name):
    """A plain-data export of one of the game's modules, read with Node (never copied into the tests)."""
    return json.loads(subprocess.run(['node', '--input-type=module', '-e',
        "import * as M from './%s'; process.stdout.write(JSON.stringify(M[%s]))" % (module, json.dumps(name))],
        cwd=os.path.join(HERE, '..'), capture_output=True, text=True, check=True).stdout)


TUNING = js_export('sim/tuning.js', 'default')
HALF = lambda h: round(h * 2)


def start_state(seed, days, *changes):
    out = subprocess.run(['node', os.path.join(HERE, 'start-state.mjs'), str(seed), str(days), *changes],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def view(env, cond, timeout=T, polling='raf'):
    """Wait until the view is in a condition (JS over s = __gameState()) and no animation is playing.
    polling: 'raf' checks on each animation frame (Playwright's default), a number checks every that many ms."""
    env.page.wait_for_function("(s=>s&&!s.ui.busy&&(%s))(__gameState())" % cond, timeout=timeout, polling=polling)
    return state(env)


def act(env, sel):
    env.page.click('#gLayer ' + sel)


def sick_villager(s): return next(v for v in s['people'] if v['state'] == 'sick')


@step(r'I am playing "The Weight of the Living"(?P<fast> very fast)? with seed (?P<seed>\d+) from the Doomsday Book book page(?:, starting on (?:day (?P<day>\d+)|(?P<last>the last day))(?P<med> after medicine ran out)?)?')
def _playing(env, fast, seed, day=None, last=None, med=None):
    opts = {}
    if last: day = TUNING['days']   # the run's length is tuning: never written in the scenario
    if day:
        opts['state'] = start_state(seed, int(day) - 1, *(['medicine=0'] if med else []))
    start_playing(env, TITLE, 8 if fast else 1, int(seed), opts)
    # Checked on a timer, not on animation frames: in CI this wait timed out although the view was ready when it gave up
    # (issue #94), so frame-based checks may stall there. If it still times out, the message says how long it waited.
    t0 = time.monotonic()
    try:
        env.start = view(env, "s.phase==='dawn'", timeout=T * 3, polling=100)
    except PlaywrightTimeout:
        waited = time.monotonic() - t0
        s = state(env) or {}
        ui = s.get('ui') or {}
        raise AssertionError('the first dawn was not ready after %.1f s: phase=%r simPhase=%r busy=%r card=%r console errors=%r' % (
            waited, s.get('phase'), s.get('simPhase'), ui.get('busy'), ui.get('card'), env.console_errors)) from None


@step(r'motion is allowed')
def _motion(env): env.page.emulate_media(reduced_motion='no-preference')


@step(r'the dawn report names the sick villager')
def _report(env):
    v = sick_villager(env.start)
    rep = env.page.locator('#gLayer .rep[data-place="%s"]' % v['home'])
    expect(rep.first).to_contain_text('fell sick')


@step(r'I give a work order to carry food from a willing household')
def _order(env):
    act(env, '[data-ui=pick][data-kind=carry]')
    act(env, '.dbmodal [data-ui=pickTarget][data-target=east]')
    s = state(env)
    frm = next(h for h in s['households'] if s['households'][h]['willingness'] <= s['coop']
               and env.page.locator('#gLayer .dbmodal [data-act=order][data-from=%s]:not(.off)' % h).count())
    env.order_from = frm
    act(env, '.dbmodal [data-act=order][data-from=%s]' % frm)
    view(env, "s.orders.length===1&&!s.ui.picker")


@step(r'the order is listed in the dawn panel')
def _listed(env):
    expect(env.page.locator('#gLayer .ord')).to_have_count(1)
    o = state(env)['orders'][0]
    assert o['from'] == env.order_from and o['kind'] == 'carry', o


@step(r'I start the day')
def _start_day(env):
    act(env, '[data-act=startDay]')
    env.day = view(env, "s.phase==='day'")


@step(r"I walk to the sick villager's home(?P<ex> and examine it)?")
def _walk(env, ex=None):
    v = sick_villager(state(env))
    env.sick = v
    tap_place(env, v['home'])
    act(env, '[data-act=walk][data-to="%s"]' % v['home'])
    env.walked = view(env, "s.at===%s" % json.dumps(v['home']))
    if ex:
        act(env, '[data-act=examine][data-household="%s"]' % v['home'])
        view(env, "s.hours<%d" % env.walked['hours'])


def tap_place(env, pid):
    """Taps a place on the Phaser map at its screen point from the test hook, and waits for the panel to show it."""
    pt = state(env)['ui']['points'][pid]
    env.page.mouse.click(pt['x'], pt['y'])
    view(env, "s.ui.sel===%s" % json.dumps(pid))


@step(r'the hours left went down by the walk and the examination')
def _hours_spent(env):
    s, before = state(env), env.day
    walk = before['hours'] - env.walked['hours']
    assert walk > 0, walk
    assert s['hours'] == before['hours'] - walk - HALF(TUNING['cost']['examine']), (s['hours'], before['hours'], walk)


@step(r'I tend the sick villager')
def _tend(env):
    act(env, '[data-act=tend][data-villager="%d"]' % env.sick['id'])
    view(env, "s.people[%d].tended" % env.sick['id'])


@step(r"the hours and the medicine went down by Tend's cost")
def _tend_cost(env):
    s = state(env)
    assert s['hours'] == env.walked['hours'] - HALF(TUNING['cost']['tend']), (s['hours'], env.walked['hours'])
    assert s['medicine'] == env.walked['medicine'] - 1


@step(r'the sick villager is marked tended today')
def _tended(env):
    expect(env.page.locator('#gLayer [data-villager-row="%d"]' % env.sick['id'])).to_contain_text('tended today')


@step(r'I end the day')
def _end_day(env):
    act(env, '[data-act=endDay]')
    view(env, "s.phase==='dusk'", timeout=T * 3)


@step(r"the dusk screen lists the evening's events")
def _dusk(env):
    s = state(env)
    assert s['ui']['dusk']['lines'], s['ui']['dusk']
    expect(env.page.locator('#gLayer .dl').first).to_be_visible()
    expect(env.page.locator('#gLayer [data-ui=sleep]')).to_be_visible()


@step(r'the dusk screen shows at once, with no title card')
def _dusk_now(env):
    s = state(env)
    assert s['phase'] == 'dusk' and not s['ui']['busy'], (s['phase'], s['ui']['busy'])


@step(r'I sleep until dawn')
def _sleep(env):
    act(env, '[data-ui=sleep]')
    view(env, "s.phase==='dawn'||s.phase==='reckoning'", timeout=T * 3)


@step(r'day 2 dawns with a full day of hours at the Sick-house')
def _day2(env):
    s = state(env)
    assert s['day'] == 2 and s['phase'] == 'dawn' and s['at'] == 'sick' and s['hours'] == HALF(TUNING['hours']), (s['day'], s['at'], s['hours'])
    expect(env.page.locator('#gLayer [data-act=startDay]')).to_be_visible()


@step(r'the reckoning shows')
def _reckoning(env):
    s = view(env, "s.phase==='reckoning'")
    assert s['end']['reason'] == 'net', s['end']
    expect(env.page.locator('#gLayer [data-ui=continue]')).to_be_visible()
    phase(env, 'play')


@step(r'I continue past the reckoning')
def _continue(env):
    env.living = state(env)['ui']['living']
    act(env, '[data-ui=continue]')
    phase(env, 'over')


@step(r'the run ends with the heading "(?P<h>[^"]+)" and the living as the score')
def _over(env, h):
    expect(env.page.locator('#gPanel h2')).to_have_text(h)
    expect(env.page.locator(GAME + ' .gscore')).to_contain_text('Living')
    env.final = int(env.page.locator('#gFinal').inner_text())
    assert env.final == env.living and env.final >= 1, (env.final, env.living)
    expect(env.page.locator('#gPanel .gdetail')).to_contain_text('households whole')


@step(r'the dawn panel shows the card "(?P<t>[^"]+)" in place of the tabs, and the day cannot start yet')
def _card(env, t):
    expect(env.page.locator('#gLayer .dilemma h2')).to_have_text(t)
    expect(env.page.locator('#gLayer .dbtabs')).to_have_count(0)
    assert state(env)['cards'] == ['chest']
    # a button the rules refuse is marked aria-disabled but stays tappable, so the tap shows the reason
    env.page.click('#gLayer [data-act=startDay]', force=True)
    view(env, "s.ui.msg.length>0")
    assert state(env)['phase'] == 'dawn'


@step(r'I choose "(?P<label>[^"]+)" on the card')
def _choose(env, label):
    env.page.click('#gLayer .dilemma button:has-text("%s")' % label)
    view(env, "s.cards.length===0")


def open_tab(env, tab):
    """The panel's open tab, as the view state and as the lit tab button."""
    assert state(env)['ui']['tab'] == tab
    expect(env.page.locator('#gLayer .dbtab.open[data-tab=%s]' % tab)).to_have_attribute('aria-selected', 'true')


@step(r'the tabs appear with Report open')
def _tabs_back(env): open_tab(env, 'report')


@step(r'I open the (?P<tab>Report|Actions) tab')
def _open_tab(env, tab):
    act(env, '.dbtab[data-tab=%s]' % tab.lower())
    view(env, "s.ui.tab===%s" % json.dumps(tab.lower()))


@step(r'the Report tab is open with the dawn report and no work orders')
def _report_open(env):
    open_tab(env, 'report')
    expect(env.page.locator('#gLayer .rep').first).to_be_visible()
    expect(env.page.locator('#gLayer [data-ui=pick]')).to_have_count(0)


@step(r"I tap the sick villager's line in the report")
def _tap_line(env):
    env.sick = sick_villager(state(env))
    act(env, '.rep[data-place="%s"]' % env.sick['home'])
    view(env, "s.ui.sel===%s" % json.dumps(env.sick['home']))


@step(r"the Actions tab is open with the Pin button for the sick villager's home")
def _pin_shown(env):
    open_tab(env, 'actions')
    home = env.sick['home']
    expect(env.page.locator('#gLayer [data-act=pin][data-pin-kind=household][data-pin-id="%s"]' % home)).to_be_visible()
    expect(env.page.locator('#gLayer .rep')).to_have_count(0)


@step(r'the Actions tab is open')
def _actions_open(env):
    open_tab(env, 'actions')
    expect(env.page.locator('#gLayer .rep')).to_have_count(0)


@step(r"the medicine is the chest's doses and the day can start")
def _chest(env):
    s = state(env)
    assert s['medicine'] == TUNING['chest'], s['medicine']
    expect(env.page.locator('#gLayer .dilemma')).to_have_count(0)
    _start_day(env)


def boxes(env):
    return env.page.evaluate("""['.dbm','.dbp'].map(s=>{const r=document.querySelector('#gLayer '+s).getBoundingClientRect();
      return {x:r.x,y:r.y,w:r.width,h:r.height}})""")


@step(r'the panel is below the map')
def _below(env):
    m, p = boxes(env)
    assert p['y'] >= m['y'] + m['h'] - 1 and p['w'] > 200 and m['h'] > 150, (m, p)


@step(r'the panel is beside the map')
def _beside(env):
    env.page.wait_for_function("(()=>{const m=document.querySelector('#gLayer .dbm').getBoundingClientRect(),p=document.querySelector('#gLayer .dbp').getBoundingClientRect();return p.x>=m.x+m.width-1})()", timeout=T)
    m, p = boxes(env)
    assert p['x'] >= m['x'] + m['w'] - 1 and m['h'] > 150 and p['h'] > 150, (m, p)


@step(r'the run is where it was')
def _same(env):
    s = state(env)
    assert s['day'] == env.walked['day'] and s['hours'] == env.walked['hours'] and s['at'] == env.walked['at'] and s['phase'] == 'day', s
    expect(env.page.locator('#gLayer [data-act=endDay]')).to_be_visible()


@step(r"the game's panel is hidden")
def _panel_hidden(env):
    phase(env, 'paused')
    expect(env.page.locator('#gLayer')).to_be_hidden()


@step(r"the game's panel shows again")
def _panel_back(env):
    phase(env, 'play')
    expect(env.page.locator('#gLayer .dbp')).to_be_visible()


@step(r'I tap the (?P<place>Farm) on the map')
def _tap_map(env, place): tap_place(env, {'Farm': 'farm'}[place])


@step(r'the Actions tab is open on the (?P<place>Farm)')
def _actions_on(env, place):
    open_tab(env, 'actions')
    _shows(env, place)


@step(r'the panel shows the (?P<place>Farm) with a button to walk there')
def _shows(env, place):
    expect(env.page.locator('#gLayer .dbp h2')).to_have_text(place)
    expect(env.page.locator('#gLayer [data-act=walk][data-to=farm]')).to_be_visible()


@step(r'I hold the phone upright')
def _upright(env): env.page.set_viewport_size({'width': 360, 'height': 740})


@step(r'the top bar shows the whole title and no score')
def _title_whole(env):
    expect(env.page.locator(GAME + ' .gscore')).to_be_hidden(timeout=T)
    view(env, "(t => t.scrollWidth <= t.clientWidth)(document.querySelector('#gameRoot .gtitle'))", polling=100)


@step(r'the header strip is tall enough for the living and the best')
def _strip_tall(env):
    # the third line is drawn on the canvas by scenes/map.js when the strip's box is at least 56 px tall (issue #90)
    view(env, "document.querySelector('#gameRoot .dbh').getBoundingClientRect().height >= 56", polling=100)


@step(r'the top bar shows the score')
def _score_shown(env): expect(env.page.locator(GAME + ' .gscore')).to_be_visible(timeout=T)
