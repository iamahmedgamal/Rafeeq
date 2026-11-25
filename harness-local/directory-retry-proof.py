import sys
import subprocess,tempfile,time,urllib.request,json,websocket,http.server,threading,os
os.chdir('/tmp');server=http.server.ThreadingHTTPServer(('127.0.0.1',8780),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
p=subprocess.Popen(['google-chrome','--headless','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=9250','--remote-allow-origins=*','--user-data-dir='+tempfile.mkdtemp(),'http://127.0.0.1:8780/directory-retry.html'+(sys.argv[1] if len(sys.argv)>1 else '')],stdout=open('/tmp/session-chrome.log','w'),stderr=subprocess.STDOUT)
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



 time.sleep(1)
 def evaluate(code):
  result=js(code)
  if result.get('subtype')=='error':raise Exception(result)
  return result.get('value')
 typ='intercity' if 'intercity' in str(sys.argv) else 'school' if 'school' in str(sys.argv) else 'family' if 'family' in str(sys.argv) else 'transit'
 load={'school':'تحميل المدارس','family':'تحميل الإرشادات','transit':'تحميل السجلات','intercity':'تحميل السجلات'}[typ]
 more={'school':'تحميل 100 مدرسة أخرى','family':'تحميل 100 إرشاد آخر','transit':'تحميل 100 سجل آخر','intercity':'تحميل 100 سجل آخر'}[typ]
 search={'school':'البحث في المدارس المحمّلة','family':'البحث في الإرشادات المحمّلة','transit':'البحث في السجلات المحمّلة','intercity':'البحث في السجلات المحمّلة'}[typ]
 evaluate('window.failNext=true');clicktext(load);time.sleep(.2)
 assert evaluate("!!document.querySelector('[role=alert]')")
 assert not evaluate("!![...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==="+json.dumps(search)+")")
 clicktext('إعادة محاولة الدفعة التي فشلت');time.sleep(.3)
 assert evaluate('q.length')==2 and evaluate('q[1].after') is None
 evaluate("(()=>{const e=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==="+json.dumps(search)+");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'r00');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()")
 time.sleep(.1)
 evaluate('window.failNext=true');clicktext(more);time.sleep(.25)
 result=evaluate("({last:q.at(-1),hasSearch:!![...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==="+json.dumps(search)+"),text:document.body.innerText.slice(-600),enabledActions:[...document.querySelectorAll('button')].filter(e=>/^(تعديل المدرسة:|تعديل النص:|تعديل السجل:|إزالة السجل:)/.test(e.textContent.trim())&&!e.disabled).length})")
 print(typ,result);assert result['last']['after']=='r099' and result['hasSearch'] and result['enabledActions']==0
 call('Emulation.setDeviceMetricsOverride',{'width':320,'height':900,'deviceScaleFactor':1,'mobile':False})
 evaluate("document.querySelector('[role=alert]').scrollIntoView({block:'start'})")
 time.sleep(.2)
 image=call('Page.captureScreenshot',{'format':'png'})['data'];open('/downloads/directory-'+typ+'-failed-retained-320.png','wb').write(base64.b64decode(image))
 clicktext('إعادة محاولة الدفعة التي فشلت');time.sleep(.25)
 assert evaluate("q.at(-1).after")=='r099'
 assert evaluate("[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==="+json.dumps(search)+").value")=='r00'
 assert evaluate("document.body.innerText.includes('135')")
 assert not evaluate("!!document.querySelector('[role=alert]')")
 # Refresh failure keeps135; exact retry starts again with null cursor.
 evaluate('window.failNext=true');clicktext('تحديث القائمة');time.sleep(.2)
 assert evaluate("document.body.innerText.includes('135')")
 clicktext('إعادة محاولة الدفعة التي فشلت');time.sleep(.25)
 assert evaluate('q.at(-1).after') is None
 assert evaluate("document.body.innerText.includes('100')")
 print('PASS',typ,'firstfail retry, appendfail retains100 locks actions retries cursor099 ends135, refreshfail retains135 retry resets100')

finally:p.terminate();server.shutdown()
