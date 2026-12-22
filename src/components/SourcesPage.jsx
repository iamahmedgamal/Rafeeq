import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { BUILTIN } from '../data/services.js'
import MAP from '../data/serviceSourceMap.js'
import { arDate } from '../utils/dateFormat.js'
import { hostOf, catalogueName } from '../utils/officialLinks.js'
import { feeSourceHref, feeStateOf } from '../utils/feeState.js'
import PRICES from '../data/transportPrices.index.json'
import TRIP_PRICES from '../data/intercityTripPrices.json'
import { abroadSourceRows } from '../utils/abroadSourceList.js'
import { LOCAL_GOLD_SOURCE } from '../utils/localGoldPreparation.js'
import { FX_SOURCE_URLS } from '../utils/fxSnapshot.js'
import { usePublishedSources } from '../utils/publishedAreas'
import { TRANSFER_TIPS } from '../data/transferTips'
import { loadProductSourceRows } from '../utils/productSourceList.js'
import { transitSourceRows, ctaBusLines } from '../utils/transitSourceList.js'
import { GOVERNORATE_TARIFFS } from '../data/governorateTariffs.js'
import { NEW_VISA_RECORDS } from '../data/visaGuidesNov30.js'
import { SCHOOLS } from '../data/schools.js'
import { OFFICIAL_INSURANCE_OFFICES, OFFICIAL_TRAFFIC_UNITS, OFFICIAL_COURTS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES } from '../data/officialOfficePlaces.js'
import { fixHamza } from '../utils/arabicHamza'
import { UI_TEXT } from '../utils/uiText'

// 21 Dec 2026 (Ahmed): every number in the app has a source the reader can reach, so no screen has to print the link
// beside the row. The gold card reads its quotes from one feed; that feed belongs here with the rest. Its values are
// dealer quotes read when the card opens, so there is no fixed read day to print, and the row says so instead of
// inventing one.
const GOLD_ROWS = [{
  id: 'gold-daleelak',
  covers: 'أسعار الذهب: عيار 24 و21 و18 والجنيه الذهب — عروض تجار، مش سعر عالمي',
  coversEn: 'Gold: 24, 21 and 18 karat and the gold pound - dealer quotes, not a world price',
  url: LOCAL_GOLD_SOURCE,
  read: 'بتتقرأ لحظة فتح الشاشة، مفيش تاريخ قراءة ثابت',
  readEn: 'read when the card opens, so it carries no fixed read day',
}]

// The exchange card prints a rate, its reading time and the host it came from; the link to that feed belongs here for
// the same reason the gold one does. Two feeds can answer - a stored snapshot names which - so both are listed and the
// row says which one the card is showing.
const FX_ROWS = [
  {
    id: 'fx-exchangerate',
    covers: 'أسعار الصرف مقابل الجنيه — الأسعار المعلنة المتأخرة، مش سعر تنفيذ',
    coversEn: 'Exchange rates against the pound - delayed indicative quotes, not a dealing price',
    url: FX_SOURCE_URLS.exchangerate,
    read: 'بتتقرأ كل ساعة، والكارت بيكتب وقت آخر فحص',
    readEn: 'read every hour, and the card prints the time of the last check',
  },
  {
    id: 'fx-geneh',
    covers: 'أسعار الصرف مقابل الجنيه — مصدر بديل بيتقرا لو الأول مش متاح',
    coversEn: 'Exchange rates against the pound - the alternate feed the card reads when the first is unavailable',
    url: FX_SOURCE_URLS.geneh,
    read: 'بتتقرأ كل ساعة، والكارت بيكتب وقت آخر فحص',
    readEn: 'read every hour, and the card prints the time of the last check',
  },
]

// Every source the app holds, in one place. The service screens show the papers, the fees and one link to the
// authority; where each number and each line came from lives here, so a citation is never printed twice and a
// missing one is visible as missing instead of being filled with something plausible.
const SERVICES = (MAP && MAP.services) || {}
// 10 Dec, Ahmed (item 13): the office card carried its own «المصدر» link, which is the one thing his rule keeps off
// every row. The links moved here instead: one row per site the office addresses and coordinates were read from,
// with how many offices that site covers. Built once at module load from the same two lists the offices screen reads.
// The directory is 1.6 MB of records, and this page is the only screen that needs every row's sources at once, so
// it is fetched when the page opens instead of riding in the app bundle.
function officeSourceRows(directory) {
  const official = [].concat(OFFICIAL_INSURANCE_OFFICES, OFFICIAL_TRAFFIC_UNITS, OFFICIAL_COURTS, OFFICIAL_RTA_OFFICES, OFFICIAL_WATER_OFFICES)
  const byHost = new Map()
  const add = (url, officeId) => {
    if (!/^https:\/\//i.test(String(url || ''))) return
    const host = hostOf(url)
    if (!host) return
    const row = byHost.get(host) || { host, url, pages: new Set(), offices: new Set() }
    row.pages.add(String(url))
    if (officeId) row.offices.add(officeId)
    byHost.set(host, row)
  }
  for (const o of official) add(o.sourceUrl || o.coordinateSourceUrl, o.id)
  const list = Array.isArray(directory) ? directory : []
  for (const o of list) for (const src of (o.sources || [])) add(src.url, o.id)
  const hosts = [...byHost.values()].sort((a, b) => b.offices.size - a.offices.size)
  const total = official.length + list.length
  return { hosts, pages: hosts.reduce((n, h) => n + h.pages.size, 0), offices: hosts.reduce((n, h) => n + h.offices.size, 0), missing: total - hosts.reduce((n, h) => n + h.offices.size, 0) }
}
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''))
// The visa records say what each source is, not when it was read: the reading is one act with one date, so the date
// sits on the group and each source keeps the kind the record gave it. A kind the page does not know prints nothing
// rather than a label nobody recorded.
const SOURCE_KINDS = { official: { ar: 'مصدر رسمي', en: 'official source' }, secondary: { ar: 'مصدر ثانوي', en: 'secondary source' }, news: { ar: 'خبر', en: 'news item' } }
// The part of a link that tells two pages on the same host apart. Empty for a bare domain, and it never replaces the
// host: the row still names the site first.
const urlTail = url => {
  try {
    const u = new URL(url)
    // The query is part of the address: two pages on one host and one path can still be different pages, and the
    // embassy cross-checks differ only in their EmID. The tail keeps the end of the address, where the id sits.
    const full = decodeURIComponent(u.pathname).replace(/^\/+|\/+$/g, '') + (u.search || '')
    if (!full) return ''
    return full.length > 34 ? '…' + full.slice(-33) : full
  } catch { return '' }
}

