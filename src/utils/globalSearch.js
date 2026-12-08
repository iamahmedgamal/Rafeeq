// Global in-app search: one folded (Arabic-normalized) index over every section.
// Pure logic, no React and no Firebase: unit-testable with node --test.
import { catalogSearchKey } from './catalogBrowse.js'
import { liveSection } from './liveControl.js'
import { pickLang } from './i18nContent.js'
import { HEALTH_FEATURES } from './features.js'
import { serviceVisible } from './playContent.js'
import { BUILTIN, EMERGENCY } from '../data/services.js'
import { PLACES_BY_SERVICE } from '../data/places.js'
import { VARIANTS as BUILTIN_VARIANTS } from '../data/variants.js'
import { SCHOOLS, SCHOOL_PORTALS } from '../data/schools.js'
import { EMBASSIES } from '../data/abroad.js'
import { SURAH_START_PAGES, SURAHS, ADHKAR_CATS, RECITERS } from '../data/worship.js'
import {
  METRO_STATIONS, MICROBUS_HUBS, TRAIN_STATIONS, TRAINS,
  LRT_AND_MONORAIL, BRT_STATIONS, PUBLIC_BUSES, INTERCITY_BUSES
} from '../data/transit.js'
import { EGYPT_PRODUCTS_SEED } from '../data/productsSeed.js'
import { VISA_GUIDES } from '../data/visaGuides.js'

// Everything catalogSearchKey folds (NFKC, harakat/tatweel, alef variants, ى→ي,
// Arabic-Indic digits) plus the remaining Egyptian-typing confusables: ة→ه, ؤ→و, ئ→ي.
export function foldSearchText(value) {
  return catalogSearchKey(value)
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
}

export const SEARCH_GROUPS = Object.freeze({
  services:  { ar: 'خدمات حكومية',        en: 'Government services', priority: 10 },
  offices:   { ar: 'مكاتب وأماكن',        en: 'Offices & places',    priority: 20 },
  products:  { ar: 'مقاطعة المنتجات',      en: 'Products & brands',   priority: 30 },
  schools:   { ar: 'مدارس',               en: 'Schools',             priority: 40 },
  quran:     { ar: 'المصحف',              en: 'Quran',               priority: 50 },
  adhkar:    { ar: 'الأذكار',             en: 'Adhkar',              priority: 55 },
  worship:   { ar: 'شاشات العبادة',       en: 'Worship screens',     priority: 53 },
  radio:     { ar: 'الاستماع للقرآن',     en: 'Quran listening',     priority: 58 },
  metro:     { ar: 'المترو',              en: 'Metro',               priority: 60 },
  trains:    { ar: 'القطارات',            en: 'Trains',              priority: 62 },
  lrt:       { ar: 'قطار العاصمة LRT',    en: 'LRT',                 priority: 64 },
  monorail:  { ar: 'المونوريل',           en: 'Monorail',            priority: 66 },
  brt:       { ar: 'النقل الترددي BRT',    en: 'BRT',                 priority: 68 },
  buses:     { ar: 'النقل العام',         en: 'Public buses',        priority: 70 },
  microbus:  { ar: 'مواقف الميكروباص',    en: 'Microbus stops',      priority: 72 },
  intercity: { ar: 'أوتوبيسات السفر',     en: 'Intercity buses',     priority: 74 },
  visas:     { ar: 'التأشيرات',           en: 'Visas',               priority: 80 },
  embassies: { ar: 'السفارات',            en: 'Embassies',           priority: 82 },
  emergency: { ar: 'طوارئ',               en: 'Emergency',           priority: 90 },
  sections:  { ar: 'أقسام التطبيق',       en: 'App sections',        priority: 95 },
  assistant: { ar: 'المساعد',             en: 'Assistant',           priority: 99 }
})

export function searchGroupLabel(group, lang = 'ar') {
  const g = SEARCH_GROUPS[group]
  if (!g) return group
  return lang === 'en' ? g.en : g.ar
}

