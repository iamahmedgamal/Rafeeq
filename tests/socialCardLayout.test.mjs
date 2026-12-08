import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/utils/familyCard.js', import.meta.url), 'utf8')
const cta = src.slice(src.indexOf('Bottom Gold Call-to-Action Bar'), src.indexOf('export function generateDhikrCardPng'))

test('the call-to-action sentence and the link sit on separate lines inside the bar', () => {
  const sentence = cta.match(/fillText\('حمّل تطبيق رفيق أو افتحه الآن مجاناً:', w - 186, (\d+)\)/)
  const link = cta.match(/fillText\(RAFEEQ_OFFICIAL_URL, 108, (\d+)\)/)
  assert.ok(sentence && link, 'both are drawn')
  assert.ok(Number(link[1]) - Number(sentence[1]) >= 36, 'the baselines are far enough apart not to overlap')
  assert.ok(Number(sentence[1]) > 910 && Number(link[1]) < 1014, 'both stay inside the 910..1014 bar')
  assert.ok(!/800 28px/.test(cta), 'the oversized font that caused the collision is gone')
})

test('title and paragraph stay one block, with the spare room split above and below it', () => {
  assert.ok(/const blockHeight = \(titleLines\.length - 1\) \* TITLE_STEP \+ DIVIDER_GAP/.test(src), 'the block height is computed before drawing')
  assert.ok(/let ty = contentTop \+ Math\.max\(0, \(contentBottom - contentTop - blockHeight\) \/ 2\)/.test(src), 'the block is centred in the content area')
  assert.ok(!/bodyTop/.test(src), 'the paragraph is no longer positioned on its own')
  const order = src.indexOf('titleLines.forEach'), divider = src.indexOf('fillRect(w - 320'), body = src.indexOf('bodyLines.forEach')
  assert.ok(order < divider && divider < body, 'title, divider, then paragraph, in that order and with no gap opened between them')
})
