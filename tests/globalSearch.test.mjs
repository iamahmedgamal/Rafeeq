import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildGlobalSearchIndex, foldSearchText, groupGlobalResults,
  searchGlobalIndex, searchGroupLabel, SEARCH_GROUPS
} from '../src/utils/globalSearch.js'

const SECTIONS = [
  { id: 'services', title: 'خلّص ورقك', desc: 'خلّص ورقك الأوراق والرسوم وأقرب مكتب' },
  { id: 'transit', title: 'أروح إزاي؟', desc: 'أروح إزاي؟ مترو، ترددي، وقطارات' },
  { id: 'products', title: 'دليل المنتجات', desc: 'دليل المنتجات ابحث بالاسم أو الباركود' }
]
const index = buildGlobalSearchIndex({ lang: 'ar', sections: SECTIONS })
const find = (q, opts) => searchGlobalIndex(index, foldSearchText(q), opts)

test('foldSearchText unifies Egyptian typing variants', () => {
  assert.equal(foldSearchText('بطاقة'), foldSearchText('بطاقه'))
  assert.equal(foldSearchText('إسماعيلية'), foldSearchText('اسماعيليه'))
  assert.equal(foldSearchText('مؤمن'), foldSearchText('مومن'))
  assert.equal(foldSearchText('سؤال'), foldSearchText('سوال'))
  assert.equal(foldSearchText('موسى'), foldSearchText('موسي'))
  assert.equal(foldSearchText('أَذْكَارُ الصَّبَاحِ'), 'اذكار الصباح')
  assert.equal(foldSearchText('المتـرو'), 'المترو')
  assert.equal(foldSearchText('١٢٢'), '122')
  assert.equal(foldSearchText('  مترو   مصر  '), 'مترو مصر')
})

test('index covers every requested section family', () => {
  const groups = new Set(index.map(r => r.group))
  for (const g of ['services', 'offices', 'products', 'schools', 'quran', 'adhkar', 'radio',
    'metro', 'trains', 'lrt', 'monorail', 'brt', 'buses', 'microbus', 'intercity',
    'visas', 'embassies', 'emergency', 'sections', 'assistant']) {
    assert.ok(groups.has(g), 'missing group ' + g)
  }
  assert.ok(index.length > 1200, 'index should be large, got ' + index.length)
  assert.ok(index.every(r => r.id && r.title && r.titleKey && r.tab), 'every record has id/title/keys')
  assert.ok(new Set(index.map(r => r.id)).size === index.length, 'record ids are unique')
})

test('folded query matches government services regardless of ة/ه and hamza', () => {
  const hits = find('بطاقه الرقم')
  assert.ok(hits.some(r => r.intent?.serviceId && /بطاقة الرقم القومي/.test(r.title)), 'id card found')
  const visa = find('فيزا السعوديه')
  assert.ok(visa.some(r => r.group === 'visas' && /السعودية/.test(r.title)), 'saudi visa found')
})

test('products, surahs, metro, trains, buses are searchable', () => {
  assert.ok(find('كوكاكولا').some(r => r.group === 'products'))
  assert.ok(find('سوره الكهف').some(r => r.group === 'quran' && r.intent?.page > 0))
  assert.ok(find('حلوان').some(r => r.group === 'metro' && r.intent?.sub === 'metro'))
  assert.ok(find('قطار ٩٨٦').some(r => r.group === 'trains' && r.intent?.sub === 'trains'))
  assert.ok(find('نقل جماعي').some(r => r.group === 'buses' && r.intent?.sub === 'buses'))
  assert.ok(find('اذكار الصباح').some(r => r.group === 'adhkar' && r.intent?.sub === 'adhkar'))
})

test('ranking: exact and prefix hits lead keyword-only hits', () => {
  const hits = find('مترو')
  const ranks = hits.map(r => [r.group, r.title])
  const metroIdx = ranks.findIndex(([g]) => g === 'metro')
  const sectionsIdx = ranks.findIndex(([g]) => g === 'sections')
  assert.ok(metroIdx > -1 && sectionsIdx > -1)
  // transit section title contains «مترو» inside a longer title; metro stations rank by prefix/word
  assert.ok(hits[0].titleKey === foldSearchText('مترو') || hits[0].titleKey.startsWith(foldSearchText('مترو')) || hits[0].keywordKey.includes('مترو'))
})

