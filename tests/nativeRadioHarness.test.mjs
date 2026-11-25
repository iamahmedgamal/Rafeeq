import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
test('radio harness quotes remote intent extras and parses symbolic Android playback states within the owned session',()=>{
 const code=`import ast,pathlib,re,shlex,types
p=pathlib.Path('scripts/test-android-radio-controls.py');tree=ast.parse(p.read_text());selected=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ['action','wait_state']]
class Sink:
 def __truediv__(self,k):return self
 def write_text(self,s):pass
calls=[]
def adb(*args):calls.append(args);return 'Starting service: Intent'
clock=types.SimpleNamespace(monotonic=lambda:0,sleep=lambda t:None)
text='RafeeqMediaSession eg.rafeeq.app/RafeeqMediaSession (userId=0)\\n      state=PlaybackState {state=PLAYING(3), position=0}\\n    OtherSession\\n      state=PlaybackState {state=PAUSED(2), position=0}'
g={'re':re,'shlex':shlex,'out':Sink(),'adb':adb,'time':clock,'state':lambda:text}
exec(compile(ast.Module(body=selected,type_ignores=[]),'harness-test','exec'),g)
g['action']('PLAY','http://127.0.0.1:8789/slow/0')
remote=shlex.split(calls[0][1]);assert remote[remote.index('title')+1]=='Rafeeq controlled fixture';assert remote[-2:]==['live','true']
assert g['wait_state'](3)==text
text=text.replace('PLAYING(3)','3');assert g['wait_state'](3)==text
counter=iter([0,0,2]);clock.monotonic=lambda:next(counter)
try:g['wait_state'](2,1);raise Exception('Wrong session accepted')
except AssertionError:pass
print('quoted-intent-and-session-parser-pass')`
 const r=spawnSync('python3',['-c',code],{encoding:'utf8'});assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/quoted-intent-and-session-parser-pass/)
})
