import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const upsell = read('src/components/ProUpsell.jsx')

test('one shared entry point names the locked thing and opens the subscription dialog', () => {
  assert.match(upsell, /export function openProLocked\(label\)/)
  assert.match(upsell, /new CustomEvent\(UPSELL_EVENT, \{ detail: \{ label: String\(label \|\| ''\)\.trim\(\) \} \}\)/)
  assert.match(upsell, /setLabel\(event\?\.detail\?\.label \|\| ''\)/)
  assert.match(upsell, /data-pro-locked=\{label\}/)
  assert.match(upsell, /«\$\{label\}» ضمن رفيق برو/)
})

test('every locked control says «للبرو» and routes to the subscription dialog', () => {
  const places = {
    'src/components/CardsGallery.jsx': 'cards-style-label',
    'src/components/Expenses.jsx': 'تصدير المصروفات',
    'src/components/FamilyHousehold.jsx': 'مشاركة الأسرة',
    'src/components/Family.jsx': 'ملفات أسرة أكتر'
  }
  for (const [file, label] of Object.entries(places)) {
    const src = read(file)
    assert.match(src, /import \{[^}]*openProLocked[^}]*\} from '\.\/ProUpsell'/, `${file} imports openProLocked`)
    assert.ok(src.includes(label), `${file} names «${label}»`)
    assert.match(src, /openProLocked\(/, `${file} calls it`)
  }
})

test('a locked control is never a dead tap: no locked control stays hidden or disabled', () => {
  const expenses = read('src/components/Expenses.jsx')
  assert.equal(/\{isPro&&rows\.length>0&&<button type="button" onClick=\{exportCsv\}/.test(expenses), false)
  assert.match(expenses, /data-pro-locked="expenses-csv"[\s\S]{0,220}if\(!isPro\)\{openProLocked\(/)
  const family = read('src/components/Family.jsx')
  assert.match(family, /data-family-export-format=\{id\}[\s\S]{0,200}openProLocked\('تصدير بيانات الأسرة'\)/)
  const household = read('src/components/FamilyHousehold.jsx')
  assert.equal(household.includes('disabled={busy||!isPro}'), false)
  assert.match(household, /data-pro-locked="family-sharing"[\s\S]{0,220}if\(!isPro\)\{openProLocked\(/)
})

test('the dialog still carries the way to buy and the benefits', () => {
  assert.match(upsell, /proBenefits\(policy\)\.map/)
  assert.match(upsell, /requestOpenSubscription\(\)/)
})

test('the locked card-styles label comes from the text dictionary, not a hardcoded English branch', () => {
  const cards = read('src/components/CardsGallery.jsx')
  assert.match(cards, /openProLocked\(tx\('cards-style-label'\)\)/)
  assert.equal(/openProLocked\(en\?/.test(cards), false)
})

test('the family-sharing help text names the buttons that are actually on the screen', () => {
  const household = read('src/components/FamilyHousehold.jsx')
  assert.match(household, /إنشاء أسرة مشتركة/)
  assert.match(household, /1\. اضغط «إنشاء أسرة مشتركة»، وبعدها «إنشاء كود دعوة \(24 ساعة\)»/)
  assert.equal(/اضغط إنشاء كود دعوة وابعته/.test(household), false)
})
