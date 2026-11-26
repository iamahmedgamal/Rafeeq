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
 choose('مجموعة المحتوى','placeDetails');choose('المكتب المستهدف','office-001')
 field('اسم المكتب حسب المصدر','Synthetic corrected existing office');field('خط العرض (latitude)','30.04347');field('خط الطول (longitude)','31.2');field('رابط المصدر (HTTPS)','https://example.test/office-source');field('تاريخ قراءة المصدر','2026-11-25')
 clicktext('مراجعة الملاحظة قبل النشر');time.sleep(.1)
 assert '30.04347' in evaluate("document.querySelector('[role=dialog]').innerText") and '31.2' in evaluate("document.querySelector('[role=dialog]').innerText")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-location-review-320.png','wb').write(base64.b64decode(image))
 clicktext('إلغاء');time.sleep(.1);assert evaluate("requests.filter(x=>x.op==='save').length")==0
 clicktext('مراجعة الملاحظة قبل النشر');time.sleep(.1);evaluate('window.failSave=true');clicktext('تأكيد النشر');time.sleep(.15)
 assert 'Synthetic publication failure' in evaluate("document.querySelector('[role=dialog]').innerText")
 clicktext('إلغاء');time.sleep(.1);evaluate('window.failSave=false');clicktext('مراجعة الملاحظة قبل النشر');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.2)
 assert evaluate('saved.items[0].patch.lat')==30.04347 and evaluate('saved.items[0].itemId')=='office-001'
 evaluate("localStorage.setItem('rfq_fav_places',JSON.stringify(['مجمع التحرير (مجمع المصالح الحكومية)','Unrelated saved office']));window.showPlaces()");time.sleep(.2);clicktext('عرض كل المكاتب المسجلة');time.sleep(.1)
 assert 'Synthetic corrected existing office' in evaluate('document.body.innerText')
 evaluate("[...document.querySelectorAll('p')].find(x=>x.textContent==='Synthetic corrected existing office').click()");time.sleep(.1)
 assert '★ محفوظ في المفضلة' in evaluate('document.body.innerText')
 assert evaluate("JSON.parse(localStorage.getItem('rfq_fav_places')).includes('place:office-001')")
 clicktext('★ محفوظ في المفضلة');time.sleep(.1);assert evaluate("JSON.parse(localStorage.getItem('rfq_fav_places')).length")==1
 clicktext('☆ حفظ في المفضلة');time.sleep(.1);assert evaluate("JSON.parse(localStorage.getItem('rfq_fav_places')).includes('place:office-001')")
 evaluate("saved={...saved,items:saved.items.map(x=>({...x,patch:{...x.patch,name:'Synthetic second correction'}}))};window.showPlaces()");time.sleep(.15)
 assert 'Synthetic second correction' in evaluate('document.body.innerText') and '★ محفوظ في المفضلة' in evaluate('document.body.innerText')
 clicktext('★ محفوظ في المفضلة');time.sleep(.1);assert evaluate("JSON.parse(localStorage.getItem('rfq_fav_places')).length")==1
 assert evaluate("JSON.parse(localStorage.getItem('rfq_fav_places')).includes('Unrelated saved office')")
 assert 'خط العرض التقريبي' in evaluate("document.querySelector('[data-testid=place-text-source]').innerText")
 assert evaluate("(()=>{const a=[...document.querySelectorAll('a')].filter(a=>a.href.includes('google.com/maps'));return a.length>0&&a.every(a=>a.href.includes('/maps/search/'))})()")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-location-customer-320.png','wb').write(base64.b64decode(image))
 print('PASS actual place editor review/cancel/failure/retry save joins customer exact office identity, approximate coordinates and search-only map')

finally:p.terminate();server.shutdown()
