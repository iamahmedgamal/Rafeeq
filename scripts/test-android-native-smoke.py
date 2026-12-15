#!/usr/bin/env python3
"""Offline signed-artifact launch and real UI navigation. Never a physical-device claim.

Harness-hardened revision (independent native QA diagnosis, 2026-11-22), drop-in for
scripts/test-android-native-smoke.py on the private staging branch:

1. Home-card taps are clamped above the bottom navigation bar. Run 193 mislabeled
   'transit' because the transit home card's reported bounds [166,570][304,640]
   overlap the nav row (y 585-640); its center tap (235,605) actually hit the
   'ورقك' nav button. The family card center (85,605) likewise lands on 'بيتك'.
   Section navigation now uses the bottom nav directly; home cards are still
   exercised where their bounds sit fully above the nav (services, bills).
2. Page identity is verified by the section-title TextView before a capture is
   labeled. settle() previously accepted any screen containing a 'الرئيسية'
   button, which let the services page be saved as 'transit'.
3. Accessibility capture is best-effort and can no longer abort the run: unique
   dump path per capture (the shared /sdcard/rafeeq-smoke.xml allowed stale-tree
   reuse when a dump failed with check=False), dump success-marker check, one
   pkill+retry for a wedged uiautomator service, and a two-strike circuit breaker
   that ends XML capture while screenshots continue.
4. Screenshots are taken before the XML dump and are the primary evidence.
5. logcat and result.json are written from a finally block, so a failed run still
   yields evidence. Run 193 produced neither.
6. System animations are disabled after boot to reduce dump idle-wait churn.
"""
import json,os,re,subprocess,time,xml.etree.ElementTree as ET
from pathlib import Path
out=Path(os.environ['RUNNER_TEMP'])/'rafeeq-native-smoke';out.mkdir(parents=True,exist_ok=True)
package='eg.rafeeq.app'
NAV_SLOT={'حسابي':0,'بيتك':1,'صلاتك':2,'مواصلات':3,'ورقك':4,'الرئيسية':5}
dump_fail_streak=0
accessibility_disabled=False
dump_budget_remaining=180.0
diagnostic_warnings=[]
provider_restarts=0

def adb(*args,check=True,timeout=60):
 return subprocess.run(['adb',*args],capture_output=True,check=check,timeout=timeout).stdout.decode('utf-8',errors='replace').strip()

def bounds(node):
 m=re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]',node.get('bounds',''))
 if not m:return None
 b=tuple(map(int,m.groups()))
 return b if b[2]>b[0] and b[3]>b[1] else None

def text(node):return node.get('text') or node.get('content-desc') or ''

REPO=Path(__file__).resolve().parent.parent
def card_label(card_id):
 """Copy moves, the assertion must not. The home tile label is read from the card table the
    app renders (cardTitle() pins products to it) instead of being restated here, so a wording
    change in the copy cannot fail a navigation test that the screen itself passes."""
 src=(REPO/'src'/'App.jsx').read_text(encoding='utf-8')
 m=re.search(r"\{id:'"+re.escape(card_id)+r"',t:'([^']*)'",src)
 assert m,'home card '+card_id+' not found in src/App.jsx'
 return m.group(1)
def products_title():
 """The products screen names itself in ProductsDirectory.jsx; read that name from source."""
 src=(REPO/'src'/'components'/'ProductsDirectory.jsx').read_text(encoding='utf-8')
 # The label is a نصوص key now: tr(tx('key'), 'English'). Resolve the key to its shipped Arabic so a
 # copy change still travels from source to the simulated screen.
 m=re.search(r"tr\((?:tx\('([^']+)'\)|'([^']+)'),\s*'Products & alternatives'\)",src)
 if not m: return card_label('products')
 if m.group(2): return m.group(2)
 ui=(REPO/'src'/'utils'/'uiText.js').read_text(encoding='utf-8')
 k=re.search(r"'"+re.escape(m.group(1))+r"':\s*'([^']*)'",ui)
 return k.group(1) if k else card_label('products')

