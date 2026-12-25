import { confirmAction } from './confirmAction'
import {afterRefChange} from './packAutoPublish'
import PlaceServicesEditor from './PlaceServicesEditor'
import { versionPublishedAt } from './versionRowText'
import PlaceCreateEditor from './PlaceCreateEditor'
import ContentEditorPicker from './ContentEditorPicker'
import AdminAppNavigation from './AdminAppNavigation'
import SchoolDocumentEditor from './SchoolDocumentEditor'
import {EDITABLE_PLACES} from '../data/places'
import VisaCreateEditor from './VisaCreateEditor'
import VariantCreateEditor from './VariantCreateEditor'
import SchoolTextEditor from './SchoolTextEditor'
import UiTextEditor from './UiTextEditor'
import OrphanContentEditor from './OrphanContentEditor'
import {SCHOOL_FLOWS} from '../data/schoolFlows'
import {EDUCATION_GUIDE,SCHOOL_PORTALS} from '../data/schools'
import {BUILTIN, EMERGENCY} from '../data/services'
import {METRO_SUBSCRIPTIONS,METRO_LINES,METRO_STATIONS} from '../data/transit'
import TravelReferenceEditor from './TravelReferenceEditor'
import VisaPracticalEditor from './VisaPracticalEditor'
import { visaPreparation, visaRowId } from '../utils/visaPreparation'
import VisaDocumentEditor from './VisaDocumentEditor'
import ConsularGuideEditor from './ConsularGuideEditor'
import VisaEligibilityEditor from './VisaEligibilityEditor'
import VisaProcedureEditor from './VisaProcedureEditor'
import VariantLogisticsEditor from './VariantLogisticsEditor'
import { useAdminDraftProtection } from './useAdminDraftProtection'
import LiveTableEditor from './LiveTableEditor'
import { createPortal } from 'react-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { VARIANTS } from '../data/variants'
import { EMBASSIES, CONSULAR_SERVICES_GUIDE, ABROAD_SERVICES } from '../data/abroad'
import { VISA_GUIDES } from '../data/visaGuides'
import { CONTENT_KINDS, applyContentCart, removeContentItem, embassyCityId, upsertContentItem, validateAppContentPublication, emergencyRowId, schoolPortalRowId, abroadServiceRowId, metroSubscriptionRowId, metroStationRowId } from '../utils/appContent'
import { useModal } from '../utils/useModal'
import { appContentApi } from './appContentApi'
import { Button, Card, Field, PageHeader, inputCls, textareaCls } from './ui'
import DateInput from '../components/ui/DateInput.jsx'
import { arDate } from '../utils/dateFormat.js'
import { adminText, adminDir } from './adminI18n'

