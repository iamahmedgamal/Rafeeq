import json,sys
lab=sys.argv[1]
print(json.dumps([{"eval":"window.__rfqDevSignIn('staff2@example.test','synthetic-emulator-1').then(()=>1)","wait":3500},{"eval":"document.querySelector('[aria-label=القائمة]').click()","wait":600},{"eval":"[...document.querySelectorAll('nav button')].find(x=>x.textContent.trim().startsWith('المجتمع')).click()","wait":3000},
{"eval":"(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='%s');if(!b)return 'nobtn:'+document.body.innerText.slice(0,300);b.click();return 'clicked'})()"%lab,"wait":2500},
{"eval":"[...document.querySelectorAll('[role=status]')].map(x=>x.textContent).join('|')||document.body.innerText.includes('بوست تجربة')"}],ensure_ascii=False))
