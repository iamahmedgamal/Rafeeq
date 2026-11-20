// Staff role lookup, kept separate from the admin panel so the main app bundle
// does not have to include the whole dashboard just to know whether to show it.
import {useEffect,useState} from 'react'
import {onAuthStateChanged} from 'firebase/auth'
import {doc,onSnapshot} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'

export const can=(s,p)=>s.role==='owner'||s.role==='superadmin'||!!s.perms?.[p]
export function useAuthRole(){
  const [s,set]=useState({user:null,role:null,perms:{},loading:true})
  useEffect(()=>{
    let stopRole=()=>{}
    const stopAuth=onAuthStateChanged(auth,user=>{
      stopRole()
      const base={user,role:null,perms:{},loading:false}
      const email=user?.email?.toLowerCase()
      if(!email||!user.emailVerified){set(base);return}
      if(email===OWNER_EMAIL||(OWNER_EMAILS||[]).includes(email)){set({...base,role:'owner'});return}
      set({...base,loading:true})
      stopRole=onSnapshot(doc(db,'admins',email),{includeMetadataChanges:true},snapshot=>{
        if(snapshot.metadata.fromCache)return
        const role=snapshot.data()
        set({...base,role:role?.role||null,perms:role?.perms||{}})
      },()=>set(base))
    })
    return()=>{stopAuth();stopRole()}
  },[])
  return s
}
