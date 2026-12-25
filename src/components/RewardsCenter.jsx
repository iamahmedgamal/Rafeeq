import { useEffect, useRef, useState } from 'react'
import { askConfirm } from '../utils/askConfirm'
import { adminApi } from '../admin/api'
import { serverErrorText } from '../admin/serverErrorText'
import { auth } from '../firebase'
import { onAuthStateChanged } from 'firebase/auth'
import { cosmeticTargets } from '../utils/cosmetics'
import AvatarSvg from './AvatarSvg'
import { ChevronDown, Trophy } from 'lucide-react'

// Muse, 17 Dec: the rewards store lives in Profile only; the contributors
// leaderboard stays in Community. One component, one surface each — the two
// are never tabbed together again.
export default function RewardsCenter({ lang='ar', surface='profile' }) {
  const en=lang==='en'
  const t=(ar,eng)=>en?eng:ar
  const [opened,setOpened]=useState(false)
  const [authorized,setAuthorized]=useState(()=>!!auth.currentUser?.email)
  const view=surface==='community'?'board':'store'
  const [period,setPeriod]=useState('month')
  const [data,setData]=useState(null)
  const [storeError,setStoreError]=useState(false)
  const [storeAttempt,setStoreAttempt]=useState(0)
  const [board,setBoard]=useState(null)
  const [boardBusy,setBoardBusy]=useState(false)
  const boardEpoch=useRef(0)
  const boardLock=useRef(false)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const lock=useRef(false)
  const retry=useRef(null)
  const choice='rf-tap min-h-11 rounded-xl border border-line px-3 py-2 text-sm font-semibold aria-pressed:border-brand aria-pressed:bg-mint-wash aria-pressed:text-brand dark:border-night-line dark:aria-pressed:bg-brand/15 dark:aria-pressed:text-mint'
  useEffect(()=>onAuthStateChanged(auth,user=>{setAuthorized(!!user?.email);setData(null);setBoard(null)}),[])
  useEffect(()=>{
    if(!opened||!authorized)return
    let active=true
    setData(null);setStoreError(false)
    adminApi('/api/community',{action:'points_store'}).then(result=>{
      if(!active)return
      if(result.ok)setData(result)
      else setStoreError(true)
    }).catch(()=>{if(active)setStoreError(true)})
    return()=>{active=false}
  },[opened,authorized,storeAttempt])
  const loadBoard=async(cursor,epoch)=>{
    if(boardLock.current)return
    boardLock.current=true;setBoardBusy(true);setMessage('')
    try{
      const page=await adminApi('/api/community',{action:'points_board',period,cursor})
      if(epoch!==boardEpoch.current)return
      if(!page.ok){setMessage(serverErrorText(lang==='en'?'en':'ar',page.code,page.error));return}
      setBoard(previous=>({rows:cursor?[...(previous?.rows||[]),...page.rows]:page.rows,next:page.next===cursor?null:page.next}))
    }catch{
      if(epoch===boardEpoch.current)setMessage(t('تعذر تحميل الترتيب.','Could not load the leaderboard.'))
    }finally{
      if(epoch===boardEpoch.current){boardLock.current=false;setBoardBusy(false)}
    }
  }
  useEffect(()=>{
    const epoch=++boardEpoch.current
    boardLock.current=false;setBoardBusy(false)
    if(!opened||!authorized||view!=='board')return
    setBoard(null);loadBoard(null,epoch)
    return()=>{boardEpoch.current++;boardLock.current=false}
    // Period/auth/open changes invalidate a previous read; one page per user action.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[opened,authorized,view,period])
  const submit=async(body,refresh=true)=>{
    if(lock.current)return
    lock.current=true;setBusy(true);setMessage('')
    try{
      const out=await adminApi('/api/community',body)
      const refreshQuote=out.code==='reward_quote_changed'||out.code==='reward_quote_required'
      if(refreshQuote)retry.current=null
      if((out.ok&&refresh)||refreshQuote){
        const latest=await adminApi('/api/community',{action:'points_store'})
        if(latest.ok){setData(latest);setStoreError(false);}
        else {setData(null);setStoreError(true)}
      }
      // The server answers with a code, so the screen translates it: printing `error` raw put the server's own
      // Arabic inside the English screen (22 Dec 2026).
      setMessage(out.ok?t('تم الحفظ.','Saved.'):serverErrorText(lang==='en'?'en':'ar',out.code,out.error))
      return out.ok
    }finally{lock.current=false;setBusy(false)}
  }
  return <section className="space-y-3 rounded-2xl border border-line bg-white p-3.5 dark:border-night-line dark:bg-night-2">
    <button type="button" aria-expanded={opened} onClick={()=>setOpened(!opened)} className="flex min-h-11 w-full items-center gap-3 text-start text-sm font-bold text-nile dark:text-white">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-mint-wash text-brand dark:bg-brand/15 dark:text-mint"><Trophy size={17} aria-hidden="true"/></span>
      <span className="flex-1">{surface==='community'?t('ترتيب المساهمين','Contributors leaderboard'):t('متجر المكافآت','Rewards store')}</span>
      <ChevronDown size={17} className={opened?'rotate-180':''} aria-hidden="true"/>
    </button>
    {opened&&(!authorized?<p className="text-sm">{t('سجّل دخول بجوجل عشان تتابع نقاطك.','Sign in with Google to see your points.')}</p>:<>
      {storeError?<div role="alert" className="space-y-2 text-sm"><p>{t('تعذر تحميل رصيدك والمكافآت. الرصيد مش متاح دلوقتي — أعد التحميل قبل أي استبدال.','Could not load your balance and rewards. Your balance is not available right now — reload before redeeming.')}</p><button type="button" className={choice} onClick={()=>setStoreAttempt(value=>value+1)}>{t('إعادة التحميل','Retry loading')}</button></div>:!data&&<p role="status" className="text-sm">{t('جاري تحميل رصيدك والمكافآت…','Loading your balance and rewards…')}</p>}
      {data&&<div className="space-y-2 text-sm">
        <dl className="grid grid-cols-2 gap-2">{[[t('رصيد المكافآت','Reward balance'),data.balance],[t('السمعة','Reputation XP'),data.xp]].map(([label,value])=><div key={label} className="rounded-xl bg-paper p-2.5 dark:bg-night"><dt className="text-xs">{label}</dt><dd className="mt-1 text-lg font-bold">{value}</dd></div>)}</dl>
        {surface==='community'&&<label className="flex items-center gap-2"><input type="checkbox" disabled={busy} checked={data.visible} onChange={e=>submit({action:'points_visibility',visible:e.target.checked})}/>{t('إظهار اسم المستخدم في الترتيب','Show my username on the leaderboard')}</label>}
      </div>}
      {view==='store'&&(data?(data.rewards.length?<div className="space-y-3 text-sm">
        {data.rewards.map(row=>{
          const preview=cosmeticTargets(row.kind).find(item=>item.id===row.target)
          return <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-paper p-3 dark:bg-night">
            <div>{row.kind==='avatar'&&<AvatarSvg avatarId={row.target} size="sm"/>}{row.kind==='frame'&&<AvatarSvg avatarId="av_1" frameId={row.target} size="sm"/>}{preview?.icon||preview?.symbol||''}{preview?.preview&&<span aria-hidden="true" style={{background:preview.preview}} className="me-2 inline-block h-4 w-4 rounded-full"/>}<b>{(en&&row.titleEn)||row.title}</b><p>{preview?.label} · {row.days} {t('يوم','days')} · {row.cost} {t('نقطة','points')}</p></div>
            {!row.revision&&<p role="status">{t('حدّث التطبيق أو المتجر قبل الاستبدال.','Update the app or store before redeeming.')}</p>}
            <button type="button" disabled={busy||!row.revision||data.balance<row.cost||data.xp<row.minXp} onClick={async()=>{
              if(!(await askConfirm({message:t(`متأكد إنك عايز تبدّل ${row.cost} نقطة بـ«${row.title}» لمدة ${row.days} يوم؟`,`Redeem ${row.cost} points for “${row.titleEn||row.title}” for ${row.days} days?`),confirmText:t('استبدال','Redeem')})))return
              if(!retry.current||retry.current.rewardId!==row.id)retry.current={rewardId:row.id,requestId:crypto.randomUUID()}
              if(await submit({action:'points_redeem',...retry.current,expectedCost:row.cost,expectedRevision:row.revision}))retry.current=null
            }} className="rounded-xl bg-brand px-3 py-2 font-bold text-white disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400">{t('استبدال','Redeem')}</button>
          </div>
        })}
      </div>:<p>{t('مفيش مكافآت متاحة دلوقتي.','No rewards available right now.')}</p>):!message&&<p role="status">{t('جاري تحميل المتجر…','Loading rewards…')}</p>)}
      {view==='board'&&<div className="space-y-2 text-sm">
        <div className="flex flex-wrap gap-2">{[['month',t('الشهر الحالي','This month')],['all',t('من البداية','All time')]].map(([key,label])=><button type="button" key={key} aria-pressed={period===key} onClick={()=>{if(period!==key){setBoard(null);setMessage('');setPeriod(key)}}} className={choice}>{label}</button>)}</div>
        {board?(board.rows.length?<ol className="list-inside list-decimal space-y-1">{board.rows.map(row=><li key={row.name} className="rounded-lg bg-paper p-2 dark:bg-night"><bdi>@{row.name}</bdi> · {row.xp} XP</li>)}</ol>:<p>{board.next?t('لسه مفيش مساهمين ظاهرين في الجزء ده.','No visible contributors in this page yet.'):t('مفيش مساهمين ظاهرين في الفترة دي.','No visible contributors in this period.')}</p>):!message&&<p role="status">{t('جاري تحميل الترتيب…','Loading leaderboard…')}</p>}
        {board?.next&&<p role="status">{t('الترتيب المعروض جزئي. كمّل لو عايز تشوف مساهمين أكتر.','The leaderboard shown is partial. Continue to look for more contributors.')}</p>}
        {board?.next&&<button type="button" className={choice} disabled={boardBusy} onClick={()=>loadBoard(board.next,boardEpoch.current)}>{boardBusy?t('جارٍ التحميل…','Loading…'):t('عرض المزيد من الترتيب','Continue leaderboard')}</button>}
        {!board&&message&&<button type="button" className={choice} disabled={boardBusy} onClick={()=>loadBoard(null,boardEpoch.current)}>{t('إعادة التحميل','Retry loading')}</button>}
      </div>}
    </>)}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </section>
}

