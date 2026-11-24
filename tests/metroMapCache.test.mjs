import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
test('actual service worker refreshes supplied high-res map online and retains identical bytes offline',async()=>{
 const handlers={},store=new Map(),base='http://localhost:8810',url=base+'/cairo-metro-map-hires.png',bytes=readFileSync('public/cairo-metro-map-hires.png')
 let offline=false,count=0
 const cache={match:async req=>store.get(req.url||req)?.clone(),put:async(req,response)=>store.set(req.url||req,response.clone())}
 vm.runInNewContext(readFileSync('public/sw.js','utf8'),{self:{addEventListener:(event,handler)=>handlers[event]=handler},location:{origin:base},URL,caches:{open:async()=>cache},Response,fetch:async()=>{count++;if(offline)throw Error('offline');return new Response(bytes)}})
 async function request(){let result;handlers.fetch({request:new Request(url),respondWith:value=>result=value});return Buffer.from(await (await result).arrayBuffer())}
 const hash=buf=>createHash('sha256').update(buf).digest('hex'),expected=hash(bytes)
 assert.equal(hash(await request()),expected);assert.equal(count,1)
 assert.equal(hash(await request()),expected);assert.equal(count,2)
 offline=true;assert.equal(hash(await request()),expected);assert.equal(count,3)
})
