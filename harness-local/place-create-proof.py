import sys
import subprocess,tempfile,time,urllib.request,json,websocket,http.server,threading,os
os.chdir('/tmp');server=http.server.ThreadingHTTPServer(('127.0.0.1',8780),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
p=subprocess.Popen(['google-chrome','--headless','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=9250','--remote-allow-origins=*','--user-data-dir='+tempfile.mkdtemp(),'http://127.0.0.1:8780/b4-counts.html'+(sys.argv[1] if len(sys.argv)>1 else '')],stdout=open('/tmp/session-chrome.log','w'),stderr=subprocess.STDOUT)
try:
 for _ in range(40):
  try:
   tabs=json.load(urllib.request.urlopen('http://127.0.0.1:9250/json'));target=next(t for t in tabs if t['type']=='page');break
  except:time.sleep(.2)
 ws=websocket.create_connection(target['webSocketDebuggerUrl']);counter=0
 def call(method,params={}):
  global counter
  counter+=1;ws.send(json.dumps({'id':counter,'method':method,'params':params}))
  while True:
   r=json.loads(ws.recv())
   if r.get('id')==counter:return r.get('result',{})
 def js(code):return call('Runtime.evaluate',{'expression':code,'returnByValue':True,'awaitPromise':True}).get('result',{})

 import base64
 time.sleep(.5)

 def clicktext(t):return js("[...document.querySelectorAll('button')].find(x=>x.textContent.includes("+json.dumps(t)+")).click()")



 time.sleep(.7)
 def evaluate(code):
  result=js(code)
  if result.get('subtype')=='error':raise Exception(result)
  return result.get('value')


 call('Emulation.setDeviceMetricsOverride',{'width':320,'height':1000,'deviceScaleFactor':1,'mobile':False})
 def choose(label,value):evaluate("(()=>{const e=document.querySelector('[aria-label=\"'+"+json.dumps(label)+"+'\"]');e.value="+json.dumps(value)+";e.dispatchEvent(new Event('change',{bubbles:true}))})()");time.sleep(.1)
 def field(label,value):evaluate("(()=>{const e=[...document.querySelectorAll('label')].find(x=>x.textContent.startsWith("+json.dumps(label)+")).querySelector('input,textarea');Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}))})()");time.sleep(.05)
 choose('مجموعة المحتوى','placeCreate');choose('الخدمة المرتبطة بالمكتب','id-card')
 for label,value in [('هوية المكتب custom-office-','custom-office-synthetic'),('اسم المكتب الجديد','Synthetic added office'),('عنوان المكتب الجديد','Synthetic sourced address'),('مواعيد المكتب حسب المصدر','Check before visiting'),('خط العرض التقريبي','30.1'),('خط الطول التقريبي','31.2'),('مصدر المكتب HTTPS','https://example.test/new-office'),('تاريخ مصدر المكتب','2026-11-25')]:field(label,value)
 clicktext('مراجعة المكتب الجديد قبل النشر');time.sleep(.1)
 assert 'Synthetic added office' in evaluate("document.querySelector('[role=dialog]').innerText")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-create-review-320.png','wb').write(base64.b64decode(image))
 clicktext('إلغاء');time.sleep(.1);assert evaluate("requests.filter(x=>x.op==='save').length")==0
 clicktext('مراجعة المكتب الجديد قبل النشر');time.sleep(.1);evaluate('window.failSave=true');clicktext('تأكيد النشر');time.sleep(.15)
 assert 'Synthetic publication failure' in evaluate("document.querySelector('[role=dialog]').innerText")
 clicktext('إلغاء');time.sleep(.1);evaluate('window.failSave=false');clicktext('مراجعة المكتب الجديد قبل النشر');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.2)
 assert evaluate('saved.items[0].itemId')=='custom-office-synthetic' and evaluate('saved.items[0].patch.serviceId')=='id-card'
 evaluate('window.showPlaces()');time.sleep(.2);clicktext('عرض كل المكاتب المسجلة');time.sleep(.1)
 evaluate("[...document.querySelectorAll('p')].find(x=>x.textContent==='Synthetic added office').click()");time.sleep(.1)
 assert 'Synthetic sourced address' in evaluate('document.body.innerText')
 assert evaluate("document.querySelector('[data-testid=place-text-source] a').href")=='https://example.test/new-office'
 assert evaluate("(()=>{const a=[...document.querySelectorAll('a')].filter(a=>a.href.includes('google.com/maps'));return a.length>0&&a.every(a=>a.href.includes('/maps/search/'))})()")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-create-customer-320.png','wb').write(base64.b64decode(image))
 assert evaluate("!!document.querySelector('.rf-sheet-panel')")
 # Customer live config update keeps latest text, removal and service move close old sheet.
 evaluate("window.saved={...saved,items:saved.items.map(x=>({...x,patch:{...x.patch,name:'Synthetic live updated'}}))};window.showPlaces()");time.sleep(.15)
 assert 'Synthetic live updated' in evaluate('document.body.innerText') and 'Synthetic added office' not in evaluate('document.body.innerText')
 evaluate("window.kept=structuredClone(saved);window.saved={...saved,items:[]};window.showPlaces()");time.sleep(.15)
 assert not evaluate("!!document.querySelector('.rf-sheet-panel')")
 evaluate("window.saved=structuredClone(kept);window.showPlaces()");time.sleep(.15)
 evaluate("[...document.querySelectorAll('p')].find(x=>x.textContent==='Synthetic live updated').click()");time.sleep(.1)
 assert evaluate("!!document.querySelector('.rf-sheet-panel')")
 evaluate("window.saved={...saved,items:saved.items.map(x=>({...x,patch:{...x.patch,serviceId:'birth-cert'}}))};window.showPlaces()");time.sleep(.15)
 assert not evaluate("!!document.querySelector('.rf-sheet-panel')")
 evaluate("window.saved=structuredClone(kept);window.showAdmin()");time.sleep(.2);choose('مجموعة المحتوى','placeCreate')
 # Raw whitespace identity must never overwrite an existing custom office.
 choose('الخدمة المرتبطة بالمكتب','id-card')
 for label,value in [('هوية المكتب custom-office-',' custom-office-synthetic '),('اسم المكتب الجديد','Synthetic unintended overwrite'),('عنوان المكتب الجديد','Synthetic address'),('مواعيد المكتب حسب المصدر','Check before visit'),('مصدر المكتب HTTPS','https://example.test/source'),('تاريخ مصدر المكتب','2026-11-25')]:field(label,value)
 before=evaluate('JSON.stringify(saved)');clicktext('مراجعة المكتب الجديد قبل النشر');time.sleep(.1)
 assert not evaluate("!!document.querySelector('[role=dialog]')") and evaluate('JSON.stringify(saved)')==before
 evaluate('window.allow=true');choose('مكتب إضافي محفوظ','custom-office-synthetic')
 # Successful refresh replaces selected form instead of leaving obsolete values.
 evaluate("window.saved={...saved,items:saved.items.map(x=>({...x,patch:{...x.patch,name:'Synthetic refreshed office'}}))}")
 field('اسم المكتب الجديد','Synthetic retained dirty office');evaluate('window.allow=false');clicktext('إعادة تحميل المحتوى');time.sleep(.1)
 assert evaluate("document.querySelector('[aria-label=\"اسم المكتب الجديد\"]').value")=='Synthetic retained dirty office'
 evaluate('window.allow=true');clicktext('إعادة تحميل المحتوى');time.sleep(.2)
 assert evaluate("document.querySelector('[aria-label=\"مكتب إضافي محفوظ\"]').value")==''
 choose('مكتب إضافي محفوظ','custom-office-synthetic')
 assert evaluate("document.querySelector('[aria-label=\"اسم المكتب الجديد\"]').value")=='Synthetic refreshed office'

 field('اسم المكتب الجديد','Synthetic edited addition');choose('الخدمة المرتبطة بالمكتب','birth-cert');clicktext('مراجعة المكتب الجديد قبل النشر');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.15)
 assert evaluate("saved.items[0].patch.name")=='Synthetic edited addition' and evaluate("saved.items[0].patch.serviceId")=='birth-cert'
 clicktext('مراجعة إزالة التعديل');time.sleep(.1);clicktext('إلغاء');time.sleep(.1);assert evaluate('saved.items.length')==1
 clicktext('مراجعة إزالة التعديل');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.15);assert evaluate('saved.items.length')==0
 print('PASS actual new office create review/cancel/failure/retry and customer sourced identity search-map join')

finally:p.terminate();server.shutdown()
