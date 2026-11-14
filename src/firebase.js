import {initializeApp} from 'firebase/app'
import {getAuth,signInAnonymously} from 'firebase/auth'
import {addDoc,collection,doc,initializeFirestore,persistentLocalCache,persistentMultipleTabManager,serverTimestamp,setDoc} from 'firebase/firestore'
import {getMessaging,getToken,isSupported} from 'firebase/messaging'
const app=initializeApp({apiKey:'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',authDomain:'rafeeq-22196.firebaseapp.com',projectId:'rafeeq-22196',storageBucket:'rafeeq-22196.firebasestorage.app',messagingSenderId:'734830815787',appId:'1:734830815787:web:3f4352b81a7b3a6a40986e',measurementId:'G-J6B6YKFM8P'})
export const auth=getAuth(app)
export const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})
export const ensureAuth=async()=>auth.currentUser||(await signInAnonymously(auth)).user
export const log=async p=>{try{const u=await ensureAuth();await addDoc(collection(db,'events'),{p,ts:serverTimestamp(),u:u.uid})}catch{}}
export const enablePush=async vapidKey=>{
  if(!('Notification' in window))return{ok:false,msg:'المتصفح لا يدعم الإشعارات'}
  const perm=await Notification.requestPermission()
  if(perm!=='granted')return{ok:false,msg:'لم يتم منح إذن الإشعارات'}
  if(!vapidKey)return{ok:true,msg:'تم تفعيل التذكيرات المحلية بنجاح'}
  try{
    if(!(await isSupported()))return{ok:true,msg:'تم تفعيل التذكيرات المحلية'}
    const reg=await navigator.serviceWorker.register('/firebase-messaging-sw.js')
    const token=await getToken(getMessaging(app),{vapidKey,serviceWorkerRegistration:reg})
    if(token){
      const u=await ensureAuth()
      await setDoc(doc(db,'fcmTokens',u.uid),{token,email:(u.email||'').toLowerCase(),ts:serverTimestamp()},{merge:true})
      return{ok:true,msg:'تم تفعيل إشعارات التطبيق بنجاح'}
    }
  }catch{}
  return{ok:true,msg:'تم تفعيل التذكيرات المحلية بنجاح'}
}
