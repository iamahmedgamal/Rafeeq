export const auth={currentUser:{uid:'local-staff',email:'staff@example.test'}},db={};window.__rfqDevSignIn=()=>Promise.resolve();window.__commits=[];window.__mode='ready';let n=0
export const collection=(db,name)=>({name});export const doc=(...args)=>args.length===1?{id:'synthetic-'+(++n)}:{id:args.at(-1),collection:args.at(-2)}
export const query=(ref)=>ref;export const limit=()=>{};export const orderBy=()=>{};export const serverTimestamp=()=>({synthetic:true})
export async function getDocsFromServer(ref){return{docs:ref.name==='messages'?window.__commits.flat().filter(x=>x.ref.collection==='messages').map(x=>({id:x.ref.id,data:()=>x.value})):[]}}
export const writeBatch=()=>{const writes=[];return{set(ref,value){writes.push({ref,value})},async commit(){if(window.__mode==='fail')throw Error('Synthetic transport failure');window.__commits.push(writes)}}}
export async function adminApi(){return{ok:false,error:'Synthetic push unavailable'}}
