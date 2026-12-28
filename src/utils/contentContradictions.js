// Structural contradictions in one content document. The rule is narrow on purpose: it fires only when a row
// claims two things that cannot both be true, so a reviewer never learns to click past it.
// Three shapes, each one seen in published content: a price written in the text that disagrees with the price
// field, a note that says something is missing while the row carries it, and an unknown state holding a value.

const ABSENCE = {
  url: [/مفيش لينك/, /الرابط مش متاح/, /بدون لينك/, /مفيش رابط/],
  address: [/مفيش عنوان/, /العنوان مش متاح/, /بدون عنوان/],
  phone: [/مفيش رقم/, /الرقم مش متاح/, /بدون رقم/, /مفيش تليفون/],
  email: [/مفيش بريد/, /البريد مش متاح/, /بدون بريد/],
}
const TEXT_FIELDS = ['text', 'note', 'title', 'body', 'address', 'hours', 'name']
const MONEY_FIELDS = ['price', 'amount', 'fee', 'cost']
const UNKNOWN_STATES = ['unknown', 'conflict']

const asText = value => (typeof value === 'string' ? value : '')
const numbersInMoneyContext = text => {
  const out = []
  const re = /(\d+(?:\.\d{1,2})?)\s*(?:ج(?:\.م|م)?|جنيه)/g
  let hit
  while ((hit = re.exec(text))) out.push(hit[1])
  return out
}
const structuredMoney = patch => {
  const out = []
  const walk = (node, key) => {
    if (node === null || node === undefined) return
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, k)
      return
    }
    if (MONEY_FIELDS.includes(key) && typeof node === 'string' && /\d/.test(node)) out.push(node.trim())
  }
  walk(patch, '')
  return out
}

export function contentContradictions(items = []) {
  const issues = []
  for (const item of Array.isArray(items) ? items : []) {
    const patch = item?.patch && typeof item.patch === 'object' ? item.patch : {}
    const id = { kind: item?.kind, itemId: item?.itemId, rowId: item?.rowId, countryId: item?.countryId, typeId: item?.typeId, variantId: item?.variantId }
    const text = TEXT_FIELDS.map(field => asText(patch[field])).filter(Boolean).join(' ')

    // A price in the sentence and a price in the field, disagreeing.
    const written = numbersInMoneyContext(text)
    const structured = structuredMoney(patch)
    if (written.length && structured.length) {
      const stated = written.map(Number)
      const field = structured.map(value => Number(value.replace(/[^\d.]/g, ''))).filter(Number.isFinite)
      if (field.length && stated.some(value => !field.includes(value))) {
        issues.push({ code: 'price-text-disagrees', ...id, detail: `النص فيه ${written.join('، ')}، لكن الحقل فيه ${structured.join('، ')}.` })
      }
    }

    // Says a thing is missing, then carries it.
    for (const [field, phrases] of Object.entries(ABSENCE)) {
      if (!patch[field] || typeof patch[field] !== 'string') continue
      const claim = phrases.find(pattern => pattern.test(text))
      if (claim) issues.push({ code: 'claims-missing-but-present', ...id, field, detail: `الصف بيقول إن ${field} مش موجود، مع إنه مكتوب فيه.` })
    }

    // Unknown state that still holds a value.
    const rows = []
    const collect = (node, field) => {
      if (!node || typeof node !== 'object') return
      if (Array.isArray(node)) { node.forEach(child => collect(child, field)); return }
      if (UNKNOWN_STATES.includes(node.state)) rows.push({ row: node, field })
      for (const [key, child] of Object.entries(node)) collect(child, key)
    }
    collect(patch, '')
    for (const { row, field } of rows) {
      // A conflict inside a fee row is not this contradiction. The guard exists so a row never tells one person two
      // things without saying so; a conflict fee row does the opposite - it names both sources, both numbers and both
      // dates in the cell, the screen tags it «تعارض», and it is kept out of every total. Refusing it would push the
      // content back to picking one number, which is the thing that must not happen. The fee field is the only place
      // this applies: a conflict in any other shape still refuses, and 'unknown' refuses everywhere.
      if (row.state === 'conflict' && field === 'fees') continue
      const held = MONEY_FIELDS.map(key => row[key]).find(cell => typeof cell === 'string' && /\d/.test(cell))
      if (held) issues.push({ code: 'unknown-state-with-value', ...id, detail: `الحالة «${row.state}» وفيها قيمة ${held}.` })
    }
  }
  return issues
}
