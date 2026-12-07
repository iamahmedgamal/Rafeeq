// The adhan, notification-tone, smart-template and cloud-adhkar section of the panel, moved
// verbatim out of Admin.jsx so it can be rendered and reviewed on its own. The state and the save
// path still live in Admin.jsx: this receives the values and setters the section already used, and
// calls saveAllSettings, which opens the same review dialog as before. No behaviour change.
import {ADHKAR_CATS} from '../data/worship'
import { AUDIO_SETTINGS_UNREAD, AUDIO_SUMMARY_UNREAD, audioSettingsKnown } from './audioSettingsState.js'
import {APP_TONES,ADHAN_STYLES,PRAYER_VOICES,SMART_NOTIF_CATEGORIES,DEFAULT_SMART_TEMPLATES,pickAdviceTemplates,previewAdhanSound,previewRafeeqChime} from '../utils/notificationPrefs'

export default function AdminAudio({smartTemplates,setSmartTemplates,advEnabled,setAdvEnabled,advMax,setAdvMax,advQuietOn,setAdvQuietOn,advQuietFrom,setAdvQuietFrom,advQuietTo,setAdvQuietTo,advCats,setAdvCats,defaultPrayerStyle,setDefaultPrayerStyle,defaultAppTone,setDefaultAppTone,prayerAudioOverrides,setPrayerAudioOverrides,disabledTones,setDisabledTones,radioOverride,setRadioOverride,customAdhkar,setCustomAdhkar,newDhikrCat,setNewDhikrCat,newDhikrText,setNewDhikrText,newDhikrRef,setNewDhikrRef,newDhikrCount,setNewDhikrCount,newTplTitle,setNewTplTitle,newTplCat,setNewTplCat,newTplHour,setNewTplHour,newTplMin,setNewTplMin,newTplWeekday,setNewTplWeekday,newTplTab,setNewTplTab,newTplBody,setNewTplBody,updNoticeOn,setUpdNoticeOn,updText,setUpdText,saveAllSettings,inp,btn,card,settingsState}){
  const known = audioSettingsKnown(settingsState)
  return (<div className="space-y-4">
            {!known && <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{AUDIO_SETTINGS_UNREAD}</p>}
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">إدارة أصوات الأذان ونغمات الإشعارات</h2>
              <p className="rounded-xl bg-paper p-2.5 text-xs leading-6 dark:bg-night" role="status">{known ? <>ملخص: {smartTemplates.filter(t=>t.enabled!==false).length} قالب مفعّل من {smartTemplates.length} · الحد {advEnabled?advMax:0} نصيحة يوميًا{advQuietOn?` · ساعات الهدوء ${advQuietFrom} إلى ${advQuietTo}`:''}. دي إعدادات القوالب، والجدولة الفعلية بتحصل على كل جهاز، ومش بتظهر هنا.</> : AUDIO_SUMMARY_UNREAD}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">نمط تنبيه الصلاة الافتراضي للمستخدمين الجدد:</label>
                  <select className={inp} value={defaultPrayerStyle} onChange={e=>setDefaultPrayerStyle(e.target.value)}>
                    {ADHAN_STYLES.map(st=><option key={st.id} value={st.id}>{st.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">نغمة إشعارات التطبيق الافتراضية:</label>
                  <select className={inp} value={defaultAppTone} onChange={e=>setDefaultAppTone(e.target.value)}>
                    {APP_TONES.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">أصوات الصلوات الخمس (روابط بديلة اختيارية + معاينة):</p>
                {Object.entries(PRAYER_VOICES).map(([pk,pv])=><div key={pk} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="w-14 font-bold">{pv.label}</span>
                  <input className={inp+' flex-1'} dir="ltr" value={prayerAudioOverrides[pk]||''} onChange={e=>setPrayerAudioOverrides(p=>({...p,[pk]:e.target.value}))} placeholder={`افتراضي مدمج: ${pv.url}`}/>
                  <button type="button" onClick={()=>previewAdhanSound('cairo_abdulbasit','voice',undefined,pk,prayerAudioOverrides[pk])} className="rounded-xl bg-brand/10 px-2.5 py-1.5 font-bold text-brand">استماع 🔊</button>
                </div>)}
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نغمات إشعارات التطبيق المتاحة للمستخدم:</p>
                {!APP_TONES.some(t=>t.id!=='default')&&<p className="text-xs">مفيش نغمات إضافية متاحة دلوقتي — النغمة الافتراضية للموبايل بس، ومفيش نغمة تتقفل أو تتفتح من هنا.</p>}
                <div className="flex flex-wrap gap-2">
                  {APP_TONES.filter(t=>t.id!=='default').map(t=>{
                    const off=disabledTones.includes(t.id)
                    return <div key={t.id} className="flex items-center gap-1 rounded-xl border border-softgray bg-white px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night-2">
                      <button type="button" onClick={()=>previewRafeeqChime(t.id)} className="font-bold text-nile dark:text-mint">{t.label} 🔊</button>
                      <button type="button" onClick={()=>setDisabledTones(p=>off?p.filter(x=>x!==t.id):[...p,t.id])} className={'rounded-lg px-2 py-0.5 text-[10px] font-bold '+(off?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700')}>{off?'معطل':'مفعل'}</button>
                    </div>
                  })}
                </div>
              </div>
              <div><label className="mb-1 block text-xs font-bold">رابط إذاعة القرآن البديل (اختياري):</label><input className={inp} dir="ltr" value={radioOverride} onChange={e=>setRadioOverride(e.target.value)} placeholder="https://..."/></div>
              <button className={btn+' bg-brand text-white'} disabled={!known} onClick={()=>saveAllSettings('إعدادات الأصوات والإشعارات')}>حفظ إعدادات الأصوات والإشعارات</button>
            </div>

            <div className={card+' space-y-3'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-sm">إدارة قوالب ومواعيد الإشعارات الذكية التلقائية (Smart Notifications Studio)</h2>
                  <p className="text-xs text-slate-500">تعمل تلقائياً على موبايلات المستخدمين حسب المواعيد المحددة، ويمكن لكل مستخدم ضبط كل فئة (بصوت / صامت / إيقاف).</p>
                </div>
                <button type="button" onClick={()=>setSmartTemplates(DEFAULT_SMART_TEMPLATES)} className="text-xs font-bold text-rose-600 underline">استعادة القوالب الافتراضية</button>
              </div>
              <div className="grid gap-2 rounded-2xl border border-softgray bg-paper p-3 text-xs dark:border-night-line dark:bg-night sm:grid-cols-3">
                <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={advEnabled} onChange={e=>setAdvEnabled(e.target.checked)}/>تفعيل النصائح والتنبيهات الذكية</label>
                <label className="flex items-center gap-2 font-bold">الحد الأقصى في اليوم<input className={inp+' !w-16'} type="number" min="0" max="5" value={advMax} onChange={e=>setAdvMax(e.target.value)}/></label>
                <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={updNoticeOn} onChange={e=>setUpdNoticeOn(e.target.checked)}/>إشعار هادي عند صدور تحديث</label>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-3 dark:border-night-line">
                  <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={advQuietOn} onChange={e=>setAdvQuietOn(e.target.checked)}/>ساعات هدوء افتراضية للنصائح</label>
                  <label className="flex items-center gap-2 font-bold">من<input className={inp+' !w-32'} type="time" value={advQuietFrom} onChange={e=>setAdvQuietFrom(e.target.value)}/></label>
                  <label className="flex items-center gap-2 font-bold">إلى<input className={inp+' !w-32'} type="time" value={advQuietTo} onChange={e=>setAdvQuietTo(e.target.value)}/></label>
                  <p className="text-[11px] text-slate-500 sm:col-span-3">دي القيم الافتراضية لمن لم يضبط ساعاته بنفسه. اختيار المستخدم المحفوظ على جهازه بيغلبها. الصلاة وتذكيراته بره الموضوع.</p>
                </div>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-5 dark:border-night-line">
                  {[['smartAdhkar','الأذكار'],['smartFasting','الصيام'],['smartServices','الخدمات'],['smartFamily','الأسرة'],['smartGeneral','عام']].map(([k,l])=><label key={k} className="flex flex-col gap-1 font-bold">{l}<select className={inp} value={advCats[k]} onChange={e=>setAdvCats(c=>({...c,[k]:e.target.value}))}><option value="sound">بصوت</option><option value="silent">صامت</option><option value="off">إيقاف</option></select></label>)}
                  <p className="text-[11px] text-slate-500 sm:col-span-5">الحالة الافتراضية لكل نوع نصائح لمن لم يختر بنفسه. اختيار المستخدم المحفوظ بيغلبها.</p>
                </div>
                <label className="flex flex-col gap-1 font-bold sm:col-span-3">نص إشعار التحديث (اختياري، 100 حرف، استخدم {'{version}'} للإصدار)<input className={inp} maxLength={100} value={updText} onChange={e=>setUpdText(e.target.value)} placeholder="الإصدار {version} جاهز. افتح رفيق وحدّث من حسابي."/></label>
                <p className="text-[11px] text-slate-500 sm:col-span-3">الصلاة وتذكيرات المستخدم نفسه (دوا وأسرة ووثائق) مش بتتأثر بالإعدادات دي. اضغط «حفظ إعدادات الأصوات والإشعارات» اللي فوق عشان تتطبق.</p>
              </div>
              {(()=>{
                const on=smartTemplates.filter(t=>t&&t.enabled!==false)
                const kept=pickAdviceTemplates(on,Math.max(0,Number(advMax)||0))
                const dropped=on.filter(t=>!kept.includes(t))
                return <p role="status" className={'rounded-xl px-3 py-2 text-[11px] font-bold '+(dropped.length?'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200':'bg-mint-wash text-nile dark:bg-brand/15 dark:text-mint')}>
                  التطبيق يرسل حد أقصى {advMax} نصائح في اليوم للمستخدم (مواقيت الصلاة وتذكيرات المستخدم نفسه مش محسوبة)، {advQuietOn?<>وبيوقفها بين {advQuietFrom} و{advQuietTo} ما لم يغيّر المستخدم ساعاته أو يقفل الهدوء،</>:<>وساعات الهدوء الافتراضية مقفولة (المستخدم يقدر يفعّلها)،</>} والحالة الافتراضية لكل فئة زي ما محدد فوق ومن غير ما المستخدم يختار.
                  {dropped.length?` القوالب دي لن تُرسل في الأيام المزدحمة: ${dropped.map(t=>t.title||t.id).join('، ')}.`:' كل القوالب المفعّلة داخل الحد.'}
                </p>
              })()}
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                {smartTemplates.map((tpl,idx)=>(
                  <div key={tpl.id||idx} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-2 dark:border-night-line dark:bg-night">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-brand/15 px-2 py-0.5 text-[10px] font-extrabold text-brand dark:text-mint">{(SMART_NOTIF_CATEGORIES.find(c=>c.key===tpl.cat)||{}).label||tpl.cat}</span>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 font-bold text-[11px]">
                          <input type="checkbox" className="accent-brand" checked={tpl.enabled!==false} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,enabled:e.target.checked}:x))}/> مفعل
                        </label>
                        <button type="button" onClick={()=>setSmartTemplates(p=>p.filter((_,i)=>i!==idx))} className="text-rose-600 font-bold text-[11px]">حذف</button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input className={inp+' sm:col-span-2'} value={tpl.title||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,title:e.target.value}:x))} placeholder="عنوان الإشعار"/>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold">الساعة:</span>
                        <input type="number" min="0" max="23" className={inp} dir="ltr" value={tpl.hour??8} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,hour:Number(e.target.value)||0}:x))}/>
                        <span>:</span>
                        <input type="number" min="0" max="59" className={inp} dir="ltr" value={tpl.minute??0} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,minute:Number(e.target.value)||0}:x))}/>
                      </div>
                      <select className={inp} value={tpl.targetTab||'worship'} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,targetTab:e.target.value}:x))}>
                        {[['worship','يفتح: صلاتك والأذكار'],['family','يفتح: بيتك وولادك'],['services','يفتح: ورقك والمصالح'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات'],['community','يفتح: المجتمع']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                      </select>
                    </div>
                    <input className={inp} value={tpl.body||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,body:e.target.value}:x))} placeholder="نص الإشعار"/>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-dashed border-brand/40 bg-mint-wash/30 p-3 space-y-2 dark:bg-brand/10">
                <p className="text-xs font-extrabold text-nile dark:text-mint">+ إضافة قالب إشعار ذكي متكرر جديد</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <select className={inp} value={newTplCat} onChange={e=>setNewTplCat(e.target.value)}>
                    {SMART_NOTIF_CATEGORIES.map(c=><option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                  <select className={inp} value={newTplWeekday} onChange={e=>setNewTplWeekday(e.target.value)}>
                    {[['0','يومياً'],['1','كل أحد (تذكير صيام الاثنين)'],['4','كل أربعاء (تذكير صيام الخميس)'],['6','كل جمعة (الكهف والصلاة على النبي)']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <input type="number" min="0" max="23" className={inp} dir="ltr" value={newTplHour} onChange={e=>setNewTplHour(e.target.value)} placeholder="ساعة (0-23)"/>
                    <span>:</span>
                    <input type="number" min="0" max="59" className={inp} dir="ltr" value={newTplMin} onChange={e=>setNewTplMin(e.target.value)} placeholder="دقيقة"/>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input className={inp+' sm:col-span-2'} value={newTplTitle} onChange={e=>setNewTplTitle(e.target.value)} placeholder="عنوان الإشعار الذكي"/>
                  <select className={inp} value={newTplTab} onChange={e=>setNewTplTab(e.target.value)}>
                    {[['worship','يفتح: صلاتك والأذكار'],['family','يفتح: بيتك وولادك'],['services','يفتح: ورقك والمصالح'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات']].map(([k,l])=><option key={k} value={k}>{l}</option>)}
                  </select>
                </div>
                <input className={inp} value={newTplBody} onChange={e=>setNewTplBody(e.target.value)} placeholder="نص الإشعار الذكي..."/>
                <button type="button" onClick={()=>{
                  if(!newTplTitle.trim()||!newTplBody.trim())return
                  setSmartTemplates(p=>[...p,{id:'tpl_'+Date.now(),cat:newTplCat,enabled:true,hour:Number(newTplHour)||8,minute:Number(newTplMin)||0,weekday:Number(newTplWeekday)||0,title:newTplTitle.trim(),body:newTplBody.trim(),targetTab:newTplTab}])
                  setNewTplTitle('');setNewTplBody('')
                }} className={btn+' bg-nile text-white text-xs'}>+ إضافة للقوالب الذكية</button>
              </div>
              <button className={btn+' bg-brand text-white'} disabled={!known} onClick={()=>saveAllSettings('قوالب الإشعارات الذكية')}>حفظ ومزامنة قوالب الإشعارات الذكية</button>
            </div>

            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">📿 إدارة الأذكار والأدعية السحابية (Adhkar & Istikhara Manager)</h2>
              <p className="text-xs text-slate-500">أضف أذكاراً أو أدعية جديدة لتظهر فوراً لجميع المستخدمين داخل قسم «صلاتك ← الأذكار» دون الحاجة لتحديث التطبيق.</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <select className={inp} value={newDhikrCat} onChange={e=>setNewDhikrCat(e.target.value)}>
                  {ADHKAR_CATS.map(c=><option key={c} value={c}>{c}</option>)}
                </select>
                <input type="number" min="1" max="100" className={inp} value={newDhikrCount} onChange={e=>setNewDhikrCount(e.target.value)} placeholder="عدد التكرار (مثلاً 1 أو 3)"/>
                <input className={inp} value={newDhikrRef} onChange={e=>setNewDhikrRef(e.target.value)} placeholder="المصدر / الفضل (مثلاً: صحيح مسلم)"/>
              </div>
              <textarea rows={2} className={inp} value={newDhikrText} onChange={e=>setNewDhikrText(e.target.value)} placeholder="نص الذكر أو الدعاء بالتشكيل..."/>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={()=>{
                  if(!newDhikrText.trim())return
                  setCustomAdhkar(p=>[...p,{id:'dhk_'+Date.now(),cat:newDhikrCat,text:newDhikrText.trim(),count:Math.max(1,Number(newDhikrCount)||1),ref:newDhikrRef.trim()||'أذكار رفيق'}])
                  setNewDhikrText('');setNewDhikrRef('');setNewDhikrCount('1')
                }} className={btn+' bg-nile text-white text-xs'}>+ إضافة الذكر للقائمة</button>
                <button type="button" disabled={!known} onClick={()=>saveAllSettings('الأذكار السحابية')} className={btn+' bg-brand text-white text-xs'}>حفظ ونشر الأذكار السحابية ({customAdhkar.length})</button>
              </div>
              {customAdhkar.length>0&&<div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
                {customAdhkar.map(item=>(
                  <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-brand">[{item.cat}]</span> <span className="truncate">{item.text}</span> <span className="text-[10px] text-slate-400">({item.count}× · {item.ref})</span>
                    </div>
                    <button type="button" onClick={()=>setCustomAdhkar(p=>p.filter(x=>x.id!==item.id))} className="text-rose-600 font-bold">حذف</button>
                  </div>
                ))}
              </div>}
            </div>
          </div>)
}