const SERVICE_ALIASES = {
  'id-lost': 'تجديد بطاقة بدل فاقد',
  'criminal-record': 'فيش جنائي',
  'birth-cert': 'شهادة ميلاد'
}

const join = (...parts) => parts.filter(Boolean).join(' ')

const METRO_LINE_LABEL = { line1: 'الخط 1', line2: 'الخط 2', line3: 'الخط 3', line4: 'الخط 4' }

// One record: {id, group, tab, title, keywords, intent}
// intent is handed back to the caller's navigation: {serviceId} | {sub, page} | {query} | ...
export function buildGlobalSearchIndex({ lang = 'ar', sections = [], live = null } = {}) {
  const en = lang === 'en'
  const records = []
  // An office row is one place × one service, so the row itself has to name the service it opens:
  // without it the nine rows for «سجل مدني الساحل» read pixel-identical and each opens a different one.
  const serviceTitle = new Map(BUILTIN.map(x => [x.id, pickLang(x, 'name', lang)]))

  for (const x of BUILTIN) {
    if (!serviceVisible(x, HEALTH_FEATURES)) continue
    records.push({
      id: 'svc:' + x.id, group: 'services', tab: 'services',
      title: pickLang(x, 'name', lang),
      keywords: join(x.name, x.nameEn, (x.docs || []).join(' '),
        (BUILTIN_VARIANTS[x.id] || []).map(v => v.name).join(' '), SERVICE_ALIASES[x.id]),
      intent: { serviceId: x.id }
    })
  }
  for (const [serviceId, places] of Object.entries(PLACES_BY_SERVICE)) {
    if (!serviceVisible(BUILTIN.find(row=>row.id===serviceId)||{id:serviceId}, HEALTH_FEATURES)) continue
    for (const place of places || []) {
      records.push({
        id: 'office:' + serviceId + ':' + (place.id || place.name), group: 'offices', tab: 'services',
        title: place.name, subtitle: serviceTitle.get(serviceId) || '',
        keywords: join(place.name, place.hours),
        intent: { serviceId }
      })
    }
  }
  for (const x of EGYPT_PRODUCTS_SEED) {
    records.push({
      id: 'product:' + (x.id || x.gtin || x.name), group: 'products', tab: 'products',
      // «مقاطعة» returned nothing across 375 product rows: the word a person uses for this whole surface was
      // in no record. The keyword changes what the search finds, never what a row says.
      title: x.name, keywords: join(x.name, x.nameEn, x.brand, x.parent, 'مقاطعة مقاطعه منتجات'),
      intent: { query: x.name }
    })
  }
  for (const x of SCHOOL_PORTALS) {
    records.push({ id: 'portal:' + x.name, group: 'schools', tab: 'schools', title: x.name, keywords: x.name })
  }
  for (const x of SCHOOLS) {
    records.push({
      id: 'school:' + (x.id || x.name), group: 'schools', tab: 'schools',
      title: x.name, keywords: join(x.name, x.area, x.type, x.address),
      intent: { query: x.name }
    })
  }
  for (const x of EMBASSIES) {
    records.push({
      id: 'embassy:' + x.country, group: 'embassies', tab: 'abroad',
      title: x.country, keywords: join(x.country, x.countryEn, x.cityEn, (x.services || []).join(' ')),
      intent: { section: 'embassies' }
    })
  }
  SURAHS.forEach((x, i) => {
    records.push({
      id: 'surah:' + x[0], group: 'quran', tab: 'worship',
      title: 'سورة ' + x[1], keywords: join('سورة', x[1], x[3], String(x[0])),
      intent: { sub: 'quran', page: SURAH_START_PAGES[i] }
    })
  })
  for (const cat of ADHKAR_CATS) {
    records.push({
      id: 'adhkar:' + cat, group: 'adhkar', tab: 'worship',
      title: cat, keywords: join(cat, 'اذكار أذكار حصن المسلم'),
      intent: { sub: 'adhkar' }
    })
  }
  for (const r of RECITERS) {
    records.push({
      id: 'reciter:' + r.id, group: 'radio', tab: 'worship',
      title: r.name, keywords: join(r.name, 'قران تلاوة استماع'),
      intent: { sub: 'radio' }
    })
  }
  // A screen's own name opens the screen. «مواقيت الصلاة» and «راديو» returned nothing against the whole
  // index while the worship group held 130 records and no row for either screen.
  records.push(
    {
      id: 'worship:prayers', group: 'worship', tab: 'worship',
      title: 'مواقيت الصلاة', subtitle: 'الفجر والظهر والعصر والمغرب والعشاء',
      keywords: join('مواقيت الصلاة وقت الاذان اذان الفجر الظهر العصر المغرب العشاء صلاة اليوم'),
      intent: { sub: 'prayers' }
    },
    {
      id: 'worship:radio', group: 'worship', tab: 'worship',
      title: 'راديو القرآن', subtitle: 'استماع وتلاوة',
      keywords: join('راديو اذاعة استماع تلاوة قران مشايخ بث'),
      intent: { sub: 'radio' }
    },
    // The qibla card sits inside the prayers screen, so its row opens that tab and not a sub-tab of its own:
    // {sub:'qibla'} lands nowhere. Both spellings of the word are indexed, because the query carries the «ال»
    // and the row would otherwise match one form only.
    {
      id: 'worship:qibla', group: 'worship', tab: 'worship',
      title: 'اتجاه القبلة', subtitle: 'بوصلة القبلة والكعبة',
      keywords: join('قبلة القبلة اتجاه القبلة بوصلة الكعبة مكة اتجاه الصلاة سمت القبلة'),
      intent: { sub: 'prayers' }
    }
  )
  for (const x of METRO_STATIONS) {
    records.push({
      id: 'metro:' + x.name, group: 'metro', tab: 'transit',
      title: 'محطة ' + x.name,
      subtitle: 'مترو' + ((x.lines || []).length ? ' · ' + x.lines.map(l => METRO_LINE_LABEL[l] || l).join('، ') : ''),
      keywords: join('محطة مترو', x.name, (x.lines || []).join(' ')),
      intent: { sub: 'metro', from: x.name }
    })
  }
  for (const x of TRAIN_STATIONS) {
    records.push({
      id: 'trainstation:' + x.name, group: 'trains', tab: 'transit',
      title: x.name, subtitle: 'قطار', keywords: join('محطة قطار سكة حديد', x.name),
      intent: { sub: 'trains', query: x.name }
    })
  }
  for (const x of TRAINS) {
    records.push({
      id: 'train:' + x.no + ':' + x.line, group: 'trains', tab: 'transit',
      title: `قطار ${x.no} · ${x.line}`,
      keywords: join('قطار', x.no, x.line, (x.stops || []).join(' ')),
      intent: { sub: 'trains', query: x.no }
    })
  }
  for (const net of LRT_AND_MONORAIL) {
    const group = net.id.startsWith('monorail') ? 'monorail' : 'lrt'
    // The authority's own name for the network, without the parenthetical list of termini.
    const netLabel = String(net.name || '').split(' (')[0].trim()
    for (const st of net.stations || []) {
      records.push({
        id: net.id + ':' + st.name, group, tab: 'transit',
        title: 'محطة ' + st.name, subtitle: netLabel, keywords: join('محطة', st.name, net.name),
        intent: { sub: group }
      })
    }
  }
  for (const name of BRT_STATIONS) {
    records.push({
      id: 'brt:' + name, group: 'brt', tab: 'transit',
      // The mode label leads as its own segment. Appending «(BRT)» to a name that already ends in a
      // parenthetical produced two adjacent ones and a bidi-reordered tail on screen.
      // No subtitle: the mode already leads the title, and a subtitle would only repeat it.
      title: 'BRT · محطة ' + name, keywords: join('محطة ترددي بي ار تي brt', name),
      intent: { sub: 'brt' }
    })
  }
  for (const x of PUBLIC_BUSES) {
    // A route with no from/to used to print «M5: undefined». The row falls back to the route string it
    // does hold, so a bus row always names something a person can recognise.
    const busFrom = String(x.from || '').trim(), busTo = String(x.to || '').trim(), busRoute = String(x.route || '').trim()
    records.push({
      id: 'bus:' + (x.id || x.no), group: 'buses', tab: 'transit',
      title: busFrom && busTo ? `${x.no}: ${busFrom} ← ${busTo}` : busFrom ? `${x.no}: ${busFrom}` : (busRoute ? `${x.no}: ${busRoute}` : String(x.no)),
      keywords: join('اتوبيس أتوبيس نقل عام', x.no, x.from, x.to, x.route),
      intent: { sub: 'buses', query: x.no }
    })
  }
  for (const x of INTERCITY_BUSES) {
    records.push({
      id: 'ic:' + (x.id || x.route), group: 'intercity', tab: 'transit',
      title: x.route || `${x.from} ← ${x.to}`,
      keywords: join('اوتوبيس أوتوبيس سفر', x.company, x.from, x.to, x.route),
      intent: { sub: 'intercity', query: x.to || x.from }
    })
  }
  for (const x of MICROBUS_HUBS) {
    records.push({
      id: 'hub:' + (x.id || x.hub), group: 'microbus', tab: 'transit',
      title: x.hub, keywords: join('موقف ميكروباص', x.hub, x.city, x.gov, (x.routes || []).join(' ')),
      intent: { sub: 'community', query: x.hub }
    })
  }
  for (const x of VISA_GUIDES) {
    records.push({
      id: 'visa:' + x.id, group: 'visas', tab: 'abroad',
      title: en ? `Visa: ${x.countryEn}` : 'تأشيرة ' + x.country,
      keywords: join('تأشيرة فيزا visa', x.country, x.countryEn, (x.types || []).map(t => join(t.name, t.nameEn)).join(' ')),
      intent: { section: 'visas', country: x.id }
    })
  }
  for (const [name, number, desc] of EMERGENCY) {
    records.push({
      id: 'emg:' + name, group: 'emergency', tab: 'emergency',
      title: `${name} (${number})`, keywords: join(name, number, desc)
    })
  }
  for (const x of sections) {
    records.push({
      id: 'section:' + x.id, group: 'sections', tab: x.id,
      title: x.title, keywords: join(x.title, x.desc)
    })
  }
  records.push({
    id: 'ask', group: 'assistant', tab: 'ask',
    title: en ? 'Ask Rafeeq' : 'اسأل رفيق', keywords: 'اسأل رفيق مساعد ذكاء اصطناعي ask ai'
  })
  if (live?.cards?.length) {
    for (const row of live.cards) {
      const title = liveSection(live, row.id, lang).title
      if (title) records.push({ id: 'live:' + row.id, group: 'sections', tab: row.id, title, keywords: title })
    }
  }

  for (const r of records) {
    r.titleKey = foldSearchText(r.title)
    r.keywordKey = foldSearchText(r.keywords)
  }
  return records
}

