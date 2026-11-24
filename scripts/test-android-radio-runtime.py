#!/usr/bin/env python3
"""Actual Android service execution with upstream radio relayed over isolated loopback.
Not phone audibility, direct Android Internet TLS or OEM battery evidence.
"""
import http.server,json,os,subprocess,threading,time,urllib.request
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-radio-runtime';out.mkdir(exist_ok=True)
state={'requests':0,'bytes':0,'upstream':'https://n0a.radiojar.com/8s5u5tpdtwzuv','errors':[]}
class Relay(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path!='/radio':self.send_error(404);return
  state['requests']+=1
  try:
   request=urllib.request.Request(state['upstream'],headers={'User-Agent':'Mozilla/5.0'})
   with urllib.request.urlopen(request,timeout=12) as response:
    content=response.headers.get('Content-Type','')
    if not content.lower().startswith('audio/'):raise ValueError('Upstream is not audio')
    self.send_response(200);self.send_header('Content-Type',content);self.end_headers()
    deadline=time.monotonic()+100
    while time.monotonic()<deadline:
     data=response.read(4096)
     if not data:break
     self.wfile.write(data);self.wfile.flush();state['bytes']+=len(data)
  except (BrokenPipeError,ConnectionResetError):pass
  except Exception as error:state['errors'].append(type(error).__name__)
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Relay);threading.Thread(target=server.serve_forever,daemon=True).start()
def adb(*args,**kwargs):return subprocess.run(['adb',*args],capture_output=True,text=True,timeout=kwargs.pop('timeout',30),**kwargs)
try:
 for binary in ['iptables','ip6tables']:
  adb('shell',binary,'-C','OUTPUT','!','-o','lo','-j','REJECT',check=True)
 adb('reverse','tcp:8765','tcp:8765',check=True)
 adb('install','-r','android/app/build/outputs/apk/debug/app-debug.apk',check=True)
 adb('install','-r','android/app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk',check=True)
 result=adb('shell','am','instrument','-w','-e','class','eg.rafeeq.app.RadioRuntimeTest','eg.rafeeq.app.runtime.test/androidx.test.runner.AndroidJUnitRunner',timeout=150)
 (out/'instrumentation.txt').write_text(result.stdout+result.stderr)
 (out/'media-audio.txt').write_text(adb('shell','dumpsys','media.audio_flinger').stdout)
 (out/'logcat.txt').write_text(adb('logcat','-d','-t','1200').stdout)
 assert result.returncode==0 and 'OK (1 test)' in result.stdout,result.stdout[-4000:]
 assert state['requests']>=1 and state['bytes']>10000,state
finally:
 server.shutdown();(out/'relay.json').write_text(json.dumps(state,indent=2));adb('reverse','--remove','tcp:8765')
