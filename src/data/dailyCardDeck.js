// بطاقات رفيق اليومية.
//
// البطاقات اللي جاية من بيانات التطبيق مش مكتوبة بالإيد: بتتحسب من ملفات البيانات نفسها وقت التحميل —
// الرقم من feeEgp، وتاريخ القراءة من feesReadAt (أو checkedAt بتاع الخدمة لو الرسوم ملهاش تاريخ قراءة)،
// والصفحة من source بتاع الصف. يعني لو الرسم اتغيّر في البيانات، البطاقة بتتغيّر معاه في نفس اللحظة،
// ومستحيل بطاقة تفضل بتنشر رقم قديم وتاريخ قراءة جديد.
//
// الآيات من القرآن بنصها ورقمها ورابطها، وواحدة من كل خمس بطاقات تقريبًا. الباقي من بيانات رفيق نفسها.
// أي بطاقة جديدة تتضاف هنا لازم يكون معاها صفحة مصدر وتاريخ قراءة، ومفيش رقم من غير صف في البيانات.
import { BUILTIN } from './services.js'
import { SERVICE_RESEARCH } from './serviceResearch.js'

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩'
const latin = value => String(value ?? '').replace(/[\u0660-\u0669]/g, digit => String(ARABIC_INDIC.indexOf(digit)))
const clean = value => latin(value).replace(/\s+/g, ' ').trim()
const feeText = value => String(value).replace(/\.0+$/, '')
const isDay = value => /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))
const isPage = value => /^https:\/\/[^\s]+$/.test(String(value || ''))
const PALETTES = ['nile', 'sand', 'sea', 'night']
const paletteAt = index => PALETTES[index % PALETTES.length]

// «وزارة الداخلية: الإدارة العامة للجوازات…» ← «وزارة الداخلية». ده اللي بيتكتب على البطاقة كاسم الجهة.
const authority = service => {
  const text = clean(service?.source || service?.name || '')
  return (text.split(/[:،]/)[0] || text).trim().slice(0, 40)
}
const serviceName = service => clean(service?.name || service?.id || '')

const services = new Map(BUILTIN.map(service => [service.id, service]))

// بطاقات الرسوم: صف واحد من البيانات لكل بطاقة، والرقم هو اللي في الصف نفسه مش مجموع محسوب.
const feeRows = []
const seenFees = new Set()
for (const [serviceId, rows] of Object.entries(SERVICE_RESEARCH)) {
  const service = services.get(serviceId)
  if (!service) continue
  for (const row of rows || []) {
    for (const option of row?.options || []) {
      if (option?.feeState !== 'official' || !(option.feeEgp > 0)) continue
      const source = option.source || service.sourceUrl
      const readOn = service.feesReadAt || option.checkedAt
      if (!isPage(source) || !isDay(readOn)) continue
      const label = clean(option.label)
      // نفس الرقم لنفس الفئة في خدمتين (جواز السفر وتجديده) بطاقة واحدة، مش بطاقتين بتواريخ مختلفة.
      const key = [clean(row.type), label, feeText(option.feeEgp)].join('|')
      if (seenFees.has(key)) continue
      seenFees.add(key)
      const parts = Array.isArray(option.feeParts)
        ? option.feeParts.map(part => ({ amount: Number(part?.amount), label: clean(part?.label || '') })).filter(part => part.amount > 0)
        : null
      feeRows.push({ serviceId, service, type: clean(row.type), label, fee: feeText(option.feeEgp), parts: parts && parts.length > 1 ? parts : null, source, readOn })
    }
  }
}

