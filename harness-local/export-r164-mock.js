export const auth={currentUser:{uid:'owner-local',getIdTokenResult:async()=>({authTime:new Date().toISOString()})}},db={}
let listener,pending=null
export class GoogleAuthProvider{}
export async function reauthenticateWithPopup(){}
export function onAuthStateChanged(a,fn){listener=fn;queueMicrotask(()=>fn(a.currentUser));return()=>{listener=null}}
export function collection(){};export function query(){};export function orderBy(){};export function limit(){};export async function getDocsFromServer(){return{docs:[]}}
export async function adminApi(){if(window.__hold)return new Promise(r=>pending=r);return{ok:true,id:'synthetic-export',readTime:new Date().toISOString(),scope:{section:'accounts'},section:'accounts',collection:'users',records:[{id:'u1',path:'users/u1',data:{displayName:'عضو مستقل',email:'synthetic@example.test'}}],cursor:null}}
window.__switch=uid=>{auth.currentUser=uid?{uid,getIdTokenResult:async()=>({authTime:new Date().toISOString()})}:null;listener?.(auth.currentUser)}
window.__resolve=()=>{pending?.({ok:true,id:'late-private',records:[{id:'secret',path:'users/secret',data:{displayName:'late synthetic'}}],collection:'users',section:'accounts',cursor:null});pending=null}
window.__rfqDevSignIn=()=>Promise.resolve()
