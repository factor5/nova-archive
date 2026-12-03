"""Steps for games/dune/tests/dune.feature (Spice Run). Shared helpers and steps (moving, turning the phone) come from tests/steps/games.py."""
from playwright.sync_api import expect, TimeoutError as PwTimeout
from steps.common import step, T
from steps.games import state, phase, start_playing, audio, GAME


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


def walk_to_spice(env, done):
    """Walk silently (arrow keys) to the nearest spice until done(state) is true or the run ends."""
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    for _ in range(600):
        s = state(env)
        if not s['alive'] or done(s): break
        sp = min(s['spice'], key=lambda p: (p['x'] - s['x']) ** 2 + (p['y'] - s['y']) ** 2)
        dx, dy = sp['x'] - s['x'], sp['y'] - s['y']
        keys = set()
        if abs(dx) > 4: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
        if abs(dy) > 4: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(40)
    hold(set())


@step(r'I wait for the run to end')
def _until_over(env):
    """Walk to the nearest spice once (so the score is above 0), then stand still until the storm or the worm ends the run."""
    walk_to_spice(env, lambda s: s['score'] >= 1)
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=60000)
    env.final = int(env.page.locator('#gFinal').inner_text())


@step(r'the game is still running with the player on the screen')
def _still_running(env):
    phase(env, 'play')
    st = state(env)
    c = env.page.locator('#gCanvas').bounding_box()
    assert st['alive'] and st['y'] > st['storm'], st
    # world units: the shorter side is 360, so the world is 360 high and wider than tall
    assert 0 <= st['x'] <= 360 * c['width'] / c['height'] + 1 and 0 <= st['y'] <= 361, (st, c)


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
    # wait for the game to move the player, not a fixed time: on a loaded machine half a second can be a single frame (CI on #47).
    # A fixed base would keep the drag to the right, so the player would never come back left and the next step fails
    try: env.page.wait_for_function(f'__gameState().x < {env.x0 - 10} || !__gameState().alive', timeout=8000)
    except PwTimeout: pass


@step(r'the player has moved left since the turn')
def _left_since(env):
    x = state(env)['x']; env.page.mouse.up()
    assert x < env.x0 - 10, (env.x0, x)


@step(r'the game has the silent ring (?P<v>on|off)')
def _ring(env, v):
    phase(env, 'play')
    st = state(env)
    assert st['ring'] == (v == 'on'), st
    env.joy0 = getattr(env, 'joy0', None) or st['joyR']


@step(r'the game shows the hunting mark "(?P<v>on|off)"')
def _mark(env, v):
    phase(env, 'play')
    assert state(env)['mark'] == (v == 'on'), state(env)


@step(r'the joystick is larger than before')
def _bigger(env):
    assert state(env)['joyR'] > env.joy0, (state(env)['joyR'], env.joy0)


# Levels (levels-spec.md). These tests check the level wiring, so through the test hook they set one spice per level (no level target,
# a tuning value, is assumed) and a worm that stays where it surfaces (so it cannot end the run by chance while the test waits).
@step(r'I am playing "Spice Run" fast with one spice per level(?P<long> and a long vision card)? from the Dune book page')
def _playing_levels(env, long=None):
    tuning = {'wormRoam': 0, 'wormHunt': 0, 'wormHuntLoud': 0, 'targets': [1]}
    # a long card for tapping: at 3x speed its 8 s last under 3 s, which a loaded test machine can miss before the tap lands
    if long: tuning['cardSeconds'] = 60
    start_playing(env, 'Spice Run', 3, opts={'tuning': tuning})


# Harder levels (levels-spec.md 2.8): the level-5 switch, not how much faster the worm is (a tuning value)
# Two worms (levels-spec.md 2.10): "a second worm that comes soon" brings it in 3 s into the level instead of waiting the tuned time
# (at 3x speed about 1 s), so the test checks that it comes and where, not when.
@step(r'I am playing "Spice Run" fast from level (?P<n>\d+) with one spice per level(?P<two> and a second worm that comes soon)?')
def _playing_levels_from(env, n, two=None):
    tuning = {'wormRoam': 0, 'wormHunt': 0, 'wormHuntLoud': 0, 'targets': [1]}
    if two: tuning['worm2At'] = 3
    start_playing(env, 'Spice Run', 3, opts={'level': int(n), 'tuning': tuning})


@step(r'level (?P<n>\d+) keeps one worm')
def _one_worm_stays(env, n):
    env.page.wait_for_timeout(2000)   # longer than the second worm takes to come in level 7 here
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n) and not s['two'], s
    assert len(s['worms']) == 1, s['worms']


@step(r'level 7 starts with one worm')
def _level7_one(env):
    s = env.after_card
    assert s['alive'] and not s['card'] and s['level'] == 7 and s['two'], s
    assert len(s['worms']) == 1, s['worms']


@step(r'I wait for the second worm')
def _wait_worm2(env):
    env.page.wait_for_function('__gameState().worms.length > 1 || !__gameState().alive', timeout=20000)


@step(r'a second worm surfaced away from me and from the first worm')
def _worm2_away(env):
    s = state(env)
    assert s['alive'] and len(s['worms']) == 2 and s['worms'][1]['second'] and not s['worms'][0]['second'], s
    w1, w2 = s['worms'][0], s['worms'][1]['start']
    d = lambda p, q: ((p['x'] - q['x']) ** 2 + (p['y'] - q['y']) ** 2) ** 0.5
    # not a tuning check: only that it did not come up on top of you or of the first worm
    assert d(w2, s) > 3 * TOUCH and d(w2, w1) > 3 * TOUCH, (w2, s['x'], s['y'], w1)
    for o in s['rocks']: assert not _on(w2, o), (w2, o)


@step(r'level (?P<n>\d+) has no water and the usual hearing')
def _no_water(env, n):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n), s
    assert s['flask'] is None and not s['carried'] and not s['sharper'], s


@step(r'level (?P<n>\d+) has a flask of water on the sand and the sharper hearing')
def _water(env, n):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n), s
    assert s['flask'] is not None and s['sharper'], s
    for o in s['rocks']: assert not _on(s['flask'], o), (s['flask'], o)


@step(r'level (?P<n>\d+) has the (?P<which>usual|faster) worm')
def _faster(env, n, which):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n), s
    assert s['faster'] == (which == 'faster'), s


@step(r'the vision card names "(?P<t>[^"]+)"')
def _card_names(env, t):
    s = state(env)
    assert s['card'] and s['cardNext'] == t, s


@step(r'I wait for the storm to move in')
def _storm_in(env):
    # far enough in that "back at its start" is a clear jump, well short of the player
    env.page.wait_for_function('__gameState().storm > __gameState().stormStart + 80 || !__gameState().alive', timeout=20000)
    assert state(env)['alive'], state(env)


@step(r'I collect spice until the level is cleared')
def _clear_level(env):
    walk_to_spice(env, lambda s: s['card'])
    assert state(env)['card'], state(env)


