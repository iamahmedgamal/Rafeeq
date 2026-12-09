import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { UI_TEXT } from '../src/utils/uiText.js'
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
// Ahmed, 9 Dec (17:11 video): ««اسأل رفيق» لوجو تحت بينبض يفتح المساعد» - and the logo at the top goes home. The
// entry that had borrowed the app bar's logo slot is at the bottom of the screen now, on its own mark.
test('assistant entry is its own pulsing mark at the bottom, and the app bar carries the logo again',()=>{
 const ai=read('components/AiAssistant.jsx')
 const css=fs.readFileSync(new URL('../src/index.css',import.meta.url),'utf8')
 assert.ok(!ai.includes('assistant-floating-entry'), 'the floating balloon is still in the assistant')
 assert.ok(!ai.includes('assistant-header-entry'), 'the assistant still draws an entry in the app bar')
 const at=ai.indexOf('data-testid="assistant-bottom-entry"')
 assert.ok(at>0, 'the bottom entry is not rendered by the assistant')
 const entry=ai.slice(Math.max(0,at-320), at+300)
 assert.match(entry,/aria-label=\{tx\('ai-ask'\)\}/)
 assert.match(entry,/rf-ask-entry-btn/)
 assert.match(entry,/rf-ask-entry-pulse/, 'the entry does not pulse')
 // The pulse is a ring leaving the mark, and it is removed outright for a person who asked the system for less
 // motion - the entry stays, only the movement goes.
 assert.match(css,/\.rf-ask-entry-btn\s*\{[^}]*width:\s*52px/, 'the entry is a 52dp round mark')
 assert.match(css,/\.rf-ask-entry-btn\s*\{[^}]*border-radius:\s*50%/)
 assert.match(css,/@media \(prefers-reduced-motion: reduce\) \{ \.rf-ask-entry-pulse \{ animation: none/, 'the pulse has no reduced-motion rule')
 // 10 Dec (shell): the mark is drawn inside its own shelf now, so it renders inline. Same assertion: the app draws
 // it, with the same handler.
 assert.match(read('App.jsx'),/<AskEntry inline onOpen=\{\(\)=>openPortal\('ask'\)\}\/>/)
 assert.match(read('App.jsx'),/data-testid="home-logo-home"/, 'the app bar no longer carries the logo home')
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
