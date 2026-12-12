import { useEffect, useState } from 'react'
import { collection, deleteDoc, doc, getDocsFromServer, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../firebase'
import { adminApi } from './api'
import { Button, Card } from './ui'
import { missLabel } from './barcodeMissLabel'
import { readDocumentNow } from '../utils/confirmedWrite'
import { thanksOutcome } from './barcodeThanks'

export const THANKS_TITLE = 'شكراً من رفيق'
export const thanksBody = name => `ضفنا المنتج اللي بلّغت عنه${name ? ' (' + name + ')' : ''} في رفيق. شكراً على مساعدتك.`
// Reads happen only on the buttons (50 misses, then 200 watchers for one code). Nothing is subscribed.
export default function BarcodeMissesPanel({ canClearWatchers = false, focus = null }) {
  const [rows, setRows] = useState(null), [busy, setBusy] = useState(''), [msg, setMsg] = useState('')
  // Arriving from the overview's barcode card: it counted the whole collection and this panel lists the newest 50,
  // so it opens on its own and says how many it is showing out of the number the card counted.
  const focusTotal = Number(focus?.total)
  const focusAuto = focus?.anchor === 'barcode-misses' && !!focus?.autoLoad
  const [watchers, setWatchers] = useState({}), [names, setNames] = useState({}), [seed, setSeed] = useState([])
  useEffect(() => {
    if (!focusAuto) return
    load()
    if (typeof document !== 'undefined') document.getElementById('barcode-misses')?.scrollIntoView?.({ block: 'start' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusAuto])
  const load = async () => {
    setBusy('load'); setMsg('')
    try {
      const snap = await getDocsFromServer(query(collection(db, 'barcodeMisses'), orderBy('ts', 'desc'), limit(50)))
      setRows(snap.docs.map(d => ({ id: d.id, ...d.data() })))
      import('../data/productsSeed').then(m => setSeed(m.EGYPT_PRODUCTS_SEED || [])).catch(() => {})
    } catch { setMsg('تعذّر تحميل الباركودات. راجع الصلاحيات والاتصال.') }
    setBusy('')
  }
  const loadWatchers = async gtin => {
    setBusy(gtin)
    try {
      const snap = await getDocsFromServer(query(collection(db, 'barcodeWatchers'), where('gtin', '==', gtin), limit(200)))
      setWatchers(w => ({ ...w, [gtin]: snap.docs.map(d => ({ id: d.id, uid: d.data().uid })) }))
    } catch { setMsg('تعذّر تحميل المنتظرين.') }
    setBusy('')
  }
  const thank = async row => {
    const list = watchers[row.gtin] || []
    if (!list.length || busy) return
    if (!window.confirm(`إرسال إشعار شكر إلى ${list.length} مستخدم عن ${row.gtin}؟ بعدها يتحذف طلب الإشعار.`)) return
    setBusy(row.gtin); setMsg('')
    try {
      const uids = [...new Set(list.map(w => w.uid))]
      const responses = []
      for (let i = 0; i < uids.length; i += 100) responses.push(await adminApi('/api/notify', { uids: uids.slice(i, i + 100), title: THANKS_TITLE, body: thanksBody((names[row.gtin] || row.name || '').trim().slice(0, 60)), targetTab: 'home' }))
      // A refused batch keeps the watchers where they are: the person was not thanked, so the request to
      // thank them must still be on the screen to try again.
      const outcome = thanksOutcome(responses)
      if (!outcome.ok) throw new Error(outcome.error)
      for (const w of list) await deleteDoc(doc(db, 'barcodeWatchers', w.id))
      setWatchers(x => ({ ...x, [row.gtin]: [] }))
      setMsg(`اتبعت الشكر لـ ${uids.length} مستخدم. خدمة الإشعارات قبلت ${outcome.sent} طلب إرسال، مش تأكيد وصول.`)
    } catch { setMsg('الإرسال ما اكتملش. طلبات الإشعار لسه موجودة، جرّب تاني.') }
    setBusy('')
  }
  const done = async row => {
    if (busy || (watchers[row.gtin] || []).length) return
    setBusy(row.gtin)
    try {
      const ref = doc(db, 'barcodeMisses', row.id)
      await deleteDoc(ref)
      // A queued delete resolves on the phone; the row leaves the screen only once the server's copy is gone.
      if (await readDocumentNow(ref)) throw new Error('miss-not-deleted')
      setRows(r => r.filter(x => x.id !== row.id))
    } catch { setMsg('ما اتشالش.') }
    setBusy('')
  }
  return <div id="barcode-misses"><Card title="باركودات مش موجودة" subtitle="الباركودات اللي المستخدمين مسحوها ومش في الدليل، وبلاغات «المعلومة اتغيّرت» على منتجات موجودة (راجع سجل المنتج الأول). أضف المنتج في الحزمة، ابعت الشكر للي طلب إشعار، وبعدها اشطب الباركود.">
    <Button variant="primary" onClick={load} disabled={!!busy}>{rows ? 'حدّث القائمة' : 'حمّل آخر 50 باركود'}</Button>
    {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    {rows && Number.isSafeInteger(focusTotal) && focusTotal > 0 && <p role="status" className="mt-2 text-xs font-bold text-slate-600 dark:text-slate-300">معروض {rows.length} من أصل {focusTotal} سجل عدّهم كارت الرئيسية. الأحدث الأول، والحد 50 في القائمة الواحدة.</p>}
    {rows && !rows.length && <p className="mt-3 text-sm">مفيش باركودات مستنية.</p>}
    <ul className="mt-3 space-y-2">
      {(rows || []).map(row => <li key={row.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3 text-sm dark:border-night-line">
        <bdi dir="ltr" className="font-mono font-bold">{row.gtin}</bdi>
        {row.name && <bdi dir="auto" className="min-w-0 break-words text-xs font-semibold">{row.name}</bdi>}
        <span data-testid="miss-label" className={'rounded-full px-2 py-0.5 text-xs font-bold ' + (missLabel(row.gtin, seed).inBundle ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700')}>{missLabel(row.gtin, seed).text}</span>
        <span className="text-xs text-slate-500">{row.ts?.toDate ? row.ts.toDate().toISOString().slice(0, 10) : ''}</span>
        <Button size="sm" onClick={() => loadWatchers(row.gtin)} disabled={!!busy}>المنتظرين{watchers[row.gtin] ? ` (${watchers[row.gtin].length})` : ''}</Button>
        {!!(watchers[row.gtin] || []).length && canClearWatchers && <>
          <input className="min-w-0 rounded-lg border border-line px-2 py-1 text-xs dark:border-night-line dark:bg-night" placeholder="اسم المنتج للإشعار (اختياري)" maxLength={60} value={names[row.gtin] || ''} onChange={e => setNames(n => ({ ...n, [row.gtin]: e.target.value }))} />
          <Button size="sm" variant="primary" onClick={() => thank(row)} disabled={!!busy}>ابعت شكر</Button>
        </>}
        {!!(watchers[row.gtin] || []).length && !canClearWatchers && <p className="w-full text-xs text-slate-500">إرسال الشكر وشطب المنتظرين محتاج صلاحية «الرسائل والإشعارات» أو «المدارس والمواصلات».</p>}
        <Button size="sm" variant="ghost" onClick={() => done(row)} disabled={!!busy || !!(watchers[row.gtin] || []).length}>اتضاف، اشطبه</Button>
      </li>)}
    </ul>
  </Card></div>
}
