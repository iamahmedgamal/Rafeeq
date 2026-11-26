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
 clicktext('تحميل السجلات' if len(sys.argv)>1 else 'تحميل المدارس');time.sleep(.15)
 assert evaluate('reads')==1
 assert 'malformed-list' in evaluate('document.body.innerText')
 def checkbuttons(fragment,disabled):
  return evaluate("(()=>{const a=[...document.querySelectorAll('button')].filter(b=>b.textContent.includes("+json.dumps(fragment)+"));return a.length>0&&a.every(b=>b.disabled==="+str(disabled).lower()+")})()")
 assert checkbuttons('تعديل السجل: malformed-list' if len(sys.argv)>1 else 'تعديل المدرسة: malformed-list',True)
 assert checkbuttons(('تعديل السجل: Synthetic supported hub' if 'hub' in sys.argv[1] else 'تعديل السجل: A to B') if len(sys.argv)>1 else 'تعديل المدرسة: Synthetic supported row',False)
 evaluate('window.scrollTo(0,document.body.scrollHeight)')
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/catalog-legacy-'+('hub' if len(sys.argv)>1 and 'hub' in sys.argv[1] else 'transit' if len(sys.argv)>1 else 'schools')+'-320.png','wb').write(base64.b64decode(image))
 print('PASS actual catalog malformed and supported list controls nonempty verified')

finally:p.terminate();server.shutdown()
