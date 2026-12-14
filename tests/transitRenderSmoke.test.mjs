import { fileURLToPath as nativeFilePath } from 'node:url'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
const require=createRequire(import.meta.url)

// A real render of the مواصلات screen. Static tests passed on the night a hook dependency array named a
// const declared further down the same component body: nothing threw until React actually ran the body,
// so the section was dead on the build while every test was green. This mounts the screen and lets a
// throw fail the run.
// The map overlay's open state is not covered here: it renders through a portal, and the server renderer
// refuses portals. What killed the section was in the component body, which every state renders.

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

test('the transport screen renders instead of throwing',async()=>{
  const renderScreen=await loadScreen({sub:'trains'})
  const markup=renderScreen({onOpenCommunity:()=>{}})
  assert.match(markup,/جاري تحميل دليل القطارات|دور على قطار/,'the trains tab is not what rendered')
  assert.doesNotMatch(markup,/عن المصدر/,'the «عن المصدر» block is gone from the trains tab')
  assert.match(markup,/جاري تحميل دليل القطارات/,'the rail finder did not mount on the trains tab')
  assert.doesNotMatch(markup,/data-testid="transit-source-line"/,'the screen no longer prints a source line')
  assert.match(markup,/راجع الجهة الرسمية/,'the caution under the screen stays')
})
