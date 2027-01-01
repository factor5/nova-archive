#!/usr/bin/env python3
"""Browser-free checks for 12-data-integrity.feature (DI-01..16) and the repo rules DI-17..22. Exit 1 on any failure."""
import glob, json, os, re, subprocess, sys, tempfile
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
P = lambda *a: os.path.join(R, *a)
bad = []
def ok(c, m):
    if not c: bad.append(m)

AW = {'Hugo Award','Nebula Award','Arthur C. Clarke Award','John W. Campbell Memorial Award','Locus Award','Philip K. Dick Award','BSFA Award'}
d = json.load(open(P('data.json')))
d_books = d
ok(isinstance(d, list) and len(d) == 1329, 'DI-01 expected 1329 books, got %d' % len(d))
ids = [b.get('id') for b in d]
ok(len(set(ids)) == len(ids), 'DI-02 duplicate ids')
import unicodedata
def slug(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')
for b in d:
    first = re.split(r'\s+(?:&|and)\s+', b['author'])[0]
    ok(b['id'] == slug(b['title']) + '--' + slug(first), 'DI-02 id %s does not match title and first author' % b['id'])
for b in d:
    ok(all(isinstance(b.get(k), str) and b[k] for k in ('id','title','author')) and isinstance(b.get('entries'), list), 'DI-01 shape %s' % b.get('id'))
    ok(b.get('entries'), 'DI-05 empty entries %s' % b.get('id'))
    seen = set()
    for e in b.get('entries', []):
        ok(isinstance(e.get('year'), int) and 1950 <= e['year'] <= 2100, 'DI-03 year %s' % b['id'])
        ok(e.get('result') in ('winner','finalist'), 'DI-03 result %s' % b['id'])
        k = (e.get('award'), e.get('year'), e.get('result'))
        ok(k not in seen, 'DI-04 duplicate entry %s %s' % (b['id'], k)); seen.add(k)
    for f in ('title','author'):
        v = b[f]; ok(v == v.strip() and '  ' not in v and not re.search(r'[\x00-\x1f]', v), 'DI-08 text %s' % b['id'])
awards = {e['award'] for b in d for e in b['entries']}
ok(len(awards) == 7, 'DI-03 expected 7 awards, found %s' % sorted(awards))

sw = open(P('sw.js')).read(); html = open(P('index.html')).read()
v = re.search(r"VERSION = 'nova-v(\d+)'", sw).group(1)
vs = set(re.findall(r'\?v=(\d+)', html)) | set(re.findall(r'name="app-version" content="(\d+)"', html))
ok(vs == {v}, 'DI-10 versions disagree: sw=%s html=%s' % (v, vs))
shell = re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1)
listed = re.findall(r"'([^']+)'", shell)
for f in glob.glob(P('css','*.css')) + glob.glob(P('js','*.js')):
    ok(os.path.relpath(f, R).replace(os.sep,'/') in listed, 'DI-11 not precached: %s' % f)
for f in listed:
    ok(f == './' or os.path.exists(P(f)), 'DI-11 missing file %s' % f)
for ref in re.findall(r'(?:href|src)="([^"#:]+?)(?:\?[^"]*)?"', html):
    ok(os.path.exists(P(ref)), 'DI-12 missing %s' % ref)
mf = json.load(open(P('manifest.webmanifest')))
for i in mf.get('icons', []): ok(os.path.exists(P(i['src'])), 'DI-12 icon %s' % i['src'])
GAME_JS = [f for f in glob.glob(P('games','**','*.js'), recursive=True) + glob.glob(P('games','**','*.mjs'), recursive=True)]
# Relative import specifiers in either quote style, spaced or minified: from './x', from"./x", import('./x'), import ("./x").
# A dynamic import with a computed specifier (import(a ? './x' : './y')) is read for each quoted path inside it.
IMP = re.compile(r"""(?:\bfrom\s*|\bimport\s*)(['"])(\.[^'"]+)\1""")
DYN = re.compile(r'\bimport\s*\(([^)]*)\)')
def imports(src):
    found = [m.group(2) for m in IMP.finditer(src)]
    for m in DYN.finditer(src):
        found += [x[1] for x in re.findall(r"""(['"])(\.[^'"]+)\1""", m.group(1))]
    return found
