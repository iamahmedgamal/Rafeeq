import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { prunePlayPublic } from './scripts/play-public-boundary.mjs'
import { webBuildStamp } from './scripts/web-build-stamp.mjs'
import { serviceVisible } from './src/utils/playContent.js'
import { BUILTIN, EMERGENCY } from './src/data/services.js'
import { VARIANTS, VARIANTS_NOTE } from './src/data/variants.js'
import { SERVICE_RESEARCH } from './src/data/serviceResearch.js'
import { SITE_ORIGIN } from './src/site/siteOrigin.js'
import { applyInstallMeta } from './scripts/install-meta.mjs'

const revision=command=>{try{return execFileSync('git',command,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}}
const defaults=JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8'))
const version=process.env.VITE_ANDROID_RELEASE_VERSION||process.env.PLAY_VERSION_NAME||defaults.version
const build=Number(process.env.VITE_ANDROID_RELEASE_BUILD)||Number(process.env.PLAY_VERSION_CODE)||defaults.build
const sha=process.env.CF_PAGES_COMMIT_SHA||process.env.VERCEL_GIT_COMMIT_SHA||revision(['rev-parse','HEAD'])
const branch=process.env.VERCEL_GIT_COMMIT_REF||revision(['branch','--show-current'])
// Landing-only public site: set VITE_LANDING_ONLY=1, or let the public Cloudflare Pages project opt in through site-mode.json.
const siteMode=JSON.parse(readFileSync(new URL('./site-mode.json',import.meta.url),'utf8'))
// Two numbers the landing prints: how many services the catalogue holds and how many governorates the app covers.
// Both are counted from the app's own data here, at build time, so the page can never drift from the app and nobody
// types a figure by hand. They are passed in as literals so the data files themselves stay out of the landing bundle.
import { PRAYER_CITIES } from './src/utils/prayerCities.js'
const landingOnly=process.env.VITE_LANDING_ONLY==='1'||(process.env.CF_PAGES==='1'&&siteMode.publicLandingOnly===true&&String(process.env.CF_PAGES_URL||'').includes(siteMode.publicProjectHost))
const dashboardOnly=process.env.VITE_DASHBOARD_ONLY==='1'||(process.env.CF_PAGES==='1'&&(siteMode.dashboardProjectHosts||[]).some(host=>String(process.env.CF_PAGES_URL||'').includes(host)))
// A preview build opens the real console against the real database, so it is built read-only: the alias below swaps
// every `firebase/firestore` import for a wrapper whose write functions refuse, and adminApi refuses server actions.
const previewReadonly=process.env.PREVIEW_READONLY==='1'||process.env.VITE_PREVIEW_READONLY==='1'
const PRUNE_FROM_LANDING=['manifest.json','dashboard-manifest.json','product-logos','brand-logos','audio','profile-starter','rank-insignia','cairo-metro-map-hires.png','cairo-metro-map-2024.jpg','open-data/egypt-products-open-food-facts.json']
// Every generated section (services, schools, transit) is part of the landing now, so their pages, their
// sitemap entries and the links between them ship exactly as generated. Nothing here deletes or redirects
// a section: a page that is not in the build answers with the homepage, which tells the visitor nothing.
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
  }
}
const webBuild={version,build,sha:/^[a-f0-9]{40}$/.test(sha)?sha:'',branch}
// The served /version.json is what a reader asks when they want to know what is running. It has to name the commit,
// or a deploy that changes the code without changing the release answers exactly like the one before it.
const webBuildStampPlugin=webBuildStamp({defaults,webBuild})

// Play flavour: replace the HEALTH_FEATURES constant with a literal in every source file, so the minifier removes
// health-only branches and strings in every chunk (a shared constant is not folded across chunks).
const playBuild=process.env.VITE_PLAY_BUILD==='1'
const healthLiteral=(playBuild||landingOnly)?'false':'true'
let playOut
const playPrune={
  name:'rafeeq-play-public-boundary',
  apply:'build',
  configResolved(config){playOut=resolve(config.root,config.build.outDir)},
  // The Play artifact drops the medical guides; the website keeps them, because it is not the Play app.
  closeBundle(){if(playBuild)prunePlayPublic(playOut);else if(landingOnly)prunePlayPublic(playOut,{dropMedicalGuides:false})}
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

// The install page's version, size, date and download URL are written into dist at build time, from
// public/version.json and the published release for that exact tag. Nothing about the release is typed
// into public/install.html, so the download page cannot name a build that is not the one on the wire.
const installMeta={
  name:'rafeeq-install-meta',
  apply:'build',
  async closeBundle(){
    await applyInstallMeta(join(process.cwd(),'dist'),JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8')))
  }
}

export default defineConfig({
  plugins: [playCatalog,healthFold,react(),siteOrigin,webBuildStampPlugin,landingPrune,playPrune,installMeta,{
    name:'rafeeq-web-worker-isolation',
    closeBundle(){
      if(landingOnly)writeFileSync(join(process.cwd(),'dist/sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.registration.unregister()})()));`)
      else if(dashboardOnly)writeFileSync(join(process.cwd(),'dist/sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.clients.claim()})()));self.addEventListener('fetch',()=>{});`)
    }
  },{
    name:'rafeeq-build-info',
    generateBundle(){this.emitFile({type:'asset',fileName:'build-info.json',source:JSON.stringify(webBuild)})}
  },
  // Read-only preview: every `firebase/firestore` import is answered by the wrapper, except the wrapper's own import
  // of the real SDK (otherwise it would re-export itself). It lives inside the plugin list on purpose: spreading a
  // `plugins` key into this object would replace the whole array and drop react() and every page pass.
  ...(previewReadonly?[{name:'rafeeq-preview-readonly',enforce:'pre',resolveId(source,importer){if(source!=='firebase/firestore')return null;if(importer&&importer.includes('preview/firestoreReadonly.js'))return null;return resolve(process.cwd(),'src/preview/firestoreReadonly.js')}}]:[])],
  // The Play and landing builds must not ship the family health data at all: the Play health sentinel fails the
  // build when a vaccine name reaches any asset, and a static import keeps the module in the graph even when the
  // code that reads it is stripped. Aliasing the module to an empty stub keeps every importer unchanged.
  ...(playBuild||landingOnly?{resolve:{alias:[{find:/^\.\.\/data\/family(\.js)?$/,replacement:resolve(process.cwd(),'src/data/family.play-stub.js')}]}}:{}),
  esbuild:{target:'es2017'},
  define:{'import.meta.env.VITE_PREVIEW_READONLY':JSON.stringify(previewReadonly?'1':''),'import.meta.env.VITE_RAFEEQ_WEB_BUILD':JSON.stringify(webBuild),'import.meta.env.VITE_LANDING_ONLY':JSON.stringify(landingOnly?'1':''),'__RAFEEQ_SERVICE_COUNT__':JSON.stringify(BUILTIN.length),'__RAFEEQ_GOVERNORATE_COUNT__':JSON.stringify(PRAYER_CITIES.length)},
  build: {
    target: 'es2017',
    chunkSizeWarningLimit: 900,
    // Everything loads eagerly now, so the split has to keep every file under Cloudflare Pages' 25 MiB
    // asset cap: one chunk per heavy area instead of one chunk for the whole app.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase')) return 'firebase'
            if (id.includes('lucide-react')) return 'icons'
            return 'vendor'
          }
          if (id.includes('/src/data/transportPrices/')) return 'data-transport'
          if (id.includes('/src/data/')) return 'data'
          if (id.includes('/src/components/')) return 'components'
          if (id.includes('/src/admin/')) return 'admin'
          return undefined
        }
      }
    }
  }
})