// The 831-school egyptschools.info directory is a lazy chunk: GlobalSearch loads it with
// loadEgyptSchoolsInfo() on first focus (same loader as the schools directory, so it never
// joins the main bundle) and builds its records here once the rows arrive.
export function buildEgyptSchoolSearchRecords(rows) {
  if (!Array.isArray(rows)) return []
  const records = []
  for (const x of rows) {
    if (!x || typeof x.name !== 'string' || !x.name.trim()) continue
    const r = {
      id: 'egschool:' + (x.id || x.name), group: 'schools', tab: 'schools',
      title: x.name, keywords: join(x.name, x.area, x.type, x.address),
      intent: { query: x.name }
    }
    r.titleKey = foldSearchText(r.title)
    r.keywordKey = foldSearchText(r.keywords)
    records.push(r)
  }
  return records
}

// 0 exact · 1 prefix · 2 word-prefix · 3 substring or all-words in title · 4 keywords
// Multi-word queries match when every folded word appears, in any order.
export function searchRank(record, queryKey) {
  const t = record.titleKey
  if (t === queryKey) return 0
  if (t.startsWith(queryKey)) return 1
  if (t.split(' ').some(w => w.startsWith(queryKey))) return 2
  if (t.includes(queryKey)) return 3
  const words = queryKey.split(' ').filter(Boolean)
  if (words.length > 1 && words.every(w => t.includes(w))) return 3
  if (record.keywordKey.includes(queryKey)) return 4
  if (words.length > 1 && words.every(w => t.includes(w) || record.keywordKey.includes(w))) return 4
  return -1
}