@step(r"the vision card shows and the run's clock is stopped")
def _card_shows(env):
    a = state(env)
    env.page.wait_for_timeout(300)
    b = state(env)
    assert a['card'] and b['card'] and b['alive'], b
    assert b['level'] == 1 and b['levelSpice'] == b['target'], b
    assert (a['t'], a['storm'], a['worm']) == (b['t'], b['storm'], b['worm']), (a, b)
    env.card_storm = b['storm']


@step(r'I tap the vision card until it goes')
def _tap_card(env):
    b = env.page.locator('#gCanvas').bounding_box()
    for _ in range(100):
        if not state(env)['card']: break
        env.page.mouse.click(b['x'] + b['width'] / 2, b['y'] + b['height'] * 0.8)
        env.page.wait_for_timeout(100)
    env.after_card = state(env)


@step(r'level 2 is under way with the storm back at its start')
def _level2(env):
    s = env.after_card
    assert not s['card'] and s['alive'] and s['level'] == 2 and s['levelSpice'] == 0, s
    assert s['storm'] < s['stormStart'] + 20 < env.card_storm, (s['storm'], s['stormStart'], env.card_storm)
    phase(env, 'play')


@step(r'the vision card was ended by the tap')
def _by_tap(env): assert state(env)['cardEnd'] == 'tap', state(env)['cardEnd']


@step(r'the game over screen says "(?P<t>[^"]+)", the time played and the near misses')
def _over_stats(env, t):
    """README.md 10.4: "Reached level N · m:ss · n near misses", the time and count as the game kept them."""
    import re
    el = env.page.locator('#gPanel .gdetail')
    expect(el).to_have_text(re.compile('^' + re.escape(t) + r' · \d+:\d\d · \d+ near miss(es)?$'), timeout=T)
    s = state(env)
    secs = int(s['t'])
    n = s['nearMisses']
    want = '%s · %d:%02d · %d near %s' % (t, secs // 60, secs % 60, n, 'miss' if n == 1 else 'misses')
    assert el.inner_text() == want, (el.inner_text(), want)


@step(r'the game over screen says "(?P<t>[^"]+)"')
def _over_says(env, t):
    expect(env.page.locator('#gPanel .gdetail')).to_have_text(t, timeout=T)


@step(r'level (?P<n>\d+) is played (?P<when>at night|by day)')
def _night(env, n, when):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n), s
    assert s['night'] == (when == 'at night'), s


# Rocks and diving (levels-spec.md 2.5 and 2.7). Through the test hook the run starts at the given level and the storm stands still.
# A worm that always hears you hunts you the whole time and is slow enough that walking to a rock is not a race; one that never hears
# you only roams. "Dives quickly" makes it dive soon and often (and "stays under" keeps it under), so a test sees dives without
# waiting; the checks are the rock and diving rules, not tuning.
@step(r'I am playing "Spice Run" fast from level (?P<n>\d+) with (?P<still>still worms that always hear me|a (?P<slow>slow )?worm that (?P<ear>always|never) hears me)(?P<dives> and dives quickly)?(?P<stay> and stays under)?(?P<nodive> and never dives)?(?P<two> and a second worm that comes soon)?(?: and a device that beats (?P<beat>long|briefly))?(?P<wide> and a wide near-miss range)?')
def _playing_rocks(env, n, still=None, slow=None, ear=None, dives=None, stay=None, nodive=None, two=None, beat=None, wide=None):
    tuning = {'stormSpeed': 0}
    if still.startswith('still'): ear, nodive = 'always', True
    tuning.update({'hearAt': -1, 'wormHunt': 25, 'wormHuntLoud': 0} if ear == 'always' else {'hearAt': 2})
    # the warning ring lasts 3 s here, so the test's checks (coarse on a loaded machine) always see it before the worm comes up
    if nodive: tuning['diveEvery'] = [1000, 1000]
    if dives: tuning.update({'diveEvery': [0.3, 0.3], 'diveFor': [100, 100] if stay else [1, 1], 'surfaceWarn': 3})
    # level 7 runs at the difficulty cap with the faster worm (about 2x level 1), so a slower hunt keeps the walk to the rock from
    # being a race, as it is in level 1 (not a tuning check)
    if two: tuning.update({'worm2At': 0.5, 'wormHunt': 12})
    if still.startswith('still'): tuning.update({'wormRoam': 0, 'wormHunt': 0})
    # slower still where a test checks something between picking up the flask and pouring it, so the worm cannot win that race
    # (and the puddle lasts until it gets there)
    if slow: tuning.update({'wormHunt': 10, 'puddleLast': 120})
    # the device (levels-spec.md 2.9): beating long enough for slow test worms to reach it, or briefly so a test sees it run out
    if beat: tuning['deviceBeat'] = 200 if beat == 'long' else 4
    # the device may lie on a rock toward the worms, so slower still: the walk there and back to a rock is not a race
    if beat == 'long': tuning['wormHunt'] = 4
    # near misses (README.md 10.4): a range wide enough that the test sees the worm inside it, not a check of its size
    if wide: tuning['nearMiss'] = 5
    env.level = int(n)
    start_playing(env, 'Spice Run', 3, opts={'level': env.level, 'tuning': tuning})
    if two: env.page.wait_for_function('__gameState().worms.length > 1', timeout=10000)


def _on(p, o, pad=0):
    return (p['x'] - o['x']) ** 2 + (p['y'] - o['y']) ** 2 < (o['r'] + pad) ** 2


@step(r'rocks lie on the sand, away from the spice and from where the worm surfaced')
def _rocks_placed(env):
    s = state(env)
    assert s['level'] == env.level and 1 <= len(s['rocks']) <= 3, s
    for o in s['rocks']:
        assert not _on(s['worm']['start'], o), (s['worm']['start'], o)
        assert not _on(s, o), (s, o)
        for p in s['spice']: assert not _on(p, o), (p, o)


@step(r'I walk onto (?:the nearest|a nearby) rock and stay there(?: while the worm (?:hunts me|roams))?')
def _to_rock(env):
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    s = state(env)
    # the rock you reach with the most room before the worm (the nearest one may lie toward a worm that already hunts you)
    d = lambda p, o: ((p['x'] - o['x']) ** 2 + (p['y'] - o['y']) ** 2) ** 0.5
    # (with two worms, the room before the nearer of them)
    rock = max(s['rocks'], key=lambda o: min(d(w, o) for w in s['worms']) - d(s, o))
    env.samples = []
    # short key taps with the keys up between them, so the player moves only while a tap lasts: on a loaded test machine a check
    # can take long, and with keys held the player would run on meanwhile and could pass right over the rock
    for _ in range(600):
        s = state(env); env.samples.append(s)
        if not s['alive'] or s['onRock']: break
        dx, dy = rock['x'] - s['x'], rock['y'] - s['y']
        keys = set()
        if abs(dx) > 3: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
        if abs(dy) > 3: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(30)
        hold(set())
    s = state(env)
    assert s['onRock'], 'not on the rock: alive %s, at (%.0f, %.0f), rock at (%.0f, %.0f) r %.0f, worm at (%.0f, %.0f)' % (
        s['alive'], s['x'], s['y'], rock['x'], rock['y'], rock['r'], s['worm']['x'], s['worm']['y'])
    for _ in range(120):   # about 6 s of play at 3x speed: the worm gets there and goes round
        env.samples.append(state(env))
        env.page.wait_for_timeout(50)
    env.rock = rock


