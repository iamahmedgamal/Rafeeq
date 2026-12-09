// Submission channel in two states, as the product decided: «أونلاين» only when the service's own published
// text says so, and «حضوري» for everything else. A sentence that doubts or denies an online route is never
// read as an online claim, so a page that says «لم نثبت طلبًا إلكترونيًا» stays حضوري instead of turning
// into a promise the source does not make.
const DIACRITICS = /[\u064B-\u0652\u0670\u0640]/g
const normalise = text => String(text || '')
  .replace(DIACRITICS, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  .replace(/\s+/g, ' ')
const ONLINE = /(اونلاين|الكتروني|الكترونيا|عبر الانترنت|من الموقع|الموقع الرسمي|بوابه|مصر الرقميه|تطبيق)/
const OFFICE = /(حضور|في المكتب|بالمكتب|السجل المدني|وحده|وحدات|قسم المرور|مرور محل|المصلحه|مكتب|مركز خدمات|الشهر العقاري|بنك|الاداره|فروع|فرع|المستشفي|النيابه)/
const DOUBT = /(لم نتحقق|لم يختبر|لم نثبت|لم نجرب|لم نتمكن|غير متحقق|غير مؤكد|لم تتاكد|لم يتاكد|غير محسوم|لم تحسم|مش متاكد|لا نضمن|غير مثبت|لم تثبت|قريبا|مش مؤكد|لم يتم التاكد|لسه ما اتاكدش)/
const DENIED = /(مش بتتكلم|مش بتقول|مش بتيح|مش متاح|لا يذكر|لا تذكر|لم تذكر|لا يوجد|مفيش|مافيش|مافيهوش|مالوش|لا يتم|مش بيتم|غير متاح|لا يسمح|لا تثبت|لا يثبت|لا تؤكد|مش طلب|مش خدمه|مش تسجيل|مش بديل|مش اثبات|مش نقل)/
const IN_PERSON_ONLY = /(مسار حضوري|حضوري فقط|حضور فقط|حضور للتصوير|حضور شخصي|في المكتب فقط)/
const sentencesOf = text => text.split(/[.\n؛!؟]+/).map(x => x.trim()).filter(Boolean)
const affirmed = line => !DOUBT.test(line) && !DENIED.test(line) && !IN_PERSON_ONLY.test(line)

// A short list the prose could not settle on its own, read one by one and recorded here with the reason.
// «hadory» = the source does not put this paper online even though a neighbouring sentence mentions a portal.
const REVIEWED = {
  'id-card/lost': 'hadory', // «بدل الفاقد له صفحة مصر الرقمية العامة» is a general page, not a stated online request
  'insurance/office': 'hadory', // the office paper of a service whose online text covers the inquiry only
  'birth-cert/late': 'hadory', // «إجراء منفصل عن طلب الشهادة المميكنة أونلاين؛ التفاصيل غير متحققة»
  'birth-cert/fix': 'hadory',
  'integrated-card/renew': 'hadory', // «بوابة تعديل البيانات أو البدل ليست مسار التجديد الدوري»
  takaful: 'hadory', // «بوابة الاستعلام والشكاوى ليست إثباتًا لإتاحة تسجيل طلب جديد أونلاين»
  'social-insurance-print': 'hadory', // the online part is the inquiry, «مش إثبات استخراج برنت مختوم»
  'cairo-giza-traffic-units': 'hadory', // the service is the unit's address; the portal books a visit there
  'military-cert/exempt': 'hadory', // «شهادة الإعفاء والمعاملة التجنيدية مسار مختلف»
  'family-record/family': 'online', // the variant's own line omits it, the service text states «المتاح عبر الإنترنت»
}

// An explicit channel in the data wins over anything the prose implies: a variant that says «حضور» in a
// sentence the patterns cannot settle records `channel: 'office'` and stops being read as a guess.
export function submissionChannel(service, variant) {
  const stated = variant && (variant.channel === 'office' || variant.channel === 'online') ? variant.channel : ''
  const own = variant && Object.prototype.hasOwnProperty.call(variant, 'online') ? variant.online : service && service.online
  const text = normalise(own)
  const lines = sentencesOf(text)
  const online = lines.some(line => ONLINE.test(line) && affirmed(line))
  const office = lines.some(line => OFFICE.test(line) && affirmed(line))
  const settled = !online && (!text || DOUBT.test(text) || DENIED.test(text))
  const key = variant ? `${service && service.id}/${variant.id}` : String(service && service.id)
  const reviewed = REVIEWED[key]
  const finalOnline = stated ? stated === 'online' : (reviewed ? reviewed === 'online' : online)
  const finalOffice = stated ? stated === 'office' : office
  return { online: finalOnline, office: finalOffice, unsettled: stated || reviewed ? false : settled, reviewed: !!(stated || reviewed), text: String(own || '') }
}
export const channelLabel = c => (c && c.online ? 'أونلاين' : 'حضوري')
export const UNSETTLED_LINE = 'مفيش تأكيد رسمي إن الخدمة دي بتتعمل أونلاين، فالأضمن تروح المكتب.'

// The badge above the route chips answers for the service, not for a route nobody has picked yet. It used to
// receive a placeholder route whose text was empty, so a service whose every route reads «بتتعمل أونلاين» still
// wore «حضوري» above them — the papers screen carried both claims at once (traffic fines, 9 December 2026).
export function serviceChannel(service, variant, variants = []) {
  if (variant) return submissionChannel(service, variant)
  const own = submissionChannel(service)
  if (own.online || !variants.length) return own
  const route = variants.map(x => submissionChannel(service, x)).find(c => c.online)
  return route ? { ...own, online: true, unsettled: false } : own
}

// A service that runs online has no office to ask, and a service that runs in person has no portal to check.
// The fee lines used to tell everyone to ask the office, which the online-only papers screens contradicted.
export const feeCaveat = online => online
  ? 'الرسوم النهائية بتختلف حسب حالتك، فاتأكد من الرقم على صفحة الخدمة قبل ما تدفع.'
  : 'الرسوم النهائية بتختلف حسب حالتك، فاسأل المكتب قبل ما تدفع.'
export const feeAskLine = online => (online ? 'الرسوم والمدة: بتظهر على صفحة الخدمة' : 'الرسوم والمدة: اسأل المكتب')
export const papersFootnote = online => (online
  ? 'الأوراق والرسوم للحالات الشائعة، واتأكد من صفحة الخدمة. رفيق مش جهة حكومية.'
  : 'الأوراق والرسوم للحالات الشائعة، واتأكد من المكتب. رفيق مش جهة حكومية.')
