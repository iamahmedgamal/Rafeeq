#!/usr/bin/env python3
"""Offline signed-artifact launch evidence. Not a physical-device or full migration test."""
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
def dismiss_known(root):
 if root is None:return False
 labels={'موافق، يلا نبدأ','تخطي','مش دلوقتي','لاحقًا','يلا نبدأ','إغلاق','Skip','Not now','Don’t allow',"Don't allow"}
 for node in root.iter('node'):
  if (node.get('text') or node.get('content-desc')) not in labels:continue
  bounds=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',node.get('bounds',''))
  if bounds:
   x1,y1,x2,y2=map(int,bounds.groups());adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2));time.sleep(1);return True
 return False
adb('shell','am','force-stop',package)
adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');adb('shell','cmd','connectivity','airplane-mode','enable')
# Fail closed unless both public address families have no usable route. No production account/data writes.
for address in ['1.1.1.1','2606:4700:4700::1111']:
 result=subprocess.run(['adb','shell','ip','route','get',address],capture_output=True,text=True,timeout=15)
 (out/('route-v6.txt' if ':' in address else 'route-v4.txt')).write_text(result.stdout+result.stderr)
 if result.returncode==0 and 'unreachable' not in (result.stdout+result.stderr).lower():raise RuntimeError('Network isolation not verified')
adb('logcat','-c')
started=adb('shell','am','start','-W','-n',package+'/.MainActivity');(out/'cold-start.txt').write_text(started)
assert 'Status: ok' in started
for i in range(6):
 time.sleep(2);tree=capture('startup-'+str(i))
 if not dismiss_known(tree):break
results=[]
for tab in ['home','services','transit','family','worship','bills']:
 if tab!='home':
  adb('shell','am','start','-W','-a','android.intent.action.VIEW','-d','eg.rafeeq.app://open?tab='+tab,'-p',package)
 time.sleep(3)
 for attempt in range(3):
  tree=capture(tab if attempt==0 else tab+'-'+str(attempt))
  if not dismiss_known(tree):break
 pid=adb('shell','pidof',package);assert re.fullmatch(r'[0-9 ]+',pid),'Application process stopped'
 results.append({'tabRequested':tab,'processAlive':True,'hierarchyCaptured':tree is not None,'webViewInHierarchy':tree is not None and any(n.get('class')=='android.webkit.WebView' for n in tree.iter('node'))})
adb('shell','am','force-stop',package)
again=adb('shell','am','start','-W','-n',package+'/.MainActivity');assert 'Status: ok' in again
time.sleep(3);capture('cold-relaunch');assert adb('shell','pidof',package)
log=adb('logcat','-d','-v','threadtime');(out/'logcat.txt').write_text(log)
assert not re.search(r'FATAL EXCEPTION[^\n]*\n(?:[^\n]*\n){0,6}[^\n]*Process: eg\.rafeeq\.app',log),'Native fatal exception'
(out/'result.json').write_text(json.dumps({'package':package,'offlineRouteIsolation':True,'coldLaunch':True,'coldRelaunch':True,'screens':results,'requiresPixelInspection':True,'limits':['Offline emulator only','Requested deep-link targets require screenshot review','Not full database/Auth/Vault migration','No physical notifications/camera/audio/widget validation']},indent=2))
print('Offline signed APK launched and relaunched; screenshots and hierarchies await pixel inspection.')