@step(r'the worm never went onto a rock and came round to the rock I am on')
def _worm_off_rock(env):
    for s in env.samples:
        for o in s['rocks']: assert not _on(s['worm'], o), (s['worm'], o)
    assert all(s['worm']['state'] == 'hunt' for s in env.samples), 'the worm stopped hunting'
    # not a tuning check: only that it got close enough to have had to go round the rock
    near = min(((s['worm']['x'] - env.rock['x']) ** 2 + (s['worm']['y'] - env.rock['y']) ** 2) ** 0.5 - env.rock['r'] for s in env.samples)
    assert near < 40, near


@step(r'I am still alive on the rock')
def _alive_on_rock(env):
    s = state(env)
    assert s['alive'] and s['onRock'] and s['level'] == env.level, s


@step(r'I stand still for a while')
def _stand(env):
    env.samples = []
    for _ in range(120):   # about 6 s of play at 3x speed
        env.samples.append(state(env))
        env.page.wait_for_timeout(50)


@step(r'the worm never dived')
def _no_dive(env):
    assert env.samples and not any(s['worm']['under'] for s in env.samples), 'the worm dived'


# the worm and the player touch at this distance (wormR + playerR in tuning.js); not a tuning check, only "it was on top of you"
TOUCH = 22


@step(r'the worm dived while it roamed and came up behind a warning ring, away from me and never on a rock')
def _dived_roaming(env):
    ss = env.samples
    assert any(s['worm']['under'] and s['worm']['state'] == 'roam' for s in ss), 'the worm never dived'
    ups = 0
    for a, b in zip(ss, ss[1:]):
        if a['worm']['under'] and not b['worm']['under']:
            ups += 1
            assert a['worm']['rise'], ('it came up without the ring', a['worm'])
            r = a['worm']['rise']
            for o in b['rocks']: assert not _on(r, o), (r, o)
            assert ((r['x'] - b['x']) ** 2 + (r['y'] - b['y']) ** 2) ** 0.5 > TOUCH, (r, b['x'], b['y'])
    assert ups >= 1, 'the worm never came up'
    assert ss[-1]['alive'], ss[-1]


@step(r'the worm dived while it hunted me, passed under me, and I am still alive')
def _dived_hunting(env):
    ss = env.samples
    under = [s for s in ss if s['worm']['under'] and s['worm']['state'] == 'hunt']
    assert under, 'the worm never dived while it hunted'
    near = min(((s['worm']['x'] - s['x']) ** 2 + (s['worm']['y'] - s['y']) ** 2) ** 0.5 for s in under)
    assert near < TOUCH, near
    assert all(s['alive'] for s in ss), 'taken while the worm was under the sand'


# Water (levels-spec.md 2.9). The worm always hears you, never dives and the storm stands still, so the checks are the water rules.
@step(r'I walk to the flask')
def _walk_flask(env):
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    for _ in range(600):
        s = state(env)
        if not s['alive'] or s['carried'] or not s['flask']: break
        dx, dy = s['flask']['x'] - s['x'], s['flask']['y'] - s['y']
        keys = set()
        if abs(dx) > 4: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
        if abs(dy) > 4: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(40)
    hold(set())


@step(r'I carry the water')
def _carry(env):
    s = state(env)
    assert s['alive'] and s['carried'] and s['flask'] is None, s


@step(r'I still carry the water')
def _still_carry(env):
    s = state(env)
    assert s['alive'] and s['carried'] and s['puddle'] is None, s


def tap_button(env, which):
    """Tap a button drawn in the canvas: state() gives it in canvas pixels, mapped here to the page."""
    s = state(env)
    b = next(b for b in s['buttons'] if b['id'] == which)
    c = env.page.locator('#gCanvas').bounding_box()
    f = c['width'] / s['view']['w']
    env.page.mouse.click(c['x'] + b['x'] * f, c['y'] + b['y'] * f)
    env.page.wait_for_timeout(100)


@step(r'I tap the "(?P<which>water|device)" button')
def _tap_btn(env, which):
    tap_button(env, which)


@step(r'I tap the play area')
def _tap_area(env):
    b = env.page.locator('#gCanvas').bounding_box()
    env.page.mouse.click(b['x'] + b['width'] * 0.5, b['y'] + b['height'] * 0.7)
    env.page.wait_for_timeout(100)


@step(r'a puddle lies where I stand and I no longer carry the water')
def _puddle(env):
    s = state(env)
    assert s['alive'] and not s['carried'] and not s['onRock'], s
    # on a loaded machine the hunting worm may already have reached the puddle (and used it up) by the time this runs
    if s['worm']['stuck']: return
    assert s['puddle'], s
    assert (s['puddle']['x'] - s['x']) ** 2 + (s['puddle']['y'] - s['y']) ** 2 < 4, s


@step(r'I stand still until the worm reaches the puddle')
def _wait_stuck(env):
    env.page.wait_for_function('__gameState().worm.stuck || !__gameState().alive', timeout=30000)


@step(r'the worm is stuck at the puddle, above the sand, and I am still alive')
def _stuck(env):
    s = state(env)
    assert s['alive'] and s['worm']['stuck'] and not s['worm']['under'] and s['puddle'] is None, s


@step(r'both worms hunted me and never went onto a rock')
def _both_hunt(env):
    ss = [s for s in env.samples if len(s['worms']) == 2]
    assert ss, 'the second worm never came'
    for s in ss:
        for w in s['worms']:
            for o in s['rocks']: assert not _on(w, o), (w, o)
    last = ss[-1]
    assert all(w['state'] == 'hunt' for w in last['worms']), last['worms']


# Start at level (a playtest setting): the run starts at the chosen level
@step(r'the run is under way in level (?P<n>\d+)')
def _run_level(env, n):
    phase(env, 'play')
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n) and s['levelSpice'] == 0, s


# The noise device (levels-spec.md 2.9). The worms always hear you and never dive, the storm stands still, and the device beats
# long (so slow test worms reach it) or briefly (so the test sees it run out): the checks are the device rules, not tuning.
def walk_to(env, done, target):
    """Short key taps toward target(state) until done(state) or the run ends (keys up between taps, as in the walk to the rock)."""
    kb, held = env.page.keyboard, set()
    def hold(keys):
        for k in held - keys: kb.up(k)
        for k in keys - held: kb.down(k)
        held.clear(); held.update(keys)
    for _ in range(600):
        s = state(env)
        if not s['alive'] or done(s): break
        p = target(s)
        dx, dy = p['x'] - s['x'], p['y'] - s['y']
        keys = set()
        if abs(dx) > 3: keys.add('ArrowRight' if dx > 0 else 'ArrowLeft')
        if abs(dy) > 3: keys.add('ArrowDown' if dy > 0 else 'ArrowUp')
        hold(keys)
        env.page.wait_for_timeout(30)
        hold(set())