// A dead-end search printed «مفيش نتائج» and stopped: 38 of 133 natural queries ended there. When the full
// query finds nothing, the weakest word is dropped and the index is searched again, so the panel can offer a
// few real rows instead of a wall. "Weakest" is a filler word first (ضاعت، فين، عايز…), then the shortest
// word, because a short word carries the least of the meaning.
const SEARCH_FILLER = new Set([
  'ضاعت', 'ضايع', 'ضايعة', 'فين', 'فينه', 'ازاي', 'إزاي', 'عايز', 'عاوز', 'عايزة', 'محتاج', 'محتاجة',
  'من', 'على', 'في', 'عن', 'هو', 'هي', 'ايه', 'إيه', 'ليه', 'امتى', 'بتاع', 'بتاعة', 'يا', 'و'
])
const PLACE_WORDS = new Set(['مكتب', 'مكاتب', 'فرع', 'فروع', 'موقف', 'محطة', 'مجمع', 'منطقة', 'حي', 'شارع', 'قريب', 'اقرب', 'أقرب'])

export function suggestGlobalSearches(index, queryKey, { limit = 3, live = null, disabledTabs = [], raw = '' } = {}) {
  const words = String(queryKey || '').split(' ').filter(Boolean)
  const weakestFirst = [...words].sort((a, b) =>
    (SEARCH_FILLER.has(a) ? 0 : 1) - (SEARCH_FILLER.has(b) ? 0 : 1) || a.length - b.length)
  // The action does not depend on whether a row survived: a person who typed a place word still gets the
  // nearest office when the index has nothing to show them, and a person who typed one word still gets
  // something to press. It used to be computed below the one-word return, so «ضاعت» ended with no action at all.
  const placeLike = words.some(w => PLACE_WORDS.has(w)) ||
    index.some(r => r.group === 'offices' && r.titleKey.includes(words[0] || ''))
  const action = placeLike ? { kind: 'nearest-office', tab: 'services' } : { kind: 'browse-services', tab: 'services' }
  if (words.length < 2) return { suggestions: [], action }
  // A leading «ال» is how Arabic writes the article, and it is on the query far more often than on a title:
  // «البطاقة» matched no row while «بطاقة» matched several. Only the matching token loses the «ال»; the label
  // below keeps the words as the person typed them.
  const stripAl = (w) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w)
  const attempt = (strip) => {
  for (const dropped of weakestFirst) {
    const restWords = words.filter(w => w !== dropped)
    const rest = restWords.join(' ')
    if (rest.length < 2) continue
    const matchWords = (strip ? restWords.map(stripAl) : restWords).filter(Boolean)
    const hits = searchGlobalIndex(index, matchWords.join(' '), { live, disabledTabs })
    if (!hits.length) continue
    // Only rows whose own title shows the words left in the query. A keyword-only match is noise here: «مش
    // مكتب» led with a microbus stop, and a row that does not show what was searched for reads as a mistake.
    // Two honest rows beat three, and one beats a wrong one.
    const titled = hits.filter(r => matchWords.every(w => r.titleKey.includes(w)))
    if (!titled.length) continue
    // The label keeps the words as the person typed them: the search uses the folded key, but «تقصد
    // «البطاقه»؟» reads like a spelling mistake, so the suggestion line shows their own spelling.
    const rawWords = String(raw || '').trim().split(/\s+/).filter(Boolean)
    const label = rawWords.length === words.length
      ? rawWords.filter(w => foldSearchText(w) !== dropped).join(' ')
      : rest
    return {
      dropped, query: rest, label, suggestions: titled.slice(0, limit),
      action
    }
  }
  return null
  }
  // The unstripped pass runs first, so a query that already worked behaves exactly as it did before. Only when it
  // finds nothing does the second pass drop a leading «ال» from the tokens used for matching, which is what
  // «البطاقة ضاعت» needed. The row rule is untouched: a suggestion still has to show the searched words in its own
  // title, and the label still shows the words as the person typed them.
  return attempt(false) || attempt(true) || { suggestions: [], action }
}

