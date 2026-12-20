import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

// Six defects a review found on 20 December 2026, each one a screen telling the person something the code does not do.
// These tests ask the question the defect answered wrongly; each would have failed before the fix.

// 20 December 2026, the owner's word: a privacy promise the code does not keep is worse than no sentence at all, and it
// is not replaced by a longer one. The claims are gone from the screens and from the dictionaries that fed them.
test('no screen promises that the data never leaves the device', () => {
  const files = ['src/components/Expenses.jsx', 'src/site/SiteLanding.jsx', 'src/components/AiAssistant.jsx', 'src/components/Goals.jsx', 'src/components/Vault.jsx', 'src/components/SectionTutorial.jsx', 'src/App.jsx']
  const claims = [/على موبايلك بس/, /بياناتك على موبايلك/, /المحادثات بتتحفظ على جهازك/, /على جهازك فقط/, /محفوظة محلياً على جهازك/, /لخصوصيتك/]
  for (const file of files) {
    const src = read(file)
    for (const claim of claims) assert.doesNotMatch(src, claim, `${file} still carries a privacy promise the code does not keep`)
  }
  for (const file of ['src/utils/expensesI18n.js', 'src/utils/i18nContent.js', 'src/utils/vaultI18n.js']) {
    const src = read(file)
    assert.doesNotMatch(src, /المصروفات محفوظة على موبايلك بس/, `${file} still carries the removed line`)
  }
})

test('the assistant says its conversations are saved, on one screen with one answer', () => {
  const ai = read('src/components/AiAssistant.jsx')
  assert.doesNotMatch(ai, /المحادثات بتتحفظ على جهازك/, 'the screen said conversations stay on the device')
  assert.match(ai, /المحادثات بتتحفظ لتحسين رفيق/, 'the one honest line stays')
})

test('a save that did not land never prints that it was saved', () => {
  const expenses = read('src/components/Expenses.jsx')
  assert.match(expenses, /const saved=saveExpenses\(next\)/, 'the write result is kept')
  assert.match(expenses, /return saved/, 'and handed to the caller')
  assert.match(expenses, /if\(!persist\(r\.rows\)\)return/, 'the edit path stops before claiming a save')
  assert.match(expenses, /if\(!landed\)\{amountRef\.current\?\.focus\(\);return\}/, 'so does the add path')
})

test('Enter sends the question and shows the conversation it lands in', () => {
  const ai = read('src/components/AiAssistant.jsx')
  const enter = ai.match(/e\.key === 'Enter'[^}]*\}/)
  assert.ok(enter, 'the Enter handler is there')
  assert.match(enter[0], /setView\('chat'\)/, 'Enter switches to the conversation, like the send button')
  assert.match(enter[0], /ask\(\)/)
})

test('a reply that arrives after the person started a new chat is dropped, not written into the old one', () => {
  const ai = read('src/components/AiAssistant.jsx')
  assert.match(ai, /const myRun = \+\+runRef\.current/)
  assert.match(ai, /if \(myRun !== runRef\.current \|\| chatIdRef\.current !== myChat\) return/, 'the late reply owns neither the screen nor the old conversation')
  assert.match(ai, /const startNew = \(\) => \{ runRef\.current \+= 1;/, 'a new chat supersedes the request in flight')
})

test('arrange mode arranges the cards the screen shows', () => {
  const hub = read('src/components/HomeHub.jsx')
  assert.match(hub, /const arrangeItems=items\.filter\(c=>!pinnedHere\.has\(c\.id\)\)/, 'the grid leaves out the cards drawn in their own surface')
  assert.match(hub, /\{arrangeItems\.map\(\(c,cardIdx\)=>/, 'and renders that list')
  assert.match(hub, /moveCard=\(id,dir,visibleIds\)/, 'the swap happens inside the list on screen')
  assert.match(hub, /onPointerDown=\{e=>onCardPointerDown\(c,arrangeItems,e\)\}/)
})

// 20 December 2026, second pass on the same review: the first commit took the lines off the screens but left the
// dictionary entries that fed them, so an English screen could still print the promise; and trimming the vault
// subtitle's Arabic left its key with no English line at all. Both are pinned here.
test('the removed privacy lines are gone from the dictionaries, and the trimmed vault subtitle still has English', () => {
  const dead = [/البيانات دي محفوظة على جهازك فقط/, /بتتزامن مع حسابك لو دخلت/, /مكان آمن لحفظ صور مستنداتك المهمة على جهازك فقط/, /stored on your device only/, /on this device only/, /does not appear in the admin panel/, /doesn't appear in the admin dashboard/, /Nothing is uploaded/, /stored on your phone only/]
  for (const file of ['src/utils/expensesI18n.js', 'src/utils/i18nContent.js', 'src/utils/vaultI18n.js']) {
    const src = read(file)
    for (const claim of dead) assert.doesNotMatch(src, claim, `${file} still carries a removed claim`)
  }
  const vault = read('src/components/Vault.jsx')
  assert.match(vault, /vt\('مكان آمن لحفظ صور مستنداتك المهمة'\)/, 'the vault intro uses the trimmed subtitle')
  assert.match(read('src/utils/vaultI18n.js'), /"مكان آمن لحفظ صور مستنداتك المهمة": "[^"]+"/, 'and it has an English line, so an English screen is not left in Arabic')
})

// The printed expenses report carried the same false claim in its footer, worse because the file is exported and
// forwarded. The owner's word on 20 December: keep «التقرير اتجهز على جهازك» (true), remove the rest.
test('the printed report footer keeps only the sentence that is true', () => {
  const report = read('src/utils/expensesReport.js')
  assert.doesNotMatch(report, /موبايلك بس/, 'the report no longer says the data is on the phone only')
  assert.doesNotMatch(report, /مفيش حاجة اترفعت/, 'and no longer promises nothing was uploaded')
  assert.match(report, /et\('التقرير اتجهز على جهازك\.'\)/, 'the true half stays, in the footer')
  assert.match(read('src/utils/expensesI18n.js'), /"التقرير اتجهز على جهازك\.": "[^"]+"/, 'and it has its English line')
})
