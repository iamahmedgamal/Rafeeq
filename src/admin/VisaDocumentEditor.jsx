import { useEffect, useState } from 'react'
import { VISA_GUIDES } from '../data/visaGuides'
import { visaPreparation, visaRowId } from '../utils/visaPreparation'
import { upsertContentItem } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
const targets = VISA_GUIDES.flatMap(g => g.types.flatMap(t => {
  const p = visaPreparation(g.id, t)
  return [['document', p.documents], ['guidance', p.guidance]].flatMap(([classification, rows]) => rows.map(row => ({ countryId: g.id, typeId: t.id, rowId: visaRowId(row), row, classification, id: visaRowId(row), label: `${g.country} / ${t.name} / ${row.text}` })))
}))
export default function VisaDocumentEditor({ items, ready, busy, propose, setMessage, abandon, markDirty , lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [includeIssuer,setIncludeIssuer]=useState(false)
  const [country, setCountry] = useState(''), [type, setType] = useState(''), [pick, setPick] = useState(''), [form, setForm] = useState({})
  const guide = VISA_GUIDES.find(row => row.id === country)
  const choices = targets.filter(row => row.countryId === country && row.typeId === type)
  const target = targets.find(row => row.id === pick)
  useEffect(() => {
    const hit = target && items.find(row => row.kind === 'visaDocument' && row.rowId === target.rowId && row.countryId === target.countryId && row.typeId === target.typeId)
    setForm({ text: hit?.patch.text || target?.row.text || '', classification: hit?.patch.classification || target?.classification || 'document', sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '',issuerText:hit?.patch.issuerText||'',issuerUrl:hit?.patch.issuerUrl||'',issuerDirectoryUrl:hit?.patch.issuerDirectoryUrl||'' });setIncludeIssuer(!!hit?.patch.issuerText)
  }, [target, items])
  const set = (key, value) => { markDirty(); setForm(old => ({ ...old, [key]: value })) }
  const review = () => {
    if (!target) return
    const next = upsertContentItem(items, { kind: 'visaDocument', countryId: target.countryId, typeId: target.typeId, rowId: target.rowId, patch: { text: form.text.trim(), classification: form.classification,...(includeIssuer?{issuerText:form.issuerText.trim(),issuerUrl:form.issuerUrl.trim(),...(form.issuerDirectoryUrl.trim()?{issuerDirectoryUrl:form.issuerDirectoryUrl.trim()}:{} )}:{}) }, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate })
    if (!next) { setMessage(at('راجع نص البند وتصنيفه ومصدر HTTPS وتاريخ قراءة غير مستقبلي.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('بند أوراق تأشيرة: {label}',{label:target.label}))
  }
  return <Card dir={adminDir(lang)} title={at('بند أوراق التأشيرة أو تنبيه')} subtitle={at('نفس البنود الموجودة فقط، من غير إضافة أو حذف هوية. التعديل لا يرث جهة استخراج الورقة القديمة. تقدر تدخل جهة موثقة مرتبطة بنفس نص الورقة في نفس المراجعة، والمصدر لازم يغطي النص والجهة. التنبيه مش بيقبل جهة استخراج. تأكد من التصنيف، الورقة قابلة لعلامة تجهيز والتنبيه مش ورقة.')}>
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={at('دولة بند التأشيرة')}><select aria-label={at('دولة بند التأشيرة')} className={inputCls} value={country} onChange={event => { if (abandon()) { setCountry(event.target.value); setType(''); setPick('') } }}><option value="">{at('اختار الدولة...')}</option>{VISA_GUIDES.map(g => <option key={g.id} value={g.id}>{g.country}</option>)}</select></Field>
      <Field label={at('نوع تأشيرة البند')}><select aria-label={at('نوع تأشيرة البند')} className={inputCls} value={type} disabled={!guide} onChange={event => { if (abandon()) { setType(event.target.value); setPick('') } }}><option value="">{at('اختار النوع...')}</option>{guide?.types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
    </div>
    {!!choices.length && <select aria-label={at('بند أوراق التأشيرة')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار...')}</option>{choices.map(row => <option key={row.id} value={row.id}>{row.row.text}</option>)}</select>}
    {target && <div className="mt-3 grid gap-3"><p data-testid="visa-document-identity" className="break-words rounded-xl bg-paper p-3 text-xs leading-6 dark:bg-night">{target.label}</p>
      <Field label={at('نص بند التأشيرة')}><textarea className={textareaCls} rows={4} maxLength={600} value={form.text || ''} onChange={event => set('text', event.target.value)}/></Field>
      <Field label={at('تصنيف بند التأشيرة')}><select aria-label={at('تصنيف بند التأشيرة')} className={inputCls} value={form.classification} onChange={event => {set('classification', event.target.value);if(event.target.value!=='document')setIncludeIssuer(false)}}><option value="document">{at('ورقة للتجهيز')}</option><option value="guidance">{at('شرط أو تنبيه، مش ورقة')}</option></select></Field>
      {form.classification==='document'&&<label className="flex min-h-11 items-center gap-2 text-sm accent-brand"><input aria-label={at('تحديد جهة استخراج موثقة')} type="checkbox" checked={includeIssuer} disabled={busy} onChange={event=>{markDirty();setIncludeIssuer(event.target.checked)}}/>{at('تحديد جهة استخراج موثقة مع نص الورقة')}</label>}
      {includeIssuer&&<div className="grid gap-2 rounded-xl border p-3"><Field label={at('وصف جهة استخراج الورقة')}><textarea className={textareaCls} rows={4} maxLength={600} disabled={busy} value={form.issuerText||''} onChange={event=>set('issuerText',event.target.value)}/></Field><Field label={at('رابط جهة استخراج الورقة (HTTPS)')}><input dir="ltr" className={inputCls} disabled={busy} value={form.issuerUrl||''} onChange={event=>set('issuerUrl',event.target.value)}/></Field><Field label={at('دليل فروع جهة الورقة (HTTPS، اختياري)')}><input dir="ltr" className={inputCls} disabled={busy} value={form.issuerDirectoryUrl||''} onChange={event=>set('issuerDirectoryUrl',event.target.value)}/></Field><p className="text-xs leading-6">{at('مش اختيار تلقائي لفرع، ولا عنوان متوقع من اسم الورقة. إزالة الجهة هنا تظهر في مراجعة نفس البند قبل النشر.')}</p></div>}
      <Field label={at('مصدر بند التأشيرة')}><input dir="ltr" className={inputCls} value={form.sourceUrl || ''} onChange={event => set('sourceUrl', event.target.value)}/></Field>
      <Field label={at('تاريخ قراءة بند التأشيرة')}><DateInput lang={lang}  className={inputCls} value={form.sourceDate || ''} onChange={event => set('sourceDate', event.target.value)}/></Field>
      <Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة بند التأشيرة قبل النشر')}</Button>
    </div>}
  </Card>
}
