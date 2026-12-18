import {useEffect,useRef,useState} from 'react'
import { errorText } from './serverErrorText'
import {doc,getDocFromServer} from 'firebase/firestore'
import {db} from '../firebase'
import {catalogRecordId} from './catalogIdentity.js'
import {Button,inputCls} from './ui'
import { adminDir, adminText } from './adminI18n'
export default function CatalogExactLookup({collectionName,disabled,renderResult,scopeLabel,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const [value,setValue]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[result,setResult]=useState(null),epoch=useRef(0),lock=useRef(false),mounted=useRef(false)
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;epoch.current++}},[])
 useEffect(()=>{epoch.current++;setValue('');setMessage('');setResult(null)},[collectionName])
 useEffect(()=>{epoch.current++;if(disabled){setResult(null);setMessage('')}},[disabled])
 const load=async()=>{if(lock.current||disabled)return;let id;try{id=catalogRecordId(value)}catch(e){setResult(null);setMessage(errorText(lang, e, at('تعذر تنفيذ الطلب.'), at));return}const current=epoch.current;lock.current=true;setBusy(true);setResult(null);setMessage('');try{const snap=await getDocFromServer(doc(db,collectionName,id));if(!mounted.current||current!==epoch.current)return;if(!snap.exists()){setMessage(at('مفيش سجل سحابي بالهوية دي. ده مش بحث بالاسم أو في الدليل المدمج.'));return}if(snap.id!==id)throw Error('identity mismatch');const data=snap.data();if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid record');setResult({id:snap.id,data});setMessage(at('اتحمّل سجل واحد من الخادم، منفصل عن دفعات القائمة. مفيش تعديل اتنشر.'))}catch{if(mounted.current&&current===epoch.current)setMessage(at('قراءة السجل فشلت. مش معناها إنه مش موجود. جرّب تاني.'))}finally{lock.current=false;if(mounted.current)setBusy(false)}}
 return <section dir={adminDir(lang)} className="space-y-2 rounded-xl border p-3"><label className="grid gap-1 text-xs font-bold">{scopeLabel?at('فتح سجل سحابي بهويته من «{scope}»',{scope:scopeLabel}):at('فتح سجل سحابي بهويته')}<input aria-label={at('هوية السجل السحابي')} dir="ltr" className={inputCls} disabled={disabled||busy} value={value} onChange={e=>{epoch.current++;setValue(e.target.value);setMessage('');setResult(null)}} placeholder={at('هوية السجل')}/></label><p className="text-xs leading-6">{at('قراءة سجل واحد بالهوية الدقيقة، حتى لو مش في الدفعة المحمّلة. مش بحث بالاسم أو إضافة سجل جديد.')}</p><Button disabled={disabled||busy||!value.trim()} aria-describedby="exact-lookup-reason" onClick={load}>{at(busy?'جاري قراءة السجل…':'تحميل السجل بالهوية')}</Button>{(disabled||busy||!value.trim())&&<p id="exact-lookup-reason" className="text-xs leading-6">{at(busy?'الزر مقفول: بنقرأ سجل دلوقتي.':'الزر مقفول: اكتب هوية السجل الأول.')}</p>}{message&&<p role="status" className="text-xs leading-6">{message}</p>}{result&&!disabled&&<div className="space-y-2 rounded-xl border p-3"><bdi className="block break-all" dir="ltr">{result.id}</bdi>{renderResult(result)}</div>}</section>
}

