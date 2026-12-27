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
    // 27 Dec 2026: the read date was appended here, so every fee card carried «· قراءة 8 ديسمبر 2026» on the card face -
    // a line about our own reading, in the field that names the source. The date has its own field (verifiedOn below).
    attribution: authority(row.service),
    verifiedOn: row.readOn
  }
})

// بطاقات الأوراق المطلوبة: نص الأوراق زي ما هو في بيانات الخدمة، ومصدر الخدمة وتاريخ قراءتها.
// البنود اللي بتقول «مفيش قائمة منشورة» مش مستندات، ومش بتتحول لبطاقة.
const skipDoc = /لا توجد|لا يعرض|غير مدرج|غير متاح|مش منزّل|بدون مستندات|لا تنطبق|لم تظهر|لم نتحقق|لم تتحقق|لم نثبت|لا يوجد في قسم المستندات/
// A document line is read on a card, so it stops on a complete sentence, or on the last comma of the first
// sentence when that sentence is long: the old cut at 130 characters ended lines mid-clause ("… 25% في…"),
// which reads as broken data rather than a summary.
const docLine = text => {
  const full = clean(text)
  const sentence = full.split(/\.|؛/)[0].trim()
  const line = (sentence.length > 20 ? sentence : full).replace(/^\d+\s*[-.)]\s*/, '')
  if (line.length <= 140) return line
  const head = line.slice(0, 140)
  const comma = Math.max(head.lastIndexOf('،'), head.lastIndexOf(','))
  return `${(comma > 60 ? head.slice(0, comma) : head.replace(/\s+\S*$/, '')).trim()}…`
}
const docCards = []
for (const service of BUILTIN) {
  if (docCards.length >= 90) break
  const docs = (service.docs || []).map(clean).filter(text => text.length > 15 && !skipDoc.test(text))
  if (!docs.length || !isPage(service.sourceUrl) || !isDay(service.checkedAt)) continue
  docCards.push({
    id: `doc-${service.id}`,
    title: `الأوراق المطلوبة: ${serviceName(service)}`,
    // One document per line with its own number: joined with «·» the numbers ran inside the sentence and the
    // two documents read as one long broken line.
    body: `${docs.slice(0, 2).map((doc, index) => `${index + 1}. ${docLine(doc)}`).join('\n')}${docs.length > 2 ? '\nوغيرها على الصفحة.' : ''}`,
    kind: 'information',
    source: service.sourceUrl,
    sourceName: authority(service),
    // Same rule as the fee cards: the attribution names the authority, and the read date stays in verifiedOn.
    attribution: authority(service),
    verifiedOn: service.checkedAt
  })
}