// Deployed protocol/rules preflight passed. Readiness, role and revision checks still gate every save.
const PUBLISH_ENABLED = true
const NOTE_KINDS = [
 {kind:'placeDetails',title:'المكاتب: اسم وموقع وتواصل',subtitle:'تصحيح مكتب موجود بنفس هويته بمصدر وتاريخ. الإحداثيات تتكتب كزوج، وتفضل تقريبية غير موثقة. مفيش إنشاء هوية أو تغيير خدمات المكتب أو منح حالة تحقق. ترك الإحداثيين فاضيين يرجع لإحداثيات الدليل الأساسي. مراجعة قبل النشر بتعرض التعديل السحابي الكامل.',label:'المكتب المستهدف',fields:[{key:'name',label:'اسم المكتب حسب المصدر'},{key:'lat',label:'خط العرض (latitude)'},{key:'lng',label:'خط الطول (longitude)'},{key:'address',label:'عنوان المكتب'},{key:'hours',label:'مواعيد المكتب حسب المصدر'},{key:'phone',label:'هاتف المكتب'},{key:'url',label:'موقع المكتب (HTTPS)'}],options:EDITABLE_PLACES.map(row=>({id:row.id,label:row.name+' · '+row.id,base:row})),keys:id=>({itemId:id})},
  { kind: 'embassyDetails', title: 'بيانات البعثات: عنوان وتواصل ومواعيد', subtitle: 'نفس البعثات الموجودة، بمصدر وتاريخ لكل حزمة. لا تعديل إحداثيات أو هوية أو حالة تحقق. اكتب الحقول المطلوب استبدالها فقط.', label: 'بيانات البعثة', fields: [{ key: 'address', label: 'عنوان البعثة' }, { key: 'phone', label: 'هاتف البعثة' }, { key: 'hours', label: 'مواعيد البعثة حسب المصدر' }, { key: 'url', label: 'موقع البعثة (HTTPS)' }], options: EMBASSIES.map(e => ({ id: e.cityEn, label: e.name })), keys: id => ({ cityId: embassyCityId(id) }) },
  { kind: 'emergencyNumbers', title: 'أرقام الطوارئ: الاسم والوصف', subtitle: 'مصدر حكومي رسمي (gov.eg) فقط. الرقم نفسه مش بيتغيّر من هنا، وأي رقم تاني داخل النص بيتم رفضه.', label: 'رقم الطوارئ', fields: [{ key: 'name', label: 'اسم الجهة' }, { key: 'note', label: 'وصف الخدمة' }], options: EMERGENCY.map(row => ({ id: emergencyRowId(row[1]), label: row[0] + ' · ' + row[1], base: { name: row[0], note: row[2] } })), keys: id => ({ itemId: id }) },
  { kind: 'schoolPortal', title: 'بوابات التقديم للمدارس: الاسم والرابط', subtitle: 'الرابط الجديد HTTPS ومن موقع حكومي gov.eg أو نفس موقع الرابط الحالي.', label: 'البوابة', fields: [{ key: 'name', label: 'اسم البوابة' }, { key: 'url', label: 'رابط البوابة (HTTPS)' }], options: SCHOOL_PORTALS.map(row => ({ id: schoolPortalRowId(row.url), label: row.name, base: row })), keys: id => ({ itemId: id }) },
  { kind: 'abroadService', title: 'روابط المصريين بالخارج: الاسم والرابط', subtitle: 'الرابط الجديد HTTPS ومن موقع حكومي gov.eg أو دومين قنصليات رسمي أو نفس موقع الرابط الحالي.', label: 'الرابط الرسمي', fields: [{ key: 'name', label: 'اسم الخدمة' }, { key: 'url', label: 'الرابط (HTTPS)' }], options: ABROAD_SERVICES.map(row => ({ id: abroadServiceRowId(row.url), label: row.name, base: row })), keys: id => ({ itemId: id }) },
  { kind: 'metroSubscription', title: 'اشتراكات المترو: السعر والملاحظة', subtitle: 'السعر رقم بالجنيه بالشكل 310 ج أو 310 – 390 ج. المصدر جهة حكومية gov.eg أو دليل المشغّل المنشور.', label: 'بند الاشتراك', fields: [{ key: 'price', label: 'السعر' }, { key: 'note', label: 'ملاحظة السعر' }], options: METRO_SUBSCRIPTIONS.flatMap(group => group.items.map(row => ({ id: metroSubscriptionRowId(group.group, row.label), label: group.group + ' / ' + row.label, base: { price: row.price, note: '' } }))), keys: id => ({ itemId: id }) },
  { kind: 'metroLine', title: 'خطوط المترو: الاسم والملاحظة', subtitle: 'مصدر حكومي gov.eg أو دليل المشغّل المنشور. الاسم المعروض والملاحظة بس. المحطات وترتيبها ولون الخط مش بيتغيّروا من هنا.', label: 'خط المترو', fields: [{ key: 'name', label: 'اسم الخط المعروض' }, { key: 'note', label: 'ملاحظة على الخط' }], options: Object.values(METRO_LINES).map(row => ({ id: row.id, label: row.name, base: { name: row.name, note: '' } })), keys: id => ({ itemId: id }) },
  { kind: 'metroStation', title: 'محطات المترو: ملاحظة وموقع', subtitle: 'مصدر حكومي gov.eg أو دليل المشغّل المنشور. اسم المحطة مفتاح الحساب وما بيتغيّرش. الإحداثيات بتتكتب كزوج، وعلامة «غير مؤكد» بتفضل زي ما هي.', label: 'المحطة', fields: [{ key: 'note', label: 'ملاحظة على المحطة' }, { key: 'lat', label: 'خط العرض (latitude)' }, { key: 'lng', label: 'خط الطول (longitude)' }], options: METRO_STATIONS.map(row => ({ id: metroStationRowId(row.name), label: row.name + ' · ' + row.lines.join('/'), base: { note: '', lat: row.lat, lng: row.lng } })), keys: id => ({ itemId: id }) },
  { kind: 'embassyNote', title: 'ملاحظة على سفارة أو قنصلية', subtitle: 'ملاحظة بمصدر وتاريخ. مش بتغيّر العنوان ولا التليفون ولا المواعيد.', label: 'البعثة', options: EMBASSIES.map(e => ({ id: e.cityEn, label: e.name })), keys: id => ({ cityId: embassyCityId(id) }) },
  { kind: 'visaNote', title: 'ملاحظة على نوع تأشيرة', subtitle: 'ملاحظة بمصدر وتاريخ. مش بتغيّر الشروط ولا الرسوم.', label: 'نوع التأشيرة', options: VISA_GUIDES.flatMap(g => g.types.map(t => ({ id: `${g.id}/${t.id}`, label: `${g.country} / ${t.name || t.id}` }))), keys: id => { const [countryId, typeId] = id.split('/'); return { countryId, typeId } } }
]
const keyText = item => JSON.stringify([item.kind, ...CONTENT_KINDS[item.kind].key.map(key => item[key])])
const editable = Object.entries(VARIANTS).flatMap(([serviceId, list]) => list.filter(row => !row.goto).map(base => ({ serviceId, variantId: base.id, base })))
const fieldNames = { price:'السعر', serviceIds:'الخدمات المرتبطة بالمكتب', serviceId: 'خدمة استخراج مرتبطة',country:'الدولة بالعربي',countryEn:'الدولة بالإنجليزي',age:'شروط السن',title:'عنوان الدليل',points:'نقاط الدليل', issuerText:'وصف جهة استخراج الورقة',issuerUrl:'رابط جهة استخراج الورقة',issuerDirectoryUrl:'دليل فروع جهة الورقة', intro:'مقدمة الدولة',visaCentersNote:'ملاحظة الفروع',city:'المدينة',addressNote:'تنبيه العنوان',email:'البريد',days:'أيام استقبال الطلبات',appointmentHours:'فترات المواعيد', name: 'الاسم', docs: 'الأوراق', steps: 'الخطوات', where: 'جهة التقديم', text: 'نص البند', classification: 'تصنيف البند', costs: 'بنود التكلفة', medical: 'الفحص الطبي', eligibility: 'مين يقدر يقدّم', caveats: 'تنبيهات التأشيرة', note: 'الملاحظة', method: 'طريقة الإعطاء', place: 'المكان', online: 'طريقة التقديم', duration: 'المدة', fees: 'الرسوم', address: 'العنوان', phone: 'الهاتف', hours: 'المواعيد', url: 'الموقع',lat:'خط العرض التقريبي',lng:'خط الطول التقريبي' }
// Muse's review, item 9: the reader picks a request type by its Arabic name. A slug or a dg- id in that list is
// not a name — it says nothing the second half does not, and a hash says nothing at all. services.js is where every
// request type carries its Arabic name; the id stays in the option's tooltip.
const SERVICE_NAMES = Object.fromEntries(BUILTIN.map(row => [row.id, row.name]))
function serviceName(serviceId, at = ar => ar) {
  const name = SERVICE_NAMES[serviceId]
  return typeof name === 'string' && name.trim() ? name : at('بدون اسم')
}
function itemTitle(item, at = ar => ar) {
  if(['schoolDocument','schoolDocumentCreate'].includes(item.kind))return at('بند مدرسة {itemId} / {rowId}', { itemId: item.itemId, rowId: item.rowId })
  if(item.kind==='visaCreate')return `${item.patch.country} / ${item.patch.name} · ${item.countryId}/${item.typeId}`
  if(item.kind==='placeServices')return at('خدمات مكتب {name} · {itemId}', { name: EDITABLE_PLACES.find(x=>x.id===item.itemId)?.name||item.itemId, itemId: item.itemId })
  if(item.kind==='placeCreate')return `${item.patch.name} · ${item.itemId}`
  if(item.kind==='placeDetails')return EDITABLE_PLACES.find(row=>row.id===item.itemId)?.name||item.itemId
  if (['variantCreate','variants','variantLogistics'].includes(item.kind)) return editable.find(row => row.serviceId === item.serviceId && row.variantId === item.variantId)?.base.name || `${serviceName(item.serviceId, at)} / ${at('بدون اسم')}`
  if (['embassyNote','embassyDetails'].includes(item.kind)) return EMBASSIES.find(row => embassyCityId(row.cityEn) === item.cityId)?.name || item.cityId
  if(item.kind==='schoolFlow')return SCHOOL_FLOWS.find(row=>row.id===item.itemId)?.label||item.itemId
  if(item.kind==='schoolGuide')return EDUCATION_GUIDE.find(row=>row.id===item.itemId)?.title||item.itemId
  if (item.kind === 'consularGuide') return CONSULAR_SERVICES_GUIDE.find(row=>row.id===item.itemId)?.title || item.itemId
  if (item.kind === 'emergencyNumbers') return (EMERGENCY.find(row => emergencyRowId(row[1]) === item.itemId) || [item.itemId]).slice(0, 2).join(' · ')
  if (item.kind === 'schoolPortal') return SCHOOL_PORTALS.find(row => schoolPortalRowId(row.url) === item.itemId)?.name || item.itemId
  if (item.kind === 'abroadService') return ABROAD_SERVICES.find(row => abroadServiceRowId(row.url) === item.itemId)?.name || item.itemId
  if (item.kind === 'metroSubscription') { for (const group of METRO_SUBSCRIPTIONS) { const row = group.items.find(r => metroSubscriptionRowId(group.group, r.label) === item.itemId); if (row) return group.group + ' / ' + row.label } return item.itemId }
  if (item.kind === 'metroLine') return METRO_LINES[item.itemId]?.name || item.itemId
  if (item.kind === 'metroStation') return METRO_STATIONS.find(row => metroStationRowId(row.name) === item.itemId)?.name || item.itemId
  if (item.kind === 'prayerMethod') return `${item.itemId} · ${item.patch?.name || ''}`.trim()
  if (item.kind === 'transportPriceRow') return item.itemId
  const guide = VISA_GUIDES.find(row => row.id === item.countryId)
  if(item.kind==='travelOverview')return guide?.country||item.countryId
  if(item.kind==='travelCenter'){const row=[...(guide?.medicalCenters||[]),...(guide?.visaCenters||[])].find(r=>r.id===item.centerId);return `${guide?.country||item.countryId} / ${row?.name||item.centerId} / ${item.centerId}`}
  const type = guide?.types.find(row => row.id === item.typeId)
  const title = `${guide?.country || item.countryId} / ${type?.name || item.typeId}`
  if (item.kind === 'visaDocument' && type) { const prep = visaPreparation(guide.id, type); const row = [...prep.documents, ...prep.guidance].find(row => visaRowId(row) === item.rowId); return title + ' / ' + (row?.text || item.rowId) }
  return title
}
function ItemValue({ item, at, lang = 'ar' }) {
 const states={current:at('مؤرخة من مصدر رسمي'),unconfirmed:at('غير مؤكدة'),undated:at('غير مؤرخة'),conflict:at('تعارض'),unknown:at('غير متاح'),'source-stated':at('مبلغ مذكور بالمصدر، مش عرض سعر')}
 const costKinds={base:at('رسم أساسي'),appointment:at('رسم موعد، مش فحص'),extra:at('رسم إضافي'),total:at('إجمالي مذكور بالمصدر، مش محسوب'),other:at('أخرى')}
 const rowText=row=>typeof row==='string'?row:`${row.label}: ${row.amount||row.price} (${states[row.state]||row.state})${row.kind?' · '+costKinds[row.kind]:''}${row.note?' · '+row.note:''}`
 return item ? <div className="space-y-1 break-words text-xs leading-6">
    {Object.entries(item.patch).map(([key, value]) => <div key={key}><b>{at(fieldNames[key] || key)}: </b><span className="whitespace-pre-wrap">{Array.isArray(value) ? value.map(rowText).join('\n') : key === 'classification' ? ({document:at('ورقة للتجهيز'),guidance:at('شرط أو تنبيه، مش ورقة')}[value] || value) : value}</span></div>)}
    <p><a className="inline-flex min-h-11 items-center font-bold text-brand underline" href={item.sourceUrl} target="_blank" rel="noreferrer">{at('المصدر')}</a> · <bdi>{arDate(item.sourceDate, lang)}</bdi></p>
  </div> : <p className="text-xs">{at('النص الأصلي بدون تعديل منشور.')}</p>
}
function changesBetween(before, after) {
  const old = new Map(before.map(item => [keyText(item), item])), next = new Map(after.map(item => [keyText(item), item]))
  return [...new Set([...old.keys(), ...next.keys()])].filter(key => JSON.stringify(old.get(key)) !== JSON.stringify(next.get(key))).map(key => ({ key, before: old.get(key), after: next.get(key) }))
}
function PublishReview({ proposal, items, busy, ready, message, onClose, onConfirm, at, lang }) {
  const ref = useModal(!!proposal, onClose)
  if (!proposal) return null
  const changes = changesBetween(items, proposal.value.items)
  return createPortal(<div dir={adminDir(lang)} role="dialog" aria-modal="true" aria-labelledby="content-review-title" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div ref={ref} tabIndex={-1} className="flex max-h-[calc(100dvh-32px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-night-2">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b p-4"><div><h2 id="content-review-title" className="font-bold">{at('مراجعة النشر')}</h2><p className="mt-1 text-xs">{at('{label} · {count} تغيير. النشر بيحفظ نسخة وسجل مراجعة مع بعض.', { label: proposal.label, count: changes.length })}</p></div><Button className="shrink-0 whitespace-nowrap" disabled={busy} aria-label={at('إغلاق مراجعة النشر')} onClick={onClose}>{at('إغلاق')}</Button></header>
      <div className="min-h-0 space-y-3 overflow-y-auto p-4">
        {message && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/50 dark:text-amber-200">{message}</p>}
        {!changes.length && <p>{at('مفيش تغيير عن النسخة الحالية.')}</p>}
        {changes.map(change => <section key={change.key} className="rounded-xl border p-3"><h3 className="mb-2 text-sm font-bold">{itemTitle(change.after || change.before, at)} · {change.before ? change.after ? at('تعديل') : at('إزالة التعديل') : at('إضافة')}</h3><div className="grid gap-3 sm:grid-cols-2"><div className="rounded-lg bg-slate-50 p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">{at('قبل')}</p><ItemValue item={change.before} at={at}/></div><div className="rounded-lg bg-mint-wash p-2 dark:bg-night"><p className="mb-1 text-xs font-bold">{at('بعد')}</p><ItemValue item={change.after} at={at}/></div></div></section>)}
      </div>
      <footer className="flex shrink-0 flex-wrap gap-2 border-t p-4"><Button disabled={busy} onClick={onClose}>{at('إلغاء')}</Button><Button variant="primary" disabled={busy || !ready || !changes.length || !PUBLISH_ENABLED} onClick={onConfirm}>{busy ? at('جاري التحقق والحفظ...') : proposal.restoreVersion ? at('نشر نسخة مسترجعة') : at('تأكيد النشر')}</Button>{!PUBLISH_ENABLED && <p className="w-full text-xs">{at('مسودة فقط، النشر على الإنتاج لسه مقفول.')}</p>}</footer>
    </div>
  </div>, document.body)
}
function NoteEditor({ spec, items, ready, busy, propose, setMessage, abandon, markDirty, at, lang = 'ar' }) {
  const [pick, setPick] = useState(''), [form, setForm] = useState({})
  const fields = spec.fields || [{ key: 'note', label: 'الملاحظة' }]
  useEffect(() => {
    const keys = pick ? spec.keys(pick) : null
    const hit = keys && items.find(item => item.kind === spec.kind && CONTENT_KINDS[spec.kind].key.every(key => item[key] === keys[key]))
    const base = spec.options.find(row => row.id === pick)?.base || {}
    setForm({ ...Object.fromEntries((spec.fields || [{ key: 'note' }]).map(({ key }) => [key, ['lat','lng'].includes(key)?String(hit?.patch[key] ?? ''):hit?.patch[key] ?? base[key] ?? ''])), sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [pick, items, spec])
  const set = (key, value) => { markDirty(); setForm(old => ({ ...old, [key]: value })) }
  const review = () => {
    const existing=items.find(item=>item.kind===spec.kind&&CONTENT_KINDS[spec.kind].key.every(key=>item[key]===spec.keys(pick)[key]))
    const base=spec.options.find(row=>row.id===pick)?.base||{}
    const patch = Object.fromEntries(fields.filter(({ key }) => form[key]?.trim()&&(!['placeDetails','metroStation'].includes(spec.kind)||['lat','lng'].includes(key)||form[key].trim()!==String(base[key]??'')||Object.hasOwn(existing?.patch||{},key))).map(({ key }) => [key, ['placeDetails','metroStation'].includes(spec.kind)&&['lat','lng'].includes(key)?Number(form[key].trim()):form[key].trim()]))
    const next = pick && upsertContentItem(items, { kind: spec.kind, ...spec.keys(pick), patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() })
    if (!next) { setMessage(at('راجع النصوص ورابط مصدر HTTPS وتاريخ صحيح.')); return }
    propose({ schemaVersion: 1, items: next.items }, at(spec.title))
  }
  return <Card title={at(spec.title)} subtitle={at(spec.subtitle)}>
    <select className={inputCls} value={pick} disabled={busy} onChange={event => setPick(event.target.value)} aria-label={at(spec.label)}><option value="">{at('اختار...')}</option>{spec.options.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}</select>
    {pick&&<p data-testid="content-selected-identity" className="mt-2 break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{spec.options.find(row=>row.id===pick)?.label}</p>}
    {pick && <div className="mt-3 grid gap-2">{fields.map(({ key, label }) => <Field key={key} label={at(label)}><textarea className={textareaCls} value={form[key] || ''} rows={key === 'note' ? 3 : 2} maxLength={600} onChange={event => set(key, event.target.value)}/></Field>)}<Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl || ''} onChange={event => set('sourceUrl', event.target.value)}/></Field><Field label={at('تاريخ قراءة المصدر')}><DateInput lang={lang}  className={inputCls} value={form.sourceDate || ''} onChange={event => set('sourceDate', event.target.value)}/></Field><div><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={review}>{at('مراجعة الملاحظة قبل النشر')}</Button>{!PUBLISH_ENABLED && <p data-testid="note-draft-only" role="status" className="mt-2 text-xs">{at('مسودة فقط: النشر على البيانات الحقيقية مقفول لحد التحقق من المسار الآمن.')}</p>}</div></div>}
  </Card>
}

const lines = value => String(value || '').split('\n').map(row => row.trim()).filter(Boolean)
const emptyForm = { name: '', docs: '', steps: '', note: '', sourceUrl: '', sourceDate: '' }
export default function AdminAppContent({ lang = 'ar' } = {}) {
  const at = (ar, vars) => adminText(lang, ar, vars)
  const [items, setItems] = useState([]), [ready, setReady] = useState(false), [busy, setBusy] = useState(false), [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(''), [dirty, setDirty] = useState(false), [revision, setRevision] = useState(undefined), [version, setVersion] = useState('')
  const [mode, setMode] = useState('variants'), [pick, setPick] = useState(''), [form, setForm] = useState(emptyForm), [history, setHistory] = useState([]), [historyError, setHistoryError] = useState(false), [proposal, setProposal] = useState(null)
  const [cart, setCart] = useState([])
  useAdminDraftProtection(dirty || cart.length > 0, busy)
  const lock = useRef(false), epoch = useRef(0), mounted = useRef(true)
  // `editable` comes from the items the server sent, so it changes when they arrive. The memo listed only `pick`, so a
  // type chosen before the items landed left `target` undefined for good - the screen could show the picker and the
  // form while the button's own closure still held no target, and `addToCart` returned at its first guard without a
  // word (22 Dec 2026).
  const target = useMemo(() => editable.find(row => `${row.serviceId}/${row.variantId}` === pick), [pick, editable])
  const [historyMore,setHistoryMore]=useState(false),[historyCursor,setHistoryCursor]=useState(null),[historyBusy,setHistoryBusy]=useState(false)
  const historyLock=useRef(false)
  const appendHistory=async()=>{
    if(historyLock.current||(!historyError&&(!historyMore||!historyCursor)))return
    historyLock.current=true;setHistoryBusy(true)
    const ticket=epoch.current,result=await appContentApi('history',historyCursor?{after:historyCursor}:{})
    if(mounted.current&&ticket===epoch.current){
      if(result.ok){setHistory(old=>[...new Map([...old,...result.rows].map(row=>[row.id,row])).values()]);setHistoryCursor(result.cursor);setHistoryMore(result.more===true);setHistoryError(false)}else setHistoryError(true)
    }
    if(mounted.current)setHistoryBusy(false)
    historyLock.current=false
  }
  const load = async ({ preserveMessage = false } = {}) => {
    const ticket = ++epoch.current
    setLoading(true); setReady(false)
    const [head, versions] = await Promise.all([appContentApi('read'), appContentApi('history')])
    if (!mounted.current || ticket !== epoch.current) return
    if (head.ok && head.protocolVersion === 1 && validateAppContentPublication(head.value) && Object.hasOwn(head, 'revision')) {
      setItems(head.value.items); setRevision(head.revision); setVersion(head.version || ''); setReady(true); setDirty(false)
      if (!preserveMessage) setMessage('')
    } else setMessage(head.error || at('نسخة الخادم مش متوافقة مع محرر المحتوى الآمن. الحفظ موقوف.'))
    if (versions.ok && Array.isArray(versions.rows)) { setHistory(versions.rows); setHistoryCursor(versions.cursor||null);setHistoryMore(versions.more===true);setHistoryError(false) } else setHistoryError(true)
    setLoading(false)
  }
  useEffect(() => { mounted.current = true; load(); return () => { mounted.current = false; epoch.current++ } }, [])
  useEffect(() => {
    if (!target) { setForm(emptyForm); return }
    const hit = items.find(item => item.kind === 'variants' && item.serviceId === target.serviceId && item.variantId === target.variantId)
    const current = { ...target.base, ...(hit?.patch || {}) }
    setForm({ name: current.name || '', docs: (current.docs || []).join('\n'), steps: (current.steps || []).join('\n'), note: current.note || '', sourceUrl: hit?.sourceUrl || '', sourceDate: hit?.sourceDate || '' })
  }, [pick, items])
  // The cart holds the changes a reviewer made but has not published yet, one entry per request type. Publishing once
  // sends them together in one revision (Ahmed's plan, section 6 item 1).
  const allowDraftBoundary = () => {
    if (!dirty && !cart.length) return true
    // Stays on window.confirm on purpose (25 Dec). `abandon` hands this question to the ~15 child editors below, and
    // each of them calls it synchronously inside its own change handler (`if (abandon()) ...`). An async guard would
    // hand them a Promise - always truthy - so every one of those screens would drop the question without saying so.
    // Recorded as a written exception in docs/data/window-confirm-allowlist.json; the other two sites here are converted.
    if (!window.confirm(cart.length
      ? at('في السلة {count} تغيير لسه ما اتنشرش. تسيبهم وتكمل؟', { count: cart.length })
      : at('عندك مسودة لسه ما اتنشرتش. تسيبها وتكمل؟'))) return false
    setDirty(false); setCart([])
    return true
  }
  // Switching request types within the cart must not discard the previously queued entries.
  const abandon = () => allowDraftBoundary()
  const switchVariant = async next => {
    if (dirty && !(await confirmAction({message: at('عندك مسودة لسه ما اتنشرتش. تسيبها وتكمل؟')}))) return
    setDirty(false); setPick(next)
  }
  const set = (key, value) => { setDirty(true); setForm(old => ({ ...old, [key]: value })) }
  const propose = (value, label, restoreVersion = '') => {
    const valid = validateAppContentPublication(value)
    if (!valid) { setMessage(at('راجع كل الحقول. الإدخال غير الصالح مش بيتحذف تلقائيًا وقت الحفظ.')); return }
    setMessage(''); setProposal({ value: valid, label, restoreVersion })
  }
  const addToCart = () => {
    // The row is looked up here as well, from the same list the picker was built from, so a stale closure cannot make
    // the button do nothing. If there is still nothing, the screen says it instead of returning in silence.
    const row = target || editable.find(item => `${item.serviceId}/${item.variantId}` === pick)
    if (!row || !row.base) { setMessage(at('اختار نوع الطلب الأول، وبعدها أضف التغيير للسلة.')); return }
    const patch = {}, base = row.base
    if (form.name.trim() && form.name.trim() !== base.name) patch.name = form.name.trim()
    if (form.docs.trim() && lines(form.docs).join('\n') !== (base.docs || []).join('\n')) patch.docs = lines(form.docs)
    if (form.steps.trim() && lines(form.steps).join('\n') !== (base.steps || []).join('\n')) patch.steps = lines(form.steps)
    if (form.note.trim() && form.note.trim() !== (base.note || '')) patch.note = form.note.trim()
    const entry = { serviceId: row.serviceId, variantId: row.variantId, patch, sourceUrl: form.sourceUrl.trim(), sourceDate: form.sourceDate.trim() }
    const checked = upsertContentItem(items, { kind: 'variants', ...entry })
    if (!Object.keys(patch).length) { setMessage(at('مفيش تغيير في الحقول، فمفيش حاجة تتضاف للسلة.')); return }
    if (!checked) { setMessage(at('راجع التغيير والمصدر والتاريخ. النص حتى 600 حرف والقائمة حتى 20 سطر.')); return }
    const key = `${row.serviceId}/${row.variantId}`
    const title = itemTitle({ kind: 'variants', ...row }, at)
    setCart(old => {
      const rest = old.filter(row => `${row.serviceId}/${row.variantId}` !== key)
      return [...rest, { ...entry, key, title }]
    })
    setDirty(false)
    setMessage(at('التغيير اتضاف للسلة: {title}. في السلة {count} تغيير.', { title, count: cart.filter(row => `${row.serviceId}/${row.variantId}` !== key).length + 1 }))
  }
  const reviewCart = async () => {
    if (!cart.length) return
    if (dirty && !(await confirmAction({message: at('عندك مسودة لسه ما اتنشرتش. تسيبها وتكمل؟')}))) return
    const applied = applyContentCart(items, cart)
    if (!applied.applied) { setMessage(at('السلة فيها تغييرات مش صالحة: {list}', { list: applied.dropped.join(' · ') })); return }
    if (applied.dropped.length) { setMessage(at('السلة فيها تغييرات مش صالحة: {list}', { list: applied.dropped.join(' · ') })); return }
    propose({ schemaVersion: 1, items: applied.items }, at('محتوى التطبيق: {count} تغيير', { count: applied.applied }))
  }
  const publish = async () => {
    if (lock.current || !ready || !proposal || !PUBLISH_ENABLED) return
    lock.current = true; setBusy(true)
    const result = await appContentApi(proposal.restoreVersion ? 'restore' : 'save', { baseRevision: revision, ...(proposal.restoreVersion ? { version: proposal.restoreVersion } : { value: proposal.value }) })
    if (mounted.current) {
      if (result.ok) { afterRefChange('appContent'); setProposal(null); setDirty(false); setCart([]); setMessage(at('اتنشرت نسخة جديدة مع سجل مراجعة محفوظ.')); await load({ preserveMessage: true }) }
      else { setMessage(result.error); if (result.status === 409) setReady(false) }
      setBusy(false)
    }
    lock.current = false
  }
  const previewVersion = async row => {
    if (lock.current || !ready || !allowDraftBoundary()) return
    lock.current = true; setBusy(true)
    const result = await appContentApi('preview', { version: row.id })
    if (mounted.current) { if (result.ok) propose(result.value, at('استرجاع نسخة {date}', { date: versionPublishedAt(row.publishedAt, lang) }), row.id); else setMessage(result.error); setBusy(false) }
    lock.current = false
  }
  return <fieldset dir={adminDir(lang)} disabled={busy || loading} className="min-w-0 space-y-4">
    <PageHeader title={at('محتوى التطبيق')} subtitle={at('نصوص وإضافات بمصدر وتاريخ، ومراجعة قبل النشر. الإضافات تحتاج نسخة تطبيق تدعمها.')} actions={<Button disabled={busy || loading} onClick={() => { if (allowDraftBoundary()) load() }}>{at('إعادة تحميل المحتوى')}</Button>}/>
    <details className="rounded-xl border border-line bg-white px-4 py-3 text-xs dark:border-night-line dark:bg-night-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-nile dark:text-white">{at('المحتوى المتاح وحدود التعديل')}</summary><p className="mt-2 max-w-3xl leading-6 text-slate-600 dark:text-slate-300">{at('تعديل نصوص بمصدر وتاريخ ومراجعة. أنواع الطلبات، وملاحظات السفر وبنود أوراق التأشيرات وتصنيفها وخطوات وجهة التقديم، ورسوم أنواع الطلبات والتقديم والمدة، ونصوص مسارات تقديم المدارس ودليل التعليم وبيانات عناوين وتواصل ومواعيد المكاتب الموجودة، وبنود أوراق المدارس، وإنشاء حالات طلب ودول وأنواع تأشيرات بمصدر وتاريخ. الإضافات تحتاج نسخة تطبيق تدعمها. مش كل بيانات التطبيق.')}</p></details>
    {message && <p role="status" className="break-words rounded-xl bg-paper p-3 text-sm dark:bg-night">{message}</p>}
    {!ready && <p role="alert" className="text-sm text-amber-700">{loading ? at('جاري تحميل نسخة مؤكدة من السيرفر...') : at('الحفظ موقوف لحد تحميل نسخة مؤكدة ومتوافقة من السيرفر. المسودة مش اتنشرت تلقائيًا.')}</p>}
    <ContentEditorPicker lang={lang} value={mode} disabled={busy} onChange={next=>{if(abandon()){setMode(next);setPick('')}}}/>

    {mode==='orphanContent'?<OrphanContentEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/>:mode==='placeServices'?<PlaceServicesEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode==='placeCreate'?<PlaceCreateEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode==='schoolDocument'?<SchoolDocumentEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode==='visaCreate'?<VisaCreateEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode==='variantCreate'?<VariantCreateEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:['schoolFlow','schoolGuide'].includes(mode)?<SchoolTextEditor lang={lang} key={mode} kind={mode} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode==='uiText'?<UiTextEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={()=>setDirty(true)}/>:mode === 'variants' ? <Card title={at('اختار نوع الطلب')} subtitle={at('{count} نوع طلب. الرسوم مش بتتعدّل من هنا.', { count: editable.length })}>
      {cart.length>0&&<div data-testid="appcontent-cart" className="mb-3 space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
        <p className="font-bold">{at('السلة: {count} تغيير، هيتنشروا مرة واحدة في مراجعة واحدة.', { count: cart.length })}</p>
        <ul className="space-y-1">
          {cart.map(row => <li key={row.key} className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 break-words">{row.title}</span><button type="button" className="min-h-9 rounded-lg bg-white px-2 py-1 font-bold text-amber-900 dark:bg-night dark:text-amber-100" onClick={()=>setCart(old=>old.filter(entry=>entry.key!==row.key))}>{at('شيل من السلة')}</button></li>)}
        </ul>
        <p>{at('مفيش حاجة اتنشرت لحد دلوقتي. النشر بيحصل من زرار المراجعة، وبيفتح مراجعة واحدة فيها كل التغييرات.', {})}</p>
      </div>}
      {target&&<p data-testid="content-selected-identity" className="mb-2 break-words rounded-xl bg-paper p-3 text-xs font-bold leading-6 dark:bg-night">{target.base.name}</p>}
      <select aria-label={at('نوع الطلب')} className={inputCls} value={pick} disabled={busy} onChange={event => { if (abandon()) setPick(event.target.value) }}><option value="">{at('اختار...')}</option>{editable.map(row => <option key={`${row.serviceId}/${row.variantId}`} value={`${row.serviceId}/${row.variantId}`} title={`${row.serviceId}/${row.variantId}`}>{serviceName(row.serviceId, at)} / {row.base.name || at('بدون اسم')}</option>)}</select>
      {target && <div className="mt-3 grid gap-2"><Field label={at('الاسم')}><input className={inputCls} value={form.name} maxLength={600} onChange={event => set('name', event.target.value)}/></Field><Field label={at('الأوراق (سطر لكل ورقة)')}><textarea className={textareaCls} rows={4} value={form.docs} onChange={event => set('docs', event.target.value)}/></Field><Field label={at('الخطوات (سطر لكل خطوة)')}><textarea className={textareaCls} rows={4} value={form.steps} onChange={event => set('steps', event.target.value)}/></Field><Field label={at('ملاحظة')}><textarea className={textareaCls} rows={2} value={form.note} onChange={event => set('note', event.target.value)}/></Field><Field label={at('رابط المصدر (HTTPS)')}><input dir="ltr" className={inputCls} value={form.sourceUrl} onChange={event => set('sourceUrl', event.target.value)}/></Field><Field label={at('تاريخ قراءة المصدر')}><DateInput lang={lang}  className={inputCls} value={form.sourceDate} onChange={event => set('sourceDate', event.target.value)}/></Field><div className="flex flex-wrap gap-2"><Button variant="primary" disabled={busy || !ready || !PUBLISH_ENABLED} onClick={addToCart}>{at('أضف التغيير للسلة')}</Button>{cart.length>0&&<Button disabled={busy || !ready || !PUBLISH_ENABLED} onClick={reviewCart}>{at('مراجعة ونشر {count} تغيير', { count: cart.length })}</Button>}</div>{!PUBLISH_ENABLED && <p data-testid="appcontent-draft-only" role="status" className="mt-2 text-xs">{at('مسودة فقط: النشر على الإنتاج مقفول لحد التحقق من المسار الآمن.')}</p>}</div>}
    </Card> : mode === 'variantLogistics' ? <VariantLogisticsEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : mode === 'visaDocument' ? <VisaDocumentEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : mode === 'consularGuide' ? <ConsularGuideEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : ['travelOverview','travelCenter','visaContact'].includes(mode) ? <TravelReferenceEditor lang={lang} key={mode} kind={mode} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : mode === 'visaPractical' ? <VisaPracticalEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : mode === 'visaEligibility' ? <VisaEligibilityEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : mode === 'visaProcedure' ? <VisaProcedureEditor lang={lang} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : (mode === 'prayerMethod' || mode === 'transportPriceRow') ? <LiveTableEditor lang={lang} key={mode} kind={mode} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)}/> : <NoteEditor lang={lang} key={mode} spec={NOTE_KINDS.find(row => row.kind === mode)} items={items} ready={ready} busy={busy} propose={propose} setMessage={setMessage} abandon={abandon} markDirty={() => setDirty(true)} at={at}/>}
    <Card title={at('التعديلات المنشورة')} subtitle={ready ? at('{count} تعديل في النسخة المؤكدة', { count: items.length }) : at('آخر نسخة محمّلة، غير مؤكدة حاليًا')}>
      {!items.length && ready && <p className="text-sm">{at('مفيش تعديلات. التطبيق بيعرض النص الأصلي.')}</p>}
      {items.map(item => <div key={keyText(item)} className="mb-2 space-y-2 rounded-xl border p-3"><p className="text-sm font-bold" title={keyText(item)}>{itemTitle(item, at)}</p><ItemValue item={item} at={at} lang={lang}/><Button disabled={busy || !ready || !PUBLISH_ENABLED} onClick={() => { if (allowDraftBoundary()) propose({ schemaVersion: 1, items: removeContentItem(items,item) }, at('إزالة تعديل {title}', { title: itemTitle(item, at) })) }}>{at('مراجعة إزالة التعديل')}</Button></div>)}
    </Card>
    <Card title={at('النسخ المحفوظة')} subtitle={at('20 نسخة في الدفعة، حمّل الأقدم للتاريخ. المعاينة لوحدها مش بتنشر حاجة.')}>
      {historyError && <p role="alert" className="mb-2 text-xs">{at('سجل النسخ مش متاح حاليًا. آخر قائمة محمّلة مش دليل على عدم وجود نسخ أحدث.')}</p>}
      {loading && <p role="status" className="text-sm text-slate-500 dark:text-slate-400">{at('جاري تحميل النسخ المحفوظة من الخادم…')}</p>}
      {!loading && !historyError && !history.length && <p className="text-sm">{at('مفيش نسخ محفوظة لسه.')}</p>}
      {history.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 text-xs"><span><bdi>{versionPublishedAt(row.publishedAt, lang)}</bdi> · {at('{count} تعديل', { count: row.itemCount })} {row.source === 'baseline' ? at('· نقطة البداية') : ''} {row.id === version ? at('· الحالية') : ''}</span><Button data-version={row.id} disabled={busy || !ready || row.id === version || historyError} onClick={() => previewVersion(row)}>{at('معاينة النسخة')}</Button></div>)}
    {(historyMore||historyError)&&<Button disabled={busy||historyBusy} onClick={appendHistory}>{historyBusy?at('جاري تحميل النسخ…'):historyError?at('إعادة محاولة سجل النسخ'):at('تحميل 20 نسخة أقدم')}</Button>}</Card>
    <div className="space-y-3">
      <AdminAppNavigation lang={lang}/>
      <PublishReview proposal={proposal} items={items} busy={busy} ready={ready} message={message} at={at} lang={lang} onClose={() => { if (!busy) setProposal(null) }} onConfirm={publish}/>
    </div>
  </fieldset>
}
