import { useEffect, useState } from 'react'
import { VISA_GUIDES } from '../data/visaGuides'
import { upsertContentItem, visaProcedureFor } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
const targets = VISA_GUIDES.flatMap(g => g.types.map(t => ({ id: `${g.id}/${t.id}`, label: `${g.country} / ${t.name}`, countryId: g.id, typeId: t.id, base: t })))
const lines = value => value.split('\n').map(row => row.trim()).filter(Boolean)
export default function VisaProcedureEditor({ items, ready, busy, propose, setMessage, abandon, markDirty , lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [country, setCountry] = useState(''), [pick, setPick] = useState(''), [form, setForm] = useState({ steps: '', where: '', sourceUrl: '', sourceDate: '' })
  const guide = VISA_GUIDES.find(row => row.id === country)
  const choices = targets.filter(row => row.countryId === country)
  const target = targets.find(row => row.id === pick)
  useEffect(() => {
    const hit = target && visaProcedureFor(items, target.countryId, target.typeId)
    setForm({ steps: (hit?.patch.steps || target?.base.steps?.map(row => row.text) || []).join('\n'), where: (hit?.patch.where || target?.base.where?.map(row => row.text) || []).join('\n'), sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [target, items])
  const set = (field, value) => { markDirty(); setForm(current => ({ ...current, [field]: value })) }
  const review = () => {
    const old = target && visaProcedureFor(items, target.countryId, target.typeId), patch = {}
    if (!target) return
    for (const key of ['steps', 'where']) {
      const value = lines(form[key])
      if (old?.patch[key] && !value.length) { setMessage(at('الحقل الفارغ مش بيمسح تعديل منشور. استخدم مراجعة إزالة التعديل من القائمة.')); return }
      if (old?.patch[key] || JSON.stringify(value) !== JSON.stringify(target.base[key].map(row => row.text))) patch[key] = value
    }
    const next = upsertContentItem(items, { kind: 'visaProcedure', countryId: target.countryId, typeId: target.typeId, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate })
    if (!next) { setMessage(at('راجع التغيير ومصدر HTTPS وتاريخ قراءة غير مستقبلي. كل قائمة من 1 إلى 20 سطرًا، وكل سطر حتى 600 حرف.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('{label}: خطوات وجهة تقديم',{label:target.label}))
  }
  return <Card dir={adminDir(lang)} title={at('خطوات وجهة تقديم التأشيرة')} subtitle={at('نفس الدول والأنواع الموجودة. الخطوات وجهة التقديم فقط، من غير تغيير أهلية أو أوراق أو رسوم أو شروط طبية. المصدر والتاريخ يخصوا الحقول المعدّلة بس.')}>
    <Field label={at('دولة إجراء التأشيرة')}><select aria-label={at('دولة إجراء التأشيرة')} className={inputCls} value={country} onChange={event => { if (abandon()) { setCountry(event.target.value); setPick('') } }}><option value="">{at('اختار الدولة...')}</option>{VISA_GUIDES.map(g => <option key={g.id} value={g.id}>{g.country}</option>)}</select></Field>
    {guide && <select aria-label={at('نوع إجراء التأشيرة')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار...')}</option>{choices.map(row => <option key={row.id} value={row.id}>{row.base.name}</option>)}</select>}
    {target && <div className="mt-3 grid gap-3"><p data-testid="visa-procedure-identity" className="break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.label}</p>
      <Field label={at('خطوات التأشيرة (سطر لكل خطوة)')}><textarea className={textareaCls} rows={4} value={form.steps} onChange={event => set('steps', event.target.value)}/></Field>
      <Field label={at('جهة تقديم التأشيرة (سطر لكل جهة)')}><textarea className={textareaCls} rows={4} value={form.where} onChange={event => set('where', event.target.value)}/></Field>
      <Field label={at('مصدر إجراء التأشيرة (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)}/></Field>
      <Field label={at('تاريخ قراءة إجراء التأشيرة')}><DateInput lang={lang}  className={inputCls} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)}/></Field>
      <Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة إجراء التأشيرة قبل النشر')}</Button>
    </div>}
  </Card>
}
