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
 assert evaluate('calls')==0

 clicktext('قراءة الظهور مرة واحدة');time.sleep(.3);assert evaluate('calls')==1;assert '0' in evaluate('document.body.innerText')
 evaluate("window.metricMode='partial'");clicktext('قراءة الظهور مرة واحدة');time.sleep(.3);assert 'على الأقل 200' in evaluate('document.body.innerText')
 call('Emulation.setDeviceMetricsOverride',{'width':390,'height':1000,'deviceScaleFactor':1,'mobile':False});time.sleep(.1)
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/presence-partial-390.png','wb').write(base64.b64decode(image))
 evaluate('window.clockShift=181000;window.metricTicks.forEach(f=>f())');time.sleep(.15);assert 'على الأقل 0' in evaluate('document.body.innerText');assert evaluate('calls')==2
 evaluate("window.metricMode='offline'");clicktext('قراءة الظهور مرة واحدة');time.sleep(.3);assert 'الاتصال بالمصدر مش متاح' in evaluate('document.body.innerText');assert 'على الأقل 200' not in evaluate('document.body.innerText')
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/presence-offline-390.png','wb').write(base64.b64decode(image))
 evaluate("window.metricMode='zero'");clicktext('قراءة الظهور مرة واحدة');time.sleep(.3);assert evaluate('calls')==4;assert 'الاتصال بالمصدر مش متاح' not in evaluate('document.body.innerText')
 print('PASS manual no mount reads, empty zero, capped lower bound, actual local clock expiry without reads, offline hides previous value, retry')

finally:p.terminate();server.shutdown()
