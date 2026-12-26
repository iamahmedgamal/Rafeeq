import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PROJECTS,projectForPath,projectAccess,visibleProjects} from '../src/admin/projectRegistry.js'
import {onRequest} from '../functions/_middleware.js'
const owner={user:{uid:'synthetic-owner',emailVerified:true},role:'owner'}
const staff={user:{uid:'synthetic-staff',emailVerified:true},role:'staff',perms:{analytics:true}}
test('Rafeeq is the default; direct paths are exact and unknown routes fail closed',()=>{
 assert.equal(projectForPath('/').id,'rafeeq')
 assert.deepEqual(PROJECTS.map(p=>p.path),['/rafeeq','/tellmetoo','/kaffini','/cvlineo','/readvoxa'])
 for(const p of PROJECTS){assert.equal(projectForPath(p.path),p);assert.equal(projectForPath(p.path+'/'),p)}
 for(const p of ['/beehive','/tellmetoo/unknown','/TellMeToo','//rafeeq','/rafeeq//','/%72afeeq','/admin'])assert.equal(projectForPath(p),null)
})
test('authorization state fails closed and project data is not granted by Rafeeq ownership',()=>{
 for(const p of PROJECTS){
  assert.equal(projectAccess({loading:true},p),'loading')
  assert.equal(projectAccess({error:'offline'},p),'error')
  assert.equal(projectAccess({},p),'sign-in')
  assert.equal(projectAccess({user:{uid:'fake',emailVerified:false},role:'owner'},p),'sign-in')
  assert.equal(projectAccess({user:{uid:'fake',emailVerified:true}},p),'denied')
  assert.equal(projectAccess(owner,p),p.connected?'rafeeq':'unconnected')
  assert.equal(projectAccess(staff,p),p.connected?'rafeeq':'denied')
 }
 assert.equal(projectAccess(owner,null),'not-found')
 assert.deepEqual(visibleProjects(staff).map(p=>p.id),['rafeeq'])
 assert.equal(visibleProjects(owner).length,5)
 assert.equal(visibleProjects({loading:true,...owner}).length,0)
 assert.equal(visibleProjects({}).length,0)
})
test('middleware only serves the five explicit project routes on opted-in panel host',async()=>{
 const request=async(host,path,flag)=>{
  const assets=[]
  const response=await onRequest({request:new Request('https://'+host+path),next:async()=>new Response('next'),env:{UNIFIED_ADMIN_REVIEW:flag,ASSETS:{fetch:async url=>{assets.push(url.pathname);return new Response(url.pathname,{headers:{'content-type':'text/plain'}})}}}})
  return {status:response.status,cache:response.headers.get('cache-control'),robots:response.headers.get('x-robots-tag'),assets}
 }
 for(const p of PROJECTS){
  const result=await request('ijimmy.pages.dev',p.path,'1')
  assert.equal(result.status,200);assert.equal(result.cache,'no-store');assert.equal(result.robots,'noindex');assert.deepEqual(result.assets,['/index.html'])
  assert.equal((await request('rafeeq-eg.pages.dev',p.path,'1')).status,404)
  assert.equal((await request('ijimmy.pages.dev',p.path,'0')).status,404)
  assert.equal((await request('ijimmy.pages.dev.evil.example',p.path,'1')).status,404)
 }
 assert.equal((await request('ijimmy.pages.dev','/beehive','1')).status,404)
 assert.equal((await request('ijimmy.pages.dev','/tellmetoo/reports','1')).status,404)
})
test('opted-in shell starts no data connector or legacy dashboard before explicit open',()=>{
 const shell=readFileSync(new URL('../src/admin/ProjectWorkspace.jsx',import.meta.url),'utf8')
 const admin=readFileSync(new URL('../src/Admin.jsx',import.meta.url),'utf8')
 const main=readFileSync(new URL('../src/main.jsx',import.meta.url),'utf8')
 assert.doesNotMatch(shell,/fetch\s*\(|getDocs\s*\(|onSnapshot\s*\(|firebase\//)
 assert.match(shell,/access==='rafeeq'&&opened\)return renderRafeeq/)
 assert.match(admin,/VITE_UNIFIED_ADMIN_REVIEW==='1'\)return <ReviewProjectRouter/)
 assert.match(main,/if\(!projectReview\)\{\s*if\(typeof requestIdleCallback/)
})
