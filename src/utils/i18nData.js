export const DICT={
  ar:{
    appName:'رفيق',
    tagline:'معاك في كل خطوة',
    home:'الرئيسية',
    services:'المصالح',
    transit:'المواصلات',
    worship:'العبادات',
    family:'الأسرة',
    profile:'حسابي',
    backHome:'الرئيسية',
    searchPh:'دوّر على خدمة أو مكتب أو محافظة أو مدرسة أو محطة...',
    whatToday:'عايز تخلص إيه النهارده؟',
    moreSections:'أقسام تانية',
    tourBtn:'جولة في التطبيق',
    nextPrayer:'الصلاة القادمة',
    langLabel:'اللغة / Language',
    themeLabel:'شكل التطبيق',
    lightMode:'وضع النهار',
    darkMode:'الوضع الليلي',
    supportProject:'ادعم تطوير واستمرار رفيق',
    errTitle:'حصل خطأ غير متوقع في القسم ده',
    errDesc:'ما تقلقش، بياناتك محفوظة. اضغط رجوع للرئيسية أو أعد المحاولة.',
    retry:'إعادة المحاولة',
    downloadApk:'تحميل التطبيق للأندرويد (APK)',
    downloadPlay:'حمّل التطبيق من Google Play',
    landingHero:'تطبيقك المصري للمصالح الحكومية (20+ خدمة)، حاسبة شرائح الكهرباء والمياه، دليل التجنيد والتأمينات، المترو والقطارات، ملف الأسرة وتطعيمات الأطفال، المصحف أوفلاين، وأذكار حصن المسلم — في مكان واحد.',
    freePlan:'الباقة الأساسية (لكل الناس)',
    proPlan:'رفيق Pro (عبر كود التفعيل)',
    faqTitle:'أسئلة شائعة',
    privacyTitle:'سياسة الخصوصية وإخلاء المسؤولية'
  },
  en:{
    appName:'Rafeeq',
    tagline:'With you at every step',
    home:'Home',
    services:'Services',
    transit:'Transit',
    worship:'Worship',
    family:'Family',
    profile:'Profile',
    backHome:'Home',
    searchPh:'Search services, offices, schools, or metro stations...',
    whatToday:'What would you like to get done today?',
    moreSections:'More Sections',
    tourBtn:'App Tour',
    nextPrayer:'Next Prayer',
    langLabel:'Language / اللغة',
    themeLabel:'Appearance',
    lightMode:'Light Mode',
    darkMode:'Dark Mode',
    supportProject:'Support Rafeeq Development',
    errTitle:'Something went wrong in this section',
    errDesc:'Your local data is safe. Tap Back to Home or Retry.',
    retry:'Retry',
    downloadApk:'Download Android App (APK)',
    downloadPlay:'Get it on Google Play',
    landingHero:'Your Egyptian companion for 20+ government services, electricity & water bill calculator, military & insurance guides, metro & rail routes, family health & vaccines, offline Mushaf, and full Hisn Al-Muslim Adhkar — all in one place.',
    freePlan:'Standard Plan (For Everyone)',
    proPlan:'Rafeeq Pro (Via Activation Code)',
    faqTitle:'Frequently Asked Questions',
    privacyTitle:'Privacy Policy & Disclaimer'
  }
}

export function getSavedLang(){
  try{return localStorage.getItem('rfq_lang')==='en'?'en':'ar'}catch{return 'ar'}
}

export function applyLangDoc(lang){
  try{
    document.documentElement.lang=lang
    document.documentElement.dir=lang==='en'?'ltr':'rtl'
    localStorage.setItem('rfq_lang',lang)
  }catch{}
}