def dump_tree(name):
 """Unique, fresh XML only. Exhausted accessibility degrades to unverified pixels."""
 global dump_fail_streak,accessibility_disabled,dump_budget_remaining
 if accessibility_disabled:return None
 remote='/sdcard/rafeeq-smoke-'+re.sub(r'[^A-Za-z0-9-]+','-',name)+'.xml'
 adb('shell','rm','-f',remote,check=False)
 for attempt in range(2):
  if dump_budget_remaining<1:
   accessibility_disabled=True;diagnostic_warnings.append('Accessibility dump budget exhausted; remaining captures are unverified screenshots');return None
  started=time.monotonic()
  try:
   res=subprocess.run(['adb','shell','uiautomator','dump',remote],capture_output=True,timeout=min(60,max(1,int(dump_budget_remaining))))
   ok=res.returncode==0 and b'dumped to' in res.stdout
  except subprocess.TimeoutExpired:
   ok=False
  finally:
   dump_budget_remaining-=time.monotonic()-started
  if ok:
   raw=adb('exec-out','cat',remote,check=False)
   if raw.lstrip().startswith('<'):
    try:root=ET.fromstring(raw)
    except ET.ParseError:root=None
    if root is not None:
     (out/(name+'.xml')).write_text(raw);dump_fail_streak=0;return root
  adb('shell','pkill','-f','uiautomator',check=False);time.sleep(1)
 dump_fail_streak+=1
 if dump_fail_streak>=2:
  accessibility_disabled=True;diagnostic_warnings.append('Two failed accessibility captures; remaining captures are unverified screenshots')
 return None

def screencap(name):
 """A screenshot is evidence, not the assertion. Two runs died here on a device-level adb failure - a 20s timeout
 in one, exit 255 in the other - and the raise took the whole navigation walk with it, so five of seven tabs were
 never visited. A slow emulator now retries with a longer timeout, then falls back to a shell screencap and a pull,
 and a device that still will not answer costs a warning instead of the run."""
 for attempt,timeout in enumerate((20,45,90),start=1):
  problem=None
  try:
   done=subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True,timeout=timeout)
   if done.returncode==0 and done.stdout.startswith(b'\x89PNG\r\n\x1a\n'):return done.stdout
   problem='exit %s, %d bytes'%(done.returncode,len(done.stdout or b''))
  except subprocess.TimeoutExpired:
   problem='timed out after %ss'%timeout
  except Exception as e:
   problem=type(e).__name__+': '+str(e)
  diagnostic_warnings.append('screencap attempt %d for %s failed: %s'%(attempt,name,problem))
  time.sleep(2)
 remote='/sdcard/'+name+'.png'
 try:
  subprocess.run(['adb','shell','screencap','-p',remote],capture_output=True,check=True,timeout=90)
  local=out/(name+'.png')
  subprocess.run(['adb','pull',remote,str(local)],capture_output=True,check=True,timeout=90)
  image=local.read_bytes()
  if image.startswith(b'\x89PNG\r\n\x1a\n'):return image
  diagnostic_warnings.append('screencap pull for %s produced no PNG'%name)
 except Exception as e:
  diagnostic_warnings.append('screencap pull fallback for %s failed: %s'%(name,type(e).__name__))
 diagnostic_warnings.append('screenshot missing for '+name)
 return None

def capture(name,with_tree=True):
 image=screencap(name)
 if image is not None:(out/(name+'.png')).write_bytes(image)
 return dump_tree(name) if with_tree else None

def nav_top_of(root):
 if root is None:return None
 for n in root.iter('node'):
  if text(n)=='التنقل الرئيسي':
   b=bounds(n)
   if b:return b[1]
 return None