export function searchGlobalIndex(index, queryKey, { live = null, disabledTabs = [] } = {}) {
  if (!queryKey || queryKey.length < 2) return []
  const disabled = new Set(disabledTabs)
  return index
    .filter(r => liveSection(live, r.tab).state !== 'hidden' && !disabled.has(r.tab))
    .map(r => ({ record: r, rank: searchRank(r, queryKey) }))
    .filter(x => x.rank >= 0)
    .sort((a, b) => a.rank - b.rank || a.record.title.length - b.record.title.length)
    .map(x => x.record)
}

// Records arrive rank-sorted from searchGlobalIndex, so a group's position follows its
// best hit (firstIdx); fixed priority breaks exact ties. Each group is capped at perGroup
// items; overflow is reported on the group.
export function groupGlobalResults(records, { perGroup = 6 } = {}) {
  const groups = new Map()
  records.forEach((r, i) => {
    let g = groups.get(r.group)
    if (!g) { g = { group: r.group, items: [], overflow: 0, firstIdx: i }; groups.set(r.group, g) }
    if (g.items.length < perGroup) g.items.push(r)
    else g.overflow++
  })
  return [...groups.values()].sort((a, b) => a.firstIdx - b.firstIdx)
}

// Arabic counted nouns for the count line: one and two take their own form, three to ten the plural, eleven and
// up the singular accusative. The line used to print «1 أقسام» at every number, which reads as machine Arabic.
export function countResults(n, lang = 'ar') {
  if (lang === 'en') return `${n} ${n === 1 ? 'result' : 'results'}`
  if (n === 1) return 'نتيجة واحدة'
  if (n === 2) return 'نتيجتين'
  if (n >= 3 && n <= 10) return `${n} نتائج`
  return `${n} نتيجة`
}

export function countGroups(n, lang = 'ar') {
  if (lang === 'en') return `${n} ${n === 1 ? 'group' : 'groups'}`
  if (n === 1) return 'قسم واحد'
  if (n === 2) return 'قسمين'
  if (n >= 3 && n <= 10) return `${n} أقسام`
  return `${n} قسمًا`
}

export function countLine(results, groups, lang = 'ar') {
  return `${countResults(results, lang)}${lang === 'en' ? ' in ' : ' في '}${countGroups(groups, lang)}`
}

// The overflow beside a section heading. Arabic drops the numeral in the one and two forms, so only the few and
// many forms carry it; the leading + stays, the way «+93 غيرهم» had it.
export function countOthers(n, lang = 'ar') {
  if (lang === 'en') return `+${n} more`
  if (n === 1) return '+نتيجة واحدة'
  if (n === 2) return '+نتيجتين'
  if (n >= 3 && n <= 10) return `+${n} نتائج`
  return `+${n} نتيجة`
}
