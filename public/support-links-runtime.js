// Runtime support destinations for static pages: reads only the public settings/supportLinks
// projection (two destinations, nothing else). The full settings/pricing document is never read here.
// Links already in the HTML are the src/config.js constants and remain the fallback on any failure.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js'
import { getFirestore, doc, getDocFromServer } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js'
const STALE_INSTAPAY='instapay.me/rafeeq'
function httpsOnHosts(raw,hosts){try{const u=new URL(raw);return u.protocol==='https:'&&hosts.includes(u.hostname)?u.href:''}catch{return ''}}
function instapayUrlFor(links){const raw=String(links?.instapayHandle||'').trim();if(!raw||raw===STALE_INSTAPAY)return '';return httpsOnHosts(raw.startsWith('http')?raw:`https://${raw}`,['ipn.eg','instapay.eg','www.instapay.eg'])}
function paypalUrlFor(links){return httpsOnHosts(String(links?.paypalUrl||'').trim(),['paypal.me','www.paypal.me','paypal.com','www.paypal.com'])}
try{
  const db=getFirestore(initializeApp({apiKey:'AIzaSyCXXQBZrHaC0c1Mo6PQqF1cN3Zpk60vut8',authDomain:'rafeeq-22196.firebaseapp.com',projectId:'rafeeq-22196',storageBucket:'rafeeq-22196.firebasestorage.app',messagingSenderId:'734830815787',appId:'1:734830815787:web:3f4352b81a7b3a6a40986e',measurementId:'G-J6B6YKFM8P'}))
  const snap=await getDocFromServer(doc(db,'settings','supportLinks'))
  if(snap.exists()){
    const links=snap.data(),instapay=instapayUrlFor(links),paypal=paypalUrlFor(links)
    if(instapay)document.querySelectorAll('[data-support-link="instapay"]').forEach(a=>a.href=instapay)
    if(paypal)document.querySelectorAll('[data-support-link="paypal"]').forEach(a=>a.href=paypal)
  }
}catch{/* keep config.js fallback links already in the page */}
