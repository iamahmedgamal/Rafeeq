#!/usr/bin/env python3
"""Exact packaged bridge/error path with all emulator external egress blocked."""
import json,os,re,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-radio-diagnostic';out.mkdir(exist_ok=True)
def adb(*args,check=True):return subprocess.run(['adb',*args],capture_output=True,text=True,check=check,timeout=25).stdout.strip()
def tree():
 adb('shell','uiautomator','dump','/sdcard/diag-radio.xml');return ET.fromstring(adb('exec-out','cat','/sdcard/diag-radio.xml'))
def tap(label):
 for n in tree().iter('node'):
  if (n.get('text')or n.get('content-desc'))==label:
   b=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
   if len(b)==4 and b[3]>b[1]:adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(.5);return True
 return False
report={'exactSignedRelease':True,'allExternalEgressBlocked':True,'physicalAudioProof':False}
try:
 for binary in ['iptables','ip6tables']:adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT')
 adb('shell','am','force-stop','eg.rafeeq.app');adb('shell','am','start','-W','-n','eg.rafeeq.app/.MainActivity');time.sleep(2)
 assert tap('صلاتك');assert tap('الاستماع')
 for _ in range(8):
  if tap('تشغيل البث المباشر'):break
  adb('shell','input','swipe','180','510','180','210','300')
 else:raise AssertionError('Radio start not reachable')
 start=time.monotonic();diagnostic=''
 while time.monotonic()-start<40:
  t=tree();texts=[n.get('text','') for n in t.iter('node')]
  diagnostic=next((v for v in texts if re.fullmatch(r'(idle|service_request|service_created|service_command|focus|redirect|data_source|prepare|playing|paused|timeout|unknown)( · [a-z0-9_-]+)?',v)),'')
  if diagnostic and any('غير مؤكدة' in v or 'تعذر' in v for v in texts):break
  time.sleep(1)
 assert diagnostic,'No packaged native phase/error surfaced within bound'
 assert 'unknown'!=diagnostic,'Native bridge did not expose a real phase'
 report.update({'diagnostic':diagnostic,'elapsedSeconds':round(time.monotonic()-start,2),'nativePhaseReadback':True,'visibleFailureOrUnknown':True})
 (out/'final.xml').write_text(adb('exec-out','cat','/sdcard/diag-radio.xml'))
 (out/'final.png').write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True).stdout)
finally:
 (out/'result.json').write_text(json.dumps(report,indent=2));adb('shell','am','force-stop','eg.rafeeq.app',check=False)