// الآيات: النص من quran.com بنصه، ورقم السورة والآية في الرابط والمعرّف.
// تاريخ آخر مطابقة لنص كل آية مع الصفحة المنشورة (api.alquran.cloud · الرسم العثماني).
// البطاقة بتعرضه على وشها زي بطاقات البيانات، عشان كل بطاقة تقول صفحتها وامتى اتقرت.
const QURAN_READ_ON = '2026-12-08'
// الآيات الجديدة اتقرت من نفس المصحف يوم 9 ديسمبر 2026، فالتاريخ متخزن مرة واحدة هنا وكل بطاقة بتاخده منه.
const QURAN_LATE_READ = { checkedAt: '2026-12-09' }
const QURAN_CARDS = [
  { id: 'quran-2-152', title: 'ذكر وشكر', body: 'فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ', attribution: '(سورة البقرة، آية 152)', source: 'https://quran.com/2/152' },
  { id: 'quran-3-139', title: 'لا تهن', body: 'وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ', attribution: '(سورة آل عمران، آية 139)', source: 'https://quran.com/3/139' },
  { id: 'quran-6-17', title: 'الخير والضر بيد الله', body: 'وَإِن يَمْسَسْكَ ٱللَّهُ بِضُرٍّ فَلَا كَاشِفَ لَهُۥٓ إِلَّا هُوَ ۖ وَإِن يَمْسَسْكَ بِخَيْرٍ فَهُوَ عَلَىٰ كُلِّ شَىْءٍ قَدِيرٌ', attribution: '(سورة الأنعام، آية 17)', source: 'https://quran.com/6/17' },
  { id: 'quran-13-28', title: 'طمأنينة الذكر', body: 'ٱلَّذِينَ ءَامَنُوا۟ وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ ٱللَّهِ ۗ أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ', attribution: '(سورة الرعد، آية 28)', source: 'https://quran.com/13/28' },
  { id: 'quran-17-35', title: 'الكيل والميزان', body: 'وَأَوْفُوا۟ ٱلْكَيْلَ إِذَا كِلْتُمْ وَزِنُوا۟ بِٱلْقِسْطَاسِ ٱلْمُسْتَقِيمِ ۚ ذَٰلِكَ خَيْرٌ وَأَحْسَنُ تَأْوِيلًا', attribution: '(سورة الإسراء، آية 35)', source: 'https://quran.com/17/35' },
  { id: 'quran-29-69', title: 'المجاهدة', body: 'وَٱلَّذِينَ جَـٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلْمُحْسِنِينَ', attribution: '(سورة العنكبوت، آية 69)', source: 'https://quran.com/29/69' },
  { id: 'quran-33-21', title: 'أسوة حسنة', body: 'لَّقَدْ كَانَ لَكُمْ فِى رَسُولِ ٱللَّهِ أُسْوَةٌ حَسَنَةٌ لِّمَن كَانَ يَرْجُوا۟ ٱللَّهَ وَٱلْيَوْمَ ٱلْـَٔاخِرَ وَذَكَرَ ٱللَّهَ كَثِيرًا', attribution: '(سورة الأحزاب، آية 21)', source: 'https://quran.com/33/21' },
  { id: 'quran-39-53', title: 'لا تقنطوا', body: '۞ قُلْ يَـٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ', attribution: '(سورة الزمر، آية 53)', source: 'https://quran.com/39/53' },
  { id: 'quran-47-7', title: 'انصر الله', body: 'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِن تَنصُرُوا۟ ٱللَّهَ يَنصُرْكُمْ وَيُثَبِّتْ أَقْدَامَكُمْ', attribution: '(سورة محمد، آية 7)', source: 'https://quran.com/47/7' },
  { id: 'quran-62-10', title: 'ابتغ من فضل الله', body: 'فَإِذَا قُضِيَتِ ٱلصَّلَوٰةُ فَٱنتَشِرُوا۟ فِى ٱلْأَرْضِ وَٱبْتَغُوا۟ مِن فَضْلِ ٱللَّهِ وَٱذْكُرُوا۟ ٱللَّهَ كَثِيرًا لَّعَلَّكُمْ تُفْلِحُونَ', attribution: '(سورة الجمعة، آية 10)', source: 'https://quran.com/62/10' },
  { id: 'quran-90-4', title: 'كبد', body: 'لَقَدْ خَلَقْنَا ٱلْإِنسَـٰنَ فِى كَبَدٍ', attribution: '(سورة البلد، آية 4)', source: 'https://quran.com/90/4' },
  { id: 'quran-99-8', title: 'مثقال ذرة شر', body: 'وَمَن يَعْمَلْ مِثْقَالَ ذَرَّةٍ شَرًّا يَرَهُۥ', attribution: '(سورة الزلزلة، آية 8)', source: 'https://quran.com/99/8' },
  // آيات اتقرت صفحتها يوم 9 ديسمبر 2026 من نفس المصدر (api.alquran.cloud · الرسم العثماني).
  { id: 'quran-94-5', title: 'مع العسر يسر', body: 'فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا', attribution: '(سورة الشرح، آية 5)', source: 'https://quran.com/94/5', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-55-60', title: 'جزاء الإحسان', body: 'هَلْ جَزَآءُ ٱلْإِحْسَـٰنِ إِلَّا ٱلْإِحْسَـٰنُ', attribution: '(سورة الرحمن، آية 60)', source: 'https://quran.com/55/60', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-51-56', title: 'الغاية من الخلق', body: 'وَمَا خَلَقْتُ ٱلْجِنَّ وَٱلْإِنسَ إِلَّا لِيَعْبُدُونِ', attribution: '(سورة الذاريات، آية 56)', source: 'https://quran.com/51/56', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-21-107', title: 'رحمة للعالمين', body: 'وَمَآ أَرْسَلْنَـٰكَ إِلَّا رَحْمَةً لِّلْعَـٰلَمِينَ', attribution: '(سورة الأنبياء، آية 107)', source: 'https://quran.com/21/107', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-33-41', title: 'ذكر كثير', body: 'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱذْكُرُوا۟ ٱللَّهَ ذِكْرًا كَثِيرًا', attribution: '(سورة الأحزاب، آية 41)', source: 'https://quran.com/33/41', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-2-45', title: 'الصبر والصلاة', body: 'وَٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ وَإِنَّهَا لَكَبِيرَةٌ إِلَّا عَلَى ٱلْخَـٰشِعِينَ', attribution: '(سورة البقرة، آية 45)', source: 'https://quran.com/2/45', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-16-128', title: 'مع المتقين', body: 'إِنَّ ٱللَّهَ مَعَ ٱلَّذِينَ ٱتَّقَوا۟ وَّٱلَّذِينَ هُم مُّحْسِنُونَ', attribution: '(سورة النحل، آية 128)', source: 'https://quran.com/16/128', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-49-10', title: 'إخوة', body: 'إِنَّمَا ٱلْمُؤْمِنُونَ إِخْوَةٌ فَأَصْلِحُوا۟ بَيْنَ أَخَوَيْكُمْ ۚ وَٱتَّقُوا۟ ٱللَّهَ لَعَلَّكُمْ تُرْحَمُونَ', attribution: '(سورة الحجرات، آية 10)', source: 'https://quran.com/49/10', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-40-60', title: 'ادعوني أستجب لكم', body: 'وَقَالَ رَبُّكُمُ ٱدْعُونِىٓ أَسْتَجِبْ لَكُمْ ۚ إِنَّ ٱلَّذِينَ يَسْتَكْبِرُونَ عَنْ عِبَادَتِى سَيَدْخُلُونَ جَهَنَّمَ دَاخِرِينَ', attribution: '(سورة غافر، آية 60)', source: 'https://quran.com/40/60', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-87-14', title: 'الفلاح', body: 'قَدْ أَفْلَحَ مَن تَزَكَّىٰ', attribution: '(سورة الأعلى، آية 14)', source: 'https://quran.com/87/14', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-92-5', title: 'العطاء والتقوى', body: 'فَأَمَّا مَنْ أَعْطَىٰ وَٱتَّقَىٰ', attribution: '(سورة الليل، آية 5)', source: 'https://quran.com/92/5', checkedAt: QURAN_LATE_READ.checkedAt },
  { id: 'quran-5-35', title: 'الوسيلة', body: 'يَـٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱتَّقُوا۟ ٱللَّهَ وَٱبْتَغُوٓا۟ إِلَيْهِ ٱلْوَسِيلَةَ وَجَـٰهِدُوا۟ فِى سَبِيلِهِۦ لَعَلَّكُمْ تُفْلِحُونَ', attribution: '(سورة المائدة، آية 35)', source: 'https://quran.com/5/35', checkedAt: QURAN_LATE_READ.checkedAt },
  // 27 Dec 2026: this map appended «· قراءة <date>» to every devotional card's attribution, which is the line a person
  // read under the verse («قراءة 8 ديسمبر 2026»). The attribution names the source - «الرعد · الآية 28» - and the read
  // date is verifiedOn, which the card already carries.
].map(card => ({ ...card, kind: 'devotional', attribution: card.attribution, verifiedOn: card.checkedAt || QURAN_READ_ON }))

// الترتيب: بيانات التطبيق، وآية كل خمس بطاقات. البطاقة بتتغيّر كل يوم بترتيب ثابت على التقويم
// (شوف dailyCardOn في src/utils/dailyCards.js)، والدورة طول الديك.
const QURAN_EVERY = 5
const mixed = []
let nextVerse = 0
// بطاقتين ورا بعض بنفس النص = نفس البطاقة مرتين. صفحة digital.gov.eg واحدة بتنشر خدمات كتير بنفس
// المستندات، فالعنوان بيتغيّر والجسم بيتكرر حرفيًا («صك الأضحية» ثم «صك الإطعام» ثم «عمارة المساجد» —
// تلات أيام بنفس البطاقة من حيث المضمون). البطاقات كلها فاضلة، ومواضع الآيات زي ما هي، والترتيب محسوب
// مش عشوائي: بنأخّر البطاقة اللي جسمها زي اللي قبلها ونحطها في أول مكان جسمه مختلف عن اللي قبله واللي بعده.
const bodyKey = card => String(card?.body || '')
  .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
  .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/\s+/g, ' ').trim()
