"""PROTOTYPE, throwaway (wayfinder #167): inline shell.css and two frame.css files into one self-contained HTML."""
import pathlib
h = pathlib.Path(__file__).parent
src = (h / 'settings-prototype.src.html').read_text()
for tag, f in [('SHELL', h / 'shell.css'), ('FRAME_LT', h.parent / 'forever-war/frame.css'), ('FRAME_DUNE', h.parent / 'dune/frame.css')]:
    src = src.replace(f'/*{tag}*/', f.read_text())
(h / 'settings-prototype.html').write_text(src)
