// Professional English localization helpers & content dictionary for Rafeeq
// Supports both static data translation and server-provided *En fields via pickLang().
import { HEALTH_FEATURES } from './features.js'


export const EN_SERVICES = {
  'egypt-post': {
    name: 'Egypt Post & Postal Civil Registry',
    online: 'Available online via Digital Egypt or at computerized Egypt Post branches',
    note: 'Many major post offices operate evening shifts until 6:00 PM.'
  },
  'poison-centers': {
    name: 'Poison Control & Critical Emergency (24/7)',
    online: 'Call 137 or 123 immediately — do not wait for online booking',
    note: 'Ain Shams and Kasr Al-Ainy Poison Control Centers operate 24/7.'
  },
  'notary-office': {
    name: 'Real Estate & Notary Public (Shahr El-Aqary)',
    online: 'Book appointments via Digital Egypt or "Arghab fi Amal Tawkeel" app',
    note: 'Online appointment booking significantly reduces wait time at busy branches.'
  },
  'national-id': {
    name: 'National ID Card (New / Renewal)',
    online: 'Renewal & replacement available via Digital Egypt or Civil Registry machines',
    note: 'First-time issuance or data changes require visiting your local Civil Registry office.'
  },
  'passport': {
    name: 'Egyptian Passport (First-Time)',
    online: 'In-person only at the Passports & Immigration Authority',
    note: 'Express same-day and next-day processing tiers are available at Abbasiya HQ.'
  },
  'drivers-license': {
    name: 'Private Driver’s License (First-Time)',
    online: 'In-person at your local Traffic Unit (medical & driving test required)',
    note: 'Valid for 10 years from issuance.'
  },
  'social-insurance': {
    name: 'Insurance Number & Social Insurance Printout',
    online: 'Query via NOSI website or Digital Egypt; stamped printout from insurance office',
    note: 'Digital printout is accepted by many employers unless an official stamp is requested.'
  },
  'birth-cert': {
    name: 'Computerized Birth Certificate',
    online: 'Available online via Digital Egypt, Egypt Post, or smart kiosks',
    note: 'First-time birth registration must be done at the local Health Office within 15 days.'
  },
  'criminal-record': {
    name: 'Criminal Record Certificate (Fesh)',
    online: 'Available online via MOI website if you already have registered fingerprints',
    note: 'Valid for 3 months and addressed to a specific entity.'
  },
  'drivers-renewal': {
    name: 'Private Driver’s License Renewal',
    online: 'Available online via MOI Traffic Portal after clearing traffic fines',
    note: 'Requires a valid Traffic Fines Clearance Certificate (Bara’at Zemma).'
  },
  'passport-renewal': {
    name: 'Egyptian Passport Renewal',
    online: 'In-person at your district Passports Office',
    note: 'Bring your old passport and valid National ID.'
  },
  'marriage-cert': {
    name: 'Computerized Marriage Certificate',
    online: 'Available online via Digital Egypt, Egypt Post, or smart kiosks',
    note: 'Issued only to spouses or first-degree relatives.'
  },
  'death-cert': {
    name: 'Computerized Death Certificate',
    online: 'Available via Digital Egypt or Civil Registry offices',
    note: 'Issued to first-degree relatives with valid National ID.'
  },
  'family-record': {
    name: 'Computerized Family Record (Qaid A’ely)',
    online: 'Available via Digital Egypt if previously issued; first-time in person',
    note: 'First-time requests require verifying all family members at the Civil Registry.'
  },
  'id-lost': {
    name: 'National ID: Lost or Damaged Replacement',
    online: 'Available via Digital Egypt & MOI Civil Status portal',
    note: 'If lost, report promptly to protect against unauthorized use.'
  },
  'military-cert': {
    name: 'Military Service Status Certificate',
    online: 'Request online via Tagneed MOI/MOD portal with home or pickup delivery',
    note: 'Processing usually takes 3–7 business days.'
  },
  'id-address': {
    name: 'Update Residential Address on National ID',
    online: 'In-person at Civil Registry with recent utility bill or lease/deed',
    note: 'Utility bill must match the applicant or be accompanied by notarized lease/deed.'
  },
  'travel-permit': {
    name: 'Military Travel Permit (Youth / Reserve)',
    online: 'Available 24/7 via the Military Recruitment (Tagneed) website',
    note: 'Approved permits are linked electronically to airport passport control.'
  },
  'work-stub': {
    name: 'Work Registration Certificate (Ka’b El-Amal)',
    online: 'Per the digital.gov.eg certificate page (read 22 Nov 2026): requires sign-in. Fees and duration are unconfirmed.',
    note: 'The portal page lists upload-type conditions (qualification, military status, insurance number and others). Fees and time are not stated there.'
  },
  'ration-card': {
    name: 'Ration Card Services (Lost / Transfer / Add Members)',
    online: 'Available via Digital Egypt & Tamween portal',
    note: 'Track card printing status via Digital Egypt before visiting the supply office.'
  },
  'integrated-card': {
    name: 'Integrated Services Card (Persons with Disabilities)',
    online: 'Register medical assessment via Ministry of Health, then MOSS portal',
    note: 'Provides access to customs-exempt vehicles, transit discounts, and social support.'
  },
  'tax-card': {
    name: 'Tax Card Issuance (First-Time)',
    online: 'In-person at the Tax Authority office with commercial lease & ID',
    note: 'Required before issuing a Commercial Register.'
  },
  'commercial-register': {
    name: 'Commercial Register (New / Renewal)',
    online: 'Available via Digital Egypt (renewal/extracts) or GAFI / Chamber of Commerce',
    note: 'Valid for 5 years and renewable online.'
  },
  'work-permit-abroad': {
    name: 'Work Permit Abroad (New / Renewal)',
    online: 'Available via MOI Work Permits portal or airport/governorate offices',
    note: 'Required for Egyptians employed abroad under foreign contracts.'
  },
  'takaful-karama': {
    name: 'Takaful & Karama Social Pension',
    online: 'Apply & inquire via Ministry of Social Solidarity (MOSS) portal or local unit',
    note: 'Requires social & income eligibility verification.'
  },
  'state-treatment': {
    name: 'State-Funded Medical Treatment Decision',
    online: 'Submitted by accredited public/university hospitals to Specialized Medical Councils',
    note: 'Emergency cases receive expedited electronic approval within 48 hours.'
  },
  'company-setup': {
    name: 'Company or Sole Proprietorship Setup (GAFI)',
    online: 'Online reservation & electronic incorporation via GAFI Investors Portal',
    note: 'One-stop shop completes Tax Card, Commercial Register, and Social Insurance.'
  },
  'traffic-fines': {
    name: 'Traffic Fines Inquiry, Payment & Appeal',
    online: 'Full online service via Public Prosecution Traffic Portal & Digital Egypt',
    note: 'Online appeals are free and pause late fees until reviewed.'
  },
  'electric-meter': {
    name: 'Coded or Smart Electricity Meter Application',
    online: 'Apply online via Unified Electricity Services Platform',
    note: 'Upload clear property docs and accurate GPS coordinates.'
  },
  'marriage-divorce-extract': {
    name: 'Computerized Marriage / Divorce Extract',
    online: 'Available online via Digital Egypt with postal delivery',
    note: 'Instant pickup is also available at Civil Registry kiosks.'
  },
  'car-sale-poa': {
    name: 'Vehicle Sale Power of Attorney (Notary)',
    online: 'Book appointment & pre-fill data via Digital Egypt',
    note: 'Both buyer details and valid vehicle license are required.'
  },
  'property-tax': {
    name: 'Real Estate Property Tax Inquiry & Payment',
    online: 'Available via Digital Egypt & Real Estate Tax Authority',
    note: 'Primary family residence is exempt up to the statutory threshold.'
  },
  'universal-health': {
    name: 'Universal Health Insurance Registration',
    online: 'Register via Digital Egypt or nearest Family Medicine Unit (in covered governorates)',
    note: 'Covers all registered dependents after a comprehensive family checkup.'
  },
  'power-bill-installment': {
    name: 'Electricity Bill Appeal or Debt Installment',
    online: 'Submit meter reading & appeal via Unified Electricity Services Platform',
    note: 'Attach a clear photo of the actual meter reading to speed up review.'
  },
  'car-license-renewal': {
    name: 'Vehicle License Renewal & Technical Inspection',
    online: 'Pay fines & compulsory insurance online; pickup or inspect at Traffic Unit',
    note: 'Private cars under 3 years old are often eligible for postal renewal.'
  },
  'tamween-services': {
    name: 'Supply & Ration Card Services',
    online: 'Available via Digital Egypt',
    note: 'Ensure mobile number is registered in the cardholder’s name.'
  },
  'premarital-health': {
    name: 'Premarital Health Screening Certificate',
    online: 'In-person at accredited Ministry of Health units (at least 14 days before contract)',
    note: 'Valid for 6 months from issuance.'
  },
  'water-meter': {
    name: 'Water Meter Connection & Installation',
    online: 'Apply at your district Water & Wastewater Company customer service center',
    note: 'Technical inspection determines installation quote.'
  }
}

