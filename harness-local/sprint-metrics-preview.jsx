import AdminTransitRecords from '../src/admin/AdminTransitRecords'
import AdminFamilyGuides from '../src/admin/AdminFamilyGuides'
import React,{useState} from 'react'
import{createRoot}from'react-dom/client'
import AdminPromos from '../src/AdminPromos'
import AdminAudience from '../src/AdminAudience'
import AdminOverview from '../src/admin/AdminOverview'
import AdminDesk from '../src/AdminDesk'
import AdminCommunity from '../src/AdminCommunity'
import AdminRadar from '../src/AdminRadar'
import AdminAI from '../src/admin/AdminAI'
import AdminServices from '../src/admin/AdminServices'
import AdminSchools from '../src/admin/AdminSchools'
import AdminPrices from '../src/AdminPrices'
import {AdminReferrals} from '../src/admin/AdminGrowth'
import AdminUsers from '../src/admin/AdminUsers'
import '@fontsource/alexandria/arabic-400.css'
import '@fontsource/alexandria/arabic-700.css'
import '../src/index.css'
import {db} from '../src/firebase'
import {doc,setDoc,getDocFromServer} from 'firebase/firestore'
window.__qaTransport=async(id,value)=>{if(value)await setDoc(doc(db,'transitData',id),value);const s=await getDocFromServer(doc(db,'transitData',id));return s.exists()?s.data():null}
window.__qaFamily=async(id,value)=>{if(value)await setDoc(doc(db,'familyGuides',id),value);const s=await getDocFromServer(doc(db,'familyGuides',id));return s.exists()?s.data():null}
window.__qaSchool=async(id,value)=>{if(value)await setDoc(doc(db,'schoolsCatalog',id),value);const s=await getDocFromServer(doc(db,'schoolsCatalog',id));return s.exists()?s.data():null}
window.__qaService=async(id,value)=>{if(value)await setDoc(doc(db,'services',id),value);return (await getDocFromServer(doc(db,'services',id))).data()}
window.__qaAwardSettings=async value=>{if(value)await setDoc(doc(db,'settings','app'),value);return (await getDocFromServer(doc(db,'settings','app'))).data()}
function Lab(){const[view,setView]=useState('idle'),[key,setKey]=useState(0),[data,setData]=useState({users:[],usersLoaded:false,profilesLoaded:false,paymentsLoaded:false,sources:{users:'loading'},st:{}})
window.__qa={show:v=>{setView(v);setKey(k=>k+1)},sample:setData}
return <main className="rf-admin min-h-screen bg-paper p-4 text-ink dark:bg-night dark:text-white"><p>اختبار محلي بسجلات تجريبية، مفيش إرسال خارجي.</p><section key={key} className="mx-auto max-w-6xl">{view==='transportRecords'?<AdminTransitRecords canEdit collectionName="transitData" label="سجلات المواصلات الداخلية"/>:view==='familyGuides'?<AdminFamilyGuides canEdit/>:view==='schools'?<AdminSchools canEdit/>:view==='services'?<AdminServices canEdit/>:view==='promos'?<AdminPromos managePricing canApprove={false}/>:view==='audience'?<AdminAudience canReadTickets/>:view==='overview'?<AdminOverview allowedTabs={['tickets','promos']} d={data} canReadAuthStats aiStats={{total:0,avgMs:null,latencySamples:0,fallback:0}} proUsersCount={0} totalEgp={0} totalUsd={0} setTab={()=>{}} onRefresh={()=>{}}/>:view==='desk'?<AdminDesk onOpenUser={()=>{}}/>:view==='community'?<AdminCommunity/>:view==='radar'?<AdminRadar canPublishFamily={false} canPublishTips={false}/>:view==='ai'?<AdminAI users={[]} profiles={[]} openUser360={()=>{}} exportCsv={()=>{}}/>:view==='prices'?<AdminPrices/>:view==='referrals'?<AdminReferrals d={data} openUser360={()=>{}}/>:view==='users'?<AdminUsers d={data} loading={false} reload={()=>{}} openUser360={()=>{}} exportCsv={()=>{}}/>:<p>جاهز</p>}</section></main>}
createRoot(document.getElementById('root')).render(<Lab/> )
