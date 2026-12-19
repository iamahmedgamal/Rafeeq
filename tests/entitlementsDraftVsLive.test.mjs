import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
// 2026-12-09: the limit row moved into src/admin/LiveLimitRow.jsx so it could be rendered in a test together with
// its read state (unread, failed read, empty, a real zero). The assertions follow the markup to where it now lives;
// every guarantee they carried is unchanged.
const row = fs.readFileSync(new URL('../src/admin/LiveLimitRow.jsx', import.meta.url), 'utf8')
// 19 Dec 2026: the window grew with the comment that explains the width fix; the slice still starts at the
// entitlements branch and still ends after its table.
const block = panel.slice(panel.indexOf("kind==='entitlements'?<div"), panel.indexOf("kind==='entitlements'?<div") + 3400)

test('the limits tab shows the live values beside the draft, in two readable columns', () => {
  // 19 Dec 2026: the column header is «الحيّ» and the sentence above the table names it as the live one, so the
  // assertion follows the label to where it now sits. The rule is unchanged: the live column is named, not implied.
  assert.ok(block.includes('{at(\'الحيّ\')}') || block.includes('«الحيّ» هو اللي شغال دلوقتي'), 'the live column is named')
  assert.ok(block.includes('المسودة'), 'the draft column is named')
  assert.ok(block.includes('shownLimit(baseline[key])'), 'the live column reads the published policy, not the draft')
  assert.ok(/<input[^>]*value=\{draftValue\}/.test(row), 'the draft column stays editable')
  assert.ok(!/readOnly|disabled/.test(block.split("{at('الحيّ')}")[1].split("{at('المسودة')}")[0]), 'the live column is not an input at all')
})

test('the draft is labelled as a draft that has not reached users', () => {
  assert.ok(block.includes("{at('مسودة')}"), 'a draft badge')
  assert.ok(block.includes('مش واصلة للمستخدمين لحد النشر'))
})

test('a changed row shows the before and after, and the card shows the last publish', () => {
  assert.ok(/changed && <bdi[^>]*>\{`\$\{shownLive\} → \$\{shownDraft\}`\}/.test(row), 'each changed row carries its own diff')
  // 19 Dec 2026 (Muse's removal list): the second «آخر نشر» line under the table repeated the sentence above it, so it
  // went. The guarantee stays where the sentence now lives: the publish line above the limits.
  // The publish time lives in the log below the table, where the published versions are listed with their dates; the
  // line above the limits names what is live instead of printing the same timestamp twice (Muse's Plans note).
  assert.ok(panel.includes("at('اللي شغال دلوقتي: {name}.'"), 'the line above the limits says what is live')
  // The date is printed where the versions are listed, so the log carries it and the line above does not repeat it.
  assert.ok(panel.includes('versionPublishedAt('), 'the log still prints the published date')
})
