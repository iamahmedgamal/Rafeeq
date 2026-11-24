import fs from 'node:fs'
import {createRequire} from 'node:module'
import {generateKeyPairSync} from 'node:crypto'
const require=createRequire(import.meta.url)
export const {initializeTestEnvironment}=require('/downloads/rafeeq-webdash-batch/node_modules/@firebase/rules-unit-testing')
export const {doc,setDoc}=require('/downloads/rafeeq-webdash-batch/node_modules/firebase/firestore')
export const project='rafeeq-22196',root='/downloads/rafeeq-webdash-batch',base=`http://127.0.0.1:8085/v1/projects/${project}/databases/(default)/documents`,realFetch=globalThis.fetch
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
process.env.FIREBASE_SERVICE_ACCOUNT=JSON.stringify({project_id:project,client_email:'local@test.invalid',private_key:privateKey.export({type:'pkcs8',format:'pem'})});process.env.FIREBASE_WEB_API_KEY='demo'
let hook=null
export const setWriteHook=fn=>{hook=fn}
globalThis.fetch=async(url,init={})=>{
 const u=String(url)
 if(u.startsWith('https://oauth2.googleapis.com/token'))return Response.json({access_token:'owner',expires_in:3600})
 if(u.startsWith('https://identitytoolkit.googleapis.com/'))return realFetch(u.replace('https://identitytoolkit.googleapis.com','http://127.0.0.1:9099/identitytoolkit.googleapis.com'),init)
 if(u.startsWith('https://firestore.googleapis.com/')){
  if(hook){const result=await hook(u,init);if(result instanceof Response)return result;if(result)init=result}
  return realFetch(u.replace('https://firestore.googleapis.com','http://127.0.0.1:8085'),init)
 }
 if(u.startsWith('http://127.0.0.1:'))return realFetch(url,init)
 throw Error('External request blocked')
}
export const users={}
export async function provision(label,verified=true){const email=label+'@example.test',opts={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})};const j=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo',opts)).json();if(!j.localId)throw Error('Local auth fixture failed')
 if(verified)await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts:update',{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({localId:j.localId,emailVerified:true})})
 const signed=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',opts)).json()
 return users[label]={uid:j.localId,email,token:signed.idToken}}
const {default:handler}=await import(root+'/api/community.js')
export async function invoke(who,body){let status=200,result;const req={method:'POST',headers:{authorization:'Bearer '+users[who].token,origin:'http://localhost:8803'},body};const res={setHeader(){},getHeader(){},status(code){status=code;return this},json(body){result=body;return this},end(){return this}};await handler(req,res);return{status,...result}}
export async function read(path,token='owner'){const r=await fetch(base+'/'+path,{headers:{Authorization:'Bearer '+token}});return{status:r.status,data:await r.json()}}
export const env=()=>initializeTestEnvironment({projectId:project,firestore:{host:'127.0.0.1',port:8085,rules:fs.readFileSync(root+'/firestore.rules','utf8')}})
