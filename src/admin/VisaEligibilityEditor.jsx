import { useEffect, useState } from 'react'
import { VISA_GUIDES } from '../data/visaGuides'
import { upsertContentItem, visaEligibilityFor } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
const targets = VISA_GUIDES.flatMap(g => g.types.map(t => ({ id: `${g.id}/${t.id}`, label: `${g.country} / ${t.name}`, countryId: g.id, typeId: t.id, base: t })))
const lines = value => value.split('\n').map(row => row.trim()).filter(Boolean)
export default function VisaEligibilityEditor({ items, ready, busy, propose, setMessage, abandon, markDirty , lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [country, setCountry] = useState(''), [pick, setPick] = useState(''), [form, setForm] = useState({ eligibility: '', caveats: '', sourceUrl: '', sourceDate: '' })
  const guide = VISA_GUIDES.find(row => row.id === country)
  const target = targets.find(row => row.id === pick)
  useEffect(() => {
    const hit = target && visaEligibilityFor(items, target.countryId, target.typeId)
    setForm({ eligibility: hit?.patch.eligibility ?? target?.base.eligibility.text ?? '', caveats: (hit?.patch.caveats || target?.base.caveats || []).join('\n'), sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [target, items])
  const set = (field, value) => { markDirty(); setForm(current => ({ ...current, [field]: value })) }
  const review = () => {
    if (!target) return
    const old = visaEligibilityFor(items, target.countryId, target.typeId), patch = {}
    const eligibility = form.eligibility.trim(), caveats = lines(form.caveats)
    if ((old?.patch.eligibility && !eligibility) || (old?.patch.caveats && !caveats.length)) { setMessage(at('الحقل الفارغ مش بيمسح تعديل منشور. استخدم مراجعة إزالة التعديل من القائمة.')); return }
    if (old?.patch.eligibility || eligibility !== target.base.eligibility.text) patch.eligibility = eligibility
    if (old?.patch.caveats || JSON.stringify(caveats) !== JSON.stringify(target.base.caveats || [])) patch.caveats = caveats
    const next = upsertContentItem(items, { kind: 'visaEligibility', countryId: target.countryId, typeId: target.typeId, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate })
    if (!next) { setMessage(at('راجع تغيير الأهلية أو التنبيهات، مصدر HTTPS وتاريخ غير مستقبلي. النص حتى 600 حرف، والتنبيهات من 1 إلى 20 سطرًا.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('{label}: أهلية وتنبيهات',{label:target.label}))
  }
  return <Card dir={adminDir(lang)} title={at('أهلية وتنبيهات التأشيرة')} subtitle={at('نفس الدول والأنواع الموجودة. الأهلية والتنبيهات فقط، من غير تغيير أوراق أو خطوات أو رسوم أو فحص طبي أو علامات التجهيز. المصدر والتاريخ للحقول المعدّلة بس.')}>
    <Field label={at('دولة أهلية التأشيرة')}><select aria-label={at('دولة أهلية التأشيرة')} className={inputCls} value={country} disabled={busy} onChange={event => { if (abandon()) { setCountry(event.target.value); setPick('') } }}><option value="">{at('اختار الدولة...')}</option>{VISA_GUIDES.map(g => <option key={g.id} value={g.id}>{g.country}</option>)}</select></Field>
    {guide && <select aria-label={at('نوع أهلية التأشيرة')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار النوع...')}</option>{targets.filter(row => row.countryId === country).map(row => <option key={row.id} value={row.id}>{row.base.name}</option>)}</select>}
    {target && <div className="mt-3 grid gap-3"><p data-testid="visa-eligibility-identity" className="break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.label}</p>
      <Field label={at('مين يقدر يقدّم؟')}><textarea className={textareaCls} rows={4} maxLength={600} disabled={busy} value={form.eligibility} onChange={event => set('eligibility', event.target.value)}/></Field>
      <Field label={at('تنبيهات التأشيرة (سطر لكل تنبيه)')}><textarea className={textareaCls} rows={4} disabled={busy} value={form.caveats} onChange={event => set('caveats', event.target.value)}/></Field>
      <Field label={at('مصدر أهلية التأشيرة (HTTPS)')}><input dir="ltr" className={inputCls} disabled={busy} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)}/></Field>
      <Field label={at('تاريخ قراءة أهلية التأشيرة')}><DateInput lang={lang}  className={inputCls} disabled={busy} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)}/></Field>
      <Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة أهلية التأشيرة قبل النشر')}</Button>
    </div>}
  </Card>
}