export const EN_EMERGENCY = {
  '122': { n: 'Police Emergency', d: 'Urgent police & security reports' },
  '123': { n: 'Ambulance', d: 'Medical emergencies & critical accidents' },
  '180': { n: 'Fire & Civil Defense', d: 'Fires, rescue & civil protection' },
  '137': { n: 'Health & Poison Control', d: 'Central emergency room, ICU & poison centers' },
  '129': { n: 'Natural Gas Emergency', d: 'Gas leaks & urgent pipeline issues' },
  '121': { n: 'Electricity Emergency', d: 'Power outages & electrical faults' },
  '125': { n: 'Water & Sanitation', d: 'Water pipe bursts & drainage faults' },
  '16000': { n: 'Child Helpline', d: 'National Council for Childhood & Motherhood' },
  '15115': { n: 'National Council for Women', d: 'Legal & social family support' },
  '16023': { n: 'Addiction Treatment', d: 'Free & confidential treatment hotline' },
  '01221110000': { n: 'Highway Rescue', d: 'General Traffic Dept. — highway accidents' },
  '126': { n: 'Tourist Police', d: 'Tourist assistance & safety reports' },
  '19588': { n: 'Consumer Protection', d: 'Pricing & commercial fraud complaints' },
  '16217': { n: 'Social Insurance Hotline', d: 'National Organization for Social Insurance' },
  '16528': { n: 'Unified Government Complaints', d: 'Government services complaints portal (www.shakwa.eg)' },
  '19468': { n: 'Labor Complaints Hotline', d: 'Ministry of Labor — worker complaints & inquiries' }
}

