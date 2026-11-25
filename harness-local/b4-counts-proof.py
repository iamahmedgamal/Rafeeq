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
 clicktext('تحميل بيانات النظرة العامة عند الطلب');time.sleep(.3)
 text=evaluate('document.body.innerText');print(text[:1800]);assert 'المصدر رجّع بيانات غير متوقعة' in text;assert '-3' not in text and '-4' not in text
 call('Emulation.setDeviceMetricsOverride',{'width':390,'height':1000,'deviceScaleFactor':1,'mobile':False});time.sleep(.2)
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/b4-invalid-counts-390.png','wb').write(base64.b64decode(image))
 evaluate("window.metricMode='zero'");clicktext('تحميل بيانات النظرة العامة عند الطلب');time.sleep(.3)
 text=evaluate('document.body.innerText');assert 'المصدر رجّع بيانات غير متوقعة' not in text
 print('PASS invalid counter payloads unavailable vs confirmed zero after refresh; source calls',evaluate('calls'))
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/b4-confirmed-zero-390.png','wb').write(base64.b64decode(image))

 for mode,message in [('missing','المصدر رجّع بيانات غير متوقعة'),('offline','الاتصال بالمصدر مش متاح'),('loading','جاري التحميل')]:
  evaluate('window.metricMode='+json.dumps(mode));clicktext('تحميل بيانات النظرة العامة عند الطلب');time.sleep(.25)
  text=evaluate('document.body.innerText');assert message in text,(mode,text[:1100])
  image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/b4-'+mode+'-390.png','wb').write(base64.b64decode(image))
  if mode=='loading':
   evaluate("window.metricMode='zero';window.metricResolves.forEach(f=>f())");time.sleep(.25);assert 'جاري التحميل' not in evaluate('document.body.innerText')
 print('PASS no metric reads before explicit request; missing asset invalid; offline unavailable; loading clears old counter; retry restores confirmed zero')

finally:p.terminate();server.shutdown()
