import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { serviceOfficialLinks, hostOf, authorityName } from '../src/utils/officialLinks.js'
import { INDEPENDENCE_TEXT_AR, INDEPENDENCE_TEXT_EN } from '../src/utils/independenceText.js'
const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8')

test('banner says independent and not a government body, in both languages, and claims nothing official', () => {
  assert.match(INDEPENDENCE_TEXT_AR, /مستقل/); assert.match(INDEPENDENCE_TEXT_AR, /غير حكومي/); assert.match(INDEPENDENCE_TEXT_AR, /لا يمثل أي جهة رسمية/)
  assert.match(INDEPENDENCE_TEXT_EN, /independent/i); assert.match(INDEPENDENCE_TEXT_EN, /not a government service/i)
  assert.ok(!/[٠-٩]/.test(INDEPENDENCE_TEXT_AR))
})

test('digital.gov.eg is labelled as the portal, a .gov.eg authority page is labelled with its authority, other hosts never read as official', () => {
  const a = serviceOfficialLinks({ link: 'https://digital.gov.eg/categories/terms/x', extraSources: ['https://traffic.moi.gov.eg/Arabic/Pages/a.aspx'] })
  assert.equal(a.portal.label, 'بوابة مصر الرقمية'); assert.match(a.authority.label, /المرور/); assert.equal(a.other, null)
  const b = serviceOfficialLinks({ link: 'https://www.smcegy.com/site/Services/Details.aspx?id=860' })
  assert.equal(b.authority, null); assert.equal(b.portal, null); assert.ok(b.other && !/الرسمي/.test(b.other.label))
  assert.equal(serviceOfficialLinks({ link: 'http://insecure.gov.eg/x' }).authority, null)
  assert.equal(hostOf('https://www.nosi.gov.eg/a'), 'nosi.gov.eg'); assert.match(authorityName('foo.moi.gov.eg'), /moi\.gov\.eg|الداخلية/)
})

test('every service row has at least one visible link, and only .gov.eg hosts are called official', () => {
  for (const s of BUILTIN) {
    const l = serviceOfficialLinks(s)
    assert.ok(l.portal || l.authority || l.other, s.id)
    if (l.authority) assert.match(hostOf(l.authority.url), /gov\.eg$/, s.id)
    if (l.other) assert.ok(!/gov\.eg$/.test(hostOf(l.other.url)), s.id)
  }
  const nonGov = BUILTIN.filter(s => { const l = serviceOfficialLinks(s); return l.other })
  assert.deepEqual(nonGov.map(s => s.id).sort(), ['electricity-tariff', 'marriage-health-cert', 'water-meter-install'])
})

test('banner is wired on the four public-info tabs, the service detail, transport prices and nearest office keeps source or says none', () => {
  const app = read('src/App.jsx')
  assert.match(app, /\['services','transit','schools','abroad'\]\.includes\(tab\)&&<IndependenceBanner/)
  assert.ok(app.indexOf("tab==='abroad'&&<Abroad") < app.indexOf("['services','transit','schools','abroad'].includes(tab)&&<IndependenceBanner"), 'tab note must come after the screen content, not before it')
  assert.match(app, /data-testid="service-official-links"/); assert.match(app, /service-authority-link/); assert.ok(!app.includes('الرابط الرسمي<ExternalLink'))
  const tp = read('src/components/TransportPrices.jsx')
  assert.match(tp, /<IndependenceBanner compact/); assert.match(tp, /obs\.enr\.gov\.eg/); assert.match(tp, /go-bus\.com/); assert.match(tp, /superjet\.com\.eg/)
  const no = read('src/components/NearestOffice.jsx')
  assert.match(no, /nearest-office-source/); assert.match(no, /nearest-office-no-source/)
})

test('the note is small and calm: footnote style, no amber box, no large bold text, and the neutral labels replaced the government wording', () => {
  const b = read('src/components/IndependenceBanner.jsx')
  assert.ok(!/amber|font-bold text-sm|text-sm font-bold/.test(b))
  assert.match(b, /text-xs/)
  assert.ok(!read('src/components/SectionTutorial.jsx').includes('دليل المصالح الحكومية'))
  assert.ok(!read('src/components/NearestOffice.jsx').includes('مكتب حكومي'))
  const sd = read('src/App.jsx')
  assert.ok(sd.indexOf('data-testid="service-official-links"') > sd.indexOf('service-options-unknown'), 'service page note sits after the service content')
})
