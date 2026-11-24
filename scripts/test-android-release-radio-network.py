#!/usr/bin/env python3
"""Unmodified signed release UI, network restricted to Radiojar stream IPs."""
import json,os,re,socket,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-release-radio';out.mkdir(exist_ok=True)
def adb(*args,check=True,timeout=25):return subprocess.run(['adb',*args],capture_output=True,text=True,check=check,timeout=timeout).stdout.strip()
def screen(name):
 p=subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True,timeout=15);(out/(name+'.png')).write_bytes(p.stdout)
capture_count=0
def tree():
 global capture_count
 capture_count+=1
 for attempt in range(3):
  remote='/sdcard/direct-radio-'+str(capture_count)+'-'+str(attempt)+'.xml'
  adb('shell','rm','-f',remote,check=False)
  result=adb('shell','uiautomator','dump',remote,check=False)
  raw=adb('exec-out','cat',remote,check=False)
  if raw.lstrip().startswith('<'):
   try:return ET.fromstring(raw)
   except ET.ParseError:pass
  adb('shell','pkill','-f','uiautomator',check=False);time.sleep(.7)
 (out/'dump-failed.png').write_bytes(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True).stdout)
 raise AssertionError('Fresh hierarchy unavailable after3bounded attempts')
def tap(label,partial=False):
 for node in tree().iter('node'):
  text=node.get('text','') or node.get('content-desc','')
  if (label in text if partial else label==text):
   b=list(map(int,re.findall(r'\d+',node.get('bounds',''))))
   if len(b)==4 and b[3]>b[1]:adb('shell','input','tap',str((b[0]+b[2])//2),str((b[1]+b[3])//2));time.sleep(1);return True
 return False
hosts=[f'n{number:02x}.radiojar.com' for number in range(1,20)]+['stream.radiojar.com']
ips=set()
for host in hosts:
 try:
  canonical,aliases,addresses=socket.gethostbyname_ex(host)
  assert canonical.endswith('.radiojar.com'),host+' resolves outside stream domain'
  ips.update(addresses)
 except socket.gaierror:pass
assert ips
report={'allowedRadioIps':sorted(ips),'releaseUnmodified':True,'directNetwork':True}
try:
 for binary in ['iptables','ip6tables']:adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT')
 for ip in sorted(ips):
  for port in ['80','443']:adb('shell','iptables','-I','OUTPUT','1','-d',ip,'-p','tcp','--dport',port,'-j','ACCEPT')
 for protocol in ['udp','tcp']:adb('shell','iptables','-I','OUTPUT','1','-d','10.0.2.3','-p',protocol,'--dport','53','-j','ACCEPT')
 adb('shell','cmd','connectivity','airplane-mode','disable');adb('shell','svc','wifi','enable');time.sleep(4)
 (out/'iptables-before.txt').write_text(adb('shell','iptables-save'))
 adb('logcat','-c')
 adb('shell','am','force-stop','eg.rafeeq.app');adb('shell','am','start','-W','-n','eg.rafeeq.app/.MainActivity')
 for _ in range(5):
  if tap('صلاتك'):break
  time.sleep(.5)
 else:raise AssertionError('Worship nav missing after bounded cold launch')
 assert tap('الاستماع'),'Listen tab missing'
 for _ in range(8):
  if tap('تشغيل البث المباشر'):break
  adb('shell','input','swipe','180','510','180','210','350');time.sleep(.5)
 else:raise AssertionError('Live radio play button not found')
 screen('starting')
 for index in range(12):
  time.sleep(8)
  session=adb('shell','dumpsys','media_session');(out/('session-'+str(index)+'.txt')).write_text(session)
  if 'state=PLAYING(3)' in session and 'RafeeqMediaSession' in session:report['playingObserved']=True;break
 if report.get('playingObserved'):
  def require_state(expected,label):
   session=adb('shell','dumpsys','media_session')
   (out/(label+'-session.txt')).write_text(session)
   match=re.search(r'RafeeqMediaSession eg\.rafeeq\.app/RafeeqMediaSession.*?state=PlaybackState \{state=([A-Z]+)\(',session,re.S)
   assert match and match.group(1)==expected,label+': unexpected native state'
   (out/(label+'-audio.txt')).write_text(adb('shell','dumpsys','media.audio_flinger'))
  require_state('PLAYING','direct-start')
  adb('shell','input','keyevent','3');time.sleep(30);require_state('PLAYING','background30')
  adb('shell','input','keyevent','223')
  for minute in range(5):
   time.sleep(60);require_state('PLAYING','screenoff-minute'+str(minute+1))
  adb('shell','cmd','media_session','dispatch','pause');time.sleep(2);require_state('PAUSED','system-pause')
  adb('shell','cmd','media_session','dispatch','play');time.sleep(4);require_state('PLAYING','system-resume')
  time.sleep(15);require_state('PLAYING','resumed15')
  adb('shell','input','keyevent','224');adb('shell','wm','dismiss-keyguard',check=False)
  adb('shell','am','start','-n','eg.rafeeq.app/.MainActivity');time.sleep(3)
  require_state('PLAYING','foreground-return')
  report['sustainedDirectLifecycle']={'backgroundSeconds':30,'screenOffSeconds':300,'systemMediaPauseResume':True,'foregroundReturn':True}
 screen('final');(out/'final.xml').write_text(ET.tostring(tree(),encoding='unicode'))
 report.setdefault('playingObserved',False)
 report['mediaSessionFinal']=adb('shell','dumpsys','media_session')
 (out/'audio-flinger.txt').write_text(adb('shell','dumpsys','media.audio_flinger'))
finally:
 (out/'logcat.txt').write_text(adb('logcat','-d','-t','3000',check=False))
 (out/'result.json').write_text(json.dumps(report,indent=2))
 adb('shell','am','force-stop','eg.rafeeq.app',check=False)
 adb('shell','svc','wifi','disable',check=False)
 for ip in sorted(ips):
  for port in ['80','443']:adb('shell','iptables','-D','OUTPUT','-d',ip,'-p','tcp','--dport',port,'-j','ACCEPT',check=False)
 for protocol in ['udp','tcp']:adb('shell','iptables','-D','OUTPUT','-d','10.0.2.3','-p',protocol,'--dport','53','-j','ACCEPT',check=False)
if os.environ.get('RAFEEQ_REQUIRE_RADIO_PLAYING')=='true':
 assert report.get('playingObserved') is True,'Signed candidate radio never reached native PLAYING; inspect evidence'
