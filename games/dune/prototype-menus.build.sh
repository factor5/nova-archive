#!/bin/sh
# PROTOTYPE: builds prototype-menus.html. Usage: prototype-menus.build.sh <esbuild binary> <folder with day.jpg, worm.jpg, storm.jpg>
set -e; cd "$(dirname "$0")"
"$1" prototype-menus.src.js --bundle --format=esm --minify-whitespace --minify-syntax --charset=utf8 --outfile=/tmp/pm.js --log-level=warning
python3 - "$2" <<'P'
import base64,json,pathlib,sys
d=pathlib.Path(sys.argv[1]);js=pathlib.Path('/tmp/pm.js').read_text().replace('__GAME__',json.dumps(json.load(open('game.json')),ensure_ascii=False))
for n in('day','worm','storm'):js=js.replace(f'__{n.upper()}__','data:image/jpeg;base64,'+base64.b64encode((d/f'{n}.jpg').read_bytes()).decode())
t=pathlib.Path('prototype-menus.src.html').read_text().replace('__CSS__',pathlib.Path('../engine/shell.css').read_text()+pathlib.Path('frame.css').read_text()).replace('__JS__',js.replace('</script','<\\/script'))
pathlib.Path('prototype-menus.html').write_text(t)
P
