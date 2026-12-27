// One paper, three questions: where does it come from, how is it issued, and what does it cost.
//
// A paper row in a service's list used to be a tick box and nothing else: the only way to learn how a paper is
// obtained was the separate «محتاج ورق تاني الأول؟» fold, and only for the papers that fold happened to list.
// This module answers the three questions from data the app already holds, and says which of them the authority
// does not publish instead of filling the gap with a guess. Nothing here writes a fact of its own: the issuing
// record is a service in the same catalogue (a national ID card, a birth certificate, a criminal record…), and
// every line on the page is read out of that record.
import { docText, docIf, docCondition } from './serviceTemplate.js'
import { feeRowsForReader } from './feeState.js'
import { stepsFor } from './servicePapers.js'

// What each service's own page says the paper costs, in the channel it says it for (19 Dec 2026).
//
// A fee is not one number. The civil registry counter and the ministry's online portal price the same paper
// differently, and the criminal record prints the fee and the martyr stamp as two lines on purpose, so a table
// that added them would publish a figure no page publishes. Each row keeps its channel, and a service the
// authority prices nowhere keeps no rows at all: the page then says «مفيش رسم منشور» instead of a number.
// Rows were read on the pages cited in url; the ones that came from the paper research (the registration fees)
// carry the same source page as the rest of the civil registry table.
export const PAPER_FEES = {
  "skill-measure-cert": {
    rows: [
      { label: "شهادة قياس مستوى المهارة", price: "40 ج.م", channel: "حوالة بريدية باسم مدير مديرية القوى العاملة" },
    ],
    url: "https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%AF%D8%B1%D9%8A%D8%A8-%D8%A7%D9%84%D9%85%D9%87%D9%86%D9%8A/",
    readAt: "2026-12-19",
  },
  "id-card": {
    rows: [
      { label: "الرقم القومي — الاستمارة العادية", price: "50 ج.م", channel: "مكتب السجل المدني" },
      { label: "الرقم القومي — العاجلة", price: "125 ج.م", channel: "مكتب السجل المدني" },
      { label: "الرقم القومي — الخاصة", price: "175 ج.م", channel: "مكتب السجل المدني" },
      { label: "استمارة رقم قومي عادية", price: "50 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "استمارة رقم قومي مستعجلة", price: "125 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "استمارة رقم قومي فورية", price: "175 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "الرقم القومي — عاجل في نفس اليوم", price: "305 ج.م", channel: "مكتب السجل المدني" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "id-lost": {
    rows: [
      { label: "بطاقة رقم قومي (بدل فاقد/تالف)", price: "175 ج.م", channel: "أونلاين (بوابة الوزارة)" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "birth-cert": {
    rows: [
      { label: "شهادة الميلاد المميكنة — أول مرة", price: "45 ج.م", channel: "مكتب السجل المدني" },
      { label: "شهادة الميلاد المميكنة — تاني مرة", price: "25 ج.م", channel: "مكتب السجل المدني" },
      { label: "شهادة ميلاد مميكنة أول مرة", price: "80 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "شهادة ميلاد مميكنة (تاني مرة)", price: "65 ج.م", channel: "أونلاين (بوابة الوزارة)" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "death-cert": {
    rows: [
      { label: "شهادة وفاة مميكنة", price: "65 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "قيد الوفاة", price: "25 ج.م", channel: "مكتب الصحة (تبليغ/قيد)" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "marriage-doc": {
    rows: [
      { label: "وثيقة زواج مميكنة", price: "70 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "قيد الزواج أو الطلاق", price: "40 ج.م", channel: "مكتب الصحة (قيد)" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "family-record": {
    rows: [
      { label: "القيد العائلي", price: "25 ج.م", channel: "مكتب السجل المدني" },
      { label: "قيد عائلي مميكن تاني مرة", price: "65 ج.م", channel: "أونلاين (بوابة الوزارة)" },
      { label: "قيد فردي مميكن", price: "65 ج.م", channel: "أونلاين (بوابة الوزارة)" },
    ],
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  "address-change": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "passport": {
    rows: [
      { label: "رسم إصدار جواز السفر المميكن", price: "705 ج.م", channel: "مكتب الجوازات" },
      { label: "بدل فاقد أو تالف", price: "1155 ج.م", channel: "مكتب الجوازات" },
      { label: "قيمة الخدمة المميزة", price: "500 ج.م", channel: "خدمة جواز السفر المميز (استخراج واستلام نفس اليوم)" },
      { label: "قيمة الخدمة العاجلة", price: "100 ج.م", channel: "خدمة جواز السفر العاجل (استلام يوم العمل التالي)" },
    ],
    url: "https://moi.gov.eg/passports/home/getpassport/1",
    readAt: "2026-12-19",
  },
  "passport-renew": {
    rows: [
      { label: "رسم إصدار الجواز المميكن عند التجديد", price: "705 ج.م", channel: "مكتب الجوازات" },
      { label: "قيمة الخدمة المميزة", price: "500 ج.م", channel: "خدمة جواز السفر المميز (استخراج واستلام نفس اليوم)" },
      { label: "قيمة الخدمة العاجلة", price: "100 ج.م", channel: "خدمة جواز السفر العاجل (استلام يوم العمل التالي)" },
    ],
    url: "https://moi.gov.eg/passports/home/getpassport/1",
    readAt: "2026-12-19",
  },
  "criminal-record": {
    rows: [
      { label: "الصحيفة المميكنة — الرسم", price: "42 ج.م", channel: "مكتب (مميكن)" },
      { label: "طابع الشهيد", price: "5 ج.م", channel: "مكتب (مميكن)" },
      { label: "الورقية العاجلة — الرسم", price: "27 ج.م", channel: "مكتب (ورقي عاجل/أحمر)" },
      { label: "طابع الشهيد", price: "5 ج.م", channel: "مكتب (ورقي عاجل/أحمر)" },
      { label: "الورقية العادية — الرسم", price: "23 ج.م", channel: "مكتب (ورقي عادي/أخضر)" },
      { label: "طابع الشهيد", price: "5 ج.م", channel: "مكتب (ورقي عادي/أخضر)" },
      { label: "المميكنة أونلاين شاملة التوصيل بالبريد", price: "84 ج.م", channel: "أونلاين بالتوصيل للمنزل" },
      { label: "طابع الشهيد", price: "5 ج.م", channel: "أونلاين بالتوصيل للمنزل" },
    ],
    url: "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
    readAt: "2026-12-19",
  },
  "integrated-card": {
    rows: [
      { label: "رسوم إدارية عند التقديم", price: "50 ج.م", channel: "أونلاين/بنك ناصر أو فوري" },
      { label: "مبلغ عند استلام البطاقة", price: "110 ج.م", channel: "عند الاستلام" },
    ],
    url: "https://www.moss.gov.eg/الأسئلة-الشائعة/",
    readAt: "2026-12-19",
  },
  "driving": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "driving-renew": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "military-cert": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "travel-permit": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "work-stub": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "ration-card": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },
  "insurance": {
    rows: [],
    readAt: "2026-12-19",
    // The authority publishes no tariff for this service; the page must not invent one.
  },

  // المفاتيح دي بتيجي من ملف الـcensus بأسماء جداوله؛ من غيرها الـrenderer بيرجّع null للصف.



}

// Which paper is issued by which service — as ordered rules, not bare keywords (19 Dec 2026).
//
// The first version of this table was a list of substrings, and a substring is not a subject: «صورة بطاقة التموين»
// contains «بطاقة», so a ration-card photocopy opened the national ID page; «وثيقة التأمين الإجباري عن حوادث
// المركبة» contains «تأمين», so a car-insurance policy opened the social-insurance page. Each rule now states the
// paper as the thing the sentence is about, and a rule may carry `not` for the wording that disqualifies it.
//
// Every paper is one of four kinds before it is anything else, because only one of them is issued by an authority:
//   issued — a document an authority issues; the page answers with that authority or its catalogue page
//   copy   — a photocopy of a document the person already holds (the original is what has an issuer)
//   self   — photos, forms obtained at the counter, and other things the applicant prepares
//   data   — not a paper at all: a field or a number the request asks the person to type
//   note   — a sentence about the service (what the page does not list), not something to bring
// Anything the rules cannot place stays unknown, and the page keeps saying it has no published source.
export const PAPER_RULES = [
  // 19 Dec: split lines that carry a published price, and the two guards for a card the person already holds.
  // Every rule is anchored to the exact line text produced by the split.
  { kind: 'issued', serviceId: 'marriage-doc', match: /^\s*قسيمة الزواج(?: أو الطلاق)?\s*$/ },
  { kind: 'issued', serviceId: 'birth-cert', match: /^\s*شهادات ميلاد الأطفال\s*$/ },
  { kind: 'issued', serviceId: 'death-cert', match: /^\s*شهادات الوفاة\s*$/ },
  { kind: 'issued', serviceId: 'skill-measure-cert', match: /^\s*شهادة قياس مستوى المهارة(?: وترخيص مزاولة الحرفة)?\s*$/ },
  { kind: 'issued', match: /^\s*بطاقة الرقم القومي القديمة\s*$/ },
  { kind: 'issued', match: /^\s*بطاقة الرقم القومي القديمة \(مركز خدمات مصر\)\s*\.?\s*$/ },
  // 19 Dec: one anchored rule, tested against every catalogue doc line — it moves exactly two lines
  // (dg-d586f7cd, dg-33434c39), both of which read «الهوية الشخصية» and nothing else.
  { kind: 'issued', serviceId: 'id-card', match: /^\s*الهوية الشخصية\s*$/ },
  // The document itself, named as the subject of the line.
  { kind: 'issued', serviceId: 'birth-cert', match: /^\s*(?:أصل |صورة )?شهادة (?:الميلاد|ميلاد)/ },
  { kind: 'issued', serviceId: 'id-card', match: /^\s*(?:أصل |صورة )?(?:بطاقة (?:الرقم القومي|تحقيق الشخصية|شخصية|عائلية)|بطاقة رقم قومي)/, not: /تموين/ },
  { kind: 'issued', serviceId: 'passport', match: /^\s*(?:أصل |صورة )?جواز سفر/, not: /صورة كاملة من كل صفحاته/ },
  { kind: 'issued', serviceId: 'criminal-record', match: /(?:^|\s)(?:فيش|صحيفة الحالة الجنائية)/ },
  { kind: 'issued', serviceId: 'military-cert', match: /^\s*(?:أصل |صورة )?(?:شهادة (?:الجيش|التجنيد|الموقف من التجنيد)|موقف التجنيد|مستند التجنيد)/ },
  { kind: 'issued', serviceId: 'family-record', match: /^\s*(?:أصل |صورة )?(?:قيد عائلي|قيد الأسرة|مستخرج قيد عائلي)/ },
  { kind: 'issued', serviceId: 'marriage-doc', match: /^\s*(?:أصل |صورة )?(?:قسيمة زواج|وثيقة الزواج)/ },
  // The lists write «شهادة الزواج» as often as «وثيقة الزواج»; the same catalogue service answers both.
  { kind: 'issued', serviceId: 'marriage-doc', match: /^\s*(?:أصل |صورة )?شهادة الزواج/ },
  { kind: 'issued', serviceId: 'death-cert', match: /^\s*(?:أصل |صورة )?(?:شهادة وفاة|قسيمة وفاة)/ },
  { kind: 'issued', serviceId: 'travel-movements-cert', match: /^\s*(?:أصل |صورة )?شهادة تحركات/ },
  { kind: 'issued', serviceId: 'ration-card', match: /^\s*(?:أصل |صورة )?بطاقة التموين/ },
  { kind: 'issued', serviceId: 'social-insurance-print', match: /^\s*(?:أصل |صورة )?(?:برنت|بيان حالة تأمينية|شهادة تأمينية|برنت التأمينات|خطاب من التأمينات)/ },
  { kind: 'issued', serviceId: 'commercial-reg', match: /^\s*(?:أصل |صورة )?(?:السجل التجاري|سجل تجاري|مستخرج السجل التجاري)/ },
  { kind: 'issued', serviceId: 'driving', match: /^\s*(?:أصل |صورة )?رخصة (?:القيادة|قيادة)/ },
  { kind: 'issued', serviceId: 'integrated-card', match: /بطاقة الخدمات المتكاملة/ },
  { kind: 'issued', serviceId: 'military-cert', match: /الموقف من التجنيد/ },
  // The same document spelled the other way: the data writes «قومى» and «البطاقه الضريبيه» as often as the
  // standard spelling, and a rule that only knows one spelling silently drops half the papers.
  { kind: 'issued', serviceId: 'id-card', match: /بطاق[ةه] رقم قوم[يى]/, not: /تموين/ },
  { kind: 'issued', serviceId: 'tax-card', match: /البطاق[ةه] الضريبي[ةه]/ },
  { kind: 'issued', serviceId: 'notary', match: /^\s*(?:توكيل|التوكيلات|سند الصفة في التوكيل)/ },
  { kind: 'issued', serviceId: 'work-stub', match: /^\s*كعب العمل/ },
  // «رخصة مزاولة المهنة» is the catalogue's practice-licence service. «ترخيص بمزاولة الحرفة» is NOT the same
  // thing: it is the craft licence under decree 196/2003, published on labour.gov.eg, and it has its own row in
  // the authority table (reviewer, 20 Dec 2026 — a ruling read for one tool must not be applied to another).
  { kind: 'issued', serviceId: 'practice-license', match: /^\s*رخصة مزاولة المهنة/ },
  // Sector batch (19 Dec 2026, traffic and utilities, read on psm.gov.eg, traffic.moi.gov.eg, eehc and hcww):
  // the vehicle and licence papers are the catalogue's own services, so the row opens the page that issues it.
  { kind: 'issued', serviceId: 'car-license-renewal', match: /^\s*(?:أصل |صورة )?(?:رخصة تسيير|تجديد رخصة (?:المركبة|السيارة)|رخصة السيارة)/, not: /لأول مرة/ },
  { kind: 'issued', serviceId: 'vehicle-license-lost', match: /^\s*(?:أصل |صورة )?(?:بدل فاقد أو تالف رخصة)/ },
  { kind: 'issued', serviceId: 'vehicle-data-certificate', match: /^\s*(?:أصل |صورة )?شهادة بيانات (?:مركبة|سيارة)/ },
  // Tested by the traffic/utilities researcher on every paper line before it was proposed: the sticker is the
  // subject of two lines, and an unanchored match would open this page for the word appearing mid-sentence.
  { kind: 'issued', serviceId: 'cairo-giza-traffic-units', match: /^\s*(?:بدل (?:فاقد|تالف) )?ملصق إلكتروني/ },
  { kind: 'issued', serviceId: 'smart-electricity-meter', match: /^\s*عداد (?:كهرباء|كودي|ذكي)/ },
  { kind: 'issued', serviceId: 'water-meter-install', match: /^\s*عداد مياه/ },
  // Second traffic batch (19 Dec 2026): each licence paper is its own catalogue service, and the four traffic forms
  // are named on the first-registration page itself (ServiceID=3), so they open that page rather than a guess.
  { kind: 'issued', serviceId: 'driving-renew', match: /^\s*(?:أصل |صورة )?تجديد رخصة (?:القيادة|قيادة)/ },
  { kind: 'issued', serviceId: 'lost-driving-license', match: /^\s*(?:أصل |صورة )?بدل (?:فاقد|تالف) (?:أو (?:بدل )?(?:فاقد|تالف) )?رخصة (?:القيادة|قيادة)/ },
  { kind: 'issued', serviceId: 'vehicle-first-license', match: /^\s*(?:أصل |صورة )?رخصة (?:تسيير )?مركبة لأول مرة|^\s*(?:أصل |صورة )?ترخيص (?:سيارة|مركبة) جديدة/ },
  { kind: 'issued', serviceId: 'vehicle-ownership-transfer', match: /نقل (?:قيد|ملكية) (?:مركبة|سيارة)/ },
  { kind: 'issued', serviceId: 'vehicle-first-license', match: /نموذج (?:251|253|101)|الفحص البيئي/ },

  // A photocopy is not the document: the page must not send the reader to the issuing authority for a copy of
  // something already in his hand.
  { kind: 'copy', match: /(?:^|\s)صورة (?:من |ضوئية )?(?:أصل )?/ },
  { kind: 'copy', match: /^\s*أصل [^،]+ (?:مع|و) ?صورة/ },
  // «البطاقة التالفة» and its siblings are documents the person brings, not copies of something: calling them a
  // photocopy would tell him to photograph the card he is supposed to hand over. They stay unknown until a page
  // says where they come from (20 Dec 2026).

  // Things the applicant prepares.
  { kind: 'self', match: /(?:^|\s)(?:\d+ )?صور(?:ة)? (?:شمسية|ملونة|فوتوغرافية)|4×6|4x6/ },
  { kind: 'self', match: /^\s*(?:استمارة|نموذج)/ },

  // Not papers: fields the request asks for, and sentences about the service.
  { kind: 'data', match: /^\s*(?:بيانات|ادخال|إدخال|الرقم القومي|اسم |اكتب|بصمات|للاستعلام|رقم قومي|تُدخل بيانات)/ },
  // A sentence about the service, not something to bring. Most of the rows that look like papers are one of these:
  // what the authority's page does not list, what the fee depends on, what the channel requires. Saying so is the
  // honest answer, and it is different from «no published source».
  // The lines that are not papers, read as they are written (20 Dec 2026): sentences about the page, fields the
  // request asks for, and the two documents the applicant writes himself. A kind here is a reading of the line,
  // not a source: it says what the thing is, so the page stops claiming it has no source for a paper.
  { kind: 'note', match: /^\s*(?:لقيد الأفراد: قسم المستندات|الاستعلام والاستدلال عن سجل تجاري|صفحة المستخرج بتغطي|للإيصال الإلكتروني:|التوكيل لأكتر من طرف:|لو الشهادة للشهر العقاري)/ },
  { kind: 'data', match: /^\s*(?:التليفون الأرضي والمحمول|الختم أو التوقيع الإلكتروني|تكويد السلع والخدمات|صفة طالب الترخيص)/ },
  { kind: 'self', match: /^\s*(?:سند الدعوى|إقرار يوقع بالمحكمة)/ },
  // «(الأصل للإطلاع)» does not make a line a photocopy: it says the original is shown at the counter. The fifteen
  // lines that carry it were each read — the ones that also ask for «صورة» stay copies (a copy plus the original
  // for viewing), and the one that asks for the original alone, «المؤهل (الأصل للإطلاع)», stays unknown rather
  // than telling a person to photograph the document he is meant to hand over (reviewer, 20 Dec 2026).
  // Photocopies of documents the person already holds, written as the requirement rather than the copy.
  { kind: 'copy', match: /^\s*(?:عن نفسه|للتوكيل العام الرسمي عن نفسه):/ },
  { kind: 'copy', match: /^\s*ما يثبت شخصيتك ومحل إقامتك/, not: /وسنك|الغرامات/ },
  { kind: 'copy', match: /^\s*إثبات الشخصية ومحل الإقامة \(بطاقة الرقم القومي\)/ },
  { kind: 'copy', match: /^\s*بطاقة المواطن \(المذكورة وحدها/ },
  { kind: 'note', match: /^\s*(?:لم نثبت|دي قائمة|الصفحة|لا يوجد|قائمة المستندات|الاتنين|بصفة|مسار|المستخرج|في الحالتين|أن يكون|للفاقد|حدد|مش محتاج|الاستمارة|مرفقات|البيانات|الطلب|قيد الأفراد|التظلم|سداد|البيع|لو مقدم|القيد والتجديد|ما يفيد|المستندات|لا نعمم|أي مستند|الرسوم|الخدمة|بيتطلب|بيتحدد|الشروط|خطوات|إجراء|بعد|قبل|المدخلات المطلوبة|صفحة المصلحة|قسم المستندات في صفحة|الصفحات لا تعرض|مفيش مستندات|لا تعني عبارة|الكتالوج المنشور|خبر الماكينات|للصفحات الثلاث|استعلام رخص)/ },
  // The request asks the person to type or confirm a value.
  { kind: 'data', match: /^\s*(?:اسم|رقم|الاسم|تاريخ|موقف|كود)\s/ },
]

// The service that issues a paper, when a rule names one. Kept as pairs for the callers that only need the id.
export const PAPER_ISSUERS = PAPER_RULES
  .filter((rule) => rule.serviceId)
  .map((rule) => [rule.match.source, rule.serviceId])

// A line that opens with «صورة» is a photocopy whatever document it names, and a line that opens with «أصل» is the
// document itself. The distinction decides the answer: a copy of a passport is not something the passport office
// issues, but the passport behind it is, and the page says both.
// A copy is not an issuance: «صور» (plural) and «صور من» read the same way as «صورة» and «صورة من», and a
// line that starts with either is a photocopy of a paper the person already holds, so it must not borrow the
// issuing service's price table (19 Dec: «صور بطاقات الزوجين» was printing the national-ID issuance fees).
const COPY_PREFIX = /^\s*(?:صور|صورة)(?:\s|$)|^\s*(?:صور|صورة)\s*من\s|صورة ضوئية|صور ضوئية|صورة كاملة من كل صفحاته/

function issuedRule(line, currentServiceId) {
  for (const rule of PAPER_RULES) {
    if (rule.kind !== 'issued') continue
    if (rule.serviceId === currentServiceId) continue
    if (rule.not && rule.not.test(line)) continue
    if (rule.match.test(line)) return rule
  }
  return null
}

export function classifyPaper(text, currentServiceId = '') {
  const line = String(text || '')
  if (!line.trim()) return { kind: 'unknown' }
  const document = issuedRule(line, currentServiceId)
  const authority = paperAuthority(line)
  const looked = paperLooked(line)
  if (COPY_PREFIX.test(line)) {
    return { kind: 'copy', serviceId: document ? document.serviceId : null, authority: document ? null : authority }
  }
  if (document) return { kind: 'issued', serviceId: document.serviceId }
  if (authority) return { kind: 'issued', serviceId: null, authority }
  if (looked) return { kind: 'unknown', serviceId: null, looked }
  for (const rule of PAPER_RULES) {
    if (rule.kind === 'issued') continue
    if (rule.not && rule.not.test(line)) continue
    if (rule.match.test(line)) return { kind: rule.kind, serviceId: null }
  }
  return { kind: 'unknown' }
}

// The paper itself, as the service page holds it: its wording, the case it is conditional on, and the short
// condition line the checklist prints under it.
export function paperOf(doc) {
  return { text: docText(doc), if: docIf(doc), condition: docCondition(doc) }
}

// A service never issues the paper it asks for: the birth-certificate service asks for a national ID, and the
// national ID service asks for a birth certificate, so the current service is skipped rather than matched.
export function paperIssuerId(text, currentServiceId = '') {
  const found = classifyPaper(text, currentServiceId)
  return found.kind === 'issued' ? found.serviceId : null
}

export function paperIssuer(text, currentServiceId = '', byId = null) {
  const id = paperIssuerId(text, currentServiceId)
  return id && typeof byId === 'function' ? byId(id) || null : null
}

// The issuing authority for a paper the catalogue has no service page for (19 Dec 2026). Every row here was read
// on the page it cites and says only what that page says: the authority's name, where it is obtained when the page
// names it, how when the page lists the route, and the date we read it. A paper with no row here keeps the honest
// «مفيش مصدر منشور» answer — this table is never filled with a guess.
export const PAPER_AUTHORITIES = [
  {
    // The name-confusion certificate moved online on 8 Feb 2026: the investor authority and the internal trade
    // authority run it through Egypt's digital portal, and the page lists the route step by step.
    match: ['عدم التباس', 'عدم الالتباس'],
    name: 'الهيئة العامة للاستثمار والمناطق الحرة وجهاز تنمية التجارة الداخلية',
    where: 'إلكترونيًا عبر بوابة مصر الرقمية، أو من مقار الجهات المختصة',
    how: 'من حسابك على مصر الرقمية: خدمات السجل التجاري، ثم حجز اسم تجاري (شهادة عدم الالتباس)، وتستكمل بيانات الطلب وتقدمه إلكترونيًا.',
    url: 'https://www.investinegypt.gov.eg/Arabic/NewsAndEvents/News/Pages/%D8%A5%D8%B7%D9%84%D8%A7%D9%82-%D9%85%D9%86%D8%B8%D9%88%D9%85%D8%A9-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%B9%D8%AF%D9%85-%D8%A7%D9%84%D8%A7%D9%84%D8%AA%D8%A8%D8%A7%D8%B3-%D9%88%D8%AD%D8%AC%D8%B2-%D8%A7%D9%84%D8%A7%D8%B3%D9%85-%D8%A7%D9%84%D8%AA%D8%AC%D8%A7%D8%B1%D9%8A-%D8%A5%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D9%8B%D8%A7-%D8%B9%D8%A8%D8%B1-%D8%A8%D9%88%D8%A7%D8%A8%D8%A9-%D9%85%D8%B5%D8%B1-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A%D8%A9.aspx',
    readAt: '2026-12-19',
  },
  {
    // Degree equivalency: the Supreme Council of Universities' own FAQ, which lists the route end to end — apply on
    // the portal, print the report, post it with the certified documents and the fee receipt.
    match: ['معادلة'],
    name: 'المجلس الأعلى للجامعات — الإدارة العامة لمعادلة الدرجات العلمية',
    where: 'مبنى جامعة القاهرة، الجيزة (التقديم أونلاين والأوراق بالبريد)',
    how: 'قدّم طلب معادلة جديد على بوابة المجلس الأعلى للجامعات (الخدمات الإلكترونية ← معادلة الدرجات العلمية)، واطبع تقرير الطلب وابعته بالبريد السريع مع أصول المستندات أو صور موثقة أو صورة طبق الأصل، ومعاهم إيصال سداد المقابل المادي. الإجراءات ما بتبدأش غير لما الطلب يوصل المجلس.',
    url: 'https://scu.eg/faq_categories/%d8%a7%d9%84%d9%85%d8%b3%d8%aa%d9%86%d8%af%d8%a7%d8%aa-%d8%a7%d9%84%d9%85%d8%b7%d9%84%d9%88%d8%a8%d8%a9-%d9%88-%d8%a7%d8%ac%d8%b1%d8%a7%d8%a1%d8%a7%d8%aa-%d8%a7%d9%84%d9%85%d8%b9%d8%a7%d8%af%d9%84/',
    readAt: '2026-12-19',
  },
  {
    // A school enrolment statement is issued by the school's own education administration. The page we read is the
    // Giza directorate's, and it says so itself: the statement printed from the directorate's site is the official
    // one once the administration registers the data, and other governorates take the request at the school.
    match: ['قيد دراسي', 'القيد الدراسي', 'قيد مدرسي', 'إثبات القيد', 'بيان قيد', 'قيد طالب'],
    name: 'المدرسة أو الإدارة التعليمية التابعة لها',
    where: 'الإدارة التعليمية التابعة للمدرسة',
    how: 'في الجيزة بيتطلب أونلاين من موقع المديرية (gizaedu.net) والبيان المطبوع معتمد بعد ما الإدارة تسجل البيانات، والتسليم من الإدارة أو بتوصيل. في محافظات تانية بيتطلب من المدرسة أو الإدارة مباشرة.',
    url: 'https://www.gizaedu.net/Statement/Create',
    readAt: '2026-12-19',
  },
  {
    // The insurance statement: the authority runs the inquiry for contribution periods and wages on the digital
    // portal, and the printed statement is the catalogue's own service page.
    // Narrow on purpose: «الاشتراك بالتأمينات» in a sentence about a job is not an insurance-statement paper.
    match: ['برنت التأمينات', 'بيان حالة تأمينية', 'مدة تأمينية', 'شهادة تأمينية'],
    name: 'الهيئة القومية للتأمين الاجتماعي',
    where: 'أونلاين عبر مصر الرقمية، أو فروع الهيئة',
    how: 'الاستعلام عن مدد الاشتراك والأجور لكل مدة متاح على مصر الرقمية في خدمات التأمين الاجتماعي.',
    url: 'https://digital.gov.eg/categories/NOSI-03',
    readAt: '2026-12-19',
  },
  {
    // The electricity bill is the distribution company's document, and the holding company's own e-services portal
    // is where the bill is looked up and paid.
    match: ['إيصال كهرباء', 'فاتورة كهرباء', 'إيصال الكهرباء', 'فاتورة الكهرباء', 'كود المشترك'],
    name: 'شركة توزيع الكهرباء التابعة للشركة القابضة لكهرباء مصر',
    where: 'من الشركة التابعة ليك، والفواتير على منصة الشركة القابضة',
    how: 'الاستعلام عن الفاتورة وسدادها متاح على منصة الكهرباء الرسمية (eservices.eehc.gov.eg).',
    url: 'https://eservices.eehc.gov.eg/',
    readAt: '2026-12-19',
  },
  {
    // The water bill comes from the water and wastewater company; the holding company's digital platform is the
    // official place it is looked up on.
    match: ['إيصال مياه', 'فاتورة مياه', 'إيصال المياه', 'فاتورة المياه', 'إيصال مياه من أقرب جار'],
    name: 'شركة مياه الشرب والصرف الصحي التابعة للشركة القابضة',
    where: 'من شركة المياه التابعة ليك، والمنصة الرقمية للشركة القابضة',
    how: 'الاستعلام عن الفاتورة ودفعها ومتابعة الفواتير لكل اشتراك متاح على المنصة الرقمية الرسمية (dsp.hcww.com.eg).',
    url: 'https://dsp.hcww.com.eg/',
    readAt: '2026-12-19',
  },
  {
    // Foreign residents' permit: the passports administration's own page lists the offices that issue it and the
    // exact condition — the request on its form, with a receipt for the fee transferred within the last 15 days.
    match: ['بطاقة إقامة', 'إقامة الأجانب', 'إقامة سارية للأجنبي'],
    name: 'الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية',
    where: 'أقسام الجوازات اللي فيها خدمات إقامة للأجانب (الديوان العام، القاهرة الجديدة، الأميرية، الجيزة، الإسكندرية، وغيرها)',
    how: 'قدّم الطلب على النموذج المعد في الإدارة العامة للجوازات لأي غرض أو للتجديد، ومعه إيصال تحويل الرسوم من الدولار أو ما يعادله، بصلاحية ما تزيدش عن 15 يوم من تاريخ التحويل، من بنك أو شركة صرافة معتمدة.',
    url: 'https://moi.gov.eg/passports/accommodation/',
    readAt: '2026-12-19',
  },
  {
    // Moving a water subscription into another name: the water company's digital platform is where the account is
    // looked up and its services are listed; the sector batch recorded the row as verified against it.
    match: ['نقل ملكية اشتراك مياه', 'تغيير مشترك المياه', 'نقل اشتراك المياه'],
    name: 'شركة مياه الشرب والصرف الصحي التابعة للشركة القابضة',
    where: 'من شركة المياه التابعة ليك، والمنصة الرقمية للشركة القابضة',
    how: 'المنصة الرقمية الرسمية بتعرض خدمات الاشتراك ومتابعة الفواتير لكل اشتراك (dsp.hcww.com.eg).',
    url: 'https://dsp.hcww.com.eg/',
    readAt: '2026-12-19',
  },
  {
    // The guardianship order's own service card on the government services centre: who applies and what it asks for.
    match: ['قرار وصاية', 'إقرار الوصاية'],
    name: 'مركز خدمات مصر',
    where: 'مركز خدمات مصر',
    how: '',
    url: 'https://www.khadamatmisr.gov.eg/node/98',
    readAt: '2026-12-19',
  },
  {
    // The specialised medical councils run the examination for the disability/integrated-services card, and their
    // site is where the appointment is booked, moved and checked.
    match: ['كشف الإعاقة', 'اللجان الطبية'],
    name: 'المجالس الطبية المتخصصة',
    where: 'المجالس الطبية المتخصصة (الكشف بيتم بعد حجز ميعاد)',
    how: 'سجّل بياناتك على موقع المجالس الطبية المتخصصة تحجز ميعاد الكشف، وتقدر تعدّل الميعاد لو ما حضرتش، وتحجز مواعيد استكمال الأبحاث، وتستعلم عن ميعاد الكشف.',
    url: 'https://www.smcegy.com/Site/News/Details.aspx?Id=106',
    readAt: '2026-12-19',
  },
  {
    // The traffic-clearance certificate's own service card on the government services centre: who applies, and the
    // papers it lists. The source is مركز خدمات مصر, NOT the traffic portal — the traffic portal publishes the
    // inquiry and payment, not the certificate, and the services centre's card is what the row rests on (main's
    // arbitration, 19 Dec 2026). The card names no fee, so the page shows none.
    match: ['براءة الذمة'],
    name: 'مركز خدمات مصر',
    where: 'مركز خدمات مصر',
    how: '',
    url: 'https://www.khadamatmisr.gov.eg/node/92',
    readAt: '2026-12-19',
  },

// Slice 1 (the sixty papers of the eighteen services that carry cases) and the first two batches of slice 3
// (company formation at the investor authority), read on the authorities' own pages on 19 Dec 2026. Every row
// carries the paper it answers as an anchored pattern, so a row can only fire on the sentence it was read for.

  {
    // اللياقة الطبية لرخصة القيادة الخاصة بشهادتين طبيتين
    match: [/^\s*اللياقة\s+الطبية\s+لرخصة\s+القيادة\s+الخاصة\s+بشهادتين\s+طبيتين/],
    name: "شهادتان طبيتان من طبيب باطنة وطبيب عيون",
    where: "عند طبيب باطنة وطبيب عيون، وبعدها إدارة المرور التابعة لمحل إقامتك",
    how: "إثبات اللياقة الطبية بموجب شهادتين طبيتين (باطني – عيون)، وبيتقدموا مع باقي أوراق الرخصة في إدارة المرور التابعة لمحل الإقامة.",
    note: "المستندات دي قومية مش خاصة بالإسكندرية: نفس القائمة منشورة كمان في صفحة مرور الدقهلية (http://www.dakahliya.gov.eg/SitePages/srvShorta_motakhasesa.aspx)، ورابط الإسكندرية مثال رسمي لصفحة محافظة. التقديم في إدارة المرور التابعة لمحل إقامتك. صفحة الإسكندرية بتزيد «تحديد فصيلة الدم» — تفصيلة محافظة مش في القائمة القومية.",
    url: "http://www.alexandria.gov.eg/services/traffic5/traffic_services/license9.html",
    readAt: "2026-12-19",
  },
  {
    // ما يثبت شخصيتك ومحل إقامتك وسنك: البطاقة الشخصية أو العائلية أو بطاقة الرقم القومي أو جواز السفر
    match: [/^\s*ما\s+يثبت\s+شخصيتك\s+ومحل\s+إقامتك\s+وسنك:\s+البطاقة(?=[\s\S]*الشخصية\s+أو\s+العائلية)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية (بطاقة الرقم القومي)",
    where: "إدارة المرور التابعة لمحل إقامتك",
    how: "الصفحة الرسمية لاستخراج رخصة قيادة خاصة أو دراجة نارية بتطلب ما يثبت شخصية طالب الترخيص ومحل إقامته (بطاقة الرقم القومي)، وألا يقل السن عن 18 سنة، والرخصة تُستخرج من مرور محل الإقامة.",
    note: "المستندات دي قومية مش خاصة بالإسكندرية: نفس القائمة منشورة كمان في صفحة مرور الدقهلية (http://www.dakahliya.gov.eg/SitePages/srvShorta_motakhasesa.aspx)، ورابط الإسكندرية مثال رسمي لصفحة محافظة. التقديم في إدارة المرور التابعة لمحل إقامتك.",
    url: "http://www.alexandria.gov.eg/services/traffic5/traffic_services/license9.html",
    readAt: "2026-12-19",
  },
  {
    // للإناث: مستند الحالة الاجتماعية إن لم تُذكر بالبطاقة؛ والقائمة تذكر وثيقة تأمين لرعاية المسافر بالخارج طوال مدة الجواز
    match: [/^\s*للإناث:\s+مستند\s+الحالة\s+الاجتماعية\s+إن\s+لم\s+تُذكر(?=[\s\S]*بالبطاقة؛\s+والقائمة\s+تذكر)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية (مستند الحالة الاجتماعية) · شركة تأمين (وثيقة تأمين لرعاية المسافر بالخارج)",
    where: "مركز خدمات مصر أو قسم الجوازات · من شركة التأمين",
    how: "المستند: مستند إثبات الحالة الاجتماعية للإناث إن لم يكن مذكورًا في البطاقة. صفحة جواز السفر جديد/تجديد بمركز خدمات مصر بتدرجه ضمن الأوراق المطلوبة للإناث. · المستند: وثيقة تأمين لرعاية المسافر بالخارج سارية طوال مدة سريان جواز السفر، ومدرجة في قائمة مركز خدمات مصر لجواز السفر جديد/تجديد.",
    url: "https://www.khadamatmisr.gov.eg/node/54",
    readAt: "2026-12-19",
  },
  {
    // للنسخة أونلاين فقط: لا توجد مستندات مدرجة، ويشترط أن شهادة الوفاة مطبوعة سابقًا
    match: [/^\s*للنسخة\s+أونلاين\s+فقط:\s+لا\s+توجد\s+مستندات\s+مدرجة،(?=[\s\S]*ويشترط\s+أن\s+شهادة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية بعد تسجيل الدخول",
    how: "خدمة إصدار شهادة وفاة مميكنة مطبوعة مسبقًا: قسم المستندات المطلوبة مكتوب فيه «لا يوجد»، والشرط إن شهادة الوفاة تكون مطبوعة سابقًا ومقدم الطلب أحد أقارب الدرجة الأولى.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%88%D9%81%D8%A7%D8%A9-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // ما يثبت شخصيتك ومحل إقامتك، وشهادة الوفاء بالغرامات المحكوم بها في المخالفات (في حالة التجديد)
    match: [/^\s*ما\s+يثبت\s+شخصيتك\s+ومحل\s+إقامتك،\s+وشهادة\s+الوفاء(?=[\s\S]*بالغرامات\s+المحكوم\s+بها)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "إدارة المرور التابعة لمحل إقامتك",
    how: "صفحة تجديد رخصة قيادة خاصة أو دراجة نارية: تقديم ما يثبت شخصية طالب التجديد ومحل إقامته ببطاقة الرقم القومي، وشهادة براءة الذمة (شهادة مخالفات)، مع شهادتين طبيتين.",
    note: "المستندات دي قومية مش خاصة بالإسكندرية: نفس القائمة منشورة كمان في صفحة مرور الدقهلية (http://www.dakahliya.gov.eg/SitePages/srvShorta_motakhasesa.aspx)، ورابط الإسكندرية مثال رسمي لصفحة محافظة. التقديم في إدارة المرور التابعة لمحل إقامتك. صفحة الإسكندرية بتزيد «ثلاث صور شمسية» — تفصيلة محافظة.",
    url: "http://www.alexandria.gov.eg/services/traffic5/traffic_services/license11.html",
    readAt: "2026-12-19",
  },
  {
    // النقل بين المحافظات: بيانات المحافظة الجديدة، والطلب لمالك البطاقة ورب الأسرة فقط مع عدم انطباق شروط الاستبعاد
    match: [/^\s*النقل\s+بين\s+المحافظات:\s+بيانات\s+المحافظة\s+الجديدة،\s+والطلب(?=[\s\S]*لمالك\s+البطاقة\s+ورب)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «نقل من محافظة إلى أخرى» على مصر الرقمية: المستند المطلوب «بيانات المحافظة الجديدة»، والطلب لمالك البطاقة (رب الأسرة) فقط، وبشرط ألا تنطبق عليه شروط الاستبعاد من التموين.",
    url: "https://digital.gov.eg/categories/terms/%D9%86%D9%82%D9%84-%D9%85%D9%86-%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9-%D8%A5%D9%84%D9%89-%D8%A3%D8%AE%D8%B1%D9%89",
    readAt: "2026-12-19",
  },
  {
    // ضم الأسرة: بيانات الأفراد، وهم أحياء ومسجلون على بطاقات أخرى وليسوا أرباب أسر؛ لا نعممها على غير المقيدين من قبل
    match: [/^\s*ضم\s+الأسرة:\s+بيانات\s+الأفراد،\s+وهم\s+أحياء\s+ومسجلون(?=[\s\S]*على\s+بطاقات\s+أخرى)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «ضم أفراد أسرتى»: المستند «بيانات أفراد الأسرة الذين سيتم ضمهم»، وبشرط أن يكونوا أحياء ومقيدين على بطاقة تموينية أخرى وليسوا أرباب أسر، والطلب لرب الأسرة فقط.",
    url: "https://digital.gov.eg/categories/terms/%D8%B6%D9%85-%D8%A3%D9%81%D8%B1%D8%A7%D8%AF-%D8%A3%D8%B3%D8%B1%D8%AA%D9%89",
    readAt: "2026-12-19",
  },
  {
    // بدل فاقد أو تالف على مصر الرقمية: لا توجد مستندات مدرجة؛ صاحب البطاقة ورب الأسرة فقط، ولا تنطبق عليه شروط الاستبعاد
    match: [/^\s*بدل\s+فاقد\s+أو\s+تالف\s+على\s+مصر\s+الرقمية:(?=[\s\S]*لا\s+توجد\s+مستندات)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «إصدار بدل تالف أو فاقد لبطاقة تموين» على مصر الرقمية: قسم المستندات المطلوبة مكتوب فيه «لا يوجد»، والشرط إن مالك البطاقة (رب الأسرة) هو اللي يطلب، وألا تنطبق عليه شروط الاستبعاد.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%AF%D9%84-%D8%AA%D8%A7%D9%84%D9%81-%D8%A3%D9%88-%D9%81%D8%A7%D9%82%D8%AF-%D9%84%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86",
    readAt: "2026-12-19",
  },
  {
    // الفصل الذاتي: عضو في بطاقة وليس رب الأسرة، مع عدم انطباق شروط الاستبعاد. الصفحة تدرج بيانات المحافظة الجديدة، ولا نعتبرها قائمة حضور مكتملة
    match: [/^\s*الفصل\s+الذاتي:\s+عضو\s+في\s+بطاقة\s+وليس\s+رب(?=[\s\S]*الأسرة،\s+مع\s+عدم)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «فصل نفسي» على مصر الرقمية: المستند «بيانات المحافظة الجديدة»، والشرط إن المواطن يكون عضوًا في البطاقة وليس رب الأسرة، وألا تنطبق عليه شروط الاستبعاد.",
    url: "https://digital.gov.eg/categories/terms/%D9%81%D8%B5%D9%84-%D9%86%D9%81%D8%B3%D9%8A",
    readAt: "2026-12-19",
  },
  {
    // مركز خدمات مصر لخدمة قيد عائلي مطبوع مسبقًا يدرج صور بطاقات الزوجين، وقسيمة الزواج أو الطلاق، وشهادات ميلاد الأطفال إن وجد، وشهادات الوفاة إن وجد
    match: [/^\s*مركز\s+خدمات\s+مصر\s+لخدمة\s+قيد\s+عائلي\s+مطبوع(?=[\s\S]*مسبقًا\s+يدرج\s+صور)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة قيد عائلي مطبوع مسبقًا بمركز خدمات مصر بتدرج: صور بطاقات الزوجين، وقسيمة الزواج أو الطلاق، وشهادات ميلاد الأطفال إن وجد، وشهادات الوفاة إن وجد.",
    url: "https://www.khadamatmisr.gov.eg/node/66",
    readAt: "2026-12-19",
  },
  {
    // تقديم الرخصة التالفة
    match: [/^\s*تقديم\s+الرخصة\s+التالفة/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور أو مركز خدمات مصر",
    how: "المستند: الرخصة التالفة. خدمة بدل تالف رخصة قيادة بمركز خدمات مصر بتطلب الرخصة التالفة وبطاقة الرقم القومي.",
    url: "https://www.khadamatmisr.gov.eg/node/45",
    readAt: "2026-12-19",
  },
  {
    // لازم تكون متسجلة في الأحوال المدنية
    match: [/^\s*لازم\s+تكون\s+متسجلة\s+في\s+الأحوال\s+المدنية/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أقرب سجل مدني أو منفذ لاستخراج البطاقة",
    how: "من مستندات استخراج بطاقة الرقم القومي لأول مرة على موقع قطاع الأحوال المدنية: «مطلوب التأكد من تسجيل وقائع الزواج والطلاق والوفاة على قاعدة البيانات إن وجدت».",
    fee: "50 جنيهًا عادي، 125 جنيهًا مستعجل، 175 جنيهًا فوري، 305 جنيهات عاجل في نفس اليوم",
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  {
    // الفحوصات والمرفقات حسب جهة الكشف والحالة
    match: [/^\s*الفحوصات\s+والمرفقات\s+حسب\s+جهة\s+الكشف\s+والحالة/],
    name: "وزارة الصحة والسكان (جهة الكشف) ووزارة التضامن الاجتماعي",
    where: "مكتب التأهيل الاجتماعي التابع لمحل الإقامة، والكشف بعد حجز موعد على pod.mohp.gov.eg",
    how: "صفحة بطاقة إثبات الإعاقة والخدمات المتكاملة: التسجيل على موقع وزارة الصحة لحجز موعد الكشف الطبي مع إحضار جميع الفحوصات الطبية المطلوبة (بتتحدد حسب جهة الكشف)، والمستندات: 4 صور شخصية 4×6، وصورة بطاقة الرقم القومي أو شهادة الميلاد للأطفال، وإيصال الرسوم.",
    url: "https://www.moss.gov.eg/%d8%a7%d9%84%d8%ae%d8%af%d9%85%d8%a7%d8%aa/%d8%a7%d9%84%d8%a3%d8%b4%d8%ae%d8%a7%d8%b5-%d8%b0%d9%88%d9%8a-%d8%a7%d9%84%d8%a7%d8%b9%d8%a7%d9%82%d8%a9/%d8%a8%d8%b7%d8%a7%d9%82%d8%a9-%d8%a5%d8%ab%d8%a8%d8%a7%d8%aa-%d8%a7%d9%84%d8%a5%d8%b9%d8%a7%d9%82%d8%a9-%d9%88%d8%a7%d9%84%d8%ae%d8%af%d9%85%d8%a7%d8%aa-%d8%a7%d9%84%d9%85%d8%aa%d9%83%d8%a7%d9%85%d9%84%d8%a9-%d8%a7%d9%84%d8%a5%d8%af%d8%a7%d8%b1%d8%a9-%d8%a7%d9%84%d8%b9%d8%a7%d9%85%d8%a9-%d9%84%d9%84%d8%aa%d8%b3%d8%ac%d9%8a%d9%84-%d9%88%d8%a7%d9%84%d8%aa%d9%88%d8%ac%d9%8a%d9%87/",
    readAt: "2026-12-19",
  },
  {
    // لخدمة ضم أفراد أسرتي: بيانات أفراد الأسرة المطلوب ضمهم حسب الصفحة العامة
    match: [/^\s*لخدمة\s+ضم\s+أفراد\s+أسرتي:\s+بيانات\s+أفراد\s+الأسرة(?=[\s\S]*المطلوب\s+ضمهم\s+حسب)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «ضم أفراد أسرتى» على مصر الرقمية: المستند المطلوب «بيانات أفراد الأسرة الذين سيتم ضمهم».",
    url: "https://digital.gov.eg/categories/terms/%D8%B6%D9%85-%D8%A3%D9%81%D8%B1%D8%A7%D8%AF-%D8%A3%D8%B3%D8%B1%D8%AA%D9%89",
    readAt: "2026-12-19",
  },
  {
    // قائمة مستندات أول بطاقة لغير المقيدين وشروط استحقاقها الحالية غير متحققة هنا
    match: [/^\s*قائمة\s+مستندات\s+أول\s+بطاقة\s+لغير\s+المقيدين\s+وشروط(?=[\s\S]*استحقاقها\s+الحالية\s+غير)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "مكتب التموين التابع لمحل الإقامة",
    how: "دورة استخراج بطاقة تموينية ذكية جديدة للأسر غير المقيدة تموينيًا: يتقدم المواطن لمكتب التموين بتحرير النموذج طبقًا للقرار 84 لسنة 2009، ومعه صور بطاقة الرقم القومي لرب الأسرة والزوجة، وصور بطاقات أو شهادات ميلاد المستفيدين، والمستند الدال على استحقاق البطاقة.",
    url: "https://msit.gov.eg/?p=5039",
    readAt: "2026-12-19",
  },
  {
    // القسيمة المميكنة المطبوعة قبل كده: مفيش مستندات مدرجة، ومقدم الطلب صاحب الشأن
    match: [/^\s*القسيمة\s+المميكنة\s+المطبوعة\s+قبل\s+كده:\s+مفيش\s+مستندات(?=[\s\S]*مدرجة،\s+ومقدم\s+الطلب)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "خدمة إصدار قسيمة زواج مميكنة مطبوعة مسبقًا: قسم المستندات المطلوبة مكتوب فيه «لا يوجد»، ومقدم الطلب صاحب الشأن، وبشرط إن القسيمة تكون مطبوعة سابقًا.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%82%D8%B3%D9%8A%D9%85%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // يشترط طباعة الشهادة سابقًا، وبيانات الزوجين ثلاثية أو رباعية، وتاريخ الزواج بعد أبريل 1962
    match: [/^\s*يشترط\s+طباعة\s+الشهادة\s+سابقًا،\s+وبيانات\s+الزوجين\s+ثلاثية(?=[\s\S]*أو\s+رباعية،\s+وتاريخ)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "شروط استخراج قسيمة الزواج المميكنة على مصر الرقمية: لازم تكون الشهادة مطبوعة سابقًا، وبيانات الزوج والزوجة ثلاثي أو رباعي، وتاريخ الزواج بعد أبريل 1962.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%82%D8%B3%D9%8A%D9%85%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // خدمة فصل نفسي تخص عضوًا مقيدًا أصلًا وليس رب الأسرة؛ لا نستبدل بها أول تسجيل لغير المقيدين
    match: [/^\s*خدمة\s+فصل\s+نفسي\s+تخص\s+عضوًا\s+مقيدًا\s+أصلًا(?=[\s\S]*وليس\s+رب\s+الأسرة؛)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «فصل نفسي»: لازم يكون المواطن عضوًا في البطاقة وليس رب الأسرة (رب الأسرة ما ينفصلش)، وألا تنطبق عليه شروط الاستبعاد.",
    url: "https://digital.gov.eg/categories/terms/%D9%81%D8%B5%D9%84-%D9%86%D9%81%D8%B3%D9%8A",
    readAt: "2026-12-19",
  },
  {
    // قائمة أوراق إضافة مولود أو فرد غير مقيد من قبل غير متحققة هنا؛ لا نفترض أنها نفس خدمة الضم
    match: [/^\s*قائمة\s+أوراق\s+إضافة\s+مولود\s+أو\s+فرد\s+غير(?=[\s\S]*مقيد\s+من\s+قبل)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة «ضم أفراد أسرتى» على مصر الرقمية لضم أفراد الأسرة غير المقيدين على بطاقته: المستند «بيانات أفراد الأسرة الذين سيتم ضمهم»، وبشرط أن يكونوا أحياء ومقيدين على بطاقة تموينية أخرى وليسوا أرباب أسر.",
    url: "https://digital.gov.eg/categories/terms/%D8%B6%D9%85-%D8%A3%D9%81%D8%B1%D8%A7%D8%AF-%D8%A3%D8%B3%D8%B1%D8%AA%D9%89",
    readAt: "2026-12-19",
  },
  {
    // الورق اللي يثبت التغيير: الوظيفة، أو جهة العمل، أو الحالة العلمية، أو الاجتماعية، أو الديانة
    match: [/^\s*الورق\s+اللي\s+يثبت\s+التغيير:\s+الوظيفة،\s+أو\s+جهة(?=[\s\S]*العمل،\s+أو\s+الحالة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أقرب سجل مدني أو منفذ لاستخراج البطاقة",
    how: "إعادة إنتاج بطاقة الرقم القومي (تغيير بيانات): استمارة الحصول على البطاقة مع اختيار سبب الطلب «تغيير بيانات»، وتقديم المستند الدال على التغيير في البيانات (الوظيفة / جهة العمل / الحالة العلمية / الحالة الاجتماعية / الديانة).",
    fee: "50 جنيهًا للاستمارة العادية، 125 مستعجل، 175 فوري",
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  {
    // لمصر الرقمية، القسيمة المميكنة المطبوعة سابقًا: لا توجد مستندات مدرجة، ومقدم الطلب صاحب الشأن
    match: [/^\s*لمصر\s+الرقمية،\s+القسيمة\s+المميكنة\s+المطبوعة\s+سابقًا:\s+لا(?=[\s\S]*توجد\s+مستندات\s+مدرجة،)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "خدمة إصدار قسيمة زواج مميكنة مطبوعة مسبقًا: المستندات المطلوبة «لا يوجد»، ومقدم الطلب صاحب الشأن، وبشرط إن الشهادة تكون مطبوعة سابقًا.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%82%D8%B3%D9%8A%D9%85%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // النص يذكر الاطلاع والإحضار، ولا يحدد رفعًا إلكترونيًا؛ لا نستعير صيغة الرفع من صفحة أول شهادة
    match: [/^\s*النص\s+يذكر\s+الاطلاع\s+والإحضار،\s+ولا\s+يحدد\s+رفعًا(?=[\s\S]*إلكترونيًا؛\s+لا\s+نستعير)/],
    name: "وزارة العمل — مكاتب التشغيل بمديريات القوى العاملة",
    where: "مكتب التشغيل التابع لمديرية القوى العاملة",
    how: "شروط شهادة القيد (كعب عمل) على موقع وزارة العمل بتكتب «(الأصل للاطلاع)» جنب المستندات (تحقيق الشخصية، المؤهل، الموقف من التجنيد)، والتقديم بمكاتب التشغيل يدويًا أو إلكترونيًا بالمكاتب المميكنة، ومفيش رفع إلكتروني مذكور في نفس الصفحة.",
    url: "https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%88%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%B9%D9%85%D9%84/",
    readAt: "2026-12-19",
  },
  {
    // لازم تكون الشهادة مطبوعة قبل كده، وبيانات الزوجين ثلاثية أو رباعية، وتاريخ الزواج بعد أبريل 1962
    match: [/^\s*لازم\s+تكون\s+الشهادة\s+مطبوعة\s+قبل\s+كده،\s+وبيانات(?=[\s\S]*الزوجين\s+ثلاثية\s+أو)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "شروط استخراج قسيمة الزواج المميكنة على مصر الرقمية: مطبوعة سابقًا، وبيانات الزوجين ثلاثي أو رباعي، وتاريخ الزواج بعد أبريل 1962، ومقدم الطلب صاحب الشأن.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%82%D8%B3%D9%8A%D9%85%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // الأوراق الحضورية وبلاغ الفقد حسب القناة لم تتحقق؛ صفحة المركز للفاقد متعارضة بشأن البطاقة القديمة
    match: [/^\s*الأوراق\s+الحضورية\s+وبلاغ\s+الفقد\s+حسب\s+القناة\s+لم(?=[\s\S]*تتحقق؛\s+صفحة\s+المركز)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أقرب سجل مدني أو منفذ لاستخراج البطاقة",
    how: "إعادة إنتاج بطاقة الرقم القومي (بدل فاقد/تالف): المستند المطلوب هو استمارة الحصول على البطاقة مع تعليم سبب الطلب «بدل فاقد/تالف» — مفيش محضر فقد مطلوب في القائمة المنشورة لقطاع الأحوال المدنية.",
    fee: "175 جنيهًا لبدل فاقد/تالف أونلاين",
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  {
    // قائمة مركز خدمات مصر المنشورة لبدل الفاقد: بطاقة الرقم القومي القديمة، وفي حالة الزواج قسيمة الزواج
    match: [/^\s*قائمة\s+مركز\s+خدمات\s+مصر\s+المنشورة\s+لبدل\s+الفاقد:(?=[\s\S]*بطاقة\s+الرقم\s+القومي)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة بدل فاقد رقم قومي بمركز خدمات مصر: بطاقة الرقم القومي القديمة، وفي حالة الزواج مطلوب قسيمة الزواج.",
    url: "https://www.khadamatmisr.gov.eg/node/62",
    readAt: "2026-12-19",
  },
  {
    // للتالف بمركز خدمات مصر: البطاقة التالفة وشهادة الزواج في حالة الزوج أو الزوجة، بحسب قائمته المنشورة
    match: [/^\s*للتالف\s+بمركز\s+خدمات\s+مصر:\s+البطاقة\s+التالفة\s+وشهادة(?=[\s\S]*الزواج\s+في\s+حالة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة إصدار بطاقة رقم قومي بدل تالف بمركز خدمات مصر: البطاقة التالفة، وفي حالة الزوج أو الزوجة يتم طلب شهادة الزواج.",
    url: "https://www.khadamatmisr.gov.eg/node/64",
    readAt: "2026-12-19",
  },
  {
    // عند عدم الاستدلال على رقم: أصل شهادة الميلاد المميكنة للاطلاع وصورة منها، بحسب خدمة تسجيل رقم تأميني
    match: [/^\s*عند\s+عدم\s+الاستدلال\s+على\s+رقم:\s+أصل\s+شهادة(?=[\s\S]*الميلاد\s+المميكنة\s+للاطلاع)/],
    name: "الهيئة القومية للتأمين الاجتماعي",
    where: "مكتب التأمينات التابع لمحل الإقامة أو مركز خدمات مصر",
    how: "خدمة تسجيل رقم تأميني بمركز خدمات مصر: المستند المطلوب صورة شهادة الميلاد المميكنة.",
    url: "https://www.khadamatmisr.gov.eg/node/60",
    readAt: "2026-12-19",
  },
  {
    // الرقم التأميني، ويُستخرج من مكتب التأمينات التابع له محل الإقامة أو من موقع هيئة التأمينات الاجتماعية
    match: [/^\s*الرقم\s+التأميني،\s+ويُستخرج\s+من\s+مكتب\s+التأمينات\s+التابع(?=[\s\S]*له\s+محل\s+الإقامة)/],
    name: "الهيئة القومية للتأمين الاجتماعي",
    where: "مكتب التأمينات التابع لمحل الإقامة أو موقع الهيئة",
    how: "الرقم التأميني مطلوب ضمن مستندات شهادة القيد (كعب عمل)، ويُستخرج من مكتب التأمينات التابع له محل الإقامة أو من موقع هيئة التأمينات الاجتماعية الإلكتروني.",
    url: "https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%88%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%B9%D9%85%D9%84/",
    readAt: "2026-12-19",
  },
  {
    // مركز خدمات مصر لخدمة إصدار وثيقة زواج مميكنة يدرج بطاقة المواطن؛ دي قناة حضور مختلفة عن قائمة الأونلاين
    match: [/^\s*مركز\s+خدمات\s+مصر\s+لخدمة\s+إصدار\s+وثيقة\s+زواج(?=[\s\S]*مميكنة\s+يدرج\s+بطاقة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة إصدار وثيقة زواج مميكنة بمركز خدمات مصر: المستند المطلوب بطاقة المواطن.",
    url: "https://www.khadamatmisr.gov.eg/node/10",
    readAt: "2026-12-19",
  },
  {
    // اسأل مكتب الصحة عن قائمة المستندات المناسبة لحالتك وعدد الصور قبل الزيارة؛ لم نثبت هنا قائمة عامة مكتملة
    match: [/^\s*اسأل\s+مكتب\s+الصحة\s+عن\s+قائمة\s+المستندات\s+المناسبة(?=[\s\S]*لحالتك\s+وعدد\s+الصور)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أقرب موقع سجل مدني لمحل الإقامة",
    how: "استخراج شهادة الميلاد المميكنة: نموذج (40) طلب الحصول على صورة وثيقة أو مستند، وفي حالة عدم الاستدلال أو اختلاف بيانات الميلاد على الحاسب يلزم إرفاق مستخرج شهادة الميلاد الورقي أو صورة ضوئية معتمدة.",
    fee: "45 جنيهًا لأول مرة، 25 جنيهًا لتاني مرة (سجل مدني)؛ 80 و65 جنيهًا أونلاين",
    url: "https://cso.moi.gov.eg/about",
    readAt: "2026-12-19",
  },
  {
    // الأول المميكن بشرط عدم استخراج شهادة ميلاد مميكنة سابقًا؛ النسخة بشرط استخراج شهادة مميكنة مطبوعة سابقًا
    match: [/^\s*الأول\s+المميكن\s+بشرط\s+عدم\s+استخراج\s+شهادة\s+ميلاد(?=[\s\S]*مميكنة\s+سابقًا؛\s+النسخة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "الأول المميكن: بيتصدر بشرط عدم استخراج شهادة ميلاد مميكنة سابقًا، والمستندات المطلوبة «لا يوجد»، ومقدم الطلب صاحب الشأن أو أحد أقاربه من الدرجة الأولى. · النسخة: خدمة «شهادة الميلاد» على مصر الرقمية لاستخراج شهادة مميكنة بعد أول مرة، بشرط استخراج شهادة ميلاد مميكنة مطبوعة سابقًا، والمستندات المطلوبة «لا يوجد».",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%85%D9%8A%D9%84%D8%A7%D8%AF-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%84%D8%A3%D9%88%D9%84-%D9%85%D8%B1%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // بدل فاقد أو تالف على مصر الرقمية: قسم المستندات في الخدمتين مكتوب فيه لا يوجد، والطلب أونلاين بتسجيل الدخول
    match: [/^\s*بدل\s+فاقد\s+أو\s+تالف\s+على\s+مصر\s+الرقمية:(?=[\s\S]*قسم\s+المستندات\s+في)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "خدمتي بدل فاقد وبدل تالف بطاقة الرقم القومي على مصر الرقمية: قسم المستندات المطلوبة مكتوب فيه «لا يوجد»، والطلب أونلاين بعد تسجيل الدخول والتوصيل للعنوان.",
    url: "https://digital.gov.eg/categories/terms/%D8%A8%D8%AF%D9%84-%D9%81%D8%A7%D9%82%D8%AF-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%A7%D9%84%D8%B1%D9%82%D9%85-%D8%A7%D9%84%D9%82%D9%88%D9%85%D9%8A",
    readAt: "2026-12-19",
  },
  {
    // مصر الرقمية، مستخرج نيابة الأسرة: لا توجد مستندات مدرجة؛ تُدخل الرقم القومي للمطلق والمطلقة وبيانات الوثيقة
    match: [/^\s*مصر\s+الرقمية،\s+مستخرج\s+نيابة\s+الأسرة:\s+لا\s+توجد(?=[\s\S]*مستندات\s+مدرجة؛\s+تُدخل)/],
    name: "النيابة العامة — نيابات الأسرة",
    where: "أونلاين على مصر الرقمية، والتسليم بالبريد المصري أو المكتب الرقمي للنيابة",
    how: "مستخرج صورة رسمية من وثيقة الزواج من نيابة الأسرة: المستندات المطلوبة «لا يوجد»، وبتُدخل الرقم القومي للزوج والزوجة وبيانات الوثيقة (ونفس الشيء في نسخة الطلاق بالرقم القومي للمطلق والمطلقة).",
    url: "https://digital.gov.eg/categories/terms/%D9%85%D8%B3%D8%AA%D8%AE%D8%B1%D8%AC-%D8%B5%D9%88%D8%B1%D8%A9-%D8%B1%D8%B3%D9%85%D9%8A%D8%A9-%D9%85%D9%86-%D9%88%D8%AB%D9%8A%D9%82%D8%A9-%D8%B2%D9%88%D8%A7%D8%AC",
    readAt: "2026-12-19",
  },
  {
    // للحضور في مركز خدمات مصر: البطاقة التالفة، وشهادة الزواج في حالة الزوج أو الزوجة، بحسب قائمة المركز المنشورة
    match: [/^\s*للحضور\s+في\s+مركز\s+خدمات\s+مصر:\s+البطاقة\s+التالفة،(?=[\s\S]*وشهادة\s+الزواج\s+في)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة إصدار بطاقة رقم قومي بدل تالف بمركز خدمات مصر: البطاقة التالفة، وفي حالة الزوج أو الزوجة يتم طلب شهادة الزواج.",
    url: "https://www.khadamatmisr.gov.eg/node/64",
    readAt: "2026-12-19",
  },
  {
    // قائمة المركز تذكر وثيقة تأمين لرعاية المسافر بالخارج؛ راجع متطلبات حالتك وباقي المستندات قبل الدفع أو الزيارة
    match: [/^\s*قائمة\s+المركز\s+تذكر\s+وثيقة\s+تأمين\s+لرعاية\s+المسافر(?=[\s\S]*بالخارج؛\s+راجع\s+متطلبات)/],
    name: "الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية",
    where: "مركز خدمات مصر أو قسم الجوازات",
    how: "قائمة مركز خدمات مصر لجواز السفر جديد/تجديد بتذكر «وثيقة تأمين لرعاية المسافر بالخارج سارية طوال مدة سريان جواز السفر».",
    url: "https://www.khadamatmisr.gov.eg/node/54",
    readAt: "2026-12-19",
  },
  {
    // شروط البدل تذكر أصل المؤهل للاطلاع ولحملة المؤهلات، وبطاقة الرقم القومي والرقم التأميني؛ قسم المستندات يكتب لا يوجد
    match: [/^\s*شروط\s+البدل\s+تذكر\s+أصل\s+المؤهل\s+للاطلاع\s+ولحملة(?=[\s\S]*المؤهلات،\s+وبطاقة\s+الرقم)/],
    name: "وزارة العمل — مكتب التشغيل",
    where: "أونلاين على مصر الرقمية أو مكتب التشغيل",
    how: "خدمة استخراج بدل لشهادة القيد (كعب عمل) على مصر الرقمية بتذكر: أصل المؤهل الدراسي للاطلاع، وبطاقة الرقم القومي، وأصل المؤهل لحملة المؤهلات، والرقم التأميني.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%A8%D8%AF%D9%84-%D9%84%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D9%82%D9%8A%D8%AF",
    readAt: "2026-12-19",
  },
  {
    // للأونلاين على مصر الرقمية: لا توجد مستندات مدرجة، ومقدم الطلب مالك البطاقة ورب الأسرة ولا تنطبق عليه شروط الاستبعاد
    match: [/^\s*للأونلاين\s+على\s+مصر\s+الرقمية:\s+لا\s+توجد\s+مستندات(?=[\s\S]*مدرجة،\s+ومقدم\s+الطلب)/],
    name: "وزارة التموين والتجارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (خدمات التموين) بعد تسجيل الدخول",
    how: "خدمة إصدار بدل تالف أو فاقد لبطاقة تموين على مصر الرقمية: المستندات المطلوبة «لا يوجد»، والطلب أونلاين لمالك البطاقة (رب الأسرة) وبشرط ألا تنطبق عليه شروط الاستبعاد.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%AF%D9%84-%D8%AA%D8%A7%D9%84%D9%81-%D8%A3%D9%88-%D9%81%D8%A7%D9%82%D8%AF-%D9%84%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86",
    readAt: "2026-12-19",
  },
  {
    // مركز خدمات مصر يدرج بطاقة المواطن لكل من أول شهادة مميكنة والنسخة المطبوعة مسبقًا؛ دي قائمة حضور مختلفة، مش قائمة تسجيل مولود جديد
    match: [/^\s*مركز\s+خدمات\s+مصر\s+يدرج\s+بطاقة\s+المواطن\s+لكل(?=[\s\S]*من\s+أول\s+شهادة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "مركز خدمات مصر بيدرج «بطاقة المواطن» كمستند لكل من إصدار شهادة ميلاد مميكنة لأول مرة وإصدار شهادة مميكنة مطبوعة مسبقًا.",
    url: "https://www.khadamatmisr.gov.eg/node/7",
    readAt: "2026-12-19",
  },
  {
    // لخدمة مستخرج المركز: طرف الوثيقة أو قريب درجة أولى ببطاقة الرقم القومي، أو وكيل الطرف بأصل وصورة التوكيل، حسب قائمة مركز خدمات مصر
    match: [/^\s*لخدمة\s+مستخرج\s+المركز:\s+طرف\s+الوثيقة\s+أو\s+قريب(?=[\s\S]*درجة\s+أولى\s+ببطاقة)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "مركز خدمات مصر (فروع القاهرة والإسكندرية وأسوان وشرم الشيخ)",
    how: "خدمة استخراج وثيقة (زواج/طلاق/تصادق...) بمركز خدمات مصر: لازم يكون أحد أطراف الوثيقة أو الأقارب من الدرجة الأولى أو وكيل أحد الأطراف؛ التحقق من الشخص ببطاقة الرقم القومي، والوكيل لازم أصل وصورة التوكيل.",
    url: "https://www.khadamatmisr.gov.eg/node/176",
    readAt: "2026-12-19",
  },
  {
    // الصفحتان تطلبان إيصال رسوم إدارية لإرفاقه بالملف؛ التعريفة الإجمالية الحالية وتاريخ سريانها غير مثبتين هنا، فراجع المكتب قبل الدفع
    match: [/^\s*الصفحتان\s+تطلبان\s+إيصال\s+رسوم\s+إدارية\s+لإرفاقه\s+بالملف؛(?=[\s\S]*التعريفة\s+الإجمالية\s+الحالية)/],
    name: "وزارة التضامن الاجتماعي — الإدارة العامة للتسجيل والتوجيه",
    where: "مكتب التأهيل الاجتماعي التابع لمحل الإقامة",
    how: "صفحة بطاقة إثبات الإعاقة والخدمات المتكاملة بتطلب سداد مبلغ (50 جنيهًا) بالرقم القومي للشخص ذي الإعاقة مقابل رسوم إدارية، من أي فرع بنك ناصر الاجتماعي على الحساب 2/20912 أو من فوري على كود 8888، وتسليم الإيصال للمسؤول بالمكتب لإرفاقه بالملف.",
    fee: "50 جنيهًا رسوم إدارية",
    url: "https://www.moss.gov.eg/%d8%a7%d9%84%d8%ae%d8%af%d9%85%d8%a7%d8%aa/%d8%a7%d9%84%d8%a3%d8%b4%d8%ae%d8%a7%d8%b5-%d8%b0%d9%88%d9%8a-%d8%a7%d9%84%d8%a7%d8%b9%d8%a7%d9%82%d8%a9/%d8%a8%d8%b7%d8%a7%d9%82%d8%a9-%d8%a5%d8%ab%d8%a8%d8%a7%d8%aa-%d8%a7%d9%84%d8%a5%d8%b9%d8%a7%d9%82%d8%a9-%d9%88%d8%a7%d9%84%d8%ae%d8%af%d9%85%d8%a7%d8%aa-%d8%a7%d9%84%d9%85%d8%aa%d9%83%d8%a7%d9%85%d9%84%d8%a9-%d8%a7%d9%84%d8%a5%d8%af%d8%a7%d8%b1%d8%a9-%d8%a7%d9%84%d8%b9%d8%a7%d9%85%d8%a9-%d9%84%d9%84%d8%aa%d8%b3%d8%ac%d9%8a%d9%84-%d9%88%d8%a7%d9%84%d8%aa%d9%88%d8%ac%d9%8a%d9%87/",
    readAt: "2026-12-19",
  },
  {
    // رفع بطاقة خدمات متكاملة سارية لذوي الإعاقة؛ قياس مهارة وترخيص مزاولة لمن يريد مهنة مختلفة عن تخصصه الدراسي بناءً على طلبه، حسب الشروط
    match: [/^\s*رفع\s+بطاقة\s+خدمات\s+متكاملة\s+سارية\s+لذوي\s+الإعاقة؛(?=[\s\S]*قياس\s+مهارة\s+وترخيص)/],
    name: "وزارة العمل — مكتب التشغيل",
    where: "أونلاين على مصر الرقمية أو مكتب التشغيل",
    how: "شروط استخراج شهادة القيد على مصر الرقمية بتذكر «رفع مستند بطاقة الخدمات المتكاملة للأشخاص ذوي الإعاقة سارية»، و«شهادة قياس مستوى المهارة وترخيص مزاولة المهنة لمن يرغب في العمل بمهنة تختلف عن تخصصه الدراسي بناءً على طلبه».",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%AF",
    readAt: "2026-12-19",
  },
  {
    // لذوي الإعاقة بطاقة خدمات متكاملة سارية، وللسائقين رخصة قيادة، وللمهن الفنية الخاضعة للقياس شهادة مهارة سارية وكارنيه مزاولة بحسب الشروط
    match: [/^\s*لذوي\s+الإعاقة\s+بطاقة\s+خدمات\s+متكاملة\s+سارية،\s+وللسائقين(?=[\s\S]*رخصة\s+قيادة،\s+وللمهن)/],
    name: "وزارة العمل — مكتب التشغيل",
    where: "أونلاين على مصر الرقمية أو مكتب التشغيل",
    how: "خدمة استخراج بدل لشهادة القيد على مصر الرقمية: لذوي الإعاقة كل المستندات السابقة + بطاقة الخدمات المتكاملة سارية؛ وللسائقين رخصة القيادة؛ والمهن الفنية بتحتاج شهادة قياس مستوى المهارة سارية وكارنيه مزاولة المهنة.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%A8%D8%AF%D9%84-%D9%84%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D9%82%D9%8A%D8%AF",
    readAt: "2026-12-19",
  },
  {
    // قائمة مركز خدمات مصر لبدل فاقد أو تالف: إثبات الهوية بحسب السن، قيد الطالب، جواز سابق إن وجد، ومستند الحالة الاجتماعية للإناث إن لم تُذكر بالبطاقة
    match: [/^\s*قائمة\s+مركز\s+خدمات\s+مصر\s+لبدل\s+فاقد\s+أو(?=[\s\S]*تالف:\s+إثبات\s+الهوية)/],
    name: "الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية",
    where: "مركز خدمات مصر أو قسم الجوازات",
    how: "قائمة مركز خدمات مصر لجواز السفر بدل فاقد/تالف: شهادات القيد الدراسي للطلبة، وشهادة ميلاد رقم قومي لمن هم أقل من 15 سنة، وبطاقة الرقم القومي سارية لمن بلغ 15 سنة، وجواز سفر سابق إن وجد، ومستند الحالة الاجتماعية للإناث إن لم يُذكر بالبطاقة.",
    url: "https://www.khadamatmisr.gov.eg/node/53",
    readAt: "2026-12-19",
  },
  {
    // مصر الرقمية للأول أو النسخة: لا توجد مستندات مدرجة؛ اكتب اسم المستفيد واسم الأم بطريقة صحيحة، ومقدم الطلب صاحب الشأن أو أحد أقاربه من الدرجة الأولى
    match: [/^\s*مصر\s+الرقمية\s+للأول\s+أو\s+النسخة:\s+لا\s+توجد(?=[\s\S]*مستندات\s+مدرجة؛\s+اكتب)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "أونلاين على بوابة مصر الرقمية (digital.gov.eg) بعد تسجيل الدخول، والتوصيل للعنوان",
    how: "خدمة الأول المميكن على مصر الرقمية: المستندات المطلوبة «لا يوجد»، وبيتُكتب اسم المستفيد واسم الأم بطريقة صحيحة، ومقدم الطلب صاحب الشأن أو أحد أقاربه من الدرجة الأولى. · النسخة: خدمة «شهادة الميلاد» على مصر الرقمية، والمستندات المطلوبة «لا يوجد»، وبيتُكتب اسم المستفيد واسم الأم بطريقة صحيحة، ومقدم الطلب صاحب الشأن أو قريب من الدرجة الأولى.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%85%D9%8A%D9%84%D8%A7%D8%AF-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%84%D8%A3%D9%88%D9%84-%D9%85%D8%B1%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // لحملة المؤهلات: المؤهل (الأصل للإطلاع)، وشهادة الخبرة إن وجدت، وشهادة قياس مستوى المهارة وترخيص مزاولة الحرفة لمن يرغب في العمل بمهنة تختلف عن تخصصه الدراسي وبناءً على طلبه
    match: [/^\s*لحملة\s+المؤهلات:\s+المؤهل\s+\(الأصل\s+للإطلاع\)،\s+وشهادة\s+الخبرة(?=[\s\S]*إن\s+وجدت،\s+وشهادة)/],
    name: "وزارة العمل — مكاتب التشغيل بمديريات القوى العاملة",
    where: "مكتب التشغيل التابع لمديرية القوى العاملة",
    how: "شهادة قيد (كعب عمل) لحملة المؤهلات على موقع وزارة العمل: المؤهل (الأصل للاطلاع)، وشهادة الخبرة إن وجدت، وشهادة قياس مستوى المهارة وترخيص مزاولة الحرفة لمن يرغب في العمل بمهنة تختلف عن تخصصه الدراسي وبناءً على طلبه.",
    url: "https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%88%D9%85%D8%B9%D9%84%D9%88%D9%85%D8%A7%D8%AA-%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%B9%D9%85%D9%84/",
    readAt: "2026-12-19",
  },
  {
    // للعامل الفني: شهادة قياس مستوى المهارة وترخيص بمزاولة الحرفة لإحدى الحرف الواردة بجدول المهن (القرار الوزاري 196 لسنة 2003)، ورخصة مزاولة المهنة للمهن التي يلزم القانون فيها ترخيص مثل الممرضين، ورخصة القيادة المهنية للسائقين، وشهادة صحية سارية أو إيصال الاستلام للعاملين في التغذية
    match: [/^\s*للعامل\s+الفني:\s+شهادة\s+قياس\s+مستوى\s+المهارة\s+وترخيص(?=[\s\S]*بمزاولة\s+الحرفة\s+لإحدى)/],
    name: "وزارة العمل — مكتب التشغيل · الجهة الإدارية المختصة (وزارة الصحة للمهن الطبية) · الإدارة العامة للمرور — وزارة الداخلية · وزارة الصحة والسكان",
    where: "أونلاين على مصر الرقمية أو مكتب التشغيل · أونلاين على مصر الرقمية · وحدة المرور التابعة لمحل الإقامة · مكتب الصحة",
    how: "المستند: شهادة قياس مستوى المهارة وترخيص بمزاولة الحرفة لإحدى الحرف الواردة بجدول المهن (القرار الوزاري 196 لسنة 2003) — مطلوبة في كعب عمل العامل الفني، وخدمة استخراج شهادة قياس مستوى المهارة منشورة على مصر الرقمية. · المستند: رخصة مزاولة المهنة للمهن اللي القانون بيلزمها ترخيص مثل الممرضين — منشورة على مصر الرقمية كخدمة استخراج ترخيص مزاولة مهنة. · المستند: رخصة القيادة المهنية للسائقين — مطلوبة في كعب عمل العامل الفني حسب صفحة وزارة العمل. · المستند: شهادة صحية سارية أو إيصال الاستلام للعاملين في مجال التغذية — مطلوبة في كعب عمل العامل الفني حسب صفحة وزارة العمل.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%A7%D8%B3-%D9%85%D8%B3%D8%AA%D9%88%D9%89-%D9%85%D9%87%D8%A7%D8%B1%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // جواز السفر للأجنبي (يلزم وجود إقامة سارية)
    match: [/^\s*جواز\s+السفر\s+للأجنبي\s+\(يلزم\s+وجود\s+إقامة\s+سارية\)/],
    name: "الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية",
    where: "أقسام الجوازات أو مركز خدمات مصر",
    how: "من مستندات تأسيس شركة مساهمة: صور إثبات الشخصية للوكيل لازم تكون سارية وواضحة، وبالنسبة للأجنبي جواز السفر بشرط وجود إقامة سارية. · بند 9 في قائمة شركة الشخص الواحد: صور إثبات شخصية الوكيل (سارية وواضحة) بعد الاطلاع على الأصل — رقم قومي للمصري، وجواز سفر للأجنبي بشرط وجود إقامة سارية.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // جوازات السفر للأجانب
    match: [/^\s*جوازات\s+السفر\s+للأجانب/],
    name: "الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية",
    where: "أقسام الجوازات أو مركز خدمات مصر",
    how: "من صور إثبات الشخصية للمؤسسين أو الشركاء: رقم قومي للمصريين، وجوازات السفر للأجانب (مع جواز طلب الاطلاع على الأصل).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // قرار رئيس الهيئة بالتقسيم
    match: [/^\s*قرار\s+رئيس\s+الهيئة\s+بالتقسيم/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "من مستندات انقسام شركة قائمة إلى أكثر من شركة: قرار رئيس الهيئة بالتقسيم.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // تقرير تقييم الحصة العينية
    match: [/^\s*تقرير\s+تقييم\s+الحصة\s+العينية(?!\s*\()/],
    name: "اللجنة المشكلة بقرار رئيس الهيئة العامة للاستثمار",
    where: "بتتحدد بقرار الهيئة",
    how: "تقرير تقييم الحصة العينية بيتقدم في حالات الحصة العينية وتغيير الشكل القانوني والانقسام، ولشركات المساهمة لازم أصل تقرير اللجنة المشكلة من الهيئة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // مشروع عقد التقسيم والمعتمد من الهيئة
    match: [/^\s*مشروع\s+عقد\s+التقسيم\s+والمعتمد\s+من\s+الهيئة/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "من مستندات الانقسام: مشروع عقد التقسيم معتمد من الهيئة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 12-في حالة وجود حصة عينية عند التأسيس :
    match: [/^\s*12\-في\s+حالة\s+وجود\s+حصة\s+عينية\s+عند\s+التأسيس/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 12 في قائمة المستندات: في حالة وجود حصة عينية عند التأسيس، لشركات المساهمة/التوصية بالأسهم يقدم أصل تقرير اللجنة المشكلة من الهيئة بتقييم الحصة العينية.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 10-صور إثبات الشخصية (سارية واضحة) للوكيل (الاطلاع علي الأصل) :
    match: [/^\s*10\-صور\s+إثبات\s+الشخصية\s+\(سارية\s+واضحة\)\s+للوكيل\s+\(الاطلاع(?=[\s\S]*علي\s+الأصل\)\s+:)/],
    name: "مصلحة الأحوال المدنية / الجوازات — وزارة الداخلية",
    where: "مع الوكيل نفسه",
    how: "بند 10: صور إثبات شخصية سارية وواضحة للوكيل مع الاطلاع على الأصل (رقم قومي للمصري، وجواز سفر بإقامة سارية للأجنبي).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // في حالة منطقة حرة خاصة : استيفاء موافقة مجلس الوزراء قبل التأسيس
    match: [/^\s*في\s+حالة\s+منطقة\s+حرة\s+خاصة\s+:\s+استيفاء(?=[\s\S]*موافقة\s+مجلس\s+الوزراء)/],
    name: "مجلس الوزراء",
    where: "بقرار من مجلس الوزراء قبل التأسيس",
    how: "بند 13: للعمل بنظام المناطق الحرة، في حالة منطقة حرة خاصة لازم استيفاء موافقة مجلس الوزراء قبل التأسيس.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 8-نماذج التعريف بالمستثمر عن المساهمين الأجانب كمستند + صورتها علي CD
    match: [/^\s*8\-نماذج\s+التعريف\s+بالمستثمر\s+عن\s+المساهمين\s+الأجانب\s+كمستند(?=[\s\S]*\+\s+صورتها\s+علي)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 8: نماذج التعريف بالمستثمر عن المساهمين الأجانب كمستند + صورتها على CD.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // من جميع المؤسسين في حالة الشركات المساهمة (عدد المؤسسين لا يقل عن ثلاثة)
    match: [/^\s*من\s+جميع\s+المؤسسين\s+في\s+حالة\s+الشركات\s+المساهمة(?=[\s\S]*\(عدد\s+المؤسسين\s+لا)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "فرع من بند 4: التوكيلات مطلوبة من جميع المؤسسين في الشركات المساهمة، وعدد المؤسسين لا يقل عن ثلاثة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 4-صورة توكيلات (الاطلاع علي الأصل) في حالة ما إذا تم التأسيس عن طريق وكيل
    match: [/^\s*4\-صورة\s+توكيلات\s+\(الاطلاع\s+علي\s+الأصل\)\s+في\s+حالة(?=[\s\S]*ما\s+إذا\s+تم)/],
    name: "الشهر العقاري",
    where: "مكتب الشهر العقاري",
    how: "بند 4: صورة التوكيلات مع الاطلاع على الأصل لو التأسيس عن طريق وكيل.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 15-في حالة تأسيس شركة أموال أو أكثر عن طريق انقسام شركة قائمة إلى أكثر من شركة :
    match: [/^\s*15\-في\s+حالة\s+تأسيس\s+شركة\s+أموال\s+أو\s+أكثر(?=[\s\S]*عن\s+طريق\s+انقسام)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 15: مستندات انقسام شركة قائمة (قرار رئيس الهيئة بالتقسيم، تقرير تقييم الحصة العينية، السجل التجاري المؤشر بالانقسام، محاضر الجمعية العامة غير العادية، ومشروع عقد التقسيم المعتمد).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 9-تحديد اسم وعنوان المستشار القانوني للشركة على ألا تقل درجة القيد عن محام استئناف
    match: [/^\s*9\-تحديد\s+اسم\s+وعنوان\s+المستشار\s+القانوني\s+للشركة\s+على(?=[\s\S]*ألا\s+تقل\s+درجة)/],
    name: "الشركة — بيانات المستشار القانوني",
    where: "من الشركة نفسها",
    how: "بند 9: تحديد اسم وعنوان المستشار القانوني للشركة، بشرط ألا تقل درجة القيد عن محام استئناف.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // محضر اجتماع جماعة الشركاء المتضمن موافقة الشركاء علي تغيير الشكل القانوني قبل التقييم
    match: [/^\s*محضر\s+اجتماع\s+جماعة\s+الشركاء\s+المتضمن\s+موافقة\s+الشركاء(?=[\s\S]*علي\s+تغيير\s+الشكل)/],
    name: "الشركة — جمعية الشركاء",
    where: "من الشركة نفسها",
    how: "من مستندات تغيير الشكل القانوني (بند 14): محضر جماعة الشركاء بموافقة الشركاء على تغيير الشكل القانوني قبل التقييم.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 3- شهادة من شركة مصر المقاصة والايداع والحفظ المركزى تفيد انهاء اجراءات تكويد المساهمين
    match: [/^\s*3\-\s+شهادة\s+من\s+شركة\s+مصر\s+المقاصة\s+والايداع(?=[\s\S]*والحفظ\s+المركزى\s+تفيد)/],
    name: "شركة مصر للمقاصة والإيداع والحفظ المركزي",
    where: "من شركة مصر للمقاصة",
    how: "بند 3: شهادة تفيد إنهاء إجراءات تكويد المساهمين.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 5-صور إثبات الشخصية (سارية واضحة) للمؤسسين أو الشركاء : (مع جواز طلب الاطلاع علي الأصل)
    match: [/^\s*5\-صور\s+إثبات\s+الشخصية\s+\(سارية\s+واضحة\)\s+للمؤسسين\s+أو(?=[\s\S]*الشركاء\s+:\s+\(مع)/],
    name: "مصلحة الأحوال المدنية / الجوازات — وزارة الداخلية",
    where: "مع المؤسسين أو الشركاء",
    how: "بند 5: صور إثبات شخصية سارية وواضحة للمؤسسين أو الشركاء (رقم قومي للمصريين، وجوازات سفر للأجانب).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // عقد تكوين شركة الأشخاص وملخصه وكذلك كافة عقود التعديلات اللاحقة عليه وملخصاتها مشهرة من المحكمة قانوناً
    match: [/^\s*عقد\s+تكوين\s+شركة\s+الأشخاص\s+وملخصه\s+وكذلك\s+كافة(?=[\s\S]*عقود\s+التعديلات\s+اللاحقة)/],
    name: "المحكمة المختصة (شهر العقود)",
    where: "بعد الشهر",
    how: "من مستندات تغيير الشكل القانوني: عقد تكوين شركة الأشخاص وملخصه وكل عقود التعديلات اللاحقة وملخصاتها مشهرة من المحكمة قانونًا.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // وفي حالة رغبة الشركاء في إضافة حصة نقدية فيلزم تقديم شهادة بنكية وتكون الشهادة بإيداع نسبة 10% من الحصة النقدية
    match: [/^\s*وفي\s+حالة\s+رغبة\s+الشركاء\s+في\s+إضافة\s+حصة(?=[\s\S]*نقدية\s+فيلزم\s+تقديم)/],
    name: "بنك",
    where: "من البنك",
    how: "من مستندات تغيير الشكل القانوني: لو الشركاء عايزين يضيفوا حصة نقدية، شهادة بنكية بإيداع 10% من الحصة النقدية.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // تمهيد يتضمن تاريخ الشركة من بداية عقد تكوينها مرورا بالتعديلات عليها ووصولا إلي محضر جماعة الشركاء علي أن تكون علي CD
    match: [/^\s*تمهيد\s+يتضمن\s+تاريخ\s+الشركة\s+من\s+بداية\s+عقد(?=[\s\S]*تكوينها\s+مرورا\s+بالتعديلات)/],
    name: "الشركة",
    where: "من الشركة نفسها",
    how: "من مستندات تغيير الشكل القانوني: تمهيد بتاريخ الشركة من عقد التكوين والتعديلات لحد محضر جماعة الشركاء، على CD.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // تقرير تقييم الحصة العينية ( صافي أصول وخصوم شركة الأشخاص ) – ويكون التقرير من اللجنة المشكلة بقرار رئيس الهيئة لهذا الغرض
    match: [/^\s*تقرير\s+تقييم\s+الحصة\s+العينية\s+\(\s+صافي\s+أصول(?=[\s\S]*وخصوم\s+شركة\s+الأشخاص)/],
    name: "اللجنة المشكلة بقرار رئيس الهيئة العامة للاستثمار",
    where: "بتتحدد بقرار الهيئة",
    how: "من مستندات تغيير الشكل القانوني: تقرير تقييم الحصة العينية (صافي أصول وخصوم شركة الأشخاص) من اللجنة المشكلة بقرار رئيس الهيئة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // في حالة منطقة حرة عامة : استيفاء موافقة الهيئة قبل التأسيس وتصدر الموافقة من مجلس إدارة المنطقة الحرة المزمع إقامة المشروع بها
    match: [/^\s*في\s+حالة\s+منطقة\s+حرة\s+عامة\s+:\s+استيفاء(?=[\s\S]*موافقة\s+الهيئة\s+قبل)/],
    name: "مجلس إدارة المنطقة الحرة",
    where: "من مجلس إدارة المنطقة الحرة المزمع إقامة المشروع بها",
    how: "بند 13: في حالة منطقة حرة عامة، استيفاء موافقة الهيئة قبل التأسيس، والموافقة تصدر من مجلس إدارة المنطقة الحرة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 11-موافقة الجهة المختصة إذا كانت أي من أغراض الشركة تستوجب الحصول علي موافقة خاصة بمقتضي أحكام القوانين المعمول بها (موافقة مسبقة)
    match: [/^\s*11\-موافقة\s+الجهة\s+المختصة\s+إذا\s+كانت\s+أي\s+من(?=[\s\S]*أغراض\s+الشركة\s+تستوجب)/],
    name: "الجهة المختصة حسب نشاط الشركة",
    where: "من الجهة المختصة",
    how: "بند 11: موافقة مسبقة من الجهة المختصة لو أي من أغراض الشركة بيستوجب موافقة خاصة بمقتضى القوانين المعمول بها.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // في حالة شركات المساهمة/التوصية بالأسهم : يقدم أصل تقرير اللجنة المشكلة من الهيئة العامة للاستثمار والمناطق الحرة بتقييم الحصة العيني
    match: [/^\s*في\s+حالة\s+شركات\s+المساهمة\/التوصية\s+بالأسهم\s+:\s+يقدم(?=[\s\S]*أصل\s+تقرير\s+اللجنة)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "فرع من بند 12: أصل تقرير اللجنة المشكلة من الهيئة بتقييم الحصة العينية لشركات المساهمة/التوصية بالأسهم.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 13-في حالة تأسيس شركة للعمل بنظام المناطق الحرة وفقا لأحكام قانون الاستثمار رقم 72 لسنة 2017 تتطلب ذات المستندات سابقة العرض بالإضافة إلي :
    match: [/^\s*13\-في\s+حالة\s+تأسيس\s+شركة\s+للعمل\s+بنظام\s+المناطق(?=[\s\S]*الحرة\s+وفقا\s+لأحكام)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 13: شركات المناطق الحرة بتطلب نفس المستندات السابقة + موافقة الهيئة (منطقة حرة عامة) أو موافقة مجلس الوزراء (منطقة حرة خاصة).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // يكون التوكيل منصوص فيه على تأسيس الشركات والتوقيع علي عقود التأسيس أمام الشهر العقاري ، وفي حالة كون الوكيل أحد الشركاء يذكر بالتوكيل عبارة (التعاقد مع النفس و الغير فى تأسيس الشركات)
    match: [/^\s*يكون\s+التوكيل\s+منصوص\s+فيه\s+على\s+تأسيس\s+الشركات(?=[\s\S]*والتوقيع\s+علي\s+عقود)/],
    name: "الشهر العقاري",
    where: "مكتب الشهر العقاري",
    how: "فرع من بند 4: التوكيل لازم ينص على تأسيس الشركات والتوقيع على عقود التأسيس أمام الشهر العقاري، ولو الوكيل أحد الشركاء تُذكر عبارة «التعاقد مع النفس والغير في تأسيس الشركات».",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // محضر اجتماع جماعة الشركاء المتضمن موافقة الشركاء علي قيمة ناتج التقييم والمتضمن كذلك الموافقة علي البنود الأساسية للشركة بعد التحول ( رأس المال وتوزيعه بين الشركاء والنشاط ........إلخ)
    match: [/^\s*محضر\s+اجتماع\s+جماعة\s+الشركاء\s+المتضمن\s+موافقة\s+الشركاء(?=[\s\S]*علي\s+قيمة\s+ناتج)/],
    name: "الشركة — جمعية الشركاء",
    where: "من الشركة نفسها",
    how: "من مستندات تغيير الشكل القانوني: محضر جماعة الشركاء بموافقة الشركاء على قيمة ناتج التقييم وعلى البنود الأساسية للشركة بعد التحول.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 14-في حالة تأسيس شركة أموال ناتجة عن تغيير الشكل القانوني لشركة أشخاص مؤسسة وفقا لأحكام قانون التجارة إلى شركة أموال وفقا لأحكام قانوني 72 لسنة 2017 و 159 لسنة 1981 تتطلب ذات المستندات سابقة العرض بالإضافة إلي :
    match: [/^\s*14\-في\s+حالة\s+تأسيس\s+شركة\s+أموال\s+ناتجة\s+عن(?=[\s\S]*تغيير\s+الشكل\s+القانوني)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 14: تغيير الشكل القانوني من شركة أشخاص لشركة أموال بيتطلب نفس المستندات + مستندات إضافية (تقييم الحصة العينية، عقد التكوين مشهر، محاضر جماعة الشركاء، شهادة بنكية عند إضافة حصة نقدية، تمهيد على CD، وسجل تجاري حديث).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 6- أصل مستخرج رسمي من سجل المحاسبين والمراجعين موجه لهيئة الاستثمار بما يفيد أحقية مراقب حسابات الشركة في مراجعة واعتماد ميزانيات شركات الأموال أول مرة ، أو أصل إقرار قبول تعيين في حال أن يكون قد تقدم بهذه الشهادة مسبقا للهيئة
    match: [/^\s*6\-\s+أصل\s+مستخرج\s+رسمي\s+من\s+سجل\s+المحاسبين(?=[\s\S]*والمراجعين\s+موجه\s+لهيئة)/],
    name: "سجل المحاسبين والمراجعين",
    where: "من السجل",
    how: "بند 6: أصل مستخرج رسمي من السجل موجه لهيئة الاستثمار بما يفيد أحقية مراقب حسابات الشركة، أو أصل إقرار قبول التعيين لو قدم الشهادة قبل كده.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // 2- شهادة بنكية بإيداع 10% على الأقل من قيمة رأس المال المصدر بالنسبة للشركات المساهمة وشركات التوصية بالأسهم ويستكمل إلي 25% في خلال 3 أشهر ويستكمل إلي 100% في خلال 5 سنوات ، مع مراعاة الأنشطة التى أشترط القانون المنظم لممارستها حد أدنى من قيمة رأس المال المدفوع ، كما يراعي ألا يقل رأس المال المصدر عن 250 ألف جنيه
    match: [/^\s*2\-\s+شهادة\s+بنكية\s+بإيداع\s+10%\s+على\s+الأقل(?=[\s\S]*من\s+قيمة\s+رأس)/],
    name: "بنك",
    where: "من البنك",
    how: "بند 2: شهادة بنكية بإيداع 10% على الأقل من قيمة رأس المال المصدر، ويستكمل لـ25% خلال 3 أشهر و100% خلال 5 سنين، وبحد أدنى لرأس المال المصدر 250 ألف جنيه.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // جواز السفر للأجنبي
    match: [/^\s*جواز\s+السفر\s+للأجنبي(?!\s*\()/],
    name: "الإدارة العامة للجوازات والهجرة والجنسية — وزارة الداخلية",
    where: "أقسام الجوازات أو مركز خدمات مصر",
    how: "بند 8: صور إثبات شخصية المؤسس سارية وواضحة بعد الاطلاع على الأصل (رقم قومي للمصري، وجواز سفر للأجنبي).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 13- في حالة وجود حصة عينية عند التأسيس :
    match: [/^\s*13\-\s+في\s+حالة\s+وجود\s+حصة\s+عينية\s+عند(?=[\s\S]*التأسيس\s+:)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 13: في حالة وجود حصة عينية عند التأسيس، تقرير تقييم الحصة العينية من أهل الخبرة من أصحاب المهن المنظمة بقانون بحسب طبيعة كل حصة، وإقرار المؤسس بالموافقة على صحة التقييم.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 9- صور إثبات الشخصية للوكيل (سارية واضحة) بعد الاطلاع علي الأصل
    match: [/^\s*9\-\s+صور\s+إثبات\s+الشخصية\s+للوكيل\s+\(سارية\s+واضحة\)(?=[\s\S]*بعد\s+الاطلاع\s+علي)/],
    name: "مصلحة الأحوال المدنية / الجوازات — وزارة الداخلية",
    where: "مع الوكيل نفسه",
    how: "بند 9: صور إثبات شخصية للوكيل سارية وواضحة بعد الاطلاع على الأصل (رقم قومي للمصري، وجواز سفر بإقامة سارية للأجنبي).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // مستخرج حديث من السجل التجاري للشخص الاعتباري (الاطلاع علي الأصل)
    match: [/^\s*مستخرج\s+حديث\s+من\s+السجل\s+التجاري\s+للشخص\s+الاعتباري(?=[\s\S]*\(الاطلاع\s+علي\s+الأصل\))/],
    name: "مصلحة الأحوال المدنية / هيئة الاستثمار",
    where: "من السجل التجاري أو من الهيئة",
    how: "بند 3: لو الشخص الاعتباري هو اللي بيؤسس شركة الشخص الواحد، مطلوب مستخرج حديث من السجل التجاري للشخص الاعتباري مع الاطلاع على الأصل، ومعاه توكيل من الممثل القانوني.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 8- صور إثبات الشخصية للمؤسس (سارية واضحة) بعد الإطلاع علي الأصل
    match: [/^\s*8\-\s+صور\s+إثبات\s+الشخصية\s+للمؤسس\s+\(سارية\s+واضحة\)(?=[\s\S]*بعد\s+الإطلاع\s+علي)/],
    name: "مصلحة الأحوال المدنية / الجوازات — وزارة الداخلية",
    where: "مع المؤسس نفسه",
    how: "بند 8: صور إثبات شخصية للمؤسس سارية وواضحة بعد الاطلاع على الأصل (رقم قومي للمصري، وجواز سفر للأجنبي).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 2- شهادة بنكية بإيداع كامل رأس المال ، و يراعي ألا يقل رأس المال عن ألف جنيه مصري
    match: [/^\s*2\-\s+شهادة\s+بنكية\s+بإيداع\s+كامل\s+رأس\s+المال(?=[\s\S]*،\s+و\s+يراعي)/],
    name: "بنك",
    where: "من البنك",
    how: "بند 2: شهادة بنكية بإيداع كامل رأس المال، وألا يقل رأس المال عن ألف جنيه مصري.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 6- نماذج التعريف بالمستثمر عن صاحب الشركة أو المدير الأجنبي كمستند + صورتها علي CD
    match: [/^\s*6\-\s+نماذج\s+التعريف\s+بالمستثمر\s+عن\s+صاحب\s+الشركة(?=[\s\S]*أو\s+المدير\s+الأجنبي)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 6: نماذج التعريف بالمستثمر عن صاحب الشركة أو المدير الأجنبي كمستند + صورتها على CD.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 11- تحديد اسم وعنوان المستشار القانوني للشركة على ألا تقل درجة القيد عن محام استئناف
    match: [/^\s*11\-\s+تحديد\s+اسم\s+وعنوان\s+المستشار\s+القانوني\s+للشركة(?=[\s\S]*على\s+ألا\s+تقل)/],
    name: "الشركة — بيانات المستشار القانوني",
    where: "من الشركة نفسها",
    how: "بند 11: تحديد اسم وعنوان المستشار القانوني للشركة، بشرط ألا تقل درجة القيد عن محام استئناف.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 3- في حالة قيام الشخص الاعتباري بتأسيس شركة الشخص الواحد يتم تقديم المستندات التالية :
    match: [/^\s*3\-\s+في\s+حالة\s+قيام\s+الشخص\s+الاعتباري\s+بتأسيس(?=[\s\S]*شركة\s+الشخص\s+الواحد)/],
    name: "الشهر العقاري / السجل التجاري",
    where: "من مكتب الشهر العقاري أو السجل التجاري",
    how: "بند 3: في حالة قيام الشخص الاعتباري بتأسيس شركة الشخص الواحد: توكيل من الممثل القانوني للشخص الاعتباري، ومستخرج حديث من السجل التجاري للشخص الاعتباري مع الاطلاع على الأصل.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // استيفاء موافقة الهيئة قبل التأسيس وتصدر الموافقة من مجلس إدارة المنطقة الحرة المزمع إقامة المشروع بها
    match: [/^\s*استيفاء\s+موافقة\s+الهيئة\s+قبل\s+التأسيس\s+وتصدر\s+الموافقة(?=[\s\S]*من\s+مجلس\s+إدارة)/],
    name: "مجلس إدارة المنطقة الحرة",
    where: "من مجلس إدارة المنطقة الحرة المزمع إقامة المشروع بها",
    how: "بند 14: لشركة الشخص الواحد اللي هتعمل بنظام المناطق الحرة العامة، استيفاء موافقة الهيئة قبل التأسيس، والموافقة تصدر من مجلس إدارة المنطقة الحرة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 4- إذا كان مؤسس الشركة أحد أشخاص القانون العام يجب الحصول علي موافقة رئيس مجلس الوزراء أو الوزير المختص بحسب الأحوال
    match: [/^\s*4\-\s+إذا\s+كان\s+مؤسس\s+الشركة\s+أحد\s+أشخاص(?=[\s\S]*القانون\s+العام\s+يجب)/],
    name: "رئيس مجلس الوزراء أو الوزير المختص",
    where: "بقرار من رئيس الوزراء أو الوزير المختص",
    how: "بند 4: لو مؤسس الشركة أحد أشخاص القانون العام، لازم موافقة رئيس مجلس الوزراء أو الوزير المختص بحسب الأحوال.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 12- موافقة الجهة المختصة إذا كانت أي من أغراض الشركة تستوجب الحصول علي موافقة خاصة بمقتضي أحكام القوانين المعمول بها (موافقة مسبقة)
    match: [/^\s*12\-\s+موافقة\s+الجهة\s+المختصة\s+إذا\s+كانت\s+أي(?=[\s\S]*من\s+أغراض\s+الشركة)/],
    name: "الجهة المختصة حسب نشاط الشركة",
    where: "من الجهة المختصة",
    how: "بند 12: موافقة مسبقة من الجهة المختصة لو أي من أغراض الشركة بيستوجب موافقة خاصة بمقتضى القوانين المعمول بها.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // تقديم تقرير تقييم الحصة العينية من أهل الخبرة من أصحاب المهن المنظمة بقانون وذلك بحسب طبيعة كل حصة وإقرار المؤسس بالموافقة علي صحة التقييم
    match: [/^\s*تقديم\s+تقرير\s+تقييم\s+الحصة\s+العينية\s+من\s+أهل(?=[\s\S]*الخبرة\s+من\s+أصحاب)/],
    name: "أهل الخبرة من أصحاب المهن المنظمة بقانون",
    where: "من الخبير/الجهة المنظمة للمهنة",
    how: "بند 13: تقرير تقييم الحصة العينية من أهل الخبرة من أصحاب المهن المنظمة بقانون بحسب طبيعة كل حصة، وإقرار المؤسس بالموافقة على صحة التقييم.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 5- توكيل بتأسيس شركة الشخص الواحد ، سواء كان المؤسس شخص اعتباري أو طبيعي ويكون التوكيل منصوص فيه علي تأسيس الشركات والتوقيع علي عقود التأسيس أمام الشهر العقاري
    match: [/^\s*5\-\s+توكيل\s+بتأسيس\s+شركة\s+الشخص\s+الواحد\s+،(?=[\s\S]*سواء\s+كان\s+المؤسس)/],
    name: "الشهر العقاري",
    where: "مكتب الشهر العقاري",
    how: "بند 5: توكيل بتأسيس شركة الشخص الواحد سواء المؤسس شخص اعتباري أو طبيعي، ومنصوص فيه على تأسيس الشركات والتوقيع على عقود التأسيس أمام الشهر العقاري.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 14- في حالة تأسيس شركة الشخص الواحد للعمل بنظام المناطق الحرة العامة وفقا لأحكام قانون الاستثمار رقم 72 لسنة 2017 تتطلب ذات المستندات سابقة العرض بالإضافة إلي :
    match: [/^\s*14\-\s+في\s+حالة\s+تأسيس\s+شركة\s+الشخص\s+الواحد(?=[\s\S]*للعمل\s+بنظام\s+المناطق)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "بند 14: شركة الشخص الواحد للعمل بنظام المناطق الحرة العامة بتطلب نفس المستندات السابقة + استيفاء موافقة الهيئة قبل التأسيس من مجلس إدارة المنطقة الحرة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // للمنشأة الفردية: موافقة النشاط إن كان يتطلب موافقة مسبقة، وتقييم حصة عينية من أهل الخبرة إن وجدت، وموافقة الهيئة قبل التأسيس للمنطقة الحرة العامة إن انطبقت. لا تعمم شرط الاسم أو الشهادة البنكية من شركة الشخص الواحد عليها
    match: [/^\s*للمنشأة\s+الفردية:\s+موافقة\s+النشاط\s+إن\s+كان\s+يتطلب(?=[\s\S]*موافقة\s+مسبقة،\s+وتقييم)/],
    name: "سجل المحاسبين والمراجعين",
    where: "من السجل",
    how: "بند 7: أصل مستخرج رسمي من السجل موجه لهيئة الاستثمار بأحقية مراقب حسابات الشركة، أو أصل إقرار قبول التعيين لو سبق تقديم الشهادة للهيئة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
  {
    // 7- أصل مستخرج رسمي من سجل المحاسبين والمراجعين موجه لهيئة الاستثمار بما يفيد أحقية مراقب حسابات الشركة في مراجعة واعتماد ميزانيات شركات الأموال أول مرة ، أو أصل إقرار قبول تعيين في حال أن يكون قد تقدم بهذه الشهادة مسبقا للهيئة
    match: [/^\s*7\-\s+أصل\s+مستخرج\s+رسمي\s+من\s+سجل\s+المحاسبين(?=[\s\S]*والمراجعين\s+موجه\s+لهيئة)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "قائمة المنشأة الفردية على بوابة الهيئة: موافقة الجهة المختصة لو النشاط بيستوجب موافقة مسبقة (بند 5)، وتقرير تقييم الحصة العينية من أهل الخبرة لو فيه حصة عينية (بند 6)، وموافقة الهيئة ومجلس إدارة المنطقة الحرة لو المشروع في منطقة حرة عامة (بند 7).",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=1",
    readAt: "2026-12-19",
  },
  {
    // شركات الأموال ص 5-6 وشركات الأشخاص ص 10-11 لهما قوائم مستقلة؛ شهادة إيداع النسبة المذكورة للمساهمة/التوصية بالأسهم لا تعمم تلقائيًا على المحدودة أو الفردية أو الشخص الواحد. المستندات الكاملة لحالتك ومجال الوكالة غير متحققين هنا
    match: [/^\s*شركات\s+الأموال\s+ص\s+5\-6\s+وشركات\s+الأشخاص\s+ص(?=[\s\S]*10\-11\s+لهما\s+قوائم)/],
    name: "الهيئة العامة للاستثمار والمناطق الحرة — مركز خدمات المستثمرين",
    where: "فرع الهيئة / مركز خدمات المستثمرين، أو أونلاين من بوابة الهيئة (portal.gafi.gov.eg)",
    how: "شركات الأموال وشركات الأشخاص لكل شكل قائمة مستندات مستقلة على بوابة الهيئة (مساهمة DSID=6، ذات مسئولية محدودة DSID=4، شركات أشخاص DSID=5). وشهادة إيداع النسبة خاصة بالمساهمة/التوصية بالأسهم: 10% على الأقل من رأس المال المصدر وتستكمل لـ25% في 3 أشهر و100% في 5 سنين.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=6",
    readAt: "2026-12-19",
  },
  {
    // للشخص الواحد: أصل مستخرج رسمي من سجل المحاسبين والمراجعين موجه للهيئة (أو صورة/إقرار قبول تعيين لو سبق تقديمه)، وصورة كارنيه القيد بنقابة المحامين للمحامي المصدق (ابتدائي على الأقل وكارنيه ساري). وفيه شروط إضافية للمؤسس الاعتباري أو العام، والأجنبي، والحصة العينية، والنشاط والمنطقة الحرة
    match: [/^\s*للشخص\s+الواحد:\s+أصل\s+مستخرج\s+رسمي\s+من\s+سجل(?=[\s\S]*المحاسبين\s+والمراجعين\s+موجه)/],
    name: "سجل المحاسبين والمراجعين",
    where: "من السجل",
    how: "بند 7 في قائمة شركة الشخص الواحد: أصل مستخرج رسمي من السجل موجه للهيئة، أو أصل إقرار قبول التعيين لو سبق تقديمه للهيئة.",
    url: "https://portal.gafi.gov.eg/services/eServices/departmentService?DSID=7",
    readAt: "2026-12-19",
  },
// Batch 5 (19 Dec 2026): the Foreign Ministry's attestation offices, read on the ministry's own page. The
// page publishes which accreditation each kind of document needs before it reaches the office, and the tariff.
  {
    // المستند الأصلي المطلوب تصديقه، بعد الحصول على اعتماد الجهة التي أصدرته كما في الخطوات.
    match: [/^\s*المستند\s+الأصلي\s+المطلوب\s+تصديقه،\s+بعد\s+الحصول/],
    name: "مكاتب التصديقات — وزارة الخارجية",
    where: "مكتب التصديقات التابع لوزارة الخارجية (أو أقرب بعثة مصرية لو المستند صادر من بره مصر)",
    how: "الترتيب المنشور: الأول اعتماد الجهة اللي أصدرت المستند (أحوال مدنية / مرور / هجرة / عدل / جامعة)، وبعدها التصديق من مكتب التصديقات. المستند الصادر من خارج مصر بيتصدق من البعثة المصرية أو سفارة الدولة في مصر قبل مكتب التصديقات.",
    fee: "١١٥ جنيهًا للتصديق العادي، ٤١٠ جنيهات للتصديق التجاري",
    url: "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
    readAt: "2026-12-19",
  },
  {
    // أوراق الأحوال المدنية (ميلاد، وفاة، زواج، طلاق، قيد عائلي أو فردي): اعتماد الأحوال المدنية بالعباسية أو الجيزة (بجوار كايرو مول) أو المركز النموذجي بمول سيتي ستار أو السجل المدني بالتجمع. في المحافظات: اعتماد السجل المدني المعتمد لدى الخارجية.
    match: [/^\s*أوراق\s+الأحوال\s+المدنية\s+\(ميلاد،\s+وفاة،\s+زواج،/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية (اعتماد) ثم وزارة الخارجية (تصديق)",
    where: "أحوال مدنية العباسية أو الجيزة بجوار كايرو مول أو المركز النموذجي بمول سيتي ستارز أو السجل المدني بالتجمع؛ وفي المحافظات السجل المدني المعتمد لدى الخارجية",
    how: "اعتماد الأحوال المدنية الأول على شهادة الميلاد أو الوفاة أو الزواج أو الطلاق أو القيد العائلي أو الفردي أو الترجمة، وبعدها التصديق من مكتب الخارجية.",
    fee: "١١٥ جنيهًا للتصديق العادي، ٤١٠ جنيهات للتصديق التجاري",
    url: "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
    readAt: "2026-12-19",
  },
  {
    // شهادة التحركات وشهادات الجنسية: اعتماد مدير مصلحة الهجرة والجنسية. محاضر الشرطة ورخص السلاح: اعتماد مساعد وزير الداخلية للشئون الإدارية.
    match: [/^\s*شهادة\s+التحركات\s+وشهادات\s+الجنسية:\s+اعتماد\s+مدير/],
    name: "مصلحة الجوازات والهجرة والجنسية ثم مساعد وزير الداخلية للشئون الإدارية",
    where: "إدارة الجوازات والهجرة (اعتماد مدير المصلحة)، ثم إدارة الشئون الإدارية بوزارة الداخلية لمحاضر الشرطة ورخص السلاح",
    how: "شهادة التحركات وشهادات الجنسية: اعتماد مدير مصلحة الهجرة والجنسية. محاضر الشرطة بجميع أنواعها ورخص السلاح: اعتماد مساعد وزير الداخلية للشئون الإدارية. وبعد الاعتماد، التصديق من مكتب الخارجية.",
    fee: "١١٥ جنيهًا للتصديق العادي، ٤١٠ جنيهات للتصديق التجاري",
    url: "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
    readAt: "2026-12-19",
  },
  {
    // الأحكام والمستندات الصادرة من النيابات: اعتماد وتصديق وزارة العدل.
    match: [/^\s*الأحكام\s+والمستندات\s+الصادرة\s+من\s+النيابات:\s+اعتماد/],
    name: "وزارة العدل (قطاع شئون المحاكم — قسم التصديقات)",
    where: "قسم التصديقات بوزارة العدل، ومقره مجمع مصالح وزارة العدل أمام مترو السيدة زينب",
    how: "الأحكام وإشهار الوفاة والوراثة الصادرة من المحاكم والمستندات الصادرة من النيابات والترجمة الصادرة من المحاكم: اعتماد وتصديق وزارة العدل، وبعدها التصديق من مكتب الخارجية.",
    fee: "١١٥ جنيهًا للتصديق العادي، ٤١٠ جنيهات للتصديق التجاري",
    url: "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
    readAt: "2026-12-19",
  },
  {
    // الشهادات الجامعية الحكومية: اعتماد الكلية ثم أمين عام الجامعة. الجامعات الخاصة والمعاهد: وزارة التعليم العالي.
    match: [/^\s*الشهادات\s+الجامعية\s+الحكومية:\s+اعتماد\s+الكلية\s+ثم/],
    name: "الكلية ثم أمين عام الجامعة، وبعدها وزارة الخارجية",
    where: "الجامعة الحكومية اللي أصدرت الشهادة (الكلية ثم أمين عام الجامعة)، وللجامعات الخاصة والمعاهد العليا وزارة التعليم العالي والبحث العلمي",
    how: "الشهادات الجامعية الحكومية بجميع مراحلها: اعتماد الكلية ثم اعتماد أمين عام الجامعة. شهادات الجامعات الخاصة والمعاهد العليا: وزارة التعليم العالي. شهادات المعاهد المتوسطة: وزارة التعليم العالي (المطرية). شهادات المعادلة: المجلس الأعلى للجامعات. وبعدها التصديق من مكتب الخارجية.",
    fee: "١١٥ جنيهًا للتصديق العادي، ٤١٠ جنيهات للتصديق التجاري",
    url: "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
    readAt: "2026-12-19",
  },
// Batch 3 (19 Dec 2026): vehicles and utilities, read on the traffic portal's own service pages, the digital
// portal's inquiry pages and the water holding company's page. Rows whose line is a condition, a field or a
// sentence about the page were not taken: those are not documents, and the page would answer them wrongly.
  {
    // وثيقة التأمين الإجباري عن حوادث المركبة
    match: [/^\s*وثيقة\s+التأمين\s+الإجباري\s+عن\s+حوادث\s+المركبة(?![\s\S]*بالبيانات)(?![\s\S]*\(حسب)/],
    name: "شركة تأمين",
    where: "من شركة التأمين",
    how: "من خطوات خدمة استخراج رخصة تسيير مركبة لأول مرة على بوابة مرور مصر: تقديم وثيقة التأمين الإجباري عن حوادث المركبة طبقًا للقانون. · من خطوات تجديد رخصة تسيير مركبة: تقديم وثيقة التأمين الإجباري عن حوادث المركبة.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=3",
    readAt: "2026-12-19",
  },
  {
    // إثبات شخصية طالب الترخيص بالبطاقة الشخصية؛ للأجانب بطاقة الإقامة أو المستندات المذكورة في الصفحة
    match: [/^\s*إثبات\s+شخصية\s+طالب\s+الترخيص\s+بالبطاقة\s+الشخصية؛\s+للأجانب(?=[\s\S]*بطاقة\s+الإقامة\s+أو)/],
    name: "مصلحة الأحوال المدنية / الجوازات — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "تقديم ما يثبت شخصية طالب الترخيص ببطاقة الرقم القومي، وللأجانب بطاقة الإقامة الصادرة من مصلحة وثائق السفر والهجرة والجنسية.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=3",
    readAt: "2026-12-19",
  },
  {
    // ما يثبت محل إقامة مالك المركبة بدائرة قسم المرور المختص؛ للأشخاص الاعتبارية السجل التجاري للمقر الرئيسي أو فروعه
    match: [/^\s*ما\s+يثبت\s+محل\s+إقامة\s+مالك\s+المركبة\s+بدائرة(?=[\s\S]*قسم\s+المرور\s+المختص؛)/],
    name: "مصلحة الأحوال المدنية / السجل التجاري",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "تقديم ما يثبت محل إقامة مالك المركبة بدائرة قسم المرور المختص، وللأشخاص الاعتبارية السجل التجاري للمقر الرئيسي أو فروعه.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=3",
    readAt: "2026-12-19",
  },
  {
    // سند ملكية المركبة، مثل الإفراج الجمركي للمستورد، أو فاتورة المصنع للمنتج محليًا، أو المحرر المصدق على توقيع البائع بمكتب توثيق، أو حكم قضائي، أو سند قانوني آخر مذكور في الصفحة
    match: [/^\s*سند\s+ملكية\s+المركبة،\s+مثل\s+الإفراج\s+الجمركي\s+للمستورد،(?=[\s\S]*أو\s+فاتورة\s+المصنع)/],
    name: "مكتب التوثيق / المحكمة / الجهة الحكومية",
    where: "حسب نوع سند الملكية",
    how: "سند ملكية المركبة: إفراج جمركي للمستورد، أو فاتورة البيع من المصنع للمنتج محليًا، أو المحرر المتضمن الشراء مصدقًا على توقيع البائع بأحد مكاتب التوثيق، أو حكم قضائي، أو عقد هبة/إنشاء شركة، أو سند نقل ملكية صادر من جهة حكومية.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=3",
    readAt: "2026-12-19",
  },
  {
    // طلب على النموذج المعد لذلك بقسم المرور المختص
    match: [/^\s*طلب\s+على\s+النموذج\s+المعد\s+لذلك\s+بقسم\s+المرور/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "خدمة بدل فاقد أو تالف لرخص تسيير المركبات: تقديم طلب على النموذج المعد لذلك بقسم المرور المختص.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6",
    readAt: "2026-12-19",
  },
  {
    // الرخصة التالفة، أو إقرار بفقد الرخصة وأنها لم تُسحب منه
    match: [/^\s*الرخصة\s+التالفة،\s+أو\s+إقرار\s+بفقد\s+الرخصة\s+وأنها(?=[\s\S]*لم\s+تُسحب\s+منه)/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "تقديم الرخصة التالفة، أو إقرار بفقد الرخصة وأنها لم تُسحب منه.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6",
    readAt: "2026-12-19",
  },
  {
    // إثبات الشخصية ومحل الإقامة (بطاقة الرقم القومي) وصفة طالب الترخيص
    match: [/^\s*إثبات\s+الشخصية\s+ومحل\s+الإقامة\s+\(بطاقة\s+الرقم\s+القومي\)(?=[\s\S]*وصفة\s+طالب\s+الترخيص)/],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "إثبات الشخصية ومحل الإقامة ببطاقة الرقم القومي، وصفة طالب الترخيص.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6",
    readAt: "2026-12-19",
  },
  {
    // فقد اللوحات المعدنية: إبلاغ أقرب قسم شرطة أو مرور بالفقد، ثم التقدم للمرور المختص للحصول على بدل فاقد للوحات بنفس الإجراءات. (بوابة مرور مصر — بدل فاقد أو تالف لرخص تسيير المركبات)
    match: [/^\s*فقد\s+اللوحات\s+المعدنية:\s+إبلاغ\s+أقرب\s+قسم\s+شرطة(?=[\s\S]*أو\s+مرور\s+بالفقد،)/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "أقرب قسم شرطة أو مرور، ثم وحدة المرور المختصة",
    how: "في حالة فقد اللوحات المعدنية: إبلاغ أقرب قسم شرطة أو مرور بالفقد، ثم التقدم للمرور المختص للحصول على بدل فاقد للوحات بنفس الإجراءات.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=6",
    readAt: "2026-12-19",
  },
  {
    // طلب استخراج شهادة بيانات
    match: [/^\s*طلب\s+استخراج\s+شهادة\s+بيانات/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "خدمة استخراج شهادة بيانات للمركبات (للمرور أو للشهر العقاري): طلب استخراج شهادة بيانات.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=7",
    readAt: "2026-12-19",
  },
  {
    // السند القانوني الناقل للملكية
    match: [/^\s*السند\s+القانوني\s+الناقل\s+للملكية/],
    name: "مكتب التوثيق / المحكمة / الجهة الحكومية",
    where: "حسب نوع السند",
    how: "نقل قيد أو ملكية مركبة: تقديم السند القانوني الناقل للملكية.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=2",
    readAt: "2026-12-19",
  },
  {
    // وثيقة التأمين الإجباري عن حوادث المركبة بالبيانات المعدلة
    match: [/^\s*وثيقة\s+التأمين\s+الإجباري\s+عن\s+حوادث\s+المركبة\s+بالبيانات/],
    name: "شركة تأمين",
    where: "من شركة التأمين",
    how: "وثيقة التأمين الإجباري عن حوادث المركبة والمتضمنة البيانات المعدلة.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=2",
    readAt: "2026-12-19",
  },
  {
    // الرخصة السابقة
    match: [/^\s*الرخصة\s+السابقة/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "من المستندات المطلوبة لتجديد رخصة المركبة على بوابة مرور مصر: الرخصة السابقة.",
    url: "https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx",
    readAt: "2026-12-19",
  },
  {
    // وثيقة التأمين الإجباري عن حوادث المركبة (حسب الصفحة الإرشادية للتجديد بقسم المرور)
    match: [/^\s*وثيقة\s+التأمين\s+الإجباري\s+عن\s+حوادث\s+المركبة\s+\(حسب(?=[\s\S]*الصفحة\s+الإرشادية\s+للتجديد)/],
    name: "شركة تأمين",
    where: "من شركة التأمين",
    how: "من خطوات تجديد رخصة تسيير مركبة: تقديم وثيقة التأمين الإجباري عن حوادث المركبة.",
    url: "https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/Pages/ServiceDetails.aspx?ServiceID=5",
    readAt: "2026-12-19",
  },
  {
    // للتالف بس: تقديم الرخصة التالفة
    match: [/^\s*للتالف\s+بس:\s+تقديم\s+الرخصة\s+التالفة/],
    name: "الإدارة العامة للمرور — وزارة الداخلية",
    where: "وحدة المرور التابعة لمحل إقامة مالك المركبة",
    how: "شروط وأحكام بدل تالف رخصة القيادة على بوابة مرور مصر: تقديم الرخصة التالفة، مع صورة بطاقة الرقم القومي سارية والاطلاع على الأصل، وشهادة براءة الذمة سارية.",
    url: "https://traffic.moi.gov.eg/Arabic/Pages/terms-drivinglicense-replacement-of-damaged.aspx",
    readAt: "2026-12-19",
  },
  {
    // سند الحيازة أو الملكية
    match: [/^\s*سند\s+الحيازة\s+أو\s+الملكية/],
    name: "مصلحة الأحوال المدنية / الشهر العقاري",
    where: "حسب نوع السند",
    how: "من مستندات توصيل خدمة مياه الشرب (عداد رئيسي) أول مرة: سند الحيازة أو الملكية.",
    url: "https://www.hcww.com.eg/%D8%AA%D9%88%D8%B5%D9%8A%D9%84-%D8%AE%D8%AF%D9%85%D8%A9-%D9%85%D9%8A%D8%A7%D9%87-%D8%A7%D9%84%D8%B4%D8%B1%D8%A8-%D8%B9%D8%AF%D8%A7%D8%AF-%D8%B1%D8%A6%D9%8A%D8%B3%D9%8A-%D8%A3%D9%88%D9%84-%D9%85/",
    readAt: "2026-12-19",
  },
  {
    // طلب الخدمة من العميل أو المنتفع
    match: [/^\s*طلب\s+الخدمة\s+من\s+العميل\s+أو\s+المنتفع/],
    name: "الشركة القابضة لمياه الشرب والصرف الصحي — مراكز خدمة العملاء",
    where: "مركز خدمة العملاء التابع للشركة",
    how: "من مستندات الخدمة: طلب الخدمة من العميل أو المنتفع.",
    url: "https://www.hcww.com.eg/%D8%AA%D9%88%D8%B5%D9%8A%D9%84-%D8%AE%D8%AF%D9%85%D8%A9-%D9%85%D9%8A%D8%A7%D9%87-%D8%A7%D9%84%D8%B4%D8%B1%D8%A8-%D8%B9%D8%AF%D8%A7%D8%AF-%D8%B1%D8%A6%D9%8A%D8%B3%D9%8A-%D8%A3%D9%88%D9%84-%D9%85/",
    readAt: "2026-12-19",
  },
  {
    // موافقة الجهة الإدارية المختصة على التوصيل
    match: [/^\s*موافقة\s+الجهة\s+الإدارية\s+المختصة\s+على\s+التوصيل/],
    name: "الحي المختص / المجلس المحلي / جهاز المدينة",
    where: "من الجهة الإدارية المختصة",
    how: "من مستندات الخدمة: موافقة الجهة الإدارية المختصة على التوصيل (موافقة الحي المختص للمباني السكنية).",
    url: "https://www.hcww.com.eg/%D8%AA%D9%88%D8%B5%D9%8A%D9%84-%D8%AE%D8%AF%D9%85%D8%A9-%D9%85%D9%8A%D8%A7%D9%87-%D8%A7%D9%84%D8%B4%D8%B1%D8%A8-%D8%B9%D8%AF%D8%A7%D8%AF-%D8%B1%D8%A6%D9%8A%D8%B3%D9%8A-%D8%A3%D9%88%D9%84-%D9%85/",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): القرار الوزارى رقم 773 لسنة 2017
    match: [new RegExp("^\\s*القرار\\s+الوزارى\\s+رقم\\s+773\\s+لسنة\\s+2017")],
    name: "وزارة الزراعة واستصلاح الأراضي — قطاع تنمية الثروة الحيوانية والداجنة",
    where: "من الجهة المختصة بالترخيص",
    how: "القرار الوزاري 773 لسنة 2017 هو السند التشريعي للخدمة والصفحة بتربط بيه شرط إثبات إقامة المزرعة قبل صدوره.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): من مديرية الزراعة التابعة لها الأرض محل الأقامة
    match: [new RegExp("^\\s*من\\s+مديرية\\s+الزراعة\\s+التابعة\\s+لها\\s+الأرض\\s+محل")],
    name: "مديرية الزراعة التابعة لها الأرض محل الإقامة",
    where: "مديرية الزراعة",
    how: "الصفحة بتحدد إن المستندات بتقدم من مديرية الزراعة التابعة لها الأرض محل الإقامة، واستلام أصل ترخيص التشغيل منها.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): طلب الحصول على ترخيص التشغيل (استخراج - تجديد) من صاحب المزرعة
    match: [new RegExp("^\\s*طلب\\s+الحصول\\s+على\\s+ترخيص\\s+التشغيل\\s+\\(استخراج\\s+\\-(?=[\\s\\S]*تجديد\\)\\s+من\\s+صاحب)")],
    name: "وزارة الزراعة — قطاع تنمية الثروة الحيوانية والداجنة",
    where: "مديرية الزراعة أو أونلاين على مصر الرقمية",
    how: "طلب الحصول على ترخيص التشغيل (استخراج – تجديد) من صاحب المزرعة.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): ترخيص إقامة أو ما يثبت ظهورها بالتصوير الجوي أو محضر مخالفة يثبت إقامتها قبل شهر ابريل لسنة 2017 م
    match: [new RegExp("^\\s*ترخيص\\s+إقامة\\s+أو\\s+ما\\s+يثبت\\s+ظهورها\\s+بالتصوير(?=[\\s\\S]*الجوي\\s+أو\\s+محضر)")],
    name: "مديرية الزراعة / الوحدة المحلية / المحافظة",
    where: "حسب نوع المستند",
    how: "ما يثبت إقامة المزرعة قبل القرار الوزاري 773 لسنة 2017: ترخيص إقامة، أو ما يثبت ظهورها بالتصوير الجوي، أو محضر مخالفة يثبت إقامتها قبل أبريل 2017.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): أصل ترخيص التشغيل المنتهي في حالة التجديد
    match: [new RegExp("^\\s*أصل\\s+ترخيص\\s+التشغيل\\s+المنتهي\\s+في\\s+حالة\\s+التجديد")],
    name: "وزارة الزراعة — قطاع تنمية الثروة الحيوانية والداجنة",
    where: "مديرية الزراعة",
    how: "أصل ترخيص التشغيل المنتهي في حالة التجديد.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9-%D8%A7%D9%84%D8%AF%D9%88%D8%A7%D8%AC%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): مستند الملكية أو الايجار الخاص بالمنشأة أو المشروع المراد استخراج ترخيص تشغيل له
    match: [new RegExp("^\\s*مستند\\s+الملكية\\s+أو\\s+الايجار\\s+الخاص\\s+بالمنشأة\\s+أو(?=[\\s\\S]*المشروع\\s+المراد\\s+استخراج)")],
    name: "الشهر العقاري / مالك المنشأة",
    where: "حسب نوع المستند",
    how: "مستند الملكية أو الإيجار الخاص بالمنشأة أو المشروع المراد استخراج ترخيص تشغيل له.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9-%D8%A7%D9%84%D8%AF%D9%88%D8%A7%D8%AC%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): ترخيص إقامة أو ما يثبت ظهورها بالتصوير الجوي أو ما يفيد إقامتها قبل القرار الوزراى 368 لسنه 2017 م
    match: [new RegExp("^\\s*ترخيص\\s+إقامة\\s+أو\\s+ما\\s+يثبت\\s+ظهورها\\s+بالتصوير(?=[\\s\\S]*الجوي\\s+أو\\s+ما)")],
    name: "مديرية الزراعة / المحافظة",
    where: "حسب نوع المستند",
    how: "ترخيص إقامة أو ما يثبت ظهور المنشأة بالتصوير الجوي أو ما يفيد إقامتها قبل القرار الوزاري 368 لسنة 2017.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B2%D8%A7%D8%B1%D8%B9-%D8%A7%D9%84%D8%AF%D9%88%D8%A7%D8%AC%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): سند ملكية
    match: [new RegExp("^\\s*سند\\s+ملكية(?![\\s\\S]*المركبة)")],
    name: "الشهر العقاري",
    where: "من مكتب الشهر العقاري",
    how: "من مستندات الموافقة الفنية لمشروع ثروة حيوانية: سند ملكية.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D9%85%D9%88%D8%A7%D9%81%D9%82%D8%A9-%D9%81%D9%86%D9%8A%D8%A9-%D9%84%D9%85%D8%B4%D8%B1%D9%88%D8%B9-%D8%AB%D8%B1%D9%88%D8%A9-%D8%AD%D9%8A%D9%88%D8%A7%D9%86%D9%8A%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): رسم هندسي للمشروع المقترح
    match: [new RegExp("^\\s*رسم\\s+هندسي\\s+للمشروع\\s+المقترح")],
    name: "مكتب هندسي / مهندس نقابي",
    where: "من المكتب الهندسي",
    how: "من مستندات الموافقة الفنية: رسم هندسي للمشروع المقترح.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D9%85%D9%88%D8%A7%D9%81%D9%82%D8%A9-%D9%81%D9%86%D9%8A%D8%A9-%D9%84%D9%85%D8%B4%D8%B1%D9%88%D8%B9-%D8%AB%D8%B1%D9%88%D8%A9-%D8%AD%D9%8A%D9%88%D8%A7%D9%86%D9%8A%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): دراسة جدوى للمشروع المقترح طبقا للقرار الوزاري 615 لسنة 2016
    match: [new RegExp("^\\s*دراسة\\s+جدوى\\s+للمشروع\\s+المقترح\\s+طبقا\\s+للقرار\\s+الوزاري(?=[\\s\\S]*615\\s+لسنة\\s+2016)")],
    name: "مكتب استشاري معتمد",
    where: "من المكتب الاستشاري",
    how: "من مستندات الموافقة الفنية: دراسة جدوى للمشروع المقترح طبقًا للقرار الوزاري 615 لسنة 2016.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D9%85%D9%88%D8%A7%D9%81%D9%82%D8%A9-%D9%81%D9%86%D9%8A%D8%A9-%D9%84%D9%85%D8%B4%D8%B1%D9%88%D8%B9-%D8%AB%D8%B1%D9%88%D8%A9-%D8%AD%D9%8A%D9%88%D8%A7%D9%86%D9%8A%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): محضر معاينة
    match: [new RegExp("^\\s*محضر\\s+معاينة")],
    name: "الإدارة الزراعية المختصة",
    where: "من الإدارة الزراعية",
    how: "من مستندات ترخيص مشتل إنتاج شتلات الفراولة: محضر معاينة.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D9%85%D8%B4%D8%AA%D9%84-%D9%84%D8%A5%D9%86%D8%AA%D8%A7%D8%AC-%D8%B4%D8%AA%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D9%81%D8%B1%D8%A7%D9%88%D9%84%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): شهادة تعقيم الأرض
    match: [new RegExp("^\\s*شهادة\\s+تعقيم\\s+الأرض")],
    name: "جهة التعقيم المعتمدة",
    where: "من الجهة المعتمدة",
    how: "من مستندات الترخيص: شهادة تعقيم الأرض.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D9%85%D8%B4%D8%AA%D9%84-%D9%84%D8%A5%D9%86%D8%AA%D8%A7%D8%AC-%D8%B4%D8%AA%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D9%81%D8%B1%D8%A7%D9%88%D9%84%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): شهادة مصدر انتاج الشتلات
    match: [new RegExp("^\\s*شهادة\\s+مصدر\\s+انتاج\\s+الشتلات")],
    name: "مصدر الشتلات المعتمد",
    where: "من مصدر الشتلات",
    how: "من مستندات الترخيص: شهادة مصدر إنتاج الشتلات.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D9%85%D8%B4%D8%AA%D9%84-%D9%84%D8%A5%D9%86%D8%AA%D8%A7%D8%AC-%D8%B4%D8%AA%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D9%81%D8%B1%D8%A7%D9%88%D9%84%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): ترخيص التشغيل المنتهي
    match: [new RegExp("^\\s*ترخيص\\s+التشغيل\\s+المنتهي")],
    name: "وزارة الزراعة — قطاع تنمية الثروة الحيوانية والداجنة",
    where: "مديرية الزراعة",
    how: "من مستندات موافقة الإحلال والتجديد لمشروع الدواجن: ترخيص التشغيل المنتهي.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D9%85%D9%88%D8%A7%D9%81%D9%82%D8%A9-%D8%A5%D8%AD%D9%84%D8%A7%D9%84-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D9%85%D8%B4%D8%B1%D9%88%D8%B9-%D8%A7%D9%84%D8%AF%D9%88%D8%A7%D8%AC%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): مستند الحيازة أو الملكية
    match: [new RegExp("^\\s*مستند\\s+الحيازة\\s+أو\\s+الملكية")],
    name: "الشهر العقاري / مالك المنشأة",
    where: "حسب نوع المستند",
    how: "من مستندات موافقة الإحلال والتجديد: مستند الحيازة أو الملكية.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D9%85%D9%88%D8%A7%D9%81%D9%82%D8%A9-%D8%A5%D8%AD%D9%84%D8%A7%D9%84-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D9%85%D8%B4%D8%B1%D9%88%D8%B9-%D8%A7%D9%84%D8%AF%D9%88%D8%A7%D8%AC%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): إفادة من الجمعية الزراعية الموجود بها المنحل تفيد بأن المواطن لديه منحل
    match: [new RegExp("^\\s*إفادة\\s+من\\s+الجمعية\\s+الزراعية\\s+الموجود\\s+بها\\s+المنحل(?=[\\s\\S]*تفيد\\s+بأن\\s+المواطن)")],
    name: "الجمعية الزراعية الموجود بها المنحل",
    where: "من الجمعية الزراعية",
    how: "إفادة من الجمعية الزراعية الموجود بها المنحل تفيد بأن المواطن لديه منحل.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D9%85%D9%86%D8%A7%D8%AD%D9%84-%D9%88-%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA%D9%87%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): ايصال سداد المصروفات الاداريه اللازمه لطلب استخراج ترخيص التشغيل للمنحل محل الطلب
    match: [new RegExp("^\\s*ايصال\\s+سداد\\s+المصروفات\\s+الاداريه\\s+اللازمه\\s+لطلب\\s+استخراج(?=[\\s\\S]*ترخيص\\s+التشغيل\\s+للمنحل)")],
    name: "وزارة الزراعة — مديرية الزراعة",
    where: "مديرية الزراعة أو أونلاين",
    how: "إيصال سداد المصروفات الإدارية اللازمة لطلب استخراج ترخيص التشغيل للمنحل محل الطلب.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D9%85%D9%86%D8%A7%D8%AD%D9%84-%D9%88-%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA%D9%87%D8%A7",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): مستند الملكية أو الايجار الخاص بمركز تجميع ألبان
    match: [new RegExp("^\\s*مستند\\s+الملكية\\s+أو\\s+الايجار\\s+الخاص\\s+بمركز\\s+تجميع")],
    name: "الشهر العقاري / مالك مركز الألبان",
    where: "حسب نوع المستند",
    how: "مستند الملكية أو الإيجار الخاص بمركز تجميع ألبان.",
    url: "https://digital.gov.eg/categories/terms/%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D8%AA%D8%B4%D8%BA%D9%8A%D9%84-%D9%85%D8%B1%D8%A7%D9%83%D8%B2-%D8%A5%D9%86%D8%AA%D8%A7%D8%AC-%D8%A7%D9%84%D8%A3%D9%84%D8%A8%D8%A7%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): رسم كروكي + محضر معاينه
    match: [new RegExp("^\\s*رسم\\s+كروكي\\s+\\+\\s+محضر\\s+معاينه")],
    name: "الإدارة الزراعية المختصة",
    where: "من الإدارة الزراعية",
    how: "من إجراءات ترخيص مشتل إنتاج شتلات الخضر: رسم كروكي + محضر معاينة.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D9%85%D8%B4%D8%AA%D9%84-%D9%84%D8%A5%D9%86%D8%AA%D8%A7%D8%AC-%D8%B4%D8%AA%D9%84%D8%A7%D8%AA-%D8%A7%D9%84%D8%AE%D8%B6%D8%B1",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): اقرار يفيد بتحويل الري الحديث بدلا من الري التقليدي
    match: [new RegExp("^\\s*اقرار\\s+يفيد\\s+بتحويل\\s+الري\\s+الحديث\\s+بدلا\\s+من(?=[\\s\\S]*الري\\s+التقليدي)")],
    name: "الإدارة الزراعية المختصة",
    where: "من الإدارة الزراعية",
    how: "من مستندات ترخيص إنشاء حديقة فاكهة للاستهلاك الشخصي: إقرار يفيد تحويل الري الحديث بدلًا من الري التقليدي.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%AE%D9%8A%D8%B5-%D8%A7%D9%86%D8%B4%D8%A7%D8%A1-%D8%AD%D8%AF%D9%8A%D9%82%D8%A9-%D9%81%D8%A7%D9%83%D9%87%D8%A9-%D8%A7%D8%B3%D8%AA%D9%87%D9%84%D8%A7%D9%83-%D8%B4%D8%AE%D8%B5%D9%89",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): مؤهلات الأبناء
    match: [new RegExp("^\\s*مؤهلات\\s+الأبناء")],
    name: "المدرسة / الجهة التعليمية",
    where: "من الجهة التعليمية",
    how: "من مستندات استمارة تحديث بيانات المواطن على مصر الرقمية: مؤهلات الأبناء.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D8%AD%D8%AF%D9%8A%D8%AB-%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): مؤهلات المقيمين
    match: [new RegExp("^\\s*مؤهلات\\s+المقيمين")],
    name: "المدرسة / الجهة التعليمية",
    where: "من الجهة التعليمية",
    how: "من مستندات الاستمارة: مؤهلات المقيمين بخلاف الأبناء والزوجات.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D8%AD%D8%AF%D9%8A%D8%AB-%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): المؤهل الدراسي لرب الأسرة
    match: [new RegExp("^\\s*المؤهل\\s+الدراسي\\s+لرب\\s+الأسرة")],
    name: "المدرسة / الجهة التعليمية",
    where: "من الجهة التعليمية",
    how: "من مستندات الاستمارة: المؤهل الدراسي لرب الأسرة.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D8%AD%D8%AF%D9%8A%D8%AB-%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): إعلان الوراثة لمن امتد إليه العقد
    match: [new RegExp("^\\s*إعلان\\s+الوراثة\\s+لمن\\s+امتد\\s+إليه\\s+العقد")],
    name: "المحكمة / الشهر العقاري",
    where: "حسب المستند",
    how: "من مستندات السكن البديل (المرحلة اللاحقة): إعلان الوراثة لمن امتد إليه العقد.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B3%D9%83%D9%86-%D8%A7%D9%84%D8%A8%D8%AF%D9%8A%D9%84",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): بطاقات الرقم القومي للمتقدم وزوجه وأبنائه والمقيمين
    match: [new RegExp("^\\s*بطاقات\\s+الرقم\\s+القومي\\s+للمتقدم\\s+وزوجه\\s+وأبنائه\\s+والمقيمين")],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "من السجل المدني",
    how: "من مستندات السكن البديل: بطاقة الرقم القومي للمستأجر الأصلي، وبطاقات الرقم القومي للمتقدم وزوجه وأبنائه والمقيمين.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B3%D9%83%D9%86-%D8%A7%D9%84%D8%A8%D8%AF%D9%8A%D9%84",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): عقد الإيجار القديم مثبت التاريخ أو موثق وفقا لأحكام القانون
    match: [new RegExp("^\\s*عقد\\s+الإيجار\\s+القديم\\s+مثبت\\s+التاريخ\\s+أو\\s+موثق(?=[\\s\\S]*وفقا\\s+لأحكام\\s+القانون)")],
    name: "الشهر العقاري / المؤجر",
    where: "حسب المستند",
    how: "من مستندات السكن البديل: عقد الإيجار القديم مثبت التاريخ أو موثق وفقًا لأحكام القانون.",
    url: "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D9%85%D8%A7%D8%B1%D8%A9-%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%B9%D9%84%D9%89-%D8%A7%D9%84%D8%B3%D9%83%D9%86-%D8%A7%D9%84%D8%A8%D8%AF%D9%8A%D9%84",
    readAt: "2026-12-19",
  },
  {
    // batch 4 (19 Dec 2026): الهوية الشخصية
    match: [new RegExp("^\\s*الهوية\\s+الشخصية")],
    name: "مصلحة الأحوال المدنية — وزارة الداخلية",
    where: "من السجل المدني",
    how: "من المستندات المطلوبة لطلب تراخيص المحال العامة على مصر الرقمية: الهوية الشخصية.",
    url: "https://digital.gov.eg/categories/terms/%D8%B7%D9%84%D8%A8-%D8%AA%D8%B1%D8%A7%D8%AE%D9%8A%D8%B5-%D8%A7%D9%84%D9%85%D8%AD%D8%A7%D9%84-%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D8%A9",
    readAt: "2026-12-19",
  },
  {
    // ترخيص بمزاولة الحرفة لإحدى الحرف الواردة بجدول المهن
    match: [/^\s*ترخيص بمزاولة الحرفة/],
    name: "وزارة القوى العاملة — مكاتب التشغيل ومديرية القوى العاملة",
    where: "مكاتب تشغيل العمل وديوان عام مديرية القوى العاملة في محافظة السكن",
    how: "طلب باسم مدير مكتب التشغيل المختص، ومعه صورة بطاقة تحقيق الشخصية (الأصل للإطلاع)، وإثبات الإقامة بدائرة المكتب لو العنوان مختلف، وحوالة بريدية بالرسوم، وصورة شهادة التأهيل المهني لذوي الاحتياجات الخاصة، وما يثبت أنه من أبناء الشهداء لهذه الفئة، وصورتان شخصيتان، وصورة المؤهل أو شهادة محو الأمية. ويتم الاختبار العملي والنظري خلال أسبوع من تقديم الطلب.",
    fee: "٤٠ جنيهًا بحوالة بريدية لأول مرة وعند التجديد؛ ومجانًا لأبناء الشهداء وذوي الاحتياجات الخاصة والأقزام",
    url: "https://www.labour.gov.eg/ar/%D8%A7%D9%84%D8%AE%D8%AF%D9%85%D8%A7%D8%AA/%D8%AE%D8%AF%D9%85%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D8%B7%D9%86%D9%8A%D9%86/%D8%A7%D9%84%D8%AA%D8%AF%D8%B1%D9%8A%D8%A8-%D8%A7%D9%84%D9%85%D9%87%D9%86%D9%8A/",
    readAt: "2026-12-20",
  },

]

// Papers someone looked for on the authority's own pages and did not find published (19 Dec 2026, traffic and
// utilities sector batch). Kept with the date and the reason so the page can say the search happened instead of
// leaving the reader to wonder whether anyone tried. Nothing here is ever shown as an issuer.
export const PAPER_LOOKED = [
  {
    match: ['النماذج المدرجة: الفحص البيئي'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى» — مفيش بند للنماذج (251 / 253 / 101 مرور)',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    match: ['شرط عدم سريان ترخيص المركبة'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«تكون رسوم رخص القيادة وتجديدها كالآتى»',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    match: ['إفادة قسم المرور المصدر'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى» — مفيش بند للإفادات',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيهوش رسم على الإفادة.',
  },
  // ملاحظة عرض: رسم «بدل تالف» موجود فعلًا في جدول المرور (200 مليم قيادة / 400 مليم تسيير) — الشاشة لازم تفرّق بين
  // المستند (تقديم الرخصة التالفة) ورسم البدل نفسه، وإلا القارئ يفهم إن البدل مجاني.
  // روابط المنيا على http: نفس الهوست على https بيرجع timeout (اتجرب 19 ديسمبر)، ومتتحولش لزرار للمستخدم (mixed content في PWA).
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['شهادة براءة الذمة'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«تكون رسوم رخص القيادة وتجديدها كالآتى»',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['الرخصة التالفة'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى»: رسم فاقد أو تالف لرخصة تسيير أية مركبة 400 مليم، ولرخصة القيادة 200 مليم',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['الرخصة السابقة'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«تكون رسوم رخص القيادة وتجديدها كالآتى»',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['طلب على النموذج المعد لذلك'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم رخص قيادة مركبات النقل السريع» و«رسوم اخرى» بس — مفيش بند لنماذج الطلبات',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['فقد اللوحات المعدنية'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسم سنوى مقابل إستعمال اللوحتين المعدنيتين للمركبة» — مفيش رسم على الإبلاغ أو البدل',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['النماذج المدرجة: الفحص البيئي'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى» — مفيش بند للنماذج (251 / 253 / 101 مرور)',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['طلب استخراج شهادة بيانات'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى» — مفيش بند لشهادة بيانات مركبة',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['شرط عدم سريان ترخيص المركبة'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«تكون رسوم رخص القيادة وتجديدها كالآتى»',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['إفادة قسم المرور المصدر'],
    checkedAt: '2026-12-19',
    url: 'https://traffic.moi.gov.eg/Arabic/OurServices/InfoServices/TrafficLaw/Pages/Fees-tax-table.aspx',
    evidence: '«رسوم اخرى» — مفيش بند للإفادات',
    reason: 'الجدول بيغطي رخص القيادة والتسيير واللوحات والضرائب، ومفيش فيه رسم على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['أصل ترخيص التشغيل المنتهي في حالة التجديد'],
    checkedAt: '2026-12-19',
    url: 'http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=195',
    evidence: '«اصل الترخيص بتشغيل المشروع فى حالة التجديد» — ورسم الخدمة 153.10 ج م',
    reason: 'الرسم على الخدمة نفسها، ومفيش رسم منشور على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['ترخيص التشغيل المنتهي .'],
    checkedAt: '2026-12-19',
    url: 'http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=195',
    evidence: '«اصل الترخيص بتشغيل المشروع فى حالة التجديد» — ورسم الخدمة 153.10 ج م',
    reason: 'الرسم على الخدمة نفسها، ومفيش رسم منشور على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['مستند الملكية أو الايجار الخاص بالمنشأة'],
    checkedAt: '2026-12-19',
    url: 'http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=195',
    evidence: '«صورة من مستند الملكية أو عقد الإيجار الموثق بالشهر العقارى» — ورسم الخدمة 153.10 ج م',
    reason: 'الرسم على الخدمة نفسها، ومفيش رسم منشور على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['ترخيص إقامة أو ما يثبت ظهورها بالتصوير الجوي أو محضر مخالفة'],
    checkedAt: '2026-12-19',
    url: 'http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=195',
    evidence: '«صورة الترخيص بإقامة المشروع ... أو ما يثبت انه مقام قبل العمل بالقانون رقم 116 لسنة 1983» — ورسم الخدمة 153.10 ج م',
    reason: 'الرسم على الخدمة نفسها، ومفيش رسم منشور على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['ترخيص إقامة أو ما يثبت ظهورها بالتصوير الجوي أو ما يفيد إقامتها'],
    checkedAt: '2026-12-19',
    url: 'http://www.minia.gov.eg/New_Services/Lists/List/DispForm.aspx?ID=195',
    evidence: '«صورة الترخيص بإقامة المشروع ... أو ما يثبت انه مقام قبل العمل بالقانون رقم 116 لسنة 1983» — ورسم الخدمة 153.10 ج م',
    reason: 'الرسم على الخدمة نفسها، ومفيش رسم منشور على المستند ده.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['محضر اجتماع جماعة الشركاء المتضمن موافقة الشركاء'],
    checkedAt: '2026-12-19',
    url: 'https://www.investinegypt.gov.eg/PublishingImages/Lists/We%20Can%20Help/AllItems/%D8%AF%D9%84%D9%8A%D9%84%20%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA%20%D9%88%D8%B1%D8%B3%D9%88%D9%85%20%D9%88%D8%A7%D8%AC%D8%B1%D8%A7%D8%A1%D8%A7%D8%AA%20%20%D8%A7%D9%84%D8%AA%D8%A7%D8%B3%D9%8A%D8%B3.pdf',
    evidence: 'ص٤–٦ قوائم المستندات · ص٧ جدول رسوم شركات الأموال · ص١١ جدول رسوم شركات الأشخاص — مفيش رسم على المحاضر',
    reason: 'الجهة بتنشر جداول رسومها، والمحضر مش مسعّر في أي منها.',
  },
  {
    // ورقة من غير رسم منشور: الحكم مبني على قائمة الرسوم المقروءة نفسها
    match: ['قرار رئيس الهيئة بالتقسيم'],
    checkedAt: '2026-12-19',
    url: 'https://www.investinegypt.gov.eg/PublishingImages/Lists/We%20Can%20Help/AllItems/%D8%AF%D9%84%D9%8A%D9%84%20%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA%20%D9%88%D8%B1%D8%B3%D9%88%D9%85%20%D9%88%D8%A7%D8%AC%D8%B1%D8%A7%D8%A1%D8%A7%D8%AA%20%20%D8%A7%D9%84%D8%AA%D8%A7%D8%B3%D9%8A%D8%B3.pdf',
    evidence: 'ص٤–٦ قوائم المستندات · ص٧ وص١١ جداول الرسوم — مفيش رسم على قرار رئيس الهيئة',
    reason: 'الجهة بتنشر جداول رسومها، والقرار مش مسعّر في أي منها.',
  },
  { match: ['شهادة الفحص الفني', 'نتيجة الفحص'], checkedAt: '2026-12-19', reason: 'الفحص مذكور جوه شروط تجديد الرخصة، ومفيش صفحة بتنشر الشهادة نفسها.' },
  { match: ['لوحات معدنية'], checkedAt: '2026-12-19', reason: 'اللوحات بتتصرف مع الترخيص، ومفيش صفحة بتنشر إجراء البدل لوحده.' },
  { match: ['اشتراك غاز', 'عقد غاز', 'غاز طبيعي'], checkedAt: '2026-12-19', reason: 'موقع الشركة الرسمي مفيهوش صفحة بتنشر مستند الاشتراك أو شروطه.' },
  { match: ['فاتورة غاز', 'إيصال غاز'], checkedAt: '2026-12-19', reason: 'موقع الشركة الرسمي مفيهوش صفحة بتنشر الفاتورة كمستند أو إجراء استخراجها.' },
  { match: ['تغيير المشترك', 'نقل ملكية عداد'], checkedAt: '2026-12-19', reason: 'صفحة الخدمات على منصة الكهرباء الرسمية بتُبنى بـJavaScript ومقدرناش نقرا منها قائمة منشورة، ومفيش صفحة تانية اتأكدنا منها.' },
  {
    // مستندات حذف فرد بسبب الوفاة أو سبب آخر تختلف بالحالة والقناة؛ القائمة الحالية غير متحققة هنا
    match: [/^\s*مستندات\s+حذف\s+فرد\s+بسبب\s+الوفاة\s+أو\s+سبب(?=[\s\S]*آخر\s+تختلف\s+بالحالة)/],
    checkedAt: "2026-12-19",
    reason: "خدمات التموين المنشورة على مصر الرقمية هي: بدل تالف/فاقد، نقل بين المحافظات، ضم أفراد، فصل نفسي، تفعيل، استمارة تحديث بيانات؛ مفيش خدمة حذف فرد من البطاقة، وموقع الوزارة ينشر دورة البطاقة الجديدة والبدل فقط، فمفيش قائمة مستندات منشورة لحذف فرد بسبب الوفاة أو غيره.",
  },
  {
    // قائمة الحضور وشرط محضر الفقد غير متحققين؛ لا نعمم قائمة الأونلاين أو نفرض المحضر على كل قناة
    match: [/^\s*قائمة\s+الحضور\s+وشرط\s+محضر\s+الفقد\s+غير\s+متحققين؛(?=[\s\S]*لا\s+نعمم\s+قائمة)/],
    checkedAt: "2026-12-19",
    reason: "مصر الرقمية: قسم المستندات «لا يوجد»؛ وموقع الوزارة يذكر الإبلاغ على 19765 أو مركز الخدمة عند الفقد أو السرقة، ومفيش قائمة مستندات حضور أو شرط محضر فقد منشور.",
  },
  {
    // قائمة الرخصة المنتهية من فترة وإجراءاتها الحالية غير متحققة؛ لا نفترض نفس أوراق التجديد العادي
    match: [/^\s*قائمة\s+الرخصة\s+المنتهية\s+من\s+فترة\s+وإجراءاتها\s+الحالية(?=[\s\S]*غير\s+متحققة؛\s+لا)/],
    checkedAt: "2026-12-19",
    reason: "صفحة وزارة العمل وصفحات المرور الرسمية بتنشر شروط التجديد العادي وبدل الرخصة، ومفيش صفحة خدمة رسمية منشورة للرخصة المنتهية من فترة وإجراءاتها.",
  },
  {
    // قائمة مستندات تجديد الرخصة المهنية الحالية غير متحققة؛ قائمة إصدار المهنية لا تؤكد أوراق التجديد
    match: [/^\s*قائمة\s+مستندات\s+تجديد\s+الرخصة\s+المهنية\s+الحالية\s+غير(?=[\s\S]*متحققة؛\s+قائمة\s+إصدار)/],
    checkedAt: "2026-12-19",
    reason: "صفحات المرور الرسمية بتنشر رخصة القيادة الخاصة ومستنداتها وبدلها، ومفيش صفحة منشورة لمستندات تجديد الرخصة المهنية.",
  },
  {
    // المرفقات بتتحدد حسب الخدمة وموقف الطلب على موقع الجهة؛ لم نتحقق من قائمة موحدة لكل أنواع الشهادات
    match: [/^\s*المرفقات\s+بتتحدد\s+حسب\s+الخدمة\s+وموقف\s+الطلب\s+على(?=[\s\S]*موقع\s+الجهة؛\s+لم)/],
    checkedAt: "2026-12-19",
    reason: "صفحة إدارة التجنيد والتعبئة بتنشر الشهادات اللي بتطلعها بالاسم (إعفاء نهائي، إعفاء مؤقت، تحت الطلب، لم يصبه الدور، بالأستثناء) والنماذج، و«الموقف من التجنيد» مش واحدة منها، ومستندات كل شهادة مش منشورة على الصفحة. وصفحة وزارة العمل بتنشر «الموقف من التجنيد (الأصل للاطلاع)» كمستند مطلوب منها مش كمستند بيتطلع.",
    url: "https://tagned.mod.gov.eg/392cetificate.aspx",
  },
  {
    // اسأل الجهة الأجنبية أو السفارة عن نوع الصحيفة واللغة والتصديقات المطلوبة؛ لم نتحقق من قائمة موحدة
    match: [/^\s*اسأل\s+الجهة\s+الأجنبية\s+أو\s+السفارة\s+عن\s+نوع(?=[\s\S]*الصحيفة\s+واللغة\s+والتصديقات)/],
    checkedAt: "2026-12-19",
    reason: "صفحة صحيفة الحالة الجنائية المميكنة على مصر الرقمية بتنشر شروط الإصدار والاستلام داخل مصر فقط (بطاقة الرقم القومي والبصمات والاستلام من البريد)، ومفيش صفحة رسمية بتنشر نوع الصحيفة واللغة والتصديقات المطلوبة للجهات الأجنبية.",
  },
  {
    // الجواز الحالي والمستند الدال على التغيير: راجع الجهة في المطلوب والمطابقة، فالقائمة الخاصة غير متحققة
    match: [/^\s*الجواز\s+الحالي\s+والمستند\s+الدال\s+على\s+التغيير:\s+راجع(?=[\s\S]*الجهة\s+في\s+المطلوب)/],
    checkedAt: "2026-12-19",
    reason: "صفحة جواز السفر بمركز خدمات مصر بتنشر «جواز سفر سابق إن وجد» ضمن أوراق التجديد، ومفيش قائمة منشورة لتغيير البيانات أو المستند الدال على التغيير.",
  },
  {
    // قائمة مستندات التصحيح الحالية غير متحققة؛ حدد البيان الخطأ وما يثبت صحته وراجع الجهة فيما تقبله لحالتك
    match: [/^\s*قائمة\s+مستندات\s+التصحيح\s+الحالية\s+غير\s+متحققة؛\s+حدد(?=[\s\S]*البيان\s+الخطأ\s+وما)/],
    checkedAt: "2026-12-19",
    reason: "قطاع الأحوال المدنية بينشر إن تصحيح البيانات بيحتاج «المستندات الدالة على التغيير» من غير قائمة محددة، والأسئلة الشائعة بتقول الخدمة مش أونلاين وبتتطلب تقديم مستندات للسجل المدني؛ فمفيش قائمة مستندات تصحيح منشورة.",
    url: "https://cso.moi.gov.eg/questions",
  },
  {
    // تحدد اللياقة بمعرفة القومسيون الطبي المختص، مع تحديد الموقف التجنيدي وشهادة تعليم أو محو أمية وصحيفة حالة جنائية
    match: [/^\s*تحدد\s+اللياقة\s+بمعرفة\s+القومسيون\s+الطبي\s+المختص،\s+مع(?=[\s\S]*تحديد\s+الموقف\s+التجنيدي)/],
    checkedAt: "2026-12-19",
    reason: "القومسيون الطبي منشور في صفحة رخصة القيادة لذوي الاحتياجات الخاصة فقط؛ وصفحة الرخصة الخاصة (الإسكندرية) بتنشر شهادتين طبيتين (باطني وعيون) وشهادة تعليم أو محو أمية، ومفيش صفحة رسمية منشورة بتجمع القومسيون الطبي + الموقف التجنيدي + صحيفة حالة جنائية كشروط للرخصة الخاصة.",
  },
  {
    // قائمة مستندات التبليغ عن واقعة الوفاة وتصريح الدفن الحالية غير متحققة هنا؛ راجع مكتب الصحة أو الجهة الصحية المختصة
    match: [/^\s*قائمة\s+مستندات\s+التبليغ\s+عن\s+واقعة\s+الوفاة\s+وتصريح(?=[\s\S]*الدفن\s+الحالية\s+غير)/],
    checkedAt: "2026-12-19",
    reason: "قطاع الأحوال المدنية ينشر إجراء التبليغ عن الوفاة (مكتب الصحة في الجهة اللي حدثت فيها الوفاة خلال 24 ساعة، بنموذج مجاني من نسختين) لكن مفيش قائمة مستندات منشورة ولا متطلبات منشورة لتصريح الدفن.",
    url: "https://cso.moi.gov.eg/about",
  },
  {
    // لتوثيق أو تسجيل واقعة طلاق جديدة: المستندات والجهة والإجراء الحالي غير متحققين هنا؛ قائمة استخراج النسخة لا تنطبق عليها
    match: [/^\s*لتوثيق\s+أو\s+تسجيل\s+واقعة\s+طلاق\s+جديدة:\s+المستندات(?=[\s\S]*والجهة\s+والإجراء\s+الحالي)/],
    checkedAt: "2026-12-19",
    reason: "مفيش صفحة خدمة رسمية منشورة لتوثيق أو تسجيل واقعة طلاق جديدة ومستنداتها؛ مصر الرقمية بتنشر استخراج نسخة/مستخرج وثيقة الطلاق بس، ومركز خدمات مصر بينشر إصدار وثيقة طلاق مميكنة بمستند «بطاقة المواطن».",
  },
  {
    // موافقة جهة العمل للحكومة أو القطاع العام؛ وإثبات عضوية نقابة عمالية والاشتراك بالتأمينات الاجتماعية، بحسب القائمة المنشورة
    match: [/^\s*موافقة\s+جهة\s+العمل\s+للحكومة\s+أو\s+القطاع\s+العام؛(?=[\s\S]*وإثبات\s+عضوية\s+نقابة)/],
    checkedAt: "2026-12-19",
    reason: "الشروط دي منشورة في مستندات بطاقة الرقم القومي على موقع قطاع الأحوال المدنية (اعتماد الاستمارة من جهة العمل للوظائف الحكومية، واعتماد المهنة من النقابة المختصة، وخطاب التأمينات للعاملين بالإدارة الخاص)، ومش منشورة كشرط لرخصة القيادة الخاصة في أي صفحة مرور رسمية. الورقة دي أصلها من مستندات استمارة بطاقة الرقم القومي (أول مرة) على موقع قطاع الأحوال المدنية، فلازم تتحوّل لخدمة id-card (بطاقة الرقم القومي).",
    url: "https://cso.moi.gov.eg/about",
  },
  {
    // قائمة مستندات التسجيل المتأخر الحالية غير متحققة؛ تتوقف على مدة التأخير والواقعة والجهة المختصة، فلا نعتمد قائمة الأب والزواج القديمة
    match: [/^\s*قائمة\s+مستندات\s+التسجيل\s+المتأخر\s+الحالية\s+غير\s+متحققة؛(?=[\s\S]*تتوقف\s+على\s+مدة)/],
    checkedAt: "2026-12-19",
    reason: "قطاع الأحوال المدنية بيدرج خدمة «فحص طلب قيد ساقط الميلاد ومتابعة استيفاء الأوراق» لكن من غير قائمة مستندات منشورة، ومصر الرقمية بتنشر الأول المميكن والنسخة بس.",
  },
  {
    // قائمة مستندات توثيق واقعة زواج جديدة الحالية غير متحققة؛ تختلف الجهة والشروط بحسب حالة الطرفين، ولا نعتمد قائمة المأذون والشهود والولي القديمة كقائمة للجميع
    match: [/^\s*قائمة\s+مستندات\s+توثيق\s+واقعة\s+زواج\s+جديدة\s+الحالية(?=[\s\S]*غير\s+متحققة؛\s+تختلف)/],
    checkedAt: "2026-12-19",
    reason: "مفيش صفحة خدمة رسمية منشورة لتوثيق واقعة زواج جديدة ومستنداتها؛ مصر الرقمية بتنشر استخراج القسيمة المميكنة المطبوعة سابقًا بس، ومركز خدمات مصر بينشر إصدار وثيقة زواج مميكنة بمستند «بطاقة المواطن».",
  },
  {
    // المواطن مصري الجنسية وبطاقة الرقم القومي سارية، والتسجيل شخصي.
    match: [/^\s*المواطن\s+مصري\s+الجنسية\s+وبطاقة\s+الرقم\s+القومي/],
    checkedAt: "2026-12-19",
    reason: "الخدمة منشورة على مصر الرقمية (إعلان رسمي على بوابة هيئة الاستعلامات 10-12-2026: شهادة قياس مستوى المهارة وكارت مزاولة الحرفة وتغيير المهنة)، لكن الصفحة نفسها بتُبنى بـJavaScript ومقدرتش أقرا منها قائمة المستندات النهاردة، وصفحة الوزارة مش ناشرة القائمة. متسجلش هنا أي مستند من خبر صحفي.",
  },
  {
    // صورتان شخصيتان حديثتان.
    match: [/^\s*صورتان\s+شخصيتان\s+حديثتان\./],
    checkedAt: "2026-12-19",
    reason: "قائمة المستندات المنشورة للخدمة مش مقروءة: صفحة مصر الرقمية بتُبنى بـJavaScript، وإعلان الوزارة بيوصف الخدمة من غير قائمة مستندات. الصور الشخصية نفسها مش مستند بيتصدر، لكن مش هنحوّلها لقاعدة من غير نص منشور.",
  },
  {
    // ما يثبت أن طالب الشهادة من أبناء الشهداء (لهذه الفئة).
    match: [/^\s*ما\s+يثبت\s+أن\s+طالب\s+الشهادة\s+من/],
    checkedAt: "2026-12-19",
    reason: "الخدمة منشورة على مصر الرقمية (إعلان رسمي على بوابة هيئة الاستعلامات 10-12-2026: شهادة قياس مستوى المهارة وكارت مزاولة الحرفة وتغيير المهنة)، لكن الصفحة نفسها بتُبنى بـJavaScript ومقدرتش أقرا منها قائمة المستندات النهاردة، وصفحة الوزارة مش ناشرة القائمة. متسجلش هنا أي مستند من خبر صحفي.",
  },
  {
    // المواطن مصري الجنسية وبطاقة الرقم القومي سارية، والتسجيل شخصي.
    match: [/^\s*المواطن\s+مصري\s+الجنسية\s+وبطاقة\s+الرقم\s+القومي/],
    checkedAt: "2026-12-19",
    reason: "الخدمة منشورة على مصر الرقمية (إعلان رسمي على بوابة هيئة الاستعلامات 10-12-2026: شهادة قياس مستوى المهارة وكارت مزاولة الحرفة وتغيير المهنة)، لكن الصفحة نفسها بتُبنى بـJavaScript ومقدرتش أقرا منها قائمة المستندات النهاردة، وصفحة الوزارة مش ناشرة القائمة. متسجلش هنا أي مستند من خبر صحفي.",
  },
  {
    // المواطن مصري الجنسية وبطاقة الرقم القومي سارية، والتسجيل شخصي.
    match: [/^\s*المواطن\s+مصري\s+الجنسية\s+وبطاقة\s+الرقم\s+القومي/],
    checkedAt: "2026-12-19",
    reason: "الخدمة منشورة على مصر الرقمية (إعلان رسمي على بوابة هيئة الاستعلامات 10-12-2026: شهادة قياس مستوى المهارة وكارت مزاولة الحرفة وتغيير المهنة)، لكن الصفحة نفسها بتُبنى بـJavaScript ومقدرتش أقرا منها قائمة المستندات النهاردة، وصفحة الوزارة مش ناشرة القائمة. متسجلش هنا أي مستند من خبر صحفي.",
  },
  {
    // شروط الصفحة المنشورة: المستخدم طرف أول في التوكيل، وبطاقات كل الأطراف سارية، والطرف الثاني محامون أو أقارب حتى الدرجة الثالثة. هذه صيغة توكيل ولا تتسق مع شهادة تصرفات، فلا نعتمدها شرطًا مؤكدًا.
    match: [/^\s*شروط\s+الصفحة\s+المنشورة:\s+المستخدم\s+طرف\s+أول/],
    checkedAt: "2026-12-19",
    reason: "صفحة مصر الرقمية لشهادة التصرفات العقارية بتُبنى بـJavaScript ومقدرتش أقرا منها شروط أو مستندات النهاردة، ومفيش صفحة رسمية تانية بتنشر القائمة. الشروط اللي في السطر مأخوذة من الصفحة نفسها قبل كده، ومش هنوسّعها من غير قراءة جديدة.",
  },
  {
    // للطلب الكودي في الأسئلة المنشورة: بيانات الطلب وصورة بطاقة الرقم القومي
    match: [/^\s*للطلب\s+الكودي\s+في\s+الأسئلة\s+المنشورة:\s+بيانات\s+الطلب(?=[\s\S]*وصورة\s+بطاقة\s+الرقم)/],
    checkedAt: "2026-12-19",
    reason: "صفحة خدمة العداد الكودي على منصة الكهرباء الرسمية (eservices.eehc.gov.eg) مش بتفتح من غير تسجيل دخول وبترجع للصفحة الرئيسية؛ اللي منشور هو الأسئلة الشائعة على الصفحة الرئيسية (استكمال البيانات وإرفاق صورة بطاقة الرقم القومي)، وصفحة «المستندات المطلوبة» على موقع الشركة القابضة بتخص توصيل التغذية للمنشآت ومفيهاش العداد الكودي.",
  },
  {
    // للتقسيط وفق الدليل: بطاقة شخصية أو جواز سفر ساري، وبيانات الحساب، وصورة التوكيل عند التقديم بواسطة وكيل
    match: [/^\s*للتقسيط\s+وفق\s+الدليل:\s+بطاقة\s+شخصية\s+أو\s+جواز(?=[\s\S]*سفر\s+ساري،\s+وبيانات)/],
    checkedAt: "2026-12-19",
    reason: "دليل خدمات الكهرباء المنشور على منصة الشركة القابضة ملف PDF للتحميل (services-guide.pdf)، ومفيش صفحة خدمة منشورة لمستندات تقسيط مديونية الفاتورة.",
  },
  {
    // الكتالوج المنشور لخدمات الشركة القابضة لكهرباء مصر مش بينشر نموذج شكوى الفاتورة ولا حقوله ولا شرط تجميع ثلاث فواتير في ملف واحد، فاللي النموذج بيطلبه مش منشور على صفحة رسمية
    match: [/^\s*الكتالوج\s+المنشور\s+لخدمات\s+الشركة\s+القابضة\s+لكهرباء\s+مصر(?=[\s\S]*مش\s+بينشر\s+نموذج)/],
    checkedAt: "2026-12-19",
    reason: "كتالوج خدمات الشركة القابضة لكهرباء مصر مش بينشر نموذج شكوى الفاتورة ولا حقوله ولا شرط تجميع فواتير؛ وصفحة «المستندات المطلوبة» على الموقع بتخص توصيل التغذية فقط.",
  },
  {
    // شهادة الوفاء بالغرامات المحكوم بها في المخالفات
    match: [/^\s*شهادة الوفاء بالغرامات/],
    checkedAt: "2026-12-20",
    reason: "المنشور على مركز خدمات مصر شهادة براءة الذمة من المخالفات المرورية (node/92)، ودي شهادة تانية غير إثبات سداد الغرامات المحكوم بها. مفيش صفحة رسمية بتنشر إمتى تطلبها ومستنداتها، فمش هنستعير صفحة شهادة تانية.",
    url: "https://www.khadamatmisr.gov.eg/node/92",
  },
  {
    // شهادة صحية سارية أو إيصال الاستلام
    match: [/^\s*شهادة صحية سارية/],
    checkedAt: "2026-12-20",
    reason: "بحثنا في صفحات وزارة الصحة ومديريات الشئون الصحية: الشهادة الصحية للعاملين في تداول الأغذية معروفة إجراءً، لكن مفيش صفحة خدمة رسمية بتنشر المستندات والرسوم النهاردة؛ اللي لقيناه أخبار مش صفحات جهة.",
  },

]

// The published fee rows for a service, in its own channels, or null when the service is not in the table at all.
// A service the authority prices nowhere is in the table with no rows, which is a different answer from a service
// nobody priced yet, and the page says the first one.
export function paperFeeRows(serviceId) {
  const entry = PAPER_FEES[serviceId]
  if (!entry) return null
  return entry.rows.map((row) => ({ label: `${row.channel} — ${row.label}`, price: row.price }))
}

export function paperLooked(text) {
  const line = String(text || '')
  if (!line) return null
  return PAPER_LOOKED.find((row) => row.match.some((keyword) => (keyword instanceof RegExp ? keyword.test(line) : line.includes(keyword)))) || null
}

// The authority for a paper, when one is recorded. Matched on the paper's own wording, like the issuer table.
export function paperAuthority(text) {
  const line = String(text || '')
  if (!line) return null
  return PAPER_AUTHORITIES.find((row) => row.match.some((keyword) => (keyword instanceof RegExp ? keyword.test(line) : line.includes(keyword)))) || null
}

// What the page can say, and what it has to admit it does not have. The three gaps are separate on purpose: an
// issuing record can publish its office and its papers and still publish no fee, and a page that collapsed the
// three into one sentence would hide the part it does know.
export function paperFacts(issuer, authority = null) {
  const where = issuer ? String(issuer.office || '').trim() : String((authority && (authority.where || authority.name)) || '').trim()
  const online = issuer ? String(issuer.online || '').trim() : String((authority && authority.how) || '').trim()
  const steps = issuer ? stepsFor(issuer, null) : []
  // The authority pages that print a price print it for one channel (civil registry counter, or the online
  // portal), so the row keeps the channel in its own words and the page never moves a figure from one to the other.
  const published = issuer ? paperFeeRows(issuer.id) : null
  const fees = issuer
    ? (published !== null ? published : feeRowsForReader(issuer.fees || []))
    : (authority && String(authority.fee || '').trim() ? [{ label: 'الرسوم على صفحة الجهة', price: String(authority.fee).trim() }] : [])
  return {
    where,
    online,
    steps,
    fees,
    gapWhere: !where,
    gapHow: !online && steps.length === 0,
    gapFee: fees.length === 0,
  }
}

// Said when the catalogue holds no issuing record for the paper. The wording stays inside what is known: the
// app has no published source for this paper, and the authority that asks for it is where the reader should look.
// What a row that is not an issued document says instead of a source it does not have. Each kind is a different
// fact and each gets its own sentence: a photocopy is not a document, a form is not issued by an authority, a field
// is not a paper, and a note is not something to bring.
export const PAPER_COPY_LINE = 'الورقة دي صورة من مستند معاك؛ صوّر الأصل اللي في إيدك.'
export const PAPER_SELF_LINE = 'الورقة دي بتتجهز منك (صور أو استمارة)، مفيش جهة بتصدرها.'
export const PAPER_DATA_LINE = 'ده مش ورق بيتقدم، دي بيانات بتتكتب في الطلب نفسه.'
export const PAPER_NOTE_LINE = 'السطر ده ملاحظة على الخدمة، مش ورقة مطلوبة منك.'
export const PAPER_ORIGINAL_LINE = 'الأصل بيتطلع من: '

// Said when someone did look: the search happened, on the date, and the authority publishes nothing. It is a
// different statement from «no published source» — one admits nobody looked, the other reports a search.
export const PAPER_LOOKED_LINE = 'دوّرنا على الجهة اللي بتصدر الورقة دي في {date}، ومفيش صفحة رسمية بتنشرها: {reason}'

// A verdict is a claim about an authority, so it travels with the page it was read on and the line it read there
// (Main, 19 Dec). A row that records neither prints the sentence above exactly as it always read: the two clauses
// below appear only when the row holds the page, so no row can claim a search it did not write down.
export const PAPER_LOOKED_SOURCE_LINE = 'الصفحة اللي راجعناها: {url}'
export const PAPER_LOOKED_EVIDENCE_LINE = 'اللي قريناه منها: {evidence}'

// The sentence alone. The page prints this and then the source as its own tappable link, because a reader on a
// phone has to be able to open the page a verdict was read on, not copy an address out of a paragraph.
export function paperLookedSentence(looked, dateText) {
  if (!looked) return ''
  return PAPER_LOOKED_LINE
    .replace('{date}', String(dateText == null ? '' : dateText))
    .replace('{reason}', String(looked.reason || '').trim())
}

// The page the verdict was read on and the line it read there, or empty strings when the row records neither.
export function paperLookedSource(looked) {
  return {
    url: String((looked && looked.url) || '').trim(),
    evidence: String((looked && looked.evidence) || '').trim(),
  }
}

// The same verdict as one line of text, for a surface that cannot hold a link. A row that records no source prints
// the sentence exactly as it always read.
export function paperLookedLine(looked, dateText) {
  const base = paperLookedSentence(looked, dateText)
  if (!base) return ''
  const { url, evidence } = paperLookedSource(looked)
  const extra = []
  if (url) extra.push(PAPER_LOOKED_SOURCE_LINE.replace('{url}', url))
  if (evidence) extra.push(PAPER_LOOKED_EVIDENCE_LINE.replace('{evidence}', evidence))
  return extra.length ? base + ' ' + extra.join(' ') : base
}

export const PAPER_WHERE_UNKNOWN = 'مفيش عندنا مصدر منشور لمكان استخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_HOW_UNKNOWN = 'مفيش خطوات منشورة عندنا لاستخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_FEE_UNKNOWN = 'مفيش رسم منشور عندنا للورقة دي؛ اسأل الجهة اللي بتطلبها.'
