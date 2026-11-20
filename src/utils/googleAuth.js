import {GoogleAuthProvider,linkWithCredential,linkWithPopup,signInWithCredential,signInWithPopup,signOut} from 'firebase/auth'
import {auth,releaseNativePushToken} from '../firebase'
import {isNative} from './reminders'

// Turns a Google credential into a Firebase session. If the user is currently
// anonymous we try to LINK first, so tickets/messages made before sign-in stay theirs.
const finish=async cred=>{
  const cu=auth.currentUser
  if(cu&&cu.isAnonymous){
    try{return await linkWithCredential(cu,cred)}
    catch(e){if(e?.code!=='auth/credential-already-in-use'&&e?.code!=='auth/email-already-in-use')throw e}
  }
  return signInWithCredential(auth,cred)
}

export const googleErrorText=e=>{
  const m=String(e?.code||'')+' '+String(e?.message||'')
  if(/cancel|closed-by-user|popup-closed/i.test(m))return ''
  if(/network/i.test(m))return 'مفيش اتصال بالإنترنت، جرّب تاني.'
  if(/12500|10:|developer|DEVELOPER_ERROR|sha/i.test(m))return 'إعداد الدخول بجوجل في التطبيق لسه ناقص (SHA-1 أو ملف google-services.json). راجع ملف README_GOOGLE_SIGNIN.md.'
  return 'تعذر تسجيل الدخول بجوجل. حاول مرة أخرى.'
}

export async function signInWithGoogle(){
  if(isNative()){
    const {FirebaseAuthentication}=await import('@capacitor-firebase/authentication')
    const r=await FirebaseAuthentication.signInWithGoogle()
    const idToken=r?.credential?.idToken
    if(!idToken)throw new Error('missing-id-token')
    return finish(GoogleAuthProvider.credential(idToken,r?.credential?.accessToken||undefined))
  }
  const provider=new GoogleAuthProvider()
  if(!auth.currentUser?.isAnonymous)return signInWithPopup(auth,provider)
  try{
    return await linkWithPopup(auth.currentUser,provider)
  }catch(error){
    const existing=error?.code==='auth/credential-already-in-use'||error?.code==='auth/email-already-in-use'
    const credential=existing?GoogleAuthProvider.credentialFromError(error):null
    if(!credential)throw error
    return signInWithCredential(auth,credential)
  }
}

export async function signOutEverywhere(){
  if(!isNative())return signOut(auth)
  await releaseNativePushToken(async()=>{
    try{const {FirebaseAuthentication}=await import('@capacitor-firebase/authentication');await FirebaseAuthentication.signOut()}catch{}
    await signOut(auth)
  })
}
