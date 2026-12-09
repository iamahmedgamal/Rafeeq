import { apiUrl } from './utils/apiBase'
import { HEALTH_FEATURES } from './utils/features.js'
import {installedAppVersion} from './utils/updater'
import {eventDocId,eventMeta} from './utils/eventMeta.js'
import {initializeApp} from 'firebase/app'
import {browserLocalPersistence,connectAuthEmulator,getAuth,indexedDBLocalPersistence,setPersistence,signInAnonymously,signInWithEmailAndPassword} from 'firebase/auth'
import {addDoc,collection,connectFirestoreEmulator,deleteDoc,doc,initializeFirestore,memoryLocalCache,persistentLocalCache,persistentMultipleTabManager,runTransaction,serverTimestamp,setDoc} from 'firebase/firestore'
import { readDocumentNow } from './utils/confirmedWrite'
// firebase/messaging loads only when push is used, so the landing page and first open skip it.
const loadMessaging=()=>import('firebase/messaging')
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
// Every row says which environment, which platform and which browser wrote it, so a count can be read for what it is.
// The fields are additive: rows written before this carry only p, ts and u and still read.
// One row per account per event: the document id is fixed by the event, so a second write of the same event collides
// with the first instead of raising a counter (firestore.rules accepts no other id). That is what makes the installs
// number a number of accounts rather than a number of writes.
export const log=async p=>{try{const u=await ensureAuth();if(u.isAnonymous)return;const id=eventDocId(u.uid,p);if(!id)return;const meta=eventMeta({storage:globalThis.localStorage,native:Boolean(globalThis.Capacitor?.isNativePlatform?.()),userAgent:globalThis.navigator?.userAgent});const row={p,ts:serverTimestamp(),u:u.uid,...meta};if(p!=='install')row.v=p.slice('landing_download:'.length);await setDoc(doc(db,'events',id),row)}catch{}}

let nativePushListeners
let pendingNativeRegistration
let nativeBinding
let nativeRegistrationAllowed = true

