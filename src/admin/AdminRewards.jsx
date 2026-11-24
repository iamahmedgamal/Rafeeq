import BestAnswerPolicySettings from './BestAnswerPolicySettings'
import { useEffect, useState } from 'react'
import { cosmeticTargets, COSMETIC_KINDS } from '../utils/cosmetics'
import { adminApi } from './api'
import { Button, Card, inputCls, PageHeader } from './ui'

const empty={title:'',titleEn:'',kind:'theme',target:'royal_gold',cost:20,days:7,stock:0,perUser:1,minXp:0,enabled:false}
const fields={cost:'تكلفة النقاط',days:'مدة التفعيل بالأيام',stock:'الكمية الكلية (صفر بدون حد)',perUser:'حد مرات الاستبدال لكل حساب',minXp:'الحد الأدنى للسمعة'}
export default function AdminRewards(){
  const [draft,setDraft]=useState(empty)
  const [grant,setGrant]=useState({uid:'',kind:'avatar',target:'av_vip_1',days:30})
  const [id,setId]=useState('')
  const [rows,setRows]=useState([])
  const [redemptions,setRedemptions]=useState([])
  const [status,setStatus]=useState('')
  const [busy,setBusy]=useState(true)
  const load=async()=>{
    const data=await adminApi('/api/community',{action:'points_catalog_list'})
    if(data.ok){setRows(data.rows);setRedemptions(data.redemptions)}
    else setStatus(data.error)
    setBusy(false)
  }
  useEffect(()=>{load()},[])
  const save=async e=>{
    e.preventDefault()
    if(busy)return
    setBusy(true)
    const data=await adminApi('/api/community',{action:'points_catalog_save',id,value:draft})
    setStatus(data.ok?'تم حفظ المكافأة.':data.error)
    if(data.ok){setId('');setDraft(empty);await load()}
    else setBusy(false)
  }
  const targets=cosmeticTargets(draft.kind)
  const give=async event=>{
    event.preventDefault()
    if(busy)return
    setBusy(true)
    try{
      const result=await adminApi('/api/community',{action:'points_catalog_grant',...grant})
      setStatus(result.ok?'اتسجلت المنحة لحد '+result.expiresAt.slice(0,10):result.error)
    }finally{setBusy(false)}
  }
  return <div className="space-y-4">
    <PageHeader title="متجر المكافآت" subtitle="مكافآت رقمية بالنقاط. التفعيل داخل التطبيق بيحترم مدة الاستبدال."/>
    <BestAnswerPolicySettings/>
    <Card title={id?'تعديل المكافأة':'مكافأة جديدة'}>
      <form onSubmit={save} className="grid gap-2 sm:grid-cols-2">
        {['title','titleEn'].map((key,index)=><label key={key} className="grid gap-1 text-sm">{index?'الاسم بالإنجليزي':'الاسم بالعربي'}<input maxLength={80} className={inputCls} required={!index} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/></label>)}
        <label className="grid gap-1 text-sm">النوع<select className={inputCls} value={draft.kind} onChange={e=>setDraft(d=>({...d,kind:e.target.value,target:cosmeticTargets(e.target.value)[0].id}))}>{Object.entries(COSMETIC_KINDS).map(([kind,label])=><option key={kind} value={kind}>{label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">التخصيص<select className={inputCls} value={draft.target} onChange={e=>setDraft(d=>({...d,target:e.target.value}))}>{targets.map(row=><option key={row.id} value={row.id}>{row.label}</option>)}</select></label>
        {Object.entries(fields).map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input type="number" min={['stock','minXp'].includes(key)?0:1} required className={inputCls} value={draft[key]} onChange={e=>setDraft(d=>({...d,[key]:Number(e.target.value)}))}/></label>)}
        {[['seasonStart','بداية الموسم'],['seasonEnd','نهاية الموسم']].map(([key,label])=><label key={key} className="grid gap-1 text-sm">{label}<input type="date" className={inputCls} value={draft[key]||''} onChange={event=>setDraft(value=>({...value,[key]:event.target.value}))}/></label>)}
        <label><input type="checkbox" checked={draft.enabled} onChange={e=>setDraft(d=>({...d,enabled:e.target.checked}))}/> ظاهرة ومتاحة للاستبدال</label>
        <div className="flex gap-2"><Button type="submit" variant="primary" disabled={busy}>حفظ</Button><Button onClick={()=>{setId('');setDraft(empty)}}>مسودة جديدة</Button></div>
      </form>
      {status&&<p role="status" className="mt-3 text-sm">{status}</p>}
    </Card>
    <Card title="منحة حصرية">
      <form onSubmit={give} className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">معرّف حساب المستخدم<input className={inputCls} required value={grant.uid} onChange={event=>setGrant(value=>({...value,uid:event.target.value.trim()}))} dir="ltr"/></label>
        <label className="grid gap-1 text-sm">نوع المنحة<select className={inputCls} value={grant.kind} onChange={event=>setGrant(value=>({...value,kind:event.target.value,target:cosmeticTargets(event.target.value,true)[0].id}))}><option value="avatar">أفاتار</option><option value="frame">إطار</option></select></label>
        <label className="grid gap-1 text-sm">التخصيص<select className={inputCls} value={grant.target} onChange={event=>setGrant(value=>({...value,target:event.target.value}))}>{cosmeticTargets(grant.kind,true).map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <label className="grid gap-1 text-sm">المدة بالأيام<input className={inputCls} type="number" min="1" max="365" required value={grant.days} onChange={event=>setGrant(value=>({...value,days:Number(event.target.value)}))}/></label>
        <Button type="submit" variant="primary" disabled={busy}>سجّل المنحة</Button>
      </form>
    </Card>
    <Card title="المكافآت">{rows.map(row=><div className="flex items-center justify-between gap-2 py-1 text-sm" key={row.id}><span>{row.title} · {row.enabled?'متاحة':'مخفية'} · {row.redeemed||0} استبدال</span><Button onClick={()=>{setId(row.id);setDraft(row)}}>تعديل</Button></div>)}</Card>
    <Card title="آخر عمليات الاستبدال">{redemptions.map(row=><p className="break-all py-1 text-sm" key={row.id}><bdi>{row.rewardId}</bdi> · {row.cost} نقطة · <bdi>{row.at}</bdi></p>)}</Card>
  </div>
}
