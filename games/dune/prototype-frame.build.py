"""PROTOTYPE: builds prototype-frame.html. Usage: python3 prototype-frame.build.py <folder with day.jpg, night.jpg, daystorm.jpg, nightstorm.jpg>"""
import base64, pathlib, sys
here = pathlib.Path(__file__).parent; d = pathlib.Path(sys.argv[1])
t = (here/'prototype-frame.src.html').read_text()
t = t.replace('__CSS__', (here/'../engine/shell.css').read_text() + (here/'frame.css').read_text())
for n in ('day', 'night', 'daystorm', 'nightstorm'):
    t = t.replace(f'__{n.upper()}__', 'data:image/jpeg;base64,' + base64.b64encode((d/f'{n}.jpg').read_bytes()).decode())
(here/'prototype-frame.html').write_text(t)
