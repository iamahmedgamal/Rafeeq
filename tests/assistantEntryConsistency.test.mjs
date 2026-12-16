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
  // 10 Dec (shell): the mark lives in its own shelf under the scroller now, so the literal carries a shelf and the
  // inline variant. The gating is unchanged: drawn only when the assistant is active, not on its own screen, and not
  // over a keyboard.
  assert.ok(app.includes("{askEntryShown&&!keyboardOpen&&!(permsIntro&&ok&&!themeIntro)&&<div data-testid=\"ask-shelf\""), 'the entry is drawn in its shelf, with the same gates')
  assert.match(app, /<AskEntry inline onOpen=\{\(\)=>openPortal\('ask'\)\}\/>/, 'and it is the inline mark, laid out rather than floating')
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

test('nothing can scroll under the mark or the tab bar', () => {
  // 9 Dec, validator: the fixed mark covered «بذل منتجك» at 390 and the row under it at 320. Padding on the content
  // only protected the end of the page, so on 10 Dec the layout changed instead: a fixed viewport with one scroller
  // inside it, and the mark's shelf and the tab bar laid out under that scroller. A card can no longer pass under
  // either of them at any scroll position, which is the requirement this test now states.
  assert.match(app, /flex h-\[100dvh\] w-full max-w-xl flex-col overflow-hidden/, 'the app is a fixed viewport')
  // 16 Dec: the scroller's className became an expression so the last block can grow while the mark is shown.
  assert.match(app, /data-testid="app-scroller" className=\{\"min-h-0 flex-1 overflow-y-auto/, 'with one scroller inside it')
  // 16 Dec, Muse (option ج): the mark floats on the physical right, 16px from the edge and 12px above the tab bar,
  // and the content reaches the bar with 12px of padding. What keeps a card from hiding under it is the last block
  // growing 64px inside itself while the mark is shown, so the mark sits over that block's own empty bottom.
  assert.match(app, /data-testid="ask-shelf"[^>]*absolute bottom-\[93px\] right-4/, 'the mark floats 16px from the physical right and 12px above the bar')
  // 16 Dec, Muse's final word: the mark hides while the page moves, returns when it stops, and stays hidden when the
  // stop is at the end of the content. So the gap is 12px on every screen and the space does not come from padding.
  assert.match(app, /setMarkHidden\(atEnd\(\)\)/, 'the mark stays hidden at the end of the content')
  assert.match(app, /onScroll=\(\)=>\{setMarkHidden\(true\);settle\(\)\}/, 'and hides while the page moves')
  assert.match(app, /el\.scrollHeight>el\.clientHeight\+12&&el\.scrollTop\+el\.clientHeight>=el\.scrollHeight-12/, 'end of the content is the last 12px of a page that can scroll')
  assert.equal(app.includes('pb-16'), false, 'a block still grows to make room for the mark')
  assert.ok(!/rf-tabbar fixed inset-x-0 bottom-0/.test(app), 'the tab bar is laid out, not floating over the content')
  assert.match(app, /const askEntryShown=liveSection\(live,'ask'\)\.state==='active'&&tab!=='ask'/, 'the shelf follows the mark')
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
  // 10 Dec: the owner decided the hint names the assistant, not the gesture («اسأل رفيق», not «اسألني من هنا»).
  assert.ok(ai.includes('اسأل رفيق'), 'the hint copy changed without a decision')
  assert.match(ai, /localStorage\.setItem\(ASK_HINT_KEY, '1'\)/, 'the hint is never marked as shown')
})
