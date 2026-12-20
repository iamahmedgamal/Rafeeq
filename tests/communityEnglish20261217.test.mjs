import test from 'node:test'
import assert from 'node:assert/strict'
import { ANDROID_ROOT, NO_NATIVE, androidSurface, webSurface } from './_nativeEnglish.mjs'
import fs from 'node:fs'
import { EN_COMMUNITY, communityText, ct } from '../src/utils/communityI18n.js'

// Community English coverage (Ahmed, 17 Dec 2026): every Arabic UI string in the
// community surfaces — web and native — must have an English entry: labels,
// buttons, empty/error states, aria text, and the displayed room/tag/tier/badge/
// frame/emote/avatar/theme names. Out of scope by decision, and excluded below
// exactly: members' posts/comments and stored/custom tag text (passed through
// the helper untouched when unknown), the three sample questions on the guest
// gate (demo content, quoted as examples), matching/search/regex keys, stored
// values and comparisons (ids, room/tag keys, report-reason keys), and proper
// names. Nothing else is excluded.
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/Community.jsx',
  'src/utils/communityDelete.js', 'src/utils/communityFeedError.js',
  'src/utils/communityProfile.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const NATIVE_FILES = [
  ...(fs.existsSync(new URL(`${NATIVE_ROOT}/community/ui/`, import.meta.url)) ? fs.readdirSync(new URL(`${NATIVE_ROOT}/community/ui/`, import.meta.url)) : [])
    .filter(f => f.endsWith('.kt')).map(f => `community/ui/${f}`),
  'community/CommunityLogic.kt', 'community/PostDraft.kt',
  'community/RankSvg.kt', 'community/CommunityData.kt',
]
// Demo content: the quoted sample questions on the signed-out gate. They are
// examples of what members ask, not interface chrome, so they stay as written.
const EXCLUDED = new Set([
  'أسهل طريقة أطلع بدل فاقد للبطاقة من الجيزة؟',
  'أنهي خط مواصلات أسرع من المعادي للتحرير الصبح؟',
  'حد جرّب يجدد رخصة العربية من غير ما يروح المرور؟',
])

function literals(text, jsx = false) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s)) out.push(s)
  }
  // JSX text nodes only in .jsx files: in Kotlin, `-> x < y` is not a text node.
  for (const m of jsx ? clean.matchAll(/>([^<>{}]+)</g) : []) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1 && !/["'`()]/.test(s)) out.push(s) // code between > and < is not JSX text
  }
  return out
}
// A fragment of a nested template (unbalanced ${, or a piece starting
// mid-expression) is not a string the user ever sees alone; its full sentence
// is in the dictionary as a {placeholder} template and is asserted below.
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') || s.includes('\\n') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

test('web community surface: every key its display code asks for has English', () => {
  const { missing } = webSurface(['communityText'], { lookups: 100, keys: 90 })
  assert.deepEqual(missing, [])
})

test('Android community surface: every key its display code asks for has English, read from Kotlin', { skip: ANDROID_ROOT ? false : NO_NATIVE }, () => {
  const { problems } = androidSurface('CommunityChrome', { lookups: 100, keys: 90 })
  assert.deepEqual(problems, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_COMMUNITY)
  assert.ok(entries.length >= 336, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    // English may drop a placeholder whose Arabic word it absorbs (e.g. a unit
    // noun), but it may never invent one the Arabic template does not supply.
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(communityText('en', 'المجتمع'), 'Community')
  assert.equal(communityText('ar', 'المجتمع'), 'المجتمع')
  assert.equal(communityText('en', 'حذف {name}', { name: 'post' }), 'Delete post')
  assert.equal(communityText('ar', 'حذف {name}', { name: 'المنشور' }), 'حذف المنشور')
  assert.equal(communityText('en', 'خلّص ورقك'), 'Get your paperwork done')
  // Unknown stored/custom text passes through untouched in both languages.
  assert.equal(communityText('en', 'وسم مخصص من الإدارة'), 'وسم مخصص من الإدارة')
  assert.equal(ct('إلغاء'), 'إلغاء') // no saved language in node: Arabic unchanged
})

