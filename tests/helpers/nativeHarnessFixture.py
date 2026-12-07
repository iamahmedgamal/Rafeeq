"""Pure simulated ADB fixture. No emulator, account or network access."""
import json,os,re,runpy,subprocess,sys,time
from pathlib import Path
script,mode,target=sys.argv[1:]
os.environ['RUNNER_TEMP']=target
state={'page':'home','started':False,'checks':0,'dumps':0,'starts':0,'inserts':0}
# The simulated UI has to say what the real one says, so both labels are read from the app source the same way
# scripts/test-android-native-smoke.py reads them. A copy change must not leave the fixture behind.
repo=Path(script).resolve().parent.parent
def _app_source(rel):return (repo/rel).read_text(encoding='utf-8')
_products_card=re.search(r"\{id:'products',t:'([^']*)'",_app_source('src/App.jsx')).group(1)
_title_match=re.search(r"tr\((?:tx\('([^']+)'\)|'([^']+)'),\s*'Products & alternatives'\)",_app_source('src/components/ProductsDirectory.jsx'))
_products_screen=(_title_match.group(2) if _title_match and _title_match.group(2) else
  re.search(r"'"+re.escape(_title_match.group(1))+r"':\s*'([^']*)'",_app_source('src/utils/uiText.js')).group(1))
markers={'home':'الأقسام الرئيسية','services':'خلّص ورقك','transit':'أروح إزاي؟','family':'بيتك وولادك','worship':'صلاتك ومصحفك','bills':'فواتيرك بكام؟','products':_products_screen}
labels=['حسابي','بيتك','صلاتك','مواصلات','ورقك','الرئيسية']
def tree():
 if mode in ['provider-death','generic-death'] and state['starts']==1:return '<hierarchy><node text="Launcher" class="android.widget.TextView"/></hierarchy>'
 nodes=[f'<node text="{markers[state["page"]]}" class="android.widget.TextView" bounds="[10,80][310,150]"/>','<node text="التنقل الرئيسي" bounds="[0,584][320,640]"/>']
 for i,label in enumerate(labels):nodes.append(f'<node text="{label}" class="android.widget.Button" bounds="[{int(i*320/6)},585][{int((i+1)*320/6)},640]"/>')
 if state['page']=='home':
  nodes+=[f'<node text="{_products_card}" class="android.widget.Button" bounds="[16,180][160,260]"/>','<node text="خلّص ورقك" class="android.widget.Button" bounds="[16,420][160,500]"/>','<node text="فواتيرك بكام؟" class="android.widget.Button" bounds="[16,300][160,400]"/>']
 if state['page']=='products':nodes+=['<node text="Coca-Cola" class="android.widget.TextView" bounds="[16,300][160,400]"/>']
 return '<hierarchy>'+''.join(nodes)+'</hierarchy>'
def fake_run(cmd,**kw):
 assert cmd[0]=='adb',cmd
 a=cmd[1:];rc=0;s=''
 if a[:3]==['shell','id','-u']:s='2000' if mode=='root-failure' else '0'
 elif a[:3]==['shell','am','start']:
  state['started']=True;state['starts']+=1;state['page']='home';s='Status: ok'
 elif a[:3]==['shell','wm','size']:s='Physical size: 320x640'
 elif a[:3]==['exec-out','screencap','-p']:return subprocess.CompletedProcess(cmd,0,b'\x89PNG\r\n\x1a\nSIMULATED',b'')
 elif a[:3]==['shell','uiautomator','dump']:
  state['dumps']+=1;rc=1 if mode=='xml-failure' else 0;s='ERROR' if rc else 'UI hierarchy dumped to: '+a[3]
 elif a[:2]==['exec-out','cat']:s=tree()
 elif a[:3]==['shell','input','tap']:
  x,y=map(int,a[3:5])
  if y>=584:state['page']={1:'family',2:'worship',3:'transit',4:'services',5:'home'}.get(min(5,int(x*6/320)),'home')
  elif state['page']=='home':state['page']='products' if y<270 else 'bills' if y<410 else 'services'
 elif a[:4]==['shell','input','keyevent','4']:state['page']='home'
 elif a[:2]==['shell','pidof']:s='' if mode in ['provider-death','generic-death'] and state['starts']==1 else '1234' if state['started'] else ''
 elif a[:1]==['logcat'] and mode=='provider-death':s='ActivityManager: Killing 4239:eg.rafeeq.app/u0a193 (adj 0): depends on provider com.google.android.gms/.fonts.provider.FontsProvider in dying proc com.google.android.gms.persistent'
 elif len(a)>2 and a[1] in ['iptables','ip6tables'] and a[2]=='-I':
  state['inserts']+=1
  if mode=='install-race' and state['inserts']==1:rc=1
 elif a[:2] in [['shell','iptables-save'],['shell','ip6tables-save']]:s='-A OUTPUT ! -o lo -j REJECT'
 elif len(a)>2 and a[1] in ['iptables','ip6tables'] and a[2]=='-S':s='-P OUTPUT ACCEPT\n-A OUTPUT ! -o lo -j REJECT'
 elif len(a)>2 and a[1] in ['iptables','ip6tables'] and a[2]=='-save':s='-A OUTPUT ! -o lo -j REJECT'
 elif len(a)>2 and a[1] in ['iptables','ip6tables'] and a[2]=='-C':
  state['checks']+=1
  if mode=='post-isolation-failure' and state['checks']>2:rc=1
 if rc and kw.get('check'):raise subprocess.CalledProcessError(rc,cmd,output=s.encode())
 return subprocess.CompletedProcess(cmd,rc,s.encode(),b'')
subprocess.run=fake_run
time.sleep=lambda _:None
code=0
try:runpy.run_path(script,run_name='__main__')
except SystemExit as e:code=e.code or 0
Path(target,'fixture-state.json').write_text(json.dumps(state))
sys.exit(code)