# A precached module's static imports are precached too, or the app would not start offline (js/games.js -> games/engine/difficulty.js);
# import('…') on demand, like the engine on Play, may stay out.
for f in listed:
    if f.endswith('.js') and os.path.exists(P(f)):
        for imp in (m.group(2) for m in IMP.finditer(open(P(f), encoding='utf-8').read())):
            tgt = os.path.relpath(os.path.normpath(os.path.join(os.path.dirname(P(f)), imp)), R).replace(os.sep, '/')
            ok(tgt in listed, 'DI-11 %s imports %s, which is not precached' % (f, tgt))
for f in glob.glob(P('js','*.js')) + GAME_JS:
    src = open(f).read()
    for imp in imports(src):
        ok(os.path.exists(os.path.normpath(os.path.join(os.path.dirname(f), imp))), 'DI-13 import %s in %s' % (imp, f))
    if subprocess.run(['node','--check',f], capture_output=True).returncode: bad.append('DI-13 syntax %s' % f)
# DI-17 layering (games/README.md): app -> bridge (js/games.js) -> engine -> game packages.
games_dir = P('games')
inside = lambda f, d: os.path.normpath(f).startswith(os.path.normpath(d) + os.sep)
for f in glob.glob(P('js','*.js')):
    for imp in imports(open(f).read()):
        tgt = os.path.normpath(os.path.join(os.path.dirname(f), imp))
        ok(not inside(tgt, games_dir) or os.path.basename(f) == 'games.js', 'DI-17 only js/games.js may import from games/: %s in %s' % (imp, f))
# A game's own test steps (games/<slug>/tests/) are not served code: they may also import the shared test setup in tests/.
for f in GAME_JS:
    pkg = os.path.relpath(f, games_dir).split(os.sep)[0]
    test_code = inside(f, os.path.join(games_dir, pkg, 'tests'))
    for imp in imports(open(f).read()):
        tgt = os.path.normpath(os.path.join(os.path.dirname(f), imp))
        if test_code and inside(tgt, P('tests')): continue
        ok(inside(tgt, games_dir), 'DI-17 games/ must not import from the app: %s in %s' % (imp, f))
        if pkg not in ('engine', 'catalog.js'):
            ok(inside(tgt, os.path.join(games_dir, pkg)), 'DI-17 a game imports only from its own package: %s in %s' % (imp, f))
# DI-19 a game's simulation (games/<slug>/sim/) is plain JavaScript: it imports only from its own sim/ folder (any quote style,
# bare names included) and uses no page (nor globalThis, its back door), renderer, wall clock, timer or unseeded randomness
# (games/README.md 4.0).
for sim in glob.glob(P('games','*','sim')):
    for f in glob.glob(os.path.join(sim, '**', '*.js'), recursive=True) + glob.glob(os.path.join(sim, '**', '*.mjs'), recursive=True):
        src = open(f).read(); name = os.path.relpath(f, R)
        code = re.sub(r'/\*.*?\*/|//[^\n]*', '', src, flags=re.S)   # comments may name what the rule forbids
        for spec in re.findall(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"]+)\1""", code):
            tgt = os.path.normpath(os.path.join(os.path.dirname(f), spec[1]))
            ok(spec[1].startswith('.') and (tgt == sim or inside(tgt, sim)), 'DI-19 sim/ imports only from sim/: %s in %s' % (spec[1], name))
        for word in ('window', 'document', 'globalThis', 'Phaser', 'Math.random', 'Date.now', 'performance.now', 'new Date',
                     'setTimeout', 'setInterval', 'requestAnimationFrame'):
            ok(not re.search(r'(?<![\w.$])' + re.escape(word) + r'(?![\w$])', code), 'DI-19 sim/ must not use %s: %s' % (word, name))
