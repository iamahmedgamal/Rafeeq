import {addDoc,collection,doc,getDocFromServer,serverTimestamp} from 'firebase/firestore'
import {auth,db} from './firebase'
// A write that resolved is not a row the server has: Firestore here is local-first, so addDoc answers as soon as the
// line is queued on this device, and a queue a reinstall or a rules rejection drops takes the only record that the
// action happened with it. So the line is read back from the server, the read is tried twice (a commit that is merely
// slow is not a lost row), and the answer is returned instead of swallowed.
//
// It never rejects. Most callers do not await it, and a rejected promise there would be an unhandled rejection rather
// than a report; a caller that does await it gets true or false and can say which. The line is not rewritten after a
// failed read: a second addDoc on a row that may already exist would count one action twice in the audit trail.
export const audit=async(action,detail='')=>{
  const payload={by:auth.currentUser?.email||'',action,detail:String(detail).slice(0,300),ts:serverTimestamp()}
  const confirm=async ref=>{
    try{
      const snap=await getDocFromServer(doc(db,'auditLog',ref.id))
      return typeof snap?.exists==='function'?snap.exists():Boolean(snap)
    }catch{return false}
  }
  try{
    const ref=await addDoc(collection(db,'auditLog'),payload)
    if(await confirm(ref))return true
    return await confirm(ref)
  }catch{return false}
}