// «5 و6 ديسمبر 2026»: days in one month share the month and year once; days across months keep their own.
const joinDays = (days, lang = 'ar') => {
  // arDate answers with the value it was given when it cannot read it, so a row whose date is missing, numeric or a
  // Firestore Timestamp arrived here as something that is not a string: `tail` threw on null and `match` threw on a
  // number, and one bad date in the transit or product data took the whole sources screen to the error boundary.
  // Only the strings are dates; the rest are dropped, and a day list of nothing prints nothing.
  const parts = days.map(d => arDate(d, lang)).filter(p => typeof p === 'string' && p.trim())
  const tail = p => p.replace(/^\d+\s*/, '')
  const lead = p => (p.match(/^\d+/) || [p])[0]
  const last = parts[parts.length - 1]
  const said = parts.map((p, i) => (i < parts.length - 1 && tail(p) === tail(last) ? lead(p) : p))
  // The joiner is the reader's, not the data's: an English screen was printing «5 و6 December 2026», the Arabic و inside
  // an English sentence. Arabic joins with و, English with commas and a final «and» (22 Dec 2026).
  if (lang !== 'en') return said.join(' و')
  if (said.length <= 1) return said.join('')
  if (said.length === 2) return said[0] + ' and ' + said[1]
  return said.slice(0, -1).join(', ') + ' and ' + said[said.length - 1]
}

function feeSources(service) {
  const out = []
  const take = list => {
    for (const f of Array.isArray(list) ? list : []) {
      const url = feeSourceHref(f) || ''
      const date = isDate(f.sourceDate) ? f.sourceDate : ''
      const state = feeStateOf(f)
      if (url || date || state) out.push({ label: String(f.label || ''), url, date, state })
    }
  }
  take(service.fees)
  for (const v of Array.isArray(service.variants) ? service.variants : []) take(v.fees)
  // One page, one sentence about that page: when several fees were read off the same undated page, the
  // explanation is printed against the first of them instead of repeating under every fee.
  const said = new Set()
  for (const fee of out) {
    if (!fee.state) continue
    const key = [fee.url || '', fee.state.badge, fee.state.line].join('|')
    if (said.has(key)) fee.state = null
    else said.add(key)
  }
  return out
}

