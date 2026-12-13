// Extracted from Admin.jsx (pure move, ctx = AdminSession scope).
export default function AdminSiteTabs(ctx){
  const {AdminAudio,Button,Card,PageHeader,SHARE_SITE,Segmented,VaultAlertSettings,WebsiteFaqEditor,advCats,advEnabled,advMax,advQuietFrom,advQuietOn,advQuietTo,btn,can,card,col,customAdhkar,customFaqs,d,defaultAppTone,defaultPrayerStyle,disabledTones,fbUrl,generateSocialPostCardPng,go,igUrl,inp,landingBadge,landingCopyDefault,landingCta,landingEnglish,landingNotice,landingPricing,landingPricingState,landingShowFaq,landingShowMockups,landingShowPlans,landingShowSupport,landingSubtitle,landingTitle,lang,loadStatic,newDhikrCat,newDhikrCount,newDhikrRef,newDhikrText,newTplBody,newTplCat,newTplHour,newTplMin,newTplTab,newTplTitle,newTplWeekday,prayerAudioOverrides,proPriceMonthly,proPriceYearly,radioOverride,role,rows,s,saveAllSettings,saveWebsiteSettings,saving,setAdvCats,setAdvEnabled,setAdvMax,setAdvQuietFrom,setAdvQuietOn,setAdvQuietTo,setCustomAdhkar,setCustomFaqs,setDefaultAppTone,setDefaultPrayerStyle,setDisabledTones,setFbUrl,setIgUrl,setLandingBadge,setLandingCta,setLandingEnglish,setLandingNotice,setLandingPricingTry,setLandingShowFaq,setLandingShowMockups,setLandingShowPlans,setLandingShowSupport,setLandingSubtitle,setLandingTitle,setMsg,setNewDhikrCat,setNewDhikrCount,setNewDhikrRef,setNewDhikrText,setNewTplBody,setNewTplCat,setNewTplHour,setNewTplMin,setNewTplTab,setNewTplTitle,setNewTplWeekday,setPrayerAudioOverrides,setProPriceMonthly,setProPriceYearly,setRadioOverride,setShareMsg,setShareUrl,setSmartTemplates,setSocialPostBody,setSocialPostTag,setSocialPostTitle,setTtUrl,setUpdNoticeOn,setUpdText,setWebsiteSection,setYtUrl,settingsReady,settingsReview,shareMsg,shareOrDownloadPngBlob,shareUrl,smartTemplates,socialPostBody,socialPostTag,socialPostTitle,socialPreview,staticLoading,tab,today,ttUrl,updNoticeOn,updText,websiteSection,ytUrl}=ctx
  return <>
          {tab==='website'&&can(s,'settings')&&<div className="space-y-4">
            <PageHeader title="إعدادات الموقع" subtitle="عدّل النصوص والأقسام والروابط اللي بتظهر للزوّار."
              actions={<><Button disabled={saving||staticLoading||!!settingsReview} onClick={()=>loadStatic(false,['settings'],true)}>{staticLoading?'جاري القراءة…':'تحديث من السيرفر'}</Button><Button variant="primary" onClick={saveWebsiteSettings} disabled={saving||staticLoading||!settingsReady||![landingTitle,landingSubtitle,landingNotice,landingBadge,landingCta,...Object.values(landingEnglish||{})].some(v=>String(v||'').trim())}>{saving?'جاري الحفظ…':'حفظ إعدادات الموقع'}</Button></>}/>
            {!staticLoading&&!settingsReady&&<p role="alert" className="text-sm text-rose-700 dark:text-rose-300">إعدادات الموقع ما اتحمّلتش. <Button size="sm" onClick={loadStatic}>حاول تاني</Button></p>}
            {settingsReady&&![landingTitle,landingSubtitle,landingNotice,landingBadge,landingCta,...Object.values(landingEnglish||{})].some(v=>String(v||'').trim())&&<p role="status" className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">القراءة نجحت، بس مفيش نصوص للموقع متخزّنة. الموقع بيعرض نصه الافتراضي دلوقتي. اكتب نص في أي خانة والحفظ هيتفتح.</p>}
            <Segmented value={websiteSection} onChange={setWebsiteSection} options={ [['copy','النصوص'],['sections','الأقسام والأسئلة'],['links','الروابط والأسعار']] }/>
            {websiteSection==='copy'&&<Card title="النصوص بالعربي والإنجليزي">
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  ['landingTitle','العنوان الرئيسي',landingTitle,setLandingTitle],
                  ['landingSubtitle','الوصف الرئيسي',landingSubtitle,setLandingSubtitle],
                  ['landingNotice','شريط الإعلان',landingNotice,setLandingNotice],
                  ['landingBadge','شارة الإصدار',landingBadge,setLandingBadge],
                  ['landingCta','زر التحميل',landingCta,setLandingCta]
                ].map(([key,label,value,setValue])=>{
                  const arDefault = landingCopyDefault(key,'ar')
                  const enDefault = landingCopyDefault(key,'en')
                  return <div key={key} className="grid gap-2 rounded-xl bg-paper p-3 dark:bg-night">
                  <label className="grid gap-1 text-xs font-bold">{label} بالعربي<input className={inp} value={value} placeholder={settingsReady?arDefault:''} onChange={e=>setValue(e.target.value)} /></label>
                  {settingsReady&&!String(value||'').trim()&&<span className="text-xs font-normal text-slate-500 dark:text-slate-400" data-testid="inherited-copy">{arDefault?<>الموروث: «<bdi>{arDefault}</bdi>» — ده اللي الزائر بيشوفه دلوقتي.</>:'مفيش نص مخزّن، والموقع مش بيعرض حاجة هنا.'}</span>}
                  <label className="grid gap-1 text-xs font-bold">{label} بالإنجليزي<input className={inp} dir="ltr" lang="en" value={landingEnglish[key]||''} placeholder={settingsReady?enDefault:''} onChange={e=>setLandingEnglish(old=>({...old,[key]:e.target.value}))} /></label>
                  {settingsReady&&!String(landingEnglish[key]||'').trim()&&<span className="text-xs font-normal text-slate-500 dark:text-slate-400" data-testid="inherited-copy-en">{enDefault?<>الموروث بالإنجليزي: «<bdi dir="ltr">{enDefault}</bdi>» — ده اللي الزائر بيشوفه دلوقتي.</>:'مفيش نص إنجليزي مخزّن، والموقع مش بيعرض حاجة هنا.'}</span>}
                </div>})}
              </div>
            </Card>}
            {websiteSection==='sections'&&<Card title="الأقسام والأسئلة الشائعة">
              <fieldset className="mb-3" data-testid="landing-sections-toggle">
                <legend className="mb-1 text-xs font-bold">اللي بيظهر للزوّار</legend>
                <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">المعلّم بيظهر في صفحة الموقع، وغير المعلّم مخفي. دي مش تنقّل بين أقسام.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[[landingShowMockups,setLandingShowMockups,'معاينة الشاشات'],[landingShowPlans,setLandingShowPlans,'الباقات'],[landingShowFaq,setLandingShowFaq,'الأسئلة الشائعة'],[landingShowSupport,setLandingShowSupport,'رابط الدعم في تذييل الموقع']].map(([checked,setChecked,label])=>
                    <label key={label} className="flex min-h-11 items-center gap-2 text-sm accent-brand"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{label}<span className="text-xs text-slate-500 dark:text-slate-400">{checked?'ظاهر':'مخفي'}</span></label>)}
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400" data-testid="support-toggle-page-stays">المفتاح ده بيخفي لينك «ادعمنا» من تذييل الموقع بس. صفحة الدعم نفسها بتفضل شغالة على <bdi dir="ltr">/support/</bdi>، واللينك المباشر عليها بيفضل يفتح.</p>
                {landingPricingState==='error'&&<div className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 dark:bg-night dark:text-slate-200" data-testid="support-toggle-unconfirmed"><p>مش قادرين نتأكد إن طريقة دفع مفتوحة، فمش بنقدر نقول إن لينك الدعم بيظهر ولا لأ. المفتاح زي ما هو، والحفظ مش متأثر.</p><Button size="sm" className="mt-1.5" onClick={()=>setLandingPricingTry(n=>n+1)}>اقرأ الاشتراكات تاني</Button></div>}
                {landingPricingState==='ok'&&landingPricing&&landingPricing.instapayEnabled===false&&landingPricing.paypalEnabled===false&&<div className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" data-testid="support-toggle-no-method"><p>المفتاح ده بيخص لينك «ادعمنا» في تذييل الموقع. اللينك مش بيظهر دلوقتي لأن إنستاباي وباي بال مقفولين في «الاشتراكات والمدفوعات». افتح طريقة دفع واحدة على الأقل، واللينك هيظهر في التذييل حسب المفتاح.</p><Button size="sm" className="mt-1.5" onClick={()=>go('promos')}>افتح الاشتراكات والمدفوعات</Button></div>}
              </fieldset>
              <WebsiteFaqEditor value={customFaqs} onChange={setCustomFaqs} disabled={saving||staticLoading||!settingsReady||!!settingsReview}/>

            </Card>}
            {websiteSection==='links'&&<Card title="الروابط والأسعار الاحتياطية"
              subtitle="أسعار الباقات المعتمدة بتتعدل من الاشتراكات والمدفوعات. الموقع بيستخدم الأسعار هنا لو إعدادات التسعير المستقلة مش متاحة.">
              <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">كل الروابط لازم تبدأ بـ https:// · سيب أي خانة فاضية لو مش عايزها تظهر.</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[[fbUrl,setFbUrl,'فيسبوك','https://www.facebook.com/'],[igUrl,setIgUrl,'إنستجرام','https://www.instagram.com/'],[ttUrl,setTtUrl,'تيك توك','https://www.tiktok.com/@'],[ytUrl,setYtUrl,'يوتيوب','https://www.youtube.com/@'],[shareUrl,setShareUrl,'رابط الدعوة',SHARE_SITE]].map(([value,setValue,label,placeholder])=>
                  <label key={label} className="grid gap-1 text-xs font-bold">{label}<input className={inp} dir="ltr" inputMode="url" placeholder={placeholder} value={value} onChange={e=>setValue(e.target.value)} /></label>)}
                {(()=>{const raw=String(shareUrl||'').trim();if(!raw)return null;let host='';try{host=new URL(raw).hostname}catch{return null}const canonical=new URL(SHARE_SITE).hostname;if(!host||host===canonical)return null;return <p className="text-xs font-normal text-amber-800 dark:text-amber-200 sm:col-span-2" data-testid="share-host-warning">{`رابط الدعوة على مضيف تاني (${host})، والمضيف الحالي للموقع ${canonical}. مش هيمنع الحفظ، والروابط اللي اتشاركت قبل كده بتفضل شغالة، بس كل دعوة جديدة هتتولد على ${host} طول ما القيمة دي متسجلة.`}</p>})()}
                <label className="grid gap-1 text-xs font-bold">رسالة الدعوة ({'{CODE}'})<textarea className={inp} rows={2} value={shareMsg} onChange={e=>setShareMsg(e.target.value)}/><span className="text-xs font-normal text-slate-500 dark:text-slate-400">{'{CODE}'} هو كود دعوة المستخدم، وبيتستبدل بكوده لما يبعت الدعوة.</span></label>
                <label className="grid gap-1 text-xs font-bold">شهري احتياطي بالجنيه<input type="number" min="1" className={inp} value={proPriceMonthly} onChange={e=>setProPriceMonthly(e.target.value)} /></label>
                <label className="grid gap-1 text-xs font-bold">سنوي احتياطي بالجنيه<input type="number" min="1" className={inp} value={proPriceYearly} onChange={e=>setProPriceYearly(e.target.value)} /></label>
              </div>
            </Card>}

          </div>}

          {tab==='social'&&can(s,'settings')&&<div className="space-y-4">
            <PageHeader title="بطاقات السوشيال ميديا" subtitle="مولّد بوست جاهز للنشر بهوية رفيق: بتعمل صورة وتحمّلها، ومش إعداد من إعدادات الموقع." />
            <div className={card+' space-y-3'}>
              <h3 className="font-bold text-sm">مولّد بطاقات السوشيال ميديا</h3>
              <p className="text-xs text-slate-500">صمّم وحمّل بوست سوشيال ميديا رسمي بهوية رفيق (أخضر نيلي + زمردي + ذهبي) جاهز للنشر على فيسبوك وإنستجرام بضغطة زر وبدون أي برامج تصميم.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={inp} value={socialPostTitle} onChange={e=>setSocialPostTitle(e.target.value)} placeholder="عنوان البوست الرئيسي"/>
                <input className={inp} value={socialPostTag} onChange={e=>setSocialPostTag(e.target.value)} placeholder="الشارة العلوية"/>
                <textarea rows={2} className={inp+' sm:col-span-2'} value={socialPostBody} onChange={e=>setSocialPostBody(e.target.value)} placeholder="نص البوست التفصيلي..."/>
              </div>
              {socialPreview.url&&<img data-testid="social-card-preview" src={socialPreview.url} alt="معاينة بطاقة البوست قبل التحميل" className="mx-auto block w-full max-w-[240px] rounded-xl border border-line dark:border-night-line"/>}
              {socialPreview.error&&<p role="alert" className="text-xs text-rose-600">{socialPreview.error}</p>}
              <p className="text-xs text-slate-500">المعاينة دي هي نفس البطاقة اللي الزرار بينزّلها.</p>
              <button type="button" onClick={async()=>{
                if(!socialPostTitle.trim()&&!socialPostBody.trim()){setMsg('اكتب عنوان أو نص للبوست الأول. البطاقة الفاضية مش هتتولّد.');return}
                try{
                  const blob=await generateSocialPostCardPng({tag:socialPostTag,title:socialPostTitle,body:socialPostBody})
                  await shareOrDownloadPngBlob(blob,`rafeeq-social-${today()}.png`,socialPostTitle||'بوست رفيق')
                  setMsg('البطاقة اتولّدت وطلبنا تحميلها أو مشاركتها، مربعة بمقاس 1080 في 1080.')
                }catch{setMsg('تعذر توليد البطاقة أو تحميلها. ما اتحمّلش أي ملف. جرّب تاني.')}
              }} className={btn+' bg-nile text-white dark:bg-brand'}>تحميل بطاقة البوست</button>
            </div>
          </div>}

          {tab==='audio'&&can(s,'settings')&&<>
            {!staticLoading&&!settingsReady&&<p role="alert" className="mb-3 text-sm font-bold text-rose-700 dark:text-rose-300">إعدادات الأذان والنغمات ما اتقرتش من الخادم، فالقيم تحت مش القيم الحالية. الخانات مقفولة. <Button size="sm" onClick={()=>loadStatic(false,['settings'],true)}>إعادة القراءة</Button></p>}
            {staticLoading&&!settingsReady&&<p role="status" className="mb-3 text-sm">جاري قراءة الإعدادات من الخادم. الخانات مقفولة لحد ما توصل.</p>}
            <fieldset disabled={!settingsReady} className="min-w-0"><AdminAudio smartTemplates={smartTemplates} setSmartTemplates={setSmartTemplates} advEnabled={advEnabled} setAdvEnabled={setAdvEnabled} advMax={advMax} setAdvMax={setAdvMax} advQuietOn={advQuietOn} setAdvQuietOn={setAdvQuietOn} advQuietFrom={advQuietFrom} setAdvQuietFrom={setAdvQuietFrom} advQuietTo={advQuietTo} setAdvQuietTo={setAdvQuietTo} advCats={advCats} setAdvCats={setAdvCats} defaultPrayerStyle={defaultPrayerStyle} setDefaultPrayerStyle={setDefaultPrayerStyle} defaultAppTone={defaultAppTone} setDefaultAppTone={setDefaultAppTone} prayerAudioOverrides={prayerAudioOverrides} setPrayerAudioOverrides={setPrayerAudioOverrides} disabledTones={disabledTones} setDisabledTones={setDisabledTones} radioOverride={radioOverride} setRadioOverride={setRadioOverride} customAdhkar={customAdhkar} setCustomAdhkar={setCustomAdhkar} newDhikrCat={newDhikrCat} setNewDhikrCat={setNewDhikrCat} newDhikrText={newDhikrText} setNewDhikrText={setNewDhikrText} newDhikrRef={newDhikrRef} setNewDhikrRef={setNewDhikrRef} newDhikrCount={newDhikrCount} setNewDhikrCount={setNewDhikrCount} newTplTitle={newTplTitle} setNewTplTitle={setNewTplTitle} newTplCat={newTplCat} setNewTplCat={setNewTplCat} newTplHour={newTplHour} setNewTplHour={setNewTplHour} newTplMin={newTplMin} setNewTplMin={setNewTplMin} newTplWeekday={newTplWeekday} setNewTplWeekday={setNewTplWeekday} newTplTab={newTplTab} setNewTplTab={setNewTplTab} newTplBody={newTplBody} setNewTplBody={setNewTplBody} updNoticeOn={updNoticeOn} setUpdNoticeOn={setUpdNoticeOn} updText={updText} setUpdText={setUpdText} saveAllSettings={saveAllSettings} inp={inp} btn={btn} card={card} settingsState={d.sources?.settings}/></fieldset>
          </>}

          {tab==='family'&&can(s,'catalog')&&<div className="space-y-4">
            <div className={card+' space-y-3'}>
              <h2 className="font-bold text-sm">تنبيهات الخزنة</h2>
              {can(s,'settings')&&<VaultAlertSettings/>}

            </div>
          </div>}
  </>
}
