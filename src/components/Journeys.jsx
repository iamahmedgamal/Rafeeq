import {useEffect,useState} from 'react'
import {Baby,Check,ChevronLeft,GraduationCap,Heart,Plane,Route,Wallet} from 'lucide-react'
import {addAchievement} from '../utils/lifeStore'

// كل خطوة: t = النص، svc = خدمة حكومية تفتح صفحتها، portal = قسم في التطبيق، من غير الاتنين تبقى خطوة إرشادية
export const JOURNEYS=[
  {id:'newborn',t:'مولود جديد',d:'من الولادة لحد أول التطعيمات',I:Baby,steps:[
    {t:'خد إخطار الولادة من المستشفى أو الطبيب'},
    {t:'استخرج شهادة ميلاد المولود',svc:'birth-cert'},
    {t:'سجّل الطفل وابدأ جدول التطعيمات',portal:'family'},
    {t:'ضيف المولود لبطاقة التموين',svc:'ration-card'},
    {t:'جواز سفر للطفل (لو هتسافر)',svc:'passport'}]},
  {id:'school',t:'تقديم مدرسة',d:'الأوراق والبوابات والتجهيز',I:GraduationCap,steps:[
    {t:'شهادة ميلاد الطفل',svc:'birth-cert'},
    {t:'تأكد إن بطاقة ولي الأمر سارية',svc:'id-card'},
    {t:'اعرف المدارس وبوابات التقديم',portal:'schools'},
    {t:'راجع تطعيمات الطفل وسجّلها',portal:'family'},
    {t:'اسأل المدرسة نفسها عن الشروط وموعد التقديم'}]},
  {id:'renew',t:'تجديد الأوراق الأساسية',d:'بطاقة وجواز ورخصة',I:Wallet,steps:[
    {t:'تجديد بطاقة الرقم القومي',svc:'id-card'},
    {t:'تجديد جواز السفر',svc:'passport-renew'},
    {t:'تجديد رخصة القيادة',svc:'driving-renew'},
    {t:'احفظ نسخ الأوراق الجديدة في الخزنة',portal:'vault'}]},
  {id:'travel',t:'استعداد للسفر للخارج',d:'من الجواز للسفارة',I:Plane,steps:[
    {t:'جواز سفر ساري',svc:'passport'},
    {t:'موقف التجنيد (للذكور)',svc:'military-cert'},
    {t:'تصريح سفر لو مطلوب',svc:'travel-permit'},
    {t:'فيش وتشبيه لو الجهة الأجنبية طلبته',svc:'criminal-record'},
    {t:'راجع خدمات سفارة بلد الوجهة',portal:'abroad'}]},
  {id:'marriage',t:'زواج جديد',d:'الوثيقة وتحديث الأوراق',I:Heart,steps:[
    {t:'وثيقة الزواج',svc:'marriage-doc'},
    {t:'تحديث الحالة الاجتماعية في البطاقة',svc:'id-card'},
    {t:'تغيير محل الإقامة لو اتغير',svc:'address-change'},
    {t:'إضافة الزوجة أو الزوج لبطاقة التموين',svc:'ration-card'}]}
]
const KEY='rafeeq_journeys_v1'
const rd=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}

export default function Journeys({openService,openPortal}){
  const [prog,setProg]=useState(rd),[cur,setCur]=useState(null),[saved,setSaved]=useState('')
  useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(prog))}catch{}},[prog])
  const doneOf=j=>j.steps.filter((_,i)=>prog[j.id]?.[i]).length
  const toggle=(j,i)=>setProg(p=>({...p,[j.id]:{...(p[j.id]||{}),[i]:!p[j.id]?.[i]}}))
  const j=JOURNEYS.find(x=>x.id===cur)
  if(j){const n=doneOf(j),all=n===j.steps.length
    return <div className="space-y-3" dir="rtl">
      <div className="flex items-center gap-2 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]"><button onClick={()=>{setCur(null);setSaved('')}} className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold dark:bg-slate-700">رجوع</button><h2 className="flex-1 text-sm font-bold">{j.t}</h2><span className="text-xs font-bold text-[#0F7A68] dark:text-emerald">{n}/{j.steps.length}</span></div>
      <div className="relative space-y-0 rounded-3xl bg-white p-4 shadow-sm dark:bg-[#103238]">
        {j.steps.map((s,i)=>{const on=!!prog[j.id]?.[i];return <div key={i} className="flex gap-3">
          <div className="flex flex-col items-center"><button onClick={()=>toggle(j,i)} aria-label="تم" className={'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 '+(on?'border-[#168B78] bg-[#168B78] text-white':'border-slate-300')}>{on&&<Check size={15}/>}</button>{i<j.steps.length-1&&<div className="my-1 w-0.5 flex-1 bg-[#BDE5D9]"/>}</div>
          <div className="min-w-0 flex-1 pb-5"><p className={'text-sm font-semibold '+(on?'line-through opacity-60':'')}>{s.t}</p>
            {(s.svc||s.portal)&&<button onClick={()=>s.svc?openService(s.svc):openPortal(s.portal)} className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#168B78]/10 px-2.5 py-1 text-[11px] font-bold text-[#0F7A68] dark:text-emerald">{s.svc?'افتح الخدمة':'افتح القسم'}<ChevronLeft size={13}/></button>}</div>
        </div>})}
      </div>
      {all&&<div className="space-y-2 rounded-3xl bg-[#F4B942]/20 p-4 text-sm"><p className="font-bold">خلصت الرحلة دي. مبروك.</p>
        <button disabled={!!saved} onClick={()=>{addAchievement('خلصت رحلة: '+j.t,'المستندات');setSaved('اتسجلت في إنجازاتك.')}} className="rounded-xl bg-[#B18A43] px-4 py-2 text-xs font-bold text-white disabled:opacity-60">{saved||'سجّلها في إنجازاتك'}</button></div>}
      <p className="px-1 text-[11px] leading-6 text-slate-500">الخطوات إرشادية. افتح كل خدمة عشان تشوف الأوراق والرسوم لحالتك بالظبط.</p>
    </div>}
  return <div className="space-y-3" dir="rtl">
    <div className="rounded-[28px] bg-[#123F46] p-5 text-white shadow-sm"><div className="flex items-center gap-2 text-[#BDE5D9]"><Route size={19}/><span className="text-xs font-bold">اعرف جهّز ووصّل</span></div>
      <h2 className="mt-2 text-xl font-bold">رحلات الحياة</h2><p className="mt-1 text-xs leading-6 text-white/75">اختار اللي بتمر بيه، ورفيق يرتبلك الخطوات من أول ورقة لآخر مكتب.</p></div>
    {JOURNEYS.map(x=>{const n=doneOf(x),pct=Math.round(n/x.steps.length*100);return <button key={x.id} onClick={()=>setCur(x.id)} className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-right shadow-sm dark:bg-[#103238]">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#168B78]/10 text-[#168B78]"><x.I size={22}/></span>
      <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{x.t}</span><span className="block text-[11px] text-slate-500">{x.d}</span><span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700"><span className="block h-full rounded-full bg-[#168B78]" style={{width:pct+'%'}}/></span></span>
      <span className="text-[11px] font-bold tabular-nums text-slate-500">{n}/{x.steps.length}</span></button>})}
  </div>
}
