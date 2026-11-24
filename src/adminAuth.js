// Staff role lookup, kept separate from the admin panel so the main app bundle
// does not have to include the whole dashboard just to know whether to show it.
import {useEffect,useState} from 'react'
import {onAuthStateChanged} from 'firebase/auth'
import {doc,onSnapshot} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'
import {watchAuthRole} from './admin/authRoleSource'

export const can=(s,p)=>s.role==='owner'||s.role==='superadmin'||!!s.perms?.[p]
export function useAuthRole(){
  const [s,set]=useState({user:null,role:null,perms:{},loading:true,error:null})
  const [attempt,setAttempt]=useState(0)
  const retry=()=>{set({user:null,role:null,perms:{},loading:true,error:null});setAttempt(value=>value+1)}
  useEffect(()=>watchAuthRole({
    watchAuth:(next,error)=>onAuthStateChanged(auth,next,error),
    watchRole:(email,next,error)=>onSnapshot(doc(db,'admins',email),{includeMetadataChanges:true},next,error),
    isOwner:email=>email===OWNER_EMAIL||(OWNER_EMAILS||[]).includes(email),
    onState:set
  }),[attempt])
  return {...s,retry}
}
