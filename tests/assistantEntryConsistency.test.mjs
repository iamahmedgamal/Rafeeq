import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the floating R button showed on some screens and vanished on others with no stated reason.
// Ahmed, 9 Dec: the balloon went and the R in the app bar became the entry.
// Ahmed, 9 Dec (17:11 video): ««اسأل رفيق» لوجو تحت بينبض يفتح المساعد» and «اللوجو فوق يرجع للرئيسية». The entry is
// its own mark at the bottom of the screen now, the app bar carries the logo again, and the white «اسأل رفيق» page
// under the sheet is gone.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const ai = readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

test('the bottom entry is only withheld on the assistant screen and over a keyboard', () => {
  assert.match(app, /tab!=='emergency'&&\['active','maintenance'\]\.includes\(liveSection\(live,'ask'\)\.state\)/)
  assert.match(app, /const askEntryShown=liveSection\(live,'ask'\)\.state==='active'&&tab!=='ask'/)
  assert.ok(app.includes("{askEntryShown&&!keyboardOpen&&!(permsIntro&&ok&&!themeIntro)&&<AskEntry onOpen={()=>openPortal('ask')}/>}"), 'the entry is drawn without the keyboard and first-run gates')
})

test('the assistant does not hide itself by tab any more', () => {
  assert.ok(!ai.includes("tab !== 'vault'"), 'the assistant still disables itself on vault')
  assert.ok(!ai.includes("tab !== 'worship'"), 'the assistant still disables itself on worship')
  assert.ok(!ai.includes("tab!=='profile'"), 'the entry is still withheld on the profile screen')
  assert.match(ai, /const available = remoteCfg\.aiEnabled !== false\n/)
  assert.ok(!ai.includes('data-testid="assistant-floating-entry"'), 'the floating balloon is back')
  assert.ok(!ai.includes('data-testid="assistant-header-entry"'), 'the app bar entry is back')
  assert.match(ai, /data-testid="assistant-bottom-entry"/)
})

test('the scroll container ends above the mark, so no card sits under it', () => {
  // 9 Dec, validator: the fixed mark covered «بذل منتجك» at 390 and the row under it at 320. The container's
  // bottom padding is the tab bar's 138dp plus the mark's 52dp and 16dp of air whenever the mark is drawn.
  assert.match(app, /askEntryShown\?'pb-\[calc\(env\(safe-area-inset-bottom,0px\)\+206px\)\]':'pb-\[calc\(env\(safe-area-inset-bottom,0px\)\+138px\)\]'/)
  assert.match(app, /const askEntryShown=liveSection\(live,'ask'\)\.state==='active'&&tab!=='ask'/, 'the padding follows the mark, not the keyboard')
})

test('the app bar carries the logo again, and the logo goes home', () => {
  assert.match(app, /data-testid="home-logo-home"/)
  assert.match(app, /<button type="button" onClick=\{goHome\} aria-label=\{t\('backHome'\)\} data-testid="home-logo-home" className="rf-press shrink-0 rounded-\[28%\]"><Logo s=\{34\}\/><\/button>/)
  assert.match(app, /<button type="button" onClick=\{goHome\} aria-label=\{t\('backHome'\)\} className="rf-press flex shrink-0 items-center rounded-\[28%\]"><Logo s=\{22\}\/><\/button>/)
})

test('the white ask page under the sheet is gone, and closing the sheet returns home', () => {
  assert.equal(app.includes("tab==='ask'&&<section"), false, 'the white ask card is still drawn under the sheet')
  assert.match(app, /onClosed=\{\(\)=>\{if\(tab==='ask'\)openPortal\('home',null,\{replace:true\}\)\}\}/, 'closing the sheet on the ask tab leaves a blank page')
  assert.match(ai, /onClosed = null/)
  assert.match(ai, /if \(wasOpen\.current\) \{ wasOpen\.current = false; onClosed\?\.\(\) \}/, 'a sheet that never opened can still pull the person off their screen')
})

// Ahmed, 9 Dec: «تلميح مرة واحدة في أول تشغيل يشاور على الـR… يختفي أول ما يدوس أو أول ما يقفل الشاشة - مش بانر
// دايم ومش مودال بيوقف الشغل. وميظهرش لمستخدم عنده جلسة قديمة.» النص «اسألني من هنا».
test('the hint points at the bottom entry once, never blocks a tap, and skips an existing session', () => {
  assert.match(ai, /const ASK_HINT_KEY = 'rfq_ask_hint_done'/)
  assert.match(ai, /const HAD_SESSION = \(\(\) => \{ try \{ return !!localStorage\.getItem\('rfq_perms_done'\) \}/)
  assert.match(ai, /if \(HAD_SESSION\) return/, 'an existing session must never see the hint')
  assert.match(ai, /if \(ready\(\)\) \{ setHint\(true\); return \}/, 'the hint must wait for onboarding to finish')
  assert.match(ai, /addEventListener\('pointerdown', clear, \{ once: true \}\)/)
  assert.match(ai, /addEventListener\('keydown', clear, \{ once: true \}\)/)
  assert.match(ai, /setTimeout\(clear, 9000\)/)
  assert.match(ai, /data-testid="assistant-entry-hint"/)
  // 9 Dec (17:11 video): the entry is fixed at the bottom of the screen, so the hint is anchored to the entry it
  // points at - above it, inside its own box - instead of to a header row that no longer holds the button.
  assert.match(ai, /\{hint&&<span role="status" data-testid="assistant-entry-hint" className="rf-ask-entry-hint">/)
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*pointer-events: none/, 'the hint must not take a tap')
  assert.match(css, /\.rf-ask-entry-hint \{[^}]*bottom: calc\(100% \+ 8px\)/, 'the hint sits above the entry it points at')
  assert.ok(ai.includes('اسألني من هنا'), 'the hint copy changed without a decision')
  assert.match(ai, /localStorage\.setItem\(ASK_HINT_KEY, '1'\)/, 'the hint is never marked as shown')
})
