import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Lightbulb, X } from 'lucide-react'
import { doc, getDocFromServer, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, ensureAuth } from '../firebase'
import { PRODUCT_REVIEW_INTENTS, ALTERNATIVE_TO_MAX, productReviewIntentProblem, productReviewIntentNote } from '../utils/productReviewIntent.js'
import { MANUAL_TARGET_KINDS, manualSuggestionTarget, correctionText, createOnlySuggestion } from '../utils/suggestionIntake.js'
import { SUGGESTION_LIMITS, SUGGESTION_TYPES, SUGGESTION_TYPE_KEYS, TARGET_KIND_LABELS, suggestionDocId, suggestionProblem } from '../utils/suggestions.js'

// The stored value stays Arabic - it is what the row carries and what the dashboard reads - and only the chip is said
// in the reader's language. The four chips were the last Arabic text on an English sheet (22 Dec 2026).
const TARGET_LABELS_EN = { product: 'Product', route: 'Transit line', service: 'Service', school: 'School', app: 'The app' }
const TYPE_LABELS_EN = { product: 'Missing product', edit: 'Correction to existing data', error: 'Wrong information', general: 'General suggestion' }

// What a person sends us about Rafeeq's own data: a product we are missing, a correction to a line or a service, a
// wrong fact, or an idea. One sheet for the four, because the person does not care which queue it lands in.
//
// The row is written with an id fixed by the sender, the subject and the words (src/utils/suggestions.js), so a double
// tap or the same suggestion twice in a day lands on the row already there instead of a second one. The write is
// confirmed against the server before the screen says it arrived: a queued write is not a delivered suggestion.
export default function SuggestionSheet({ open, onClose, onSent = () => {}, initialType = 'general', target = { kind: 'app', id: '', label: '' }, lang = 'ar' }) {
  const en = lang === 'en'
  const tr = (ar, english) => (en ? english : ar)
  const [type, setType] = useState(initialType)
  const [text, setText] = useState('')
  const [productName, setProductName] = useState('')
  const [gtin, setGtin] = useState('')
  const [productIntent, setProductIntent] = useState('unsure')
  const [alternativeTo, setAlternativeTo] = useState('')
  const [targetKind, setTargetKind] = useState('app')
  const [targetLabel, setTargetLabel] = useState('')
  const [evidence, setEvidence] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [done, setDone] = useState(false)
  if (!open) return null

  const subject = String(target.label || '').trim()
  const isProduct = type === 'product'
  const isCorrection = type === 'edit' || type === 'error'
  const needsTarget = isCorrection && !String(target.id || '').trim()
  const selectedTarget = needsTarget ? manualSuggestionTarget(targetKind, targetLabel) : target

  const submit = async () => {
    if (busy) return
    if (isCorrection && text.replace(/\s+/g, ' ').trim().length < SUGGESTION_LIMITS.textMin) {
      setMsg(tr('اكتب الاقتراح في سطر واضح', 'Write the suggestion in one clear line')); return
    }
    if (isProduct && !productName.trim() && !gtin.trim()) {
      setMsg(tr('اكتب اسم المنتج أو الباركود', 'Enter the product name or barcode')); return
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setMsg(tr('النت مش متصل. اللي كتبته لسه هنا، جرّب لما يرجع.', 'You are offline. Your text is still here; try again when connected.')); return
    }
    if (isProduct) {
      const intentProblem = productReviewIntentProblem(productIntent, alternativeTo)
      if (intentProblem) {
        setMsg(intentProblem === 'اختار نوع مراجعة المنتج' ? tr(intentProblem, 'Choose the product review type') : tr(intentProblem, 'Enter the product this is an alternative for'))
        return
      }
      if (text.replace(/\s+/g, ' ').trim().length < SUGGESTION_LIMITS.textMin) {
        setMsg(tr('اكتب الاقتراح في سطر واضح', 'Write the suggestion in one clear line')); return
      }
    }
    const body = isProduct ? productReviewIntentNote(productIntent, alternativeTo) + ' — ' + correctionText(text, evidence)
      : isCorrection ? correctionText(text, evidence) : text.replace(/\s+/g, ' ').trim()
    const targetFor = isProduct ? { kind: 'product', id: gtin.trim() || '', label: productName.trim() } : selectedTarget
    const problem = suggestionProblem({ type, text: body, target: targetFor, name: '', payload: isProduct ? { name: productName, gtin } : undefined })
    if (problem) { setMsg(problem); return }
    setBusy(true); setMsg('')
    try {
      const user = await ensureAuth()
      if (!user || user.isAnonymous) {
        setMsg(tr('سجّل دخولك بحساب Google الأول عشان الاقتراح يتحسب لصاحب حساب.', 'Sign in with Google first so the suggestion belongs to an account.'))
        return
      }
      const payload = {
        type,
        text: body,
        target: { kind: targetFor.kind, id: String(targetFor.id || '').slice(0, SUGGESTION_LIMITS.targetIdMax), label: String(targetFor.label || '').slice(0, SUGGESTION_LIMITS.targetLabelMax) },
        uid: user.uid,
        status: 'pending',
        createdAt: serverTimestamp()
      }
      if (isProduct && (productName.trim() || gtin.trim())) {
        payload.payload = {
          ...(productName.trim() ? { name: productName.trim().slice(0, SUGGESTION_LIMITS.payloadValueMax) } : {}),
          ...(gtin.trim() ? { gtin: gtin.trim().slice(0, 14) } : {})
        }
      }
      const ref = doc(db, 'suggestions', suggestionDocId({ uid: user.uid, type, target: targetFor, payload: payload.payload, text: body }))
      const outcome = await createOnlySuggestion({
        create: () => setDoc(ref, payload),
        existingOnServer: async () => (await getDocFromServer(ref)).exists(),
      })
      if (outcome === 'sent') { setDone(true); onSent() }
      else if (outcome === 'already') { setMsg(tr('الاقتراح ده وصلنا قبل كده النهاردة.', 'This suggestion already reached us today.')); onSent() }
      else if (outcome === 'pending') setMsg(tr('لسه ماجاش تأكيد من السيرفر. ممكن الاقتراح يوصل لما النت يرجع؛ اللي كتبته لسه هنا.', 'The server has not confirmed delivery yet. It may arrive when you reconnect; your text is still here.'))
      else setMsg(tr('الاقتراح ما وصلش للسيرفر. اللي كتبته لسه عندك، جرّب تاني.', 'It did not reach the server. Your words are still here — try again.'))
    } catch {
      setMsg(tr('الاقتراح ما وصلش للسيرفر. اللي كتبته لسه عندك، جرّب تاني.', 'It did not reach the server. Your words are still here — try again.'))
    } finally {
      setBusy(false)
    }
  }

  const box = 'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm dark:border-night-line dark:bg-night dark:text-white'
  const sheet = <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50" role="presentation" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-labelledby="suggestion-sheet-title" onClick={event => event.stopPropagation()}
      className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-line bg-white px-4 pb-7 pt-2.5 shadow-[0_-12px_40px_rgba(0,0,0,0.22)] dark:border-night-line dark:bg-night-2">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line dark:bg-night-line" aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <h2 id="suggestion-sheet-title" className="flex items-center gap-2 text-lg font-extrabold text-nile dark:text-white">
          <Lightbulb size={18} className="text-brand" aria-hidden="true" />{tr('اقترح أو بلّغ', 'Suggest or report')}
        </h2>
        <button type="button" onClick={onClose} aria-label={tr('إغلاق', 'Close')} className="rounded-xl p-2 text-slate-500 dark:text-slate-300"><X size={18} /></button>
      </div>

      {done ? <div className="mt-4 space-y-3">
        <p role="status" className="rounded-xl bg-mint-wash/60 p-3 text-sm font-bold text-nile dark:bg-brand/15 dark:text-mint">
          {tr('وصلنا اقتراحك واتحفظ على السيرفر. فريق رفيق بيراجعه، ولو اتقبل بتاخد نقاط على حسابك.', 'Your suggestion reached us and is saved. Our team reviews it, and an accepted one earns you points.')}
        </p>
        <button type="button" onClick={onClose} className="w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white">{tr('تمام', 'Done')}</button>
      </div> : <>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {subject ? tr(`عن: ${subject}`, `About: ${subject}`) : tr('كل اقتراح بيتراجع قبل ما يتحط، ولو اتقبل بتاخد نقاط.', 'Every suggestion is reviewed before it goes in, and an accepted one earns points.')}
        </p>

        {/* Four kinds on two balanced lines (two and two), not a ragged wrap: three-then-one left the last chip alone
            on its own line, which read as a separate, lesser option. */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {SUGGESTION_TYPE_KEYS.map(key => <button key={key} type="button" onClick={() => { setType(key); setMsg('') }}
            aria-pressed={type === key}
            className={'col-span-2 min-h-10 rounded-full px-2 text-xs font-bold ' + (type === key ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 dark:bg-night dark:text-slate-300')}>
            {tr(SUGGESTION_TYPES[key], TYPE_LABELS_EN[key] || SUGGESTION_TYPES[key])}
          </button>)}
        </div>

        {needsTarget && <div className="mt-3 space-y-2">
          <label className="block text-xs font-bold">{tr('حدّد الاقتراح عن إيه', 'What is the suggestion about?')}
            <select className={box + ' mt-1'} value={targetKind} onChange={e => setTargetKind(e.target.value)}>
              {MANUAL_TARGET_KINDS.map(k => <option key={k} value={k}>{tr(TARGET_KIND_LABELS[k], TARGET_LABELS_EN[k])}</option>)}
            </select>
          </label>
          <input className={box} maxLength={SUGGESTION_LIMITS.targetLabelMax}
            aria-label={tr('اسم الخدمة أو الخط أو الحاجة اللي بتتكلم عنها', 'Name of the service, route, or item you mean')}
            placeholder={tr('اسم الخدمة أو الخط أو الحاجة اللي بتتكلم عنها', 'Name of the service, route, or item you mean')}
            value={targetLabel} onChange={e => setTargetLabel(e.target.value)} />
        </div>}

        {isProduct && <div className="mt-3 space-y-2">
          <label className="block text-xs font-bold">{tr('نوع طلب المراجعة', 'Review request type')}
            <select className={box + ' mt-1'} value={productIntent} onChange={e => setProductIntent(e.target.value)}>
              {Object.entries(PRODUCT_REVIEW_INTENTS).map(([key, label]) => <option key={key} value={key}>{tr(label.ar, label.en)}</option>)}
            </select>
          </label>
          {productIntent === 'alternative' && <input className={box} maxLength={ALTERNATIVE_TO_MAX}
            aria-label={tr('بديل عن أي منتج؟', 'Alternative for which product?')}
            placeholder={tr('بديل عن أي منتج؟', 'Alternative for which product?')}
            value={alternativeTo} onChange={e => setAlternativeTo(e.target.value)} />}
        </div>}
        {isProduct && <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <input className={box} maxLength={SUGGESTION_LIMITS.payloadValueMax} placeholder={tr('اسم المنتج', 'Product name')} value={productName} onChange={e => setProductName(e.target.value)} />
          <input className={box} dir="ltr" maxLength={14} placeholder={tr('الباركود (اختياري)', 'Barcode (optional)')} value={gtin} onChange={e => setGtin(e.target.value.replace(/[^0-9]/g, ''))} />
        </div>}

        <textarea className={box + ' mt-3'} rows={4} maxLength={SUGGESTION_LIMITS.textMax} placeholder={isProduct ? tr('إيه المنتج اللي ناقص؟ ولو تعرف البديل اكتبه.', 'Which product is missing? Add the alternative if you know one.') : isCorrection ? tr('إيه المعلومة الغلط؟ والصحيح إيه؟', 'What is incorrect, and what is the correct information?') : tr('اكتب الاقتراح بالتفصيل', 'Write the suggestion')} value={text} onChange={e => setText(e.target.value)} />

        {(isCorrection || isProduct) && <>
          <textarea rows={2} maxLength={SUGGESTION_LIMITS.sourceMax} className={box + ' mt-2'}
            aria-label={tr('مصدر أو تاريخ ومكان التجربة (اختياري)', 'Source or date and place of your experience (optional)')}
            placeholder={tr('مصدر أو تاريخ ومكان التجربة (اختياري)', 'Source or date and place of your experience (optional)')}
            value={evidence} onChange={e => setEvidence(e.target.value)} />
          <p className="text-xs text-slate-500">{tr('ماتكتبش رقم قومي أو تليفون أو أي بيانات شخصية.', 'Do not include a national ID, phone number, or personal data.')}</p>
        </>}
        {msg && <p role="alert" className="mt-2 rounded-xl bg-rose-50 p-2.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/30 dark:text-rose-200">{msg}</p>}

        <button type="button" disabled={busy} onClick={submit} className="mt-3 w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">
          {busy ? tr('جاري الإرسال…', 'Sending…') : tr('إرسال الاقتراح', 'Send suggestion')}
        </button>
        <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">{tr('مش بنطلبش منك بيانات زيادة عن حسابك، ومفيش حاجة بتتنشر باسمك.', 'Nothing beyond your account is asked for, and nothing is published under your name.')}</p>
      </>}
    </div>
  </div>
  return typeof document === 'undefined' ? sheet : createPortal(sheet, document.body)
}
