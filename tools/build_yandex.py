"""Generate an HTML5 ZIP for review in the Yandex Games developer console.
SDK is only included in the Yandex distribution; main GitHub Pages game remains independent.
"""
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import tempfile,shutil
R=Path(__file__).resolve().parents[1]
out=R.parent/'danetki_yandex_games_v7.zip'
with tempfile.TemporaryDirectory() as d:
 site=Path(d)
 for relative in ['index.html','sw.js','manifest.webmanifest','icon.svg','stories.json','privacy.html']:
  shutil.copy2(R/relative,site/relative)
 for dirname in ['app','data','styles','assets']:
  shutil.copytree(R/dirname,site/dirname)
 html=(site/'index.html').read_text(encoding='utf8')
 # SDK is dynamically supplied by the Yandex Games host.
 # From SDK v2 docs: load /sdk.js before YaGames.init(), call LoadingAPI.ready only when game is interactive.
 sdk='''<script src="/sdk.js"></script><script>
(async function(){
 try{
  if(typeof YaGames==='undefined')return;
  const ysdk=await YaGames.init();
  window.danetkiYsdk=ysdk;
  if(ysdk.features?.LoadingAPI?.ready)await ysdk.features.LoadingAPI.ready();
 }catch(error){console.warn('Yandex Games SDK initialization issue',error)}
})();
</script>'''
 html=html.replace('</body>',sdk+'\n</body>')
 (site/'index.html').write_text(html,encoding='utf8')
 with ZipFile(out,'w',ZIP_DEFLATED) as z:
  for f in site.rglob('*'):
   if f.is_file(): z.write(f,f.relative_to(site))
 print(f'Yandex Games HTML5 package: {out} ({out.stat().st_size} bytes)')