// The native register() promise only starts token retrieval. Confirm the FCM event and the Firestore write.
export const registerNativePushToken=async(requestIfNeeded=false)=>{
  try {
    const cap=typeof window!=='undefined'?window.Capacitor:null
    if(!cap?.isNativePlatform?.())return {ok:false,state:'web'}
    if(!nativeRegistrationAllowed)return {ok:false,state:'signing-out'}
    const {PushNotifications}=await import('@capacitor/push-notifications')
    let permission=await PushNotifications.checkPermissions()
    if(permission.receive!=='granted'){
      if(!requestIfNeeded)return {ok:false,state:permission.receive||'prompt'}
      permission=await PushNotifications.requestPermissions()
    }
    if(permission.receive!=='granted')return {ok:false,state:'denied',msg:'الإشعارات مقفولة من إعدادات الموبايل.'}
    const user=await ensureAuth()
    if(!nativeRegistrationAllowed||auth.currentUser?.uid!==user.uid)return {ok:false,state:'session-changed'}
    nativePushListeners ||= Promise.all([
      PushNotifications.addListener('registration',async event=>{
        const request=pendingNativeRegistration
        const current=auth.currentUser
        const uid=request?.uid||nativeBinding?.uid
        if(!event?.value||!uid||current?.uid!==uid||!nativeRegistrationAllowed)return
        try {
          await setDoc(doc(db,'fcmTokens',uid),{token:event.value,email:(current.email||'').toLowerCase(),platform:'android',device:navigator.userAgent.slice(0,120),ts:serverTimestamp()},{merge:true})
          // new-version notices: topic subscription happens only here, after a granted registration
          try{const{subscribeUpdatesTopic}=await import('./utils/nativeSystem.js');await subscribeUpdatesTopic()}catch{}
          if(auth.currentUser?.uid===uid&&nativeRegistrationAllowed){
            nativeBinding={uid,token:event.value}
            request?.finish({ok:true,state:'fcm-native',msg:'تم تفعيل إشعارات الأندرويد وربط جهازك بنجاح'})
          }
        } catch { request?.finish({ok:false,state:'error',msg:'الجهاز ما اتربطش بإشعارات رفيق. اتأكد من الاتصال.'}) }
      }),
      PushNotifications.addListener('registrationError',()=>pendingNativeRegistration?.finish({ok:false,state:'error',msg:'تعذر استلام رمز الإشعارات.'}))
    ]).catch(error=>{nativePushListeners=null;throw error})
    await nativePushListeners
    await PushNotifications.createChannel({id:'rafeeq_push',name:'رسائل رفيق',description:'ردود الدعم والمجتمع والتنبيهات المهمة',importance:4,visibility:1,vibration:true,lights:true}).catch(()=>{})
    await PushNotifications.createChannel({id:'rafeeq_updates',name:'تحديثات رفيق',description:'تنبيه عند نزول نسخة جديدة من التطبيق',importance:3,visibility:1,vibration:false,lights:false}).catch(()=>{})
    if(!nativeRegistrationAllowed||auth.currentUser?.uid!==user.uid)return {ok:false,state:'session-changed'}
    if(pendingNativeRegistration?.uid===user.uid)return pendingNativeRegistration.promise
    pendingNativeRegistration?.finish({ok:false,state:'session-changed'})
    const request={uid:user.uid}
    request.promise=new Promise(resolve=>{
      const timeout=setTimeout(()=>request.finish({ok:false,state:'timeout',msg:'تأكيد ربط الإشعارات اتأخر. جرّب تاني مع اتصال ثابت.'}),10000)
      request.finish=result=>{
        clearTimeout(timeout)
        if(pendingNativeRegistration===request)pendingNativeRegistration=null
        resolve(result)
      }
    })
    pendingNativeRegistration=request
    Promise.resolve(PushNotifications.register()).catch(()=>request.finish({ok:false,state:'error',msg:'تعذر بدء تسجيل الإشعارات.'}))
    return request.promise
  } catch {
    return {ok:false,state:'error',msg:'تعذر تسجيل إشعارات الجهاز. حاول تاني.'}
  }
}

// The off switch has to reach the server, not just this device's settings. A token left in
// fcmTokens is still a device the sender can page, so switching notifications off removes it and
// switching them back on registers it again. Deleting by uid, not by the in-memory binding, so it
// works in a later session where this process never saw the registration.
export async function disablePushToken() {
  nativeRegistrationAllowed = false
  pendingNativeRegistration?.finish({ ok: false, state: 'session-changed' })
  try {
    const user = await ensureAuth()
    if (user && !user.isAnonymous) await deleteDoc(doc(db, 'fcmTokens', user.uid)).catch(() => {})
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    if (cap?.isNativePlatform?.()) {
      const { PushNotifications } = await import('@capacitor/push-notifications')
      await PushNotifications.unregister().catch(() => {})
      await PushNotifications.removeAllDeliveredNotifications().catch(() => {})
    }
  } catch { /* the switch must not fail loudly: the local preference is already saved */ }
  finally { nativeRegistrationAllowed = true }
}

