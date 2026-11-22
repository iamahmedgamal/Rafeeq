const assert=require('assert/strict');const root='http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents/';
(async()=>{const j=await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'reporter@example.test',password:'synthetic-emulator-1',returnSecureToken:true})})).json();
const owner={Authorization:'Bearer owner','Content-Type':'application/json'};
const patch=async(path,status)=>{const r=await fetch(root+path+'?updateMask.fieldPaths=status',{method:'PATCH',headers:owner,body:JSON.stringify({fields:{status:{stringValue:status}}})});assert.equal(r.status,200)};
const call=async body=>{await fetch(root+'rateLimits/comm_'+j.localId,{method:'DELETE',headers:owner});const r=await fetch('http://127.0.0.1:8803/api/community',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+j.idToken},body:JSON.stringify({action:'create_comment',postId:'p1',body:'تعليق تحقق محلي',...body})});return [r.status,await r.json()]};
for(const status of ['active','hidden','hold','deleted','deleted_by_user']){await patch('communityPosts/p1',status);const r=await call({});assert.equal(r[0],status==='active'?200:400);console.log('POST STATE',status,r[0]);}
await patch('communityPosts/p1','active');
for(const status of ['active','hidden','hold','deleted','deleted_by_user']){await patch('communityPosts/p1/comments/c-active',status);const r=await call({parentCommentId:'c-active'});assert.equal(r[0],status==='active'?200:400);console.log('REPLY PARENT',status,r[0]);}
const absent=await call({parentCommentId:'not-in-this-post'});assert.equal(absent[0],404);console.log('MISSING REPLY PARENT',absent[0]);console.log('PASS 11 lifecycle cases');
})().catch(e=>{console.error(e);process.exitCode=1})
