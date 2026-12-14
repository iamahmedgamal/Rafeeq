import { fileURLToPath as nativeFilePath } from 'node:url'
// 10 ديسمبر 2026: على WebView 91 (Chrome 91، أرضية minSdk 24) التطبيق طلع شاشة بيضا.
// السبب: utils/dailyCards.js كان بيعمل Intl.DateTimeFormat بـtimeZoneName:'longOffset' على مستوى الموديول،
// والخيار نزل في Chrome 95، فالموديول بيرمي RangeError وقت التحميل قبل أي رسم.
// الاختبار ده بيثبت تلات حاجات: الموديول بيتحمّل لو Intl رفض longOffset (وكمان shortOffset)،
// والـshims بتتحمّل قبل أي موديول تاني، والـAPIs الحديثة اللي بنستخدمها كلها مسنودة بـshim.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const Real = Intl.DateTimeFormat

function withIntlRefusing(names, fn) {
  const Patched = function (locale, options) {
    if (options && names.includes(options.timeZoneName)) {
      throw new RangeError('Value ' + options.timeZoneName + ' out of range for Intl.DateTimeFormat options property timeZoneName')
    }
    return new Real(locale, options)
  }
  Patched.prototype = Real.prototype
  Patched.supportedLocalesOf = Real.supportedLocalesOf
  Intl.DateTimeFormat = Patched
  return Promise.resolve(fn()).finally(() => { Intl.DateTimeFormat = Real })
}

test('dailyCards loads on a WebView that rejects longOffset', async () => {
  await withIntlRefusing(['longOffset'], async () => {
    const mod = await import('../src/utils/dailyCards.js?webview91=longOffset')
    assert.equal(typeof mod.cairoDay, 'function', 'the module loaded instead of throwing')
    assert.match(mod.cairoDay(Date.UTC(2026, 11, 10, 12)), /^2026-12-1[01]$/, 'and still names a Cairo day')
  })
})

test('dailyCards loads on Chrome 91, where shortOffset is unknown too', async () => {
  await withIntlRefusing(['longOffset', 'shortOffset'], async () => {
    const mod = await import('../src/utils/dailyCards.js?webview91=both')
    assert.equal(typeof mod.cairoDay, 'function', 'the module loaded with the short fallback')
    assert.match(mod.cairoDay(Date.UTC(2026, 11, 10, 12)), /^2026-12-1[01]$/)
  })
})

test('the compatibility shims are installed before anything else runs', () => {
  const main = read('src/main.jsx')
  const first = main.split('\n').filter(line => line.startsWith('import '))[0]
  assert.match(first, /\.\/utils\/webview91/, 'webview91 is the first import in main.jsx')
  const shim = read('src/utils/webview91.js')
  for (const api of ['Array.prototype', "'at'", "'hasOwn'", 'structuredClone', 'randomUUID', 'AbortSignal']) {
    assert.ok(shim.includes(api), 'the shim covers ' + api)
  }
})

test('no source builds a longOffset formatter outside the guarded helper', () => {
  const root = nativeFilePath(new URL('../src/', import.meta.url))
  const walk = dir => readdirSync(dir).flatMap(name => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
  const files = walk(root).filter(f => /\.(js|jsx)$/.test(f))
  const offenders = files
    .filter(f => !f.replaceAll('\\', '/').endsWith('/utils/dailyCards.js') && !f.replaceAll('\\', '/').endsWith('/utils/webview91.js'))
    .filter(f => /longOffset|shortOffset/.test(readFileSync(f, 'utf8')))
    .map(f => f.replace(root, 'src/'))
  assert.deepEqual(offenders, [], 'only utils/dailyCards.js asks for a numeric offset')
  assert.match(read('src/utils/dailyCards.js'), /function cairoFormatter/, 'and it builds the formatter through the guard')
})
