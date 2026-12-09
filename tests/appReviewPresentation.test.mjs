import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { UI_TEXT } from '../src/utils/uiText.js'
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
// Ahmed, 9 Dec: «البالونة العايمة تتشال… الـR اللي في الهيدر هو نفسه يبقى زرار المساعد - 44×44، بحلقة ومظهر
// مميز عن لوجو ساكت، وaria-label «اسأل رفيق»». The entry lives with the assistant and the bar renders it.
test('assistant entry is a 44px ringed button in the app bar and the floating balloon is gone',()=>{
 const ai=read('components/AiAssistant.jsx')
 assert.ok(!ai.includes('assistant-floating-entry'), 'the floating balloon is still in the assistant')
 assert.ok(!ai.includes('rf-ai-entry'), 'the floating balloon styles are still in the assistant')
 const at=ai.indexOf('data-testid="assistant-header-entry"')
 assert.ok(at>0, 'the app bar entry is not rendered by the assistant')
 const entry=ai.slice(Math.max(0,at-320), at+200)
 assert.match(entry,/aria-label=\{tx\('ai-ask'\)\}/)
 assert.match(entry,/h-11 w-11/)
 // 9 Dec: the ring moved off the 44dp button onto a 36dp disc inside it, so the tap target stays 44x44 while the disc
 // is 36dp with a 1.5dp ring at 20%. The requirement (a real 44px tap target, a visibly ringed entry) is unchanged;
 // what changed is where the ring is drawn.
 assert.match(entry,/h-9 w-9/)
 assert.match(entry,/ring-\[1\.5px\] ring-brand\/20/)
 assert.match(read('App.jsx'),/<AskEntry onOpen=\{\(\)=>openPortal\('ask'\)\}/)
 assert.equal(UI_TEXT['ai-ask'], 'اسأل رفيق')
})
test('visa citations are available once at the bottom and detailed cost evidence is collapsed',()=>{
 const s=read('components/VisaGuide.jsx')
 assert.match(s,/function Srcs\(\) \{ return null \}/)
 assert.equal(s.includes("{trEn('المصادر', lang)} ({g.sources.length})"), false, 'the sources list left the visa screen')
 assert.match(s,/<SourcesLink lang=\{lang\} className="text-xs" \/>/, 'one «المصادر» control points at the sources page')
 assert.match(s,/الأرقام والشروط بتتغير/)
 assert.match(s,/تفاصيل الرسم ومصدره/)
 assert.match(s,/عن علامة التجهيز/)
})
test('school source audit stays available but not in the default reading flow',()=>{
 const s=read('components/Schools.jsx');assert.match(s,/المواعيد بتتغير كل سنة/);assert.match(s,/<summary[^>]*>\{trEn\('عن مصادر دليل المدارس', lang\)\}<\/summary>/)
})
test('family emergency tab has a short readable label and standalone service tile has no developer label',()=>{
 // The label comes from the editable kind now, so the guard is about what the tab shows, not about
 // the literal sitting in the source: the tab must read its label from the kind, and the kind's
 // shipped text must stay short enough for the tab bar.
 assert.match(read('components/Family.jsx'),/\['emergency',tx\('family-tab-emergency'\),ShieldCheck\]/)
 const label=UI_TEXT['family-tab-emergency']
 assert.ok(label && label.trim()===label && label.length<=12, 'the emergency tab label must stay short: '+label)
 assert.doesNotMatch(read('App.jsx'),/>صفحة مستقلة<\/span>/)
})