export default function SourcesPage({ lang = 'ar' }) {
  const [query, setQuery] = useState('')
  const en = lang === 'en'
  const [officeDirectory, setOfficeDirectory] = useState(null)
  useEffect(() => {
    let live = true
    import('../data/officesDirectory.js')
      .then(m => { if (live) setOfficeDirectory(m.OFFICES_DIRECTORY) })
      .catch(() => { if (live) setOfficeDirectory([]) })
    return () => { live = false }
  }, [])
  const OFFICE_SOURCE_ROWS = useMemo(() => officeSourceRows(officeDirectory), [officeDirectory])
  const rows = useMemo(() => BUILTIN.map(service => {
    const entry = SERVICES[service.id] || {}
    // A page the map marks noPage was checked and does not back the service - a «قريباً» page is not a source,
    // so it is named in the note and never offered as a link.
    const page = !service.noPage && entry.page && /^https:\/\//.test(String(entry.page.url || '')) ? entry.page : null
    // A page the flag rules out is still a page somebody read on a day: hiding it left the note quoting a read date
    // for a page the row never showed, and the absence sentence then read as "no source at all" while the fees
    // under it each carried their own page. It is named as what it is instead of disappearing.
    const readPage = !page && entry.page && /^https:\/\//.test(String(entry.page.url || '')) ? entry.page : null
    const lines = (Array.isArray(entry.kept) ? entry.kept : []).map(k => ({ text: String(k.text || ''), sources: Array.isArray(k.sources) ? k.sources : [] }))
    const fees = feeSources(service)
    return {
      id: service.id,
      name: service.name,
      page,
      readPage,
      lines,
      fees,
      // Whether the row shows a source of its own somewhere below: a missing service page must not be printed as
      // "this service has no source" when a fee or a document line right under it names its page.
      sourced: lines.some(l => l.sources.length > 0) || fees.some(f => f.url),
      note: String(service.noPage ? (service.noPageNote || entry.screenKept || '') : (service.sourceNote || entry.screenKept || '')),
      manual: service.contentEdit && service.contentEdit.verification === 'unconfirmed'
        ? { url: /^https:\/\//.test(String(service.contentEdit.sourceUrl || '')) ? service.contentEdit.sourceUrl : '', note: String(service.contentEdit.source || ''), date: isDate(String(service.contentEdit.recordedAt || '').slice(0, 10)) ? String(service.contentEdit.recordedAt).slice(0, 10) : '' }
        : null,
      hosts: [page && hostOf(page.url), ...(Array.isArray(service.extraSources) ? service.extraSources.map(hostOf) : [])].filter(Boolean),
      // 9 Dec, Ahmed: the page said «كل سطر معاه تاريخ قراءة صفحته» and the collapsed rows showed a service and a
      // host only, so the date lived one tap deeper than the sentence promised. The row now carries it.
      read: page && isDate(page.readDate) ? page.readDate : ''
    }
  }), [])
  const term = query.trim().toLowerCase()
  const shown = term ? rows.filter(row => {
    const hay = [row.name, row.page ? hostOf(row.page.url) : '', ...row.hosts, ...row.lines.map(l => l.text), ...row.fees.map(f => f.label + ' ' + f.url), row.note].join(' ').toLowerCase()
    return hay.includes(term)
  }) : rows
  // A page on the portal or the service-centre directory is not the body's own page, so it is counted apart
  // and named for what it is on its row, the same way the service screen names it.
  // Every group keeps the date its record was read, and a group with no date says so: the page never lends a source
  // a day it does not have.
  const visaGroups = useMemo(() => (Array.isArray(NEW_VISA_RECORDS) ? NEW_VISA_RECORDS : []).map(rec => ({
    id: String(rec.id || ''),
    name: String(rec.country || rec.countryEn || rec.id || ''),
    read: isDate(rec.readAt) ? String(rec.readAt) : '',
    // One page listed twice is one source, the same way the services list folds a page reached from two places into
    // one row. A page whose host repeats keeps enough of its path that two rows never look identical.
    sources: (Array.isArray(rec.sources) ? rec.sources : []).reduce((out, src) => {
      const url = /^https:\/\//.test(String(src.url || '')) ? String(src.url) : ''
      const kind = SOURCE_KINDS[src.kind] ? src.kind : ''
      const seen = out.find(row => url && row.url === url)
      if (seen) { if (!seen.kind && kind) seen.kind = kind; return out }
      out.push({ url, kind, tail: url ? urlTail(url) : '' })
      return out
    }, [])
  })), [])
  const visaShown = term ? visaGroups.filter(group => {
    const hay = [group.name, ...group.sources.map(src => hostOf(src.url) + ' ' + (SOURCE_KINDS[src.kind] ? SOURCE_KINDS[src.kind].ar : ''))].join(' ').toLowerCase()
    return hay.includes(term)
  }) : visaGroups
  // One date for the whole section: the latest day any visa record was read. A record with no date adds nothing, and
  // no date at all prints no line, so the page never shows a day the data does not hold.
  const visaUpdated = visaGroups.reduce((latest, group) => (group.read && group.read > latest ? group.read : latest), '')
  // Schools: the built-in directory only. Each school keeps its own page when the record has one; a school with no page
  // of its own says the directory is all it rests on, and a school with no date says so. Nothing is filled in.
  const schoolRows = useMemo(() => (Array.isArray(SCHOOLS) ? SCHOOLS : []).map(sc => {
    const own = /^https:\/\//.test(String(sc.sourceUrl || '')) ? String(sc.sourceUrl) : ''
    const dir = /^https:\/\//.test(String(sc.url || '')) ? String(sc.url) : ''
    return { id: String(sc.id || sc.name), name: String(sc.name || ''), area: String(sc.area || ''), url: own || dir, own: !!own, read: isDate(sc.checkedAt) ? String(sc.checkedAt) : '' }
  }), [])
  const schoolShown = term ? schoolRows.filter(r => [r.name, r.area, r.url ? hostOf(r.url) : ''].join(' ').toLowerCase().includes(term)) : schoolRows
  // Products and brands load when the group is opened: the sets are large and nothing else on the page needs them.
  const [prod, setProd] = useState(null)
  const [prodErr, setProdErr] = useState(false)
  // A failed read used to latch: `prodErr` stayed true, so closing and reopening the group did nothing and the only
  // way back was reloading the page. Reopening is the retry.
  const openProducts = e => {
    if (!e.target.open || prod) return
    if (prodErr) setProdErr(false)
    loadProductSourceRows(() => import('../data/productsOpenFoodFacts.json')).then(setProd).catch(() => setProdErr(true))
  }
  const matchRow = r => !term || [r.name, r.url ? hostOf(r.url) : ''].join(' ').toLowerCase().includes(term)
  const prodProducts = prod ? prod.products.filter(matchRow) : []
  const prodBrands = prod ? prod.brands.filter(matchRow) : []
  const cta = useMemo(() => ctaBusLines(), [])
  const ctaShown = term ? cta.lines.filter(l => [l.no, l.from, l.to].join(' ').toLowerCase().includes(term)) : cta.lines
  // 21 Dec 2026 (Ahmed): the official-portals screen is a list of sources, and this page is the list of sources - two
  // places for one thing is the defect we are removing. Its rows are drawn here, so the screen stops linking each row.
  const officialPortals = usePublishedSources()
  // 21 Dec 2026 (Ahmed): the tips screen cited each tip's pages beside the tip. The citation belongs here with every
  // other one - the transit screen keeps its one «المصادر» control - so the pages are listed per journey instead.
  const tipRows = useMemo(() => TRANSFER_TIPS.map(t => ({
    id: t.id,
    covers: `${t.from} ← ${t.to}`,
    pages: (t.evidence || []).filter(e => /^https:\/\//.test(e.url)),
    read: t.checkedAt,
  })), [])
  const tipShown = term ? tipRows.filter(r => [r.covers, ...r.pages.map(p => hostOf(p.url))].join(' ').toLowerCase().includes(term)) : tipRows
  const abroadRows = useMemo(() => abroadSourceRows(), [])
  const abroadShown = term ? abroadRows.filter(r => [r.covers, r.text, r.url ? hostOf(r.url) : '', r.check ? r.check.supported : ''].join(' ').toLowerCase().includes(term)) : abroadRows
  const goldShown = term ? GOLD_ROWS.filter(r => [r.covers, r.coversEn, hostOf(r.url)].join(' ').toLowerCase().includes(term)) : GOLD_ROWS
  const fxShown = term ? FX_ROWS.filter(r => [r.covers, r.coversEn, hostOf(r.url)].join(' ').toLowerCase().includes(term)) : FX_ROWS
  const transitRows = useMemo(() => transitSourceRows(PRICES, TRIP_PRICES), [])
  const transitShown = term ? transitRows.filter(r => [r.covers, r.text, r.url ? hostOf(r.url) : ''].join(' ').toLowerCase().includes(term)) : transitRows
  // 14 Dec 2026: the page every governorate tariff record was read from. A governorate card prints no source line and
  // no link (tests/noInlineSourceLines holds that), so the document itself lives here, one row per governorate.
  const govTariffRows = GOVERNORATE_TARIFFS || []
  const govTariffShown = term ? govTariffRows.filter(g => [g.gov, g.pageLabel, g.pageKind, g.pageUrl ? hostOf(g.pageUrl) : ''].join(' ').toLowerCase().includes(term)) : govTariffRows
  const visaCount = visaShown.reduce((n, group) => n + group.sources.length, 0)
  // The empty sentence speaks for the whole page, so the products and brands are counted in it too: a search that
  // only matches a brand used to print «nothing matches» above the brand it had just found (Ahmed, 9 Dec).
  // The portals list follows the search like every other list, and both it and the bus lines are counted in the empty
  // sentence: a search that matched only a bus line used to print «nothing matches» above the line it had just found.
  const portalShown = term ? officialPortals.filter(([d, ar, english]) => [d, ar, english].join(' ').toLowerCase().includes(term)) : officialPortals
  const nothingMatches = shown.length === 0 && visaShown.length === 0 && schoolShown.length === 0 && transitShown.length === 0 && abroadShown.length === 0 && tipShown.length === 0 && goldShown.length === 0 && fxShown.length === 0 && govTariffShown.length === 0 && prodProducts.length === 0 && prodBrands.length === 0 && ctaShown.length === 0 && portalShown.length === 0
  const isCataloguePage = r => !!(r.page && catalogueName(hostOf(r.page.url)))
  const totals = rows.reduce((a, r) => ({ lines: a.lines + r.lines.length, fees: a.fees + r.fees.length, bodyPages: a.bodyPages + (r.page && !isCataloguePage(r) ? 1 : 0), cataloguePages: a.cataloguePages + (isCataloguePage(r) ? 1 : 0) }), { lines: 0, fees: 0, bodyPages: 0, cataloguePages: 0 })
  return <div className="space-y-3 text-xs leading-7 text-slate-600 dark:text-slate-300">
    <p className="rounded-2xl bg-mint-wash/60 p-3 font-bold text-nile dark:bg-brand/15 dark:text-mint">
      {en ? 'Every source behind every line, in one place.' : 'كل مصدر وراء كل سطر، في مكان واحد.'}
    </p>
    <p data-testid="sources-totals">
      {en ? `Government services: ${totals.bodyPages} with a page on the body's own site · ${totals.cataloguePages} with a page on a portal or a directory only · ${totals.lines} document lines sourced · ${totals.fees} fees with a page or a date`
        : `الخدمات الحكومية: ${totals.bodyPages} خدمة ليها صفحة على موقع الجهة · ${totals.cataloguePages} صفحتها على بوابة أو دليل بس · ${totals.lines} سطر موثّق · ${totals.fees} رسم ليه صفحة أو تاريخ`}
    </p>
    <label className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 dark:border-night-line dark:bg-night-2">
      <Search size={15} aria-hidden="true" />
      <input data-testid="sources-search" value={query} onChange={e => setQuery(e.target.value)} placeholder={en ? 'Search a service, a site or a line' : 'دوّر على خدمة، موقع، أو سطر'}
        className="w-full bg-transparent py-2 text-sm outline-none" />
    </label>
    <p>{en ? 'A link does not confirm a fee is current.' : 'الرابط مش تأكيد إن الرسم ساري.'}</p>
    <section data-testid="sources-visas" className="space-y-2">
      <h2 className="text-sm font-extrabold text-nile dark:text-white">
        {en ? 'Visas' : 'التأشيرات'}{' '}
        <span data-testid="sources-visas-count" className="text-xs font-normal text-slate-500 dark:text-slate-400">
          ({visaShown.length} {en ? 'countries' : 'دولة'} · {visaCount} {en ? 'sources' : 'مصدر'})
        </span>
      </h2>
      {visaUpdated && <p data-testid="sources-visas-updated" className="text-xs text-slate-500 dark:text-slate-400">{(en ? 'Last updated ' : 'آخر تحديث ') + arDate(visaUpdated, lang)}</p>}
      {visaShown.map(group => <details key={group.id} data-testid={'sources-visa-' + group.id} className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">{group.name}</summary>
        <ul className="space-y-1 px-3 pb-3">
          {group.sources.map((src, i) => <li key={i} className="flex flex-wrap items-center gap-x-2">
            {src.url
              ? <a href={src.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{hostOf(src.url)}</bdi></a>
              : <span className="text-amber-800 dark:text-amber-200">{en ? 'no page' : 'مفيش صفحة'}</span>}
            {src.tail && <bdi dir="ltr" className="break-all text-xs text-slate-400 dark:text-slate-500">{src.tail}</bdi>}
            {src.kind && <span className="text-slate-500 dark:text-slate-400">{en ? SOURCE_KINDS[src.kind].en : SOURCE_KINDS[src.kind].ar}</span>}
          </li>)}
        </ul>
      </details>)}
      {visaShown.length === 0 && <p data-testid="sources-visas-empty" className="text-slate-500 dark:text-slate-400">{en ? 'No visa record matches that search.' : 'مفيش سجل تأشيرات بالبحث ده.'}</p>}
    </section>
    <section data-testid="sources-schools" className="space-y-2">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Schools' : 'المدارس'}{' '}
          <span data-testid="sources-schools-count" className="text-xs font-normal text-slate-500 dark:text-slate-400">
            ({schoolShown.length} {en ? 'schools' : 'مدرسة'} · {schoolShown.filter(r => r.read).length} {en ? 'dated' : 'بتاريخ'})
          </span>
        </summary>
        <p className="px-3 text-xs text-slate-500 dark:text-slate-400">{en ? 'Each school’s data: its own page, or the directory.' : 'بيانات كل مدرسة: صفحتها، أو الدليل.'}</p>
        {/* 10 Dec, Ahmed (item 25): the register said how many schools and how many were dated, and never named the
            directory most of them come from. The rows with no page of their own are the directory's, so it is named. */}
        <p data-testid="sources-schools-directory" className="px-3 text-xs text-slate-500 dark:text-slate-400">
          {en ? 'Directory: ' : 'الدليل: '}<a href="https://egyptschools.info/" target="_blank" rel="noreferrer" className="underline">Egypt Schools</a>{' '}
          <bdi dir="ltr" className="whitespace-nowrap">(egyptschools.info)</bdi>
          {' — '}{schoolShown.filter(r => /egyptschools\.info/i.test(String(r.url || ''))).length}{en ? ' schools' : ' مدرسة'}
          {en ? ' with no page of their own.' : ' ملهاش صفحة خاصة.'}
        </p>
        <ul className="space-y-1 p-3">
          {schoolShown.map(r => <li key={r.id} data-testid="sources-school-row" className="flex flex-wrap items-center justify-between gap-x-2">
            <span className="min-w-0">{r.name}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a> : (en ? 'no page' : 'مفيش صفحة')}
              {!r.own && r.url ? (en ? ' · directory' : ' · دليل') : ''}
              {' · '}{r.read ? arDate(r.read, lang) : (en ? 'no date' : 'مفيش تاريخ')}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-abroad">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Egyptians abroad' : 'المصريين بالخارج'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({abroadShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {abroadShown.map(r => <li key={r.id} data-testid="sources-abroad-row">
            <span className="block font-bold text-nile dark:text-white">{r.covers}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {r.url && r.text ? r.text + ' · ' : ''}
              {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a> : (r.text || (en ? 'no page' : 'مفيش صفحة'))}
              {r.url && urlTail(r.url) && <bdi dir="ltr" className="break-all text-xs text-slate-400 dark:text-slate-500">{' · ' + urlTail(r.url)}</bdi>}
              {r.none ? '' : ' · ' + (r.read ? (en ? 'read ' : 'اتقرأت ') + arDate(r.read, lang) : (en ? 'no read date' : 'مفيش تاريخ قراءة'))}
            </span>
            {r.check && <span className="block text-xs text-slate-500 dark:text-slate-400">
              {r.check.supported ? (en ? 'covers: ' : 'بيغطي: ') + r.check.supported : ''}{r.check.supported && r.check.status ? ' · ' : ''}{r.check.status}
              {r.check.url && r.check.url !== r.url ? <>{' · '}<a href={r.check.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.check.url)}</bdi></a>{urlTail(r.check.url) && <bdi dir="ltr" className="break-all text-xs text-slate-400 dark:text-slate-500">{urlTail(r.check.url)}</bdi>}</> : null}
            </span>}
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-tips">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Getting-there tips' : 'نصايح المشاوير'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({tipShown.length} {en ? 'journeys' : 'مشوار'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {tipShown.map(r => <li key={r.id} data-testid="sources-tip-row">
            <span className="block font-bold text-nile dark:text-white">{r.covers}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {r.pages.length
                ? r.pages.map((e, i) => <span key={i}>{i ? ' · ' : ''}<a href={e.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(e.url)}</bdi></a></span>)
                : (en ? 'no page' : 'مفيش صفحة')}
              {r.read ? ' · ' + arDate(r.read, lang) : ''}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-official">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Official portals' : 'البوابات الرسمية'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({portalShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-1 p-3">
          {portalShown.map(([d, ar, english, source]) => <li key={d} data-testid="sources-official-row" className="flex flex-wrap items-center justify-between gap-x-2">
            <span className="font-bold text-nile dark:text-white">{en ? english : ar}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              <a href={'https://' + d + '/'} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{d}</bdi></a>
              {source && source.url ? <>{' · '}<a href={source.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(source.url)}</bdi></a>{' · '}<bdi dir="auto">{arDate(source.date, lang)}</bdi></> : null}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-fx">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Exchange rates' : 'أسعار العملات'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({fxShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {fxShown.map(r => <li key={r.id} data-testid="sources-fx-row">
            <span className="block font-bold text-nile dark:text-white">{en ? r.coversEn : r.covers}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a>
              {' · '}{en ? r.readEn : r.read}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-gold">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Gold prices' : 'أسعار الذهب'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({goldShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {goldShown.map(r => <li key={r.id} data-testid="sources-gold-row">
            <span className="block font-bold text-nile dark:text-white">{en ? r.coversEn : r.covers}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a>
              {urlTail(r.url) && <bdi dir="ltr" className="break-all text-xs text-slate-400 dark:text-slate-500">{' · ' + urlTail(r.url)}</bdi>}
              {' · '}{en ? r.readEn : r.read}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-transit">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Transport' : 'المواصلات'}{' '}
          <span data-testid="sources-transit-count" className="text-xs font-normal text-slate-500 dark:text-slate-400">({transitShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {transitShown.map(r => <li key={r.id} data-testid="sources-transit-row">
            <span className="block font-bold text-nile dark:text-white">{r.covers}</span>
            {r.note && <span className="mt-0.5 block text-slate-500 dark:text-slate-400">{r.note}</span>}
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a> : r.text}
              {' · '}{r.read ? (r.earlier ? (en ? 'last read ' : 'آخر قراءة: ') : (en ? 'read ' : 'اتقرأت ')) + arDate(r.read, lang) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}
              {r.earlier && r.earlier.length > 0 ? ' · ' + (en ? 'earlier: ' : 'قراءات سابقة: ') + joinDays(r.earlier, lang) : ''}
              {r.stamp ? ' · ' + (en ? 'dated: ' : 'مكتوب: ') + r.stamp : ''}
            </span>
          </li>)}
        </ul>
        {ctaShown.length > 0 && <details className="border-t border-line p-3 dark:border-night-line">
          <summary className="min-h-11 cursor-pointer font-bold">{en ? 'Bus lines' : 'خطوط الأتوبيس'} ({ctaShown.length})</summary>
          <ul data-testid="sources-cta-lines" className="mt-2 space-y-1 text-xs">
            {ctaShown.map(l => <li key={l.no} className="flex flex-wrap items-center justify-between gap-x-2">
              <span className="min-w-0">{l.no} · {l.from} – {l.to}</span>
              <span className="shrink-0 text-slate-500 dark:text-slate-400">{l.fare} {en ? 'EGP' : 'ج.م'}{l.page ? ' · ' + (en ? 'page ' : 'صفحة ') + l.page : ''}</span>
            </li>)}
          </ul>
        </details>}
      </details>
    </section>
    <section data-testid="sources-gov-tariffs">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Governorate tariffs' : 'تعريفة المحافظات'}{' '}
          <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({govTariffShown.length} {en ? 'sources' : 'مصدر'})</span>
        </summary>
        <ul className="space-y-2 p-3">
          {govTariffShown.map(g => <li key={g.gov} data-testid="sources-gov-tariff-row">
            <span className="block font-bold text-nile dark:text-white">{(en ? 'Governorate tariff ' : 'تعريفة محافظة ') + g.gov}</span>
            <span className="mt-0.5 block text-slate-500 dark:text-slate-400">{g.pageLabel}{g.pageKind ? ' — ' + g.pageKind : ''}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">
              {g.pageUrl ? <a href={g.pageUrl} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(g.pageUrl)}</bdi></a> : (en ? 'no page' : 'مفيش صفحة')}
              {' · '}{isDate(g.readAt) ? (en ? 'read ' : 'اتقرأت ') + arDate(g.readAt, lang) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}
              {isDate(g.date) ? ' · ' + (en ? 'dated: ' : 'مكتوب: ') + arDate(g.date, lang) : ''}
            </span>
          </li>)}
        </ul>
      </details>
    </section>
    <section data-testid="sources-offices" className="space-y-2">
      <details className="rounded-xl border border-line dark:border-night-line">
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">
          {en ? 'Offices' : 'المكاتب'}{' '}
          <span data-testid="sources-offices-count" className="text-xs font-normal text-slate-500 dark:text-slate-400">
            ({OFFICE_SOURCE_ROWS.hosts.length} {en ? 'sites' : 'موقع'} · {OFFICE_SOURCE_ROWS.offices} {en ? 'offices' : 'مكتب'})
          </span>
        </summary>
        <p className="px-3 text-xs text-slate-500 dark:text-slate-400">{en ? 'Where each office address and its coordinates were read from.' : 'منين اتقرأ عنوان كل مكتب وإحداثياته.'}</p>
        {OFFICE_SOURCE_ROWS.missing > 0 && <p data-testid="sources-offices-missing" className="px-3 text-xs text-slate-500 dark:text-slate-400">{OFFICE_SOURCE_ROWS.missing}{en ? ' offices have no page of their own: check with the office before you go.' : ' مكتب من غير صفحة مصدر خاصة بيه — اتأكد من المكتب قبل ما تروح.'}</p>}
        <ul className="space-y-1 p-3">
          {OFFICE_SOURCE_ROWS.hosts.map(row => <li key={row.host} data-testid="sources-office-row" className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
            <a href={row.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{row.host}</bdi></a>
            <span className="text-slate-500 dark:text-slate-400">{row.offices.size} {en ? 'offices' : 'مكتب'}</span>
          </li>)}
        </ul>
      </details>
    </section>

    <section data-testid="sources-worship" className="space-y-2">
      <h3 className="text-sm font-extrabold text-nile dark:text-white">{en ? 'Quran and recitation' : 'المصحف والتلاوة'}</h3>
      <ul className="space-y-2">
        <li data-testid="sources-worship-row" className="rounded-xl border border-line p-3 text-xs leading-6 dark:border-night-line">
          <span className="block font-bold text-nile dark:text-white">{en ? 'The mushaf text' : 'نص المصحف'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'King Fahd Complex for Printing the Holy Quran, through the AlQuran Cloud API' : 'مجمع الملك فهد لطباعة المصحف الشريف عبر AlQuran Cloud API'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'No reading day is recorded for it.' : 'مفيش تاريخ قراءة مسجل ليه.'}</span>
        </li>
        <li data-testid="sources-worship-row" className="rounded-xl border border-line p-3 text-xs leading-6 dark:border-night-line">
          <span className="block font-bold text-nile dark:text-white">{en ? 'The Madinah page' : 'صفحة مصحف المدينة'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'Madinah mushaf in Uthmani script, verse-by-verse recitation from the current page, and the Muyassar and Jalalayn tafsir' : 'مصحف المدينة المنورة برسم عثماني وتلاوة آية بآية من الصفحة الحالية، والتفسير الميسر والجلالين'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'No reading day is recorded for it.' : 'مفيش تاريخ قراءة مسجل ليه.'}</span>
        </li>
        {/* 10 Dec (Muse comparison): the page images the reader actually sees had no row here - only the text and the
            Madinah page. The images come from the files.quran.app archive, and their origin is the King Fahd Complex,
            whose digital copy is published for free use in websites and software. Shown unmodified. */}
        <li data-testid="sources-worship-row" className="rounded-xl border border-line p-3 text-xs leading-6 dark:border-night-line">
          <span className="block font-bold text-nile dark:text-white">{en ? 'The mushaf page images' : 'صور صفحات المصحف'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'Madinah mushaf pages from the files.quran.app archive, the same archive Quran.com and Quran for Android read.' : 'صور مصحف المدينة المنورة من أرشيف files.quran.app، نفس الأرشيف اللي بيقراه Quran.com وQuran for Android.'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'Published by the King Fahd Glorious Quran Printing Complex, which releases a complete digital copy of the Madinah mushaf for free use in websites and software. The pages are shown unmodified.' : 'الأصل لمجمع الملك فهد لطباعة المصحف الشريف، واللي بينشر نسخة رقمية كاملة للاستخدام المجاني في المواقع والبرامج. الصور بتتعرض زي ما هي من غير أي تعديل.'}</span>
          <span className="block text-slate-500 dark:text-slate-400">{en ? 'No reading day is recorded for it.' : 'مفيش تاريخ قراءة مسجل ليه.'}</span>
        </li>
      </ul>
    </section>

    <section data-testid="sources-products">
      <details className="rounded-xl border border-line dark:border-night-line" onToggle={openProducts}>
        <summary className="min-h-12 cursor-pointer p-3 font-bold text-nile dark:text-white">{en ? 'Products and brands' : 'المنتجات والعلامات'}</summary>
        <div className="space-y-2 p-3">
          {prodErr && <p>{en ? 'Could not load. Try again.' : 'مش قادر يحمّل. جرّب تاني.'}</p>}
          {!prod && !prodErr && <p>{en ? 'Loading…' : 'بيحمّل…'}</p>}
          {prod && <>
            <p data-testid="sources-off">
              {/* 10 Dec 2026 (Ahmed, item 13): a product row no longer names where its data came from, so the label
                  that names it is printed here, on the page that holds every source. */}
              {en ? 'Products data source' : UI_TEXT['products-data-source']}{' · '}Open Food Facts · {prod.offSummary.count} {en ? 'products, each with its own page' : 'منتج، لكل منتج صفحته'}
              {prod.offSummary.read ? ' · ' + (en ? 'last read ' : 'آخر قراءة: ') + arDate(prod.offSummary.read, lang) : ''}
              {prod.offSummary.earlier.length > 0 ? ' · ' + (en ? 'earlier: ' : 'قراءات سابقة: ') + joinDays(prod.offSummary.earlier, lang) : ''}
            </p>
            <details className="rounded-lg border border-line dark:border-night-line">
              <summary className="min-h-11 cursor-pointer p-2 font-bold">{en ? 'Products' : 'منتجات'} ({prodProducts.length})</summary>
              <p className="px-2 text-xs text-slate-500 dark:text-slate-400">{en ? 'Tap a name for its verdict page.' : 'اضغط على الاسم لصفحة الحكم.'}</p>
              <ul data-testid="sources-product-list" className="space-y-1 p-2">
                {prodProducts.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-2">
                <span className="min-w-0">{r.verdict ? <a href={r.verdict} target="_blank" rel="noreferrer" className="underline">{r.name}</a> : r.name}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a> : (en ? 'no page' : 'مفيش صفحة')}
                  {' · '}{r.read ? arDate(r.read, lang) : (en ? 'no date' : 'مفيش تاريخ')}
                </span>
                {r.extras.length > 0 && <span className="basis-full text-xs text-slate-500 dark:text-slate-400">
                  {r.extras.map((x, i) => <span key={i}>{i > 0 ? ' · ' : ''}{x.kind === 'campaign' ? (en ? 'verdict ' : 'الحكم ') : (en ? 'ownership ' : 'الملكية ')}<a href={x.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(x.url)}</bdi></a>{x.read ? ' · ' + arDate(x.read, lang) : ''}</span>)}
                </span>}
              </li>)}
              </ul>
            </details>
            <details className="rounded-lg border border-line dark:border-night-line">
              <summary className="min-h-11 cursor-pointer p-2 font-bold">{en ? 'Brands' : 'علامات'} ({prodBrands.length})</summary>
              <ul data-testid="sources-brand-list" className="space-y-1 p-2">
                {prodBrands.map(r => <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-2">
                <span className="min-w-0">{r.name}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(r.url)}</bdi></a> : (en ? 'no page' : 'مفيش صفحة')}
                  {' · '}{r.read ? arDate(r.read, lang) : (en ? 'no date' : 'مفيش تاريخ')}
                </span>
                {r.extras.length > 0 && <span className="basis-full text-xs text-slate-500 dark:text-slate-400">
                  {r.extras.map((x, i) => <span key={i}>{i > 0 ? ' · ' : ''}{x.kind === 'campaign' ? (en ? 'verdict ' : 'الحكم ') : (en ? 'ownership ' : 'الملكية ')}<a href={x.url} target="_blank" rel="noreferrer" className="underline"><bdi dir="ltr">{hostOf(x.url)}</bdi></a>{x.read ? ' · ' + arDate(x.read, lang) : ''}</span>)}
                </span>}
              </li>)}
              </ul>
            </details>
          </>}
        </div>
      </details>
    </section>
    <ul className="space-y-2">
      {shown.map(row => <li key={row.id} className="rounded-xl border border-line dark:border-night-line">
        <details data-testid={'sources-service-' + row.id}>
          <summary className="flex min-h-12 cursor-pointer items-start justify-between gap-2 p-3 font-bold text-nile dark:text-white">
            <span className="min-w-0">{fixHamza(row.name)}</span>
            <span className="shrink-0 text-end text-xs font-normal text-slate-500 dark:text-slate-400">
              {row.page ? hostOf(row.page.url) : (en ? 'no page' : 'مفيش صفحة')}
              {row.page && <span data-testid="sources-row-date" className="mt-0.5 block">{row.read ? (en ? 'read ' : 'اتقرأت ') + arDate(row.read, lang) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}</span>}
            </span>
          </summary>
          <div className="space-y-2 px-3 pb-3">
            {row.page
              ? <p data-testid="sources-page-line">
                  <a href={row.page.url} target="_blank" rel="noreferrer" className="break-words font-bold text-brand underline dark:text-mint">{String(row.page.title || hostOf(row.page.url))}</a>
                  {' · '}{isCataloguePage(row) ? <>{catalogueName(hostOf(row.page.url))} (<bdi dir="ltr">{hostOf(row.page.url)}</bdi>)</> : <bdi dir="ltr">{hostOf(row.page.url)}</bdi>}
                  {' · '}{isDate(row.page.readDate) ? (en ? 'read ' : 'اتقرأت ') + arDate(row.page.readDate, lang) : (en ? 'no read date' : 'مفيش تاريخ قراءة')}
                </p>
              : <p data-testid="sources-no-page" className="text-amber-800 dark:text-amber-200">
                  {row.sourced
                    ? (en ? 'No published page explains this service. Every row below carries the page its figure was read from.' : 'مفيش صفحة منشورة بتشرح الخدمة دي. كل رقم تحت معاه الصفحة اللي اتقرأ منها.')
                    : (en ? 'No published page for this service, and no other source in the record.' : 'مفيش صفحة منشورة للخدمة دي، ومفيش مصدر تاني في السجل.')}
                </p>}
            {row.readPage && <p data-testid="sources-read-page" className="text-slate-500 dark:text-slate-400">
              {en ? 'The page that was read: ' : 'الصفحة اللي اتقرأت: '}
              <a href={row.readPage.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{hostOf(row.readPage.url)}</bdi></a>
              {isDate(row.readPage.readDate) ? <> {' · '}{en ? 'read ' : 'اتقرأت '}{arDate(row.readPage.readDate, lang)}</> : <> {' · '}{en ? 'no read date' : 'مفيش تاريخ قراءة'}</>}
              {' — '}{en ? 'it does not explain this service.' : 'مش بتشرح الخدمة دي.'}
            </p>}
            {row.note && <p className="text-slate-500 dark:text-slate-400">{row.note}</p>}
            {row.manual && <p data-testid="sources-manual-edit">
              {en ? 'Manually edited and not confirmed. Input source: ' : 'تعديل يدوي لسه ما اتأكدش. مصدر الإدخال: '}
              {row.manual.url ? <a href={row.manual.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{row.manual.url}</bdi></a> : row.manual.note}
              {row.manual.date ? <> {' · '}{en ? 'recorded ' : 'اتسجل '}<bdi dir="auto">{arDate(row.manual.date, lang)}</bdi></> : null}
            </p>}
            {row.lines.length > 0 && <div>
              <p className="font-bold">{en ? 'Document lines and the page that prints each one' : 'سطور الأوراق والصفحة اللي بتنشرها'} ({row.lines.length})</p>
              <ul className="mt-1 space-y-1">
                {row.lines.map((line, i) => <li key={i} className="rounded-lg bg-paper p-2 dark:bg-night">
                  <span>{line.text}</span>
                  {line.sources.length > 0
                    ? <span className="mt-1 block">{line.sources.map((src, j) => <a key={j} href={src.url} target="_blank" rel="noreferrer" className="me-2 break-words underline"><bdi dir="ltr">{hostOf(src.url)}</bdi></a>)}</span>
                    : <span className="mt-1 block text-amber-800 dark:text-amber-200">{en ? 'no page recorded for this line' : 'مفيش صفحة مسجلة للسطر ده'}</span>}
                </li>)}
              </ul>
            </div>}
            {row.fees.length > 0 && <div>
              <p className="font-bold">{en ? 'Fees and where each one was read' : 'الرسوم ومنين اتقرأت'} ({row.fees.length})</p>
              <ul className="mt-1 space-y-1">
                {row.fees.map((fee, i) => <li key={i} className="flex flex-wrap items-center gap-x-2">
                  <span className="font-bold">{fee.label || (en ? 'fee' : 'رسم')}</span>
                  {fee.url ? <a href={fee.url} target="_blank" rel="noreferrer" className="break-words underline"><bdi dir="ltr">{hostOf(fee.url)}</bdi></a> : <span className="text-amber-800 dark:text-amber-200">{en ? 'no page' : 'مفيش صفحة'}</span>}
                  {fee.date ? <span className="text-slate-500 dark:text-slate-400">{en ? 'reviewed ' : 'مُراجع '}<bdi dir="auto">{arDate(fee.date, lang)}</bdi></span> : <span className="text-slate-500 dark:text-slate-400">{en ? 'no date' : 'مفيش تاريخ'}</span>}
                  {fee.state && <span className="block text-slate-500 dark:text-slate-400">{fee.state.badge}{' — '}{fee.state.line}</span>}
                </li>)}
              </ul>
            </div>}
          </div>
        </details>
      </li>)}
    </ul>
    {nothingMatches && <p data-testid="sources-empty">{en ? 'Nothing matches that search.' : 'مفيش حاجة بالبحث ده.'}</p>}
  </div>
}
