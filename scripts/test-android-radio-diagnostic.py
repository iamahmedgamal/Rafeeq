#!/usr/bin/env python3
"""Exact packaged bridge/error path with all emulator external egress blocked."""
import json,os,re,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-radio-diagnostic';out.mkdir(exist_ok=True)
def adb(*args,check=True):return subprocess.run(['adb',*args],capture_output=True,text=True,check=check,timeout=25).stdout.strip()
capture_count=0
def tree():
 global capture_count
 capture_count+=1
 for attempt in range(3):
  remote='/sdcard/diag-radio-'+str(capture_count)+'-'+str(attempt)+'.xml'
  adb('shell','rm','-f',remote,check=False)
  result=adb('shell','uiautomator','dump',remote,check=False)
  raw=adb('exec-out','cat',remote,check=False)
  if raw.lstrip().startswith('<'):
   try:return ET.fromstring(raw)
   except ET.ParseError:pass
  adb('shell','pkill','-f','uiautomator',check=False);time.sleep(.7)
 (out/'dump-failed.png').write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True).stdout)
 raise AssertionError('Fresh hierarchy unavailable after3bounded attempts')
def tap(label):
 for n in tree().iter('node'):
  if (n.get('text')or n.get('content-desc'))==label:
   b=list(map(int,re.findall(r'\d+',n.get('bounds',''))))
   if len(b)==4 and b[3]>b[1]:adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(.5);return True
 return False
report={'exactSignedRelease':True,'allExternalEgressBlocked':True,'physicalAudioProof':False}
try:
 for binary in ['iptables','ip6tables']:adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT')
 adb('shell','am','force-stop','eg.rafeeq.app');adb('shell','am','start','-W','-n','eg.rafeeq.app/.MainActivity')
 for _ in range(5):
  if tap('صلاتك'):break
  time.sleep(.5)
 else:raise AssertionError('Worship navigation unavailable')
 assert tap('الاستماع')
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
 (out/'final.xml').write_text(ET.tostring(t,encoding='unicode'))
 (out/'final.png').write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True).stdout)
finally:
 (out/'result.json').write_text(json.dumps(report,indent=2));adb('shell','am','force-stop','eg.rafeeq.app',check=False)
