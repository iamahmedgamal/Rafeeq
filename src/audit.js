import {addDoc,collection,serverTimestamp} from 'firebase/firestore'
import {auth,db} from './firebase'
export const audit=(action,detail='')=>addDoc(collection(db,'auditLog'),{by:auth.currentUser?.email||'',action,detail:String(detail).slice(0,300),ts:serverTimestamp()}).catch(()=>{})
