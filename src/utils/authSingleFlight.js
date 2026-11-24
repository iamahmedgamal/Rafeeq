// Share concurrent initial anonymous sign-ins. This does not diagnose transport failures.
export function createAuthSingleFlight(auth,signIn){
 let pending=null
 return ()=>{
  if(auth.currentUser)return Promise.resolve(auth.currentUser)
  if(!pending)pending=(async()=>{try{await auth.authStateReady?.()}catch{};return auth.currentUser||(await signIn()).user})().finally(()=>{pending=null})
  return pending
 }
}
