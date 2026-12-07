import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { UI_TEXT } from '../src/utils/uiText.js'
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
test('assistant entry is a floating button above the tab bar and is named اسأل رفيق',()=>{
 const s=read('components/AiAssistant.jsx')
 const entry=s.slice(s.indexOf('data-testid="assistant-floating-entry"'),s.indexOf('{visible && createPortal'))
 assert.match(entry,/fixed bottom-\[calc\(env\(safe-area-inset-bottom,0px\)\+84px\)\]/)
 // The label is a نصوص key now; the guard checks the key the button renders and the text it ships.
 assert.match(entry,/tx\('ai-ask'\)/)
 assert.equal(UI_TEXT['ai-ask'], 'اسأل رفيق')
 assert.match(entry,/rf-ai-entry/)
 assert.doesNotMatch(entry,/transition-all|active:scale/); assert.match(entry,/translate-y-16 opacity-0/)
})
test('visa citations are available once at the bottom and detailed cost evidence is collapsed',()=>{
 const s=read('components/VisaGuide.jsx')
 assert.match(s,/function Srcs\(\) \{ return null \}/)
 assert.match(s,/\{trEn\('المصادر', lang\)\} \(\{g.sources.length\}\)/)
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