@step(r'I pick up the device among the rocks')
def _pick_device(env):
    s = state(env)
    assert s['device'] and any(_on(s['device'], o) for o in s['rocks']), s
    walk_to(env, lambda s: s['carriedDevice'] or not s['device'], lambda s: s['device'])


@step(r'I carry the device and the device button shows')
def _carry_device(env):
    s = state(env)
    assert s['alive'] and s['carriedDevice'] and s['device'] is None, s
    assert [b['id'] for b in s['buttons']] == ['device'], s['buttons']


def _off_rock_plant(env):
    s = state(env)
    rock = next(o for o in s['rocks'] if _on(s, o, 4))
    # straight out from the rock's middle, on the side away from the nearer worm, until clear of the rock
    near = min(s['worms'], key=lambda w: (w['x'] - s['x']) ** 2 + (w['y'] - s['y']) ** 2)
    ax, ay = rock['x'] - near['x'], rock['y'] - near['y']
    n = (ax * ax + ay * ay) ** 0.5 or 1
    out = {'x': rock['x'] + ax / n * (rock['r'] + 20), 'y': rock['y'] + ay / n * (rock['r'] + 20)}
    v = s['view']; ww, wh = v['w'] / min(v['w'], v['h']) * 360, v['h'] / min(v['w'], v['h']) * 360   # the world in units
    out['x'] = min(max(out['x'], 15), ww - 15); out['y'] = min(max(out['y'], 15), wh - 15)
    walk_to(env, lambda s: not s['onRock'] and not any(_on(s, o, 12) for o in s['rocks']), lambda s: out)
    s = state(env)
    assert s['alive'] and not s['onRock'], s
    env.at = (s['x'], s['y'])


@step(r'I step off the rock and tap the "device" button')
def _off_tap(env):
    _off_rock_plant(env); tap_button(env, 'device')


@step(r'I step off the rock and press "E"')
def _off_key(env):
    _off_rock_plant(env); env.page.keyboard.press('e'); env.page.wait_for_timeout(100)


@step(r'the device beats where I stood and I no longer carry it')
def _beats(env):
    s = state(env)
    assert s['alive'] and not s['carriedDevice'] and s['beacon'], s
    b = s['beacon']
    assert (b['x'] - env.at[0]) ** 2 + (b['y'] - env.at[1]) ** 2 < 9, (b, env.at)
    env.beacon = b


@step(r'both worms go for the device')
def _go_device(env):
    env.page.wait_for_function('__gameState().beacon && __gameState().worms.every(w => w.heard)', timeout=5000)
    s = state(env)
    for w in s['worms']: assert _same(w['heard'], env.beacon), (w, env.beacon)


def _same(p, q): return p and abs(p['x'] - q['x']) < 1 and abs(p['y'] - q['y']) < 1


@step(r'while the device beat both worms went for it and not for me')
def _went_device(env):
    ss = [s for s in env.samples if s['beacon'] and len(s['worms']) == 2]
    assert ss, 'no samples while the device beat'
    for s in ss:
        for w in s['worms']:
            if w['stuck']: continue
            assert w['state'] == 'hunt' and _same(w['heard'], s['beacon']), (w, s['beacon'], s['x'], s['y'])


@step(r'I wait for a worm to reach the device')
def _wait_swallow(env):
    env.page.wait_for_function('!__gameState().beacon || !__gameState().alive', timeout=40000)


@step(r'the device is gone, swallowed by a worm, and I am still alive')
def _swallowed(env):
    s = state(env)
    assert s['alive'] and s['beacon'] is None and not s['carriedDevice'], s
    # swallowed, not run out (it beats far longer than this test) or lost to the storm (which stands still); the worm that swallowed
    # it roams on at once, so where the worms are by the time this runs says nothing
    log = env.page.evaluate('__gameAudio().log')
    assert 'device-swallowed' in log and 'device-ends' not in log, log


@step(r'I wait for the device to run out')
def _wait_out(env):
    env.page.wait_for_function('!__gameState().beacon || !__gameState().alive', timeout=20000)
    env.page.wait_for_timeout(200)


@step(r'both worms hunt me by my noise again')
def _back_to_noise(env):
    s = state(env)
    assert s['alive'] and s['beacon'] is None, s
    assert 'device-ends' in env.page.evaluate('__gameAudio().log'), 'no sound for the device running out'
    for w in s['worms']: assert w['state'] == 'hunt' and _same(w['heard'], s), (w, s['x'], s['y'])


# Storm waves (levels-spec.md 2.10, level 8 on). The tests check the order of the phases, that a surge is faster than a lull and that
# spice still pushes the storm back in a surge; never the tuned lengths or speeds. A short cycle and a slow storm keep two cycles short
# and the storm far from the player; the worm stands still and never hears you.
WAVE_REC = """() => { window.__waveRec = []; const tick = () => { const s = window.__gameState && window.__gameState();
  if (s) window.__waveRec.push({t: s.t, storm: s.storm, score: s.score, phase: s.wave.phase, alive: s.alive});
  if (window.__waveRec.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }"""


def _still_storm_tuning(**more):
    t = {'wormRoam': 0, 'wormHunt': 0, 'wormHuntLoud': 0, 'hearAt': 2, 'diveEvery': [1000, 1000]}
    t.update(more)
    return t


@step(r'level 7 has a steady storm')
def _steady(env):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == 7 and not s['waves'] and s['wave']['phase'] == 'steady', s


@step(r'level 8 starts with the storm in a lull')
def _lull8(env):
    s = env.after_card
    assert s['alive'] and not s['card'] and s['level'] == 8 and s['waves'] and s['wave']['phase'] == 'lull', s


@step(r'I am playing "Spice Run" fast from level 8 with a (?P<kind>short storm cycle|long storm surge) and a still worm')
def _playing_waves(env, kind):
    if kind.startswith('short'):
        tuning = _still_storm_tuning(stormSpeed=3, stormCycle=6, stormSurgeLast=2, stormWarn=1)
    else:
        # nearly all surge, and a storm slow enough that walking to a spice during it is not a race
        tuning = _still_storm_tuning(stormSpeed=2, stormCycle=200, stormSurgeLast=197, stormWarn=1)
    start_playing(env, 'Spice Run', 3, opts={'level': 8, 'tuning': tuning})
    env.page.evaluate(WAVE_REC)


@step(r'I watch the storm for two cycles')
def _watch(env):
    t0 = state(env)['t']
    env.page.wait_for_function(f'__gameState().t > {t0 + 13} || !__gameState().alive', timeout=30000)
    env.rec = env.page.evaluate('window.__waveRec')
    assert env.rec[-1]['alive'], env.rec[-1]


def _runs(rec):
    """The recording as runs of one phase: [(phase, first sample, last sample)]."""
    out = []
    for r in rec:
        if out and out[-1][0] == r['phase']: out[-1][2] = r
        else: out.append([r['phase'], r, r])
    return out


