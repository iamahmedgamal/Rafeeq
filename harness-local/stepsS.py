import json
print(json.dumps([{"eval":"window.__rfqDevSignIn('staff2@example.test','synthetic-emulator-1').then(()=>1)","wait":3500},{"eval":"document.querySelector('[aria-label=القائمة]').click()","wait":600},{"eval":"[...document.querySelectorAll('nav button')].find(x=>x.textContent.trim().startsWith('محتوى الموقع')).click()","wait":2500},
{"eval":"(()=>{const i=[...document.querySelectorAll('input')].find(x=>x.maxLength>0&&x.maxLength<200&&!x.dir&&!x.closest('nav'));const p=HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(i,'عنوان محفوظ من المحرر');i.dispatchEvent(new Event('input',{bubbles:true}));return 1})()","wait":400},
{"eval":"(()=>{const b=[...document.querySelectorAll('button')].find(x=>/نشر المحتوى/.test(x.textContent));b.click();return b.textContent})()","wait":2500},
{"eval":"document.querySelector('[role=status]')?.textContent"}],ensure_ascii=False))
