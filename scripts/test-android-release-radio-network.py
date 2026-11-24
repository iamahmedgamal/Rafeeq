#!/usr/bin/env python3
"""Unmodified signed release UI, network restricted to Radiojar stream IPs."""
import json,os,re,socket,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-release-radio';out.mkdir(exist_ok=True)
def adb(*args,check=True,timeout=25):return subprocess.run(['adb',*args],capture_output=True,text=True,check=check,timeout=timeout).stdout.strip()
def screen(name):
 p=subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,check=True,timeout=15);(out/(name+'.png')).write_bytes(p.stdout)
def tree():
 adb('shell','uiautomator','dump','/sdcard/radio.xml',check=False,timeout=20)
 return ET.fromstring(adb('exec-out','cat','/sdcard/radio.xml'))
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
 assert tap('صلاتك'),'Worship nav missing'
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
 screen('final');(out/'final.xml').write_text(adb('exec-out','cat','/sdcard/radio.xml',check=False))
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