// العنوان لازم يفرّق البطاقات عن بعض: «رسوم شهادة تحركات» لوحدها بتتكرر بأرقام مختلفة. الفئة اللي جوه
// النص بتطلع للعنوان، ولو الاسم لوحده مش كفاية (جواز السفر فيه أول مرة وتجديد وبدل فاقد وطفل) بندخل
// نوع الطلب كمان.
const titleCounts = new Map()
for (const row of feeRows) {
  const base = `${serviceName(row.service)} — ${row.label}`
  titleCounts.set(base, (titleCounts.get(base) || 0) + 1)
}
const feeCards = feeRows.map((row, position) => {
  const base = `${serviceName(row.service)} — ${row.label}`
  const title = titleCounts.get(base) > 1 && row.type ? `${serviceName(row.service)} — ${row.type} — ${row.label}` : base
  const addOn = /إضافة|زيادة|على الرسم/.test(row.label)
  return {
    id: `fee-${row.serviceId}-${position + 1}`,
    title,
    // الرقم اللي على الصفحة بيتكتب لوحده. ولو الرقم مجموع (رسم + خدمة اختيارية)، بنكتب الجمع بعناصره
    // على البطاقة، لأن «المعلن على صفحة الجهة» ما ينفعش يبقى حاصل جمع احنا حسبناه.
    body: row.parts
      ? `${row.parts.map(part => `${feeText(part.amount)}${part.label ? ' ' + part.label : ' جنيه'}`).join(' + ')} = ${row.fee} جنيه مصري.`
      : addOn
        ? `زيادة اختيارية على الرسم: ${row.fee} جنيه مصري.`
        : `الرسم المعلن على صفحة الجهة: ${row.fee} جنيه مصري.`,
    kind: 'information',
    source: row.source,
    sourceName: authority(row.service),
    attribution: `${authority(row.service)} · قراءة ${row.readOn}`,
    verifiedOn: row.readOn
  }
})

// بطاقات الأوراق المطلوبة: نص الأوراق زي ما هو في بيانات الخدمة، ومصدر الخدمة وتاريخ قراءتها.
// البنود اللي بتقول «مفيش قائمة منشورة» مش مستندات، ومش بتتحول لبطاقة.
const skipDoc = /لا توجد|لا يعرض|غير مدرج|غير متاح|مش منزّل|بدون مستندات|لا تنطبق|لم تظهر|لم نتحقق|لم تتحقق|لم نثبت|لا يوجد في قسم المستندات/
const docLine = text => {
  const sentence = clean(text).split(/\.|؛/)[0].trim()
  const line = sentence.length > 20 ? sentence : clean(text)
  return line.length <= 130 ? line : `${line.slice(0, 130).replace(/\s+\S*$/, '')}…`
}
const docCards = []
for (const service of BUILTIN) {
  if (docCards.length >= 30) break
  const docs = (service.docs || []).map(clean).filter(text => text.length > 15 && !skipDoc.test(text))
  if (!docs.length || !isPage(service.sourceUrl) || !isDay(service.checkedAt)) continue
  docCards.push({
    id: `doc-${service.id}`,
    title: `الأوراق المطلوبة: ${serviceName(service)}`,
    body: `${docs.slice(0, 2).map(docLine).join(' · ')}${docs.length > 2 ? ' · وغيرها على الصفحة.' : ''}`,
    kind: 'information',
    source: service.sourceUrl,
    sourceName: authority(service),
    attribution: `${authority(service)} · قراءة ${service.checkedAt}`,
    verifiedOn: service.checkedAt
  })
}

