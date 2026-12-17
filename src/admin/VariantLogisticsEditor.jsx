import { useEffect, useMemo, useState } from 'react'
import { VARIANTS } from '../data/variants'
import { upsertContentItem, mergeVariantOverrides } from '../utils/appContent'
import { Button, Card, Field, inputCls, textareaCls } from './ui'
import {adminDir,adminText} from './adminI18n.js'
import DateInput from '../components/ui/DateInput.jsx'
const baseTargets = Object.entries(VARIANTS).flatMap(([serviceId, rows]) => rows.filter(row => !row.goto).map(base => ({ serviceId, variantId: base.id, base })))
const feeStates = { unconfirmed: 'غير مؤكدة', undated: 'غير مؤرخة', conflict: 'تعارض', reported: 'مصدر صحفي', not_published: 'الجهة مش ناشرة تعريفة', current: 'مبلغ مؤرّخ من مصدر رسمي' }
const blankFee = () => ({ label: '', price: '', state: 'unconfirmed' })
export default function VariantLogisticsEditor({ items, ready, busy, propose, setMessage, abandon, markDirty , lang = 'ar' }) {
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const [pick, setPick] = useState(''), [form, setForm] = useState({ online: '', duration: '', sourceUrl: '', sourceDate: '', fees: [] }), [feeEdit, setFeeEdit] = useState(false), [official, setOfficial] = useState(false)
  const targets=useMemo(()=>[...baseTargets,...Object.entries(mergeVariantOverrides(VARIANTS,items.filter(x=>x.kind==='variantCreate'))).flatMap(([serviceId,rows])=>rows.filter(x=>x.customVariant).map(base=>({serviceId,variantId:base.id,base})))],[items])
  const target = useMemo(() => targets.find(row => `${row.serviceId}/${row.variantId}` === pick), [pick,targets])
  useEffect(() => {
    const hit = target && items.find(row => row.kind === 'variantLogistics' && row.serviceId === target.serviceId && row.variantId === target.variantId)
    const current = { ...target?.base, ...hit?.patch }
    setForm({ online: current.online || '', duration: current.duration || '', fees: (current.fees || []).map(row => ({ label: String(row.label || ''), price: String(row.price ?? ''), state: row.state || 'unconfirmed' })), sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' }); setFeeEdit(!!hit?.patch.fees); setOfficial(false)
  }, [target, items])
  const set = (key, value) => { markDirty(); setForm(previous => ({ ...previous, [key]: value })); if (key === 'fees' || key === 'sourceUrl' || key === 'sourceDate') setOfficial(false) }
  const fee = (index, key, value) => set('fees', form.fees.map((row, i) => i === index ? { ...row, [key]: value } : row))
  const review = () => {
    if (!target) return
    const patch = {}, old = items.find(row => row.kind === 'variantLogistics' && row.serviceId === target.serviceId && row.variantId === target.variantId)
    for (const field of ['online', 'duration']) if (old?.patch[field] !== undefined && !form[field].trim()) { setMessage(at('لإزالة تعديل كامل استخدم مراجعة إزالة التعديل من القائمة. الحقل الفارغ مش هيمسح قيمة منشورة تلقائيًا.')); return }
    for (const field of ['online', 'duration']) if (form[field].trim() && (old?.patch[field] !== undefined || form[field].trim() !== (target.base[field] || ''))) patch[field] = form[field].trim()
    if (feeEdit) {
      if (form.fees.some(row => row.state === 'current') && !official) { setMessage(at('أكد إن كل مبلغ معلّم مؤرّخ موجود فعلًا في المصدر الرسمي. غير كده اختار حالة غير مؤكدة.')); return }
      patch.fees = form.fees
    }
    const next = upsertContentItem(items, { kind: 'variantLogistics', serviceId: target.serviceId, variantId: target.variantId, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() })
    if (!next) { setMessage(at('راجع التغيير والمصدر HTTPS والتاريخ. الرسوم من 1 إلى 12 صفًا، وكل صف لازم وصف ومبلغ أو نص وحالة. حالة المبلغ المؤرّخ تتطلب نطاق gov.eg ومبلغًا رقميًا واحدًا، من غير نطاق أو جمع رسوم.')); return }
    propose({ schemaVersion: 1, items: next.items }, at('{name}: رسوم وتقديم ومدة',{name:target.base.name}))
  }
  return <Card dir={adminDir(lang)} title={at('رسوم وتقديم ومدة نوع الطلب')} subtitle={at('حالات الطلب الأصلية والإضافات المحفوظة، بدون إنشاء هوية من النموذج ده أو تعديل شروط طبية. حذف حالة إضافية يزيل لوجستياتها في نفس المراجعة. التغيير هنا مستقل عن الأوراق والخطوات. كتابة مبلغ لا تعني التحقق منه.')}>
    <select aria-label={at('نوع طلب الرسوم')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار...')}</option>{targets.map(row => <option key={`${row.serviceId}/${row.variantId}`} value={`${row.serviceId}/${row.variantId}`}>{row.serviceId} / {row.base.name}</option>)}</select>
    {target&&<p data-testid="logistics-selected-identity" className="mt-2 break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.base.name}</p>}
    {target && <div className="mt-3 grid gap-3">
      <Field label={at('طريقة التقديم')}><textarea className={textareaCls} value={form.online} maxLength={600} onChange={event => set('online', event.target.value)}/></Field>
      <Field label={at('المدة حسب المصدر')}><input className={inputCls} value={form.duration} maxLength={600} onChange={event => set('duration', event.target.value)}/></Field>
      <label className="flex gap-2 text-xs accent-brand"><input type="checkbox" checked={feeEdit} onChange={event => { markDirty(); setFeeEdit(event.target.checked) }}/><span>{at('تعديل رسوم الحالة دي بدل رسومها الأصلية أو رسوم الخدمة الأساسية')}</span></label>
      {feeEdit && <div className="space-y-3 accent-brand">{form.fees.map((row, index) => <fieldset key={index} className="grid min-w-0 gap-2 rounded-xl border p-3"><legend className="text-xs">{at('رسم {n}',{n:index+1})}</legend><Field label={at('وصف الرسم {n}',{n:index+1})}><input className={inputCls} value={row.label} maxLength={600} onChange={event => fee(index, 'label', event.target.value)}/></Field><Field label={at('مبلغ أو نص الرسم {n}',{n:index+1})}><input className={inputCls} value={row.price} maxLength={600} onChange={event => fee(index, 'price', event.target.value)}/></Field><label className="grid gap-1 text-xs">{at('حالة الرسم')}<select aria-label={at('حالة الرسم {n}',{n:index+1})} className={inputCls} value={row.state || 'unconfirmed'} onChange={event => fee(index, 'state', event.target.value)}>{Object.entries(feeStates).map(([id, label]) => <option key={id} value={id}>{at(label)}</option>)}</select></label><Button onClick={() => set('fees', form.fees.filter((_, i) => i !== index))}>{at('إزالة صف من المسودة')}</Button></fieldset>)}<Button disabled={form.fees.length >= 12} onClick={() => set('fees', [...form.fees, blankFee()])}>{at('إضافة صف رسوم')}</Button>{form.fees.some(row => row.state === 'current') && <label className="flex gap-2 text-xs"><input type="checkbox" checked={official} onChange={event => setOfficial(event.target.checked)}/><span>{at('راجعت المبالغ المؤرخة في المصدر الرسمي المحدد على نطاق gov.eg، والتاريخ هو تاريخ القراءة. ده مش سعر تنفيذ أو ضمان إن كل الخدمات محدثة.')}</span></label>}</div>}
      <Field label={at('رابط مصدر الرسوم والتقديم (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)}/></Field>
      <Field label={at('تاريخ قراءة مصدر الرسوم')}><DateInput lang={lang}  className={inputCls} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)}/></Field>
      <Button variant="primary" disabled={busy || !ready} onClick={review}>{at('مراجعة الرسوم والتقديم قبل النشر')}</Button>
    </div>}
  </Card>
}
