import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EN_HOME_PROFILE, homeProfileText } from '../src/utils/homeProfileI18n.js'

const ARABIC = /[\u0600-\u06FF]/

test('home+profile dictionary complete and clean', () => {
  // 701 -> 738: the 21 Dec English pass translated 37 more home/profile strings (App.jsx, Goals.jsx, the report
  // card). The pin moves with the work, so a later silent shrink is still red.
  // Three new home controls: explicit reorder entry, selection and destination guidance.
  assert.equal(Object.keys(EN_HOME_PROFILE).length, 741)
  assert.equal(homeProfileText('en', 'رتّب'), 'Reorder')
  assert.equal(homeProfileText('en', 'اختار قسم، وبعدها اضغط على مكانه الجديد. أو اضغط مطوّل واسحبه.'), 'Tap a section, then its new position. You can also hold and drag.')
  assert.equal(homeProfileText('en', 'اضغط على المكان الجديد، أو على نفس القسم عشان تلغي.'), 'Tap the new position, or tap the same section to cancel.')
  for (const [ar, en] of Object.entries(EN_HOME_PROFILE)) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    assert.ok(en.trim(), `empty English for: ${ar}`)
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g)) assert.ok(arPh.has(m[1]), `invented placeholder ${m[0]}: ${ar}`)
  }
  assert.ok(!Object.keys(EN_HOME_PROFILE).some(k => k.includes('ورعاية الأسرة')))
  assert.ok(!Object.values(EN_HOME_PROFILE).some(v => v.includes('family care')))
})

test('homeProfileText follows language and fills templates', () => {
  assert.equal(homeProfileText('en', 'الرئيسية'), 'Home')
  assert.equal(homeProfileText('ar', 'الرئيسية'), 'الرئيسية')
  assert.equal(homeProfileText('en', 'صفحة {page}', { page: 12 }), 'Page 12')
})

test('no unwrapped Arabic display literal in home/profile scope', () => {
  const app = readFileSync('src/App.jsx', 'utf8').split('\n')
  const start = app.findIndex(l => l.startsWith('function Profile('))
  const end = app.findIndex((l, i) => i > start && /^(function|export function)/.test(l))
  const scopes = {
    HomeHub: readFileSync('src/components/HomeHub.jsx', 'utf8'),
    AppProfile: app.slice(start, end).join('\n'),
  }
  // Logic comparisons against stored Arabic values, never display text.
  const allow = new Set(['موقعك الحالي', 'جمعة'])
  const bad = []
  for (const [name, raw] of Object.entries(scopes)) {
    const text = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const m of text.matchAll(/"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|`((?:\\.|[^`\\])*)`/g)) {
      const s = m[1] ?? m[2] ?? m[3]
      if (!ARABIC.test(s) || allow.has(s)) continue
      const before = text.slice(Math.max(0, m.index - 30), m.index)
      if (/homeProfileText\(lang,\s*$/.test(before)) continue
      if (/(===|!==|==|!=|\.includes\(|\.startsWith\(|\.endsWith\()\s*$/.test(before)) continue
      bad.push(`${name}: ${s.slice(0, 60)}`)
    }
    for (const m of text.matchAll(/>([^<>{}]*[\u0600-\u06FF][^<>{}]*)</g)) {
      if (m[1].trim()) bad.push(`${name} JSX text: ${m[1].trim().slice(0, 60)}`)
    }
  }
  assert.deepEqual(bad, [])
})