# DI-18 the catalog is current and every game package has its files
sys.dont_write_bytecode = True
sys.path.insert(0, P('tools'))
from games_catalog import catalog
ok(os.path.exists(P('games','catalog.js')) and open(P('games','catalog.js'), encoding='utf-8').read() == catalog(R), 'DI-18 games/catalog.js is out of date: run python3 tools/bump.py')
for d in glob.glob(P('games','*','game.json')):
    g = json.load(open(d, encoding='utf-8')); pkgd = os.path.dirname(d)
    for need in ['game.js', 'README.md'] + (['frame.css'] if g.get('frame') else []):
        ok(os.path.exists(os.path.join(pkgd, need)), 'DI-18 %s is missing %s' % (os.path.basename(pkgd), need))
    ok(any(b['id'] == g.get('bookId') for b in d0) if (d0 := d_books) else True, 'DI-18 %s: unknown bookId %s' % (os.path.basename(pkgd), g.get('bookId')))
# DI-20 each real game proves it still launches with its own @smoke scenario (the shell plays only test games), and the shell's
# test games (tests/fixtures/games/) stay out of the real games' way: slug = folder, no real game's slug, a known book with no
# real game, and a game.js that imports nothing (tests/fixtures/games/README.md).
real = {os.path.basename(os.path.dirname(d)): json.load(open(d, encoding='utf-8')) for d in glob.glob(P('games','*','game.json'))}
for slug in real:
    smoke = any(re.search(r'^\s*@.*@smoke\b|^\s*@smoke\b', open(f).read(), re.M) for f in glob.glob(P('games', slug, 'tests', '*.feature')))
    ok(smoke, 'DI-20 games/%s has no @smoke scenario in games/%s/tests/' % (slug, slug))
for d in glob.glob(P('tests','fixtures','games','*','game.json')):
    g = json.load(open(d, encoding='utf-8')); folder = os.path.basename(os.path.dirname(d)); js = os.path.join(os.path.dirname(d), 'game.js')
    ok(g.get('slug') == folder, 'DI-20 test game %s: slug %s is not its folder name' % (folder, g.get('slug')))
    ok(folder not in real, 'DI-20 test game %s has the slug of a real game' % folder)
    ok(any(b['id'] == g.get('bookId') for b in d_books), 'DI-20 test game %s: unknown bookId %s' % (folder, g.get('bookId')))
    ok(all(r.get('bookId') != g.get('bookId') for r in real.values()), 'DI-20 test game %s: its book has a real game' % folder)
    ok(os.path.exists(js) and not imports(open(js).read()) and not re.search(r'\bimport\b', open(js).read()), 'DI-20 test game %s: game.js missing or imports something' % folder)
    if os.path.exists(js) and subprocess.run(['node','--check',js], capture_output=True).returncode: bad.append('DI-20 syntax %s' % js)
# DI-21 the shared settings' ids (sound, vibrate, difficulty) are reserved: no game declares a setting with one of them.
# DI-22 every setting's default is one of its listed choices (games/README.md 4.8). Real games and the shell's test games.
for d in glob.glob(P('games','*','game.json')) + glob.glob(P('tests','fixtures','games','*','game.json')):
    g = json.load(open(d, encoding='utf-8')); name = os.path.relpath(d, R)
    for st in g.get('settings', []):
        ok(st.get('id') not in ('sound', 'vibrate', 'difficulty'), 'DI-21 %s: the setting id %s is reserved for a shared setting' % (name, st.get('id')))
        vals = [o[0] for o in st.get('options', []) if isinstance(o, list) and o]
        ok('default' not in st or any(type(v) is type(st['default']) and v == st['default'] for v in vals),
           'DI-22 %s: the default of %s is not one of its choices' % (name, st.get('id')))
    if 'bestPer' in g:   # DI-25 bestPer names a setting that is not for playtests and has a default, whose scores keep the plain name
        ok(any(st.get('id') == g['bestPer'] and 'default' in st and not st.get('playtest') for st in g.get('settings', [])),
           'DI-25 %s: bestPer names no setting with a default' % name)
# DI-23 a setting marked "row": "custom" has a row in game.js's rows export, and rows has one only for settings marked custom
# (games/engine/README.md, Settings). Node imports each game.js (with what it imports) and lists the keys of its rows.
PKGS = glob.glob(P('games','*','game.json')) + glob.glob(P('tests','fixtures','games','*','game.json'))
LIST_ROWS = ("const out={};for(const f of process.argv.slice(1)){try{const m=await import(require('url').pathToFileURL(f).href);"
             "out[f]=m.rows&&typeof m.rows==='object'?Object.keys(m.rows).filter(k=>typeof m.rows[k]==='function'):[]}catch(e){out[f]=String(e)}}"
             "console.log(JSON.stringify(out))")
