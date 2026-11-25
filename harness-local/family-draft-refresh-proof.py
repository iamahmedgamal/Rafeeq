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
 transit=len(sys.argv)>1
 evaluate('window.holdRead=true')
 clicktext('تحميل السجلات' if transit else 'تحميل الإرشادات');time.sleep(.1)
 assert evaluate("document.querySelector('[data-history]').disabled")==True
 assert evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('إضافة')).disabled")==True
 evaluate("document.querySelector('[data-history]').click();[...document.querySelectorAll('button')].find(b=>b.textContent.includes('إضافة')).click()")
 if transit: evaluate('window.retainedEdit?.()')
 assert evaluate("!document.querySelector('fieldset input') && !window.historyOpened")
 evaluate('window.holdRead=false;pending.forEach(r=>r())');time.sleep(.1)
 clicktext('إضافة رحلة سفر مستقلة' if transit else 'إضافة سؤال وإجابة مستقل');time.sleep(.1)
 evaluate("(()=>{const e=document.querySelector('fieldset input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'Synthetic family draft');e.dispatchEvent(new Event('input',{bubbles:true}))})()")
 time.sleep(.1)
 before=evaluate('reads');clicktext('تحديث القائمة');time.sleep(.1);assert evaluate('reads')==before
 evaluate('window.allow=true;window.failRead=true');clicktext('تحديث القائمة');time.sleep(.15)
 assert evaluate("!!document.querySelector('fieldset input')"),'Failed refresh discarded draft'
 assert evaluate("document.querySelector('fieldset input').value")=='Synthetic family draft'
 evaluate('window.allow=false')
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False
 evaluate("document.querySelector('fieldset input').scrollIntoView({block:'center'})")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/transit-refresh-draft-320.png' if transit else '/downloads/family-refresh-draft-320.png','wb').write(base64.b64decode(image))
 before=evaluate('reads');clicktext('إعادة محاولة الدفعة');time.sleep(.1);assert evaluate('reads')==before;assert evaluate("!!document.querySelector('fieldset input')")
 evaluate('window.failRead=false;window.holdRead=true;window.allow=true');clicktext('إعادة محاولة الدفعة');time.sleep(.15)
 assert evaluate("document.querySelector('fieldset').disabled")==True
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False
 assert evaluate('alerts.length')>0
 evaluate('window.holdRead=false;pending.forEach(r=>r())');time.sleep(.15)
 assert evaluate("!document.querySelector('fieldset input')")
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==True
 print('PASS actual FamilyGuides denied refresh zero read; failed refresh exact draft and guard retained; successful retry replaces list and closes accepted draft')

finally:p.terminate();server.shutdown()
