import AuthDirectory from './AuthDirectory'
import DirectorySearch from './DirectorySearch.jsx'
import {useRef,useState} from 'react'
import {collection,doc,documentId,getDocFromServer,getDocsFromServer,limit,orderBy,query,startAfter,where} from 'firebase/firestore'
import {db} from '../firebase'
import {USER_DIRECTORY_PAGE,userDirectoryPage,mergeDirectoryRows} from './userDirectory.js'
import {Button,Card,inputCls} from './ui'
export default function UserDirectory({onOpen}){
 const [kind,setKind]=useState('users'),[rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[needle,setNeedle]=useState(''),[mode,setMode]=useState('uid')
 const lock=useRef(false)
 const run=async task=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{return await task()}catch{setError('القراءة ما اتأكدتش. النتائج السابقة محفوظة، جرّب تاني.')}finally{lock.current=false;setBusy(false)}}
 const page=(append=false)=>run(async()=>{const snapshot=await getDocsFromServer(query(collection(db,kind),orderBy(documentId()),...(append&&cursor?[startAfter(cursor)]:[]),limit(USER_DIRECTORY_PAGE+1))),next=userDirectoryPage(snapshot.docs);setRows(previous=>append?mergeDirectoryRows(previous,next.rows):next.rows);setCursor(next.cursor);setMore(next.more);setStatus('directory')})
 const lookup=()=>run(async()=>{
  const value=needle.trim();if(!value||value.includes('/')||value.length>254){setError('اكتب هوية أو بريد أو اسم مستخدم صحيح.');return}
  let found=[]
  if(mode==='uid'){const snapshots=await Promise.all(['users','communityProfiles'].map(name=>getDocFromServer(doc(db,name,value))));if(snapshots.some(s=>s.exists()))found=[{...snapshots[0].data(),...snapshots[1].data(),uid:value}]}
  else{const name=mode==='username'?'communityProfiles':'users',field=mode==='username'?'username':'email',snapshot=await getDocsFromServer(query(collection(db,name),where(field,'==',value),orderBy(documentId()),limit(USER_DIRECTORY_PAGE+1)));found=userDirectoryPage(snapshot.docs).rows;if(snapshot.size>USER_DIRECTORY_PAGE){setError('فيه أكثر من 100 نتيجة مطابقة. استخدم UID للحساب المحدد.');return}}
  setRows(found);setCursor(null);setMore(false);setStatus('lookup')
 })
 const open=uid=>run(async()=>{const [u,cp]=await Promise.all(['users','communityProfiles'].map(name=>getDocFromServer(doc(db,name,uid))));if(!u.exists()&&!cp.exists()){setError('مفيش ملف تطبيق بالهوية دي في القراءة الحالية. ده لا ينفي وجود حساب دخول منفصل. لم يتم إنشاء أي سجل.');return false}onOpen(uid,{u:{...u.data(),uid},cp:cp.exists()?cp.data():undefined});return true})
 return <><div className="grid items-start gap-4 xl:grid-cols-2"><AuthDirectory onOpen={open}/><DirectorySearch onOpen={open}/></div><Card className="mb-4" title="دليل بالدفعات وبحث مطابق من الخادم"><p className="mb-3 text-xs leading-6">مستقل عن عينة آخر 1000. تحميل 100 سجل في الدفعة بترتيب الهوية، بما فيها السجلات بلا آخر ظهور. مفيش تحميل شامل تلقائي. البحث هنا مطابق تمامًا، بنفس الكتابة المسجلة، في سجلات التطبيق، مش بحث جزئي أو قائمة حسابات Firebase Auth. فتح النتيجة يعيد قراءة ملفها من الخادم.</p>
 <div className="grid gap-2 sm:grid-cols-3"><select aria-label="نوع البحث المطابق" className={inputCls} disabled={busy} value={mode} onChange={e=>setMode(e.target.value)}><option value="uid">UID مطابق</option><option value="email">بريد محفوظ مطابق</option><option value="username">اسم مستخدم مطابق</option></select><input aria-label="قيمة البحث المطابق" className={inputCls} value={needle} onChange={e=>setNeedle(e.target.value)} disabled={busy}/><Button disabled={busy||!needle.trim()} onClick={lookup}>بحث مطابق من الخادم</Button></div>
 <div className="my-3 flex flex-wrap gap-2"><select aria-label="مصدر دليل المستخدمين" className={inputCls} value={kind} disabled={busy} onChange={e=>{setKind(e.target.value);setRows([]);setCursor(null);setMore(false);setStatus('');setError('')}}><option value="users">سجلات المستخدمين</option><option value="communityProfiles">ملفات المجتمع</option></select><Button disabled={busy} onClick={()=>page(false)}>بدء دليل المستخدمين</Button>{more&&<Button disabled={busy} onClick={()=>page(true)}>تحميل 100 حساب تالي</Button>}</div>
 {busy&&<p role="status">جاري القراءة من الخادم…</p>}{error&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}</p>}{status&&<p role="status" className="text-xs">{status==='lookup'?'نتائج مطابقة':'سجلات الدليل المحمّلة'}: {rows.length}{status==='directory'&&!more?'، نهاية القراءة دي.':''}</p>}
 <ul className="mt-2 space-y-2">{rows.map(row=><li key={row.uid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line p-2 text-xs dark:border-night-line"><span className="min-w-0 break-all">{row.displayName||row.name||row.username||'بدون اسم'}<bdi className="block">{row.email||row.uid}</bdi></span><Button disabled={busy} onClick={()=>open(row.uid)}>فتح الملف من الخادم</Button></li>)}</ul>
 </Card></>
}
