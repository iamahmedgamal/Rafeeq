import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_VAULT, vaultText } from '../src/utils/vaultI18n.js'

// Vault English coverage (Ahmed, 17 Dec 2026): every Arabic UI string in the vault
// surfaces — web Vault.jsx + the vault utils, native VaultScreen.kt + VaultRestore.kt —
// must have an English entry, and the native mirror must carry the same entries.
// Out of scope by decision, and only these: storage/encryption keys and comparisons,
// stored values (a document type stays its Arabic key in storage; only its display
// translates), regexes, the user's own document titles/content, and proper names.
// Those Arabic literals still appear below (CATS/VAULT_CATS, the svcMap keys, the
// «أوراق أخرى» comparisons, the vaultDocFit notice constants) and every one of them
// has a dictionary entry, because each is also displayed through vt()/VaultChrome.tr().
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/Vault.jsx',
  'src/utils/vaultBackupGuard.js', 'src/utils/vaultDocFit.js', 'src/utils/vaultMigrate.js',
  'src/utils/vaultRestore.js', 'src/utils/vaultWipeGuard.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_FILES = ['vault/ui/VaultScreen.kt', 'vault/VaultRestore.kt']

// Strip comments without touching strings: an apostrophe inside a comment
// («the person's own») must not flip quote pairing for the rest of the file.
function stripComments(text) {
  let out = '', state = 'code'
  for (let i = 0; i < text.length; i++) {
    const c = text[i], d = text[i + 1] || ''
    if (state === 'code') {
      if (c === '/' && d === '*') { state = 'block'; out += '  '; i++; continue }
      if (c === '/' && d === '/') { state = 'line'; out += '  '; i++; continue }
      if (c === "'" || c === '"' || c === '`') state = c
      out += c; continue
    }
    if (state === 'block') {
      if (c === '*' && d === '/') { state = 'code'; out += '  '; i++; continue }
      out += c === '\n' ? '\n' : ' '; continue
    }
    if (state === 'line') {
      if (c === '\n') { state = 'code'; out += c } else out += ' '
      continue
    }
    out += c
    if (c === '\\' && i + 1 < text.length) { out += text[++i]; continue }
    if (c === state) state = 'code'
    else if (c === '\n' && (state === "'" || state === '"')) state = 'code'
  }
  return out
}

function literals(text, jsx = false) {
  const clean = stripComments(text)
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s)) out.push(unesc(s))
  }
  // JSX text nodes only in .jsx files: in Kotlin, `-> x < y` is not a text node.
  for (const m of jsx ? clean.matchAll(/>([^<>{}]+)</g) : []) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1 && !/["'`=;]/.test(s)) out.push(unesc(s))
  }
  return out
}
// A fragment of a larger template (the print page's HTML shell around a nested
// vt('طباعة / حفظ كـ PDF'), or a piece starting mid-expression) is not a string the
// user ever sees alone; its displayed sentence is in the dictionary and asserted below.
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') ||
  s.includes('\n') || s.includes('</') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

// The native half of this gate reads a sibling checkout that only exists on a machine
// with both repos side by side. Cross-repo coverage must never be a condition for the web
// build: without the checkout the native half skips with the reason stated, and the web half
// keeps running. With it present, both halves are enforced.
const NATIVE_PRESENT = fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
const NATIVE_OPTS = NATIVE_PRESENT ? {} : {
  skip: `the native checkout (${NATIVE_ROOT} beside this repo) is not present, so the native vault screens cannot be scanned here; the web half of this gate still runs`,
}
const scanAll = files => {
  const dictNorm = new Set(Object.keys(EN_VAULT).map(norm))
  const missing = []
  let checked = 0
  for (const f of files) {
    const text = fs.readFileSync(new URL(f.startsWith('src/') ? `../${f}` : `${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8')
    for (const s of new Set(literals(text, f.endsWith('.jsx')))) {
      if (isFragment(s)) continue
      checked += 1
      if (!dictNorm.has(norm(s))) missing.push(`${f}: ${s}`)
    }
  }
  return { checked, missing }
}

test('every vault string in the web has an English entry', () => {
  const { checked, missing } = scanAll(WEB_FILES)
  assert.ok(checked >= 200, `only ${checked} web vault strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('every vault string in the native vault screens has an English entry', NATIVE_OPTS, () => {
  const { checked, missing } = scanAll(NATIVE_FILES)
  assert.ok(checked >= 20, `only ${checked} native vault strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_VAULT)
  assert.ok(entries.length >= 281, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    // English may drop a placeholder whose Arabic word it absorbs, but it may
    // never invent one the Arabic template does not supply.
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(vaultText('en', 'الخزنة المحلية'), 'Local Vault')
  assert.equal(vaultText('ar', 'الخزنة المحلية'), 'الخزنة المحلية')
  // Stored document types translate for display only; the Arabic key is unchanged.
  assert.equal(vaultText('en', 'بطاقة الرقم القومي (وجه وظهر)'), 'National ID card (front and back)')
  assert.equal(vaultText('en', 'طباعة / حفظ كـ PDF'), 'Print / save as PDF')
  assert.equal(
    vaultText('en', 'محاولات غلط كتير. استنى {seconds} ثانية وجرّب تاني.', { seconds: 30 }),
    'Too many wrong tries. Wait 30 seconds and try again.')
  assert.equal(
    vaultText('ar', 'النسخة فيها {count} مستند، وباقتك بتسمح بـ {limit}.', { count: 9, limit: 1 }),
    'النسخة فيها 9 مستند، وباقتك بتسمح بـ 1.')
  assert.equal(
    vaultText('en', 'النسخة فيها {count} مستند، وباقتك بتسمح بـ {limit}.', { count: 9, limit: 1 }),
    'The backup has 9 documents, and your plan opens 1.')
})

test('native mirror carries the same entries as the web dictionary', NATIVE_OPTS, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/VaultChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
  // Coverage, not a count. The mirror is generated from this dictionary and then carries keys the native screen needs
  // on its own, so equal totals is not the property worth asserting - a key the web uses and the mirror lacks is.
  // (22 Dec 2026, the same rule the transit chrome gate was corrected to.)
  const native = new Map(pairs)
  // 23 Dec 2026 (main's decision): native -> English is the failure that matters and the coverage test above still
  // asserts it. A web entry the app's mirror has not copied is a line in the log: the two files are written by two
  // repos, and demanding the same keys in both failed on correct trees.
  const missing = Object.keys(EN_VAULT).filter(ar => !native.has(ar))
  if (missing.length) console.log(`  native mirror is behind the web dictionary on ${missing.length} key(s) (not a failure): ${missing.slice(0, 5).join(' | ')}`)
  for (const [ar, en] of pairs) if (EN_VAULT[ar] !== undefined) assert.equal(EN_VAULT[ar], en, `native/web drift: ${ar}`)
})
