const root='http://127.0.0.1:8085/v1/projects/rafeeq-22196/databases/(default)/documents/';
const sign=async email=>(await(await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'synthetic-emulator-1',returnSecureToken:true})})).json()).idToken;
(async()=>{const u=await sign('reporter@example.test'),a=await sign('staff2@example.test');
const call=async body=>{const r=await fetch('http://127.0.0.1:8803/api/community',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+u},body:JSON.stringify(body)});return [r.status,await r.json()]};
for(const args of [{targetType:'post',postId:'pself'},{targetType:'comment',postId:'p1',commentId:'c-active'}]){
 console.log('SELFDELETE',args,await call({action:'delete_item',...args}));
 const p=args.targetType==='post'?'communityPosts/pself':'communityPosts/p1/comments/c-active';
 for(const [name,t]of [['admin',a],['ordinary',u]]){const r=await fetch(root+p,{headers:{Authorization:'Bearer '+t}});const j=await r.json();console.log('READ',name,r.status,j.fields?{status:j.fields.status,body:j.fields.body,deletedByUser:j.fields.deletedByUser}:j.error?.status)}
}
console.log('COMMENT_ON_SELFDELETED',await call({action:'create_comment',postId:'pself',body:'تعليق ما بعد حذف المنشور'}));
})()
