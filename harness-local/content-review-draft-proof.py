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
 evaluate("(()=>{let s=[...document.querySelectorAll('select')].find(s=>s.getAttribute('aria-label')==='نوع الطلب');s.value=s.options[1].value;s.dispatchEvent(new Event('change',{bubbles:true}))})()")
 time.sleep(.1)
 evaluate("(()=>{const e=document.querySelector('input[maxlength]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'Synthetic retained draft');e.dispatchEvent(new Event('input',{bubbles:true}))})()")
 time.sleep(.1)
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False
 evaluate('window.allow=true');clicktext('معاينة النسخة');time.sleep(.1);assert evaluate("!!document.querySelector('[role=dialog]')")
 clicktext('إلغاء');time.sleep(.1);evaluate('window.allow=false')
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False,'Cancelled preview lost protection'
 assert evaluate("document.querySelector('input[maxlength]').value")=='Synthetic retained draft'
 evaluate('window.allow=true');clicktext('مراجعة إزالة التعديل');time.sleep(.1);clicktext('إلغاء');time.sleep(.1);evaluate('window.allow=false')
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False,'Cancelled removal lost protection'
 evaluate('window.allow=true;window.failRead=true');clicktext('إعادة تحميل المحتوى');time.sleep(.1);evaluate('window.allow=false')
 assert evaluate("window.dispatchEvent(new Event('rafeeq:admin-draft-navigation',{cancelable:true}))")==False,'Failed refresh lost protection'
 assert evaluate("document.querySelector('input[maxlength]').value")=='Synthetic retained draft'
 evaluate("document.querySelector('input[maxlength]').scrollIntoView({block:'center'})")
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/content-draft-retained-320.png','wb').write(base64.b64decode(image))
 assert evaluate("requests.filter(x=>!['read','history','preview'].includes(x)).length")==0
 print('PASS actual AppContent: cancelled preview/removal and failed refresh retain exact draft and navigation guard, zero writes')

finally:p.terminate();server.shutdown()
