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
  return out
}

export const isDevotional = card => card?.kind === 'devotional'

// يوم من كل خمسة قرآن، والأربعة اللي قبله من بطاقات التطبيق. النسبة بتتحسب من رقم اليوم مش من طول
// الديك، فمهما كبر الديك أو صغر تفضل واحد من خمس.
export function isDevotionalDay(day, every = DEVOTIONAL_EVERY) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return false
  return ((index % every) + every) % every === every - 1
}

export function pickRotationCard(day, pool, personal = []) {
  const index = ordinal(day)
  if (!Number.isFinite(index)) return null
  const list = (pool || []).filter(Boolean)
  const devotional = list.filter(isDevotional)
  const information = list.filter(card => !isDevotional(card))
  const devotionalIndex = Math.floor(index / DEVOTIONAL_EVERY)
  const informationIndex = index - Math.floor((index + 1) / DEVOTIONAL_EVERY)
  if (isDevotionalDay(day)) {
    return devotional.length ? devotional[devotionalIndex % devotional.length] : null
  }
  const mine = (personal || []).filter(Boolean)
  if (mine.length) return mine[informationIndex % mine.length]
  if (information.length) return information[informationIndex % information.length]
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
