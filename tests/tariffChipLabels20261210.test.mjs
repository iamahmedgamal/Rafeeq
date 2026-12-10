// أحمد، 10 ديسمبر: «تجديد رخصة السيارة» ← «النوع والسعر» كان فيه سبع صفوف كلهم «رخصة ملاكي» بأسعار
// مختلفة (225 / 255 / 290 / 523.6 / 673.79 وجوج بلا تعريفة)، ومفيش حاجة تفرّق بينهم. البيانات كانت
// سليمة: كل صف بيقول سعته أو موديله. الشيبس هو اللي كان بيقصّ الاسم لأول كلمتين، فسبع صفوف بقوا كلمة
// واحدة. الشيبس بقى بيطبع الاسم كامل، والشكل الرقمي بقى واحد.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')
const { formatAmountText } = await import('../src/utils/fees.js')
const { BUILTIN } = await import('../src/data/services.js')

test('the tariff chip prints the whole label, not its first two words', () => {
  const app = read('src/App.jsx')
  assert.ok(!app.includes("w[0]+' '+w[1]"), 'the chip still cuts the label to two words')
  assert.match(app, /const two=String\(o\.label\|\|''\)\.trim\(\)/, 'the chip takes the label as it is')
  assert.match(app, /min-w-0 break-words font-extrabold\">\{two\}/, 'a long condition wraps inside the chip instead of running off the row')
})

test('one amount shape on screen: no trailing zeros, and no rounding of a published price', () => {
  assert.equal(formatAmountText('225 جنيهًا'), '225 جنيهًا')
  assert.equal(formatAmountText('523.6 جنيهًا'), '523.6 جنيهًا')
  assert.equal(formatAmountText('673.79 جنيهًا'), '673.79 جنيهًا')
  // A published price is never rounded: 22.75 for a litre of 80-octane and 2.74 for a kilowatt stay as printed.
  assert.equal(formatAmountText('22.75 جنيهًا'), '22.75 جنيهًا')
  assert.equal(formatAmountText('2.74 جنيه/ك.و.س'), '2.74 جنيه/ك.و.س')
  assert.equal(formatAmountText('1.40 جنيه للمتر'), '1.4 جنيه للمتر')
  assert.equal(formatAmountText('50.00 جنيه'), '50 جنيه')
  assert.equal(formatAmountText('150–250 جنيه'), '150–250 جنيه')
  assert.equal(formatAmountText(''), '')
})

test('no service lists two fee rows with the same name and different prices', () => {
  const bad = []
  for (const s of BUILTIN) {
    const byLabel = new Map()
    for (const f of s.fees || []) {
      const key = String(f.label || '').trim()
      if (!key) continue
      if (!byLabel.has(key)) byLabel.set(key, new Set())
      byLabel.get(key).add(String(f.price ?? '').trim())
    }
    for (const [label, prices] of byLabel) if (prices.size > 1) bad.push(`${s.id}: ${label} → ${[...prices].join(' / ')}`)
  }
  assert.deepEqual(bad, [], 'a screen offers two rows with one name and two prices')
})

test('the private-car licence rows each name their engine size, and the model year where it decides', () => {
  const svc = BUILTIN.find(s => (s.fees || []).some(f => /رخصة ملاكي/.test(f.label || '')))
  assert.ok(svc, 'the licence service is still there')
  const rows = svc.fees.filter(f => /رخصة ملاكي/.test(f.label || ''))
  assert.equal(rows.length, 7, 'seven tariff rows, as the official page lists them')
  const labels = rows.map(r => r.label)
  assert.equal(new Set(labels).size, labels.length, 'two rows carry the same name')
  for (const r of rows) assert.match(r.label, /سم³/, `this row does not say its engine size: ${r.label}`)
  assert.ok(rows.some(r => /موديل قبل 1979/.test(r.label)) && rows.some(r => /موديل من 1980/.test(r.label)), 'the two 2501–3000 rows are told apart by model year')
})

test('the birth certificate and marriage document rows are distinguishable too', () => {
  for (const id of ['birth-cert', 'marriage-contract']) {
    const svc = BUILTIN.find(s => s.id === id)
    if (!svc) continue
    const labels = (svc.fees || []).map(f => String(f.label || '').trim()).filter(Boolean)
    assert.equal(new Set(labels).size, labels.length, `${id} repeats a fee name`)
  }
})

test('the insurance limits name which number is the wage and which is the pension', () => {
  const svc = BUILTIN.find(s => s.id === 'social-insurance-limits')
  assert.ok(svc, 'the insurance limits screen is still there')
  const labels = (svc.fees || []).map(f => String(f.label || '').trim())
  assert.equal(labels.length, 4, 'four limits')
  assert.equal(new Set(labels).size, 4, 'two rows carry the same name, so the reader cannot tell them apart')
  assert.equal(labels.filter(l => /أجر الاشتراك/.test(l)).length, 2, 'both wage rows say أجر الاشتراك')
  assert.equal(labels.filter(l => /المعاش/.test(l)).length, 2, 'both pension rows say المعاش')
  for (const l of labels) assert.ok(!/^الحد (الأدنى|الأقصى)$/.test(l), `a bare «${l}» says nothing`)
})

test('a label is never cut: the insurance rows keep «من يناير 2026» and «لمن أحيل للتقاعد»', () => {
  const src = read('src/utils/serviceTemplate.js')
  assert.ok(!/slice\(0, 43\)/.test(src), 'shortSpeedLabel still cuts a label at 44 characters')
  assert.ok(!/length > 44/.test(src), 'the 44-character rule is still there')
  assert.match(src, /return t\n/, 'the label comes back whole')
})

test('the pro badge in the app bar wears the accent too, not brass', () => {
  const app = read('src/App.jsx')
  const at = app.indexOf("data-pro-badge=\"appbar\"")
  assert.ok(at > 0, 'the app-bar badge is marked')
  const tag = app.slice(at - 120, at + 160)
  assert.ok(!/brass/.test(tag), 'the app-bar badge still prints brass: ' + tag.slice(0, 160))
  assert.match(tag, /text-mint/, 'the app-bar badge takes the accent green')
})