@step(r'a warning came before every surge, and every surge was followed by a lull')
def _order(env):
    runs = _runs(env.rec)
    names = [r[0] for r in runs]
    assert names.count('surge') >= 2, names
    for i, n in enumerate(names):
        if n == 'surge' and i > 0: assert names[i - 1] == 'warn', names
        if n == 'surge' and i + 1 < len(names): assert names[i + 1] == 'lull', names
        if n == 'warn' and i + 1 < len(names): assert names[i + 1] == 'surge', names


@step(r'the storm moved faster in each surge than in the lulls')
def _faster_surge(env):
    def rate(run):
        _, a, b = run
        return (b['storm'] - a['storm']) / (b['t'] - a['t']) if b['t'] > a['t'] else None
    runs = [r for r in _runs(env.rec) if r[2]['t'] - r[1]['t'] > 0.3]
    lulls = [rate(r) for r in runs if r[0] == 'lull']
    surges = [rate(r) for r in runs if r[0] == 'surge']
    assert lulls and surges, [r[0] for r in runs]
    assert min(surges) > max(lulls), (surges, lulls)


@step(r'the wind gathered and the surge broke, by sound')
def _wave_sounds(env):
    log = audio(env)['log']
    for n in ('storm-gathers', 'storm-surges'): assert n in log, log


@step(r'I wait for the storm to surge')
def _wait_surge(env):
    # and well in from its start, so the push back is not hidden by the storm's start, which it never goes above
    env.page.wait_for_function("(__gameState().wave.phase === 'surge' && __gameState().storm > __gameState().stormStart + 30) || !__gameState().alive", timeout=20000)
    assert state(env)['alive'], state(env)


@step(r'I collect a spice while the storm surges')
def _spice_in_surge(env):
    n = state(env)['score']
    walk_to_spice(env, lambda s: s['score'] > n)
    env.rec = env.page.evaluate('window.__waveRec')
    assert state(env)['score'] > n, state(env)


@step(r'the storm was pushed back when I picked it up, during the surge')
def _pushed(env):
    rec = env.rec
    i = next(i for i in range(1, len(rec)) if rec[i]['score'] > rec[i - 1]['score'])
    a, b = rec[i - 1], rec[i]
    assert a['phase'] == 'surge' and b['storm'] < a['storm'], (a, b)


# Rich spice patches (levels-spec.md 2.10, level 8 on). Through the test hook the patch comes at once (instead of the tuned 10 to 40 s)
# and the worms stand still and never hear you, so the checks are the patch rules (which levels, its pieces, where they lie, what a
# piece counts for, that it goes), never the tuned sizes or times.
PATCH_SOON = {'patchAt': [0.5, 0.5]}


@step(r'I am playing "Spice Run" fast from level 7 with one spice per level and a rich patch that comes at once')
def _playing_patch7(env):
    start_playing(env, 'Spice Run', 3, opts={'level': 7, 'tuning': _still_storm_tuning(targets=[1], **PATCH_SOON)})


@step(r'I am playing "Spice Run" fast from level 8 with a rich patch that comes at once and (?P<kind>no other spice|fades soon)')
def _playing_patch8(env, kind):
    # a still storm; with no other spice, the only spice to pick up is the patch's, and it lasts while you walk to it
    more = {'spiceCount': 0, 'patchLast': 300} if kind == 'no other spice' else {'patchLast': 2, 'patchFade': 1}
    start_playing(env, 'Spice Run', 3, opts={'level': 8, 'tuning': _still_storm_tuning(stormSpeed=0, **PATCH_SOON, **more)})


@step(r'no rich patch appears in level 7')
def _no_patch7(env):
    t0 = state(env)['t']
    # well past the time the patch would come in level 8
    env.page.wait_for_function(f'__gameState().patch || __gameState().t > {t0 + 3} || !__gameState().alive', timeout=20000)
    s = state(env)
    assert s['alive'] and s['level'] == 7 and s['patch'] is None, s


def _wait_patch(env):
    env.page.wait_for_function('__gameState().patch || !__gameState().alive', timeout=20000)
    env.patch_state = s = state(env)
    assert s['alive'] and s['patch'], s
    return s


@step(r'the rich patch appears')
def _patch_appears(env): _wait_patch(env)


@step(r'a rich patch appears in level 8 with 3 to 5 pieces, none on rock or in the storm')
def _patch8(env):
    s = _wait_patch(env)
    pieces = s['patch']['pieces']
    assert s['level'] == 8 and 3 <= len(pieces) <= 5, s
    for q in pieces:
        assert q['y'] > s['storm'], (q, s['storm'])
        for o in s['rocks']: assert not _on(q, o), (q, o)


@step(r'the rich patch announced itself by sound')
def _patch_sound(env):
    assert 'spice-patch' in audio(env)['log'], audio(env)['log']


@step(r'I pick up every piece of the rich patch')
def _pick_patch(env):
    near = lambda s: min(s['patch']['pieces'], key=lambda q: (q['x'] - s['x']) ** 2 + (q['y'] - s['y']) ** 2)
    walk_to(env, lambda s: s['patch'] is None, near)
    env.after_patch = state(env)


@step(r'each piece counted toward the level target and the score, and the patch is gone')
def _patch_counted(env):
    n, s = len(env.patch_state['patch']['pieces']), env.after_patch
    assert s['alive'] and s['patch'] is None, s
    assert s['levelSpice'] == n and s['score'] == n, (n, s['levelSpice'], s['score'])


@step(r'each piece played the rich spice chime')
def _patch_chimes(env):
    n = len(env.patch_state['patch']['pieces'])
    assert audio(env)['log'].count('rich-spice') == n, audio(env)['log']


@step(r'it is gone once it fades, and no other rich patch comes in this level')
def _patch_fades(env):
    env.page.wait_for_function('!__gameState().patch || !__gameState().alive', timeout=20000)
    s = state(env)
    assert s['alive'] and s['score'] == 0, s
    t1 = s['t']
    env.page.wait_for_function(f'__gameState().patch || __gameState().t > {t1 + 3} || !__gameState().alive', timeout=20000)
    s = state(env)
    assert s['alive'] and s['level'] == 8 and s['patch'] is None, s


# Near misses (README.md 10.4). The worm always hears you and hunts slowly, and the range is wide (setup, not a tuning check).
def _dist(s, w):
    return ((s['x'] - w['x']) ** 2 + (s['y'] - w['y']) ** 2) ** 0.5


@step(r'I stand still until the hunting worm is close, then run away from it')
def _escape(env):
    env.page.wait_for_function(
        's => { const g = __gameState(); return g.worm.state === "hunt" && Math.hypot(g.worm.x - g.x, g.worm.y - g.y) < g.nearRange * 0.8 }',
        arg=None, timeout=20000)
    s = state(env)
    assert s['nearMisses'] == 0 and s['alive'], s
    dx, dy = s['x'] - s['worm']['x'], s['y'] - s['worm']['y']
    keys = ['Shift', 'ArrowRight' if dx > 0 else 'ArrowLeft'] + (['ArrowDown' if dy > 0 else 'ArrowUp'] if abs(dy) > abs(dx) / 2 else [])
    for k in keys: env.page.keyboard.down(k)
    try:
        env.page.wait_for_function('__gameState().nearMisses > 0 || !__gameState().alive', timeout=10000)
    finally:
        for k in reversed(keys): env.page.keyboard.up(k)


