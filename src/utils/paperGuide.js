// One paper, three questions: where does it come from, how is it issued, and what does it cost.
//
// A paper row in a service's list used to be a tick box and nothing else: the only way to learn how a paper is
// obtained was the separate «محتاج ورق تاني الأول؟» fold, and only for the papers that fold happened to list.
// This module answers the three questions from data the app already holds, and says which of them the authority
// does not publish instead of filling the gap with a guess. Nothing here writes a fact of its own: the issuing
// record is a service in the same catalogue (a national ID card, a birth certificate, a criminal record…), and
// every line on the page is read out of that record.
import { docText, docIf, docCondition } from './serviceTemplate.js'
import { feeRowsForReader } from './feeState.js'
import { stepsFor } from './servicePapers.js'

// Which paper is issued by which service. The same table the screen has always used to add a missing paper's fee
// to the trip estimate and to offer «إزاي أطلعها؟» in «مشاويري»; it lives here now so the checklist row, the
// conditional-papers fold and the trip list cannot disagree about which service issues a paper.
export const PAPER_ISSUERS = [
  ['ميلاد', 'birth-cert'], ['بطاقة', 'id-card'], ['قيد عائلي', 'family-record'], ['زواج', 'marriage-doc'],
  ['وفاة', 'death-cert'], ['فيش', 'criminal-record'], ['تجنيد', 'military-cert'], ['جيش', 'military-cert'],
  ['تأمين', 'insurance'], ['جواز', 'passport'], ['رخصة', 'driving'], ['تموين', 'ration-card'],
  ['إقامة', 'address-change'],
]

// A service never issues the paper it asks for: the birth-certificate service asks for a national ID, and the
// national ID service asks for a birth certificate, so the current service is skipped rather than matched.
export function paperIssuerId(text, currentServiceId = '') {
  const line = String(text || '')
  if (!line) return null
  const hit = PAPER_ISSUERS.find(([keyword, id]) => id !== currentServiceId && line.includes(keyword))
  return hit ? hit[1] : null
}

export function paperIssuer(text, currentServiceId = '', byId = null) {
  const id = paperIssuerId(text, currentServiceId)
  return id && typeof byId === 'function' ? byId(id) || null : null
}

// The paper itself, as the service page holds it: its wording, the case it is conditional on, and the short
// condition line the checklist prints under it.
export function paperOf(doc) {
  return { text: docText(doc), if: docIf(doc), condition: docCondition(doc) }
}

// What the page can say, and what it has to admit it does not have. The three gaps are separate on purpose: an
// issuing record can publish its office and its papers and still publish no fee, and a page that collapsed the
// three into one sentence would hide the part it does know.
export function paperFacts(issuer) {
  const where = issuer ? String(issuer.office || '').trim() : ''
  const online = issuer ? String(issuer.online || '').trim() : ''
  const steps = issuer ? stepsFor(issuer, null) : []
  const fees = issuer ? feeRowsForReader(issuer.fees || []) : []
  return {
    where,
    online,
    steps,
    fees,
    gapWhere: !where,
    gapHow: !online && steps.length === 0,
    gapFee: fees.length === 0,
  }
}

// Said when the catalogue holds no issuing record for the paper. The wording stays inside what is known: the
// app has no published source for this paper, and the authority that asks for it is where the reader should look.
export const PAPER_WHERE_UNKNOWN = 'مفيش عندنا مصدر منشور لمكان استخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_HOW_UNKNOWN = 'مفيش خطوات منشورة عندنا لاستخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_FEE_UNKNOWN = 'مفيش رسم منشور عندنا للورقة دي؛ اسأل الجهة اللي بتطلبها.'