def tap_node(node,clamp_top=None):
 b=bounds(node)
 if not b:return False
 x1,y1,x2,y2=b
 cx=(x1+x2)//2;cy=(y1+y2)//2
 # A card whose bounds extend under the fixed nav bar must be tapped in its
 # visible region above the bar, never at its geometric center.
 if clamp_top and cy>=clamp_top and y1<clamp_top-8:
  cy=y1+max(6,(clamp_top-8-y1)//2)
 adb('shell','input','tap',str(cx),str(cy));time.sleep(.8);return True

def dismiss_known(root):
 if root is None:return False
 # Front tutorial takes priority over the notification choice still exposed behind it.
 labels=['تخطي','فهمت','إغلاق','Skip','مش دلوقتي','Not now','لاحقًا',"Don't allow",'Don’t allow','موافق، يلا نبدأ','يلا نبدأ']
 buttons=[n for n in root.iter('node') if n.get('class')=='android.widget.Button']
 for label in labels:
  for node in buttons:
   if text(node)==label and tap_node(node):return True
 for node in buttons:
  if re.fullmatch(r'التالي \([12]/3\)',text(node)) and tap_node(node):return True
 return False

def has_marker(root,marker):
 return root is not None and any(n.get('class')=='android.widget.TextView' and text(n)==marker for n in root.iter('node'))

def settle(name,marker,width,height,probes=8,retap=None):
 """Probe cheaply (XML only) until the requested page's title marker is present,
    then take the real capture. Never labels a screen without its identity.
    A GMS fonts-provider death can kill the app on ANY page and leaves the
    accessibility tree stale after the relaunch, so recovery is allowed on
    every page (bounded) and the caller's tap is re-issued on misses."""
 global provider_restarts
 for i in range(probes):
  root=capture(name+'-probe-'+str(i))
  if accessibility_disabled:
   capture(name+'-requested-unverified',with_tree=False);return None
  if dismiss_known(root):time.sleep(.5);continue
  if provider_restarts<2 and not adb('shell','pidof',package,check=False):
   startup_log=adb('logcat','-d','-v','brief')
   if re.search(r'Killing .*eg\.rafeeq\.app.*depends on provider com\.google\.android\.gms/\.fonts\.provider\.FontsProvider in dying proc',startup_log):
    provider_restarts+=1
    (out/('verified-provider-death-'+name+'.txt')).write_text(startup_log)
    started=adb('shell','am','start','-W','-n',package+'/.MainActivity','--ez','rfq_smoke','true')
    assert 'Status: ok' in started
    time.sleep(2)
    continue
  if has_marker(root,marker):
   return capture(name)
  if retap is not None and root is not None:
   retap(root)
  time.sleep(1)
 raise RuntimeError('page identity not confirmed for '+name+' (marker '+marker+')')

def tap_nav(root,label,width,height):
 """Bottom-nav tap from the live tree when available, else fixed-slot coordinates
    (nav is six equal slots across the bottom ~9% of the screen)."""
 nt=nav_top_of(root)
 if root is not None and nt:
  for n in root.iter('node'):
   if n.get('class')=='android.widget.Button' and text(n)==label:
    b=bounds(n)
    if b and (b[1]+b[3])//2>=nt:
     return tap_node(n)
 i=NAV_SLOT[label]
 adb('shell','input','tap',str(int(width*(i+0.5)/6)),str(int(height*0.955)));time.sleep(.8)
 return True

def find_card(root,label):
 if root is None:return None
 for n in root.iter('node'):
  if n.get('class')=='android.widget.Button' and label in text(n):
   b=bounds(n)
   nt=nav_top_of(root)
   # Accessibility exposes cards even when the fixed nav completely covers them.
   # Require at least16px of visible card area above navigation before tapping.
   if b and b[1]>0 and (nt is None or (b[3]<=nt-72 and b[3]-b[1]>=16)):return n
 return None

results=[];errors=[];product_regression=[]
isolation_before=False;isolation_after=False;cold_launched=False
FIREWALL_BINARIES=('iptables','ip6tables')
FIREWALL_RULE=('OUTPUT','!','-o','lo','-j','REJECT')
FIREWALL_RULE_TEXT='-A OUTPUT ! -o lo -j REJECT'
def firewall_check(binary):
 res=subprocess.run(['adb','shell',binary,'-C',*FIREWALL_RULE],capture_output=True,timeout=60)
 return res.returncode==0

def firewall_diagnostics(stage,missing,failed=False):
 target=errors if failed else diagnostic_warnings
 for binary in missing:
  target.append(f'{stage}: missing required rule in {binary}: {FIREWALL_RULE_TEXT}')
 for binary in FIREWALL_BINARIES:
  res=subprocess.run(['adb','shell',binary,'-S'],capture_output=True,timeout=60)
  output=(res.stdout or b'').decode('utf-8',errors='replace')
  stderr=(res.stderr or b'').decode('utf-8',errors='replace')
  details=f'exit={res.returncode}\n{output}'
  if stderr:details+='\nstderr:\n'+stderr
  (out/f'{stage}-{binary}-S.txt').write_text(details)
  target.append(f'{stage}: captured full {binary} -S output (exit {res.returncode}) in {stage}-{binary}-S.txt')

def install_and_verify_firewall():
 missing=[]
 for binary in FIREWALL_BINARIES:
  install=subprocess.run(['adb','shell',binary,'-I','OUTPUT','1','!','-o','lo','-j','REJECT'],capture_output=True,timeout=60)
  if install.returncode!=0:diagnostic_warnings.append(f'isolation install returned {install.returncode} for {binary}: {install.stderr.decode("utf-8",errors="replace")}')
  if install.returncode!=0 or not firewall_check(binary):missing.append(binary)
 if missing:
  firewall_diagnostics('isolation-install-first-check',missing)
  for binary in missing:
   retry=subprocess.run(['adb','shell',binary,'-I','OUTPUT','1','!','-o','lo','-j','REJECT'],capture_output=True,timeout=60)
   if retry.returncode!=0:diagnostic_warnings.append(f'isolation retry install returned {retry.returncode} for {binary}: {retry.stderr.decode("utf-8",errors="replace")}')
  still_missing=[binary for binary in missing if not firewall_check(binary)]
  if still_missing:
   firewall_diagnostics('isolation-install-retry-failed',still_missing,failed=True)
   raise RuntimeError('firewall rule missing after one install retry: '+', '.join(still_missing))
 for binary in FIREWALL_BINARIES:
  rules=subprocess.run(['adb','shell',binary+'-save'],capture_output=True,timeout=60).stdout.decode('utf-8',errors='replace')
  if FIREWALL_RULE_TEXT not in rules:
   firewall_diagnostics('isolation-install-save-check',[binary],failed=True)
   raise RuntimeError('firewall save output does not contain required rule: '+binary)
  (out/(binary+'-rules.txt')).write_text(rules)

def verify_firewall_after():
 """Fail-closed, as it was: a missing rule at the end still fails the run. What changed is that the check gives the
 device a chance to come back first. adb drops on a loaded runner, and a dropped connection was being read as a
 missing firewall rule - which is what the last two failed runs reported (screencap exit 255, then 'missing required
 rule'). The rule is re-read after each reconnect; if it is genuinely gone, the raise below is unchanged."""
 missing=[binary for binary in FIREWALL_BINARIES if not firewall_check(binary)]
 for attempt in range(2):
  if not missing:return True
  diagnostic_warnings.append('final isolation check found %s missing (attempt %d); reconnecting adb and re-reading'%(', '.join(missing),attempt+1))
  try:
   adb('reconnect',check=False,timeout=30)
   adb('wait-for-device',check=False,timeout=120)
  except Exception as e:
   diagnostic_warnings.append('adb reconnect before the final isolation check failed: '+type(e).__name__)
  time.sleep(5)
  missing=[binary for binary in FIREWALL_BINARIES if not firewall_check(binary)]
 if not missing:return True
 firewall_diagnostics('isolation-final-check',missing,failed=True)
 raise RuntimeError('required firewall rule missing at final check: '+', '.join(missing))

try:
 adb('shell','am','force-stop',package)
 adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');adb('shell','cmd','connectivity','airplane-mode','enable')
 assert adb('shell','id','-u')=='0','Rooted disposable emulator required'
 install_and_verify_firewall()
 isolation_before=True
 for k in ('window_animation_scale','transition_animation_scale','animator_duration_scale'):
  adb('shell','settings','put','global',k,'0')
 adb('logcat','-c')
 started=adb('shell','am','start','-W','-n',package+'/.MainActivity','--ez','rfq_smoke','true');(out/'cold-start.txt').write_text(started);assert 'Status: ok' in started
 cold_launched=True
 width,height=map(int,re.search(r'(\d+)x(\d+)',adb('shell','wm','size')).groups())

 def record(tab,how,root,marker):
  results.append({'tabRequested':tab,'navigation':how,'processAlive':bool(adb('shell','pidof',package)),'hierarchyCaptured':root is not None,'pageIdentityVerified':has_marker(root,marker),'requiresPixelInspection':True})

 HOME='الأقسام الرئيسية'
 root=settle('home',HOME,width,height)
 results.append({'tabRequested':'home','navigation':'actual app UI','processAlive':bool(adb('shell','pidof',package)),'hierarchyCaptured':root is not None,'pageIdentityVerified':has_marker(root,HOME),'requiresPixelInspection':True})

 # services: keep genuine home-card coverage (card bounds sit fully above the nav bar)
 def tap_services(cur):
  card=find_card(cur,'خلّص ورقك')
  if card is not None:
   tap_node(card,clamp_top=nav_top_of(cur))
  else:
   tap_nav(cur,'ورقك',width,height)
 card=find_card(root,'خلّص ورقك')
 how='actual home card tap' if card is not None else 'bottom navigation (home card bounds unavailable)'
 tap_services(root)
 root=settle('services','خلّص ورقك',width,height,retap=tap_services);record('services',how,root,'خلّص ورقك')

 # transit, family, worship: direct bottom-nav taps (unobscured fixed targets)
 for tab,nav,marker in [('transit','مواصلات','أروح إزاي؟'),('family','بيتك','بيتك وولادك'),('worship','صلاتك','صلاتك ومصحفك')]:
  tap_nav(root,nav,width,height)
  root=settle(tab,marker,width,height,retap=lambda cur,nav=nav: tap_nav(cur,nav,width,height));record(tab,'bottom navigation tap',root,marker)

 # bills: no nav slot; find the home card, scrolling if needed, tap above the nav bar
 tap_nav(root,'الرئيسية',width,height)
 root=settle('home-before-bills',HOME,width,height)
 card=find_card(root,'فواتيرك بكام؟')
 for attempt in range(5):
  if card is not None:break
  adb('shell','input','swipe',str(width//2),str(height*4//5),str(width//2),str(height//3),'400');time.sleep(.8)
  probe=dump_tree('find-bills-'+str(attempt))
  card=find_card(probe,'فواتيرك بكام؟');root=probe if probe is not None else root
 if card is None and accessibility_disabled:
  capture('bills-navigation-unavailable',with_tree=False)
  record('bills','not navigated: home-card hierarchy unavailable',None,'فواتيرك بكام؟')
 else:
  assert card is not None,'Home card unavailable: bills'
  tap_node(card,clamp_top=nav_top_of(root))
  root=settle('bills','فواتيرك بكام؟',width,height);record('bills','actual home card tap',root,'فواتيرك بكام؟')

 # Urgent product-directory regression: enter from actual Home, wait for records,
 # then use Android Back. Repeated entry must remain responsive, not just render a title.
 PRODUCTS_CARD=card_label('products');PRODUCTS_TITLE=products_title()
 for cycle in range(0 if accessibility_disabled else 2):
  tap_nav(root,'الرئيسية',width,height)
  root=settle('products-home-'+str(cycle),HOME,width,height)
  card=find_card(root,PRODUCTS_CARD)
  for attempt in range(9):
   if card is not None:break
   adb('shell','input','swipe',str(width//2),str(height*4//5),str(width//2),str(height//3),'300');time.sleep(.3)
   root=dump_tree('find-products-'+str(cycle)+'-'+str(attempt));card=find_card(root,PRODUCTS_CARD)
  assert card is not None,'Product home card not reachable: '+PRODUCTS_CARD
  began=time.monotonic();tap_node(card,clamp_top=nav_top_of(root))
  root=settle('products-'+str(cycle),PRODUCTS_TITLE,width,height)
  for attempt in range(12):
   if root is not None and not any('جاري تحميل السجلات' in text(n) for n in root.iter('node')):break
   time.sleep(.3);root=dump_tree('products-ready-'+str(cycle)+'-'+str(attempt))
  assert root is not None and not any('جاري تحميل السجلات' in text(n) for n in root.iter('node')),'Products stuck loading'
  assert any('Coca-Cola' in text(n) for n in root.iter('node')),'Product records not shown'
  capture('products-ready-'+str(cycle));entry_seconds=time.monotonic()-began
  back_started=time.monotonic();adb('shell','input','keyevent','4');time.sleep(.4)
  root=settle('products-back-home-'+str(cycle),HOME,width,height)
  product_regression.append({'cycle':cycle,'recordsVisible':True,'androidBackHomeVerified':True,'entryWithEvidenceSeconds':entry_seconds,'backWithEvidenceSeconds':time.monotonic()-back_started})

 adb('shell','am','force-stop',package)
 again=adb('shell','am','start','-W','-n',package+'/.MainActivity','--ez','rfq_smoke','true');assert 'Status: ok' in again
 relaunch=settle('cold-relaunch',HOME,width,height);assert adb('shell','pidof',package)
 results.append({'tabRequested':'cold-relaunch','navigation':'force-stop and actual relaunch','processAlive':True,'hierarchyCaptured':relaunch is not None,'pageIdentityVerified':has_marker(relaunch,HOME),'requiresPixelInspection':True})
except Exception as e:
 errors.append(type(e).__name__+': '+str(e))
 try:capture('failure-final',with_tree=False)
 except Exception:pass
finally:
 try:
  isolation_after=verify_firewall_after()
 except Exception as e:
  errors.append('Final isolation check failed: '+type(e).__name__)
 try:
  log=adb('logcat','-d','-v','threadtime',timeout=60);(out/'logcat.txt').write_text(log)
  fatal=bool(re.search(r'FATAL EXCEPTION[^\n]*\n(?:[^\n]*\n){0,6}[^\n]*Process: eg\.rafeeq\.app',log))
 except Exception:
  fatal=None
 expected={'home','services','transit','family','worship','bills','cold-relaunch'}
 verified={r['tabRequested'] for r in results}==expected and all(r.get('pageIdentityVerified') and r.get('processAlive') for r in results) and not errors and fatal is False and isolation_before and isolation_after and cold_launched
 (out/'result.json').write_text(json.dumps({'productDirectoryRegression':product_regression,'package':package,'offlineEgressFilterIsolation':isolation_before,'ipv4AndIpv6RulesVerifiedBeforeAndAfter':isolation_before and isolation_after,'coldLaunch':cold_launched,'screens':results,'errors':errors,'diagnosticWarnings':diagnostic_warnings,'fatalExceptionInLogcat':fatal,'requestedTabBehaviorVerified':verified,'requiresPixelInspection':True,'workflowOutcome':'identity-checked-evidence-awaiting-pixel-inspection' if verified else 'incomplete-or-unverified-evidence','limits':['Offline emulator only','UI navigation, not deep-link verification','Not full database/Auth/Vault migration','No physical notifications/camera/audio/widget validation','Screenshots without matching hierarchy are unverified','Bills is not navigated in hierarchy-free fallback']},ensure_ascii=False,indent=2))
print('Native smoke evidence collected. Read result flags and inspect actual pixels before any feature claim.')
if errors or fatal is not False or not isolation_before or not isolation_after or not cold_launched:raise SystemExit(1)
