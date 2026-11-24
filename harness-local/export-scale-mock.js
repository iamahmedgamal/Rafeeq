export const auth={currentUser:{uid:'owner-local',getIdTokenResult:async()=>({authTime:new Date().toISOString()})}},db={}
let listener
export class GoogleAuthProvider{}
export async function reauthenticateWithPopup(){}
export function onAuthStateChanged(a,fn){listener=fn;queueMicrotask(()=>fn(a.currentUser));return()=>{listener=null}}
export function collection(){}export function query(){}export function orderBy(){}export function limit(){}export function documentId(){}export function startAfter(){}export async function getDocsFromServer(){return{docs:[]}}
window.__requests=[];window.__mode='large';window.__failAt=-1;window.__pending=[]
export async function adminApi(url,body){window.__requests.push(structuredClone(body));const index=body.cursor?Number(body.cursor.split(':')[1]):0;if(window.__failAt===index)return{ok:false,error:'Synthetic source failure'};if(window.__mode==='held')await new Promise(r=>window.__pending.push(r));const large=window.__mode==='large',count=large?3:1,total=large?7:3;return{ok:true,id:'synthetic-'+window.__mode,readTime:'2026-11-24T12:00:00Z',scope:{section:body.section||'original-accounts'},section:'accounts',collection:'users',records:Array.from({length:count},(_,i)=>({id:`u${index*count+i}`,path:`users/u${index*count+i}`,data:{displayName:'عضو مستقل '+index,body:large?'x'.repeat(500000):'=CMD(1)',email:large?'synthetic@example.test':'=CMD(1)'}})),cursor:index+1<total?'page:'+(index+1):null}}
window.__switch=uid=>{auth.currentUser=uid?{uid,getIdTokenResult:async()=>({authTime:new Date().toISOString()})}:null;listener?.(auth.currentUser)}
window.__rfqDevSignIn=()=>Promise.resolve()