const EN_UI = {
  // General & Common
  'الكل': 'All',
  'بحث': 'Search',
  'إغلاق': 'Close',
  'حفظ': 'Save',
  'إلغاء': 'Cancel',
  'تعديل': 'Edit',
  'حذف': 'Delete',
  'إرسال': 'Send',
  'تفعيل': 'Activate',
  'مفعل': 'Enabled',
  'معطل': 'Disabled',
  'جديد': 'New',
  'مجاني': 'Free',
  'قريباً': 'Coming Soon',
  // Emergency
  'النجدة': 'Emergency Hotlines',
  'أرقام الطوارئ المصرية الرسمية — اضغط للاتصال الفوري': 'Official Egyptian emergency numbers — tap to call immediately',
  'اتصال': 'Call',
  // Services
  'الأوراق المطلوبة': 'Required Documents',
  'الخطوات': 'Steps',
  'الرسوم التقريبية': 'Estimated Fees',
  'الموقع الرسمي': 'Official Portal',
  'متاح أونلاين': 'Online Availability',
  'ملاحظة مهمة': 'Important Note',
  'اسأل مجرّب': 'Ask Community',
  // Transit
  'المترو': 'Metro',
  'الميكروباصات والمواقف': 'Microbus & Hubs',
  'أتوبيسات النقل العام': 'Public Buses',
  'الأتوبيس الترددي (BRT)': 'BRT Bus',
  'القطار الكهربائي (LRT)': 'LRT Train',
  'المونوريل': 'Monorail',
  'القطارات': 'Railways',
  'أقرب محطة مترو ليا': 'Nearest Metro Station',
  'أقرب موقف ليا': 'Nearest Microbus Hub',
  'أقرب محطة مونوريل ليا': 'Nearest Monorail Station',
  'أقرب محطة ترددي ليا': 'Nearest BRT Station',
  'أقرب محطة LRT ليا': 'Nearest LRT Station',
  'أقرب محطة قطار ليا': 'Nearest Train Station',
  'تضمين الخط الرابع (الهرم — الفسطاط / تحت الإنشاء)': 'Include Metro Line 4 (Pyramids – Fustat / Under Construction)',
  'خريطة الشبكة التفاعلية (تعمل بدون إنترنت)': 'Interactive Offline Network Map',
  // Community
  'اسأل مجرّب — مجتمع رفيق': 'Ask an Expert — Rafeeq Community',
  'المصالح الحكومية': 'Gov Services',
  'الشارع والمواصلات': 'Street & Transit',
  'الأهالي والتربية': 'Parents & Schools',
  'استفسار': 'Question',
  'تجربة ناجحة': 'Success Story',
  'تحذير': 'Warning',
  'تحديث رسوم': 'Fee Update',
  'بوست جديد': 'New Post',
  'نشر': 'Publish',
  'رد': 'Reply',
  'الرد كـ رفيق الرسمي ✓': 'Reply as Official Rafeeq ✓',
  'الرد كحساب «رفيق» الرسمي الموثّق': 'Reply as Verified Official Rafeeq',
  // Family
  'بيتك وأسرتك': 'Your Home & Family',
  'إضافة فرد': 'Add Member',
  ...(HEALTH_FEATURES ? { 'الأدوية والجرعات': 'Meds & Doses', 'النمو': 'Growth Log', 'التحاليل': 'Lab Tests', 'تذكيرات الأدوية والتطعيمات': 'Medication & Vaccine Reminders', 'بطاقة الأسرة (صورة)': 'Family Health Card (Image)' } : {}),
  'مشاركة العائلة (Family Pro)': 'Family Sharing (Family Pro)',
  'زوج': 'Husband',
  'زوجة': 'Wife',
  'ابن': 'Son',
  'ابنة': 'Daughter',
  'أب': 'Father',
  'أم': 'Mother',
  'شخص بالغ': 'Adult',
  'أخرى': 'Other',
  // Subscription
  'مزايا رفيق Pro (تكفي الأسرة كلها):': 'Rafeeq Pro Benefits (Covers Your Whole Family):',
  'بعد التحويل، ابعتلنا الإثبات لتفعيل حسابك:': 'After transferring, send your payment proof to activate:',
  'إرسال إثبات الدفع للتفعيل': 'Submit Payment Proof',
  'تفعيل كود برومو': 'Redeem Promo Code',
  'شهري': 'Monthly',
  '3 شهور': '3 Months',
  'سنوي': 'Annual',
  // Branded Image Cards & New v2.2 Features
  'بطاقة الخدمة (صورة)': 'Service Guide Card (Image)',
  'بطاقة المسار (صورة)': 'Transit Route Card (Image)',
  'بطاقة القطار (صورة)': 'Train Schedule Card (Image)',
  'بطاقة الرحلة (صورة)': 'Trip Details Card (Image)',
  'بطاقة المدرسة (صورة)': 'School Info Card (Image)',
  'بطاقة الفاتورة (صورة)': 'Bill Summary Card (Image)',
  'بطاقة الميزانية (صورة)': 'Monthly Budget Card (Image)',
  'بطاقة البوست (صورة)': 'Social Post Card (Image)',
  '+ اقترح خط مواصلات': '+ Suggest Transit Route',
  'اقترح خط مواصلات': 'Suggest a Transit Route',
  'سوبر جيت وباصات السفر': 'SuperJet & Intercity Buses',
  'ميكروباص / موقف': 'Microbus / Hub',
  'أتوبيس نقل عام / ميني باص': 'Public Bus / Minibus',
  'سوبر جيت / باص سفر': 'SuperJet / Intercity Bus',
  'قطار سكة حديد': 'Railway Train',
  'مترو / ترددي BRT / مونوريل': 'Metro / BRT / Monorail',
  'تلاوة آية محددة': 'Recite Specific Ayah',
  'اضغط على رقم الآية لتلاوتها مباشرة': 'Tap any Ayah number to recite it directly'
}

export function trEn(text, lang = 'ar') {
  if (lang !== 'en' || !text) return text
  return EN_UI[text] || text
}

// Automatically prefers server/object *En fields when present, then static map, then fallback
export function pickLang(obj, field, lang = 'ar') {
  if (!obj) return ''
  if (lang === 'en') {
    if (obj[`${field}En`]) return obj[`${field}En`]
    if (obj.en && obj.en[field]) return obj.en[field]
    if (obj.id && EN_SERVICES[obj.id]?.[field]) return EN_SERVICES[obj.id][field]
    if (typeof obj[field] === 'string' && EN_UI[obj[field]]) return EN_UI[obj[field]]
  }
  return obj[field] || ''
}
