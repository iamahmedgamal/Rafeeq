import {useEffect,useRef,useState} from 'react'
import {GoogleAuthProvider,onAuthStateChanged,reauthenticateWithPopup} from 'firebase/auth'
import {auth} from '../firebase'
import {adminApi} from './api'
import {catalogSearchKey} from '../utils/catalogBrowse'
import {createExportSession} from './exportSession'
import {Button,Card,inputCls} from './ui'
import { failureText } from '../utils/failureText'
import {adminDir,adminText} from './adminI18n.js'
export default function AuthDirectory({onOpen,lang='ar'}){
 const at=(ar,vars)=>adminText(lang,ar,vars)
 const [rows,setRows]=useState([]),[cursor,setCursor]=useState(null),[started,setStarted]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[term,setTerm]=useState(''),[uid,setUid]=useState(''),[ready,setReady]=useState(false),[visible,setVisible]=useState(50)
 const session=useRef(createExportSession()),lock=useRef(false)
 useEffect(()=>{session.current=createExportSession();session.current.account(auth.currentUser?.uid||null);const stop=onAuthStateChanged(auth,user=>{const prior=session.current.capture().uid;session.current.account(user?.uid||null);if(prior!==(user?.uid||null)){setBusy(false);setRows([]);setCursor(null);setStarted(false);setReady(false);setError('')}});return()=>{session.current.dispose();stop()}},[])
 const valid=stamp=>session.current.valid(stamp,auth.currentUser?.uid)
 const confirm=async()=>{if(lock.current||!auth.currentUser)return;lock.current=true;setBusy(true);setError('');setReady(false);const stamp=session.current.capture();try{await reauthenticateWithPopup(auth.currentUser,new GoogleAuthProvider());if(valid(stamp))setReady(true)}catch{if(valid(stamp))setError(at('تأكيد الدخول ما اكتملش.'))}finally{lock.current=false;if(valid(stamp))setBusy(false)}}
 const read=async(append=false,lookup=false)=>{
  if(lock.current||!auth.currentUser)return
  lock.current=true;setBusy(true);setError('');const stamp=session.current.capture()
  try{
   const result=await adminApi('/api/account',{action:'auth_directory',...(lookup?{uid:uid.trim()}:append?{cursor}:{})})
   if(!valid(stamp))return
   if(!result.ok){if(result.status===401)setReady(false);throw Error(result.error||at('القراءة ما اتأكدتش.'))}
   if(!Array.isArray(result.rows)||result.rows.some(row=>!row?.uid))throw Error(at('استجابة غير صالحة.'))
   if(!append)setVisible(50)
   setRows(previous=>append?[...new Map([...previous,...result.rows].map(row=>[row.uid,row])).values()]:result.rows);setCursor(result.cursor);setStarted(true)
  }catch(e){if(valid(stamp))setError(failureText(e, lang))}finally{lock.current=false;if(valid(stamp))setBusy(false)}
 }
 const needle=catalogSearchKey(term),filtered=rows.filter(row=>!needle||[row.uid,row.email,row.displayName,...(row.providers||[])].some(value=>catalogSearchKey(value).includes(needle)))
 return <div dir={adminDir(lang)}><Card title={at('حسابات تسجيل الدخول، بما فيها بلا ملف تطبيق')} className="mb-4"><div data-testid="auth-directory" className="space-y-3">
 <div className="rounded-xl border border-brand/20 bg-mint-wash/40 p-3 dark:bg-brand/10"><p className="text-xs font-semibold leading-6">{at('للمالك فقط · تأكيد Google حديث · 100 حساب في الضغطة')}</p><p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-300">{at('قراءة فقط، بما فيها الحسابات بلا ملف تطبيق. كل قراءة تستهلك من حصة الخدمة المجانية؛ مفيش تحميل تلقائي.')}</p></div>
 <details className="rounded-xl border border-line px-3 py-2 text-xs dark:border-night-line"><summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold leading-6">{at('حدود القراءة وصلاحية الاستكمال')}</summary><p className="mt-2 leading-6 text-slate-600 dark:text-slate-300">{at('للمالك بعد تأكيد حديث بحساب Google. قراءة 100 حساب Firebase Auth في كل ضغطة، بما فيها الزائر والمعطل والحساب اللي ملوش سجل مستخدم أو ملف مجتمع. مفيش إنشاء ملفات ولا تغيير حسابات. مش لقطة ثابتة، التغييرات أثناء القراءة ممكن تحتاج بداية جديدة. رابط الاستكمال صالح 10 دقايق من البداية، والنتائج محفوظة في الصفحة بس. القراءة قد تستهلك حصة الخدمة المجانية؛ مفيش تحميل تلقائي.')}</p></details>
 <div className="flex flex-wrap gap-2"><Button disabled={busy} onClick={confirm}>{at('تأكيد Google لدليل الدخول')}</Button><Button disabled={busy||!ready} onClick={()=>read()}>{at('بدء دليل حسابات الدخول')}</Button>{cursor&&<Button disabled={busy||!ready} onClick={()=>read(true)}>{at('تحميل 100 حساب دخول تالي')}</Button>}</div>
 <div className="grid gap-2 sm:grid-cols-2"><label className="text-xs font-bold">{at('UID حساب دخول مطابق')}<input aria-label={at('هوية حساب الدخول')} className={inputCls+' mt-2'} value={uid} disabled={busy} onChange={e=>setUid(e.target.value)} maxLength={128}/></label><Button disabled={busy||!ready||!uid.trim()||uid.includes('/')} onClick={()=>read(false,true)}>{at('قراءة حساب الدخول بالهوية')}</Button></div>
 <label className="block text-xs font-bold">{at('تصفية حسابات الدخول المحمّلة فقط')}<input aria-label={at('تصفية حسابات الدخول المحملة')} className={inputCls+' mt-2'} value={term} onChange={e=>setTerm(e.target.value)} maxLength={254}/></label>
 {busy&&<p role="status">{at('جاري قراءة حسابات الدخول…')}</p>}{error&&<p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error} {at('النتائج المؤكدة السابقة محفوظة، لو فيه استكمال أعد نفس الزر.')}</p>}
 {started&&<p role="status" className="text-xs">{at('اتحمّل {n} حساب دخول، المطابق للمصفاة {m}.',{n:rows.length,m:filtered.length})} {cursor?at('النتائج جزئية، اضغط التالي للمتابعة.'):at('نهاية القراءة الحالية، مش ضمان لقطة ثابتة.')}</p>}
 <ul className="space-y-2">{filtered.slice(0,visible).map(row=><li key={row.uid} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2 text-xs"><span className="min-w-0 break-all">{row.displayName||at('بدون اسم')}<bdi className="block">{row.email||at('بدون بريد')}</bdi><bdi className="block opacity-70">{row.uid}</bdi><span className="block">{row.disabled?at('حساب معطل'):at('غير معطل')} · {row.providers?.join(' / ')||at('بلا مزود مسجل، قد يكون زائر')}</span><span className="block opacity-70">{at('وجود حساب الدخول لا يثبت وجود ملف تطبيق.')}</span></span><Button disabled={busy} onClick={async()=>{const stamp=session.current.capture();const result=await onOpen(row.uid);if(valid(stamp)&&result===false)setError(at('ملف التطبيق غير متاح بالهوية دي. ممكن الحساب موجود في Auth فقط، أو القراءة مرفوضة؛ لم يتم إنشاء ملف.'))}}>{at('فحص وفتح ملف التطبيق')}</Button></li>)}</ul>{filtered.length>visible&&<Button onClick={()=>setVisible(n=>n+50)}>{at('عرض 50 حساب دخول إضافي بدون قراءة')}</Button>}
 </div></Card></div>
}
