#!/usr/bin/env python3
"""Controlled native media lifecycle on a disposable offline emulator. No live stream."""
import http.server,threading,subprocess,time,json,os,pathlib
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'rafeeq-native-smoke';out.mkdir(exist_ok=True)
fixture=pathlib.Path('public/audio/adhan_cairo.mp3').read_bytes()
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  if self.path.startswith('/slow/'):
   n=int(self.path.rsplit('/',1)[1]);time.sleep(3)
   if n<2:
    self.send_response(302);self.send_header('Location','/slow/'+str(n+1));self.end_headers();return
  self.send_response(200);self.send_header('Content-Type','audio/mpeg');self.send_header('Content-Length',str(len(fixture)));self.end_headers()
  try:self.wfile.write(fixture)
  except (BrokenPipeError,ConnectionResetError):pass
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',8789),Handler);threading.Thread(target=server.serve_forever,daemon=True).start()
def adb(*a):return subprocess.check_output(['adb',*a],timeout=30).decode(errors='replace')
def action(name,url=None):
 args=['shell','am','start-foreground-service','-n','eg.rafeeq.app/.RafeeqAudioService','-a','eg.rafeeq.app.AUDIO_'+name]
 if url:args+=['--es','url',url,'--es','title','Rafeeq controlled fixture','--ez','live','true']
 return adb(*args)
def state():
 s=adb('shell','dumpsys','media_session');(out/'radio-last-media-session.txt').write_text(s)
 return s
def wait_state(code,seconds=18):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  s=state()
  if 'RafeeqMediaSession' in s and ('state='+str(code)+',') in s:return s
  time.sleep(.4)
 raise AssertionError('Native playback state not reached: '+str(code))
results=[]
try:
 adb('reverse','tcp:8789','tcp:8789')
 # Native resolver waits over6seconds across independent bounded redirects.
 began=time.monotonic();action('PLAY','http://127.0.0.1:8789/slow/0');wait_state(3,22)
 elapsed=time.monotonic()-began;assert elapsed>=6
 results.append({'case':'delayed-start-over-six-seconds','passed':True,'elapsedSeconds':elapsed})
 action('SET_PAUSE');wait_state(2)
 n=adb('shell','dumpsys','notification','--noredact');assert 'eg.rafeeq.app' in n and '9901' in n;(out/'radio-paused-notification.txt').write_text(n)
 adb('shell','screencap','-p','/sdcard/rafeeq-radio-paused.png');subprocess.run(['adb','pull','/sdcard/rafeeq-radio-paused.png',str(out/'radio-paused.png')],check=True,capture_output=True)
 results.append({'case':'pause-retains-native-notification','passed':True})
 action('RESUME');wait_state(3);results.append({'case':'resume-existing-player','passed':True})
 action('STOP');time.sleep(.5)
 action('PLAY','http://127.0.0.1:8789/slow/0');time.sleep(.5);action('STOP');time.sleep(11)
 s=state();assert 'RafeeqMediaSession' not in s or 'state=3,' not in s
 results.append({'case':'cancel-delayed-resolver-does-not-resurrect','passed':True})
finally:
 try:action('STOP')
 except Exception:pass
 server.shutdown();adb('reverse','--remove','tcp:8789')
 (out/'radio-controls.json').write_text(json.dumps({'controlledLoopbackOnly':True,'cases':results,'complete':len(results)==4,'limits':['Not real station or physical-device audio','No network-loss, lockscreen or reboot acceptance']},indent=2))
assert len(results)==4