const spacedCards = source => {
  const spaced = []
  const held = []
  for (const card of source) {
    const key = bodyKey(card)
    if (spaced.length && key && key === bodyKey(spaced[spaced.length - 1])) held.push({ card, home: spaced.length })
    else spaced.push(card)
  }
  for (const { card, home } of held) {
    const key = bodyKey(card)
    let at = spaced.length
    for (let i = Math.min(home, spaced.length); i <= spaced.length; i += 1) {
      if (key !== bodyKey(spaced[i - 1]) && key !== bodyKey(spaced[i])) { at = i; break }
    }
    spaced.splice(at, 0, card)
  }
  return spaced
}
const dataCards = spacedCards([...feeCards, ...docCards])
for (let index = 0; index < dataCards.length; index += 1) {
  mixed.push(dataCards[index])
  if ((index + 1) % QURAN_EVERY === 0 && nextVerse < QURAN_CARDS.length) mixed.push(QURAN_CARDS[nextVerse++])
}
while (nextVerse < QURAN_CARDS.length) mixed.push(QURAN_CARDS[nextVerse++])

// عنوان قصير لمربّع الرئيسية: حد أقصى 24 حرف، بيقول البطاقة إيه في كلمتين. العنوان الكامل بيفضل للبطاقة
// نفسها وللمعرض. أحمد 9 ديسمبر: «العنوان متقطّع بنقط... ده مش عنوان، ده عنوان مقصوص».
const TILE_TITLES = {
  'doc-address-change': 'تغيير محل الإقامة',
  'doc-cairo-giza-civil-malls': 'سجل مدني في المولات',
  'doc-cairo-giza-passport-offices': 'مكاتب الجوازات',
  'doc-cairo-giza-traffic-units': 'وحدات المرور المميكنة',
  'doc-car-license-renewal': 'تجديد رخصة سيارة',
  'doc-car-poa': 'توكيل بيع سيارة',
  'doc-case-data-inquiry': 'بيانات دعوى للمحامين',
  'doc-case-inquiries-lawyer': 'استعلام رول دعوى',
  'doc-civil-case-filing-lawyer': 'إقامة دعوى مدنية',
  'doc-commercial-reg': 'السجل التجاري',
  'doc-death-cert': 'شهادة وفاة مميكنة',
  'doc-dg-0aa92537': 'ترخيص ثروة حيوانية',
  'doc-dg-1e92e9c0': 'ترخيص مزارع حيوانية',
  'doc-dg-1fcfbe2e': 'عمارة المساجد',
  'doc-dg-3116c4f8': 'ترخيص مشتل خضر',
  'doc-dg-3aef3ecc': 'صك الإطعام',
  'doc-dg-446c7c53': 'موافقة فحص أمني',
  'doc-dg-67a10574': 'حجز دور مناسبات',
  'doc-dg-7551f8c9': 'تحديث بيانات المواطن',
  'doc-dg-7ef66d52': 'ترخيص مناحل',
  'doc-dg-8287338a': 'طلب نذور الأوقاف',
  'doc-dg-8f82fce0': 'حجز ملحقات اللجنة',
  'doc-dg-9c79a761': 'الاستعلام عن مديونيات',
  'doc-dg-9d06dd0b': 'مشتل شتلات فراولة',
  'doc-dg-9d777963': 'إقرار الذمة المالية',
  'doc-dg-a328c462': 'صك الأضحية',
  'doc-dg-a734fc93': 'ترخيص صوب خضر',
  'doc-dg-b797442b': 'إحلال وتجديد دواجن',
  'doc-dg-c9b1480e': 'ترخيص مركز ألبان',
  'doc-dg-d3c6f0b4': 'ترخيص حديقة فاكهة',
  'doc-dg-d46626d1': 'ترخيص مزارع دواجن',
  'doc-dg-e315192c': 'السكن البديل',
  'doc-dg-f606e914': 'تسجيل محامٍ',
  'doc-dg-f9f3cca5': 'كارنية النقابة',
  'doc-divorce-doc-copy': 'صورة وثيقة طلاق',
  'doc-divorce-doc-mechanized': 'وثيقة طلاق مميكنة',
  'doc-driving': 'رخصة قيادة لأول مرة',
  'doc-driving-renew': 'تجديد رخصة القيادة',
  'doc-e-invoice-receipt': 'الفاتورة الإلكترونية',
  'doc-family-record': 'القيد العائلي',
  'doc-gafi-company': 'تأسيس منشأة فردية',
  'doc-gafi-dsid3': 'شركة الشخص الواحد',
  'doc-gafi-dsid6': 'تأسيس شركة مساهمة',
  'doc-id-lost': 'بدل فاقد رقم قومي',
  'doc-income-tax': 'شرائح ضريبة الدخل',
  'doc-insurance': 'الرقم التأميني',
  'doc-integrated-card': 'كارت الخدمات المتكاملة',
  'doc-iscore-bounced-cheques': 'شيكات مرتجعة',
  'doc-iscore-credit-report': 'تقرير ائتماني',
  'doc-legal-aid-notary': 'توكيل رسمي في القضايا',
  'doc-lost-driving-license': 'بدل فاقد رخصة قيادة',
  'doc-marital-affairs-poa': 'توكيل أمور زوجية',
  'doc-marriage-cert': 'وثيقة زواج مميكنة',
  'doc-marriage-doc-copy': 'صورة وثيقة زواج',
  'doc-mfa-attestation': 'تصديق من الخارجية',
  'doc-notary': 'توثيق الشهر العقاري',
  'doc-notary-appointment-booking': 'حجز ميعاد توثيق',
  'doc-passport': 'مستندات جواز السفر',
  'doc-passport-renew': 'مستندات تجديد الجواز',
  'doc-power-bill-installment': 'جدولة فاتورة الكهرباء',
  'doc-practice-license': 'ترخيص مزاولة مهنة',
  'doc-property-dispositions-cert': 'شهادة تصرفات عقارية',
  'doc-ration-card': 'بطاقة التموين',
  'doc-ration-card-service': 'خدمات بطاقة التموين',
  'doc-skill-measure-cert': 'شهادة مستوى المهارة',
  'doc-smart-electricity-meter': 'عداد كهرباء كودي',
  'doc-social-insurance-print': 'برنت تأمينات',
  'doc-takaful': 'تكافل وكرامة',
  'doc-tax-card': 'بطاقة ضريبية لأول مرة',
  'doc-tax-card-extract': 'بطاقة ضريبية للأعمال',
  'doc-traffic-fines': 'مخالفات المرور',
  'doc-travel-movements-cert': 'مستندات شهادة تحركات',
  'doc-travel-permit': 'تصريح سفر للتجنيد',
  'doc-vehicle-data-certificate': 'شهادة بيانات مركبة',
  'doc-vehicle-first-license': 'ترخيص سيارة جديدة',
  'doc-vehicle-inspection-renew': 'تجديد رخصة وفحص',
  'doc-vehicle-license-lost': 'بدل فاقد رخصة سيارة',
  'doc-vehicle-ownership-transfer': 'نقل ملكية مركبة',
  'doc-water-meter-install': 'عداد مياه جديد',
  'doc-work-permit': 'تصريح العمل بالخارج',
  'doc-work-stub': 'كعب العمل',
  'doc-work-stub-profession-change': 'تغيير المهنة',
  'doc-work-stub-verify': 'التحقق من كعب العمل',
  'fee-mfa-attestation-19': 'تصديق مستندات عادي',
  'fee-mfa-attestation-20': 'تصديق مستندات تجاري',
  'fee-passport-10': 'تجديد جواز السفر',
  'fee-passport-11': 'تجديد جواز عاجل',
  'fee-passport-12': 'تجديد جواز مميز',
  'fee-passport-13': 'بدل فاقد جواز سفر',
  'fee-passport-14': 'بدل فاقد جواز عاجل',
  'fee-passport-15': 'بدل فاقد جواز مميز',
  'fee-passport-16': 'جواز سفر لطفل',
  'fee-passport-17': 'جواز طفل عاجل',
  'fee-passport-18': 'جواز طفل مميز',
  'fee-passport-7': 'جواز سفر أول مرة',
  'fee-passport-8': 'جواز أول مرة عاجل',
  'fee-passport-9': 'جواز أول مرة مميز',
  'fee-travel-movements-cert-1': 'تحركات 1-8 سنة',
  'fee-travel-movements-cert-2': 'تحركات 9-16 سنة',
  'fee-travel-movements-cert-3': 'تحركات 17-25 سنة',
  'fee-travel-movements-cert-4': 'تحركات 26-28 سنة',
  'fee-travel-movements-cert-5': 'تحركات 29-31 سنة',
  'fee-travel-movements-cert-6': 'شهادة تحركات مستعجلة',
  'quran-13-28': 'آية طمأنينة الذكر',
  'quran-16-128': 'آية مع المتقين',
  'quran-17-35': 'آية الكيل والميزان',
  'quran-2-152': 'آية الذكر والشكر',
  'quran-2-45': 'آية الصبر والصلاة',
  'quran-21-107': 'آية رحمة للعالمين',
  'quran-29-69': 'آية المجاهدة',
  'quran-3-139': 'آية لا تهن',
  'quran-33-21': 'آية أسوة حسنة',
  'quran-33-41': 'آية ذكر كثير',
  'quran-39-53': 'آية لا تقنطوا',
  'quran-40-60': 'آية ادعوني أستجب',
  'quran-47-7': 'آية انصر الله',
  'quran-49-10': 'آية إخوة',
  'quran-5-35': 'آية الوسيلة',
  'quran-51-56': 'آية الغاية من الخلق',
  'quran-55-60': 'آية جزاء الإحسان',
  'quran-6-17': 'آية الخير والضر',
  'quran-62-10': 'آية ابتغ من فضل الله',
  'quran-87-14': 'آية الفلاح',
  'quran-90-4': 'آية كبد',
  'quran-92-5': 'آية العطاء والتقوى',
  'quran-94-5': 'آية مع العسر يسر',
  'quran-99-8': 'آية مثقال ذرة',
}

export const DAILY_CARD_DECK = Object.freeze(mixed.map((card, index) => ({ ...card, tile: TILE_TITLES[card.id] || card.title, palette: paletteAt(index) })))

// بطاقة اليوم مش أخبار (أحمد، 10 ديسمبر 2026): البطاقة اللي بتتحفظ وتتشارك آية أو دعاء أو نصيحة عامة.
// بطاقات الرسوم والأوراق الحكومية بتفضل في الكتالوج — بتتفتح من المعرض والبحث — لكنها مش بتدور كبطاقة
// اليوم، فمفيش يوم بيطلع فيه «الحد الأدنى لأجر الاشتراك» أو «الأوراق المطلوبة».
const ROTATION_EXCLUDED = new Set(['fee', 'doc'])
export const dailyRotationEligible = card => !ROTATION_EXCLUDED.has(String(card?.id || '').split('-')[0])
export const DAILY_CARD_ROTATION = Object.freeze(DAILY_CARD_DECK.filter(dailyRotationEligible))