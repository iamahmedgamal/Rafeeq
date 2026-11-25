import sys
import subprocess,tempfile,time,urllib.request,json,websocket,http.server,threading,os
os.chdir('/tmp');server=http.server.ThreadingHTTPServer(('127.0.0.1',8780),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
p=subprocess.Popen(['google-chrome','--headless','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=9250','--remote-allow-origins=*','--user-data-dir='+tempfile.mkdtemp(),'http://127.0.0.1:8780/case-draft.html'+(sys.argv[1] if len(sys.argv)>1 else '')],stdout=open('/tmp/session-chrome.log','w'),stderr=subprocess.STDOUT)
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
 print(evaluate("document.body.innerText"))
 evaluate("(()=>{const e=document.querySelector('[aria-label=\"الخدمة السحابية للحالات\"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'cloud-parent');e.dispatchEvent(new Event('change',{bubbles:true}));return true})()")
 time.sleep(.2)
 evaluate("(()=>{const e=document.querySelector('[aria-label=\"اسم الحالة السحابية\"]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'مسودة الحالة المحفوظة');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()")
 time.sleep(.2)

 def fill(label,value):
  evaluate("(()=>{const e=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==="+json.dumps(label)+");Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,"+json.dumps(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()")
  time.sleep(.12)
 fill('اسم الخدمة','Parent draft synthetic');fill('مصدر الإدخال','Synthetic source')
 evaluate("window.confirms=[];window.confirm=msg=>{confirms.push(msg);return false}")
 clicktext('مراجعة الخدمة قبل الحفظ');time.sleep(.2)
 assert evaluate("confirms.length") == 1
 assert evaluate("!document.querySelector('[role=dialog]')")
 assert evaluate("document.querySelector('[aria-label=\"اسم الحالة السحابية\"]').value")=='مسودة الحالة المحفوظة'
 evaluate("window.confirm=msg=>{confirms.push(msg);return true}")
 clicktext('مراجعة الخدمة قبل الحفظ');time.sleep(.2)
 assert evaluate("!!document.querySelector('[role=dialog]')")
 clicktext('إلغاء المراجعة');time.sleep(.2)
 assert evaluate("document.querySelector('[aria-label=\"اسم الحالة السحابية\"]').value")=='مسودة الحالة المحفوظة'
 evaluate("window.failCommit=true")
 clicktext('مراجعة الخدمة قبل الحفظ');clicktext('تأكيد حفظ الخدمة');time.sleep(.2)
 assert evaluate("document.querySelector('[role=dialog]').textContent.includes('Synthetic commit failure')")
 assert evaluate("commits")==0
 assert evaluate("document.querySelector('[aria-label=\"اسم الحالة السحابية\"]').value")=='مسودة الحالة المحفوظة'
 clicktext('إلغاء المراجعة');evaluate("window.failCommit=false")
 clicktext('مراجعة الخدمة قبل الحفظ');clicktext('تأكيد حفظ الخدمة');time.sleep(.3)
 assert evaluate("commits")==1 and evaluate("reads")==2
 assert evaluate("document.querySelector('[aria-label=\"الخدمة السحابية للحالات\"]').value")==''
 assert evaluate("Object.values(store).some(x=>x.name==='Parent draft synthetic')")
 print('PASS parent save denied nested draft prompt; review cancel keeps draft; failed commit keeps both; success after explicit discard resets child')
 # Establish child draft only for single-prompt history and shared navigation.
 evaluate("(()=>{const e=document.querySelector('[aria-label=\"الخدمة السحابية للحالات\"]');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,'cloud-parent');e.dispatchEvent(new Event('change',{bubbles:true}));return true})()")
 time.sleep(.2)
 fill('اسم الحالة السحابية','History preserved draft')
 fill('هوية الخدمة لفتح السجل','cloud-parent')

 evaluate("confirms=[];window.confirm=msg=>{confirms.push(msg);return false}")
 clicktext('فتح السجل بالهوية');time.sleep(.2)
 assert evaluate("confirms.length")==1 and evaluate("sourceReads")==0 and evaluate("historyReads")==0
 evaluate("confirms=[];window.confirm=msg=>{confirms.push(msg);return true}")
 clicktext('فتح السجل بالهوية');time.sleep(.3)
 assert evaluate("confirms.length")==1 and evaluate("sourceReads")==1 and evaluate("historyReads")==1
 for answer in [False,True]:
  evaluate("confirms=[];window.confirm=msg=>{confirms.push(msg);return "+str(answer).lower()+"}")
  result=evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")
  assert result==answer and evaluate("confirms.length")==1
 assert evaluate("document.querySelector('[aria-label=\"اسم الحالة السحابية\"]').value")=='History preserved draft'
 print('PASS history identity denied/accepted each one prompt; accepted one source+one history read; shared nav denied/accepted each one prompt')
 call('Emulation.setDeviceMetricsOverride',{'width':320,'height':900,'deviceScaleFactor':1,'mobile':False})
 evaluate("document.querySelector('[aria-label=\"اسم الحالة السحابية\"]').scrollIntoView({block:'center'})")
 time.sleep(.2)
 image=call('Page.captureScreenshot',{'format':'png'})['data'];open('/downloads/case-cross-editor-preserved-320.png','wb').write(base64.b64decode(image))
finally:p.terminate();server.shutdown()
