import { guideIndex } from './scripts/guide-index.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { execFileSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { prunePlayPublic } from './scripts/play-public-boundary.mjs'
import { resolveWebVersion, webBuildStamp } from './scripts/web-build-stamp.mjs'
import { BUILTIN, EMERGENCY } from './src/data/services.js'
import { VARIANTS, VARIANTS_NOTE } from './src/data/variants.js'
import { SERVICE_RESEARCH } from './src/data/serviceResearch.js'
import { SITE_ORIGIN } from './src/site/siteOrigin.js'
import { applyInstallMeta } from './scripts/install-meta.mjs'

const revision=command=>{try{return execFileSync('git',command,{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return ''}}
const defaults=JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8'))
// The served /version.json takes its release number from public/version.json and nothing else. An environment
// pin outranked it once and the site kept naming 2.10.58 after the code had moved on; the only exception is the
// Play/APK flavour, which names its own versionCode on purpose.
const playFlavour=process.env.VITE_PLAY_BUILD==='1'
const releaseNumber=resolveWebVersion({defaults,env:process.env,playFlavour})
const version=releaseNumber.version
const build=releaseNumber.build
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
// Nothing the app fetches at runtime is pruned, whatever the landing wants to weigh (Ahmed, 19 Dec 2026).
//
// `audio` was on this list until that day, and that is why the adhan never played: the manifest's start_url is `/` and
// its scope is `/`, so the installed app runs on this very host, and src/utils/notificationPrefs.js asks it for
// /audio/adhan/*.ogg and /audio/prayer_*.mp3 at the moment the adhan should sound. The landing build copied the folder
// into dist and then deleted it, so the request answered 404 with the 404 page. The same was true of the avatars, the
// rank badges, the product and brand logos and the open-data archive: all of them are asked for by the app, all of them
// were pruned. 15 MB of brand logos on Cloudflare Pages is not a problem; a broken logo on a user's screen is.
//
// What is left here is only what no screen asks for: the two install manifests. Even the oversized Cairo maps stay -
// a screen links them, so a visitor who taps the link gets the map instead of the 404 page.
const PRUNE_FROM_LANDING=['manifest.json','dashboard-manifest.json']
// Every generated section (services, schools, transit) is part of the landing now, so their pages, their
// sitemap entries and the links between them ship exactly as generated. Nothing here deletes or redirects
// a section: a page that is not in the build answers with the homepage, which tells the visitor nothing.
const landingPrune={
  name:'rafeeq-landing-prune',
  apply:(_,env)=>landingOnly&&env.command==='build',
  closeBundle(){
    const out=playOut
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
let playOut
const playPrune={
  name:'rafeeq-play-public-boundary',
  apply:'build',
  configResolved(config){playOut=resolve(config.root,config.build.outDir)},
  // The Play artifact drops the medical guides; the website keeps them, because it is not the Play app.
  closeBundle(){if(playBuild)prunePlayPublic(playOut);else if(landingOnly)prunePlayPublic(playOut,{dropMedicalGuides:false})}
}

// index.html carries %SITE_ORIGIN%, so the canonical, og:url, og:image, twitter:image and the
// app JSON-LD all follow the one origin in src/site/siteOrigin.js.
const siteOrigin={
  name:'rafeeq-site-origin',
  transformIndexHtml(html){
    let out=html.split('%SITE_ORIGIN%').join(SITE_ORIGIN)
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
    await applyInstallMeta(playOut,JSON.parse(readFileSync(new URL('./public/version.json',import.meta.url),'utf8')))
  }
}

export default defineConfig({
  plugins: [react(),siteOrigin,webBuildStampPlugin,landingPrune,playPrune,installMeta,{
    name:'rafeeq-web-worker-isolation',apply:'build',
    closeBundle(){
      if(landingOnly)writeFileSync(join(playOut,'sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.registration.unregister()})()));`)
      else if(dashboardOnly)writeFileSync(join(playOut,'sw.js'),`self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith('rafeeq-'))await caches.delete(key);await self.clients.claim()})()));self.addEventListener('fetch',()=>{});`)
    }
  },{
    name:'rafeeq-build-info',
    // Ahmed 17 Dec: the commit is not enough to answer "what is running here". A browser can hold an older shell that
    // names older chunks, so build-info also names the asset files this build emitted — the answer a person can check
    // against the script tags the page actually loaded.
    generateBundle(_options,bundle){
      const chunks=Object.values(bundle).filter(file=>file.type==='chunk')
      const entry=chunks.find(chunk=>chunk.isEntry&&chunk.name==='index')||chunks.find(chunk=>chunk.isEntry)
      const admin=chunks.find(chunk=>chunk.name==='Admin')
      const assetsHash={main:entry?entry.fileName:'',admin:admin?admin.fileName:''}
      this.emitFile({type:'asset',fileName:'build-info.json',source:JSON.stringify({...webBuild,assetsHash})})
    }
  },
  // Read-only preview: every `firebase/firestore` import is answered by the wrapper, except the wrapper's own import
  // of the real SDK (otherwise it would re-export itself). It lives inside the plugin list on purpose: spreading a
  // `plugins` key into this object would replace the whole array and drop react() and every page pass.
  // Every `firebase/firestore` import is answered by the guard shim, which re-exports the whole SDK and wraps the
  // write functions. The shim's own import of the real SDK is the one that must not be redirected, or it would
  // re-export itself. This is always on: the shim decides at runtime whether the build may write, so a production
  // build writes and everything else refuses, without a second switch to forget.
  {name:'rafeeq-firestore-guard',enforce:'pre',resolveId(source,importer){
    if(source!=='firebase/firestore')return null
    if(importer&&importer.includes('firestoreGuard.js'))return null
    return resolve(process.cwd(),'src/firestoreGuard.js')
  }},
  ],
  esbuild:{target:'es2017'},
  define:{'import.meta.env.VITE_PREVIEW_READONLY':JSON.stringify(previewReadonly?'1':''),'import.meta.env.VITE_RAFEEQ_WEB_BUILD':JSON.stringify(webBuild),'import.meta.env.VITE_LANDING_ONLY':JSON.stringify(landingOnly?'1':''),'__RAFEEQ_GUIDES__':JSON.stringify(guideIndex(resolve('public'))),'__RAFEEQ_SERVICE_COUNT__':JSON.stringify(BUILTIN.length),'__RAFEEQ_GOVERNORATE_COUNT__':JSON.stringify(PRAYER_CITIES.length)},
  build: {
    target: 'es2017',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: {
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          icons: ['lucide-react'],
          // The offices directory is 1.6 MB of records; it is fetched by the screens that need it and never
          // belongs in the entry bundle.
          offices: ['src/data/officesDirectory.js']
        }
      }
    }
  }
})
