"""Build the static site: python pipeline/build.py (run from the repo root)."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
data = (root / 'data' / 'atlanta-events.json').read_text(encoding='utf-8')
json.loads(data)
html = (root / 'pipeline' / 'app.html').read_text(encoding='utf-8').replace('/*__APP__*/', (root / 'pipeline' / 'app.js').read_text(encoding='utf-8')).replace('/*__DATA__*/null', data.replace('</', '<\\/'))
(root / 'atlanta').mkdir(exist_ok=True)
(root / 'atlanta' / 'index.html').write_text(html, encoding='utf-8')
print('built atlanta/index.html', len(html) // 1024, 'KB')
