// Isolated read plan. No Firebase SDK, listeners, auth refresh, retries, or writes.
export const REPORT_COLLECTIONS=Object.freeze(['tickets','communityReports','userReports'])
const fields={tickets:['text','kind','status','lastBy','ts','updatedAt','serviceId','serviceName'],communityReports:['targetType','postId','commentId','reason','note','preview','status','ts','createdAt','resolvedAt'],userReports:['postId','commentId','reason','status','createdAt']}
export async function readReportSweep({request,project,checkpoints={},maxRequests=6,maxResults=150,pageSize=25,pagesPerCollection=2}){
 if(typeof request!=='function'||!/^rafeeq-22196$/.test(project)||!Number.isInteger(maxRequests)||maxRequests<1||maxRequests>6||maxResults<1||maxResults>150||!Number.isInteger(maxResults)||pageSize<1||pageSize>25||!Number.isInteger(pageSize)||pagesPerCollection<1||pagesPerCollection>2||!Number.isInteger(pagesPerCollection))throw Error('Invalid bounded read plan')
 const out={requests:0,results:0,readOnly:true,listenerFree:true,complete:false,collections:{},stop:null,billingCapVerified:false}
 for(const collection of REPORT_COLLECTIONS){
  if(checkpoints[collection]?.cursor!==undefined&&checkpoints[collection]?.cursor!==null&&typeof checkpoints[collection].cursor!=='string')throw Error('Invalid cursor type')
  const prior=checkpoints[collection]?.cursor||null
  if(prior&&(!prior.startsWith(`projects/${project}/databases/(default)/documents/${collection}/`)||prior.split('/').length!==7))throw Error('Invalid collection cursor')
  const state={rows:[],cursor:prior,reachedEnd:false,coverage:'partial ID sweep, not a change feed'};out.collections[collection]=state
  for(let page=0;page<pagesPerCollection;page++){
   if(out.requests>=maxRequests||out.results>=maxResults){out.stop='hard-cap';return out}
   const cap=Math.min(pageSize,maxResults-out.results),structuredQuery={from:[{collectionId:collection}],select:{fields:fields[collection].map(fieldPath=>({fieldPath}))},orderBy:[{field:{fieldPath:'__name__'},direction:'ASCENDING'}],limit:cap,...(state.cursor?{startAt:{values:[{referenceValue:state.cursor}],before:false}}:{})}
   out.requests++
   let response
   try{response=await request({url:`https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents:runQuery`,method:'POST',body:{structuredQuery},retry:0,collection})}catch{out.stop='transport-error';return out}
   if(response.status!==200){out.stop=response.status===429?'quota':`http-${response.status}`;return out}
   if(!Array.isArray(response.body)){out.stop='malformed-response';return out}
   if(response.body.some(x=>x.error||x.skippedResults)){out.stop='incomplete-server-response';return out}
   const documents=response.body.filter(x=>x.document).map(x=>x.document)
   if(documents.length>cap){out.stop='server-exceeded-result-cap';return out}
   let previous=state.cursor
   for(const document of documents){const prefix=`projects/${project}/databases/(default)/documents/${collection}/`;if(typeof document.name!=='string'||!document.name.startsWith(prefix)||document.name.split('/').length!==7||(previous&&document.name<=previous)){out.stop='invalid-order-or-identity';return out}previous=document.name}
   state.rows.push(...documents);out.results+=documents.length
   if(documents.length)state.cursor=documents.at(-1).name
   if(documents.length<cap){state.reachedEnd=true;break}
  }
 }
 out.complete=REPORT_COLLECTIONS.every(x=>!checkpoints[x]?.cursor&&out.collections[x]?.reachedEnd)
 out.sweepEnded=REPORT_COLLECTIONS.every(x=>out.collections[x]?.reachedEnd)
 out.caveat='ID pages include undated rows but are not a consistent snapshot. Insertions behind cursors, prior-row edits and deletions require another full sweep. Complete means this bounded run reached each end from the beginning, not no outstanding reports.'
 return out
}
