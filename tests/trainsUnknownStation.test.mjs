import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require=createRequire(import.meta.url)
const root=path.resolve(nativeFilePath(new URL('..',import.meta.url)))
const PASSTHROUGH=new Set(['collection','doc','query','where','orderBy','limit','startAfter','startAt','endAt','documentId','collectionGroup','getFirestore','initializeFirestore','getAuth','connectFirestoreEmulator','connectAuthEmulator','persistentLocalCache','memoryLocalCache','persistentMultipleTabManager','browserLocalPersistence','indexedDBLocalPersistence','GoogleAuthProvider'])
const RESOLVED=new Set(['getDoc','getDocs','getDocFromServer','getDocsFromServer','getCountFromServer','setDoc','addDoc','updateDoc','deleteDoc','writeBatch','runTransaction','signInAnonymously','signInWithPopup','signInWithCredential','signInWithEmailAndPassword','linkWithPopup','linkWithCredential','reauthenticateWithPopup','setPersistence','signOut','enableNetwork','disableNetwork'])

function firebaseStub(){
  const names=new Set()
  const walk=dir=>{for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const full=path.join(dir,entry.name)
    if(entry.isDirectory())walk(full)
    else if(/\.jsx?$/.test(entry.name)){
      const text=fs.readFileSync(full,'utf8')
      for(const match of text.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]firebase\/[a-z]+['"]/g))
        for(const part of match[1].split(',')){
          const name=part.trim().split(/\s+as\s+/)[0]
          if(name)names.add(name)
        }
    }
  }}
  walk(path.join(root,'src'))
  const lines=[]
  for(const name of names){
    if(name==='Timestamp')continue
    if(PASSTHROUGH.has(name))lines.push(`export const ${name}=x=>x`)
    else if(RESOLVED.has(name))lines.push(`export const ${name}=()=>Promise.resolve(null)`)
    else lines.push(`export const ${name}=()=>()=>{}`)
  }
  lines.push('export const Timestamp={fromDate:d=>({toDate:()=>d}),now:()=>({toDate:()=>new Date()})}')
  lines.push('export default {}')
  return lines.join('\n')
}

// Firebase is replaced, never contacted: the render runs offline with no project config, and a stub
// answers with an empty shape so a screen that reads during render still paints.
const FIREBASE_DB=`export const db={};export const auth={currentUser:null};export const app={};
export const ensureAuth=()=>Promise.resolve(null);export const log=()=>Promise.resolve();export const syncUser=()=>Promise.resolve(null);
export const enablePush=()=>Promise.resolve(null);export const disablePushToken=()=>Promise.resolve(null);
export const registerNativePushToken=()=>Promise.resolve(null);export const releaseNativePushToken=()=>Promise.resolve(null);
export const onForegroundPush=()=>{};`

const offline={name:'offline-shell',setup(b){
  b.onResolve({filter:/^firebase(\/.*)?$/},a=>({path:a.path,namespace:'stub'}))
  b.onResolve({filter:/\/firebase(\.js)?$/},a=>({path:'local-firebase',namespace:'stub'}))
  b.onLoad({filter:/.*/,namespace:'stub'},a=>({loader:'js',contents:a.path==='local-firebase'?FIREBASE_DB:firebaseStub()}))
}}

async function loadScreen({sub='metro'}={}){
  const state={name:'screen-state',setup(b){
    // Vite's import.meta.glob has no meaning outside the bundler; these screens use it to lazy-load data
    // chunks, so the render gets an empty set and paints its own empty state.
    b.onLoad({filter:/[\\/]components[\\/](Transit|TransportPrices|RailJourneyFinder)\.jsx$/},args=>{
      let text=fs.readFileSync(args.path,'utf8').replace(/import\.meta\.glob\([^)]*\)/g,'({})')
      if(!(path.basename(args.path)==='Transit.jsx'))return {contents:text,loader:'jsx',resolveDir:path.dirname(args.path)}
      const subAnchor="const [sub,setSub]=useState(()=>{"
      assert.ok(text.includes(subAnchor),'the screen no longer starts on a tab this test can move; update the anchor')
      const beforeSub=text
      text=text.replace(/const \[sub,setSub\]=useState\(\(\)=>\{[\s\S]*?\n  \}\)/,`const [sub,setSub]=useState('${sub}')`)
      assert.notEqual(text,beforeSub,'the tab default block moved; update the anchor')
      return {contents:text,loader:'jsx',resolveDir:path.dirname(args.path)}
    })
  }}
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'transit-render-'))
  try{
    const out=path.join(dir,'screen.cjs')
    const entry=`import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import Transit from './src/components/Transit.jsx';export const renderScreen=props=>renderToStaticMarkup(React.createElement(Transit,props))`
    await build({stdin:{contents:entry,resolveDir:root,loader:'jsx'},bundle:true,platform:'node',format:'cjs',jsx:'automatic',define:{'import.meta.env':'{}'},outfile:out,logLevel:'silent',plugins:[offline,state]})
    return require(out).renderScreen
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}


// A station typed in the global search that the booking engine has never heard of used to be dropped without a
// word: the tab opened on the old route and looked as if it had ignored the search. The screen now says so.
const renderScreen=await loadScreen({sub:'trains'})

test('a searched station the booking engine does not know is said out loud', () => {
  const markup=renderScreen({onOpenCommunity:()=>{},focus:{sub:'trains',query:'محطة مش موجودة'}})
  assert.match(markup,/data-testid="trains-focus-unknown"/,'the tab says the station is unknown')
  assert.match(markup,/مش لاقيين محطة اسمها/,'in words a passenger reads')
  assert.match(markup,/المسار اللي تحت زي ما هو/,'and says the route did not change')
})

test('a searched station the engine knows becomes the route, with nothing said', () => {
  const markup=renderScreen({onOpenCommunity:()=>{},focus:{sub:'trains',query:'الجيزة'}})
  assert.doesNotMatch(markup,/trains-focus-unknown/,'a station it knows is not reported as unknown')
})
