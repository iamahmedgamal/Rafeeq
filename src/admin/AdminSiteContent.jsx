import { useEffect, useState } from 'react'
import { doc, getDocFromServer, setDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { audit } from '../audit'
import { normalizeSiteContent, SITE_FEATURE_IDS, SITE_LIMITS, siteTrainDraftIssues } from '../utils/siteContent'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'

const LABELS = { services: 'المصالح الحكومية', transit: 'المواصلات', worship: 'الصلاة والمصحف', family: 'بيتك وولادك', cards: 'بطاقات رفيق', products: 'دليل المنتجات', ai: 'مساعد رفيق' }
const emptyFeature = { title: '', body: '', titleEn: '', bodyEn: '' }

export default function AdminSiteContent() {
  const [features, setFeatures] = useState({})
  const [notes, setNotes] = useState([])
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const load = async ({ preserveMessage = false } = {}) => {
    setReady(false)
    try {
      const snap = await getDocFromServer(doc(db, 'settings', 'siteContent'))
      const value = normalizeSiteContent(snap.exists() ? snap.data() : null)
      setFeatures(value.features)
      setNotes(Object.entries(value.trainNotes).map(([no, row]) => ({ no, ...row })))
      setReady(true)
      if (!preserveMessage) setMessage('')
    } catch { setMessage('تعذر تحميل المحتوى من السيرفر. مفيش حاجة اتغيّرت.') }
  }
  useEffect(() => { load() }, [])
  const setField = (id, key, value) => setFeatures(old => ({ ...old, [id]: { ...emptyFeature, ...old[id], [key]: value } }))
  const setNote = (index, patch) => setNotes(old => old.map((row, i) => i === index ? { ...row, ...patch } : row))
  const save = async () => {
    const draft = {
      features,
      trainNotes: Object.fromEntries(notes.filter(row => row.no).map(row => [row.no.trim(), { note: row.note, reviewedAt: row.reviewedAt, source: row.source || '' }]))
    }
    const clean = normalizeSiteContent(draft)
    const problems = siteTrainDraftIssues(notes).map(issue => ({ 'missing-number': 'اكتب رقم القطار للملاحظة قبل الحفظ.', 'duplicate-number': 'فيه رقم قطار مكرر. خليه مرة واحدة لكل قطار.', 'invalid-source': 'رابط مصدر القطارات لازم يكون HTTPS صالح، أو سيبه فاضي.' }[issue.code]))
    for (const id of SITE_FEATURE_IDS) for (const key of Object.keys(emptyFeature)) {
      const typed = (features[id]?.[key] || '').trim()
      if (typed && !clean.features[id]?.[key]) problems.push(`${LABELS[id]}: نص طويل أو غير صالح`)
    }
    for (const row of notes.filter(item => item.no)) {
      if (!clean.trainNotes[row.no.trim()]) problems.push(`قطار ${row.no}: محتاج رقم صالح وملاحظة (حتى ${SITE_LIMITS.note} حرف) وتاريخ مراجعة بصيغة 2026-11-21، والمصدر لازم يكون HTTPS`)
    }
    if (problems.length) { setMessage([...new Set(problems)].join(' | ')); return }
    setBusy(true)
    try {
      await setDoc(doc(db, 'settings', 'siteContent'), clean)
      await audit('save_site_content', `${Object.keys(clean.features).length} بطاقات، ${Object.keys(clean.trainNotes).length} ملاحظات قطارات`)
      setMessage('اتحفظ. المحتوى عام وبيظهر للكل. النسخة السابقة مش محفوظة، فاحتفظ بنسخة من النص قبل التعديل.')
      await load({ preserveMessage: true })
    } catch { setMessage('الحفظ فشل. مفيش تغيير اتنشر.') } finally { setBusy(false) }
  }
  return <div>
    <PageHeader title="محتوى الموقع وملاحظات القطارات" subtitle="نصوص عامة فقط. أي حقل فاضي أو غير صالح بيرجع للنص الأصلي في التطبيق. مفيش أسعار ولا أسرار هنا." actions={<Button disabled={busy} onClick={load}>تحديث من السيرفر</Button>} />
    {message && <p role="status" className="mb-3 rounded-xl bg-paper p-3 text-sm dark:bg-night">{message}</p>}
    <Card title="بطاقات المميزات في الموقع" subtitle={`العنوان حتى ${SITE_LIMITS.title} حرف والوصف حتى ${SITE_LIMITS.body}. سيبه فاضي لو عايز النص الأصلي.`}>
      <div className="grid gap-4">{SITE_FEATURE_IDS.map(id => <details key={id} className="rounded-xl border border-line px-3 py-2 dark:border-night-line">
        <summary className="cursor-pointer text-sm font-bold">{LABELS[id]}</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Field label="العنوان بالعربي"><input className={inputCls} maxLength={SITE_LIMITS.title} value={features[id]?.title || ''} onChange={e => setField(id, 'title', e.target.value)} /></Field>
          <Field label="العنوان بالإنجليزي"><input dir="ltr" className={inputCls} maxLength={SITE_LIMITS.title} value={features[id]?.titleEn || ''} onChange={e => setField(id, 'titleEn', e.target.value)} /></Field>
          <Field label="الوصف بالعربي"><textarea className={textareaCls} rows={3} maxLength={SITE_LIMITS.body} value={features[id]?.body || ''} onChange={e => setField(id, 'body', e.target.value)} /></Field>
          <Field label="الوصف بالإنجليزي"><textarea dir="ltr" className={textareaCls} rows={3} maxLength={SITE_LIMITS.body} value={features[id]?.bodyEn || ''} onChange={e => setField(id, 'bodyEn', e.target.value)} /></Field>
        </div>
      </details>)}</div>
    </Card>
    <Card className="mt-4" title="ملاحظات على بطاقات القطارات" subtitle="ملاحظة قصيرة بتظهر تحت القطار، مع تاريخ المراجعة ورابط المصدر (اختياري). ده مش بيغيّر مواعيد ولا أسعار القطار.">
      <div className="grid gap-3">
        {notes.map((row, index) => <div key={index} className="grid gap-2 rounded-xl border border-line p-3 dark:border-night-line sm:grid-cols-[100px_1fr_150px]">
          <Field label="رقم القطار"><input dir="ltr" className={inputCls} maxLength={8} value={row.no} onChange={e => setNote(index, { no: e.target.value })} /></Field>
          <Field label="الملاحظة"><textarea className={textareaCls} rows={2} maxLength={SITE_LIMITS.note} value={row.note || ''} onChange={e => setNote(index, { note: e.target.value })} /></Field>
          <Field label="تاريخ المراجعة"><input dir="ltr" className={inputCls} placeholder="2026-11-21" value={row.reviewedAt || ''} onChange={e => setNote(index, { reviewedAt: e.target.value })} /></Field>
          <div className="sm:col-span-3 grid gap-2 sm:grid-cols-[1fr_auto]"><Field label="رابط المصدر (HTTPS)"><input dir="ltr" className={inputCls} value={row.source || ''} onChange={e => setNote(index, { source: e.target.value })} /></Field>
            <Button onClick={() => setNotes(old => old.filter((_, i) => i !== index))}>مسح الملاحظة</Button></div>
        </div>)}
        <div><Button disabled={notes.length >= SITE_LIMITS.trains} onClick={() => setNotes(old => [...old, { no: '', note: '', reviewedAt: '', source: '' }])}>إضافة ملاحظة قطار</Button></div>
      </div>
    </Card>
    <div className="mt-4"><Button variant="primary" disabled={busy || !ready} onClick={save}>نشر المحتوى</Button></div>
  </div>
}
