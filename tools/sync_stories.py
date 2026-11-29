"""Regenerate the only runtime story bundle from the human-editable stories.json."""
from pathlib import Path
import json
R=Path(__file__).resolve().parents[1]
s=json.loads((R/'stories.json').read_text(encoding='utf8'))
(R/'data/stories.js').write_text('/* GENERATED from stories.json: do not edit by hand. */\nconst STORIES='+json.dumps(s,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print('Synced',len(s),'stories')
