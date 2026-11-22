#!/usr/bin/env python3
"""Offline signed-artifact launch and real UI navigation. Never a physical-device claim."""
import json,os,re,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-native-smoke';out.mkdir(parents=True,exist_ok=True)
package='eg.rafeeq.app'
def adb(*args,check=True):
 return subprocess.run(['adb',*args],capture_output=True,check=check,timeout=35).stdout.decode('utf-8',errors='replace').strip()
def capture(name):
 adb('shell','uiautomator','dump','/sdcard/rafeeq-smoke.xml',check=False)
 raw=adb('exec-out','cat','/sdcard/rafeeq-smoke.xml',check=False);(out/(name+'.xml')).write_text(raw)
 image=subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True,timeout=20).stdout
 assert image.startswith(b'\x89PNG\r\n\x1a\n');(out/(name+'.png')).write_bytes(image)
 try:return ET.fromstring(raw)
 except ET.ParseError:return None
def text(node):return node.get('text') or node.get('content-desc') or ''
def tap_node(node):
 bounds=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',node.get('bounds',''))
 if not bounds:return False
 x1,y1,x2,y2=map(int,bounds.groups())
 if x2<=x1 or y2<=y1:return False
 adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));time.sleep(.6);return True
def dismiss_known(root):
 if root is None:return False
 # Front tutorial takes priority over the notification choice still exposed behind it.
 labels=['تخطي','فهمت','إغلاق','Skip','مش دلوقتي','Not now','لاحقًا',"Don't allow",'Don’t allow','موافق، يلا نبدأ','يلا نبدأ']
 buttons=[n for n in root.iter('node') if n.get('class')=='android.widget.Button']
 for label in labels:
  for node in buttons:
   if text(node)==label and tap_node(node):return True
 for node in buttons:
  if re.fullmatch(r'التالي \([12]/3\)',text(node)) and tap_node(node):return True
 return False
def settle(name):
 for i in range(14):
  root=capture(name+'-attempt-'+str(i))
  if dismiss_known(root):continue
  if root is not None and any(n.get('class')=='android.widget.Button' and text(n)=='الرئيسية' for n in root.iter('node')):
   return capture(name)
  time.sleep(1)
 raise RuntimeError('Main app UI not ready after bounded onboarding/dialog handling: '+name)
def tap_button(root,label,contains=False):
 if root is None:return False
 for node in root.iter('node'):
  if node.get('class')=='android.widget.Button' and (label in text(node) if contains else text(node)==label) and tap_node(node):return True
 return False
adb('shell','am','force-stop',package)
adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');adb('shell','cmd','connectivity','airplane-mode','enable')
assert adb('shell','id','-u')=='0','Rooted disposable emulator required'
for binary in ['iptables','ip6tables']:
 adb('shell',binary,'-I','OUTPUT','1','!','-o','lo','-j','REJECT')
 adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT')
 rules=adb('shell',binary+'-save');assert '-A OUTPUT ! -o lo -j REJECT' in rules
 (out/(binary+'-rules.txt')).write_text(rules)
adb('logcat','-c')
started=adb('shell','am','start','-W','-n',package+'/.MainActivity');(out/'cold-start.txt').write_text(started);assert 'Status: ok' in started
root=settle('home');results=[{'tabRequested':'home','navigation':'actual app UI','processAlive':bool(adb('shell','pidof',package))}]
width,height=map(int,re.search(r'(\d+)x(\d+)',adb('shell','wm','size')).groups())
labels={'services':'خلّص ورقك','transit':'أروح إزاي؟','family':'بيتك وولادك','worship':'صلاتك ومصحفك','bills':'فواتيرك بكام؟'}
for tab,label in labels.items():
 assert tap_button(root,'الرئيسية'),'Home navigation control unavailable'
 root=settle('home-before-'+tab)
 for attempt in range(5):
  if tap_button(root,label,contains=True):break
  adb('shell','input','swipe',str(width//2),str(height*4//5),str(width//2),str(height//3),'400');root=capture('find-'+tab+'-'+str(attempt))
 else:raise RuntimeError('Home card unavailable: '+tab)
 root=settle(tab)
 pid=adb('shell','pidof',package);assert re.fullmatch(r'[0-9 ]+',pid)
 results.append({'tabRequested':tab,'navigation':'actual home card and bottom navigation','processAlive':True,'hierarchyCaptured':root is not None,'requiresPixelInspection':True})
adb('shell','am','force-stop',package)
again=adb('shell','am','start','-W','-n',package+'/.MainActivity');assert 'Status: ok' in again
settle('cold-relaunch');assert adb('shell','pidof',package)
for binary in ['iptables','ip6tables']:adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT')
log=adb('logcat','-d','-v','threadtime');(out/'logcat.txt').write_text(log)
assert not re.search(r'FATAL EXCEPTION[^\n]*\n(?:[^\n]*\n){0,6}[^\n]*Process: eg\.rafeeq\.app',log)
(out/'result.json').write_text(json.dumps({'package':package,'offlineEgressFilterIsolation':True,'ipv4AndIpv6RulesVerifiedBeforeAndAfter':True,'coldLaunch':True,'coldRelaunch':True,'screens':results,'requiresPixelInspection':True,'requestedTabBehaviorVerified':False,'limits':['Offline emulator only','UI navigation, not deep-link verification','Not full database/Auth/Vault migration','No physical notifications/camera/audio/widget validation']},indent=2))
print('Offline signed APK launched and UI navigation captured; screenshots await pixel inspection.')
