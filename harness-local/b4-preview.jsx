// Local synthetic proof only. Not an application entry point or production editor.
import React, {useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/alexandria/arabic-400.css'
import '@fontsource/alexandria/arabic-600.css'
import '@fontsource/alexandria/arabic-700.css'
import '../src/index.css'
import AdminHealth from '../src/AdminHealth'
import {AdminReleases,NotifyTools} from '../src/admin/AdminGrowth'
import AdminOverview from '../src/admin/AdminOverview'
import {BUILTIN} from '../src/data/services'
import {db} from '../src/firebase'
import {disableNetwork,enableNetwork,doc,getDocFromServer,setDoc} from 'firebase/firestore'
window.__qaNetwork=enabled=>enabled?enableNetwork(db):disableNetwork(db)
window.__qaSettings=async patch=>{if(patch)await setDoc(doc(db,'settings','app'),patch,{merge:true});return (await getDocFromServer(doc(db,'settings','app'))).data()}
const original=BUILTIN.length
window.__qaAddReviewFixtures=()=>{
 if(BUILTIN.length!==original)return
 const template=BUILTIN[0]
 for(const [id,name,date,source,fields] of [['qa-old','اختبار محلي: حقول قديمة','2026-01-01','https://example.test', ['docs']],['qa-future','اختبار محلي: تاريخ مستقبلي','2099-01-01','https://example.test',['docs']],['qa-invalid','اختبار محلي: تاريخ غير صالح','2026-02-30','https://example.test',['docs']],['qa-http','اختبار محلي: مصدر غير آمن','2026-11-22','http://example.test',['docs']]])BUILTIN.push({...template,id,name,checkedAt:date,sourceUrl:source,checkedFields:fields,verifiedAt:undefined,legacyVerifiedAt:undefined,unresolvedFields:['fees'],unverified:true})
}
function Lab(){
 const [view,setView]=useState('idle'),[key,setKey]=useState(0),[msg,setMsg]=useState(''),[d,setD]=useState({users:[],usersLoaded:false,sources:{users:'loading'},st:{}})
 window.__qa={show:next=>{setView(next);setKey(k=>k+1)},sample:setD,notifyMessage:setMsg}
 return <div className="rf-admin min-h-screen bg-paper p-4 font-sans text-ink dark:bg-night dark:text-white"><p className="mb-4 text-xs text-slate-500">إثبات محلي معزول. حساب وسجلات تجريبية. لا نشر أو إرسال خارجي.</p><main className="mx-auto max-w-6xl" key={key}>{view==='health'?<AdminHealth/>:view==='release'?<AdminReleases d={d} setMsg={setMsg}/>:view==='notify'?<NotifyTools setMsg={setMsg}/>:view==='overview'?<AdminOverview allowedTabs={[]} d={d} canReadAuthStats={false} aiStats={{}} setTab={()=>{}} onRefresh={()=>{}}/>:<p>جاهز لاختبار المكونات الفعلية</p>}</main><p id="qa-message" role="status" className="mt-4 text-sm">{msg}</p></div>
}
createRoot(document.getElementById('root')).render(<Lab/>)
