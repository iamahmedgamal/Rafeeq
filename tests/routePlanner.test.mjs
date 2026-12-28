// اختبارات مسار «منين لفين»: الجمل اللي شخص بيكتبها فعلًا، والجواب اللي بيرجع،
// والاعترافات اللي لازم تظهر بدل ما نخترع رقم أو خط.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  answerRouteQuery, parseRouteQuery, resolvePlace, foldRouteText, latinDigits, placeKey, routeNetworkStats, metroFareForStations} from '../src/utils/routePlanner.js'
// The hub count is not a number anyone types: the planner counts the micobus hub table it reads,
// so the test asks that same table. A literal here went stale the moment the transit data grew.
import { MICROBUS_HUBS } from '../src/data/transit.js'

const ARABIC_INDIC = /[٠-٩۰-۹]/

test('الشبكة اتبنت من بيانات الشجرة', () => {
  const stats = routeNetworkStats()
  assert.ok(stats.nodes > 250, 'nodes: ' + stats.nodes)
  assert.equal(stats.hubs, MICROBUS_HUBS.length, 'hubs: ' + MICROBUS_HUBS.length)
  // Corridor 910 was merged into 912 because the 2021 and 2025 editions printed the same route twice, removed rather than hidden.
  assert.equal(stats.busLines, 640)
  assert.equal(stats.tips, 18)
})

test('«من الجيزة للمعادي»: مترو الخط التاني للسادات وتحويل للخط الأول', () => {
  const answer = answerRouteQuery('من الجيزة للمعادي')
  assert.equal(answer.status, 'ok')
  const metro = answer.legs.filter(leg => leg.mode === 'metro')
  assert.equal(metro.length, 2)
  assert.equal(metro[0].line, 'line2')
  assert.equal(metro[0].from, 'الجيزة')
  assert.equal(metro[0].to, 'السادات')
  assert.equal(metro[1].line, 'line1')
  assert.equal(metro[1].to, 'المعادي')
  assert.equal(answer.totalFare, 12)
  assert.ok(answer.totalMinutes > 20 && answer.totalMinutes < 45)
  assert.match(answer.sentence, /السادات/)
  assert.match(answer.sentence, /المعادي/)
})

test('«أروح المعادي» من غير موقع: بيقول اللي بيوصلها ويسأل عن البداية', () => {
  const answer = answerRouteQuery('أروح المعادي')
  assert.equal(answer.status, 'needs-origin')
  assert.match(answer.sentence, /مترو الخط الأول/)
  assert.ok(answer.unknowns.length >= 1)
})

test('«أروح المعادي» مع موقع الجهاز: مسار كامل من أقرب محطة', () => {
  const answer = answerRouteQuery('أروح المعادي', { originPoint: { lat: 30.0131, lng: 31.2089 } })
  assert.equal(answer.status, 'ok')
  assert.match(answer.sentence, /أقرب محطة/)
  assert.equal(answer.legs[0].from, 'الجيزة')
  assert.equal(answer.legs.at(-1).to, 'المعادي')
})

test('«مواصلات المعادي»: بيسرد الوسايل اللي بتوصلها', () => {
  const answer = answerRouteQuery('مواصلات المعادي')
  assert.equal(answer.status, 'needs-origin')
  assert.match(answer.sentence, /مترو الخط الأول/)
  assert.match(answer.sentence, /أتوبيس/)
})

test('«أرخص طريقة»: أرخص أجرة معلنة أولًا', () => {
  const answer = answerRouteQuery('أرخص طريقة')
  assert.equal(answer.status, 'cheapest-overview')
  assert.equal(answer.rows[0].fare, 5)
  assert.match(answer.sentence, /الأتوبيس الترددي/)
  assert.match(answer.sentence, /5 ج/)
})

