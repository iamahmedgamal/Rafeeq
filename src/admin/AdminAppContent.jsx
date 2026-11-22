import { useEffect, useMemo, useState } from 'react'
import { doc, getDocFromServer, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { audit } from '../audit'
import { VARIANTS } from '../data/variants'
import { EMBASSIES } from '../data/abroad'
import { VISA_GUIDES } from '../data/visaGuides'
import { embassyCityId, normalizeAppContent, upsertContentItem } from '../utils/appContent'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'

// Draft/emulator-only until the production write path (versioned vs plain settings doc) is decided and approved.
const PUBLISH_ENABLED = import.meta.env.VITE_FIREBASE_EMULATORS === '1'
const NOTE_KINDS = [
  { kind: 'embassyNote', title: 'ملاحظة على سفارة أو قنصلية', subtitle: 'ملاحظة مؤرخة ومصدرها إضافية فقط. مش بتغيّر العنوان ولا التليفون ولا المواعيد.', label: 'البعثة', saved: 'اتحفظت الملاحظة. بتظهر تحت بيانات البعثة مع المصدر والتاريخ، ومش بتغيّر العنوان ولا التليفون ولا المواعيد.',
    options: EMBASSIES.map(e => ({ id: e.cityEn, label: e.name })), keys: id => ({ cityId: embassyCityId(id) }), same: (i, k) => i.cityId === k.cityId },
  { kind: 'visaNote', title: 'ملاحظة على نوع تأشيرة', subtitle: 'ملاحظة مؤرخة ومصدرها إضافية فقط. مش بتغيّر الشروط ولا الرسوم اللي في الدليل.', label: 'نوع التأشيرة', saved: 'اتحفظت الملاحظة. بتظهر تحت نوع التأشيرة مع المصدر والتاريخ، ومش بتغيّر الشروط ولا الرسوم.',
    options: VISA_GUIDES.flatMap(g => g.types.map(t => ({ id: `${g.id}/${t.id}`, label: `${g.country} / ${t.name || t.id}` }))), keys: id => { const [countryId, typeId] = id.split('/'); return { countryId, typeId } }, same: (i, k) => i.countryId === k.countryId && i.typeId === k.typeId }
]
const keyText = i => i.kind === 'embassyNote' ? `embassy/${i.cityId}` : i.kind === 'visaNote' ? `visa/${i.countryId}/${i.typeId}` : `${i.serviceId}/${i.variantId}`
function NoteEditor({ spec, items, ready, busy, setBusy, setMessage, load }) {
  const [pick, setPick] = useState('')
  const [f, setF] = useState({ note: '', sourceUrl: '', sourceDate: '' })
  const keys = pick ? spec.keys(pick) : null
  useEffect(() => {
    const hit = keys && items.find(i => i.kind === spec.kind && spec.same(i, keys))
    setF({ note: hit?.patch.note || '', sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [pick, items])
  const save = async () => {
    if (!keys) return
    const next = upsertContentItem(items, { kind: spec.kind, ...keys, patch: { note: f.note.trim() }, sourceUrl: f.sourceUrl.trim(), sourceDate: f.sourceDate.trim() })
    if (!next) { setMessage('راجع الحقول: ملاحظة، رابط مصدر HTTPS، وتاريخ بصيغة 2026-11-22.'); return }
    setBusy(true)
    try {
      await setDoc(doc(db, 'settings', 'appContent'), { schemaVersion: 1, items: next.items })
      await audit('save_app_content', `${spec.kind}/${pick}`)
      setMessage(spec.saved); await load({ preserveMessage: true })
    } catch { setMessage('الحفظ فشل. مفيش تغيير اتنشر.') } finally { setBusy(false) }
  }
  return <Card className="mt-4" title={spec.title} subtitle={spec.subtitle}>
    <select className={inputCls} value={pick} onChange={e => setPick(e.target.value)} aria-label={spec.label}>
      <option value="">اختار...</option>
      {spec.options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
    </select>
    {pick && <div className="mt-3 grid gap-2">
      <Field label="الملاحظة"><textarea className={textareaCls} rows={3} value={f.note} onChange={e => setF(x => ({ ...x, note: e.target.value }))} /></Field>
      <Field label="رابط المصدر الرسمي (HTTPS)"><input dir="ltr" className={inputCls} value={f.sourceUrl} onChange={e => setF(x => ({ ...x, sourceUrl: e.target.value }))} /></Field>
      <Field label="تاريخ قراءة المصدر"><input dir="ltr" className={inputCls} placeholder="2026-11-22" value={f.sourceDate} onChange={e => setF(x => ({ ...x, sourceDate: e.target.value }))} /></Field>
      <div><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={save}>نشر الملاحظة</Button>{!PUBLISH_ENABLED && <p role="status" data-testid="note-draft-only" className="mt-2 text-xs">مسودة فقط: النشر على البيانات الحقيقية مقفول لحد اعتماد مسار الكتابة.</p>}</div>
    </div>}
  </Card>
}
const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean)
const editable = Object.entries(VARIANTS).flatMap(([serviceId, list]) => list.filter(v => !v.goto).map(v => ({ serviceId, variantId: v.id, base: v })))

export default function AdminAppContent() {
  const [items, setItems] = useState([])
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [pick, setPick] = useState('')
  const [form, setForm] = useState({ name: '', docs: '', steps: '', note: '', sourceUrl: '', sourceDate: '' })
  const target = useMemo(() => editable.find(e => `${e.serviceId}/${e.variantId}` === pick), [pick])
  const load = async ({ preserveMessage = false } = {}) => {
    setReady(false)
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'appContent'))
      setItems(normalizeAppContent(snap.exists() ? snap.data() : null).items)
      setReady(true); if (!preserveMessage) setMessage('')
    } catch { setMessage('تعذر تحميل المحتوى من السيرفر. مفيش حاجة اتغيّرت.') }
  }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!target) return
    const hit = items.find(i => i.kind === 'variants' && i.serviceId === target.serviceId && i.variantId === target.variantId)
    const cur = { ...target.base, ...(hit?.patch || {}) }
    setForm({ name: cur.name || '', docs: (cur.docs || []).join('\n'), steps: (cur.steps || []).join('\n'), note: cur.note || '', sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [pick, items])
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const save = async () => {
    if (!target) return
    const patch = {}
    const base = target.base
    if (form.name.trim() && form.name.trim() !== base.name) patch.name = form.name.trim()
    if (form.docs.trim() && lines(form.docs).join('\n') !== (base.docs || []).join('\n')) patch.docs = lines(form.docs)
    if (form.steps.trim() && lines(form.steps).join('\n') !== (base.steps || []).join('\n')) patch.steps = lines(form.steps)
    if (form.note.trim() && form.note.trim() !== (base.note || '')) patch.note = form.note.trim()
    const next = upsertContentItem(items, { kind: 'variants', serviceId: target.serviceId, variantId: target.variantId, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() })
    if (!next) { setMessage('راجع الحقول: لازم تغيير واحد على الأقل، رابط مصدر HTTPS، وتاريخ بصيغة 2026-11-22. النص حتى 600 حرف و20 سطر بدون روابط HTML.'); return }
    setBusy(true)
    try {
      await setDoc(doc(db, 'settings', 'appContent'), { schemaVersion: 1, items: next.items })
      await audit('save_app_content', `${target.serviceId}/${target.variantId}`)
      setMessage('اتحفظ. التعديل بيظهر في التطبيق مع رابط المصدر وتاريخه. النسخة السابقة مش محفوظة. لو عايز ترجع للأصل، شيل التعديل من القائمة تحت.')
      await load({ preserveMessage: true })
    } catch { setMessage('الحفظ فشل. مفيش تغيير اتنشر.') } finally { setBusy(false) }
  }
  const revert = async item => {
    setBusy(true)
    try {
      const rest = items.filter(i => i !== item)
      await setDoc(doc(db, 'settings', 'appContent'), { schemaVersion: 1, items: rest })
      await audit('revert_app_content', keyText(item))
      setMessage('اتشال التعديل والتطبيق رجع للنص الأصلي.'); await load({ preserveMessage: true })
    } catch { setMessage('الحفظ فشل. مفيش تغيير اتنشر.') } finally { setBusy(false) }
  }
  return <div>
    <PageHeader title="أنواع الطلب في المصالح (أوراق وخطوات)" subtitle="تعديل نص نوع طلب موجود فقط. كل تعديل لازم له مصدر رسمي HTTPS وتاريخ. الرسوم مش بتتعدّل من هنا." actions={<Button disabled={busy} onClick={() => load()}>إعادة تحميل المحتوى</Button>} />
    {message && <p role="status" className="mb-3 rounded-xl bg-paper p-3 text-sm dark:bg-night">{message}</p>}
    <Card title="اختار نوع الطلب" subtitle={`${editable.length} نوع طلب قابل للتعديل`}>
      <select className={inputCls} value={pick} onChange={e => setPick(e.target.value)} aria-label="نوع الطلب">
        <option value="">اختار...</option>
        {editable.map(e => <option key={`${e.serviceId}/${e.variantId}`} value={`${e.serviceId}/${e.variantId}`}>{e.serviceId} / {e.base.name}</option>)}
      </select>
      {target && <div className="mt-3 grid gap-2">
        <Field label="الاسم"><input className={inputCls} value={form.name} maxLength={600} onChange={e => set('name', e.target.value)} /></Field>
        <Field label="الأوراق (سطر لكل ورقة)"><textarea className={textareaCls} rows={5} value={form.docs} onChange={e => set('docs', e.target.value)} /></Field>
        <Field label="الخطوات (سطر لكل خطوة)"><textarea className={textareaCls} rows={5} value={form.steps} onChange={e => set('steps', e.target.value)} /></Field>
        <Field label="ملاحظة"><textarea className={textareaCls} rows={2} value={form.note} onChange={e => set('note', e.target.value)} /></Field>
        <Field label="رابط المصدر الرسمي (HTTPS)"><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={e => set('sourceUrl', e.target.value)} /></Field>
        <Field label="تاريخ قراءة المصدر"><input dir="ltr" className={inputCls} placeholder="2026-11-22" value={form.sourceDate} onChange={e => set('sourceDate', e.target.value)} /></Field>
        <div><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={save}>نشر التعديل</Button>{!PUBLISH_ENABLED && <p role="status" data-testid="appcontent-draft-only" className="mt-2 text-xs text-amber-700 dark:text-amber-300">مسودة فقط: النشر على الإنتاج متوقف لحد اعتماد مسار الحفظ. التجربة بتتم على المحاكي بس.</p>}</div>
      </div>}
    </Card>
    {NOTE_KINDS.map(k => <NoteEditor key={k.kind} spec={k} items={items} ready={ready} busy={busy} setBusy={setBusy} setMessage={setMessage} load={load} />)}
    <Card className="mt-4" title="التعديلات المنشورة" subtitle={ready ? `${items.length} تعديل صالح` : 'جاري التحميل'}>
      {items.length === 0 && ready && <p className="text-sm">مفيش تعديلات. التطبيق بيعرض النص الأصلي.</p>}
      {items.map(i => <div key={`${i.kind}-${keyText(i)}`} className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-line p-2 text-xs dark:border-night-line">
        <span dir="ltr">{keyText(i)} · {Object.keys(i.patch).join(', ')} · {i.sourceDate}</span>
        <Button disabled={busy || !PUBLISH_ENABLED} onClick={() => revert(i)}>شيل التعديل</Button>
      </div>)}
    </Card>
  </div>
}