// الآيات: النص من quran.com بنصه، ورقم السورة والآية في الرابط والمعرّف.
// تاريخ آخر مطابقة لنص كل آية مع الصفحة المنشورة (api.alquran.cloud · الرسم العثماني).
// البطاقة بتعرضه على وشها زي بطاقات البيانات، عشان كل بطاقة تقول صفحتها وامتى اتقرت.
const QURAN_READ_ON = '2026-12-08'
const QURAN_CARDS = [
  { id: 'quran-2-152', title: 'ذكر وشكر', body: 'فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ', attribution: 'البقرة · الآية 152', source: 'https://quran.com/2/152' },
  { id: 'quran-3-139', title: 'لا تهن', body: 'وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ', attribution: 'آل عمران · الآية 139', source: 'https://quran.com/3/139' },
  { id: 'quran-6-17', title: 'الخير والضر بيد الله', body: 'وَإِن يَمْسَسْكَ ٱللَّهُ بِضُرٍّ فَلَا كَاشِفَ لَهُۥٓ إِلَّا هُوَ ۖ وَإِن يَمْسَسْكَ بِخَيْرٍ فَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ', attribution: 'الأنعام · الآية 17', source: 'https://quran.com/6/17' },
  { id: 'quran-13-28', title: 'طمأنينة الذكر', body: 'ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ', attribution: 'الرعد · الآية 28', source: 'https://quran.com/13/28' },
  { id: 'quran-17-35', title: 'الكيل والميزان', body: 'وَأَوْفُوا۟ ٱلْكَيْلَ إِذَا كِلْتُمْ وَزِنُوا۟ بِٱلْقِسْطَاسِ ٱلْمُسْتَقِيمِ ۚ ذَٰلِكَ خَيْرٌ وَأَحْسَنُ تَأْوِيلًا', attribution: 'الإسراء · الآية 35', source: 'https://quran.com/17/35' },
  { id: 'quran-29-69', title: 'المجاهدة', body: 'وَٱلَّذِينَ جَـٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلْمُحْسِنِينَ', attribution: 'العنكبوت · الآية 69', source: 'https://quran.com/29/69' },
  { id: 'quran-33-21', title: 'أسوة حسنة', body: 'لَّقَدْ كَانَ لَكُمْ فِى رَسُولِ ٱللَّهِ أُسْوَةٌ حَسَنَةٌ لِّمَن كَانَ يَرْجُوا۟ ٱللَّهَ وَٱلْيَوْمَ ٱلْـَٔاخِرَ وَذَكَرَ ٱللَّهَ كَثِيرًا', attribution: 'الأحزاب · الآية 21', source: 'https://quran.com/33/21' },
  { id: 'quran-39-53', title: 'لا تقنط', body: 'قُلْ يَـٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ', attribution: 'الزمر · الآية 53', source: 'https://quran.com/39/53' },
  { id: 'quran-47-7', title: 'انصر الله', body: 'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِن تَنصُرُوا۟ ٱللَّهَ يَنصُرْكُمْ وَيُثَبِّتْ أَقْدَامَكُمْ', attribution: 'محمد · الآية 7', source: 'https://quran.com/47/7' },
  { id: 'quran-62-10', title: 'ابتغ من فضل الله', body: 'فَإِذَا قُضِيَتِ ٱلصَّلَوٰةُ فَٱنتَشِرُوا۟ فِى ٱلْأَرْضِ وَٱبْتَغُوا۟ مِن فَضْلِ ٱللَّهِ وَٱذْكُرُوا۟ ٱللَّهَ كَثِيرًا لَّعَلَّكُمْ تُفْلِحُونَ', attribution: 'الجمعة · الآية 10', source: 'https://quran.com/62/10' },
  { id: 'quran-90-4', title: 'كبد', body: 'لَقَدْ خَلَقْنَا ٱلْإِنسَـٰنَ فِى كَبَدٍ', attribution: 'البلد · الآية 4', source: 'https://quran.com/90/4' },
  { id: 'quran-99-8', title: 'مثقال ذرة شر', body: 'وَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ شَرًّا يَرَهُۥ', attribution: 'الزلزلة · الآية 8', source: 'https://quran.com/99/8' }
].map(card => ({ ...card, kind: 'devotional', attribution: `${card.attribution} · قراءة ${QURAN_READ_ON}`, verifiedOn: QURAN_READ_ON }))

// الترتيب: بيانات التطبيق، وآية كل خمس بطاقات. البطاقة بتتغيّر كل يوم بترتيب ثابت على التقويم
// (شوف dailyCardOn في src/utils/dailyCards.js)، والدورة طول الديك.
const QURAN_EVERY = 5
const mixed = []
let nextVerse = 0
const dataCards = [...feeCards, ...docCards]
for (let index = 0; index < dataCards.length; index += 1) {
  mixed.push(dataCards[index])
  if ((index + 1) % QURAN_EVERY === 0 && nextVerse < QURAN_CARDS.length) mixed.push(QURAN_CARDS[nextVerse++])
}
while (nextVerse < QURAN_CARDS.length) mixed.push(QURAN_CARDS[nextVerse++])

export const DAILY_CARD_DECK = Object.freeze(mixed.map((card, index) => ({ ...card, palette: paletteAt(index) })))