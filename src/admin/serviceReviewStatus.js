import { isValidHttpsUrl, isValidIsoDate } from '../utils/dataValidation.js'

const fieldLabels = {
  docs:'الأوراق المطلوبة',conditions:'الشروط',online:'الخدمة عبر الإنترنت',steps:'الخطوات',validity:'مدة الصلاحية',fees:'الرسوم',delivery:'التسليم',duration:'مدة الإجراء',photos:'الصور',eligibility:'الاستحقاق',channels:'قنوات التقديم',versions:'أنواع النسخ',medical:'الكشف الطبي',training:'التدريب',renewal:'التجديد',appeal:'التظلم',divorce:'الطلاق',guarantor:'الضامن',governorates:'المحافظات',
  'damaged-replacement-online':'بدل التالف عبر الإنترنت','one-window':'الشباك الواحد','no-extra-payments':'عدم طلب مدفوعات إضافية','safety-equipment-requirement-removed':'إلغاء اشتراط معدات السلامة','trial-start-2026-10-01':'تاريخ بدء التجربة','online-conditions':'شروط التقديم عبر الإنترنت','embassy-route':'إجراءات السفارة','change-of-data':'تغيير البيانات','delivery-time':'مدة التسليم','general-passport-documents':'أوراق جواز السفر العامة','online-copy-conditions':'شروط استخراج نسخة عبر الإنترنت','online-docs':'الأوراق المطلوبة عبر الإنترنت','online-delivery':'التوصيل للطلب الإلكتروني','rejection-flow':'الإجراء عند الرفض','docs-capital-companies':'أوراق شركات الأموال','certificate-delivery':'تسليم الشهادة',
  'police-report-requirement':'اشتراط محضر شرطة','notary-steps':'خطوات التوثيق','by-capacity-route':'الإجراءات حسب الصفة','other-poa-types':'أنواع التوكيلات الأخرى','current-tariff':'التعريفة الحالية','renewal-specific-documents':'أوراق التجديد الخاصة','old-passport-handover':'تسليم جواز السفر القديم','online-process':'إجراءات الطلب الإلكتروني','marital-certificate':'وثيقة الحالة الاجتماعية','first-issue':'الاستخراج لأول مرة','new-certificate':'الشهادة الجديدة','in-person-route':'التقديم بالحضور','in-person-docs':'أوراق التقديم بالحضور','upload-requirements':'متطلبات رفع الملفات','lost-copy':'بدل الفاقد','transfer-service':'نقل الخدمة','add-members':'إضافة الأفراد','edition-currency':'حداثة النسخة','simplified-registration':'التسجيل المبسط','new-registration':'التسجيل الجديد','partnership-docs':'أوراق شركات الأشخاص','sole-proprietorship':'المنشأة الفردية','one-person-company-docs':'أوراق شركة الشخص الواحد','free-zone':'المنطقة الحرة','payment-steps':'خطوات السداد','title-body-mismatch':'تطابق العنوان مع المحتوى','non-muslim':'إجراءات غير المسلمين','civil-registry-route':'إجراءات السجل المدني','inspection-requirements':'متطلبات الفحص','phone-requirement':'اشتراط رقم الهاتف','appointment-availability':'إتاحة المواعيد','ordinary-unit-requirements':'متطلبات الوحدة العادية','trial-implementation':'التشغيل التجريبي'
}
export const reviewFieldLabel = key => fieldLabels[key] || key

// A record-wide governance/default date is not evidence that every service field is current.
// The partial label only says "the fees were examined" when the review actually named the fee field.
const namesFeeField = fields => fields.includes('fees') || fields.includes('current-tariff')
export function serviceReviewStatus(service, now = Date.now()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now))
  const age = value => isValidIsoDate(value) && value <= today ? Math.floor((Date.parse(today + 'T00:00:00Z') - Date.parse(value + 'T00:00:00Z')) / 86400000) : null
  const checkedFields = [...new Set((Array.isArray(service?.checkedFields) ? service.checkedFields : []).filter(field => typeof field === 'string' && field.trim()))]
  const unresolvedFields = [...new Set((Array.isArray(service?.unresolvedFields) ? service.unresolvedFields : []).filter(field => typeof field === 'string' && field.trim()))]
  // A field the official page does not publish is answered, not open, and not a value either. The screen counts
  // it apart from the open fields so a record can never read as complete because the number is missing.
  const notPublished = Array.isArray(service?.notPublished)
    ? [...new Set(service.notPublished.filter(field => typeof field === 'string' && field.trim()))]
    : [...new Set(Object.keys(service?.notPublished || {}).filter(field => service.notPublished[field] === true))]
  const checkedAge = age(service?.checkedAt)
  const scoped = checkedAge !== null && checkedFields.length > 0 && isValidHttpsUrl(service?.sourceUrl)
  const legacyDate = [service?.legacyVerifiedAt, service?.verifiedAt].find(value => age(value) !== null)
  return {
    state: scoped ? (checkedAge > 90 ? 'stale' : 'partial') : 'needs_verification',
    label: scoped
      ? (checkedAge > 90
          ? 'مراجعة حقول قديمة'
          : namesFeeField(checkedFields)
            ? 'فحص حقول يشمل الرسوم، مش ضمان سعر حالي'
            : 'مراجعة حقول محددة، مش تحقق كامل')
      : 'تحتاج تحقق من المصدر',
    date: scoped ? service.checkedAt : legacyDate || null,
    dateLabel: scoped ? 'تاريخ فحص الحقول' : legacyDate ? 'تاريخ مرجعي قديم، مش فحص جديد' : 'لا يوجد فحص حقول موثق',
    checkedFields: scoped ? checkedFields : [], unresolvedFields, notPublished,
    unverified: service?.unverified === true,
    sourceUrl: scoped ? service.sourceUrl : null,
    days: scoped ? checkedAge : 9999
  }
}