@step(r'one near miss was counted and I am still alive')
def _one_near(env):
    s = state(env)
    assert s['alive'] and s['nearMisses'] == 1, s


@step(r'the worm came within the near-miss range of me on the rock, and no near miss was counted there')
def _none_on_rock(env):
    on = [s for s in env.samples if s['onRock']]
    assert on, 'never on the rock'
    assert any(_dist(s, s['worm']) < s['nearRange'] for s in on), 'the worm never came within range'
    assert len({s['nearMisses'] for s in on}) == 1, [s['nearMisses'] for s in on]


# Visions (levels-spec.md 2.12, level 9 on). Through the test hook a vision comes at every spice (instead of the tuned fifth), the
# worms never hear you and never dive, and the storm stands still, so the checks are the vision's wiring (which levels, a route per
# worm that the worms then really take, slower game time while it shows), never its tuned length, depth or reach.
VISION_REC = """() => { window.__visionRec = []; const tick = () => { const s = window.__gameState && window.__gameState();
  if (s) window.__visionRec.push({real: performance.now(), t: s.t, level: s.level, alive: s.alive, card: s.card, vision: s.vision,
    worms: s.worms.map(w => ({x: w.x, y: w.y}))});
  if (window.__visionRec.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }"""


@step(r'I am playing "Spice Run" fast from level 8 with a vision at every spice and still worms')
def _playing_vision8(env):
    start_playing(env, 'Spice Run', 3, opts={'level': 8, 'tuning': _still_storm_tuning(stormSpeed=0, targets=[2], visionEvery=1)})
    env.page.evaluate(VISION_REC)


# The routes: the player stands still and picks up the one spice at once (from anywhere, none comes back), with both worms already
# there, so a vision starts in the first moment and nothing can end the run by chance while the worms roam. Set here, so the check
# on where a route starts knows how far a worm can have moved since the vision began (the recorder may first see the vision a frame
# or more after it started, several game steps on a slow machine).
VISION_ROAM, VISION_LAST = 10, 4   # slow enough that neither worm can reach you (it surfaces 140 away) before the vision ends


@step(r'I am playing "Spice Run" fast from level 9 with two worms that roam but never hear me, and a spice I pick up at once')
def _playing_routes(env):
    tuning = {'wormRoam': VISION_ROAM, 'hearAt': 2, 'diveEvery': [1000, 1000], 'stormSpeed': 0, 'targets': [5], 'visionEvery': 1,
              'worm2At': 0, 'spiceCount': 1, 'pickup': 10000, 'respawn': 10000, 'visionLast': VISION_LAST}
    start_playing(env, 'Spice Run', 3, opts={'level': 9, 'tuning': tuning})
    env.page.evaluate(VISION_REC)


@step(r'I watch the vision that comes at once')
def _watch_at_once(env):
    _watch_vision(env)


@step(r'I am playing "Spice Run" fast from level 9 with a long vision at every spice and still worms')
def _playing_vision9(env):
    # a long, deep vision, so its middle stands well apart from the time after it on a loaded test machine
    tuning = _still_storm_tuning(stormSpeed=0, targets=[5], visionEvery=1, visionLast=9, visionSlow=0.3, visionEase=1)
    start_playing(env, 'Spice Run', 3, opts={'level': 9, 'tuning': tuning})
    env.page.evaluate(VISION_REC)


@step(r'no vision came in level 8')
def _no_vision8(env):
    rec = [r for r in env.page.evaluate('window.__visionRec') if r['level'] == 8]
    assert rec and all(r['alive'] for r in rec), rec[-1:]
    assert not any(r['vision'] for r in rec), [r['vision'] for r in rec if r['vision']][:1]


@step(r'I collect a spice and watch the vision(?P<after> and a while after it)?')
def _collect_watch(env, after=None):
    n = state(env)['score']
    walk_to_spice(env, lambda s: s['score'] > n)
    _watch_vision(env, after)


def _watch_vision(env, after=None):
    env.page.wait_for_function('__gameState().vision || !__gameState().alive', timeout=20000)
    env.page.wait_for_function('!__gameState().vision || !__gameState().alive', timeout=30000)
    if after:   # a while at full speed after it
        t1 = state(env)['t']
        env.page.wait_for_function(f'__gameState().t > {t1 + 2} || !__gameState().alive', timeout=20000)
    rec = env.page.evaluate('window.__visionRec')
    i = next(i for i, r in enumerate(rec) if r['vision'] and r['level'] == state(env)['level'])
    env.vis = rec[i:]
    assert all(r['alive'] for r in env.vis), [(r['t'], bool(r['vision']), r['alive']) for r in env.vis]


@step(r'the vision showed a route for each worm, starting at its head')
def _routes(env):
    first = env.vis[0]
    paths = first['vision']['paths']
    assert len(paths) == len(first['worms']) == 2, (len(paths), first['worms'])
    # at most this far since the vision began: its time so far (real time, so game time is no more), at the top speed a roaming
    # worm reaches (difficulty at most 2x), with a little room
    since = VISION_LAST - first['vision']['left']
    room = 3 + VISION_ROAM * 2 * since
    for p, w in zip(paths, first['worms']):
        assert len(p) > 2, p
        d = ((p[0]['x'] - w['x']) ** 2 + (p[0]['y'] - w['y']) ** 2) ** 0.5
        assert d < room, (p[0], w, d, room)


@step(r'each worm kept to the route its vision showed while the vision lasted')
def _kept(env):
    paths = env.vis[0]['vision']['paths']
    during = [r for r in env.vis if r['vision']]
    assert len(during) > 5, len(during)
    for r in during:
        for p, w in zip(paths, r['worms']):
            d = min(((q['x'] - w['x']) ** 2 + (q['y'] - w['y']) ** 2) ** 0.5 for q in p)
            assert d < 15, (w, d, r['t'])
    # and the worms really moved along it
    a, b = during[0]['worms'][0], during[-1]['worms'][0]
    assert abs(a['x'] - b['x']) + abs(a['y'] - b['y']) > 5, (a, b)


@step(r'game time ran slower in the middle of the vision than after it')
def _slower(env):
    def rate(rs): return (rs[-1]['t'] - rs[0]['t']) / (rs[-1]['real'] - rs[0]['real'])
    deep = [r for r in env.vis if r['vision'] and r['vision']['scale'] < 0.35]
    after = [r for r in env.vis if not r['vision']]
    assert len(deep) > 5 and len(after) > 5, (len(deep), len(after))
    assert rate(deep) < 0.6 * rate(after), (rate(deep), rate(after))


