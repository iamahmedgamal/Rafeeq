import { arDateTime as arDate } from '../utils/dateFormat'
import { previewHashOf } from '../utils/notifyPreview.js'
import { useState } from 'react'
import { collection, deleteDoc, doc, getDocsFromServer, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card } from './ui'
import { adminDir, adminText } from './adminI18n.js'
import { missLabel } from './barcodeMissLabel'
import { readDocumentNow } from '../utils/confirmedWrite'
import { thanksOutcome } from './barcodeThanks'
import { confirmAction } from './confirmAction'

export const THANKS_TITLE = 'شكراً من رفيق'
export const thanksBody = name => `ضفنا المنتج اللي بلّغت عنه${name ? ' (' + name + ')' : ''} في رفيق. شكراً على مساعدتك.`

// One barcode row: the code, the name the report carried, how many times it was reported, the people waiting for the
// product, and the two actions — thank the watchers, then drop the row.
//
// Exported because the review queue draws this same row inside its own list: a barcode miss is one of the kinds of
// thing people send us, not a second screen. Reads happen only on the buttons (50 misses, then 200 watchers for one
// code); nothing is subscribed.
export function BarcodeMissRow({ row, seed = [], canClearWatchers = false, onDone = () => {}, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [watchers, setWatchers] = useState({})
  const [names, setNames] = useState({})

  const loadWatchers = async () => {
    setBusy(row.gtin)
    try {
      const snap = await getDocsFromServer(query(collection(db, 'barcodeWatchers'), where('gtin', '==', row.gtin), limit(200)))
      setWatchers(w => ({ ...w, [row.gtin]: snap.docs.map(d => ({ id: d.id, uid: d.data().uid })) }))
    } catch { setMsg(at('تعذّر تحميل مستنيين الباركود.')) }
    setBusy('')
  }

  const thank = async () => {
    const list = watchers[row.gtin] || []
    if (!list.length || busy) return
    if (!(await confirmAction({message: at('إرسال إشعار شكر إلى {n} مستخدم عن {gtin}؟ بعدها يتحذف طلب الإشعار.',{n:list.length,gtin:row.gtin})}))) return
    setBusy(row.gtin); setMsg('')
    try {
      const uids = [...new Set(list.map(w => w.uid))]
      const responses = []
      for (let i = 0; i < uids.length; i += 100) {
        const push = { uids: uids.slice(i, i + 100), title: THANKS_TITLE, body: thanksBody((names[row.gtin] || row.name || '').trim().slice(0, 60)), targetTab: 'home' }
        responses.push(await adminApi('/api/notify', { ...push, previewHash: previewHashOf(push), idempotencyKey: `thanks-${String(row.gtin || row.name || 'x').replace(/[^A-Za-z0-9_.:-]/g, '')}-${i}` }))
      }
      // A refused batch keeps the watchers where they are: the person was not thanked, so the request to
      // thank them must still be on the screen to try again.
      const outcome = thanksOutcome(responses)
      if (!outcome.ok) throw new Error(outcome.error)
      for (const w of list) await deleteDoc(doc(db, 'barcodeWatchers', w.id))
      setWatchers(x => ({ ...x, [row.gtin]: [] }))
      setMsg(at('اتبعت الشكر لـ {n} مستخدم. خدمة الإشعارات قبلت {sent} طلب إرسال، مش تأكيد وصول.',{n:uids.length,sent:outcome.sent}))
    } catch { setMsg(at('الإرسال ما اكتملش. طلبات الإشعار لسه موجودة، جرّب تاني.')) }
    setBusy('')
  }

  // A discarded row is kept: it leaves the queue with who dropped it and why, instead of disappearing.
  const discardRow = async () => {
    if (busy) return
    const reason = window.prompt(at('سبب الشطب (اختياري)'))
    if (reason === null) return // cancelling the prompt cancels the discard, it does not confirm it
    setBusy(row.gtin); setMsg('')
    try {
      const result = await adminApi('/api/suggestions', { action: 'discard', collection: 'barcodeMisses', id: row.id, reason })
      if (!result.ok) throw new Error(result.error || 'failed')
      setMsg(at('اتشطب. الصف لسه محفوظ في «مشطوب».'))
      onDone({ ...row, discarded: true })
    } catch { setMsg(at('الشطب ما اتحفظش.')) }
    setBusy('')
  }
  const done = async () => {
    if (busy || (watchers[row.gtin] || []).length) return
    if (!(await confirmAction({message: at('حذف بلاغ الباركود {gtin} نهائي؟ الصف هيتشال من السجل ومفيش تراجع. لو عايز تحتفظ بيه، استخدم «شطبه».',{gtin:row.gtin})}))) return
    setBusy(row.gtin)
    try {
      const ref = doc(db, 'barcodeMisses', row.id)
      await deleteDoc(ref)
      // A queued delete resolves on the phone; the row leaves the screen only once the server's copy is gone.
      if (await readDocumentNow(ref)) throw new Error('miss-not-deleted')
      onDone(row)
    } catch { setMsg(at('ما اتشالش.')) }
    setBusy('')
  }

  return <li className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3 text-sm dark:border-night-line">
    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700 dark:bg-night dark:text-slate-300">{at('باركود مش موجود')}</span>
    <bdi dir="ltr" className="font-mono font-bold">{row.gtin}</bdi>
    {row.name && <bdi dir="auto" className="min-w-0 break-words text-xs font-semibold">{row.name}</bdi>}
    {!row.name && <span className="text-xs text-slate-500 dark:text-slate-400">{at('بلاغ من غير اسم منتج — السجل فيه الباركود والتاريخ بس')}</span>}
    {Number(row.count) > 1 && <span data-testid="miss-count" className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-nile dark:bg-brand/20 dark:text-mint">{at('{n} بلاغ',{n:Number(row.count)})}</span>}
    <span data-testid="miss-label" className={'rounded-full px-2 py-0.5 text-xs font-bold ' + (missLabel(row.gtin, seed, lang).inBundle ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200' : 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200')}>{missLabel(row.gtin, seed, lang).text}</span>
    <span className="text-xs text-slate-500">{row.ts?.toDate ? arDate(row.ts.toDate(),{lang}) : ''}</span>
    {/* 22 Dec 2026: this is a button (it loads the watchers) that sat in a row of static chips wearing the same
        shape, so nothing on the row said it could be pressed. It keeps the count and gains a border and an
        underline, and its accessible name says what pressing it does. */}
    <Button size="sm" variant="ghost" className="border border-line underline dark:border-night-line" aria-label={at('اعرض متابعي الباركود {gtin}', { gtin: row.gtin })} onClick={loadWatchers} disabled={!!busy}>{at('متابعين الباركود')}{watchers[row.gtin] ? ` (${watchers[row.gtin].length})` : ''}</Button>
    {!!(watchers[row.gtin] || []).length && canClearWatchers && <>
      <input aria-label={at('اسم المنتج للإشعار (اختياري)')} className="min-w-0 rounded-lg border border-line px-2 py-1 text-xs dark:border-night-line dark:bg-night" placeholder={at('اسم المنتج للإشعار (اختياري)')} maxLength={60} value={names[row.gtin] || ''} onChange={e => setNames(n => ({ ...n, [row.gtin]: e.target.value }))} />
      <Button size="sm" variant="primary" onClick={thank} disabled={!!busy}>{at('ابعت شكر')}</Button>
    </>}
    {!!(watchers[row.gtin] || []).length && !canClearWatchers && <p className="w-full text-xs text-slate-500">{at('إرسال الشكر وشطب المنتظرين محتاج صلاحية «الرسائل والإشعارات» أو «المدارس والمواصلات».')}</p>}
    {/* 22 Dec 2026: «اتضاف، اشطبه» and «شطبه» sat side by side in the same ghost style, and a reader could not tell
        that the first closes a report as added while the second throws the report away. Different words, different
        weight: the one that records an addition is primary, the one that discards is ghost. The ghost keeps a border
        because on the dark panel a borderless ghost reads as plain text, and this one wraps onto its own line where
        nothing else in the row marks it as pressable. */}
    <Button size="sm" variant="primary" title={at('يقفل البلاغ لأنه اتضاف للدليل')} onClick={done} disabled={!!busy || !!(watchers[row.gtin] || []).length}>{at('اتضاف — اقفل البلاغ')}</Button>
    <Button size="sm" variant="ghost" className="border border-line dark:border-night-line" title={at('يشيل البلاغ من غير ما يضيف حاجة للدليل')} onClick={discardRow} disabled={!!busy}>{at('شطب البلاغ')}</Button>
    {msg && <p role="status" className="w-full text-xs">{msg}</p>}
  </li>
}

export default function BarcodeMissesPanel({ canClearWatchers = false, lang='ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [rows, setRows] = useState(null), [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  const [seed, setSeed] = useState([])
  const load = async () => {
    setBusy('load'); setMsg('')
    try {
      const snap = await getDocsFromServer(query(collection(db, 'barcodeMisses'), orderBy('ts', 'desc'), limit(50)))
      setRows(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      import('../data/productsSeed').then(m => setSeed(m.EGYPT_PRODUCTS_SEED || [])).catch(() => {})
    } catch { setMsg(at('تعذّر تحميل الباركودات. راجع الصلاحيات والاتصال.')) }
    setBusy('')
  }
  const drop = row => setRows(r => r.filter(x => x.id !== row.id))
  return <div dir={adminDir(lang)}><Card title={at('باركودات مش موجودة')} subtitle={at('الباركودات اللي المستخدمين مسحوها ومش في الدليل، وبلاغات «المعلومة اتغيّرت» على منتجات موجودة (راجع سجل المنتج الأول). أضف المنتج في الحزمة، ابعت الشكر للي طلب إشعار، وبعدها اشطب الباركود.')}>
    <Button variant="primary" onClick={load} disabled={!!busy}>{rows ? at('حدّث القائمة') : at('حمّل آخر 50 باركود')}</Button>
    {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    {rows && !rows.length && <p className="mt-3 text-sm">{at('مفيش باركودات مستنية.')}</p>}
    <ul className="mt-3 space-y-2">
      {(rows || []).map(row => <BarcodeMissRow key={row.id} row={row} seed={seed} canClearWatchers={canClearWatchers} onDone={drop} lang={lang} />)}
    </ul>
  </Card></div>
}
