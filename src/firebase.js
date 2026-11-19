import { apiUrl } from './utils/apiBase'
import {APP_VERSION,APP_BUILD} from './utils/updater'
import {initializeApp} from 'firebase/app'
import {browserLocalPersistence,connectAuthEmulator,getAuth,indexedDBLocalPersistence,setPersistence,signInAnonymously,signInWithEmailAndPassword} from 'firebase/auth'
import {addDoc,collection,connectFirestoreEmulator,doc,initializeFirestore,memoryLocalCache,persistentLocalCache,persistentMultipleTabManager,serverTimestamp,setDoc} from 'firebase/firestore'
import {getMessaging,getToken,isSupported,onMessage} from 'firebase/messaging'
const app=initializeApp({apiKey:'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',authDomain:'rafeeq-22196.firebaseapp.com',projectId:'rafeeq-22196',storageBucket:'rafeeq-22196.firebasestorage.app',messagingSenderId:'734830815787',appId:'1:734830815787:web:3f4352b81a7b3a6a40986e',measurementId:'G-J6B6YKFM8P'})
export const auth=getAuth(app)
setPersistence(auth,indexedDBLocalPersistence).catch(()=>setPersistence(auth,browserLocalPersistence).catch(()=>{}))
// Local development against the Firebase emulators (npm run dev:emulators). Never active in production builds
// unless VITE_FIREBASE_EMULATORS=1 is set explicitly at build time.
const USE_EMULATORS=import.meta.env.VITE_FIREBASE_EMULATORS==='1'
export const db=initializeFirestore(app,{localCache:USE_EMULATORS?memoryLocalCache():persistentLocalCache({tabManager:persistentMultipleTabManager()})})
if(USE_EMULATORS){
  connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true})
  connectFirestoreEmulator(db,'127.0.0.1',8085)
  window.__rfqDevSignIn=(email,password)=>signInWithEmailAndPassword(auth,email,password)
}
export const ensureAuth=async()=>{try{await auth.authStateReady?.()}catch{};return auth.currentUser||(await signInAnonymously(auth)).user}
export const log=async p=>{try{const u=await ensureAuth();await addDoc(collection(db,'events'),{p,ts:serverTimestamp(),u:u.uid})}catch{}}

let nativePushWired=false
export const registerNativePushToken=async(requestIfNeeded=false)=>{
  try{
    const cap=typeof window!=='undefined'?window.Capacitor:null
    if(!cap?.isNativePlatform?.())return{ok:false,state:'web'}
    const {PushNotifications}=await import('@capacitor/push-notifications')
    if(!PushNotifications)return{ok:false,state:'unsupported'}
    let perm=await PushNotifications.checkPermissions()
    if(perm.receive!=='granted'){
      if(!requestIfNeeded)return{ok:false,state:perm.receive||'prompt'}
      perm=await PushNotifications.requestPermissions()
    }
    if(perm.receive!=='granted')return{ok:false,state:perm.receive||'denied',msg:'الإشعارات مقفولة من إعدادات الموبايل.'}
    if(!nativePushWired){
      nativePushWired=true
      await Promise.resolve(PushNotifications.addListener('registration',async tok=>{
        try{
          if(!tok?.value)return
          const u=await ensureAuth()
          await setDoc(doc(db,'fcmTokens',u.uid),{token:tok.value,email:(u.email||'').toLowerCase(),platform:'android',device:navigator.userAgent.slice(0,120),ts:serverTimestamp()},{merge:true})
        }catch{}
      })).catch(()=>{})
    }
    // high-importance channel the server targets (android.notification.channel_id = 'rafeeq_push')
    await Promise.resolve(PushNotifications.createChannel?.({id:'rafeeq_push',name:'رسائل رفيق',description:'ردود الدعم والمجتمع والتنبيهات المهمة',importance:4,visibility:1,vibration:true,lights:true})).catch(()=>{})
    await PushNotifications.register()
    return{ok:true,state:'fcm-native',msg:'تم تفعيل إشعارات الأندرويد وربط جهازك بنجاح'}
  }catch(e){
    return{ok:false,state:'error',msg:'تعذر تسجيل إشعارات الجهاز: '+(e?.message||'حاول مرة أخرى')}
  }
}

