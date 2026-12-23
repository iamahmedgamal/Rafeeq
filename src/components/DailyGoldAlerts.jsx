import {onAuthStateChanged} from 'firebase/auth'
import {useEffect,useRef,useState} from 'react'
import {auth,ensureAuth,enablePush} from '../firebase'
import {VAPID_KEY} from '../config'
import {apiUrl} from '../utils/apiBase'
import {trEn} from '../utils/i18nContent'
import { failureText } from '../utils/failureText'
export default function DailyGoldAlerts({lang='ar'}){
 const lock=useRef(false),scope=useRef(0)
 const[state,setState]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const call=async(enabled)=>{const user=await ensureAuth(),token=await user.getIdToken();const r=await fetch(apiUrl('/api/ip?action=daily_gold_preferences'),{method:enabled===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(enabled===undefined?{}:{body:JSON.stringify({enabled})}),signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('لم يتم حفظ الاختيار. حاول تاني.');const data=await r.json();if(auth.currentUser?.uid!==user.uid)throw Error('الحساب اتغير، افتح القسم من جديد.');return data}
 useEffect(()=>{const off=onAuthStateChanged(auth,()=>{const request=++scope.current;setState(null);setMessage('');call().then(value=>{if(request===scope.current)setState(value)}).catch(()=>{})});return()=>{scope.current++;off()}},[])
 const change=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setMessage('');const request=scope.current;try{const enabled=!state.enabled;if(enabled){const permission=await enablePush(VAPID_KEY);if(!permission.ok||!['fcm','fcm-native'].includes(permission.state))throw Error(permission.msg||'الجهاز محتاج يتربط بالإشعارات.')}if(request!==scope.current)return;const value=await call(enabled);if(request!==scope.current)return;setState(value);setMessage(value.enabled?'تم تفعيل ملخص الدهب. ممكن توقفه في أي وقت.':'تم إيقاف ملخص الدهب.')}catch(e){if(request===scope.current)setMessage(failureText(e, lang))}finally{lock.current=false;setBusy(false)}}
 if(!state?.available&&!state?.enabled)return null
 return <div className="space-y-2 rounded-xl bg-paper p-3 text-xs dark:bg-night"><h4 className="font-bold">{trEn('ملخص الدهب اليومي', lang)}</h4><p>{trEn('تنبيه واحد اختياري بين 11 و12 ظهرًا بتوقيت القاهرة بسعر عيار 21، لما بيانات النهارده تكون متاحة. وصول الإشعار مش مضمون وبيحتاج اتصال وإذن الجهاز.', lang)}</p><button type="button" disabled={busy} aria-pressed={state.enabled} className="rounded-xl bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400" onClick={change}>{busy?trEn('جاري الحفظ…', lang):state.enabled?trEn('إيقاف ملخص الدهب', lang):trEn('تفعيل ملخص الدهب', lang)}</button>{message&&<p role="status">{trEn(message, lang)}</p>}</div>
}
