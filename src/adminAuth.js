// Staff role lookup, kept separate from the admin panel so the main app bundle
// does not have to include the whole dashboard just to know whether to show it.
import {useEffect,useState} from 'react'
import {onAuthStateChanged} from 'firebase/auth'
import {doc,getDoc} from 'firebase/firestore'
import {auth,db} from './firebase'
import {OWNER_EMAIL,OWNER_EMAILS} from './config'

export const can=(s,p)=>s.role==='owner'||s.role==='superadmin'||!!s.perms?.[p]
export function useAuthRole(){
  const [s,set]=useState({user:null,role:null,perms:{},loading:true})
  useEffect(()=>onAuthStateChanged(auth,async u=>{
    if(!u||!u.email){set({user:u,role:null,perms:{},loading:false});return}
    const em=u.email.toLowerCase();let role=null,perms={}
    if((em===OWNER_EMAIL||(OWNER_EMAILS||[]).includes(em))&&u.emailVerified)role='owner'
    else if(u.emailVerified){try{const d=await getDoc(doc(db,'admins',em));if(d.exists()){role=d.data().role;perms=d.data().perms||{}}}catch{}}
    set({user:u,role,perms,loading:false})
  }),[])
  return s
}