# Longer hunts (levels-spec.md 2.6, level 9 on). The worm never dives and hunts at a steady pace (no loud part), no second worm, no
# patch or vision, the storm stands still, the search is short, and rocks are small (a worm searching beside a large rock circles the
# rock, wide enough to come nearer you than the place); the checks are what the worm does once it reaches where it heard
# you (roam at once, or keep hunting there and then roam), never how long it searches or how close it circles.
HUNT_REC = """() => { window.__huntRec = []; const tick = () => { const s = window.__gameState && window.__gameState();
  if (s) { const w = s.worms[0]; window.__huntRec.push({t: s.t, alive: s.alive, x: s.x, y: s.y, noise: s.noise, hearAt: s.hearAt,
    state: w.state, wx: w.x, wy: w.y, heard: w.heard, search: w.searchLeft}); }
  if (window.__huntRec.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }"""


@step(r'I am playing "Spice Run" fast from level (?P<n>8|9) with a worm that never dives and no other worm')
def _playing_hunt(env, n):
    tuning = _still_storm_tuning(stormSpeed=0, hearAt=0.3, wormHunt=30, wormRoam=10, worm2At=10000, patchAt=[10000, 10000],
                                 visionEvery=10000, searchLonger=2, rockMin=10, rockMax=10)
    start_playing(env, 'Spice Run', 3, opts={'level': int(n), 'tuning': tuning})
    env.page.evaluate(HUNT_REC)


@step(r'I make a noise until the worm hunts me, then walk quietly away from where it heard me')
def _noise_then_away(env):
    kb, s = env.page.keyboard, state(env)
    w = s['worms'][0]
    # away from the worm, along the longer way across
    key = 'ArrowRight' if w['x'] < s['x'] else 'ArrowLeft'
    kb.down('Shift'); kb.down(key)
    env.page.wait_for_function("__gameState().worms[0].state === 'hunt' || !__gameState().alive", timeout=10000)
    kb.up('Shift')   # walking on without Shift is silent
    env.page.wait_for_function('__gameState().noise <= __gameState().hearAt || !__gameState().alive', timeout=10000)
    s = state(env)
    heard = s['worms'][0]['heard']
    # then on, quietly, the way with the most room that does not lead toward the worm: on a loaded machine the loud run can carry
    # you well across before the test lets go of Shift (CI on #48), so the first way may have no room left
    kb.up(key)
    key = _quiet_way(s)
    kb.down(key)
    env.page.wait_for_function(
        f"(() => {{ const s = __gameState(); return Math.hypot(s.x - {heard['x']}, s.y - {heard['y']}) > 110 || !s.alive; }})()",
        timeout=10000)
    kb.up(key)
    # then stand still until the worm has given up the hunt
    env.page.wait_for_function("__gameState().worms[0].state === 'roam' || !__gameState().alive", timeout=30000)
    env.hunt = env.page.evaluate('window.__huntRec')
    assert env.hunt[-1]['alive'], env.hunt[-1]


def _quiet_way(s):
    """The arrow key with the most room to the edge, among those that do not head toward the first worm."""
    u = min(s['view']['w'], s['view']['h']) / 360
    W, H, w = s['view']['w'] / u, s['view']['h'] / u, s['worms'][0]
    ways = {'ArrowRight': (W - s['x'], 1, 0), 'ArrowLeft': (s['x'], -1, 0), 'ArrowDown': (H - s['y'], 0, 1), 'ArrowUp': (s['y'], 0, -1)}
    ok = {k: v for k, v in ways.items() if (w['x'] - s['x']) * v[1] + (w['y'] - s['y']) * v[2] <= 0}
    return max(ok or ways, key=lambda k: ways[k][0])


def _after_quiet(rec):
    """The samples from when the heard place stopped moving (you went quiet) to the end, with that place."""
    i = max(i for i, r in enumerate(rec) if r['noise'] > r['hearAt'])
    heard = next(r['heard'] for r in rec[i + 1:] if r['heard'])
    return rec[i + 1:], heard


def _d(r, p): return ((r['wx'] - p['x']) ** 2 + (r['wy'] - p['y']) ** 2) ** 0.5


@step(r'the worm went back to roaming as soon as it reached where it heard me')
def _gave_up(env):
    rec, heard = _after_quiet(env.hunt)
    hunting = [r for r in rec if r['state'] == 'hunt']
    assert hunting and all(r['search'] == 0 for r in rec), [r['search'] for r in rec if r['search']][:1]
    # it stopped hunting at its closest to the place (beside a rock, as close as the rock lets it get), within a frame's move
    assert _d(hunting[-1], heard) <= min(_d(r, heard) for r in hunting) + 4, (_d(hunting[-1], heard), heard)
    assert rec[-1]['state'] == 'roam', rec[-1]


@step(r'the worm kept hunting round where it heard me after it got there, then roamed')
def _searched(env):
    rec, heard = _after_quiet(env.hunt)
    i = next(i for i, r in enumerate(rec) if r['search'] > 0)
    searching = [r for r in rec[i:] if r['search'] > 0]
    assert len(searching) > 5, len(searching)
    # the search started on arrival: at its closest to the place so far, within a frame's move
    assert _d(rec[i], heard) <= min(_d(r, heard) for r in rec[:i + 1]) + 4, (_d(rec[i], heard), heard)
    for r in searching:
        assert r['state'] == 'hunt' and r['heard'] == heard, (r, heard)
        # round the place, not after you
        assert _d(r, heard) < _d(r, {'x': r['x'], 'y': r['y']}), (r, heard)
    assert rec[-1]['state'] == 'roam' and rec[-1]['search'] == 0, rec[-1]


# Riding the worm (levels-spec.md 2.13, level 10 on). The worm always hears you, hunts slowly, never dives on its own and stays stuck at
# the puddle long (so the test can climb on before it frees itself); the storm stands still, and no patch or vision comes. A second worm,
# where wanted, comes at once. Rides last long (so the steering is not a race) or briefly (so the test sees one end); "the storm close"
# starts the storm lower, so steering up reaches it. The checks are the riding rules, never how fast or how long a ride is.
@step(r'I am playing "Spice Run" fast from level (?P<n>9|10) with a slow worm that always hears me and stays stuck(?P<two>, a second worm)?(?:,? and (?P<rides>long|short) rides)?(?:,? long rides)?(?P<storm> and the storm close)?')
def _playing_ride(env, n, two=None, rides=None, storm=None):
    tuning = {'stormSpeed': 0, 'hearAt': -1, 'wormHunt': 10, 'wormHuntLoud': 0, 'puddleLast': 120, 'diveEvery': [1000, 1000],
              'wormStuck': 120, 'worm2At': 0.5 if two else 10000, 'patchAt': [10000, 10000], 'visionEvery': 10000,
              'rideLast': 3 if rides == 'short' else 120}
    if storm: tuning['stormStart'] = 80
    # a long ride is steered with short key taps toward a spice: slower and turning tighter, so the worm cannot circle it
    if rides != 'short': tuning.update({'rideSpeed': 60, 'rideTurn': 8})
    # the second worm comes far slower, so it cannot reach you before the first is stuck in the water
    if two: tuning['worm2Slow'] = 0.3
    start_playing(env, 'Spice Run', 3, opts={'level': int(n), 'tuning': tuning})
    if two: env.page.wait_for_function('__gameState().worms.length > 1', timeout=10000)


