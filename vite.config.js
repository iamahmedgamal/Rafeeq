import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { prunePlayPublic } from './scripts/play-public-boundary.mjs'
import { serviceVisible } from './src/utils/playContent.js'
import { BUILTIN, EMERGENCY } from './src/data/services.js'
import { VARIANTS, VARIANTS_NOTE } from './src/data/variants.js'
import { SERVICE_RESEARCH } from './src/data/serviceResearch.js'
import { SITE_ORIGIN } from './src/site/siteOrigin.js'

const revision=command=>{try{return execFileSync('git',command,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}}
const defaults=JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8'))
const version=process.env.VITE_ANDROID_RELEASE_VERSION||process.env.PLAY_VERSION_NAME||defaults.version
const build=Number(process.env.VITE_ANDROID_RELEASE_BUILD)||Number(process.env.PLAY_VERSION_CODE)||defaults.build
const sha=process.env.VERCEL_GIT_COMMIT_SHA||revision(['rev-parse','HEAD'])
const branch=process.env.VERCEL_GIT_COMMIT_REF||revision(['branch','--show-current'])
// Landing-only public site: set VITE_LANDING_ONLY=1, or let the public Cloudflare Pages project opt in through site-mode.json.
const siteMode=JSON.parse(readFileSync(new URL('./site-mode.json',import.meta.url),'utf8'))
const landingOnly=process.env.VITE_LANDING_ONLY==='1'||(process.env.CF_PAGES==='1'&&siteMode.publicLandingOnly===true&&String(process.env.CF_PAGES_URL||'').includes(siteMode.publicProjectHost))
const dashboardOnly=process.env.VITE_DASHBOARD_ONLY==='1'||(process.env.CF_PAGES==='1'&&(siteMode.dashboardProjectHosts||[]).some(host=>String(process.env.CF_PAGES_URL||'').includes(host)))
const PRUNE_FROM_LANDING=['manifest.json','dashboard-manifest.json','services','product-logos','brand-logos','audio','profile-starter','rank-insignia','schools','transit','cairo-metro-map-hires.png','cairo-metro-map-2024.jpg','open-data/egypt-products-open-food-facts.json']
// Sections the landing does not carry. Deleting the files is not enough: the SPA catch-all still answers
// their paths, and the generated pages still link to them, so the section looks present and every link
// under it dead-ends. The landing either has a section or does not.
const PRUNED_SECTIONS=['services','schools','transit']
const htmlFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?htmlFiles(join(dir,entry.name)):entry.name.endsWith('.html')?[join(dir,entry.name)]:[])
const landingPrune={
  name:'rafeeq-landing-prune',
  apply:()=>landingOnly,
  closeBundle(){
    const out=join(process.cwd(),'dist')
    for(const item of PRUNE_FROM_LANDING)rmSync(join(out,item),{recursive:true,force:true})
    writeFileSync(join(out,'_headers'),readFileSync(new URL('./config/landing.headers',import.meta.url),'utf8'))
    // The public site has no app tabs: drop the family-tab routing (health words) from the push service worker copy.
    const sw=join(out,'firebase-messaging-sw.js')
    if(existsSync(sw))writeFileSync(sw,readFileSync(sw,'utf8').split('\n').filter(line=>!line.includes('tab=family')).join('\n'))
    const map=join(out,'sitemap.xml')
    if(existsSync(map)){
      const kept=readFileSync(map,'utf8').split('\n').filter(line=>!/<loc>[^<]*\/(services|schools|transit)\//.test(line)).join('\n')
      writeFileSync(map,kept)
    }
    // Redirect the pruned sections at the edge, ahead of the SPA catch-all, so their paths are not
    // answered by a shell for a page that is not there. Redirect rules are matched before assets.
    const redirects=join(out,'_redirects')
    const catchAll=existsSync(redirects)?readFileSync(redirects,'utf8'):''
    const sectionRules=PRUNED_SECTIONS.flatMap(section=>[`/${section}/*  /  301`,`/${section}  /  301`]).join('\n')
    writeFileSync(redirects,`${sectionRules}\n${catchAll}`)
    // Strip the anchors that point into the pruned sections from every page the landing still serves.
    const anchors=new RegExp(`<a href="\\/(${PRUNED_SECTIONS.join('|')})\\/">[^<]*</a>`,'g')
    for(const file of htmlFiles(out)){
      const html=readFileSync(file,'utf8')
      const stripped=html.replace(anchors,'')
      if(stripped!==html)writeFileSync(file,stripped)
    }
  }
}
const webBuild={version,build,sha:/^[a-f0-9]{40}$/.test(sha)?sha:'',branch}

// Play flavour: replace the HEALTH_FEATURES constant with a literal in every source file, so the minifier removes
// health-only branches and strings in every chunk (a shared constant is not folded across chunks).
const playBuild=process.env.VITE_PLAY_BUILD==='1'
const healthLiteral=(playBuild||landingOnly)?'false':'true'
let playOut
const playPrune={
  name:'rafeeq-play-public-boundary',
  apply:'build',
  configResolved(config){playOut=resolve(config.root,config.build.outDir)},
  closeBundle(){if(playBuild||landingOnly)prunePlayPublic(playOut)}
}
// Omit known medical catalogue rows and their research/variants at compile time, not only from navigation.
const visibleServiceId=id=>serviceVisible(BUILTIN.find(row=>row.id===id)||{id},false)
const playCatalog={
  name:'rafeeq-play-catalogue',
  enforce:'pre',
  transform(code,id){
    if(!playBuild)return null
    const filename=id.replace(/\\/g,'/').split('?')[0]
    if(filename.endsWith('/src/data/services.js'))return {code:`export const BUILTIN=${JSON.stringify(BUILTIN.filter(row=>serviceVisible(row,false)))};export const EMERGENCY=${JSON.stringify(EMERGENCY)};`,map:null}
    if(filename.endsWith('/src/data/variants.js'))return {code:`export const VARIANTS_NOTE=${JSON.stringify(VARIANTS_NOTE)};export const VARIANTS=${JSON.stringify(Object.fromEntries(Object.entries(VARIANTS).filter(([id])=>visibleServiceId(id)).map(([id,rows])=>[id,Array.isArray(rows)?rows.filter(row=>!row.goto||visibleServiceId(row.goto)):rows])))};`,map:null}
    if(filename.endsWith('/src/data/serviceResearch.js'))return {code:`export const SERVICE_RESEARCH=${JSON.stringify(Object.fromEntries(Object.entries(SERVICE_RESEARCH).filter(([id])=>visibleServiceId(id))))};`,map:null}
    return null
  }
}
const healthFold={
  name:'rafeeq-health-flag',
  enforce:'pre',
  transform(code,id){
    if(!/[\\/]src[\\/]/.test(id)||/[\\/]utils[\\/]features\.js$/.test(id)||!code.includes('HEALTH_FEATURES'))return null
    const out=code.split('\n').map(line=>/^\s*import\b/.test(line)?line:line.replace(/\bHEALTH_FEATURES\b/g,healthLiteral)).join('\n')
    return out===code?null:{code:out,map:null}
  }
}

// index.html carries %SITE_ORIGIN%, so the canonical, og:url, og:image, twitter:image and the
// app JSON-LD all follow the one origin in src/site/siteOrigin.js.
const siteOrigin={
  name:'rafeeq-site-origin',
  transformIndexHtml(html){
    let out=html.split('%SITE_ORIGIN%').join(SITE_ORIGIN)
    if(playBuild||landingOnly)out=out.replace('، رعاية الأسرة','').replace(' تطعيمات الأطفال,','').replaceAll('، الأسرة','')
    if(landingOnly)out=out.replace(/<link rel="manifest"[^>]*>/,'')
    else if(dashboardOnly)out=out.replace('href="/manifest.json"','href="/dashboard-manifest.json"')
    return out
  }
}

export default defineConfig({
  plugins: [playCatalog,healthFold,react(),siteOrigin,landingPrune,playPrune,{
    name:'rafeeq-web-worker-isolation',
    closeBundle(){
      if(landingOnly)writeFileSync(join(process.cwd(),'dist/sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.registration.unregister()})()));`)
      else if(dashboardOnly)writeFileSync(join(process.cwd(),'dist/sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.clients.claim()})()));self.addEventListener('fetch',()=>{});`)
    }
  },{
    name:'rafeeq-build-info',
    generateBundle(){this.emitFile({type:'asset',fileName:'build-info.json',source:JSON.stringify(webBuild)})}
  }],
  define:{'import.meta.env.VITE_RAFEEQ_WEB_BUILD':JSON.stringify(webBuild),'import.meta.env.VITE_LANDING_ONLY':JSON.stringify(landingOnly?'1':'')},
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          icons: ['lucide-react']
        }
      }
    }
  }
})
