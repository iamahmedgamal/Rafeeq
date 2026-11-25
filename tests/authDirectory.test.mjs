import test from 'node:test'
import assert from 'node:assert/strict'
import {createAuthDirectoryHandler} from '../server/_authDirectory.js'
const now=Date.parse('2026-11-25T10:00:00Z'),staff={ok:true,role:'owner',email:'owner@example.test'},sa={project_id:'test-project',private_key:'synthetic-signing-key'}
const bearer=claims=>'a.'+Buffer.from(JSON.stringify({aud:sa.project_id,iss:'https://securetoken.google.com/'+sa.project_id,email:staff.email,email_verified:true,auth_time:now/1000-10,firebase:{sign_in_provider:'google.com'},...claims})).toString('base64url')+'.signature'
const req=(body={},claims)=>({headers:{authorization:'Bearer '+bearer(claims)},body})
const res=()=>({code:0,body:null,headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(body){this.body=body;return this}})
const make=options=>createAuthDirectoryHandler({checkStaff:async()=>staff,serviceAccount:()=>sa,token:async()=> 'synthetic-service-token',now:()=>now,...options})
test('Auth directory owner and fresh verified Google project-bound token before service read',async()=>{
 for(const [options,claims,status] of [[{checkStaff:async()=>({...staff,role:'superadmin'})},null,403],[{}, {auth_time:now/1000-601},401],[{},{aud:'wrong'},401],[{},{firebase:{sign_in_provider:'password'}},401],[{},{email_verified:false},401],[{checkStaff:async()=>({ok:false,status:401})},null,401]]){const response=res();await make({...options,fetcher:()=>assert.fail('no source')})(req({},claims||undefined),response);assert.equal(response.code,status);assert.match(response.headers['Cache-Control'],/no-store/)}
})
test('Auth-only and anonymous accounts project minimal fields without credentials; signed continuation exact retry',async()=>{
 const calls=[];let fail=false
 const handler=make({fetcher:async(url,init)=>{calls.push([url,init]);if(fail)return new Response('',{status:503});return Response.json(url.includes('nextPageToken=')?{users:[{localId:'auth-only',email:'only@example.test',passwordHash:'secret',refreshToken:'secret'}]}:{users:[{localId:'anonymous',disabled:true,providerUserInfo:[],passwordHash:'secret'}],nextPageToken:'private-page-token'})}})
 const a=res();await handler(req(),a);assert.equal(a.code,200);assert.equal(a.body.rows[0].uid,'anonymous');assert.equal(a.body.rows[0].disabled,true);assert.doesNotMatch(JSON.stringify(a.body),/secret|private-page-token/);assert.match(calls[0][0],/maxResults=100/);assert.doesNotMatch(decodeURIComponent(calls[0][0]),/passwordHash|refreshToken/)
 fail=true;const b=res();await handler(req({cursor:a.body.cursor}),b);assert.equal(b.code,503)
 fail=false;const c=res();await handler(req({cursor:a.body.cursor}),c);assert.equal(c.code,200);assert.equal(c.body.rows[0].uid,'auth-only');assert.equal(c.body.cursor,null);assert.equal(calls[1][0],calls[2][0]);assert.equal(calls[1][1].method,'GET')
 for(const cursor of [a.body.cursor+'x','invalid']){const r=res();await handler(req({cursor}),r);assert.equal(r.code,400)}
 const other=res();await make({checkStaff:async()=>({...staff,email:'other@example.test'}),fetcher:()=>assert.fail('crossactor')})( {headers:{authorization:'Bearer '+bearer({email:'other@example.test'})},body:{cursor:a.body.cursor}},other);assert.equal(other.code,400)
 const expired=res();await make({now:()=>now+600001,fetcher:()=>assert.fail('expired')})(req({cursor:a.body.cursor},{auth_time:Math.floor((now+600001)/1000)-10}),expired);assert.equal(expired.code,400)
})
test('UID lookup missing is explicit empty and cannot return a different principal; malformed pages fail closed',async()=>{
 let payload={};const handler=make({fetcher:async(url,options)=>{assert.match(url,/accounts:lookup/);assert.deepEqual(JSON.parse(options.body),{localId:['auth-only']});return Response.json(payload)}})
 let r=res();await handler(req({uid:'auth-only'}),r);assert.equal(r.code,200);assert.deepEqual(r.body.rows,[])
 for(const value of [{users:[{localId:'other'}]},{users:'bad'},{users:[{localId:'auth-only'},{localId:'auth-only'}]},{users:[{localId:'../invalid'}]}]){payload=value;r=res();await handler(req({uid:'auth-only'}),r);assert.equal(r.code,503);assert.equal(r.body.rows,undefined)}
 for(const body of [{uid:'../bad'},{uid:3},{uid:'safe',cursor:'x'}]){r=res();await handler(req(body),r);assert.equal(r.code,400)}
})
