import { useEffect, useState } from 'react'
import { CONSULAR_SERVICES_GUIDE } from '../data/abroad'
import { upsertContentItem, consularGuideFor } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
const lines = value => value.split('\n').map(row => row.trim()).filter(Boolean)
export default function ConsularGuideEditor({ items, ready, busy, propose, setMessage, abandon, markDirty , lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [pick, setPick] = useState(''), [form, setForm] = useState({ docs: '', steps: '', note: '', sourceUrl: '', sourceDate: '' })
  const target = CONSULAR_SERVICES_GUIDE.find(row => row.id === pick)
  useEffect(() => {
    const hit = target && consularGuideFor(items, target.id)
    setForm({ docs: hit?.patch.docs ?? target?.docs ?? '', steps: (hit?.patch.steps || target?.steps || []).join('\n'), note: hit?.patch.note ?? target?.note ?? '', sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [target, items])
  const set = (field, value) => { markDirty(); setForm(current => ({ ...current, [field]: value })) }
  const review = () => {
    if (!target) return
    const old = consularGuideFor(items, target.id), patch = {}
    for (const key of ['docs', 'steps', 'note']) {
      const value = key === 'steps' ? lines(form[key]) : form[key].trim(), base = target[key] || (key === 'steps' ? [] : '')
      if (old?.patch[key] && !value.length) { setMessage(at('الحقل الفارغ مش بيمسح تعديل منشور. استخدم مراجعة إزالة التعديل من القائمة.')); return }
      if (old?.patch[key] || JSON.stringify(value) !== JSON.stringify(base)) patch[key] = value
    }
    const next = upsertContentItem(items, { kind: 'consularGuide', itemId: target.id, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate })
    if (!next) { setMessage(at('راجع التغيير ومصدر HTTPS وتاريخ غير مستقبلي. كل نص حتى 600 حرف، والخطوات من 1 إلى 20 سطرًا.')); return }
    propose({ schemaVersion: 1, items: next.items }, target.title)
  }
  return <Card dir={adminDir(lang)} title={at('دليل الخدمات القنصلية')} subtitle={at('نفس 8 بنود الدليل، من غير تغيير الهوية أو العنوان أو الرسوم أو بيانات بعثة. المصدر يخص الحقول المعدّلة بس، ومش تعميم للشروط على كل البلاد.')}>
    <Field label={at('بند الخدمة القنصلية')}><select aria-label={at('بند الخدمة القنصلية')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار الخدمة...')}</option>{CONSULAR_SERVICES_GUIDE.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></Field>
    {target && <div className="mt-3 grid gap-3"><p data-testid="consular-guide-identity" className="rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.title}</p>
      {[['docs','أوراق الخدمة القنصلية'],['steps','خطوات الخدمة القنصلية (سطر لكل خطوة)'],['note','ملاحظة الخدمة القنصلية']].map(([key,label])=><Field key={key} label={at(label)}><textarea className={textareaCls} rows={4} disabled={busy} maxLength={key==='steps'?undefined:600} value={form[key]} onChange={event=>set(key,event.target.value)}/></Field>)}
      <Field label={at('مصدر الخدمة القنصلية (HTTPS)')}><input dir="ltr" className={inputCls} disabled={busy} value={form.sourceUrl} onChange={event=>set('sourceUrl',event.target.value)}/></Field>
      <Field label={at('تاريخ قراءة الخدمة القنصلية')}><DateInput lang={lang}  className={inputCls} disabled={busy} value={form.sourceDate} onChange={event=>set('sourceDate',event.target.value)}/></Field>
      <Button variant="primary" disabled={busy||!ready} onClick={review}>{at('مراجعة الخدمة القنصلية قبل النشر')}</Button>
    </div>}
  </Card>
}
