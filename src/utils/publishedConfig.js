import { useEffect, useState } from 'react'
import { doc, getDoc, getDocFromServer, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { createPublishedConfigSubscriptions } from './publishedConfigSubscriptions'
import { keepStoredPublication, markRefused, clearRefused, refusedRecently } from './configPublication'
import { readPackDocument, snapshotOf, storedCopyIsEnough } from './packDocuments'
import { createLiveControlClient, watchLiveControlTriggers } from './liveControlClient'
import { apiUrl } from './apiBase'

const subscribeConfig=createPublishedConfigSubscriptions({
  watch:(kind,next,fail)=>onSnapshot(doc(db,'settings',kind),{includeMetadataChanges:true},next,fail),
  probe:kind=>getDocFromServer(doc(db,'settings',kind))
})

// Content documents that change rarely: read once per ONE_SHOT_TTL_MS instead of holding a live listener (free-tier reads).
export const ONE_SHOT_KINDS = Object.freeze(['appContent', 'siteContent', 'productCriteria', 'brandReference', 'brandTiers', 'brandDataVersion', 'cairoBusTariff', 'cardTemplates', 'profileAssets', 'prayerCard', 'navigation'])
export const ONE_SHOT_TTL_MS = 6 * 3600e3
// The documents a dashboard edit is watched for on the phone itself. Six hours between the edit and the screen is the
// same as no control at all - the person edits, opens the app, sees the old thing and concludes the dashboard is dead
// (navigation, 20 December 2026: a published order sat unseen on the device that had cached the empty document). Five
// minutes is one read per five minutes of foreground use, and the first open after an edit lands inside that window.
// Both are the small documents a dashboard edit is watched for on the phone: the tab bar and the tier wording. Five
// minutes for either, because an edit that takes hours to appear reads as an edit that did nothing.
// 21 Dec 2026: the five-minute window was measured against the free-tier budget and does not fit - three documents read
// every five minutes on a device left open is 36 reads an hour per person, 43,200 a day for fifty such devices, which is
// most of a day's quota spent on three small documents. Thirty minutes is one read per half hour (six an hour), and the
// cost is that a settings edit can take half an hour to show instead of five. Nothing in these three needs to appear
// sooner: all of it is administrative content that changes rarely. The December incident above still says why the
// six-hour default was wrong for them; it does not say the answer had to be five minutes.
export const SHORT_TTL_KINDS = Object.freeze(['navigation', 'brandTiers', 'brandDataVersion'])
export const SHORT_TTL_MS = 30 * 60e3
export function oneShotTtlMs(kind) {
  return SHORT_TTL_KINDS.includes(kind) ? SHORT_TTL_MS : ONE_SHOT_TTL_MS
}
// A foreground check is a real request when the manifest cache has expired, so it gets a floor as well as a trigger:
// however many focus, pageshow, online and visibility events a device fires, a packed document is asked for at most
// once in this window. The check that matters - the first one after the app comes back - is never lost to it.
export const PACK_RECHECK_FLOOR_MS = 5 * 60e3
const lastPackCheck = new Map()
export function oneShotFresh(kind, now = Date.now()) {
  if (!ONE_SHOT_KINDS.includes(kind)) return false
  try { const at = Number(localStorage.getItem('rfq_config_at_' + kind)); return at > 0 && at <= now + 60000 && now - at < oneShotTtlMs(kind) && localStorage.getItem('rfq_config_' + kind) !== null } catch { return false }
}
export function usePublishedConfig(kind, normalize, withStatus=false) {
  const key='rfq_config_'+kind
  const [value,setValue]=useState(()=>{
    try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return normalize(null)}
  })
  const [status,setStatus]=useState('loading')
  useEffect(()=>{
    let active=true
    const deadline=withStatus?setTimeout(()=>fail(),8000):undefined
    // Returns true only when this document replaced the stored copy. A document that arrived but validated to
    // nothing usable keeps the copy already on the device and its timestamp, so the next launch retries instead of
    // sleeping a full TTL on a damaged document.
    const apply=snapshot=>{
      if(!active)return false
      const raw=snapshot.exists()?snapshot.data():null
      if(keepStoredPublication(normalize,raw)){markRefused(kind);if(withStatus){clearTimeout(deadline);setStatus('invalid')}return false}
      const result=normalize(raw)
      setValue(result)
      if(withStatus){clearTimeout(deadline);setStatus(result?'ready':'invalid')}
      // Only a document that validated is worth keeping. An absent one used to be stored as `null` and stamped fresh
      // for the whole window, so the device that opened the app before the first publish kept answering "there is
      // nothing" from its own storage - the exact silence that made the navigation editor look broken.
      try{ if(result) localStorage.setItem(key,JSON.stringify(result)); else localStorage.removeItem(key) }catch{}
      clearRefused(kind)
      return Boolean(result)
    }
    const fail=error=>{
      if(!active||!withStatus)return
      clearTimeout(deadline)
      setStatus(error?.code==='permission-denied'?'denied':'offline')
    }
    // The kill-switch is not a content document and it does not ride the content manifest: a section withdrawn
    // because it is wrong has to stop being shown in minutes. Small payload, own short TTL, revalidated by the
    // WebView's HTTP cache, and checked whenever the app comes to the foreground. If the endpoint is not deployed,
    // this falls back once to the listener the app has always used, so a build ahead of the deploy still has a
    // working switch.
    if(kind==='liveControl'){
      // The endpoint answers with an envelope: { schemaVersion, publishedAt, config }. Handing the envelope to the
      // config's own validator read `raw.cards` and `raw.banner` off the wrapper, found neither, and returned a
      // valid-but-empty config — so a published banner (or any card edit) reached the app as nothing. The
      // config is what gets validated; the envelope is only how it travels.
      const validatePayload=raw=>normalize(raw && typeof raw==='object' && raw.config ? raw.config : raw)
      const client=createLiveControlClient({ url:()=>apiUrl('/api/account?action=live_control'), validate:validatePayload, storageKey:key })
      let unsubscribe=null
      let stopped=false
      const applyValue=value=>{
        if(!active||stopped||!value)return
        setValue(value)
        if(withStatus){clearTimeout(deadline);setStatus('ready')}
        try{localStorage.setItem(key,JSON.stringify(value))}catch{}
      }
      const poll=async()=>{
        let result=null
        try{result=await client.refresh()}catch{}
        if(!active||stopped||!result)return
        if(result.ok){applyValue(result.value);return}
        if(result.reason==='unavailable'&&!unsubscribe)unsubscribe=subscribeConfig('liveControl',event=>event.snapshot?apply(event.snapshot):fail(event.error))
      }
      poll()
      // Coming back to the screen is the trigger that matters, and so is the phone coming back online:
      // an app opened with no signal used to keep the copy it had for the rest of the session, because
      // the only retry was a background-and-return. A check that is still fresh costs no request.
      const onTrigger=()=>{try{if(document.visibilityState==='hidden')return}catch{}poll()}
      const detachTriggers=watchLiveControlTriggers({doc:typeof document==='undefined'?null:document,win:typeof window==='undefined'?null:window,onChange:onTrigger})
      return()=>{active=false;stopped=true;clearTimeout(deadline);detachTriggers();if(unsubscribe)unsubscribe()}
    }
    if(ONE_SHOT_KINDS.includes(kind)){
      // The copy on the device is enough only for a document no pack carries. A packed one asks the manifest first,
      // even while its stored copy is inside the window: that is what turns a six-hour wait into minutes.
      if(storedCopyIsEnough(kind,oneShotFresh(kind))){if(withStatus){clearTimeout(deadline);setStatus('ready')}return()=>{active=false;clearTimeout(deadline)}}
      // A document that was just refused is not asked for again inside the retry window: the answer will be the same
      // and the read is paid for by the user's free tier.
      if(refusedRecently(kind)){if(withStatus){clearTimeout(deadline);setStatus('invalid')}return()=>{active=false;clearTimeout(deadline)}}
      // A pack first: it is the only path that needs no Firestore read on the device. When no pack answers - no
      // endpoint deployed, or nothing published for this kind - the document read below runs exactly as it did, and
      // when a pack did answer the freshness mark it just set skips that read.
      lastPackCheck.set(kind,Date.now())
      readPackDocument(kind).then(packed=>{
        if(!active||!packed)return
        if(apply(snapshotOf(packed.document)))try{localStorage.setItem('rfq_config_at_'+kind,String(Date.now()))}catch{}
      }).catch(()=>{}).then(()=>{
        if(!active||oneShotFresh(kind))return
        return getDoc(doc(db,'settings',kind)).then(snapshot=>{if(apply(snapshot))try{localStorage.setItem('rfq_config_at_'+kind,String(Date.now()))}catch{}}).catch(fail)
      })
      // Coming back to the app is the moment a dashboard edit should land: the stored copy is inside the six-hour
      // window, but a packed document asks the manifest again here, and the manifest itself is cached for five
      // minutes, so a check that is still fresh costs no request at all. Only the pack path is retried - the
      // Firestore read above stays a once-per-launch read, because that is the one the free tier pays for.
      const recheckPack=()=>{
        if(!active)return
        try{if(document.visibilityState==='hidden')return}catch{}
        const at=Date.now(),last=lastPackCheck.get(kind)||0
        if(at-last<PACK_RECHECK_FLOOR_MS)return
        lastPackCheck.set(kind,at)
        readPackDocument(kind).then(packed=>{
          if(!active||!packed)return
          if(apply(snapshotOf(packed.document)))try{localStorage.setItem('rfq_config_at_'+kind,String(Date.now()))}catch{}
        }).catch(()=>{}).then(()=>{
          // A short-TTL document has no pack to revalidate it, so coming back to the app is when it asks the document
          // itself. The window above is the floor: a return inside the five minutes costs nothing.
          if(!active||!SHORT_TTL_KINDS.includes(kind)||oneShotFresh(kind))return
          return getDoc(doc(db,'settings',kind)).then(snapshot=>{if(apply(snapshot))try{localStorage.setItem('rfq_config_at_'+kind,String(Date.now()))}catch{}}).catch(()=>{})
        })
      }
      const detachPackTriggers=watchLiveControlTriggers({doc:typeof document==='undefined'?null:document,win:typeof window==='undefined'?null:window,onChange:recheckPack})
      return()=>{active=false;clearTimeout(deadline);detachPackTriggers()}
    }
    const unsubscribe=subscribeConfig(kind,event=>event.snapshot?apply(event.snapshot):fail(event.error))
    return()=>{active=false;clearTimeout(deadline);unsubscribe()}
  },[kind,key,normalize,withStatus])
  return withStatus?{value,status}:value
}
