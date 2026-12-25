// The adhan, notification-tone, smart-template and cloud-adhkar section of the panel, moved
// verbatim out of Admin.jsx so it can be rendered and reviewed on its own. The state and the save
// path still live in Admin.jsx: this receives the values and setters the section already used, and
// calls saveAllSettings, which opens the same review dialog as before. No behaviour change.
import {ADHKAR_CATS} from '../data/worship'
import { AUDIO_SETTINGS_UNREAD, AUDIO_SUMMARY_UNREAD, audioSettingsKnown } from './audioSettingsState.js'
import {APP_TONES,ADHAN_STYLES,PRAYER_VOICES,SMART_NOTIF_CATEGORIES,DEFAULT_SMART_TEMPLATES,pickAdviceTemplates,previewAdhanSound,previewRafeeqChime} from '../utils/notificationPrefs'
import { adminDir, adminText } from './adminI18n'
import { confirmAction } from './confirmAction'

export default function AdminAudio({smartTemplates,setSmartTemplates,advEnabled,setAdvEnabled,advMax,setAdvMax,advQuietOn,setAdvQuietOn,advQuietFrom,setAdvQuietFrom,advQuietTo,setAdvQuietTo,advCats,setAdvCats,defaultPrayerStyle,setDefaultPrayerStyle,defaultAppTone,setDefaultAppTone,prayerAudioOverrides,setPrayerAudioOverrides,disabledTones,setDisabledTones,radioOverride,setRadioOverride,customAdhkar,setCustomAdhkar,newDhikrCat,setNewDhikrCat,newDhikrText,setNewDhikrText,newDhikrRef,setNewDhikrRef,newDhikrCount,setNewDhikrCount,newTplTitle,setNewTplTitle,newTplCat,setNewTplCat,newTplHour,setNewTplHour,newTplMin,setNewTplMin,newTplWeekday,setNewTplWeekday,newTplTab,setNewTplTab,newTplBody,setNewTplBody,updNoticeOn,setUpdNoticeOn,updText,setUpdText,saveAllSettings,inp,btn,card,settingsState,lang='ar'}){
  const at=(ar,vars)=>adminText(lang,ar,vars)
  const known = audioSettingsKnown(settingsState)
  return (<div className="space-y-4" dir={adminDir(lang)}>
            {!known && <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold leading-6 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">{at(AUDIO_SETTINGS_UNREAD)}</p>}
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">{at('إدارة أصوات الأذان ونغمات الإشعارات')}</h2>
              <p className="rounded-xl bg-paper p-2.5 text-xs leading-6 dark:bg-night" role="status">{known ? at('ملخص: {on} قالب مفعّل من {total} · الحد {max} نصيحة يوميًا{quiet}. دي إعدادات القوالب، والجدولة الفعلية بتحصل على كل جهاز، ومش بتظهر هنا.',{on:smartTemplates.filter(t=>t.enabled!==false).length,total:smartTemplates.length,max:advEnabled?advMax:0,quiet:advQuietOn?at(' · ساعات الهدوء {from} إلى {to}',{from:advQuietFrom,to:advQuietTo}):''}) : at(AUDIO_SUMMARY_UNREAD)}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold"><span className="mb-1 block">{at('نمط تنبيه الصلاة الافتراضي للمستخدمين الجدد:')}</span>
                  <select className={inp} value={defaultPrayerStyle} onChange={e=>setDefaultPrayerStyle(e.target.value)}>
                    {ADHAN_STYLES.map(st=><option key={st.id} value={st.id}>{at(st.label)}</option>)}
                  </select></label>
                </div>
                <div>
                  <label className="block text-xs font-bold"><span className="mb-1 block">{at('نغمة إشعارات التطبيق الافتراضية:')}</span>
                  <select className={inp} value={defaultAppTone} onChange={e=>setDefaultAppTone(e.target.value)}>
                    {APP_TONES.map(t=><option key={t.id} value={t.id}>{at(t.label)}</option>)}
                  </select></label>
                </div>
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at('أصوات الصلوات الخمس (روابط بديلة اختيارية + معاينة):')}</p>
                {Object.entries(PRAYER_VOICES).map(([pk,pv])=><div key={pk} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="w-14 font-bold">{at(pv.label)}</span>
                  <input aria-label={at('رابط صوت {name} البديل (اختياري)',{name:at(pv.label)})} className={inp+' flex-1'} dir="ltr" value={prayerAudioOverrides[pk]||''} onChange={e=>setPrayerAudioOverrides(p=>({...p,[pk]:e.target.value}))} placeholder={at('افتراضي مدمج: {url}',{url:pv.url})}/>
                  <button type="button" aria-label={at('استماع: {name}',{name:at(pv.label)})} onClick={()=>previewAdhanSound('cairo_abdulbasit','voice',undefined,pk,prayerAudioOverrides[pk])} className="min-h-11 sm:min-h-9 rounded-xl bg-brand/10 px-2.5 py-1.5 font-bold text-brand">{at('استماع')} <span aria-hidden="true">🔊</span></button>
                </div>)}
              </div>
              <div className="space-y-2 rounded-2xl bg-paper p-3 dark:bg-night">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at('نغمات إشعارات التطبيق المتاحة للمستخدم:')}</p>
                {!APP_TONES.some(t=>t.id!=='default')&&<p className="text-xs">{at('مفيش نغمات إضافية متاحة دلوقتي — النغمة الافتراضية للموبايل بس، ومفيش نغمة تتقفل أو تتفتح من هنا.')}</p>}
                <div className="flex flex-wrap gap-2">
                  {APP_TONES.filter(t=>t.id!=='default').map(t=>{
                    const off=disabledTones.includes(t.id)
                    return <div key={t.id} className="flex items-center gap-1 rounded-xl border border-softgray bg-white px-2.5 py-1.5 text-xs dark:border-night-line dark:bg-night-2">
                      <button type="button" aria-label={at('استماع: {name}',{name:at(t.label)})} onClick={()=>previewRafeeqChime(t.id)} className="inline-flex min-h-11 items-center font-bold text-nile dark:text-mint">{at(t.label)} <span aria-hidden="true">🔊</span></button>
                      <button type="button" aria-pressed={!off} aria-label={at('{name}: {state}',{name:at(t.label),state:at(off?'معطل':'مفعل')})} onClick={()=>setDisabledTones(p=>off?p.filter(x=>x!==t.id):[...p,t.id])} className={'min-h-11 sm:min-h-9 rounded-lg px-2 py-0.5 text-xs font-bold '+(off?'bg-rose-100 text-rose-700':'bg-emerald-100 text-emerald-700')}>{at(off?'معطل':'مفعل')}</button>
                    </div>
                  })}
                </div>
              </div>
              <div><label className="block text-xs font-bold"><span className="mb-1 block">{at('رابط إذاعة القرآن البديل (اختياري):')}</span><input className={inp} dir="ltr" value={radioOverride} onChange={e=>setRadioOverride(e.target.value)} placeholder="https://..."/></label></div>
              <button type="button" className={btn+' bg-brand text-white'} disabled={!known} onClick={()=>saveAllSettings(at('إعدادات الأصوات والإشعارات'))}>{at('حفظ إعدادات الأصوات والإشعارات')}</button>
            </div>

            <div className={card+' space-y-3'}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-sm">{at('إدارة قوالب ومواعيد الإشعارات')}</h2>
                  <p className="text-xs text-slate-500">{at('تعمل تلقائياً على موبايلات المستخدمين حسب المواعيد المحددة، ويمكن لكل مستخدم ضبط كل فئة (بصوت / صامت / إيقاف).')}</p>
                </div>
                <button type="button" onClick={async()=>{if(await confirmAction({message: at('استعادة القوالب الافتراضية؟ القوالب الحالية في المسودة هتتستبدل كلها، ومفيش تراجع. الحفظ لسه محتاج تأكيدك بعدها.')}))setSmartTemplates(DEFAULT_SMART_TEMPLATES)}} className="inline-flex min-h-11 items-center text-xs font-bold text-rose-600 underline">{at('استعادة القوالب الافتراضية')}</button>
              </div>
              <div className="grid gap-2 rounded-2xl border border-softgray bg-paper p-3 text-xs dark:border-night-line dark:bg-night sm:grid-cols-3">
                <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={advEnabled} onChange={e=>setAdvEnabled(e.target.checked)}/>{at('تفعيل النصائح والتنبيهات الذكية')}</label>
                <label className="flex items-center gap-2 font-bold">{at('الحد الأقصى في اليوم')}<input className={inp+' !w-16'} type="number" min="0" max="5" value={advMax} onChange={e=>setAdvMax(e.target.value)}/></label>
                <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={updNoticeOn} onChange={e=>setUpdNoticeOn(e.target.checked)}/>{at('إشعار هادي عند صدور تحديث')}</label>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-3 dark:border-night-line">
                  <label className="flex items-center gap-2 font-bold accent-brand"><input type="checkbox" checked={advQuietOn} onChange={e=>setAdvQuietOn(e.target.checked)}/>{at('ساعات هدوء افتراضية للنصائح')}</label>
                  <label className="flex items-center gap-2 font-bold">{at('من')}<input className={inp+' !w-32'} type="time" value={advQuietFrom} onChange={e=>setAdvQuietFrom(e.target.value)}/></label>
                  <label className="flex items-center gap-2 font-bold">{at('إلى')}<input className={inp+' !w-32'} type="time" value={advQuietTo} onChange={e=>setAdvQuietTo(e.target.value)}/></label>
                  <p className="text-xs text-slate-500 sm:col-span-3">{at('دي القيم الافتراضية لمن لم يضبط ساعاته بنفسه. اختيار المستخدم المحفوظ على جهازه بيغلبها. الصلاة وتذكيراته بره الموضوع.')}</p>
                </div>
                <div className="grid gap-2 rounded-xl border border-softgray p-2 sm:col-span-3 sm:grid-cols-5 dark:border-night-line">
                  {[['smartAdhkar','الأذكار'],['smartFasting','الصيام'],['smartServices','الخدمات'],['smartGeneral','عام']].map(([k,l])=><label key={k} className="flex flex-col gap-1 font-bold">{at(l)}<select className={inp} value={advCats[k]} onChange={e=>setAdvCats(c=>({...c,[k]:e.target.value}))}><option value="sound">{at('بصوت')}</option><option value="silent">{at('صامت')}</option><option value="off">{at('إيقاف')}</option></select></label>)}
                  <p className="text-xs text-slate-500 sm:col-span-5">{at('الحالة الافتراضية لكل نوع نصائح لمن لم يختر بنفسه. اختيار المستخدم المحفوظ بيغلبها.')}</p>
                </div>
                <label className="flex flex-col gap-1 font-bold sm:col-span-3">{at('نص إشعار التحديث (اختياري، 100 حرف، استخدم {version} للإصدار)',{version:'{version}'})}<input className={inp} maxLength={100} value={updText} onChange={e=>setUpdText(e.target.value)} placeholder={at('الإصدار {version} جاهز. افتح رفيق وحدّث من حسابي.')}/></label>
                <p className="text-xs text-slate-500 sm:col-span-3">{at('الصلاة وتذكيرات المستخدم نفسه (دوا وأسرة ووثائق) مش بتتأثر بالإعدادات دي. اضغط «حفظ إعدادات الأصوات والإشعارات» اللي فوق عشان تتطبق.')}</p>
              </div>
              {(()=>{
                const on=smartTemplates.filter(t=>t&&t.enabled!==false)
                const kept=pickAdviceTemplates(on,Math.max(0,Number(advMax)||0))
                const dropped=on.filter(t=>!kept.includes(t))
                return <p role="status" className={'rounded-xl px-3 py-2 text-xs font-bold '+(dropped.length?'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-200':'bg-mint-wash text-nile dark:bg-brand/15 dark:text-mint')}>
                  {at('{head} (مواقيت الصلاة وتذكيرات المستخدم نفسه مش محسوبة)، {quiet} والحالة الافتراضية لكل فئة زي ما محدد فوق ومن غير ما المستخدم يختار.{tail}',{head:advEnabled?at('التطبيق يرسل حد أقصى {max} نصائح في اليوم للمستخدم',{max:advMax}):at('النصائح الذكية مقفولة دلوقتي، فمفيش نصائح بتتبعت مهما كان الحد ({max})',{max:advMax}),quiet:advQuietOn?at('وبيوقفها بين {from} و{to} ما لم يغيّر المستخدم ساعاته أو يقفل الهدوء،',{from:advQuietFrom,to:advQuietTo}):at('وساعات الهدوء الافتراضية مقفولة (المستخدم يقدر يفعّلها)،'),tail:!advEnabled?at(' كل القوالب واقفة لحد ما تفعّل النصائح.'):dropped.length?at(' القوالب دي لن تُرسل في الأيام المزدحمة: {titles}.',{titles:dropped.map(t=>t.title||t.id).join(at('، '))}):at(' كل القوالب المفعّلة داخل الحد.')})}
                </p>
              })()}
              {!smartTemplates.length&&<p className="rounded-xl bg-paper p-3 text-xs font-bold dark:bg-night">{at('مفيش قوالب إشعارات في المسودة. ضيف قالب تحت أو استعيد الافتراضية، وبعدين احفظ.')}</p>}
              <div className="max-h-72 space-y-2 overflow-y-auto pe-1" tabIndex={0} role="region" aria-label={at('قوالب الإشعارات الذكية')}>
                {smartTemplates.map((tpl,idx)=>(
                  <div key={tpl.id||idx} className="rounded-2xl border border-softgray bg-paper p-3 text-xs space-y-2 dark:border-night-line dark:bg-night">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-brand/15 px-2 py-0.5 text-xs font-extrabold text-brand dark:text-mint">{at((SMART_NOTIF_CATEGORIES.find(c=>c.key===tpl.cat)||{}).label||tpl.cat)}</span>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1 font-bold text-xs">
                          <input type="checkbox" className="accent-brand" checked={tpl.enabled!==false} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,enabled:e.target.checked}:x))}/>{at('مفعل')}</label>
                        <button type="button" aria-label={at('حذف قالب {title}',{title:tpl.title||at('بدون عنوان')})} onClick={async()=>{if(await confirmAction({message: at('تحذف قالب «{title}» من المسودة؟ الحذف بيتنفذ على المستخدمين بعد الحفظ بس.',{title:tpl.title||at('بدون عنوان')})}))setSmartTemplates(p=>p.filter((_,i)=>i!==idx))}} className="min-h-11 px-2 text-rose-600 font-bold text-xs">{at('حذف')}</button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input aria-label={at('عنوان قالب {title}',{title:tpl.title||at('بدون عنوان')})} className={inp+' sm:col-span-2'} value={tpl.title||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,title:e.target.value}:x))} placeholder={at('عنوان الإشعار')}/>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold">{at('الساعة:')}</span>
                        <input aria-label={at('ساعة قالب {title}',{title:tpl.title||at('بدون عنوان')})} type="number" min="0" max="23" className={inp} dir="ltr" value={tpl.hour??8} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,hour:e.target.value===''?x.hour:Math.min(23,Math.max(0,Number(e.target.value)||0))}:x))}/>
                        <span>:</span>
                        <input aria-label={at('دقيقة قالب {title}',{title:tpl.title||at('بدون عنوان')})} type="number" min="0" max="59" className={inp} dir="ltr" value={tpl.minute??0} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,minute:e.target.value===''?x.minute:Math.min(59,Math.max(0,Number(e.target.value)||0))}:x))}/>
                      </div>
                      <select aria-label={at('يفتح قسم قالب {title}',{title:tpl.title||at('بدون عنوان')})} className={inp} value={tpl.targetTab||'worship'} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,targetTab:e.target.value}:x))}>
                        {[['worship','يفتح: صلاتك والأذكار'],['services','يفتح: خلّص ورقك'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات'],['community','يفتح: المجتمع']].map(([k,l])=><option key={k} value={k}>{at(l)}</option>)}
                      </select>
                    </div>
                    <input aria-label={at('نص قالب {title}',{title:tpl.title||at('بدون عنوان')})} className={inp} value={tpl.body||''} onChange={e=>setSmartTemplates(p=>p.map((x,i)=>i===idx?{...x,body:e.target.value}:x))} placeholder={at('نص الإشعار')}/>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl border border-dashed border-brand/40 bg-mint-wash/30 p-3 space-y-2 dark:bg-brand/10">
                <p className="text-xs font-extrabold text-nile dark:text-mint">{at('+ إضافة قالب إشعار ذكي متكرر جديد')}</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <select aria-label={at('فئة القالب الجديد')} className={inp} value={newTplCat} onChange={e=>setNewTplCat(e.target.value)}>
                    {SMART_NOTIF_CATEGORIES.map(c=><option key={c.key} value={c.key}>{at(c.label)}</option>)}
                  </select>
                  <select aria-label={at('يوم القالب الجديد')} className={inp} value={newTplWeekday} onChange={e=>setNewTplWeekday(e.target.value)}>
                    {[['0','يومياً'],['1','كل أحد (تذكير صيام الاثنين)'],['4','كل أربعاء (تذكير صيام الخميس)'],['6','كل جمعة (الكهف والصلاة على النبي)']].map(([k,l])=><option key={k} value={k}>{at(l)}</option>)}
                  </select>
                  <div className="flex items-center gap-1">
                    <input aria-label={at('ساعة القالب الجديد')} type="number" min="0" max="23" className={inp} dir="ltr" value={newTplHour} onChange={e=>setNewTplHour(e.target.value)} placeholder={at('ساعة (0-23)')}/>
                    <span>:</span>
                    <input aria-label={at('دقيقة القالب الجديد')} type="number" min="0" max="59" className={inp} dir="ltr" value={newTplMin} onChange={e=>setNewTplMin(e.target.value)} placeholder={at('دقيقة')}/>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input aria-label={at('عنوان الإشعار الذكي')} className={inp+' sm:col-span-2'} value={newTplTitle} onChange={e=>setNewTplTitle(e.target.value)} placeholder={at('عنوان الإشعار الذكي')}/>
                  <select aria-label={at('يفتح قسم القالب الجديد')} className={inp} value={newTplTab} onChange={e=>setNewTplTab(e.target.value)}>
                    {[['worship','يفتح: صلاتك والأذكار'],['services','يفتح: خلّص ورقك'],['bills','يفتح: فواتيرك'],['vault','يفتح: الخزنة'],['transit','يفتح: المواصلات']].map(([k,l])=><option key={k} value={k}>{at(l)}</option>)}
                  </select>
                </div>
                <input aria-label={at('نص الإشعار الذكي')} className={inp} value={newTplBody} onChange={e=>setNewTplBody(e.target.value)} placeholder={at('نص الإشعار الذكي...')}/>
                <button type="button" onClick={()=>{
                  if(!newTplTitle.trim()||!newTplBody.trim())return
                  setSmartTemplates(p=>[...p,{id:'tpl_'+Date.now(),cat:newTplCat,enabled:true,hour:newTplHour===''?8:Math.min(23,Math.max(0,Number(newTplHour)||0)),minute:Math.min(59,Math.max(0,Number(newTplMin)||0)),weekday:Number(newTplWeekday)||0,title:newTplTitle.trim(),body:newTplBody.trim(),targetTab:newTplTab}])
                  setNewTplTitle('');setNewTplBody('')
                }} disabled={!newTplTitle.trim()||!newTplBody.trim()} className={btn+' bg-nile text-white text-xs disabled:opacity-70 disabled:cursor-not-allowed'}>{at('+ إضافة للقوالب الذكية')}</button>{(!newTplTitle.trim()||!newTplBody.trim())&&<span className="ms-2 text-xs text-slate-500">{at('اكتب العنوان والنص الأول.')}</span>}
              </div>
              <button type="button" className={btn+' bg-brand text-white'} disabled={!known} onClick={()=>saveAllSettings(at('قوالب الإشعارات الذكية'))}>{at('حفظ ومزامنة قوالب الإشعارات الذكية')}</button>
            </div>

            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">{at('إدارة الأذكار والأدعية')}</h2>
              <p className="text-xs text-slate-500">{at('أضف أذكاراً أو أدعية جديدة لتظهر فوراً لجميع المستخدمين داخل قسم «صلاتك ← الأذكار» دون الحاجة لتحديث التطبيق.')}</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <select aria-label={at('فئة الذكر الجديد')} className={inp} value={newDhikrCat} onChange={e=>setNewDhikrCat(e.target.value)}>
                  {ADHKAR_CATS.map(c=><option key={c} value={c}>{at(c)}</option>)}
                </select>
                <input aria-label={at('عدد تكرار الذكر الجديد')} type="number" min="1" max="100" className={inp} value={newDhikrCount} onChange={e=>setNewDhikrCount(e.target.value)} placeholder={at('عدد التكرار (مثلاً 1 أو 3)')}/>
                <input aria-label={at('مصدر الذكر الجديد')} className={inp} value={newDhikrRef} onChange={e=>setNewDhikrRef(e.target.value)} placeholder={at('المصدر / الفضل (مثلاً: صحيح مسلم)')}/>
              </div>
              <textarea aria-label={at('نص الذكر الجديد')} rows={2} className={inp} value={newDhikrText} onChange={e=>setNewDhikrText(e.target.value)} placeholder={at('نص الذكر أو الدعاء بالتشكيل...')}/>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={()=>{
                  if(!newDhikrText.trim())return
                  setCustomAdhkar(p=>[...p,{id:'dhk_'+Date.now(),cat:newDhikrCat,text:newDhikrText.trim(),count:Math.max(1,Number(newDhikrCount)||1),ref:newDhikrRef.trim()||'أذكار رفيق'}])
                  setNewDhikrText('');setNewDhikrRef('');setNewDhikrCount('1')
                }} disabled={!newDhikrText.trim()} className={btn+' bg-nile text-white text-xs disabled:opacity-70 disabled:cursor-not-allowed'}>{at('+ إضافة الذكر للقائمة')}</button>{!newDhikrText.trim()&&<span className="text-xs text-slate-500">{at('اكتب نص الذكر الأول.')}</span>}
                <button type="button" disabled={!known} onClick={()=>saveAllSettings(at('الأذكار السحابية'))} className={btn+' bg-brand text-white text-xs'}>{at('حفظ ونشر الأذكار السحابية ({n})',{n:customAdhkar.length})}</button>
              </div>
              {!customAdhkar.length&&<p className="text-xs text-slate-500">{at('مفيش أذكار سحابية مضافة. اللي في التطبيق هو المدمج بس.')}</p>}
              {customAdhkar.length>0&&<div className="max-h-48 space-y-1.5 overflow-y-auto pt-1">
                {customAdhkar.map(item=>(
                  <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs dark:bg-night">
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-brand">[{at(item.cat)}]</span> <span className="truncate">{item.text}</span> <span className="text-xs text-slate-600">({item.count}× · {item.ref})</span>
                    </div>
                    <button type="button" aria-label={at('حذف ذكر: {text}',{text:String(item.text||'').slice(0,40)})} onClick={async()=>{if(await confirmAction({message: at('تحذف الذكر ده من المسودة؟ الحذف بيتنفذ على المستخدمين بعد الحفظ والنشر بس.')}))setCustomAdhkar(p=>p.filter(x=>x.id!==item.id))}} className="min-h-11 shrink-0 px-2 text-rose-600 font-bold">{at('حذف')}</button>
                  </div>
                ))}
              </div>}
            </div>
          </div>)
}
