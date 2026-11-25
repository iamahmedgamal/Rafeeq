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

 call('Emulation.setDeviceMetricsOverride',{'width':390,'height':1000,'deviceScaleFactor':1,'mobile':False})
 clicktext('تأكيد الدخول بجوجل');time.sleep(.1)
 evaluate("window.__mode='small';window.__failAt=1");clicktext('بدء التصدير');time.sleep(.25)
 text=evaluate('document.body.innerText');assert 'الدفعات المؤكدة فقط' in text,text
 result=evaluate("(async()=>{const a=document.querySelector('a[download]'),j=await(await fetch(a.href)).json();window.parts=[j];return{count:j.records.length,partial:j.summary.partial,part:j.metadata.part}})()")
 assert result=={'count':1,'partial':True,'part':1},result
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/export-interrupted-390.png','wb').write(base64.b64decode(image))
 evaluate("window.__failAt=-1;const s=document.querySelector('select');Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,'payments');s.dispatchEvent(new Event('change',{bubbles:true}))")
 clicktext('استكمال التصدير');time.sleep(.25)
 result=evaluate("(async()=>{const a=document.querySelector('a[download]'),j=await(await fetch(a.href)).json();window.parts.push(j);return{ids:parts.flatMap(p=>p.records.map(r=>r.id)),partial:j.summary.partial,part:j.metadata.part,lastRequests:__requests.slice(-2)}})()")
 assert len(result['ids'])==len(set(result['ids']))==3,result
 assert result['part']==2 and result['partial']==False,result
 assert all('section' not in r and 'cursor'in r for r in result['lastRequests']),result
 image=call('Page.captureScreenshot',{'format':'png','captureBeyondViewport':False})['data'];open('/downloads/export-resumed-390.png','wb').write(base64.b64decode(image))
 evaluate("window.__failAt=0");clicktext('بدء التصدير');time.sleep(.2);assert evaluate("!document.querySelector('a[download]')")
 evaluate("window.__failAt=-1;window.showSaveFilePicker=async()=>{throw new DOMException('cancel','AbortError')}");calls=evaluate('__requests.length');clicktext('بدء التصدير');time.sleep(.2);assert evaluate('__requests.length')==calls;assert 'تم إلغاء اختيار الملف' in evaluate('document.body.innerText')
 evaluate("window.__mode='small';window.__failAt=1;window.saved=[];window.__closed=0;window.__aborted=0;window.showSaveFilePicker=async()=>({createWritable:async()=>({write:async v=>window.saved.push(v),close:async()=>window.__closed++,abort:async()=>window.__aborted++})})")
 clicktext('بدء التصدير');time.sleep(.2);assert evaluate('__closed')==1 and evaluate('__aborted')==0
 result=evaluate("JSON.parse(saved.join('')).summary");assert result['total']==1 and result['partial']==True,result
 evaluate("window.__failAt=0;window.saved=[];window.__closed=0;window.__aborted=0");clicktext('بدء التصدير');time.sleep(.2);assert evaluate('__aborted')==1 and evaluate('__closed')==0
 evaluate("window.__failAt=-1;window.__mode='held';window.showSaveFilePicker=undefined");clicktext('بدء التصدير');time.sleep(.15);evaluate("window.__switch('other-owner');window.__pending.forEach(f=>f())");time.sleep(.2);assert evaluate("!document.querySelector('a[download]')")
 print('PASS actual Export first-page failure no output; interrupted confirmed-part1; exact cursor resume part2 with unique3 and frozen scope; picker cancel zero request; direct stream partial closed validJSON and first-failure aborted; held account change no output')

finally:p.terminate();server.shutdown()
