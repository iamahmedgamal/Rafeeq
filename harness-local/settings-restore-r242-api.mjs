import assert from 'node:assert/strict'
import {provision,users,env,doc,setDoc,read,setWriteHook,realFetch,base} from './selected-api-env.mjs'
import handler from '../api/account.js'
import {toFsDoc} from '../server/_firebaseAdmin.js'
await provision('staff');const e=await env()
const invoke=async body=>{let status=200,payload;await handler({method:'POST',headers:{authorization:'Bearer '+users.staff.token,origin:'http://localhost:8803'},body},{setHeader(){},getHeader(){},status(n){status=n;return this},json(j){payload=j;return this},end(){return this}});return{status,...payload}}
try{
 await e.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(doc(db,'admins',users.staff.email),{role:'superadmin'});await setDoc(doc(db,'settings','liveControl'),{schemaVersion:1,version:'head',cards:[],banner:{text:'Current'}});await setDoc(doc(db,'settings','liveControl','versions','old'),{value:{schemaVersion:1,cards:[],banner:{text:'Reviewed'}},publishedAt:'2026-11-24'})})
 const stale=await invoke({action:'publish_settings',kind:'liveControl',baseVersion:'head',version:'old',expectedRestoreValue:{schemaVersion:1,cards:[],banner:{text:'Not what the reviewer saw'}}});assert.equal(stale.status,409);
 let changed=false;setWriteHook(async(url,init)=>{if(!changed&&url.endsWith(':commit')&&init.body?.includes('restore_settings')){changed=true;await realFetch(base+'/settings/liveControl/versions/old',{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:toFsDoc({value:{schemaVersion:1,cards:[],banner:{text:'Concurrent replacement'}},publishedAt:'2026-11-24'})})})}})
 const r=await invoke({action:'publish_settings',kind:'liveControl',baseVersion:'head',version:'old'});setWriteHook(null);assert.equal(r.status,409);assert.equal((await read('settings/liveControl')).data.fields.version.stringValue,'head');assert.equal((await read('auditLog')).data.documents?.length||0,0)
 console.log('RESTORE_SOURCE_RACE_REFUSED_NO_HEAD_OR_AUDIT_WRITE_PASS')
}finally{setWriteHook(null);await e.cleanup()}