export async function releaseNativePushToken(signOut) {
  nativeRegistrationAllowed=false
  pendingNativeRegistration?.finish({ok:false,state:'session-changed'})
  try {
    const {PushNotifications}=await import('@capacitor/push-notifications')
    const binding=nativeBinding
    nativeBinding=null
    if(binding&&auth.currentUser?.uid===binding.uid){
      const ref=doc(db,'fcmTokens',binding.uid)
      await Promise.race([runTransaction(db,async tx=>{
        const row=await tx.get(ref)
        if(row.data()?.token===binding.token)tx.delete(ref)
      }).catch(()=>{}), new Promise(resolve=>setTimeout(resolve,2000))])
    }
    await PushNotifications.unregister().catch(()=>{})
    await PushNotifications.removeAllDeliveredNotifications().catch(()=>{})
  } catch { /* native cleanup should not prevent leaving the account */ }
  try { await signOut() } finally { nativeRegistrationAllowed=true }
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
  if(perm!=='granted')return{ok:false,state:perm,msg:HEALTH_FEATURES?'لو معملتش Allow مش هتوصلك تذكيرات الأدوية أو تجديد الورق.':'لو معملتش Allow مش هتوصلك تنبيهات تجديد الورق.'}
  if(!vapidKey)return{ok:true,state:'permission-only',msg:'تم السماح بإشعارات المتصفح، لكن لم يتم إعداد مفتاح Push Server؛ التذكيرات المحلية تعمل فقط أثناء فتح التطبيق.'}
  try{
    const {getMessaging,getToken,isSupported}=await loadMessaging()
    if(!(await isSupported()))return{ok:true,state:'unsupported-push',msg:'تم السماح بإشعارات المتصفح، لكن الإشعارات الفورية بالخلفية غير مدعومة على هذا المتصفح. التذكيرات المحلية تعمل أثناء فتح التطبيق فقط.'}
    const reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const token=await getToken(getMessaging(app),{vapidKey,serviceWorkerRegistration:reg})
    if(token){
      const u=await ensureAuth()
      const tokenRef=doc(db,'fcmTokens',u.uid)
      await setDoc(tokenRef,{token,email:(u.email||'').toLowerCase(),device:navigator.userAgent.slice(0,120),ts:serverTimestamp()},{merge:true})
      // A resolved setDoc is a queued write (this file opens Firestore with persistentLocalCache), so the
      // device is only called linked once the server's own copy holds this token. Otherwise he is told
      // notifications are on while no push can ever reach the phone.
      const linked=await readDocumentNow(tokenRef)
      if(linked?.token!==token)return{ok:false,state:'not-linked',msg:'الإشعارات اتفعّلت على الموبايل، لكن ربط الجهاز بالسيرفر ما اتأكدش. جرّب تاني.'}
      return{ok:true,state:'fcm',msg:'تم تفعيل الإشعارات وربط جهازك بنجاح'}
    }
    return{ok:false,state:'no-token',msg:'تم السماح بالإشعارات لكن تعذر استلام رمز الجهاز، جرب تاني.'}
  }catch(e){
    return{ok:false,state:'error',msg:'تعذر ربط الإشعارات: '+(e?.message||'تأكد من قواعد Firestore')}
  }
}
export const onForegroundPush=async cb=>{
  try{
    const {getMessaging,isSupported,onMessage}=await loadMessaging()
    if(!(await isSupported()))return()=>{}
    return onMessage(getMessaging(app),payload=>cb(payload))
  }catch{return()=>{}}
}
export const syncUser=async()=>{try{const u=await ensureAuth();const ua=navigator.userAgent;const platform=/android/i.test(ua)?'android':/iphone|ipad/i.test(ua)?'ios':'desktop'
let first=localStorage.getItem('rfq_first');if(!first){first=new Date().toISOString();localStorage.setItem('rfq_first',first)}
let lastIp='';try{const r=await fetch(apiUrl('/api/ip'));if(r.ok)lastIp=(await r.json()).ip||''}catch{}
const provider=u.isAnonymous?'anonymous':((u.providerData||[])[0]?.providerId||'password')
const installedApp=await installedAppVersion()
await setDoc(doc(db,'users',u.uid),{email:(u.email||'').toLowerCase(),name:u.displayName||'',provider,device:ua.slice(0,120),platform,appVersion:installedApp.version,appBuild:installedApp.build,lastIp,firstSeen:first,lastSeen:serverTimestamp(),native:!!window.Capacitor?.isNativePlatform?.(),push:!window.Capacitor?.isNativePlatform?.()&&('Notification' in window)&&Notification.permission==='granted',standalone:!!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)},{merge:true})}catch{}}
