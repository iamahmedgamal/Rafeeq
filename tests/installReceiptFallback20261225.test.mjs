import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { isWebsiteReleaseReceipt } from '../src/site/releaseReceipt.js'
import { installMeta, renderInstallPage } from '../scripts/install-meta.mjs'
const code=readFileSync('public/install-release.js','utf8')
const alias='https://github.com/iamahmedgamal/Rafeeq-eg/releases/latest/download/rafeeq.apk'
const signer='8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const root='https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/'
const valid={packageName:'eg.rafeeq.app',version:'2.12.0',build:481,apkUrl:root+'v2.12.0/rafeeq.apk',apkSha256:'a'.repeat(64),signer,size:20000000}
class Element {
 constructor(text='',hidden=false){this.children=[];this._text=text;this.hidden=hidden;this.attrs={}}
 set textContent(t){this._text=t;this.children=[]}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]??null}
 removeAttribute(k){if(k==='hidden')this.hidden=false;delete this.attrs[k]}
 appendChild(el){this.children.push(el)}
}
async function run(response,{lang='ar',unavailable=false,missingSection=false,playOnly=false}={}){
 const line=new Element('built version 2.10.0'),button=new Element('old label'),section=new Element(missingSection?'':'old digest',true),size=new Element('old size',true),play=new Element('',true),playLink=new Element()
 button.setAttribute('href',alias);play.querySelector=()=>playLink
 const els={'.apk-release':playOnly?null:line,'a.apk-dl':playOnly?null:button,'[data-apk-verification]':playOnly?null:section,'.apk-size-note':size,'.play-primary':play}
 const calls=[]
 const fetch=async url=>{calls.push(url);if(url.includes('site_settings'))return {ok:true,json:async()=>({settings:{playStoreEnabled:false}})}
 if(response instanceof Error)throw response
 return {ok:!!response,json:async()=>response}}
 vm.runInNewContext(code,{document:{documentElement:{lang},querySelector:s=>els[s],createElement:()=>new Element()},window:{fetch:unavailable?undefined:fetch},fetch,URL,Number,isFinite})
 await new Promise(r=>setImmediate(r))
 return {line,button,section,size,calls,play}
}
test('mutable static alias has generic label, build-time data is identified, hash and size hidden',()=>{
 for(const lang of ['ar','en']){
  const page=readFileSync(lang==='ar'?'public/install.html':'public/en/install.html','utf8')
  const html=renderInstallPage(page,installMeta({version:'2.12.0',apkUrl:alias,release:{version:'2.10.0',build:408,sha256:'b'.repeat(64),size:10000000,signer}},lang),{directApk:true})
  assert.match(html,/data-apk-verification hidden/)
  assert.match(html,/class="apk-size-note" hidden/)
  assert.ok(html.includes(lang==='ar'?'آخر نسخة معروفة وقت بناء الصفحة':'Last release known when this page was built'))
  assert.ok(html.includes(lang==='ar'?'>حمّل رفيق</a>':'>Download Rafeeq</a>'))
 }
})
test('new receipt creates missing verification content and exact version/hash/size',async()=>{
 const result=await run(valid,{missingSection:true,lang:'en'})
 assert.equal(result.button.attrs.href,valid.apkUrl);assert.match(result.button.textContent,/2\.12\.0/)
 assert.equal(result.section.hidden,false);assert.ok(result.section.textContent.includes(valid.apkSha256))
 assert.equal(result.size.hidden,false);assert.match(result.size.textContent,/20\.0 MB/)
})
test('stale receipt distinctly names last verified, pinned link and matching SHA',async()=>{
 const r=await run({...valid,stale:true},{lang:'en'})
 assert.match(r.line.textContent,/Last verified release \(may not be the newest\)/)
 assert.equal(r.button.attrs.href,valid.apkUrl);assert.ok(r.section.textContent.includes(valid.apkSha256))
})
test('network failure/missing fetch/missing hash/version mismatch/wrong URL/wrong signer cannot expose stale hash or label',async()=>{
 const cases=[new Error('offline'),null,{...valid,apkSha256:undefined},{...valid,apkUrl:root+'v2.10.0/rafeeq.apk'},{...valid,apkUrl:'https://example.invalid/rafeeq.apk'},{...valid,apkUrl:alias},{...valid,signer:'b'.repeat(64)}]
 for(const x of cases){
  const r=await run(x)
  assert.equal(r.button.attrs.href,alias);assert.equal(r.button.textContent,'حمّل رفيق')
  assert.equal(r.section.hidden,true);assert.equal(r.section.textContent,'');assert.equal(r.size.hidden,true)
  assert.match(r.line.textContent,/تعذّر التحقق/)
  if(x && !(x instanceof Error))assert.equal(isWebsiteReleaseReceipt(x),false)
 }
 assert.equal((await run(valid,{unavailable:true})).section.hidden,true)
 assert.equal(isWebsiteReleaseReceipt(valid),true)
})
test('Play-only page never fetches or exposes the direct website APK release',async()=>{
 const r=await run(valid,{playOnly:true})
 assert.equal(r.calls.filter(x=>x.includes('android_release')).length,0)
 assert.equal(r.calls.filter(x=>x.includes('site_settings')).length,1)
 assert.match(readFileSync('src/site/SiteLanding.jsx','utf8'), /if \(SHOW_DIRECT_APK\) fetch\(apiUrl\('\/api\/account\?action=android_release'\)/)
})
