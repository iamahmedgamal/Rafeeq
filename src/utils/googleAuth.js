import {GoogleAuthProvider,linkWithCredential,linkWithPopup,signInWithCredential,signInWithPopup,signOut} from 'firebase/auth'
import {auth,releaseNativePushToken} from '../firebase'
import {isNative} from './reminders'
import {shouldSignInAfterLinkError,isNativeSignInUnavailable} from './authRecovery'
import {googleErrorText,googleErrorDetail,logGoogleSignInFailure,googleErrorCause} from './googleAuthMessages'

export {googleErrorText,googleErrorDetail,logGoogleSignInFailure,googleErrorCause}

// Turns a Google credential into a Firebase session. If the user is currently
// anonymous we try to LINK first, so tickets/messages made before sign-in stay theirs.
const finish=async cred=>{
  const cu=auth.currentUser
  if(cu&&cu.isAnonymous){
    try{return await linkWithCredential(cu,cred)}
    catch(e){
      // A refused link is not a failed sign-in. The account already exists, or the credential is
      // already attached to it, or this anonymous session is too old to prove it is the same person.
      // Signing in with the same credential is what the user asked for, so that is what happens next
      // instead of leaving them signed out with a message about trying again.
      if(!shouldSignInAfterLinkError(e?.code))throw e
    }
  }
  return signInWithCredential(auth,cred)
}

export async function signInWithGoogle(){
  if(isNative()){
    let r
    try{
      const {FirebaseAuthentication}=await import('@capacitor-firebase/authentication')
      r=await FirebaseAuthentication.signInWithGoogle()
    }catch(error){
      // A build without the plugin cannot sign in on Android at all, whatever the user does next.
      // Say so, instead of the generic "try again" that would send them round the same loop.
      if(isNativeSignInUnavailable(error))throw Object.assign(new Error('native-sign-in-unavailable'),{code:'auth/native-sign-in-unavailable'})
      throw error
    }
    const idToken=r?.credential?.idToken
    if(!idToken)throw Object.assign(new Error('missing-id-token'),{code:'auth/missing-id-token'})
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
