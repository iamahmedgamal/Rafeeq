import subprocess,tempfile,time,urllib.request,json,websocket,http.server,threading,os
os.chdir('/tmp');server=http.server.ThreadingHTTPServer(('127.0.0.1',8768),http.server.SimpleHTTPRequestHandler);threading.Thread(target=server.serve_forever,daemon=True).start()
p=subprocess.Popen(['google-chrome','--headless','--no-sandbox','--disable-dev-shm-usage','--remote-debugging-port=9238','--remote-allow-origins=*','--user-data-dir='+tempfile.mkdtemp(),'http://127.0.0.1:8768/session-harness.html'],stdout=open('/tmp/session-chrome.log','w'),stderr=subprocess.STDOUT)
try:
 for _ in range(40):
  try:
   tabs=json.load(urllib.request.urlopen('http://127.0.0.1:9238/json'));target=next(t for t in tabs if t['type']=='page');break
  except:time.sleep(.2)
 ws=websocket.create_connection(target['webSocketDebuggerUrl']);counter=0
 def call(method,params={}):
  global counter
  counter+=1;ws.send(json.dumps({'id':counter,'method':method,'params':params}))
  while True:
   r=json.loads(ws.recv())
   if r.get('id')==counter:return r.get('result',{})
 def js(code):return call('Runtime.evaluate',{'expression':code,'returnByValue':True,'awaitPromise':True}).get('result',{})
 print('ERRORS',js('window.harnessErrors'));time.sleep(1)
 print('ERRORS2',js('window.harnessErrors'))
 assert js('window.sessionProbe!==undefined').get('value') is True
 assert js('reads').get('value')==['settings/app']
 print('INITIAL',js('({reads,probe:!!window.sessionProbe,text:document.body.innerText.slice(0,250)})'))
 print('TICKETEXPORT_COLD',js("document.body.innerText.includes('تصدير ملخص التذاكر')"))
 print('START USERS',js("sessionProbe.setTab('users');true"));time.sleep(.2)
 print('QUEUE',js("sessionProbe.setTab('website');sessionProbe.loadStatic(false,['profiles']);true"));time.sleep(.2)
 print('MID',js('({reads,pending:Object.keys(pending)})'))
 print('RESOLVE',js('Object.values(pending).forEach(f=>f());true'));time.sleep(.4)
 print('AGAIN',js('Object.values(pending).forEach(f=>f());true'));time.sleep(.4)
 print('FINAL',js('({reads,d:sessionProbe.d.sources,loading:sessionProbe.staticLoading})'))
 print('CACHE_RETURN',js("sessionProbe.setTab('users');true"));time.sleep(.1);print('CACHE_READS',js('reads'))
 assert js('sessionProbe.staticLoading').get('value') is False
 assert js('reads.filter(x=>x==="settings/app").length').get('value')==1
 assert js('reads.filter(x=>x==="users").length').get('value')==2
 print('EXPORT_USERS',js("[...document.querySelectorAll('button')].find(x=>x.textContent.includes('تصدير الملخص')).click();true"));time.sleep(.1)
 assert 'google.com' in js('exports.at(-1).text()').get('value','')
 print('DRAFT',js("sessionProbe.setNotice('unsaved fixture');true"));time.sleep(.2)
 print('INDEPENDENT',js("sessionProbe.loadStatic(false,['profiles']);true"));time.sleep(.1);print(js('Object.values(pending).forEach(f=>f());true'));time.sleep(.2)
 print('PRESERVED',js('({notice:sessionProbe.notice,dirty:sessionProbe.settingsDirty,reads})'))
 print('SETTINGS_GUARDED',js("sessionProbe.loadStatic(false,['settings']);true"));time.sleep(.1);print('GUARD_RESULT',js('({notice:sessionProbe.notice,reads})'))
 assert js('sessionProbe.notice').get('value')=='unsaved fixture'
 assert js('reads.filter(x=>x==="settings/app").length').get('value')==1
 js("sessionProbe.setTab('home');true");time.sleep(.1);js("[...document.querySelectorAll('button')].find(x=>x.textContent.includes('تصدير البيانات وإدارة')).click();true");time.sleep(.1)
 assert js("document.body.innerText.includes('تصدير ملخص التذاكر')").get('value') is False
 js("[...document.querySelectorAll('button')].find(x=>x.textContent.includes('تصدير ملخص الداشبورد')).click();true");time.sleep(.1)
 assert js('exports.at(-1).text().then(JSON.parse).then(x=>x.paymentSample)').get('subtype')=='null'
 print('ASSERTED CSV loaded sample + JSON unavailable null + cold ticketCSV hidden PASS')
 print('TICKETS',js("sessionProbe.setTab('tickets');true"));time.sleep(.4);print(js('listeners'))
 print('HIDE',js("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));true"));time.sleep(.2);print('HIDDEN',js('listeners'))
 assert js('listeners.every(x=>!x.active)').get('value') is True
 print('RESTORE',js("Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'));true"));time.sleep(.2);print('RESTORED',js('listeners'))
 print('SCREEN',call('Page.captureScreenshot',{'format':'png'}).keys())
 import base64
 data=call('Page.captureScreenshot',{'format':'png'})['data'];open('/downloads/read-budget-session-tickets.png','wb').write(base64.b64decode(data))
 print('AI',js("sessionProbe.setTab('ai');true"));time.sleep(.1);print(js('Object.values(pending).forEach(f=>f());true'));time.sleep(.3);print('AI_SOURCE',js('({reads,text:document.body.innerText.slice(-600)})'))
 assert js('harnessErrors').get('value')==[]
 assert js('reads.filter(x=>x==="aiUsageLogs").length').get('value')==1
 print('FINAL_ERRORS',js('harnessErrors'))
 print('ASSERTED integration checks PASS')
 js("sessionProbe.loadStatic(false,['payments']);true");time.sleep(.05);js("rejectRead.paymentRequests({code:'resource-exhausted'});true");time.sleep(.15)
 assert js('sessionProbe.d.sources.payments').get('value')=='quota'
 assert js('sessionProbe.d.paymentsLoaded').get('value') is False
 js("sessionProbe.loadStatic(false,['profiles']);sessionProbe.loadStatic(false,['users']);true");time.sleep(.05);js("rejectRead.communityProfiles({code:'unavailable'});true");time.sleep(.1);js('Object.values(pending).forEach(f=>f());true');time.sleep(.1)
 assert js('sessionProbe.staticLoading').get('value') is False
 assert js('sessionProbe.d.sources.users').get('value')=='ready'
 js("sessionProbe.loadStatic(false,['payments']);true");time.sleep(.05);js("renderSession('support',{tickets:true});Object.values(pending).forEach(f=>f());true");time.sleep(.2)
 assert js('sessionProbe.d.paymentsLoaded').get('value') is False
 assert js('sessionProbe.d.usersLoaded').get('value') is False
 assert js('sessionProbe.notice').get('value')=='server notice'
 assert js('sessionProbe.d.sources.payments===undefined').get('value') is True
 print('ASSERTED permission-key session reset PASS')
 js("renderSession();true");time.sleep(.15);js("sessionProbe.setNotice('queue dirty');true");time.sleep(.05)
 js("sessionProbe.loadStatic(false,['profiles']);sessionProbe.loadStatic(false,['unknown']);sessionProbe.loadStatic(false,['settings']);sessionProbe.loadStatic(false,['users']);true");time.sleep(.05)
 js('Object.values(pending).forEach(f=>f());true');time.sleep(.1);js('Object.values(pending).forEach(f=>f());true');time.sleep(.1)
 assert js('sessionProbe.staticLoading').get('value') is False
 assert js('sessionProbe.d.usersLoaded').get('value') is True
 assert js('sessionProbe.notice').get('value')=='queue dirty'
 print('ASSERTED no-reader + denied-settings queue drains PASS')
 for tab in ['staff','promos','releases','referrals']:
  js("reads.length=0;history.replaceState({rafeeqAdminTab:'"+tab+"'},'');renderSession('owner',{cold:'"+tab+"'});true");time.sleep(.2);js('Object.values(pending).forEach(f=>f());true');time.sleep(.1)
  print('COLD_'+tab,js('({reads,sources:sessionProbe.d.sources,errors:harnessErrors})'))
  if tab=='staff':
   assert js("reads.includes('admins')").get('value') is False
   js("[...document.querySelectorAll('button')].find(x=>x.textContent==='تحميل قائمة المشرفين').click();true");time.sleep(.1);js('Object.values(pending).forEach(f=>f());true');time.sleep(.1)
   assert js("reads.includes('admins')").get('value') is True
  if tab=='promos':
   for path in ['promoCodes','promoRedemptions','paymentRequests']:assert js("reads.includes('"+path+"')").get('value') is True
  if tab=='releases':assert js('sessionProbe.d.usersLoaded').get('value') is True
  if tab=='referrals':assert js('sessionProbe.d.profilesLoaded').get('value') is True
  assert js('harnessErrors').get('value')==[]
 print('ASSERTED cold affected-navigation coverage PASS')
 js('harnessRoot.unmount();Object.values(pending).forEach(f=>f());true');time.sleep(.1)
 assert js('listeners.every(x=>!x.active)').get('value') is True
 assert js('harnessErrors').get('value')==[]
 print('ASSERTED quota/queuedfailure/unmount PASS')
 print('BODY',js('document.body.innerText.slice(-700)'))
finally:p.terminate();p.wait();server.shutdown()
