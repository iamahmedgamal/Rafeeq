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
 choose('مجموعة المحتوى','placeServices');choose('المكتب لربط الخدمات','office-001')
 evaluate("[...document.querySelectorAll('input[type=checkbox]')].filter(x=>x.checked).forEach(x=>x.click());document.querySelector('[aria-label=\"خدمة المكتب: passport\"]').click()");time.sleep(.1)
 field('مصدر ربط المكتب HTTPS','https://example.test/office-services');field('تاريخ مصدر ربط المكتب','2026-11-25')
 clicktext('مراجعة خدمات المكتب قبل النشر');time.sleep(.1)
 assert 'office-001' in evaluate("document.querySelector('[role=dialog]').innerText") and 'passport' in evaluate("document.querySelector('[role=dialog]').innerText")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-services-review-320.png','wb').write(base64.b64decode(image))
 clicktext('إلغاء');time.sleep(.1);assert evaluate("requests.filter(x=>x.op==='save').length")==0
 clicktext('مراجعة خدمات المكتب قبل النشر');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.15)
 assert evaluate("saved.items[0].patch.serviceIds.join(',')")=='passport'
 evaluate("window.showPlaces('id-card')");time.sleep(.15);clicktext('عرض كل المكاتب المسجلة');time.sleep(.1)
 assert 'مجمع التحرير (مجمع المصالح الحكومية)' not in evaluate('document.body.innerText')
 evaluate("window.showPlaces('passport')");time.sleep(.2)
 evaluate("[...document.querySelectorAll('p')].find(x=>x.textContent==='مجمع التحرير (مجمع المصالح الحكومية)').click()");time.sleep(.1)
 assert evaluate("document.querySelector('[data-testid=place-service-source] a').href")=='https://example.test/office-services'
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/place-services-customer-320.png','wb').write(base64.b64decode(image))
 evaluate('window.showAdmin()');time.sleep(.2);clicktext('مراجعة إزالة التعديل');time.sleep(.1);clicktext('تأكيد النشر');time.sleep(.15)
 assert evaluate('saved.items.length')==0
 evaluate("window.showPlaces('id-card')");time.sleep(.15);clicktext('عرض كل المكاتب المسجلة');time.sleep(.1)
 assert 'مجمع التحرير (مجمع المصالح الحكومية)' in evaluate('document.body.innerText')
 print('PASS actual existing office service reassignment review/cancel/save source join and removal restores baseline')

finally:p.terminate();server.shutdown()
