import {useEffect,useRef,useState} from 'react'
import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter} from 'firebase/firestore'
import {catalogSearchKey} from '../utils/catalogBrowse'
import {db} from '../firebase'
import {DIRECTORY_SCAN_PAGE,DIRECTORY_SCAN_BLOCK,newDirectorySearch,scanDirectoryBlock} from './directorySearch.js'
import {Button,Card,inputCls} from './ui'
import {adminDir,adminText} from './adminI18n.js'
export default function DirectorySearch({onOpen,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const [term,setTerm]=useState(''),[scan,setScan]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false),[visible,setVisible]=useState(50)
 const lock=useRef(false),epoch=useRef(0),cancel=useRef(false)
 useEffect(()=>()=>{epoch.current++;cancel.current=true},[])
 const run=async fresh=>{
  if(lock.current)return
  const initial=fresh?newDirectorySearch(term):scan
  if(!initial||initial.term.length<2)return
  lock.current=true;cancel.current=false;const revision=++epoch.current;setBusy(true);setError(false);if(fresh)setVisible(50);setScan(initial)
  const result=await scanDirectoryBlock(initial,{stopped:()=>cancel.current||revision!==epoch.current,onProgress:value=>{if(revision===epoch.current)setScan(value)},readPage:async request=>{
   const snapshot=await getDocsFromServer(query(collection(db,request.source),orderBy(documentId()),...(request.after?[startAfter(request.after)]:[]),limit(request.limit)))
   return snapshot.docs.map(row=>({id:row.id,data:row.data()}))
  }})
  if(revision===epoch.current){setScan(result.state);setError(!!result.error);setBusy(false)}lock.current=false
 }
 return <div dir={adminDir(lang)}><Card title={at('بحث جزئي عبر سجلات التطبيق')} className="mb-4"><div data-testid="directory-search" className="space-y-3">
 <div className="rounded-xl border border-brand/20 bg-mint-wash/40 p-3 dark:bg-brand/10"><p className="text-xs font-semibold leading-6">{at('لحد {blocks} دفعات × {page} سجل في الضغطة',{blocks:DIRECTORY_SCAN_BLOCK,page:DIRECTORY_SCAN_PAGE})}</p><p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{at('يشمل المستخدمين وملفات المجتمع، مش حسابات Auth. النتائج جزئية لحد نهاية المصدرين؛ القراءة تستهلك حصة Firebase ومفيش متابعة تلقائية.')}</p></div>
 <details className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold leading-6">{at('نطاق البحث وحدود النتائج')}</summary><p className="mt-2 leading-6 text-slate-600 dark:text-slate-300">{at('بحث في كل دفعات المستخدمين وملفات المجتمع، بما فيها السجلات بلا آخر ظهور. كل ضغطة تقرأ لحد{blocks} دفعات، كل دفعة لحد{page} سجل. القراءة قد تستهلك حصة Firebase المجانية حتى لو مفيش نتائج؛ مفيش استمرار تلقائي. مش قائمة Firebase Auth، ومش لقطة ثابتة: الإضافات أو التغييرات أثناء المسح قد تحتاج بحث جديد.',{blocks:DIRECTORY_SCAN_BLOCK,page:DIRECTORY_SCAN_PAGE})}</p></details>
 <label className="block text-xs font-bold">{at('الاسم أو اسم المستخدم أو البريد أو UID أو الجهاز')}<input aria-label={at('بحث جزئي شامل لسجلات التطبيق')} className={inputCls+' mt-2'} value={term} maxLength={254} disabled={busy} onChange={event=>setTerm(event.target.value)}/></label>
 <div className="flex flex-wrap gap-2"><Button disabled={busy||term.trim().length<2} onClick={()=>run(true)}>{at('بدء بحث جديد عبر السجلات')}</Button>{scan&&!scan.complete&&<Button disabled={busy} onClick={()=>run(false)}>{error?at('إعادة محاولة الدفعة المتوقفة'):at('متابعة البحث عبر السجلات')}</Button>}{busy&&<Button onClick={()=>{cancel.current=true}}>{at('إيقاف بعد القراءة الحالية')}</Button>}</div>
 {scan&&<><p role="status" className="text-xs leading-6">{at('البحث عن:')} <bdi>{scan.term}</bdi> · {at('اتقرا {n} سجل في {pages} دفعة.',{n:scan.scanned,pages:scan.pages})} {scan.complete?at('اكتمل المرور على المصدرين، مش ضمان لقطة ثابتة.'):busy?at('جاري المسح؛ النتائج لسه جزئية.'):at('متوقف؛ النتائج جزئية. اضغط متابعة للجزء التالي.')} {at('مطابقات بهوية مختلفة:')} {scan.matches.length}.</p>
 {catalogSearchKey(term)!==scan.term&&<p className="text-xs">{at('النتائج تخص نص البحث الموضح فوق، مش التعديل اللي لسه ما بدأتوش.')}</p>}
 {error&&<p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{at('الدفعة ما اتأكدتش. التقدم والنتائج السابقة محفوظين؛ إعادة المحاولة تكمل نفس المصدر والمؤشر، مش من البداية.')}</p>}
 {!scan.matches.length&&<p className="text-xs">{scan.complete?at('لم نجد مطابقات في السجلات التي تمت قراءتها.'):at('لا مطابقات حتى الآن، البحث لم يكتمل.')}</p>}
 <p className="text-xs">{at('عرض {n} من {total} نتيجة محفوظة في الجلسة.',{n:Math.min(visible,scan.matches.length),total:scan.matches.length})}</p><ul className="space-y-2">{scan.matches.slice(0,visible).map(row=>{const u=row.records.users||{},cp=row.records.communityProfiles||{};return <li key={row.uid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 text-xs"><span className="min-w-0 break-all">{cp.displayName||u.name||cp.username||at('بدون اسم')}<bdi className="block">{u.email||cp.email||row.uid}</bdi><span className="block opacity-70">{row.records.users?at('سجل مستخدم '):''}{row.records.communityProfiles?at('ملف مجتمع'):''}</span></span><Button disabled={busy||error} onClick={()=>onOpen(row.uid)}>{at('فتح النتيجة من الخادم')}</Button></li>})}</ul>{visible<scan.matches.length&&<Button onClick={()=>setVisible(n=>n+50)}>{at('عرض 50 نتيجة إضافية بدون قراءة جديدة')}</Button>}</>}
 </div></Card></div>
}