export const enablePush=async vapidKey=>{
  const cap=typeof window!=='undefined'?window.Capacitor:null
  if(cap?.isNativePlatform?.()){
    return registerNativePushToken(true)
  }
  if(!('Notification' in window))return{ok:false,state:'unsupported',msg:'المتصفح مش بيدعم الإشعارات'}
  if(window.isSecureContext===false)return{ok:false,state:'insecure',msg:'لازم تفتح رفيق من رابط HTTPS آمن علشان المتصفح يسمح بالإشعارات.'}
  if(!('serviceWorker' in navigator))return{ok:false,state:'unsupported',msg:'خدمة الإشعارات بالخلفية غير مدعومة في المتصفح ده.'}
  if(Notification.permission==='denied')return{ok:false,state:'denied',msg:'الإشعارات مقفولة من إعدادات الموبايل أو المتصفح. افتح إعدادات الموقع واسمح بالإشعارات.'}
  const perm=Notification.permission==='granted'?'granted':await Notification.requestPermission()
  if(perm!=='granted')return{ok:false,state:perm,msg:'لو معملتش Allow مش هتوصلك تذكيرات الأدوية أو تجديد الورق.'}
  if(!vapidKey)return{ok:true,state:'permission-only',msg:'تم السماح بإشعارات المتصفح، لكن لم يتم إعداد مفتاح Push Server؛ التذكيرات المحلية تعمل فقط أثناء فتح التطبيق.'}
  try{
    if(!(await isSupported()))return{ok:true,state:'unsupported-push',msg:'تم السماح بإشعارات المتصفح، لكن الإشعارات الفورية بالخلفية غير مدعومة على هذا المتصفح. التذكيرات المحلية تعمل أثناء فتح التطبيق فقط.'}
    const reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const token=await getToken(getMessaging(app),{vapidKey,serviceWorkerRegistration:reg})
    if(token){
      const u=await ensureAuth()
      await setDoc(doc(db,'fcmTokens',u.uid),{token,email:(u.email||'').toLowerCase(),device:navigator.userAgent.slice(0,120),ts:serverTimestamp()},{merge:true})
      return{ok:true,state:'fcm',msg:'تم تفعيل الإشعارات وربط جهازك بنجاح'}
    }
    return{ok:false,state:'no-token',msg:'تم السماح بالإشعارات لكن تعذر استلام رمز الجهاز، جرب تاني.'}
  }catch(e){
    return{ok:false,state:'error',msg:'تعذر ربط الإشعارات: '+(e?.message||'تأكد من قواعد Firestore')}
  }
}
export const onForegroundPush=async cb=>{
  try{
    if(!(await isSupported()))return()=>{}
    return onMessage(getMessaging(app),payload=>cb(payload))
  }catch{return()=>{}}
}
export const syncUser=async()=>{try{const u=await ensureAuth();const ua=navigator.userAgent;const platform=/android/i.test(ua)?'android':/iphone|ipad/i.test(ua)?'ios':'desktop'
let first=localStorage.getItem('rfq_first');if(!first){first=new Date().toISOString();localStorage.setItem('rfq_first',first)}
let lastIp='';try{const r=await fetch(apiUrl('/api/ip'));if(r.ok)lastIp=(await r.json()).ip||''}catch{}
const provider=u.isAnonymous?'anonymous':((u.providerData||[])[0]?.providerId||'password')
await setDoc(doc(db,'users',u.uid),{email:(u.email||'').toLowerCase(),name:u.displayName||'',provider,device:ua.slice(0,120),platform,appVersion:APP_VERSION,appBuild:APP_BUILD,lastIp,firstSeen:first,lastSeen:serverTimestamp(),native:!!window.Capacitor?.isNativePlatform?.(),push:!window.Capacitor?.isNativePlatform?.()&&('Notification' in window)&&Notification.permission==='granted',standalone:!!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)},{merge:true})}catch{}}
