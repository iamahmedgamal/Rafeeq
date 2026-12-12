// Extracted from Admin.jsx (pure move, ctx = AdminSession scope).
export default function AdminSettingsTab(ctx){
  const {APP_BUILD,APP_THEMES,APP_VERSION,AvatarSvg,Button,DateInput,Field,POINTS_KEYS,POST_TAGS,Settings,aiDiag,aiFreeLim,aiOn,aiProLim,aiStats,apiUrl,apk,auth,badgeSize,btn,can,card,communityTags,customAvatars,d,disabledTabs,failureText,fbDays,fbOn,go,inp,labelsCfg,lang,latestBuild,loadStatic,metroLine4On,minUnameLen,newTagLabel,notice,playOn,playUrl,proThemes,ptsCfg,publishedRelease,role,run,s,saveAllSettings,saving,setAiDiag,setAiFreeLim,setAiOn,setAiProLim,setApk,setBadgeSize,setCommunityTags,setCustomAvatars,setDisabledTabs,setFbDays,setFbOn,setLabelsCfg,setLatestBuild,setMetroLine4On,setMinUnameLen,setNewTagLabel,setNotice,setPlayOn,setPlayUrl,setProThemes,setPtsCfg,setSetSub,setSub,setTab,setTariffsSources,setUiScale,setVaultDays,setWelcomeTitle,setWidgetsOn,settingsReady,settingsReview,staticLoading,tab,tariffsSources,uiScale,vaultDays,welcomeTitle,widgetsOn}=ctx
  return <>
          {tab==='set'&&can(s,'settings')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold">{lang==='en'?'App Settings & Remote Config':'إعدادات التطبيق والتحكم عن بُعد (Remote Config)'}</h2>
                  <button type="button" onClick={()=>setTab('guide')} className="min-h-11 sm:min-h-9 shrink-0 rounded-xl border border-line px-3 py-1.5 text-xs font-bold text-brand dark:border-night-line dark:text-mint">دليل الاستخدام</button>
                </div>
                <div className="rf-admin-subtabs flex flex-wrap gap-1.5">
                  {[['app','التطبيق والتحديثات'],['ui','المظهر والأقسام'],['content','الذكاء والأدوات'],['community','المجتمع والهاشتاجات']].map(([sk,sl])=>(
                    <button key={sk} type="button" onClick={()=>setSetSub(sk)} className={'min-h-11 sm:min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold '+(setSub===sk?'bg-brand/15 text-brand ring-1 ring-brand/40 dark:text-mint':'bg-slate-100 text-slate-700 dark:bg-night dark:text-slate-200')}>{sl}</button>
                  ))}
                </div>
              </div>
              {!staticLoading&&!settingsReady&&<p role="alert" className="text-sm font-bold text-rose-700 dark:text-rose-300">الإعدادات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية. الخانات مقفولة لحد ما القراءة تنجح. اضغط «إعادة قراءة الإعدادات من الخادم».</p>}
              {staticLoading&&!settingsReady&&<p role="status" className="text-sm">جاري قراءة الإعدادات من الخادم. الخانات مقفولة لحد ما توصل.</p>}
              <fieldset disabled={!settingsReady} className="min-w-0 space-y-3">
              {setSub==='app'&&<div className="space-y-3">
              <div><label className="mb-1 block text-xs font-bold">رابط تحميل الـ APK المباشر (GitHub Releases)</label><input className={inp} dir="ltr" value={apk} onChange={e=>setApk(e.target.value)} placeholder="https://github.com/.../releases/download/..."/></div>
              <div><label className="mb-1 block text-xs font-bold">رابط Google Play (عند النشر يتحول زر الموقع تلقائياً)</label><input className={inp} dir="ltr" value={playUrl} onChange={e=>setPlayUrl(e.target.value)} placeholder="https://play.google.com/store/apps/details?id=eg.rafeeq.app"/></div>
              <div><label className="mb-1 block text-xs font-bold">رسالة تنبيه عامة أعلى التطبيق (اختياري)</label><input className={inp} value={notice} onChange={e=>setNotice(e.target.value)} placeholder="اتركه فارغاً لإخفاء التنبيه"/></div>
              <p className="text-xs font-bold text-brand">بناء اللوحة اللي بتقرا منها: v{APP_VERSION} (Build {APP_BUILD})</p>
              <p className="text-xs">{publishedRelease?<>آخر بناء منشور (من release API): <bdi dir="ltr">v{publishedRelease.version||'—'} · Build {publishedRelease.build}</bdi>{latestBuild!==''&&Number(latestBuild)!==publishedRelease.build&&<> · المخزّن <bdi dir="ltr">{latestBuild}</bdi> متأخر عنه</>}</>:'آخر بناء منشور: لسه ما اتقرأش'}</p>{/* src/utils/releases.js decides the update UI: remote.build comes from the release manifest the app reads, and
                cfg.latestBuild is only the fallback for when that read fails. So the number below is not the gate, but it
                must not fall behind the published build either: with the manifest unread, every install between the two
                would be told it is current. The button targets the published build, never the newest test build - nobody
                can install a test build from the published APK link. */}
              {publishedRelease&&latestBuild!==''&&Number(latestBuild)<Number(publishedRelease.build)&&<div data-testid="ota-fallback-behind" className="mt-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-6 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200"><p className="font-bold">المخزّن {latestBuild} أقدم من آخر بناء منشور {publishedRelease.build}.</p><p className="mt-1">البوّابة اللي التطبيق بيقارن بيها هي بناء المنشور من release API. الرقم المخزّن بديل بيتستخدم لو قراءة المنشور فشلت — ولو فضل أقدم، المستخدمين بين الاتنين مش هيتعرض عليهم التحديث في الحالة دي.</p><Button size="sm" className="mt-2" onClick={()=>setLatestBuild(String(publishedRelease.build))}>حدّث المخزّن لبناة المنشور ({publishedRelease.build})</Button></div>}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><Field label="أحدث رقم بناء OTA المنشور" hint="بديل بيتقارن بيه التطبيق لو قراءة المنشور فشلت. بيتغير لما تحفظ الإعدادات."><input className={inp} dir="ltr" type="number" value={latestBuild} onChange={e=>setLatestBuild(e.target.value)} placeholder="مثال: 175"/></Field></div>
              <div className="space-y-2 rounded-xl border border-line p-3 dark:border-night-line">
                <h4 className="text-sm font-bold">مصادر تعريفات المرافق</h4>
                <p className="text-xs">سجّل رابط التعريفة المطابقة للأرقام في الحاسبة وتاريخ مراجعتها. لو المصدر مفقود، الحاسبة هتعرض إن الأرقام محتاجة مراجعة.</p>
                {[['elec','الكهرباء'],['water','المياه'],['gas','الغاز']].map(([id,title])=><fieldset key={id} className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <legend className="text-xs font-semibold">{title}</legend>
                  <label className="text-xs">رابط المصدر<input type="url" dir="ltr" className={inp} value={tariffsSources[id]?.url||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],url:event.target.value}}))}/></label>
                  <label className="text-xs">تاريخ المراجعة<DateInput  className={inp} value={tariffsSources[id]?.verifiedAt||''} onChange={event=>setTariffsSources(old=>({...old,[id]:{...old[id],verifiedAt:event.target.value}}))}/></label>
                </fieldset>)}
              </div>

              </div>}
              {setSub==='ui'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">تخصيص أسماء الأقسام والغرف (تعديل مباشر)</p>
                  <button type="button" onClick={()=>setLabelsCfg({})} className="text-xs font-bold text-rose-600 underline">استعادة الافتراضي</button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[['services','قسم المصالح (افتراضي: خلّص ورقك / ورقك)'],['transit','قسم المواصلات (افتراضي: أروح إزاي؟)'],['worship','قسم العبادات (افتراضي: صلاتك ومصحفك)'],['family','قسم الأسرة (افتراضي: بيتك وولادك)'],['community','اسم المجتمع (افتراضي: المجتمع)'],['bills','قسم الفواتير (افتراضي: فواتيرك بكام؟)'],['vault','قسم الخزنة (افتراضي: خزنة أوراقك)'],['schools','قسم المدارس (افتراضي: مدارس ولادك)'],['abroad','قسم الخارج (افتراضي: السفر والعملات)'],['room_services','غرفة مجتمع المصالح'],['room_transit','غرفة مجتمع المواصلات'],['room_family','غرفة مجتمع الأسرة']].map(([k,ph])=>(
                    <input key={k} className={inp} value={labelsCfg[k]||''} onChange={e=>setLabelsCfg(p=>({...p,[k]:e.target.value}))} placeholder={ph}/>
                  ))}
                </div>
              </div>


              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-nile dark:text-mint">إدارة هاشتاجات المجتمع (الفلاتر)</p>
                  <button type="button" onClick={()=>setCommunityTags(POST_TAGS)} className="text-xs font-bold text-rose-600 underline">استعادة الافتراضي</button>
                </div>
                <div className="space-y-1.5">
                  {communityTags.map((tg,idx)=>(
                    <div key={tg.id+idx} className="flex items-center gap-2">
                      <input className={inp} value={tg.label} onChange={e=>setCommunityTags(prev=>prev.map((x,i)=>i===idx?{...x,label:e.target.value}:x))} placeholder="اسم الهاشتاج"/>
                      <button type="button" onClick={()=>setCommunityTags(prev=>prev.filter((_,i)=>i!==idx))} className="shrink-0 rounded-xl bg-rose-100 px-2.5 py-2 text-xs font-bold text-rose-700">حذف</button>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input className={inp} value={newTagLabel} onChange={e=>setNewTagLabel(e.target.value)} placeholder="هاشتاج جديد (مثال: نصيحة، تجربة، استفسار...)"/>
                  <button type="button" onClick={()=>{const lbl=newTagLabel.trim();if(!lbl)return;const id='tag_'+Date.now().toString(36);setCommunityTags(prev=>[...prev,{id,label:lbl,color:'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200'}]);setNewTagLabel('')}} className="shrink-0 rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white">+ إضافة</button>
                </div>
              </div>

              </div>}
              {setSub==='content'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نافذة التقييم والدعم الدورية (Feedback Popup)</p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-xs font-bold accent-brand"><input type="checkbox" checked={fbOn} onChange={e=>setFbOn(e.target.checked)}/> تفعيل النافذة الدورية للمستخدمين</label>
                  <select aria-label="مدة ظهور نافذة التقييم والدعم" className={inp+' w-auto'} value={fbDays} onChange={e=>setFbDays(e.target.value)}>
                    <option value="1">كل يوم (1 يوم)</option>
                    <option value="2">كل يومين (2 يوم)</option>
                    <option value="3">كل 3 أيام (افتراضي)</option>
                    <option value="7">مرة أسبوعياً (7 أيام)</option>
                  </select>
                </div>
                <p className="text-xs leading-6">المدة بين مرات التذكير على نفس الجهاز. «فكرني بعدين» والإغلاق بيأجلوا النافذة للمدة المختارة، من غير إيقاف دائم. الضغط على التقييم مش دليل إن المستخدم كمّله.</p>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">إدارة السمات والألوان (مجاني vs Pro)</p>
                <div className="flex flex-wrap gap-1.5">
                  {APP_THEMES.map(th=>{
                    const isP=proThemes.includes(th.id)
                    return <button type="button" key={th.id} onClick={()=>setProThemes(prev=>isP?prev.filter(x=>x!==th.id):[...prev,th.id])} className={'min-h-11 sm:min-h-9 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold border '+(isP?'border-nile bg-nile text-white':'border-softgray bg-white text-nile dark:border-night-line dark:bg-night-2 dark:text-slate-200')}>
                      <span className="h-3 w-3 rounded-full" style={{background:th.preview}}/>{th.label}: {isP?'PRO ★':'مجاني'}
                    </button>
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-softgray bg-cream/60 p-3 dark:border-night-line dark:bg-night/50 space-y-2.5">
                <p className="text-xs font-extrabold text-nile dark:text-mint">نصوص الترحيب وإخفاء/إظهار الأقسام</p>
                <input className={inp} value={welcomeTitle} onChange={e=>setWelcomeTitle(e.target.value)} placeholder="سؤال الترحيب في الرئيسية (افتراضي: إيه اللي محتاج تخلصه النهارده؟)"/>
                <div className="flex flex-wrap gap-1.5">
                  {[['services','المصالح'],['transit','المواصلات'],['worship','صلاتك'],['family','أسرتي'],['bills','الفواتير'],['vault','الخزنة'],['schools','المدارس'],['abroad','السفر'],['community','المجتمع'],['goals','الأهداف'],['emergency','الطوارئ']].map(([tid,tlbl])=>{
                    const hidden=disabledTabs.includes(tid)
                    return <button type="button" key={tid} onClick={()=>setDisabledTabs(prev=>hidden?prev.filter(x=>x!==tid):[...prev,tid])} className={'min-h-11 sm:min-h-9 rounded-xl px-2.5 py-1 text-xs font-bold '+(hidden?'bg-rose-100 text-rose-700 line-through dark:bg-rose-950/40 dark:text-rose-300':'bg-white text-nile dark:bg-night-2 dark:text-slate-200')}>{hidden?'مخفي: ':'ظاهر: '}{tlbl}</button>
                  })}
                </div>
                <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-softgray/60 dark:border-night-line/60">
                  <div><label className="block text-xs font-bold text-slate-500 mb-1">أقل عدد حروف لليوزرنيم (3–10):</label><input type="number" min="3" max="10" className={inp} value={minUnameLen} onChange={e=>setMinUnameLen(e.target.value)}/></div>
                  {can(s,'settings')&&<label className="grid gap-1 text-xs font-bold">تنبيهات انتهاء مستندات الخزنة بالأيام<input className={inp} dir="ltr" value={vaultDays} onChange={e=>setVaultDays(e.target.value)} placeholder="30,15,1,0"/>{(()=>{const days=String(vaultDays||'').split(',').map(x=>Number(x.trim())).filter(n=>Number.isFinite(n)&&n>=0);const eff=[...new Set(days.length?days:[30,15,1,0])].sort((a,b)=>b-a);const when=eff.map(d=>d===0?'يوم الانتهاء':`قبل ${d} يوم`);return <span className="text-xs font-normal leading-6 text-slate-500 dark:text-slate-400">{days.length?'':'الحقل فاضي، والقيمة الفعالة '}<bdi dir="ltr">{eff.join(', ')}</bdi> يوم: {when.join('، ')}.</span>})()}</label>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-nile dark:text-mint">المساعد الذكي (Gemini Free Tier + أوفلاين)</p>
                      <p className="text-xs text-slate-500">يعمل بحد يومي لكل مستخدم لحماية الباقة المجانية، ومعه بديل محلي أوفلاين.</p>
                    </div>
                    <button type="button" onClick={()=>setAiOn(v=>!v)} className={'min-h-11 sm:min-h-9 shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-extrabold '+(aiOn?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{aiOn?'مفعل ✓':'معطل'}</button>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><label className="block text-xs font-bold text-slate-500 mb-1">حد المجاني يومياً:</label><input type="number" min="1" max="50" className={inp} value={aiFreeLim} onChange={e=>setAiFreeLim(e.target.value)}/></div>
                    <div><label className="block text-xs font-bold text-slate-500 mb-1">حد البرو يومياً:</label><input type="number" min="1" max="200" className={inp} value={aiProLim} onChange={e=>setAiProLim(e.target.value)}/></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={()=>run(async()=>{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'admin_generate_tips'})});const j=await r.json();if(!r.ok)throw new Error(j.error||'تعذر التوليد');return `تم توليد ${j.count} نصائح ذكية وحفظها للمراجعة.`})} className={btn+' bg-nile text-white'}>توليد 5 نصائح ذكية لبنك الإشعارات ✨</button>
                    <button type="button" onClick={async()=>{setAiDiag('جاري فحص اتصال Gemini...');try{const tok=await auth.currentUser.getIdToken();const r=await fetch(apiUrl('/api/ai'),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tok},body:JSON.stringify({action:'ask',question:'اختبار سريع: ما عاصمة مصر؟'})});const j=await r.json().catch(()=>({}));if(r.ok&&j?.answer)setAiDiag('✅ Gemini شغال ('+(j.model||'')+')');else setAiDiag('❌ تعذر الاتصال بـ Gemini: '+(j?.reason||j?.error||r.status)+(j?.reason==='no_key'?' (أضف GEMINI_API_KEY في إعدادات Vercel ثم أعد النشر)':''))}catch(e){setAiDiag('❌ خطأ شبكة: '+failureText(e, 'ar'))}}} className={btn+' bg-brand/10 text-brand'}>فحص اتصال Gemini AI 🔍</button>
                  </div>
                  {aiDiag&&<p className="text-xs font-bold text-nile dark:text-mint">{aiDiag}</p>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-nile dark:text-mint">أفاتارات مخصصة من الداشبورد ({customAvatars.length} في الجلسة دي)</p>
                    <label className="cursor-pointer rounded-xl bg-brand px-2.5 py-1 text-xs font-bold text-white">+ إضافة صورة أفاتار
                      <input type="file" accept="image/*" className="hidden" onChange={e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=128;c.height=128;c.getContext('2d').drawImage(img,0,0,128,128);const url=c.toDataURL('image/jpeg',0.75);setCustomAvatars(prev=>[...prev,{id:'ca_'+Date.now(),url,public:true}])};img.src=r.result};r.readAsDataURL(f)}}/>
                    </label>
                  </div>
                  {!customAvatars.length&&<p className="text-xs leading-6 text-slate-500 dark:text-slate-400">مفيش أفاتار في الجلسة دي. القائمة المنشورة على الخادم مش بتتحمّل في الشاشة دي، فالفاضي هنا مش معناه إن مفيش أفاتار منشور.</p>}
                  {!!customAvatars.length&&<div className="flex flex-wrap gap-2">{customAvatars.map(ca=><div key={ca.id} className="flex items-center gap-1 rounded-xl bg-white p-1.5 border border-softgray dark:bg-night-2 dark:border-night-line">
                    <AvatarSvg avatarId={ca.url} size="sm"/>
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.map(x=>x.id===ca.id?{...x,public:!x.public}:x))} className="min-h-11 sm:min-h-9 rounded-lg bg-slate-100 px-1.5 py-0.5 text-xs font-bold dark:bg-night">{ca.public?'ظاهر في الاختيارات':'مخفي من الاختيارات'}</button>
                    <button type="button" onClick={()=>setCustomAvatars(prev=>prev.filter(x=>x.id!==ca.id))} className="text-rose-500 text-xs font-bold px-1">✕</button>
                  </div>)}</div>}
                </div>
                <div className="pt-1 border-t border-softgray/60 dark:border-night-line/60 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-nile dark:text-mint">الخط الرابع لمترو الأنفاق (الهرم — الفسطاط)</p>
                    <p className="text-xs text-slate-500">افتراضياً معطل لأنه تحت الإنشاء؛ فعّله فور التشغيل الرسمي ليظهر للجميع تلقائياً.</p>
                  </div>
                  <button type="button" onClick={()=>setMetroLine4On(v=>!v)} className={'min-h-11 sm:min-h-9 shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold '+(metroLine4On?'bg-emerald-600 text-white':'bg-slate-200 text-slate-700 dark:bg-night-2 dark:text-slate-300')}>{metroLine4On?'مفعل ✓':'معطل (تحت الإنشاء)'}</button>
                </div>
              </div>

              </div>}
              {setSub==='community'&&<div className="space-y-3">
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <p className="text-xs font-extrabold text-nile dark:text-mint">🏆 قواعد النقط في المجتمع (بدون خصم ديسلايك)</p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {POINTS_KEYS.map(([k,lb])=>(
                    <label key={k} className="space-y-0.5"><span className="text-xs font-bold">{lb}</span>{ptsCfg[k]===undefined
                      ? <span className="block rounded-xl border border-dashed border-slate-400 px-2 py-1.5 text-xs font-semibold text-slate-500 dark:border-night-line">مش مسجّل في الإعدادات المحفوظة، ومش هيتكتب</span>
                      : <input type="number" min="0" className={inp} value={ptsCfg[k]} onChange={e=>setPtsCfg(p=>({...p,[k]:e.target.value}))}/>}</label>
                  ))}
                </div>
              </div>
              <div className="rounded-2xl border border-softgray bg-paper p-3 dark:border-night-line dark:bg-night space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-nile dark:text-mint">🤖 مراقبة اسأل رفيق (AI)</span>
                  <span className="text-xs font-bold text-slate-500">{aiStats.total==null&&aiStats.ok==null&&aiStats.fallback==null?'إحصاءات المساعد ما اتقرأتش لسه.':`طلبات: ${aiStats.total??'مش مقروء'} · نجاح: ${aiStats.ok??'مش مقروء'} · محلي: ${aiStats.fallback??'مش مقروء'} · متوسط: ${aiStats.avgMs==null?'مفيش قياس صالح':aiStats.avgMs+'ms'}`}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <label className="flex items-center gap-1.5 font-bold accent-brand"><input type="checkbox" checked={playOn} onChange={e=>setPlayOn(e.target.checked)}/>تفعيل زر تقييم Google Play</label>
                  <label className="flex items-center gap-1.5 font-bold accent-brand"><input type="checkbox" checked={widgetsOn} onChange={e=>setWidgetsOn(e.target.checked)}/>تفعيل ويدجت الشاشة الرئيسية</label>
                  <select className="min-h-11 rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold sm:min-h-9 dark:border-night-line dark:bg-night-2" value={uiScale} onChange={e=>setUiScale(e.target.value)}>
                    <option value="compact">حجم خط مدمج</option>
                    <option value="normal">حجم خط عادي</option>
                    <option value="large">حجم خط مريح</option>
                  </select>
                  <select className="min-h-11 rounded-xl border border-line bg-white px-2.5 py-1 text-xs font-bold sm:min-h-9 dark:border-night-line dark:bg-night-2" value={badgeSize} onChange={e=>setBadgeSize(e.target.value)}>
                    <option value="tiny">بادجات صغيرة جداً (افتراضي)</option>
                    <option value="small">بادجات صغيرة</option>
                    <option value="normal">بادجات عادية</option>
                  </select>
                </div>
              </div>

              </div>}
              </fieldset>
              <Button disabled={saving||staticLoading||!!settingsReview} onClick={()=>loadStatic(false,['settings'])}>إعادة قراءة الإعدادات من الخادم</Button>
              <button disabled={saving||staticLoading||!settingsReady||!!settingsReview} className={btn+' bg-brand text-white disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-night-line dark:disabled:text-slate-400'} onClick={()=>saveAllSettings('الإعدادات العامة')}>{lang==='en'?'Save Settings':'حفظ الإعدادات'}</button>
            </div>

            <div className={card+' space-y-2.5'}>
              <p className="font-bold text-sm">استيراد JSON وCSV وتحديث البيانات</p>
              <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">المستورد الموحد وتحديث JSON موجودين في مسار مراجعة الدليل: ملف أو لصق JSON، اختيار النوع، مراجعة الحقول والمصدر والفرق، ثم نشر الصفوف المختارة بس مع سجل وتعارض آمن. مفيش نشر فوري من غير مراجعة أو إضافة تواريخ تحقق تلقائية.</p>
              <Button disabled={!can(s,'catalog')} onClick={()=>go('data')}>فتح استيراد ومراجعة الدليل</Button>
              {!can(s,'catalog')&&<p className="text-xs">يحتاج صلاحية الدليل. تعديل الخدمات متاح حسب صلاحية الخدمات في قسمها.</p>}
            </div>
          </div>}
  </>
}
