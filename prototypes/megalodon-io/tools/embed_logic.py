"""Sync game_logic.mjs into the single-file production HTML import map."""
from base64 import b64encode
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
module = (root / 'game_logic.mjs').read_bytes()
url = 'data:text/javascript;base64,' + b64encode(module).decode('ascii')
html_path = root / 'index.html'
html = html_path.read_text(encoding='utf-8')
pattern = r'("game_logic"\s*:\s*")[^"]*(")'
html, count = re.subn(pattern, lambda m: m.group(1) + url + m.group(2), html, count=1)
if count != 1:
    raise SystemExit('Could not find exactly one game_logic import-map entry')
html_path.write_text(html, encoding='utf-8')
print('Embedded game_logic.mjs in index.html import map.')
