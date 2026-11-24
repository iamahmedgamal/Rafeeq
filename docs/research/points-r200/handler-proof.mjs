import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
const nativeFetch=globalThis.fetch,local='http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents'
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:'rafeeq-22196',client_email:'fixture@example.test',private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})});process.env.FIREBASE_WEB_API_KEY='demo'
let collide=false,race=false,lastWrites=[]
const {toFsDoc,fromFsDoc}=await import('/downloads/rafeeq-post311/server/_firebaseAdmin.js')
const put=async(path,data)=>{const r=await nativeFetch(local+'/'+path,{method:'PATCH',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({fields:toFsDoc(data)})});assert.ok(r.ok,await r.text())}
const get=async path=>{const r=await nativeFetch(local+'/'+path,{headers:{Authorization:'Bearer owner'}});return r.status===404?null:fromFsDoc(await r.json())}
globalThis.fetch=async(url,init={})=>{const u=String(url)
 if(u.startsWith('https://oauth2.googleapis.com/'))return Response.json({access_token:'owner',expires_in:3600})
 if(u.startsWith('https://identitytoolkit.googleapis.com/'))return Response.json({users:[{localId:'staff',email:'staff@example.test',emailVerified:true,providerUserInfo:[{providerId:'google.com'}]}]})
 if(u.startsWith('https://firestore.googleapis.com/')){
  if(u.endsWith(':commit')){const body=JSON.parse(init.body);lastWrites=body.writes;if(collide){body.writes.find(w=>w.update?.name.includes('/pointsLedger/')).update.name='projects/rafeeq-22196/databases/(default)/documents/pointsLedger/existing';init={...init,body:JSON.stringify(body)}}if(race){race=false;await put('communityProfiles/member',{points:99,displayName:'Member',username:'member_t',sentinel:'retain'})}}
  return nativeFetch(u.replace('https://firestore.googleapis.com/v1/projects/rafeeq-22196/databases/(default)/documents',local),{...init,headers:{...init.headers,Authorization:'Bearer owner'}})
 }
 throw Error('External network refused')
}
const {default:handler}=await import('/downloads/rafeeq-post311/api/community.js')
await put('admins/staff@example.test',{role:'superadmin',perms:{users:true,community:true}})
await put('communityProfiles/staff',{displayName:'Staff',username:'staff_t',points:0})
await put('communityProfiles/member',{displayName:'Member',username:'member_t',points:20,sentinel:'retain'})
await put('pointsLedger/existing',{sentinel:'occupied'})
const call=async points=>{let status=200,body;const res={setHeader(){},status(v){status=v;return this},json(v){body=v;return this},end(){}};await handler({method:'POST',headers:{authorization:'Bearer synthetic-token'},body:{action:'admin_update_user',targetUid:'member',points,pointsReason:'Synthetic correction'}},res);return{status,body}}
collide=true;let out=await call(13);assert.equal(out.status,409);assert.equal((await get('communityProfiles/member')).points,20)
collide=false;race=true;out=await call(13);assert.equal(out.status,409);assert.equal((await get('communityProfiles/member')).points,99)
out=await call(92);assert.equal(out.status,200);assert.equal((await get('communityProfiles/member')).points,92);assert.equal((await get('communityProfiles/member')).sentinel,'retain');const ledgerWrite=lastWrites.find(w=>w.update?.name.includes('/pointsLedger/'));assert.ok(ledgerWrite);const ledger=await get(ledgerWrite.update.name.split('/documents/')[1]);assert.equal(ledger.delta,-7);assert.equal(ledger.reason,'Synthetic correction');assert.equal(ledger.actor,'staff@example.test');assert.equal(await get('pointsBalances/member'),null)
out=await call(92);assert.equal(out.status,200);assert.ok(!lastWrites.some(w=>w.update?.name.includes('/pointsLedger/')))
console.log(JSON.stringify({actualHandler:true,syntheticAuthBoundary:true,realFirestoreEmulator:true,ledgerCollisionRollsBackProfile:true,concurrentChangeRejected:true,pairedSuccess:true,noOpNoLedger:true,legacyStoreUnitsNotConverted:true}))
