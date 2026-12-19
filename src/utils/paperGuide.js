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
  // The document itself, named as the subject of the line.
  { kind: 'issued', serviceId: 'birth-cert', match: /^\s*(?:أصل |صورة )?شهادة (?:الميلاد|ميلاد)/ },
  { kind: 'issued', serviceId: 'id-card', match: /^\s*(?:أصل |صورة )?(?:بطاقة (?:الرقم القومي|تحقيق الشخصية|شخصية|عائلية)|بطاقة رقم قومي)/, not: /تموين/ },
  { kind: 'issued', serviceId: 'passport', match: /^\s*(?:أصل |صورة )?جواز سفر/, not: /صورة كاملة من كل صفحاته/ },
  { kind: 'issued', serviceId: 'criminal-record', match: /(?:^|\s)(?:فيش|صحيفة الحالة الجنائية)/ },
  { kind: 'issued', serviceId: 'military-cert', match: /^\s*(?:أصل |صورة )?(?:شهادة (?:الجيش|التجنيد|الموقف من التجنيد)|موقف التجنيد|مستند التجنيد)/ },
  { kind: 'issued', serviceId: 'family-record', match: /^\s*(?:أصل |صورة )?(?:قيد عائلي|قيد الأسرة|مستخرج قيد عائلي)/ },
  { kind: 'issued', serviceId: 'marriage-doc', match: /^\s*(?:أصل |صورة )?(?:قسيمة زواج|وثيقة الزواج)/ },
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

  // Things the applicant prepares.
  { kind: 'self', match: /(?:^|\s)(?:\d+ )?صور(?:ة)? (?:شمسية|ملونة|فوتوغرافية)|4×6|4x6/ },
  { kind: 'self', match: /^\s*(?:استمارة|نموذج)/ },

  // Not papers: fields the request asks for, and sentences about the service.
  { kind: 'data', match: /^\s*(?:بيانات|ادخال|إدخال|الرقم القومي|اسم |اكتب|بصمات|للاستعلام|رقم قومي|تُدخل بيانات)/ },
  // A sentence about the service, not something to bring. Most of the rows that look like papers are one of these:
  // what the authority's page does not list, what the fee depends on, what the channel requires. Saying so is the
  // honest answer, and it is different from «no published source».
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
const COPY_PREFIX = /^\s*صورة(?:\s|$)|صورة من |صورة ضوئية|صورة كاملة من كل صفحاته/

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
    match: ['قيد دراسي', 'القيد الدراسي', 'إثبات القيد', 'بيان قيد', 'قيد طالب'],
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
]

// Papers someone looked for on the authority's own pages and did not find published (19 Dec 2026, traffic and
// utilities sector batch). Kept with the date and the reason so the page can say the search happened instead of
// leaving the reader to wonder whether anyone tried. Nothing here is ever shown as an issuer.
export const PAPER_LOOKED = [
  { match: ['شهادة الفحص الفني', 'نتيجة الفحص'], checkedAt: '2026-12-19', reason: 'الفحص مذكور جوه شروط تجديد الرخصة، ومفيش صفحة بتنشر الشهادة نفسها.' },
  { match: ['لوحات معدنية'], checkedAt: '2026-12-19', reason: 'اللوحات بتتصرف مع الترخيص، ومفيش صفحة بتنشر إجراء البدل لوحده.' },
  { match: ['اشتراك غاز', 'عقد غاز', 'غاز طبيعي'], checkedAt: '2026-12-19', reason: 'موقع الشركة الرسمي مفيهوش صفحة بتنشر مستند الاشتراك أو شروطه.' },
  { match: ['فاتورة غاز', 'إيصال غاز'], checkedAt: '2026-12-19', reason: 'موقع الشركة الرسمي مفيهوش صفحة بتنشر الفاتورة كمستند أو إجراء استخراجها.' },
  { match: ['تغيير المشترك', 'نقل ملكية عداد'], checkedAt: '2026-12-19', reason: 'صفحة الخدمات على منصة الكهرباء الرسمية بتُبنى بـJavaScript ومقدرناش نقرا منها قائمة منشورة، ومفيش صفحة تانية اتأكدنا منها.' },
]

export function paperLooked(text) {
  const line = String(text || '')
  if (!line) return null
  return PAPER_LOOKED.find((row) => row.match.some((keyword) => line.includes(keyword))) || null
}

// The authority for a paper, when one is recorded. Matched on the paper's own wording, like the issuer table.
export function paperAuthority(text) {
  const line = String(text || '')
  if (!line) return null
  return PAPER_AUTHORITIES.find((row) => row.match.some((keyword) => line.includes(keyword))) || null
}

// What the page can say, and what it has to admit it does not have. The three gaps are separate on purpose: an
// issuing record can publish its office and its papers and still publish no fee, and a page that collapsed the
// three into one sentence would hide the part it does know.
export function paperFacts(issuer, authority = null) {
  const where = issuer ? String(issuer.office || '').trim() : String((authority && (authority.where || authority.name)) || '').trim()
  const online = issuer ? String(issuer.online || '').trim() : String((authority && authority.how) || '').trim()
  const steps = issuer ? stepsFor(issuer, null) : []
  const fees = issuer ? feeRowsForReader(issuer.fees || []) : []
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

export const PAPER_WHERE_UNKNOWN = 'مفيش عندنا مصدر منشور لمكان استخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_HOW_UNKNOWN = 'مفيش خطوات منشورة عندنا لاستخراج الورقة دي؛ اسأل الجهة اللي بتطلبها.'
export const PAPER_FEE_UNKNOWN = 'مفيش رسم منشور عندنا للورقة دي؛ اسأل الجهة اللي بتطلبها.'
