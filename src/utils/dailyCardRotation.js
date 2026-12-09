// دورة «بطاقة اليوم»: قاعدة القرآن، وسقف المصدر، وأولوية البطاقة اللي بتتحسب من بيانات المستخدم.
//
// الديك كتالوج، والدورة اللي بتلف اختيار مختلف: الكتالوج بيفضل فيه كل البطاقات للبحث والمعرض، لكن
// الاختيار اليومي ما بياخدش أكتر من ٤ بطاقات من نفس صفحة المصدر — ١٩ من ٦٤ من موقع الجوازات كان عيب
// بيخلّي التطبيق يبان إعلان حكومي.
const dayMs = 86400000
export const SOURCE_CAP = 4
export const DEVOTIONAL_EVERY = 5
export const STALE_READ_DAYS = 30

const ordinal = date => Math.floor(Date.parse(date + 'T00:00:00Z') / dayMs)

// سقف ٤ من نفس الصفحة، بترتيب الديك نفسه، فالسقف بيقطع نفس البطاقات كل مرة وما بيتغيّرش من يوم ليوم.
export function rotationPool(deck, cap = SOURCE_CAP) {
  const used = new Map()
  const out = []
  for (const card of deck || []) {
    const key = card?.source || card?.id
    const seen = used.get(key) || 0
    if (seen >= cap) continue
    used.set(key, seen + 1)
    out.push(card)
  }
  return interleaveFamilies(out)
}

// عائلة البطاقة: «doc-…» أوراق مطلوبة، «fee-…» رسوم، «quran-…» آية. الديك مرتّب عائلة ورا عائلة،
// فالدورة كانت بتطلّع ٢٥ يوم ورا بعض كلهم «الأوراق المطلوبة»: معرّفات مختلفة وشكل واحد. التبادل ده
// بيوزّع العائلات بالتبادل مع الحفاظ على ترتيب كل عائلة جواها، فكل يوم لسه ثابت ومحسوب من التاريخ.
export const cardFamily = card => String(card?.id || '').split('-')[0] || String(card?.source || 'other')

export function interleaveFamilies(cards) {
  const list = (cards || []).filter(Boolean)
  const groups = new Map()
  for (const card of list) {
    const key = cardFamily(card)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(card)
  }
  const total = list.length
  const slots = []
  for (const [family, group] of groups) {
    group.forEach((card, index) => slots.push({ card, family, at: ((index + 0.5) / group.length) * total }))
  }
  // كل عائلة بتتوزّع على طول الدورة بنفس المسافة، فالعائلة الكبيرة (٢٩ ورقة من ٥١) ما بتكدّسش آخر الدورة.
  // الترتيب ثابت لأن المفاتيح أرقام محسوبة، مش عشوائية.
  slots.sort((a, b) => a.at - b.at || (a.family < b.family ? -1 : a.family > b.family ? 1 : 0))
  return slots.map(slot => slot.card)
}

export const isDevotional = card => card?.kind === 'devotional'

// يوم من كل خمسة قرآن، والأربعة اللي قبله من بطاقات التطبيق. النسبة بتتحسب من رقم اليوم مش من طول
// الديك، فمهما كبر الديك أو صغر تفضل واحد من خمس.
export function isDevotionalDay(day, every = DEVOTIONAL_EVERY) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return false
  return ((index % every) + every) % every === every - 1
}

export const PERSONAL_EVERY = 14

// بطاقة المستخدم (ورق ناقص، مصروف الشهر، هدف قريب) أقرب بطاقة له، بس مش كل يوم. قبل كده كانت بتحل
// محل الدورة في كل يوم عادي، فأي حد عنده بطاقة واحدة كان بيشوف نفس البطاقة أيام ورا بعض — وده بالظبط
// اللي الوعد «كل يوم بطاقة جديدة» بيمنعه. بقت تيجي مرة كل PERSONAL_EVERY يوم معلومات، والديك بيمشي
// في باقي الأيام من غير ما يقفز بطاقة.
export function pickRotationCard(day, pool, personal = []) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return null
  const list = (pool || []).filter(Boolean)
  const devotional = list.filter(isDevotional)
  const information = list.filter(card => !isDevotional(card))
  const mine = (personal || []).filter(Boolean)
  const devotionalIndex = Math.floor(index / DEVOTIONAL_EVERY)
  const informationIndex = index - Math.floor((index + 1) / DEVOTIONAL_EVERY)
  if (isDevotionalDay(day)) {
    return devotional.length ? devotional[devotionalIndex % devotional.length] : null
  }
  if (mine.length && informationIndex % PERSONAL_EVERY === PERSONAL_EVERY - 1) {
    return mine[Math.floor(informationIndex / PERSONAL_EVERY) % mine.length]
  }
  if (information.length) {
    // أيام المعلومات اللي فاتت من غير أيام بطاقة المستخدم، عشان الديك ما يقفزش بطاقة كل مرة.
    const deckIndex = informationIndex - (mine.length ? Math.floor((informationIndex + 1) / PERSONAL_EVERY) : 0)
    return information[((deckIndex % information.length) + information.length) % information.length]
  }
  if (mine.length) return mine[informationIndex % mine.length]
  return devotional.length ? devotional[devotionalIndex % devotional.length] : null
}

export function readAgeDays(verifiedOn, today) {
  const a = ordinal(String(verifiedOn || ''))
  const b = ordinal(String(today || ''))
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null
  return b - a
}

// الرقم بيفضل على البطاقة، وتاريخ قراءته معاه. اللي بيتغيّر لما القراءة تعدّي ٣٠ يوم إن السطر بيقول
// «آخر قراءة» بدل «قراءة» — تنبيه ظاهر، مش تحويل البطاقة لصفحة من غير رقم.
export function isStaleRead(verifiedOn, today, limit = STALE_READ_DAYS) {
  const age = readAgeDays(verifiedOn, today)
  return age !== null && age > limit
}

export function readLabel(verifiedOn, today, limit = STALE_READ_DAYS) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(verifiedOn || ''))) return ''
  return `${isStaleRead(verifiedOn, today, limit) ? 'آخر قراءة' : 'قراءة'} ${verifiedOn}`
}

export function withReadLabel(card, today, limit = STALE_READ_DAYS) {
  if (!card) return card
  const label = readLabel(card.verifiedOn, today, limit)
  if (!label || !card.sourceName) return card
  return { ...card, attribution: `${card.sourceName} · ${label}`, readStale: isStaleRead(card.verifiedOn, today, limit) }
}
