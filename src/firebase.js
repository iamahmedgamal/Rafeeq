import {initializeApp} from 'firebase/app'
import {getAuth,signInAnonymously} from 'firebase/auth'
import {addDoc,collection,initializeFirestore,persistentLocalCache,persistentMultipleTabManager,serverTimestamp} from 'firebase/firestore'
const app=initializeApp({apiKey:'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',authDomain:'rafeeq-22196.firebaseapp.com',projectId:'rafeeq-22196',storageBucket:'rafeeq-22196.firebasestorage.app',messagingSenderId:'734830815787',appId:'1:734830815787:web:3f4352b81a7b3a6a40986e',measurementId:'G-J6B6YKFM8P'})
export const auth=getAuth(app)
export const db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})
export const ensureAuth=async()=>auth.currentUser||(await signInAnonymously(auth)).user
export const log=async p=>{try{const u=await ensureAuth();await addDoc(collection(db,'events'),{p,ts:serverTimestamp(),u:u.uid})}catch{}}
