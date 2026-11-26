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
 def fill(label,value):evaluate("(()=>{const e=[...document.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==="+json.dumps(label)+");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}))})()")
 fill('هوية السجل السحابي','exact-off-page');clicktext('تحميل السجل بالهوية');time.sleep(.15)
 assert evaluate('reads')==0 and evaluate('singleReads.length')==1
 assert 'Synthetic exact question' in evaluate('document.body.innerText')
 clicktext('تعديل الإرشاد المحمّل بالهوية');time.sleep(.1)
 assert evaluate("document.querySelector('fieldset input').value")=='Synthetic exact question'
 evaluate('window.allow=true');clicktext('إلغاء التحرير');time.sleep(.1)
 fill('هوية السجل السحابي','bad');clicktext('تحميل السجل بالهوية');time.sleep(.1)
 assert evaluate("![...document.querySelectorAll('button')].some(b=>b.textContent.includes('تعديل الإرشاد المحمّل بالهوية'))")
 assert 'بنية الإرشاد المدعومة' in evaluate('document.body.innerText')
 fill('هوية السجل السحابي','missing');clicktext('تحميل السجل بالهوية');time.sleep(.1);assert 'مفيش سجل سحابي' in evaluate('document.body.innerText')
 fill('هوية السجل السحابي','exact-off-page');evaluate('window.failOne=true');clicktext('تحميل السجل بالهوية');time.sleep(.1);assert 'قراءة السجل فشلت' in evaluate('document.body.innerText')
 evaluate('window.failOne=false');clicktext('تحميل السجل بالهوية');time.sleep(.1)
 clicktext('تحميل الإرشادات');time.sleep(.1)
 assert 'malformed-list' in evaluate('document.body.innerText')
 assert evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('تعديل النص: malformed-list')).every(b=>b.disabled)")
 assert evaluate("[...document.querySelectorAll('button')].filter(b=>b.textContent.includes('تعديل النص: Synthetic supported row')).every(b=>!b.disabled)")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/family-exact-320.png','wb').write(base64.b64decode(image))
 print('PASS actual FamilyGuide exact lookup1read/0list independent off-page record opens exact editor, malformed read-only, missing/failure/retry distinguished')

finally:p.terminate();server.shutdown()
