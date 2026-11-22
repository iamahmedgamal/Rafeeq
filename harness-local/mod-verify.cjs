const root='http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents/';
const sign=async email=>(await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})})).json()).idToken;
(async()=>{
const a=await sign('staff2@example.test'),l=await sign('limited@example.test'),u=await sign('reporter@example.test');
for(const [label,token]of [['admin',a],['limited',l],['ordinary',u]]){
 const r=await fetch(root+'communityPosts/p1/comments/c-deleted',{headers:{Authorization:'Bearer '+token}});console.log('deleted-comment-read',label,r.status);
}
const denied=await fetch('http://127.0.0.1:8803/api/community',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+l},body:JSON.stringify({action:'admin_moderate',targetType:'post',postId:'p1',status:'active'})});console.log('restricted-moderation',denied.status,await denied.text());
for(const p of ['communityPosts/p1','communityReports/r1']){const j=await(await fetch(root+p,{headers:{Authorization:'Bearer owner'}})).json();console.log('FINAL',p,JSON.stringify(j.fields.status))}
})()
