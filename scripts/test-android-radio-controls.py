#!/usr/bin/env python3
"""Controlled native media lifecycle on a disposable offline emulator. No live stream."""
import http.server,threading,subprocess,time,json,os,pathlib,re,shlex
out=pathlib.Path(os.environ['RUNNER_TEMP'])/'rafeeq-native-smoke';out.mkdir(exist_ok=True)
fixture=pathlib.Path('public/audio/adhan_cairo.mp3').read_bytes()
requests=[]
class Handler(http.server.BaseHTTPRequestHandler):
 def do_GET(self):
  requests.append({'path':self.path,'at':time.monotonic()})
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
 # adb shell joins argv without preserving argument boundaries. Quote the remote command.
 result=adb('shell',shlex.join(args[1:]));(out/('radio-action-'+name+'.txt')).write_text(result)
 assert 'Error' not in result and 'Exception' not in result,result
 return result
def state():
 s=adb('shell','dumpsys','media_session');(out/'radio-last-media-session.txt').write_text(s)
 return s
def wait_state(code,seconds=18):
 end=time.monotonic()+seconds
 while time.monotonic()<end:
  s=state()
  block=re.search(r'RafeeqMediaSession eg\.rafeeq\.app/RafeeqMediaSession.*?(?=\n    \S|\Z)',s,re.S)
  if block and re.search(r'state=(?:[A-Z_]+\()?'+str(code)+r'\)?[,)]',block.group()):return s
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
 s=state();block=re.search(r'RafeeqMediaSession eg\.rafeeq\.app/RafeeqMediaSession.*?(?=\n    \S|\Z)',s,re.S);assert not block or not re.search(r'state=(?:PLAYING\()?3\)?[,)]',block.group())
 results.append({'case':'cancel-delayed-resolver-does-not-resurrect','passed':True})
finally:
 try:action('STOP')
 except Exception:pass
 server.shutdown();adb('reverse','--remove','tcp:8789')
 (out/'radio-fixture-requests.json').write_text(json.dumps(requests,indent=2))
 (out/'radio-controls.json').write_text(json.dumps({'controlledLoopbackOnly':True,'cases':results,'complete':len(results)==4,'limits':['Not real station or physical-device audio','No network-loss, lockscreen or reboot acceptance']},indent=2))
assert len(results)==4