test('البديل بخط الأتوبيس بيرجع بيانات منظمة، مش جوه الجملة', () => {
  // The M10 route was corrected on 15 December 2026: it never served Giza-Maadi, so the planner no longer offers it
  // there. The query moved to a pair a published line does serve, and the assertions stay on the structured shape.
  const answer = answerRouteQuery('من التحرير لحدائق الأهرام')
  assert.ok(Array.isArray(answer.alternatives) && answer.alternatives.length > 0)
  const bus = answer.alternatives[0]
  assert.equal(bus.mode, 'bus')
  // The M lines are their own rows now, so the Cairo collective one prints with its operator in front of the number
  // («نقل جماعي M7») instead of a bare «M7» - the screen shows the operator beside the badge, and the planner keeps
  // the same text so the two M7 lines cannot look identical. The assertion follows that shape.
  assert.ok(answer.alternatives.some(a => /(?:^|\s)M\d+$/.test(a.line)), 'خط مواصلات مصر المصحح يظهر كبديل منظم')
  assert.equal(bus.scheduleKnown, false)
  assert.doesNotMatch(answer.sentence, /وفيه كمان خط أتوبيس/, 'البديل ما يتكررش في الجملة')
})

test('الأرقام لاتينية في كل الجواب', () => {
  const queries = [
    'أروح المعادي', 'من الجيزة للمعادي', 'مواصلات المعادي', 'أرخص طريقة',
    'من حلوان للمرج', 'من الجيزة لرمسيس', 'من رمسيس للتجمع الخامس', 'من المنيب للهرم',
    'أرخص طريقة من الجيزة للمعادي', 'من المعادي لـ6 اكتوبر'
  ]
  for (const query of queries) {
    const answer = answerRouteQuery(query)
    assert.ok(answer, query)
    assert.doesNotMatch(answer.sentence, ARABIC_INDIC, query)
    assert.doesNotMatch(JSON.stringify(answer.legs || []), ARABIC_INDIC, query)
  }
})

test('الاسم اللي ينفع أكتر من حاجة بيتسأل عليه، مش بيتخمن', () => {
  const answer = answerRouteQuery('من شبرا للعتبة')
  assert.equal(answer.status, 'ambiguous')
  assert.ok(answer.candidates.length > 1)
  assert.match(answer.sentence, /تقصد أنهي واحدة/)
})

test('الاسم اللي مش في البيانات بيقول مش عارف', () => {
  const answer = answerRouteQuery('من الجيزة لزيمبابوي')
  assert.equal(answer.status, 'unknown-place')
  assert.match(answer.sentence, /مش عارف/)
})

test('الميكروباص اقتراح: من غير زمن ومن غير سعر مخترع', () => {
  const answer = answerRouteQuery('من رمسيس للتجمع الخامس')
  assert.equal(answer.status, 'ok')
  const microbus = answer.legs.find(leg => leg.mode === 'microbus')
  assert.ok(microbus, 'microbus leg')
  assert.equal(microbus.minutes, null)
  assert.equal(microbus.certainty, 'suggestion')
  assert.equal(answer.totalMinutes, null)
  assert.match(answer.sentence, /مش منشورة/)
})

test('نصيحة التنقل المجتمعية بتتقال مع مصدرها وتحذيرها', () => {
  const answer = answerRouteQuery('من المقطم لجسر السويس')
  assert.equal(answer.status, 'ok')
  assert.match(answer.sentence, /ميكروباص/)
  assert.ok(answer.unknowns.some(text => /تعليقات/.test(text)))
  assert.ok(answer.source)
})

test('محطة لسه ما اتفتحتش ما بتدخلش حساب المسار', () => {
  // حدائق الأشجار على الخط الرابع (قيد التنفيذ) — مفيش ميكروباص ولا محطة بديلة بالاسم ده.
  const resolved = resolvePlace('حدائق الأشجار')
  assert.equal(resolved.status, 'not-open')
  const answer = answerRouteQuery('من الجيزة لحدائق الأشجار')
  assert.equal(answer.status, 'not-open')
  assert.match(answer.sentence, /ما اتفتحتش/)
  // حدائق الأهرام اسمها موجود في خط ميكروباص من الجيزة، فبتتجاوب بميكروباص مش بمحطة الخط الرابع.
  const byMicrobus = answerRouteQuery('من الجيزة لحدائق الأهرام')
  assert.ok(!byMicrobus.legs?.some(leg => leg.line === 'line4'))
})

