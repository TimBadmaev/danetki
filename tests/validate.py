"""Validate released story content, PWA asset dependencies and links.
We intentionally never claim structural checks replace human playtesting.
"""
from pathlib import Path
from collections import Counter
import json,re,sys
R=Path(__file__).resolve().parent.parent
stories=json.loads((R/'stories.json').read_text(encoding='utf8'))
assert len(stories)==280, f'Expected 280 stories, got {len(stories)}'
assert [s['id'] for s in stories]==list(range(1,281)), 'IDs changed, this would break saved progress'
assert len(set(s['title'].casefold().strip() for s in stories))==280,'Duplicate titles'
assert all(s['story'].strip().endswith('?') and len(s['story'])>=20 for s in stories)
assert all(len(s['solution'].strip())>=20 for s in stories)
assert all(len(s['hints'])==2 and all(x.strip() for x in s['hints']) for s in stories)
assert all(s['level'] in (1,2,3) for s in stories)
assert all(s['qa'] and all('q' in q and 'a' in q and q['a'] in ('Да','Нет','Неважно','Не имеет значения') for q in s['qa']) for s in stories)
assert all(isinstance(s['sensitive'],bool) and isinstance(s['editorial'],bool) for s in stories)
assert sorted(Counter(s['cat'] for s in stories).values())==[5]+[25]*11
assert sum(s.get('editorial',False) for s in stories)>=60
assert not any('цвет одежды' in q['q'].lower() for s in stories for q in s['qa']),'Repeated irrelevant question'
js=(R/'data/stories.js').read_text(encoding='utf8')
assert js.startswith('/* GENERATED from stories.json: do not edit by hand. */\nconst STORIES=')
assert json.loads(js.split('const STORIES=',1)[1].rstrip().rstrip(';'))==stories,'Generated JS is out of sync'
html=(R/'index.html').read_text(encoding='utf8')
assert 'const STORIES=' not in html,'Story data should not be embedded'
assert html.count('<script src=')==5
assert 'https://timbadmaev.github.io/danetki/' in html
assert 'Sanya-Travel-Guide/danetki' not in html
assert 'rel="canonical"' in html
sw=(R/'sw.js').read_text(encoding='utf8')
cache=re.search(r"const CACHE = '([^']+)'",sw)
version=re.search(r"const APP_CACHE_VERSION='([^']+)'",(R/'app/core.js').read_text(encoding='utf8'))
assert cache and version and cache.group(1)==version.group(1)
for name in ['styles/main.css','data/stories.js','app/core.js','app/features.js','app/engagement.js','app/diagnostics.js','manifest.webmanifest','icon.svg','privacy.html','sitemap.xml','robots.txt','assets/social-card.png','.nojekyll']:
 assert (R/name).exists(),name
for match in re.findall(r'''(?:href|src)="(\./[^"#]+)"''',html):
 assert (R/match[2:]).exists(),match
for part in ['init','index']:
 pass
# Preset packs must not turn suddenly grim or more difficult and then easy again.
features=(R/'app/features.js').read_text(encoding='utf8')
byid={s['id']:s for s in stories}
for block in features.split("{id:'")[1:]:
 mode=block.split("'",1)[0]
 if 'ids:[' not in block: continue
 raw=block.split('ids:[',1)[1].split(']',1)[0]
 ids=[int(x) for x in raw.split(',')]
 levels=[byid[i]['level'] for i in ids]
 assert levels==sorted(levels), f'Nonprogressive pack: {mode} {levels}'
 if mode in ('company','family'):
  assert not any(byid[i]['sensitive'] for i in ids),f'Sensitive plot in {mode}'
assert len(list((R/'topics').glob('*/index.html')))==11
assert (R/'topics/index.html').exists()
print('PASS v7: 280 stable stories, categories, authored JS, PWA, SEO pages, assets and content checks')
