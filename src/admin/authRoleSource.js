// A cached staff document never grants a role. Bound initial network/auth waits
// and ignore callbacks from a previous identity or a timed-out request.
export const STAFF_ROLE_WAIT_MS=15000
export function watchAuthRole({watchAuth,watchRole,isOwner,onState,setTimer=setTimeout,clearTimer=clearTimeout,timeoutMs=STAFF_ROLE_WAIT_MS}){
 let active=true,epoch=0,stopRole=()=>{},timer
 const clear=()=>{clearTimer(timer);timer=undefined}
 const emit=state=>{if(active)onState(state)}
 const arm=(base,version)=>{clear();timer=setTimer(()=>{if(!active||version!==epoch)return;epoch++;stopRole();stopRole=()=>{};emit({...base,loading:false,error:'unavailable'})},timeoutMs)}
 arm({user:null,role:null,perms:{}},epoch)
 const stopAuth=watchAuth(user=>{
  if(!active)return
  const version=++epoch
  clear();stopRole();stopRole=()=>{}
  const base={user,role:null,perms:{},loading:false,error:null},email=user?.email?.toLowerCase()
  if(!email||!user.emailVerified){emit(base);return}
  if(isOwner(email)){emit({...base,role:'owner'});return}
  emit({...base,loading:true});arm(base,version)
  stopRole=watchRole(email,snapshot=>{
   if(!active||version!==epoch||snapshot.metadata.fromCache)return
   clear();const role=snapshot.data();emit({...base,role:role?.role||null,perms:role?.perms||{}})
  },()=>{
   if(!active||version!==epoch)return
   clear();emit({...base,error:'unavailable'})
  })
 },()=>{if(!active)return;epoch++;clear();stopRole();stopRole=()=>{};emit({user:null,role:null,perms:{},loading:false,error:'unavailable'})})
 return()=>{active=false;epoch++;clear();stopAuth();stopRole()}
}