test('طي النص والأرقام', () => {
  assert.equal(foldRouteText('المعادى'), 'المعادي')
  assert.equal(foldRouteText('٦ أكتوبر'), '6 اكتوبر')
  assert.equal(latinDigits('١٢ ج'), '12 ج')
})

test('تحليل الجملة: من/إلى بالعامية والفصحى', () => {
  assert.equal(parseRouteQuery('من الجيزة للمعادي').kind, 'route')
  assert.equal(parseRouteQuery('من الجيزة إلى المعادي').kind, 'route')
  assert.equal(parseRouteQuery('أروح المعادي').kind, 'to-only')
  assert.equal(parseRouteQuery('إزاي أروح المعادي من الجيزة').kind, 'route')
  assert.equal(parseRouteQuery('أرخص طريقة').kind, 'cheapest-any')
  assert.equal(parseRouteQuery('المصحف').kind, 'none')
})

test('الأماكن المتكررة بصيغ مختلفة بتتقارن بمجموعة الكلمات مش بالنص', () => {
  // «الدقي والمهندسين» و«المهندسين والدقي» نفس المكان، وكذلك ميدان لبنان بصيغتيه.
  assert.equal(placeKey('الدقي والمهندسين'), placeKey('المهندسين والدقي'))
  assert.equal(placeKey('ميدان لبنان (المهندسين)'), placeKey('ميدان لبنان والمهندسين'))
  assert.notEqual(placeKey('شبرا الخيمة'), placeKey('شبرا وإمبابة'))
})

test('«من المهندسين للمعادي»: الاختيارات أماكن مختلفة مش نفس المكان بصيغتين', () => {
  const answer = answerRouteQuery('من المهندسين للمعادي')
  assert.equal(answer.status, 'ambiguous')
  const keys = answer.candidates.map(c => placeKey(c.name))
  assert.equal(new Set(keys).size, keys.length, 'candidates: ' + answer.candidates.map(c => c.name).join(' / '))
  assert.equal(answer.candidates.length, 2)
  // الجملة اللي في الصندوق الكهرماني لازم تكون جملة كاملة، مش كلمتين ملزوقين.
  assert.deepEqual(answer.unknowns, ['اختار اللي يناسبك وأنا أحدد المسار على الأرجح — المسار الغلط أسوأ من السؤال.'])
})

test('«من شبرا للعتبة»: شبرا الخيمة بتظهر مرة واحدة', () => {
  const answer = answerRouteQuery('من شبرا للعتبة')
  assert.equal(answer.status, 'ambiguous')
  assert.ok(answer.candidates.length <= 4)
  const keys = answer.candidates.map(c => placeKey(c.name))
  assert.equal(new Set(keys).size, keys.length)
  assert.equal(answer.candidates.filter(c => /شبرا الخيمة/.test(c.name)).length, 1)
})

test('الافتراض بيتقال لما الاسم قريب مش مطابق، ومع أي شكل جواب', () => {
  // «شيراتون القاهره» مش اسم عقدة، بس بيوصل لمحطة «مصر الجديدة وشيراتون».
  const answer = answerRouteQuery('من الجيزة لشيراتون القاهره')
  assert.equal(answer.status, 'ok')
  assert.equal(answer.assumption, 'فهمت إنك تقصد مصر الجديدة وشيراتون كوجهة.')
  // ومفيش افتراض لما الاسم مطابق بالظبط.
  assert.equal(answerRouteQuery('من الجيزة للمعادي').assumption, undefined)
  // والافتراض بيظهر كمان لما مفيش مسار: هو حقيقة عن الاسم مش عن المسار.
  const noRoute = answerRouteQuery('من شارع النيل للمعادي')
  assert.equal(noRoute.assumption, 'فهمت إنك تقصد موقف شارع النيل كبداية.')
})

test('العملة «ج.م» زي باقي التطبيق، ومفيش «ج» لوحدها في نص المستخدم', () => {
  for (const q of ['من الجيزة للمعادي', 'من رمسيس للتجمع الخامس', 'أرخص طريقة', 'من حلوان للمرج']) {
    const answer = answerRouteQuery(q)
    const text = [answer.sentence, ...(answer.unknowns || [])].join(' ')
    assert.ok(!/(^|\s)ج(?!\.م)(\s|$|،|\.)/.test(text), 'bare ج in: ' + text.slice(0, 80))
  }
  assert.match(answerRouteQuery('من الجيزة للمعادي').sentence, /12 ج\.م/)
})

