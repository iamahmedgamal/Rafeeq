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

test('digital.gov.eg is the portal, a directory is never the authority, and a body publishing off gov.eg is named by its own name', () => {
  const a = serviceOfficialLinks({ link: 'https://digital.gov.eg/categories/terms/x', extraSources: ['https://traffic.moi.gov.eg/Arabic/Pages/a.aspx'] })
  assert.equal(a.portal.label, 'بوابة مصر الرقمية'); assert.match(a.authority.label, /المرور/); assert.equal(a.other, null)
  // a directory entry is named as the directory, and the body that publishes the service still wins the authority line
  const p = serviceOfficialLinks({ link: 'https://psm.gov.eg/services/17', sourceUrl: 'https://cso.moi.gov.eg/questions' })
  assert.equal(p.directory.label, 'دليل الخدمات العامة'); assert.equal(hostOf(p.authority.url), 'cso.moi.gov.eg'); assert.match(p.authority.label, /الأحوال المدنية/)
  // a body publishing on its own site is named by its real name, never «الرسمي», and a stray gov.eg page does not displace it
  const b = serviceOfficialLinks({ link: 'https://www.smcegy.com/site/Services/Details.aspx?id=860', extraSources: ['https://banhahp.gov.eg/?page_id=1224'] })
  assert.equal(b.authority.official, false); assert.equal(hostOf(b.authority.url), 'smcegy.com'); assert.ok(!/الرسمي/.test(b.authority.label))
  assert.equal(hostOf(b.other.url), 'banhahp.gov.eg')
  // a bare domain root is not a page that explains a service, so it is not a link
  assert.equal(serviceOfficialLinks({ link: 'https://eservices.eehc.gov.eg/' }).authority, null)
  assert.equal(serviceOfficialLinks({ link: 'https://eservices.eehc.gov.eg/' }).other, null)
  assert.equal(serviceOfficialLinks({ link: 'http://insecure.gov.eg/x' }).authority, null)
  assert.equal(hostOf('https://www.nosi.gov.eg/a'), 'nosi.gov.eg'); assert.match(authorityName('foo.moi.gov.eg'), /moi\.gov\.eg|الداخلية/)
})

test('every service row shows a page that explains it or says there is none, and only .gov.eg hosts are called official', () => {
  const none = []
  for (const s of BUILTIN) {
    const l = serviceOfficialLinks(s)
    const shown = [l.authority, l.portal, l.other, l.directory].filter(Boolean)
    if (!shown.length) { none.push(s.id); continue }
    for (const link of shown) {
      const u = new URL(link.url)
      assert.ok(u.pathname.replace(/\/+$/, '') !== '' || u.search !== '', `${s.id}: ${link.url} is a bare root, not a page`)
    }
    if (l.authority) assert.equal(l.authority.official, /gov\.eg$/.test(hostOf(l.authority.url)), s.id)
    if (l.other && l.authority) assert.notEqual(hostOf(l.other.url), hostOf(l.authority.url), s.id)
  }
  // the one record whose only URLs are a bare root: it says there is no published page instead of linking a homepage
  assert.deepEqual(none, ['smart-electricity-meter'])
  const named = BUILTIN.map(s => ({ s, l: serviceOfficialLinks(s) })).filter(x => x.l.authority && x.l.authority.official === false)
  assert.deepEqual(named.map(x => x.s.id + '@' + hostOf(x.l.authority.url)).sort(),
    ['electricity-tariff@egyptera.org', 'marriage-health-cert@100millionseha.eg', 'state-treatment@smcegy.com', 'water-meter-install@gcww.com.eg'])
  for (const x of named) assert.ok(!/الرسمي/.test(x.l.authority.label), x.s.id)
})

test('banner is wired on the four public-info tabs, the service detail, transport prices and nearest office keeps source or says none', () => {
  const app = read('src/App.jsx')
  assert.match(app, /\['services','transit','schools','abroad'\]\.includes\(tab\)&&<IndependenceBanner/)
  assert.ok(app.indexOf("tab==='abroad'&&<Abroad") < app.indexOf("['services','transit','schools','abroad'].includes(tab)&&<IndependenceBanner"), 'tab note must come after the screen content, not before it')
  assert.match(app, /data-testid="service-official-links"/); assert.match(app, /service-authority-link/); assert.ok(!app.includes('الرابط الرسمي<ExternalLink'))
  const tp = read('src/components/TransportPrices.jsx')
  assert.match(tp, /<IndependenceBanner compact/); assert.match(tp, /obs\.enr\.gov\.eg/); assert.match(tp, /go-bus\.com/); assert.match(tp, /superjet\.com\.eg/)
  const no = read('src/components/NearestOffice.jsx')
  // 10 Dec (item 13): the office card carries no source link any more - the office sources live on the sources page.
  assert.ok(!/nearest-office-source/.test(no)); assert.ok(!/nearest-office-no-source/.test(no))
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
