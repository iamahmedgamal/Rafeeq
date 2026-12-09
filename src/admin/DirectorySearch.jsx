import {useEffect,useRef,useState} from 'react'
import {collection,documentId,getDocsFromServer,limit,orderBy,query,startAfter} from 'firebase/firestore'
import {catalogSearchKey} from '../utils/catalogBrowse'
import {db} from '../firebase'
import {DIRECTORY_SCAN_PAGE,DIRECTORY_SCAN_BLOCK,newDirectorySearch,scanDirectoryBlock} from './directorySearch.js'
import {Button,Card,inputCls} from './ui'
export default function DirectorySearch({onOpen}){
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
 return <Card title="بحث جزئي عبر سجلات التطبيق" className="mb-4"><div data-testid="directory-search" className="space-y-3">
 <div className="rounded-xl border border-brand/20 bg-mint-wash/40 p-3 dark:bg-brand/10"><p className="text-xs font-semibold leading-6">لحد {DIRECTORY_SCAN_BLOCK} دفعات × {DIRECTORY_SCAN_PAGE} سجل في الضغطة</p><p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">يشمل المستخدمين وملفات المجتمع، مش حسابات Auth. النتائج جزئية لحد نهاية المصدرين؛ القراءة تستهلك حصة Firebase ومفيش متابعة تلقائية.</p></div>
 <details className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold leading-6">نطاق البحث وحدود النتائج</summary><p className="mt-2 leading-6 text-slate-600 dark:text-slate-300">بحث في كل دفعات المستخدمين وملفات المجتمع، بما فيها السجلات بلا آخر ظهور. كل ضغطة تقرأ لحد{DIRECTORY_SCAN_BLOCK} دفعات، كل دفعة لحد{DIRECTORY_SCAN_PAGE} سجل. القراءة قد تستهلك حصة Firebase المجانية حتى لو مفيش نتائج؛ مفيش استمرار تلقائي. مش قائمة Firebase Auth، ومش لقطة ثابتة: الإضافات أو التغييرات أثناء المسح قد تحتاج بحث جديد.</p></details>
 <label className="block text-xs font-bold">الاسم أو اسم المستخدم أو البريد أو UID أو الجهاز<input aria-label="بحث جزئي شامل لسجلات التطبيق" className={inputCls+' mt-2'} value={term} maxLength={254} disabled={busy} onChange={event=>setTerm(event.target.value)}/></label>
 <div className="flex flex-wrap gap-2"><Button disabled={busy||term.trim().length<2} onClick={()=>run(true)}>بدء بحث جديد عبر السجلات</Button>{scan&&!scan.complete&&<Button disabled={busy} onClick={()=>run(false)}>{error?'إعادة محاولة الدفعة المتوقفة':'متابعة البحث عبر السجلات'}</Button>}{busy&&<Button onClick={()=>{cancel.current=true}}>إيقاف بعد القراءة الحالية</Button>}</div>
 {scan&&<><p role="status" className="text-xs leading-6">البحث عن: <bdi>{scan.term}</bdi> · اتقرا {scan.scanned} سجل في {scan.pages} دفعة. {scan.complete?'اكتمل المرور على المصدرين، مش ضمان لقطة ثابتة.':busy?'جاري المسح؛ النتائج لسه جزئية.':'متوقف؛ النتائج جزئية. اضغط متابعة للجزء التالي.'} مطابقات بهوية مختلفة: {scan.matches.length}.</p>
 {catalogSearchKey(term)!==scan.term&&<p className="text-xs">النتائج تخص نص البحث الموضح فوق، مش التعديل اللي لسه ما بدأتوش.</p>}
 {error&&<p role="alert" className="text-xs text-rose-700 dark:text-rose-300">الدفعة ما اتأكدتش. التقدم والنتائج السابقة محفوظين؛ إعادة المحاولة تكمل نفس المصدر والمؤشر، مش من البداية.</p>}
 {!scan.matches.length&&<p className="text-xs">{scan.complete?'لم نجد مطابقات في السجلات التي تمت قراءتها.':'لا مطابقات حتى الآن، البحث لم يكتمل.'}</p>}
 <p className="text-xs">عرض {Math.min(visible,scan.matches.length)} من {scan.matches.length} نتيجة محفوظة في الجلسة.</p><ul className="space-y-2">{scan.matches.slice(0,visible).map(row=>{const u=row.records.users||{},cp=row.records.communityProfiles||{};return <li key={row.uid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 text-xs"><span className="min-w-0 break-all">{cp.displayName||u.name||cp.username||'بدون اسم'}<bdi className="block">{u.email||cp.email||row.uid}</bdi><span className="block opacity-70">{row.records.users?'سجل مستخدم ':''}{row.records.communityProfiles?'ملف مجتمع':''}</span></span><Button disabled={busy||error} onClick={()=>onOpen(row.uid)}>فتح النتيجة من الخادم</Button></li>})}</ul>{visible<scan.matches.length&&<Button onClick={()=>setVisible(n=>n+50)}>عرض 50 نتيجة إضافية بدون قراءة جديدة</Button>}</>}
 </div></Card>
}