test('منطقة معروفة من مسارات الأتوبيس بس: بنقول الخطوط بدل «مش عارف»', () => {
  // «البساتين» مش محطة ولا موقف، بس فيه خطوط نقل عام بتمر عليها في وثيقة الخطوط.
  const answer = answerRouteQuery('أروح البساتين')
  assert.equal(answer.status, 'area')
  assert.match(answer.sentence, /البساتين/)
  assert.match(answer.sentence, /نقل جماعي|هيئة النقل العام/)
  assert.ok(answer.unknowns.length > 0, 'لازم يقول إن ده من مسارات الخطوط مش من موقف')
  assert.doesNotMatch(answer.sentence, ARABIC_INDIC)
  // اسم المنطقة زي ما الشخص كتبه، مش بالشكل المطوي.
  assert.doesNotMatch(answer.sentence, /القلعه|السيده|العجوزه/)
  assert.match(answerRouteQuery('أروح القلعة').sentence, /«القلعة»/)
})

test('«من البساتين للزمالك»: منطقتين، بنسمّي الاتنين ونقول مفيش خط مشترك', () => {
  const answer = answerRouteQuery('من البساتين للزمالك')
  assert.equal(answer.status, 'area')
  assert.match(answer.sentence, /«البساتين»/)
  assert.match(answer.sentence, /«الزمالك»/)
  assert.match(answer.sentence, /مفيش خط واحد/)
})

test('«من المعادي للبساتين»: طرف معروف وطرف منطقة، بنقول مفيش مسار محسوب', () => {
  const answer = answerRouteQuery('من المعادي للبساتين')
  assert.equal(answer.status, 'area')
  assert.match(answer.sentence, /مفيش مسار محسوب من «المعادي» لـ«البساتين»/)
})

test('سؤال عن وسيلة من غير مكان نعرفه ما بيرجّعش فاضي ولا بيرمي', () => {
  // «مواصلات الشرابية»: الاسم مش في الفهرس، وكان بيرمي TypeError قبل كده.
  for (const q of ['مواصلات الشرابية', 'أروح الشرابية', 'مواصلات']) {
    const answer = answerRouteQuery(q)
    assert.ok(answer, 'جواب موجود لـ ' + q)
    assert.ok(['unknown-place', 'needs-place'].includes(answer.status), q + ' → ' + answer.status)
    assert.doesNotMatch(answer.sentence, ARABIC_INDIC)
  }
  assert.match(answerRouteQuery('أروح الشرابية').sentence, /«الشرابية»/)
  assert.match(answerRouteQuery('مواصلات').sentence, /محتاج أعرف المكان/)
  // «أرخص طريقة» لسه بترجّع مقارنة الأرخص، مش سؤال عن المكان.
  assert.equal(answerRouteQuery('أرخص طريقة').status, 'cheapest-overview')
})

test('metro tiers are the four the governorate page publishes, and nothing above 39 stations', () => {
  assert.equal(metroFareForStations(1), 10)
  assert.equal(metroFareForStations(9), 10)
  assert.equal(metroFareForStations(10), 12)
  assert.equal(metroFareForStations(23), 15)
  assert.equal(metroFareForStations(24), 20)
  assert.equal(metroFareForStations(39), 20)
  assert.equal(metroFareForStations(40), null, 'no ticket above 39 stations is published, so there is no price')
})

test('a metro price names the page it came from and the day it was read', () => {
  const answer = answerRouteQuery('من الجيزة للمعادي')
  assert.equal(answer.status, 'ok')
  assert.match(answer.sentence, /التذاكر حوالي \d+ ج\.م/)
  assert.match(answer.sentence, /بوابة محافظة القاهرة/)
  assert.match(answer.sentence, /آخر تحديث على الصفحة: يونيو 2026/)
  // The day the page was read reaches the reader in words like every other day on a screen, not 09/12/2026. Ahmed, 9 Dec.
  assert.match(answer.sentence, /تاريخ القراءة: 10 ديسمبر 2026/)
})
