// A cached staff document never grants a role. Bound initial network/auth waits
// and ignore callbacks from a previous identity or a timed-out request.
export const STAFF_ROLE_WAIT_MS=15000
// A granted owner holds the same authority as a root address, and loses it the moment the grant row says inactive.
// The grant is watched before the staff document: an owner never needs a staff record, and a revocation has to
// reach the open session instead of waiting for the token to expire.
export function watchAuthRole({watchAuth,watchRole,isOwner,onState,watchGrant,onRevoked,setTimer=setTimeout,clearTimer=clearTimeout,timeoutMs=STAFF_ROLE_WAIT_MS}){
 let active=true,epoch=0,stopRole=()=>{},stopGrant=()=>{},grantOwner=false,timer,grantTimer
 const clear=()=>{clearTimer(timer);timer=undefined;clearTimer(grantTimer);grantTimer=undefined}
 const emit=state=>{if(active)onState(state)}
 const arm=(base,version)=>{clear();timer=setTimer(()=>{if(!active||version!==epoch)return;epoch++;stopRole();stopRole=()=>{};emit({...base,loading:false,error:'unavailable'})},timeoutMs)}
 arm({user:null,role:null,perms:{}},epoch)
 const stopAuth=watchAuth(user=>{
  if(!active)return
  const version=++epoch
  clear();stopRole();stopRole=()=>{}
  // The previous identity's grant listener goes with its staff listener. Without this the row watched for one address
  // stayed subscribed after a switch, which is a listener leak on a screen people leave open (25 Dec review).
  stopGrant();stopGrant=()=>{}
  const base={user,role:null,perms:{},loading:false,error:null},email=user?.email?.toLowerCase()
  if(!email||!user.emailVerified){emit(base);return}
  if(isOwner(email)){emit({...base,role:'owner'});return}
  const stopGrantWatch=()=>{stopGrant();stopGrant=()=>{};clearTimer(grantTimer);grantTimer=undefined}
  const watchStaff=()=>{
   emit({...base,loading:true});arm(base,version)
   stopRole=watchRole(email,snapshot=>{
    if(!active||version!==epoch||snapshot.metadata.fromCache)return
    clear();const role=snapshot.data();emit({...base,role:role?.role||null,perms:role?.perms||{}})
   },()=>{
    if(!active||version!==epoch)return
    clear();emit({...base,error:'unavailable'})
   })
  }
  if(typeof watchGrant==='function'){
   // The grant is read before the staff document, and that wait is bounded: a snapshot that only ever arrives from the
   // cache is not a grant decision, and a read that never answers used to leave the screen with no role, no loading and
   // no timer at all. When the wait runs out the staff document decides, which is never more authority than the grant
   // would have given.
   emit({...base,loading:true})
   grantTimer=setTimer(()=>{grantTimer=undefined;if(!active||version!==epoch)return;stopGrantWatch();watchStaff()},timeoutMs)
   stopGrant=watchGrant(email,snapshot=>{
    if(!active||version!==epoch)return
    if(snapshot.metadata?.fromCache)return
    clearTimer(grantTimer);grantTimer=undefined
    const granted=snapshot.data()?.active===true
    if(granted){grantOwner=true;clear();stopRole();stopRole=()=>{};emit({...base,role:'owner'});return}
    // A session that was an owner through a grant and no longer is has to leave, not linger until the token ends.
    if(grantOwner){grantOwner=false;epoch++;clear();stopRole();stopRole=()=>{};stopGrantWatch();emit({...base,role:null,error:null});if(typeof onRevoked==='function')onRevoked(email);return}
    watchStaff()
   },()=>{clearTimer(grantTimer);grantTimer=undefined;watchStaff()})
   return
  }
  watchStaff()
 },()=>{if(!active)return;epoch++;clear();stopRole();stopRole=()=>{};emit({user:null,role:null,perms:{},loading:false,error:'unavailable'})})
 return()=>{active=false;epoch++;clear();stopAuth();stopRole();stopGrant()}
}

