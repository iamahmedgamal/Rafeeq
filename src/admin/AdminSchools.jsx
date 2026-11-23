import {useRef,useState} from 'react'
import {collection,doc,getDocsFromServer,limit,orderBy,query,runTransaction,serverTimestamp,startAfter} from 'firebase/firestore'
import {auth,db} from '../firebase'
import {catalogSearchKey,mergeSchoolDirectory} from '../utils/catalogBrowse'
import {SCHOOLS} from '../data/schools'
import {sameService} from './serviceEditor'
import {useAdminDraftProtection} from './useAdminDraftProtection'
import {Button,Card,DataTable,inputCls} from './ui'
import ConfirmModal from '../components/ui/ConfirmModal'
export default function AdminSchools({canEdit}){
 const[rows,setRows]=useState([]),[state,setState]=useState('idle'),[search,setSearch]=useState(''),[more,setMore]=useState(false),[cursor,setCursor]=useState(null),[picked,setPicked]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
 const lock=useRef(false)
 useAdminDraftProtection(false,busy)
 const load=async(append=false)=>{if(lock.current)return;lock.current=true;setState('loading');setMessage('');try{const q=query(collection(db,'schoolsCatalog'),orderBy('__name__'),...(append&&cursor?[startAfter(cursor)]:[]),limit(101));const snap=await getDocsFromServer(q),page=snap.docs.slice(0,100);setRows(old=>append?[...old,...page.map(s=>({id:s.id,data:s.data()}))]:page.map(s=>({id:s.id,data:s.data()})));setCursor(page.at(-1)||null);setMore(snap.docs.length>100);setState('ready')}catch{setState('error')}finally{lock.current=false}}
 const choose=row=>{setError('');setPicked(row)}
 const remove=async()=>{if(lock.current||!picked||!canEdit)return;lock.current=true;setBusy(true);setError('');try{const ref=doc(db,'schoolsCatalog',picked.id);await runTransaction(db,async tx=>{const fresh=await tx.get(ref);if(!fresh.exists()||!sameService(fresh.data(),picked.data))throw Error('السجل اتغيّر أو اتشال من نسخة تانية. ألغِ المراجعة وحدّث القائمة قبل المحاولة.');tx.delete(ref);tx.set(doc(collection(db,'auditLog')),{action:'school_override_remove',target:picked.id,detail:picked.data.name||picked.id,by:auth.currentUser?.email||'',ts:serverTimestamp()})});setRows(old=>old.filter(row=>row.id!==picked.id));setPicked(null);setMessage('اتشال السجل السحابي فقط. الدليل المدمج والمصدر الخارجي وسجل التدقيق مش بيتحذفوا.')}catch(e){setError(e.message||'تعذر الحذف. راجع المصدر قبل إعادة المحاولة.')}finally{lock.current=false;setBusy(false)}}
 const needle=catalogSearchKey(search),shown=rows.filter(row=>[row.id,row.data.name,row.data.gov,row.data.area,row.data.type].some(v=>catalogSearchKey(v).includes(needle)))
 const fallback=picked&&mergeSchoolDirectory(SCHOOLS,[picked.data]).length===SCHOOLS.length
 return <Card title="المدارس المضافة يدويًا" subtitle="قراءة من الخادم، 100 سجل في الدفعة. البحث في السجلات المحمّلة فقط، مش كل الدليل." actions={<Button disabled={busy||state==='loading'||!!picked} onClick={()=>load(false)}>{state==='idle'?'تحميل المدارس':'تحديث القائمة'}</Button>}>
 {state==='idle'&&<p>حمّل المدارس السحابية لعرضها. المدارس المدمجة والمصدر الخارجي مش ضمن قائمة الحذف دي.</p>}
 {state==='loading'&&<p role="status">جاري تحميل المدارس من الخادم…</p>}
 {state==='error'&&<p role="alert">قراءة المدارس فشلت. الحذف مقفول لحد تحديث القائمة بنجاح. بيانات محمّلة قبل كده مش دليل على حالة الخادم دلوقتي.</p>}
 {message&&<p role="status" className="my-3 rounded-xl border p-3 text-sm">{message}</p>}
 {state==='ready'&&<div className="space-y-3"><label className="grid gap-1 text-sm">البحث في المدارس المحمّلة<input aria-label="البحث في المدارس المحمّلة" className={inputCls} type="search" value={search} onChange={e=>setSearch(e.target.value)}/></label><p role="status" className="text-xs">محمّل {rows.length} سجل · مطابق {shown.length} · {more?'فيه سجلات تانية، حمّل الدفعة التالية للبحث فيها.':'تم الوصول لنهاية القراءة دي. التحديث يبدأ من الأول.'}</p><DataTable label="جدول المدارس" cardRender={r=><div className="space-y-2"><p className="break-words font-bold">{r.data.name||r.id}</p><p dir="ltr" className="break-all text-xs">{r.id}</p><p className="break-words text-xs">{r.data.area||r.data.gov||'غير مذكورة'}</p>{canEdit&&<Button size="sm" variant="danger" disabled={busy} onClick={()=>choose(r)}>إزالة السجل: {r.data.name||r.id}</Button>}</div>} rows={shown} empty={rows.length?'مفيش مدرسة مطابقة في السجلات المحمّلة.':'مفيش سجلات سحابية.'} columns={[{key:'name',label:'المدرسة',render:r=>r.data.name||r.id,sort:r=>r.data.name||r.id},{key:'id',label:'الهوية'},{key:'area',label:'المنطقة',render:r=>r.data.area||r.data.gov||'غير مذكورة'},{key:'action',label:'إجراءات',sortable:false,render:r=>canEdit?<Button size="sm" variant="danger" disabled={busy} onClick={()=>choose(r)}>إزالة السجل: {r.data.name||r.id}</Button>:'قراءة فقط'}]}/>{more&&<Button disabled={busy||!!picked} onClick={()=>load(true)}>تحميل 100 مدرسة أخرى</Button>}</div>}
 <ConfirmModal open={!!picked} title={'إزالة السجل السحابي: '+(picked?.data.name||picked?.id||'')} message={`الهوية: ${picked?.id||''}. ${fallback?'المدرسة المطابقة في الدليل المدمج هتفضل موجودة.':'ممكن المدرسة تفضل موجودة من الدليل المدمج أو المصدر الخارجي.'} ده مش إخفاء شامل للمدرسة ولا حذف سجل التدقيق. أي تغيير حصل بعد تحميل القائمة هيوقف الحذف.`} danger confirmDisabled={busy||!!error||state!=='ready'} cancelDisabled={busy} error={error} onCancel={()=>{if(!busy)setPicked(null)}} onConfirm={remove}/>
 </Card>
}
