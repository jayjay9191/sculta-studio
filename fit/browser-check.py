from pathlib import Path
from playwright.sync_api import sync_playwright
import json,subprocess,sys
root=Path.cwd()
out=root/'output/playwright'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge')
 page=b.new_page(viewport=dict(width=1366,height=960),locale='zh-CN')
 page.set_default_timeout(3500)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto((root/'dist/fit.html').as_uri())
 status=page.locator('#status')
 assert '超差' in status.inner_text()
 page.screenshot(path=out/'desktop.png',full_page=True)
 for key,ok,mm in [('a',True,44),('bad',False,44),('good',True,64)]:
  page.click('#'+key)
  assert ('符合' in status.inner_text())==ok
  with page.expect_download() as ev:page.click('#json')
  report=json.loads(ev.value.path().read_bytes())
  assert report['pass']==ok and abs(report['measured']['pitch']-mm)<.001
  with page.expect_download() as ev:page.click('#stl')
  file=ev.value.path()
  check=subprocess.run(['node','fit/cli.mjs',str(file),str(report['target']['w']),'30','6',str(report['target']['p']),'4','.1'],capture_output=True)
  assert check.returncode==int(not ok) and json.loads(check.stdout)['pass']==ok
 page.fill('#p','44')
 assert '超差' in status.inner_text()
 page.fill('#p','')
 assert page.is_disabled('#json')
 page.click('#good')
 page.set_input_files('#upload','fit/stale.stl')
 page.wait_for_function("document.querySelector('#status').textContent.includes('超差')")
 page.set_input_files('#upload',dict(name='broken.stl',mimeType='model/stl',buffer=b'bogus'))
 page.wait_for_function("document.querySelector('#json').disabled")
 assert '无法核验' in status.inner_text()
 page.click('#good')
 page.click('#lang')
 assert 'Within tolerance' in status.inner_text()
 page.screenshot(path=out/'corrected.png',full_page=True)
 page.click('#bad')
 page.screenshot(path=out/'en.png',full_page=True)
 page.click('#good')
 for width in [320,375,390,768,854,1280]:
  page.set_viewport_size(dict(width=width,height=850))
  assert page.evaluate('document.documentElement.scrollWidth')<=width,width
  if width==390:page.screenshot(path=out/'mobile.png',full_page=True)
 assert not errors,errors
 print('PASS Edge / samples, JSON, CLI, STL roundtrip, malformed input, locale, 6 widths')
 import http.server,threading,re
 from functools import partial
 handler=partial(http.server.SimpleHTTPRequestHandler,directory='dist')
 with http.server.ThreadingHTTPServer(('127.0.0.1',0),handler) as server:
  threading.Thread(target=server.serve_forever,daemon=True).start()
  page.set_viewport_size(dict(width=1520,height=960))
  page.goto('http://127.0.0.1:'+str(server.server_port)+'/')
  print(page.locator('button').all_inner_texts()[:18])
  page.get_by_role('button',name=re.compile('^export$|^导出$',re.I)).first.click(timeout=12000)
  with page.expect_popup() as event:page.get_by_role('link',name=re.compile('Fit Check')).click()
  event.value.locator('#status').wait_for()
  print('Studio to Fit Check',event.value.locator('#status').inner_text())
  server.shutdown()
 b.close()