@step(r'level (?P<n>\d+) has (?P<no>no )?riding')
def _rides(env, n, no=None):
    s = state(env)
    assert s['alive'] and not s['card'] and s['level'] == int(n), s
    assert s['rides'] == (not no) and s['ride'] is None, s


@step(r'(?P<no>no|a) Ride button shows')
def _ride_btn(env, no):
    s = state(env)
    ids = [b['id'] for b in s['buttons']]
    assert ('ride' in ids) == (no == 'a') and s['canRide'] == (no == 'a'), (ids, s['canRide'])


@step(r'I stand still until a worm reaches the puddle')
def _wait_any_stuck(env):
    env.page.wait_for_function('__gameState().worms.some(w => w.stuck) || !__gameState().alive', timeout=30000)
    assert state(env)['alive'], state(env)


@step(r'I tap the "(?P<which>ride|dismount)" button')
def _tap_ride(env, which):
    tap_button(env, which)


@step(r'I ride the worm that was stuck, sitting on its head')
def _riding(env):
    s = state(env)
    assert s['alive'] and s['ride'], s
    w = s['worms'][s['ride']['worm']]
    assert w['ridden'] and not w['stuck'] and not w['under'], w
    assert (w['x'] - s['x']) ** 2 + (w['y'] - s['y']) ** 2 < 15 ** 2, (w, s['x'], s['y'])
    assert [b['id'] for b in s['buttons']] == ['dismount'], s['buttons']
    env.rode = s['ride']['worm']


@step(r'I steer the worm to the nearest spice')
def _steer_spice(env):
    env.score0 = state(env)['score']
    near = lambda s: min(s['spice'], key=lambda p: (p['x'] - s['x']) ** 2 + (p['y'] - s['y']) ** 2)
    walk_to(env, lambda s: s['score'] > env.score0 or not s['ride'], near)


@step(r'the spice counted while I still ride')
def _rode_spice(env):
    s = state(env)
    assert s['alive'] and s['ride'] and s['score'] > env.score0 and s['levelSpice'] > 0, s


@step(r'I am on foot and the worm I rode is going under the sand')
def _off(env):
    s = state(env)
    assert s['alive'] and s['ride'] is None and s['noise'] == 0, s
    w = s['worms'][env.rode]
    # (it may hunt again at once: the test worm hears even silence)
    assert not w['ridden'] and w['dive'] in ('sink', 'under'), w
    ids = [b['id'] for b in s['buttons']]
    assert 'ride' not in ids and 'dismount' not in ids, ids


RIDE_REC = """() => { window.__rideRec = []; const tick = () => { const s = window.__gameState && window.__gameState();
  if (s) window.__rideRec.push({alive: s.alive, ride: s.ride, worms: s.worms.map(w => ({state: w.state, ridden: w.ridden}))});
  if (window.__rideRec.length < 100000) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }"""


@step(r'I press R and wait for the ride to end')
def _ride_r(env):
    env.page.evaluate(RIDE_REC)
    env.page.keyboard.press('r')
    env.page.wait_for_function('!!__gameState().ride || !__gameState().alive', timeout=10000)
    env.rode = state(env)['ride']['worm']
    env.page.wait_for_function('!__gameState().ride || !__gameState().alive', timeout=20000)
    env.rec = env.page.evaluate('window.__rideRec')


@step(r'the other worm did not hunt me while I rode, and I am still alive')
def _other_roams(env):
    riding = [r for r in env.rec if r['ride']]
    assert len(riding) > 5, len(riding)
    for r in riding:
        assert r['alive'], r
        others = [w for i, w in enumerate(r['worms']) if i != r['ride']['worm']]
        assert others and all(w['state'] == 'roam' for w in others), r


@step(r'I steer the worm up into the storm')
def _steer_up(env):
    env.page.keyboard.down('ArrowUp')
    env.page.wait_for_selector(GAME + '[data-phase=over]', timeout=20000)
    env.page.keyboard.up('ArrowUp')


@step(r'the game over screen is headed "(?P<t>[^"]+)"')
def _over_head(env, t):
    expect(env.page.locator('#gPanel h2')).to_have_text(t, timeout=T)


# Riding a surfaced worm while silent (levels-spec.md 2.13, part 2). The worm stays where it surfaced, never hears you or dives, no
# second worm, patch or vision, the storm stands still; you move slowly (a test value, so short key taps stop you near a set distance
# even when a loaded machine holds a key longer: CI on #52 overshot by 10 units at maxSpeed 40), but running is as loud as ever. The check is that being silent is what offers the ride, not the climb-on range.
@step(r'I am playing "Spice Run" fast from level 10 with a still worm that never hears me')
def _playing_still10(env):
    tuning = {'stormSpeed': 0, 'hearAt': 2, 'wormRoam': 0, 'wormHunt': 0, 'diveEvery': [1000, 1000], 'worm2At': 10000,
              'patchAt': [10000, 10000], 'visionEvery': 10000, 'maxSpeed': 15}
    start_playing(env, 'Spice Run', 3, opts={'level': 10, 'tuning': tuning})


def _head_gap(s):
    w = s['worms'][0]
    return ((w['x'] - s['x']) ** 2 + (w['y'] - s['y']) ** 2) ** 0.5


@step(r'I run up to the worm and stop close to it')
def _run_up(env):
    kb = env.page.keyboard
    kb.down('Shift')
    # stop within the climb-on range of any sensible tuning, with room to overshoot before the catch distance (wormR + playerR, 22)
    walk_to(env, lambda s: _head_gap(s) < 38, lambda s: s['worms'][0])
    kb.up('Shift')
    s = state(env)
    assert s['alive'] and 22 < _head_gap(s) < 38 and s['noise'] > 0, (_head_gap(s), s['noise'])


@step(r'no Ride button shows while my noise dies away')
def _no_ride_loud(env):
    s = state(env)
    assert s['noise'] > 0 and not s['canRide'] and 'ride' not in [b['id'] for b in s['buttons']], s


@step(r'I stand still until I am silent')
def _until_silent(env):
    env.page.wait_for_function('__gameState().noise === 0 || !__gameState().alive', timeout=10000)
    assert state(env)['alive'], state(env)


@step(r'I press R')
def _press_r(env):
    env.page.keyboard.press('r')


@step(r'I ride the worm, sitting on its head')
def _riding_any(env):
    env.page.wait_for_function('!!__gameState().ride || !__gameState().alive', timeout=10000)
    s = state(env)
    assert s['alive'] and s['ride'] and s['worms'][s['ride']['worm']]['ridden'], s
    w = s['worms'][s['ride']['worm']]
    assert (w['x'] - s['x']) ** 2 + (w['y'] - s['y']) ** 2 < 15 ** 2, (w, s['x'], s['y'])