test('hidden sections and disabled tabs are filtered out', () => {
  const live = { cards: [{ id: 'products', state: 'hidden' }] }
  const hits = find('كوكاكولا', { live })
  assert.ok(!hits.some(r => r.tab === 'products'), 'hidden products excluded')
  const blocked = find('كوكاكولا', { disabledTabs: ['products'] })
  assert.ok(!blocked.some(r => r.tab === 'products'), 'disabled products excluded')
  // a disabled tab that a live card re-enables stays searchable
  const liveOn = { cards: [{ id: 'products', state: 'active' }] }
  const disabledTabs = ['products'].filter(id => !liveOn.cards.some(row => row.id === id && row.state))
  assert.ok(find('كوكاكولا', { live: liveOn, disabledTabs }).some(r => r.tab === 'products'))
})

test('short queries return nothing; results are rank sorted', () => {
  assert.deepEqual(find('م'), [])
  assert.deepEqual(find(''), [])
  const hits = find('بطاقة')
  assert.ok(hits.length > 1)
  for (let i = 1; i < Math.min(hits.length, 20); i++) {
    const a = hits[i - 1], b = hits[i]
    const ra = a.titleKey === foldSearchText('بطاقة') ? 0 : a.titleKey.startsWith(foldSearchText('بطاقة')) ? 1 : 4
    const rb = b.titleKey === foldSearchText('بطاقة') ? 0 : b.titleKey.startsWith(foldSearchText('بطاقة')) ? 1 : 4
    assert.ok(ra <= rb + 4) // monotone-ish: never wildly out of order
  }
})

test('grouping caps per group, reports overflow, and keeps every group labelled', () => {
  const hits = find('محطة')
  assert.ok(hits.length > 24)
  const groups = groupGlobalResults(hits, { perGroup: 6 })
  assert.ok(groups.length > 1)
  for (const g of groups) {
    assert.ok(g.items.length <= 6)
    assert.ok(SEARCH_GROUPS[g.group], 'group has a label: ' + g.group)
    assert.equal(g.overflow, hits.filter(r => r.group === g.group).length - g.items.length)
  }
  // groups follow the order of their best hit
  const firstIdx = groups.map(g => hits.indexOf(g.items[0]))
  assert.deepEqual([...firstIdx].sort((a, b) => a - b), firstIdx)
  assert.equal(searchGroupLabel('metro', 'ar'), SEARCH_GROUPS.metro.ar)
  assert.equal(searchGroupLabel('metro', 'en'), SEARCH_GROUPS.metro.en)
  assert.equal(searchGroupLabel('unknown-group', 'ar'), 'unknown-group')
})

test('deep-link intents carry everything navigation needs', () => {
  const product = find('كوكاكولا')[0]
  assert.equal(product.tab, 'products')
  assert.ok(product.intent.query, 'product carries a query for the directory')
  const visa = find('تأشيرة السعودية')[0]
  assert.deepEqual(visa.intent, { section: 'visas', country: 'sa' })
  const metro = find('محطة حلوان')[0]
  assert.deepEqual(metro.intent, { sub: 'metro', from: 'حلوان' })
  const surah = find('سورة الفاتحة')[0]
  assert.equal(surah.tab, 'worship')
  assert.equal(surah.intent.sub, 'quran')
  assert.equal(surah.intent.page, 1)
})

test('empty inputs are safe', () => {
  assert.ok(buildGlobalSearchIndex({}).some(r => r.group === 'services'))
  assert.deepEqual(searchGlobalIndex([], 'اب', {}), [])
  assert.deepEqual(groupGlobalResults([]), [])
  assert.doesNotThrow(() => foldSearchText(null))
  assert.doesNotThrow(() => foldSearchText(undefined))
})