jss = [os.path.join(os.path.dirname(d), 'game.js') for d in PKGS if os.path.exists(os.path.join(os.path.dirname(d), 'game.js'))]
run = subprocess.run(['node', '--input-type=commonjs', '-e', '(async()=>{' + LIST_ROWS + '})()', *jss], capture_output=True, text=True)
rows_of = json.loads(run.stdout) if run.returncode == 0 and run.stdout.strip() else {}
ok(run.returncode == 0, 'DI-23 could not list the rows exports: %s' % run.stderr.strip()[:300])
for d in PKGS:
    g = json.load(open(d, encoding='utf-8')); name = os.path.relpath(d, R); js = os.path.join(os.path.dirname(d), 'game.js')
    got = rows_of.get(js, [])
    if isinstance(got, str): ok(False, 'DI-23 %s: game.js does not load in Node: %s' % (name, got)); continue
    marked = {st.get('id') for st in g.get('settings', []) if st.get('row') == 'custom'}
    for i in sorted(marked - set(got)): ok(False, 'DI-23 %s: the setting %s is marked "row": "custom" but game.js has no rows.%s' % (name, i, i))
    for i in sorted(set(got) - marked): ok(False, 'DI-23 %s: game.js has rows.%s but no setting %s is marked "row": "custom"' % (name, i, i))
# DI-24 every game names its renderer: no default, so a missing or misspelt one fails here and not on the phone
# (games/engine/README.md, One renderer, room for another). The names are the keys of RENDERERS in games/engine/shell.js.
RENDERERS = ('phaser',)
for d in glob.glob(P('games','*','game.json')) + glob.glob(P('tests','fixtures','games','*','game.json')):
    g = json.load(open(d, encoding='utf-8'))
    ok(g.get('renderer') in RENDERERS, 'DI-24 %s: renderer is %r, must be one of: %s' % (os.path.relpath(d, R), g.get('renderer'), ', '.join(RENDERERS)))
for f in glob.glob(P('**','*'), recursive=True):
    if os.path.isfile(f) and '.git' not in f and 'node_modules' not in f and not f.endswith('check_repo.py') and f.endswith(('.js','.json','.html','.py','.md','.webmanifest')):
        t = open(f, errors='ignore').read()
        ok('PRIVATE KEY-----' not in t and '"private_key"' not in t, 'DI-14 secret in %s' % f)
for f in ('LICENSE','README.md','IDEAS.md','tools/README.md','tests/README.md'): ok(os.path.exists(P(f)), 'DI-15 missing %s' % f)
tags = {}
for f in sorted(glob.glob(P('tests','features','*.feature')) + glob.glob(P('games','*','tests','*.feature'))):
    lines = open(f).read().splitlines()
    for i, l in enumerate(lines):
        if re.match(r'\s*Scenario', l):
            j = i - 1; t = []
            while j >= 0 and lines[j].strip().startswith('@'): t += lines[j].split(); j -= 1
            ids_ = [x for x in t if re.fullmatch(r'@[A-Z]{2,3}-\d+', x)]
            ok(len(ids_) == 1, 'DI-16 %s:%d needs exactly one id tag, has %s' % (os.path.basename(f), i+1, ids_))
            for x in ids_:
                ok(x not in tags, 'DI-16 duplicate %s' % x); tags[x] = 1
# DI-07: parse.py must reproduce data.json byte for byte. Run it on a copy so the real file is never rewritten
# (browser tests read data.json at the same time).
import shutil
with tempfile.TemporaryDirectory() as tmp:
    shutil.copytree(P('tools'), os.path.join(tmp, 'tools'))
    subprocess.run(['python3', os.path.join(tmp, 'tools', 'parse.py')], capture_output=True, cwd=tmp)
    out = os.path.join(tmp, 'data.json')
    ok(os.path.exists(out) and open(out, 'rb').read() == open(P('data.json'), 'rb').read(), 'DI-07 parse.py output differs from data.json')
print('scenarios with id tags: %d' % len(tags))
print('FAIL' if bad else 'OK'); [print(' -', m) for m in bad[:50]]
sys.exit(1 if bad else 0)
