import test from 'node:test'
import assert from 'node:assert/strict'
import {isPublicV4,resolvePublicPage,fetchPublicPage,PUBLIC_PAGE_MAX_BYTES} from '../server/_publicPage.js'
const publicResolver=async()=>['93.184.216.34']
test('public-page reader rejects local, private, metadata, reserved, mapped and unsafe addresses',async()=>{
 for(const ip of ['0.0.0.0','10.0.0.1','100.64.0.1','127.0.0.1','169.254.169.254','172.16.0.1','192.168.1.1','192.0.2.1','198.18.0.1','224.0.0.1','255.255.255.255','::1','::ffff:127.0.0.1'])assert.equal(isPublicV4(ip),false)
 assert.equal(isPublicV4('93.184.216.34'),true)
 for(const address of ['http://127.1/','http://2130706433/','http://0x7f000001/','http://[::1]/','http://localhost/','http://x.local/','https://user:pass@public.example/','ftp://public.example/','https://public.example:8080/','https://public.example/#fragment'])await assert.rejects(resolvePublicPage(address,publicResolver))
 await assert.rejects(resolvePublicPage('https://mixed.example/',async()=>['93.184.216.34','10.0.0.1']))
})
test('each redirect resolves and pins its own public address, never invoking the reader for a private redirect',async()=>{
 const calls=[],reader=async target=>{calls.push(target);return calls.length===1?{status:302,location:'http://169.254.169.254/'}:{status:200,text:'Unexpected'}}
 await assert.rejects(fetchPublicPage('http://source.example/',{resolver:publicResolver,reader}));assert.equal(calls.length,1);assert.equal(calls[0].address,'93.184.216.34')
 const good=[];const result=await fetchPublicPage('https://source.example/',{resolver:publicResolver,reader:async target=>{good.push(target.url.href);return good.length===1?{status:302,location:'/next'}:{status:200,text:'Fictional page'}}});assert.deepEqual(good,['https://source.example/','https://source.example/next']);assert.equal(result.url,good[1])
})
test('redirect loops, downgrade, oversized response and stalled DNS are bounded',async()=>{
 await assert.rejects(fetchPublicPage('https://source.example/',{resolver:publicResolver,reader:async()=>({status:302,location:'http://source.example/'})}))
 let calls=0;await assert.rejects(fetchPublicPage('https://source.example/',{resolver:publicResolver,reader:async()=>{calls++;return{status:302,location:'/loop'}}}));assert.equal(calls,3)
 await assert.rejects(fetchPublicPage('https://source.example/',{resolver:publicResolver,reader:async()=>({status:200,text:'x'.repeat(PUBLIC_PAGE_MAX_BYTES+1)})}))
 await assert.rejects(fetchPublicPage('https://source.example/',{resolver:()=>new Promise(()=>{}),timeoutMs:10}))
})
import {EventEmitter} from 'node:events'
import {readPinnedPage} from '../server/_publicPage.js'
function requestFixture({status=200,headers={'content-type':'text/html'},chunks=['Fictional page']}={}){
 return(url,options,onResponse)=>{assert.equal(url.hostname,'source.example');assert.equal(options.agent,false);assert.equal(options.headers['Accept-Encoding'],'identity');options.lookup('source.example',{},(error,address,family)=>{assert.equal(error,null);assert.equal(address,'93.184.216.34');assert.equal(family,4)});options.lookup('source.example',{all:true},(error,addresses)=>{assert.equal(error,null);assert.deepEqual(addresses,[{address:'93.184.216.34',family:4}])});const req=new EventEmitter();req.end=()=>{const response=new EventEmitter();response.statusCode=status;response.headers=headers;response.resume=()=>{};response.destroy=error=>{if(error)queueMicrotask(()=>response.emit('error',error))};onResponse(response);queueMicrotask(()=>{for(const chunk of chunks)response.emit('data',Buffer.from(chunk));response.emit('end')})};return req}
}
test('actual pinned transport uses validated IP, preserves request hostname and limits MIME/encoding/bytes',async()=>{
 const target={url:new URL('https://source.example/'),address:'93.184.216.34'},signal=new AbortController().signal
 assert.equal((await readPinnedPage(target,signal,requestFixture())).text,'Fictional page')
 assert.equal((await readPinnedPage(target,signal,requestFixture({status:302,headers:{location:'http://private.invalid/'}}))).location,'http://private.invalid/')
 for(const options of [{headers:{'content-type':'application/octet-stream'}},{headers:{'content-type':'text/html','content-encoding':'gzip'}},{headers:{'content-type':'text/html','content-length':String(PUBLIC_PAGE_MAX_BYTES+1)}},{chunks:['x'.repeat(PUBLIC_PAGE_MAX_BYTES),'too much']}])await assert.rejects(readPinnedPage(target,signal,requestFixture(options)))
})
