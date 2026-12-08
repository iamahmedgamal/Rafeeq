import {useEffect,useState} from 'react'
import {BUILTIN} from '../data/services'
import {EDITABLE_PLACES,PLACES_BY_SERVICE} from '../data/places'
import {upsertContentItem} from '../utils/appContent'
import {Button,Card,Field,inputCls} from './ui'
import DateInput from '../components/ui/DateInput.jsx'
export default function PlaceServicesEditor({items,ready,busy,propose,setMessage,abandon,markDirty}){
 const [pick,setPick]=useState(''),[serviceIds,setServiceIds]=useState([]),[sourceUrl,setUrl]=useState(''),[sourceDate,setDate]=useState('')
 useEffect(()=>{setPick('');setServiceIds([]);setUrl('');setDate('')},[items])
 const choose=id=>{if(!abandon())return;setPick(id);const hit=items.find(x=>x.kind==='placeServices'&&x.itemId===id);setServiceIds(hit?.patch.serviceIds||Object.entries(PLACES_BY_SERVICE).filter(([,rows])=>rows.some(x=>x.id===id)).map(([key])=>key));setUrl(hit?.sourceUrl||'');setDate(hit?.sourceDate||'')}
 const review=()=>{const next=upsertContentItem(items,{kind:'placeServices',itemId:pick,patch:{serviceIds},sourceUrl:sourceUrl.trim(),sourceDate});if(!next){setMessage('اختار مكتب وخدمة واحدة على الأقل، ومصدر HTTPS وتاريخ قراءة صحيح.');return}propose({schemaVersion:1,items:next.items},'تعديل الخدمات المرتبطة بمكتب موجود')}
 return <Card title="ربط مكتب موجود بخدمات" subtitle="نفس هوية المكتب ونصه وموقعه. القائمة المختارة تستبدل ربطه بالخدمات في الدليل بعد المراجعة، مش إثبات تقديم الخدمة أو التشغيل. خدمة واحدة على الأقل. إزالة التعديل المنشور ترجع روابط الدليل الأساسية. لا يحذف المكتب ولا بياناته.">
 <Field label="المكتب لربط الخدمات"><select aria-label="المكتب لربط الخدمات" className={inputCls} disabled={busy} value={pick} onChange={e=>choose(e.target.value)}><option value="">اختار المكتب...</option>{EDITABLE_PLACES.map(x=><option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}</select></Field>
 {pick&&<><p className="my-2 break-words text-xs font-bold accent-brand">{EDITABLE_PLACES.find(x=>x.id===pick)?.name} · {pick}</p><fieldset disabled={busy} className="my-3 grid gap-2">{BUILTIN.map(x=><label key={x.id} className="flex items-start gap-2 text-sm"><input type="checkbox" aria-label={'خدمة المكتب: '+x.id} checked={serviceIds.includes(x.id)} onChange={e=>{markDirty();setServiceIds(old=>e.target.checked?[...old,x.id]:old.filter(id=>id!==x.id))}}/><span>{x.name} · {x.id}</span></label>)}</fieldset>
 <Field label="مصدر ربط المكتب HTTPS"><input aria-label="مصدر ربط المكتب HTTPS" className={inputCls} value={sourceUrl} disabled={busy} onChange={e=>{markDirty();setUrl(e.target.value)}}/></Field><Field label="تاريخ مصدر ربط المكتب"><DateInput aria-label="تاريخ مصدر ربط المكتب"  className={inputCls} value={sourceDate} disabled={busy} onChange={e=>{markDirty();setDate(e.target.value)}}/></Field><Button disabled={!ready||busy} onClick={review}>مراجعة خدمات المكتب قبل النشر</Button></>}
 </Card>
}
