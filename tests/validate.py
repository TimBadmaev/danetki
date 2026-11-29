from pathlib import Path
import json, re
from collections import Counter

root = Path(__file__).resolve().parent.parent
stories = json.loads((root/'stories.json').read_text(encoding='utf-8'))
assert isinstance(stories, list) and len(stories) == 280, 'Expected 280 stories'
ids = [s['id'] for s in stories]
assert ids == list(range(1,281)), 'Story IDs must be stable and sequential'
assert len({s['title'].casefold() for s in stories}) == 280, 'Duplicate titles'
assert all(isinstance(s['story'],str) and s['story'].strip().endswith('?') for s in stories)
assert all(s['solution'].strip() and len(s['hints'])==2 and len(s['qa'])>0 for s in stories)
counts = Counter(s['cat'] for s in stories)
assert sorted(counts.values()) == [5]+[25]*11, counts
html=(root/'index.html').read_text(encoding='utf-8')
sw=(root/'sw.js').read_text(encoding='utf-8')
assert 'const STORIES=' in html
assert 'https://timbadmaev.github.io/Sanya-Travel-Guide/danetki/' not in html
assert 'https://timbadmaev.github.io/danetki/' in html
m=re.search(r"const CACHE = '([^']+)'",sw)
assert m and m.group(1)=='standalone-danetki-v6-20261129'
assert "const APP_CACHE_VERSION='standalone-danetki-v6-20261129'" in html
for name in ['manifest.webmanifest','icon.svg','.nojekyll']:
 assert (root/name).exists(),name
print('PASS: 280 stories, 11 x 25 + 5, unique IDs, PWA and standalone URLs')
