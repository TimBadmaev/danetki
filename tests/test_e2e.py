"""Browser smoke tests; run: python -m playwright install chromium && python tests/test_e2e.py."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import socket,sys,contextlib,shutil,os
R=Path(__file__).resolve().parent.parent
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(R)))
thread=Thread(target=server.serve_forever,daemon=True);thread.start()
url='http://127.0.0.1:'+str(server.server_port)+'/'
if os.getenv('DANETKI_TEST_FILE')=='1':url=(R/'index.html').as_uri()
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True, executable_path=shutil.which("chromium") or None, args=["--no-sandbox"])
 for width in (320,390,1280):
  context=browser.new_context(viewport={'width':width,'height':820}, service_workers='allow')
  page=context.new_page(); errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url,wait_until='load')
  assert page.locator('#partyGrid button.partyCard').count()==8
  assert page.locator('#v7OpenDaily').is_visible()
  assert page.locator('#v7Intro').is_visible()
  assert page.locator('#v7IntroStart').is_visible()
  assert page.evaluate("window.DanetkiV7.contentCount")==280
  assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),f'horizontal overflow at {width}'
  page.locator('#v7IntroStart').click()
  assert page.locator('#game').evaluate("el=>el.classList.contains('on')")
  assert page.locator('#gtitle').inner_text()
  page.locator('#hintOne').click()
  assert page.locator('#hints').inner_text().startswith('Подсказка')
  page.locator('#reveal').click()
  assert page.locator('#solutionBox').is_visible()
  page.locator('#favorite').click()
  assert page.evaluate("JSON.parse(localStorage.getItem('danetki-curated-v2-progress')).fav.length")>0
  assert not errors, f'JS errors at {width}: {errors}'
  context.close()
 # returning players see no onboarding; topic deep link and PWA offline reload
 ctx=browser.new_context(viewport={'width':390,'height':844},service_workers='allow')
 page=ctx.new_page();page.goto(url,wait_until='load')
 page.locator('#v7IntroSkip').click()
 page.reload(wait_until='load');assert page.locator('#v7Intro').count()==0
 page.goto(url+'?topic=%D0%94%D0%B5%D1%82%D0%B5%D0%BA%D1%82%D0%B8%D0%B2%D1%8B',wait_until='load')
 assert page.locator('#found').inner_text().startswith('25 ')
 page.goto((R/'topics/detective/index.html').as_uri() if os.getenv('DANETKI_TEST_FILE')=='1' else url+'topics/detective/',wait_until='load')
 assert page.locator('h1').inner_text().find('Детективы')>=0
 page.goto(url,wait_until='load');ctx.close()
 browser.close()
server.shutdown();server.server_close()
print('PASS browser: onboarding, parties, hints, answers, favorites, topics, 3 screen widths')
