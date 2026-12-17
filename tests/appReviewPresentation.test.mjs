import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { UI_TEXT } from '../src/utils/uiText.js'
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8')
// Ahmed, 9 Dec (17:11 video): ««اسأل رفيق» لوجو تحت بينبض يفتح المساعد» - and the logo at the top goes home. The
// entry that had borrowed the app bar's logo slot is at the bottom of the screen now, on its own mark.
test('assistant entry is the circular R logo at the bottom, and the app bar carries the logo again',()=>{
 const ai=read('components/AiAssistant.jsx')
 const css=fs.readFileSync(new URL('../src/index.css',import.meta.url),'utf8')
 assert.ok(!ai.includes('assistant-floating-entry'), 'the floating balloon is still in the assistant')
 assert.ok(!ai.includes('assistant-header-entry'), 'the assistant still draws an entry in the app bar')
 const at=ai.indexOf('data-testid="assistant-bottom-entry"')
 assert.ok(at>0, 'the bottom entry is not rendered by the assistant')
 const entry=ai.slice(Math.max(0,at-320), at+300)
 assert.match(entry,/aria-label=\{label\}/)
 assert.match(entry,/rf-ask-entry-btn/)
 // Ahmed (recorded 7 Dec, confirmed 13 Dec): circular R logo, 44px visual
 // in a 48px touch target, no text pill.
 assert.match(entry,/rf-ask-entry-disc/, 'the entry is not the circular disc')
 assert.ok(!entry.includes('rf-ask-entry-label'), 'the label pill is back')
 assert.ok(!ai.includes('rf-ask-entry-pulse'), 'the permanent pulse is back')
 assert.ok(!css.includes('rf-ask-pulse') && !css.includes('rf-ask-fab {'), 'pulse keyframes are back')
 assert.match(css,/\.rf-ask-entry-btn\s*\{[^}]*min-height:\s*48px/, 'the touch target is not 48px')
 assert.match(css,/\.rf-ask-entry-disc\s*\{[^}]*width:\s*44px[^}]*border-radius:\s*50%/, 'the visual circle is not 44px round')
 // 10 Dec (shell): the mark is drawn inside its own shelf now, so it renders inline. Same assertion: the app draws
 // it, with the same handler.
 assert.match(read('App.jsx'),/<AskEntry onOpen=\{\(\)=>openPortal\('ask'\)\}\/>/)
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
test('standalone service tile has no developer label',()=>{
 assert.doesNotMatch(read('App.jsx'),/>صفحة مستقلة<\/span>/)
})
