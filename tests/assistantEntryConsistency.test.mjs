import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: the floating R button showed on some screens and vanished on others with no stated reason.
// Ahmed, 9 Dec: the floating balloon is gone; the R in the app bar is the assistant entry, on every screen except
// the emergency one, which stays bare so it cannot be tapped by accident.
const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const ai = readFileSync(new URL('../src/components/AiAssistant.jsx', import.meta.url), 'utf8')

test('the floating entry is only withheld on the emergency screen', () => {
  assert.ok(!app.includes("!['worship','vault','emergency'].includes(tab)"), 'the host is still skipped on worship or vault')
  assert.match(app, /tab!=='emergency'&&\['active','maintenance'\]\.includes\(liveSection\(live,'ask'\)\.state\)/)
})

test('the assistant does not hide itself by tab any more', () => {
  assert.ok(!ai.includes("tab !== 'vault'"), 'the assistant still disables itself on vault')
  assert.ok(!ai.includes("tab !== 'worship'"), 'the assistant still disables itself on worship')
  assert.ok(!ai.includes("tab!=='profile'"), 'the entry is still withheld on the profile screen')
  assert.match(ai, /const available = remoteCfg\.aiEnabled !== false\n/)
  assert.ok(!ai.includes('data-testid="assistant-floating-entry"'), 'the floating balloon is back')
  assert.match(ai, /data-testid="assistant-header-entry"/)
  assert.match(app, /<AskEntry onOpen=\{\(\)=>openPortal\('ask'\)\}/)
})

// Ahmed, 9 Dec: «تلميح مرة واحدة في أول تشغيل يشاور على الـR… يختفي أول ما يدوس أو أول ما يقفل الشاشة - مش بانر
// دايم ومش مودال بيوقف الشغل. وميظهرش لمستخدم عنده جلسة قديمة.» النص «اسألني من هنا».
test('the hint points at the app-bar entry once, never blocks a tap, and skips an existing session', () => {
  assert.match(ai, /const ASK_HINT_KEY = 'rfq_ask_hint_done'/)
  assert.match(ai, /const HAD_SESSION = \(\(\) => \{ try \{ return !!localStorage\.getItem\('rfq_perms_done'\) \}/)
  assert.match(ai, /if \(HAD_SESSION\) return/, 'an existing session must never see the hint')
  assert.match(ai, /if \(ready\(\)\) \{ setHint\(true\); return \}/, 'the hint must wait for onboarding to finish')
  assert.match(ai, /addEventListener\('pointerdown', clear, \{ once: true \}\)/)
  assert.match(ai, /addEventListener\('keydown', clear, \{ once: true \}\)/)
  assert.match(ai, /setTimeout\(clear, 9000\)/)
  assert.match(ai, /data-testid="assistant-entry-hint"/)
  // 9 Dec: the hint used to hang under the button (start-0, top-100%+6) and landed on the hero card's top edge.
  // It is now anchored to the header row's own start edge, so it still cannot take a tap and no longer covers a card.
  assert.match(ai, /pointer-events-none absolute top-1\/2/, 'the hint must not take a tap')
  assert.match(ai, /insetInlineEnd:'4\.25rem'/, 'the hint is anchored to the row, not to the button')
  assert.ok(ai.includes('اسألني من هنا'), 'the hint copy changed without a decision')
  assert.match(ai, /localStorage\.setItem\(ASK_HINT_KEY, '1'\)/, 'the hint is never marked as shown')
})
