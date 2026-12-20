import { BRAND_POLICY_RELATIONSHIPS } from '../data/brandPolicyRelationships.js'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../data/boycottBrandReference.js'
import { brandTierVocabulary } from './brandTierDocument.js'
import { mergeBrandReference } from './brandOverlay.js'
import { brandAliasesFor, canonicalBrandKey, normalizeBrandAlias } from '../data/brandAliases.js'
import { BRAND_NON_TOKENS } from '../data/brandNonTokens.js'

export const NOT_RULED_LABEL_AR = 'مش عارف'
export const NOT_RULED_LABEL_EN = 'Not ruled'
export const NOT_RULED_DETAIL_AR = 'الشركة بتشتغل في مصر ومفيش دليل كافي لتصنيفها، وده مش حكم بعدم المقاطعة.'
export const NOT_RULED_DETAIL_EN = 'Not ruled: the brand trades in Egypt and the evidence does not settle a classification, and this is not a clearance.'
// A row may carry its own Arabic factor (factorAr). When it does, that sentence leads the reason on a clear
// row, because a shopper asking «why not boycotted» wants the fact the verdict turned on, not only the tier's
// general wording. The tier sentence still follows, so the row never loses the reviewed line.
const EGYPT_LOCAL_TAIL_AR = 'الشركة مصرية حسب مصدر المراجعة، وهي مش على قائمة BDS ولا في تقارير المقاطعة اللي بنعتمد عليها.'
const NOT_BOYCOTTED_TAIL_AR = 'مصدر الشركة بيوضح مين المالك، والمالك مش أمريكي ولا إسرائيلي ومالوش ارتباط بالاحتلال، والعلامة مش على قائمة BDS ولا في تقارير المقاطعة اللي بنعتمد عليها.'
// The card face is always the label, wherever the vocabulary puts its sentence. The corpus tier carries the
// whole sentence in its ar/en, so that text becomes the detail and the label stays the two words a shopper
// reads on the badge; a vocabulary that ever carries only a label falls back to the settled sentence.
// The words on a tier come from settings/brandTiers when a document is published, and from the code otherwise. The
// classification itself (kind, tone) never moves: brandTierDocument refuses a document that would change it.
let tierWords = brandTierVocabulary(null)
export function setBrandTierDocument(value) { tierWords = brandTierVocabulary(value) }

function notRuledDetail(checkedAt, vocab = tierWords['not-ruled']) {
  const tierAr = String(vocab?.ar || '').trim()
  const tierEn = String(vocab?.en || '').trim()
  return {
    ar: '', en: '', tone: 'unknown', needsReview: true, checkedAt,
    reason: [tierAr && tierAr !== NOT_RULED_LABEL_AR ? tierAr : NOT_RULED_DETAIL_AR,
             tierEn && tierEn !== NOT_RULED_LABEL_EN ? tierEn : NOT_RULED_DETAIL_EN],
  }
}
const reasons = {
  chevron: ['تذكر BDS استخراج الغاز الذي تطالب به إسرائيل والعائدات الناتجة عنه، وتربط دعوتها بالمقاطعة بهذه الأنشطة.', 'BDS cites gas extraction and the resulting revenues as its reason for targeting Chevron.'],
  intel: ['تذكر BDS استثمارات إنتل وأنشطتها الصناعية في إسرائيل ضمن أسباب استمرار حملة المقاطعة.', 'BDS cites Intel’s investments and industrial activity in Israel.'],
  dell: ['تذكر BDS تزويد الجيش الإسرائيلي بخوادم وخدمات ومعدات، ضمن أسباب إدراج ديل.', 'BDS cites servers, services and equipment supplied to the Israeli military.'],
  siemens: ['تربط BDS إدراج سيمنز بمشروع الربط الكهربائي بين إسرائيل وأوروبا وتأثيره على المستوطنات.', 'BDS links Siemens to the Israel-Europe electricity interconnector and its connection to settlements.'],
  hp: ['تذكر BDS تقنيات وخدمات HP وHPE لجهات حكومية وأمنية إسرائيلية. السبب هنا منسوب للحملة، وليس حكمًا على كل جهاز منفرد.', 'BDS cites HP and HPE technology and services for Israeli government and security bodies, not a separate finding about every device.'],
  microsoft: ['تذكر BDS خدمات Azure والذكاء الاصطناعي المقدمة للجيش الإسرائيلي، وتدعو للضغط والمقاطعة حيث توجد بدائل معقولة.', 'BDS cites Azure and AI services supplied to the Israeli military, calling for pressure and boycotts where reasonable alternatives exist.'],
  carrefour: ['تذكر BDS شراكة كارفور مع Electra وYenot Bitan وصلاتها بالمستوطنات، ودعم كارفور إسرائيل لجنود إسرائيليين.', 'BDS cites the Electra/Yenot Bitan partnership, settlement links, and support by Carrefour-Israel for Israeli soldiers.'],
  axa: ['تذكر BDS استثمارات أكسا في شركات تسليح تزود إسرائيل ضمن أسباب الحملة.', 'BDS cites AXA investments in arms companies supplying Israel.'],
  reebok: ['تذكر BDS عقد رعاية اتحاد الكرة الإسرائيلي في 2025، ومشاركة فرق من المستوطنات في دورياته.', 'BDS cites the 2025 sponsorship of the Israel Football Association and settlement teams in its leagues.'],
  disneyplus: ['تدعو BDS لإلغاء أو عدم بدء اشتراك Disney+، وتربط ذلك بدور Disney وMarvel في الترويج لصورة إسرائيل.', 'BDS calls for cancelling or avoiding Disney+ subscriptions, citing Disney and Marvel productions and their portrayal of Israel.'],
  teva: ['تذكر BDS دعم تيفا لإسرائيل واستفادتها من السوق الفلسطينية المقيدة. لا تغيّر أي دواء موصوف دون سؤال الطبيب أو الصيدلي.', 'BDS cites Teva’s support for Israel and its role in the constrained Palestinian market. Do not change prescribed medicine without a clinician or pharmacist.'],
  sodastream: ['تذكر BDS التهجير والتمييز ضد العمال الفلسطينيين ضمن أسباب حملة SodaStream.', 'BDS cites displacement and discrimination against Palestinian workers.'],
  puma: ['تذكر BDS رعاية بوما لاتحاد الكرة الإسرائيلي ضمن أسباب استهدافها بالمقاطعة؛ انتهت الرعاية في 2024.', 'BDS cites Puma’s sponsorship of the Israel Football Association as a reason for targeting it; the sponsorship ended in 2024.'],
  remax: ['تذكر BDS تسويق وبيع عقارات في المستوطنات الإسرائيلية المقامة على أراضٍ فلسطينية محتلة.', 'BDS cites property marketing and sales in Israeli settlements in occupied Palestinian territory.'],
}
// Preserve the first exact identity match and current campaign precedence, but
// do not re-scan/normalize the entire reference catalog for each product render.
let directByBrand = new Map(), relationshipByBrand = new Map(), campaignByBrand = new Map()
let activeRows = BOYCOTT_BRAND_REFERENCE
function buildIndexes(rows) {
  directByBrand = new Map(); relationshipByBrand = new Map(); campaignByBrand = new Map()
  for (const row of rows) {
    const key = canonicalBrandKey(row.brand)
    if (!directByBrand.has(key)) directByBrand.set(key, row)
    if (row.tier?.startsWith('bds-') && !campaignByBrand.has(key)) campaignByBrand.set(key, row)
  }
  for (const row of BRAND_POLICY_RELATIONSHIPS) {
    const key = canonicalBrandKey(row.brand)
    if (!relationshipByBrand.has(key)) relationshipByBrand.set(key, row)
  }
}
buildIndexes(activeRows)
// Dashboard-published rows (settings/brandReference) are merged over the bundled list. No overlay = the bundled list exactly.
export function setBrandOverlay(rows) {
  const next = mergeBrandReference(BOYCOTT_BRAND_REFERENCE, rows)
  if (next === activeRows) return false
  activeRows = next
  buildIndexes(activeRows)
  return true
}
export const getBrandReferenceRows = () => activeRows
export function findBrandReference(name) {
  const key = canonicalBrandKey(name)
  const direct = directByBrand.get(key) || null
  if (direct?.tier?.startsWith('bds-')) return direct
  const relation = relationshipByBrand.get(key)
  const target = relation && campaignByBrand.get(canonicalBrandKey(relation.target))
  if (target) return {brand:relation.brand,company:relation.parent,tier:'rafeeq-verified-family-policy',source:target.source,checkedAt:relation.checkedAt,relationship:relation,campaignTarget:target.brand}
  return direct
}
// A token the catalogue carries in the brand field that is not a brand: a number, a letter, a plain
// word, or the front of a name. It answers no verdict and is not a brand waiting for one. Matching is
// untouched — a fragment that a real row answers still resolves through findBrandReference.
const nonTokenByKey = new Map(BRAND_NON_TOKENS.map((entry) => [canonicalBrandKey(entry.token), entry]))
export function nonBrandToken(name) {
  const key = canonicalBrandKey(name)
  return (key && nonTokenByKey.get(key)) || null
}
export function isNonBrandToken(name) {
  return nonBrandToken(name) !== null
}
export function brandReferenceMatches(row, term) {
  const query = canonicalBrandKey(term), rawQuery = normalizeBrandAlias(term)
  if (!query) return true
  return [row.brand, row.company, ...brandAliasesFor(row.brand), ...brandAliasesFor(row.company)].some(value => canonicalBrandKey(value).includes(query) || normalizeBrandAlias(value).includes(rawQuery))
}
export function brandPresentation(row) {
  // No row is not a no-boycott verdict: a null reaching the card face must read as unruled,
  // the same as a tier whose class the app cannot read.
  if (!row) return notRuledDetail(undefined)
  const key = canonicalBrandKey(row.brand)
  const checkedAt = row.checkedAt
  if (key === 'microsoft' && row.tier === 'bds-priority') return { ar: 'ضغط ومقاطعة عند توفر بديل', en: 'Pressure; boycott where alternatives exist', tone: 'pressure', checkedAt, reason: reasons.microsoft }
  // The chain record is evidence for the verdict, not the verdict itself: a product row inherits this
  // tier from its brand row, and a row whose chain record is missing still carries the verdict. The
  // campaign target is read from the relationship table when the row does not carry it, so the
  // sentence never prints an empty target.
  if (row.tier === 'rafeeq-verified-family-policy') {
    const chainTarget = row.campaignTarget || BRAND_POLICY_RELATIONSHIPS.find(rel => canonicalBrandKey(rel.brand) === key)?.target || ''
    const arLead = 'سياسة رفيق بتربط الشركة الأم وعلاماتها لما تبعية الشركة وثبوت استهداف أحد أطرافها متحققين.'
    const enLead = 'Rafeeq applies the verified parent/brand policy.'
    return {
      ar: 'مقاطعة حسب سياسة رفيق', en: 'Boycott under Rafeeq policy', tone: 'boycott', checkedAt: row.checkedAt,
      reason: [
        chainTarget ? arLead + ' المصدر الحَملي يستهدف ' + chainTarget + '، مش ادعاء إنه سمّى كل منتج هنا.' : arLead,
        chainTarget ? enLead + ' The campaign names ' + chainTarget + ', not necessarily this product.' : enLead,
      ],
    }
  }
  if (row.tier === 'egypt-boycott-americana') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['شركة أمريكانا (مشغّل كنتاكي وبيتزا هت وكريسبي كريم وهارديز في مصر) هي المتضرر الأكبر من المقاطعة في مصر وفق تقرير الجزيرة نت (سبتمبر 2025). بيتزا هت من أهداف حملات المقاطعة اللي بتدعمها BDS.', 'Americana, the Egypt operator of KFC, Pizza Hut, Krispy Kreme and Hardee\'s, is the main target of the boycott in Egypt per Al Jazeera (Sept 2025). Pizza Hut is a boycott target supported by BDS.'] }
  // An owner ruling turns on who owns the brand, and the source under such a row is the page proving that
  // ownership - not a page that states the rule. A generic "listed under the adopted classification" sends
  // the reader to a page that never explains the verdict they just read, so the line names the rule that
  // decided it. Emirati ownership is R-18 (Ahmed, 17 December 2026: «الإماراتي يبقى مقاطعة زي الأمريكي
  // والإسرائيلي»); any other owner ruling names the parent the row itself records, so the reader sees who
  // decided it. A row whose owner line carries a franchise or a non-Emirati parent first (RBI in Canada with
  // a Dubai-based master franchisee) is not an Emirati ruling and keeps the general line.
  if (row.tier === 'owner-ruling') {
    const ownerText = String(row.company || row.owner || '')
    const emirati = /emirat|\buae\b|abu dhabi|dubai|الإمارات|الامارات/i.test(ownerText)
    const franchise = /franchis|master franchise|licen[cs]ee/i.test(ownerText)
    const lead = ownerText.split(/;|\//)[0] || ''
    const otherParent = /\b(canada|united states|american|israel)\b/i.test(lead)
    if (emirati && !franchise && !otherParent) {
      return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['الشركة الأم إماراتية، وقاعدة المقاطعة عندنا بتشمل الشركات الإماراتية زي الأمريكية والإسرائيلية (قاعدة R-18، 17 ديسمبر 2026). افتح المصدر للتفاصيل.', 'The parent company is Emirati, and our boycott criterion covers Emirati companies the same way it covers American and Israeli ones (R-18, 17 December 2026). Open the source for details.'] }
    }
    const parent = String(row.company || '').split(/[;(]/)[0].trim()
    const who = parent.length > 3 && parent.length < 70 ? parent : ''
    return {
      ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt,
      reason: who
        ? ['حكم المالك: ' + who + ' مدرجة كمقاطعة في التصنيف المعتمد. افتح المصدر للتفاصيل.', 'Owner ruling: ' + who + ' is boycotted under the adopted classification. Open the source for details.']
        : ['العلامة أو الشركة الأم بتاعتها مدرجة كمقاطعة في التصنيف المعتمد. افتح المصدر للتفاصيل.', 'The brand, or the company that owns it, is listed as boycotted under the adopted classification. Open the source for details.'],
    }
  }
  if (row.tier === 'albadeel-boycott-list') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة مدرجة كمقاطعة في دليل البدائل (albadeel.org). افتح المصدر للتفاصيل.', 'The brand is listed as boycotted in the albadeel.org alternatives guide. Open the source for details.'] }
  if (row.tier === 'community-boycott-list') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة مدرجة كمقاطعة في قوائم مجتمعية أو تقارير منظمات، وليست هدف أولوية رسمي لـ BDS. افتح المصدر للتفاصيل.', 'The brand is listed as boycotted on community lists or NGO reports. It is not an official BDS priority target. Open the source for details.'] }
  if (row.tier === 'bds-priority') return { ar: 'مقاطعة وفق BDS', en: 'Boycott called for by BDS', tone: 'boycott', checkedAt, reason: reasons[key] || ['تدرج BDS العلامة ضمن أهداف المقاطعة ذات الأولوية. افتح المصدر لتفاصيل الحملة.', 'BDS lists this brand as a priority boycott target. Open the source for its explanation.'] }
  if (row.tier === 'bds-grassroots') return { ar: 'حملة مقاطعة تدعمها BDS', en: 'Boycott supported by BDS', tone: 'boycott', checkedAt, reason: ['تقول BDS إنها لم تبدأ هذه الحملة الشعبية لكنها تدعمها، وتذكر دعم الشركة أو فروعها أو أصحاب امتيازها في إسرائيل لإسرائيل أو تقديم تبرعات للجيش الإسرائيلي.', 'BDS says it did not initiate this grassroots campaign but supports it, citing support or military donations by the company, its Israeli branches or franchisees.'] }
  if (row.tier === 'bds-pressure') return { ar: 'هدف ضغط لدى BDS', en: 'BDS pressure target', tone: 'pressure', checkedAt, reason: reasons[key] || (key === 'google' || key === 'amazon' ? ['تذكر BDS عقد Nimbus وخدمات السحابة والذكاء الاصطناعي للحكومة والجيش الإسرائيليين. تدعو للضغط، ومنه المقاطعة عند توفر بدائل معقولة.', 'BDS cites Project Nimbus cloud and AI services for the Israeli government and military. It calls for pressure, including boycotts where reasonable alternatives exist.'] : ['تدرج BDS العلامة ضمن أهداف الضغط، وتدعو للمقاطعة عندما تتوفر بدائل معقولة. افتح المصدر لتفاصيل الحملة.', 'BDS lists the brand as a pressure target and calls for boycott where reasonable alternatives exist. Open the source for campaign details.']) }
  if (row.tier === 'parent-company-rule') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة تابعة لشركة أم مقاطعة، وقاعدة أحمد: «اي حاجة الشركة الام مقاطعة ف اللي تحتها مقاطعة». العامل الحاسم مكتوب في الصف. افتح المصدر للتفاصيل.', 'The brand belongs to a boycotted parent: a brand under a boycotted company is boycotted. The row records which parent decided it. Open the source for details.'] }
  if (row.tier === 'us-parent-rule') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['الشركة الأم أمريكية، وقاعدة المقاطعة عندنا بتشمل الشركات الأمريكية. افتح المصدر للتفاصيل.', 'The parent company is American, which our boycott criterion covers. Open the source for details.'] }
  if (row.tier === 'israeli-registered-subsidiary') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['للشركة شركة مسجلة أو مصانع قائمة في إسرائيل، وقاعدة المقاطعة عندنا بتشمل ده. افتح المصدر للتفاصيل.', 'The company has a registered subsidiary or active plants in Israel, which our boycott criterion covers. Open the source for details.'] }
  if (row.tier === 'egypt-local-verified') return { ar: 'مش مقاطعة', en: 'Not boycotted', tone: 'clear', checkedAt, reason: [row.factorAr ? row.factorAr + ' ' + EGYPT_LOCAL_TAIL_AR : EGYPT_LOCAL_TAIL_AR, 'The company is Egyptian per the cited source, and it is not on the BDS guide or the boycott reports we rely on.'] }
  if (row.tier === 'not-boycotted-verified') return { ar: 'مش مقاطعة', en: 'Not boycotted', tone: 'clear', checkedAt, reason: [row.factorAr ? row.factorAr + ' ' + NOT_BOYCOTTED_TAIL_AR : NOT_BOYCOTTED_TAIL_AR, 'The cited company source shows the owner, who is not American or Israeli and has no known occupation link, and the brand is not on the BDS guide or the boycott reports we rely on.'] }
  if (row.tier === 'brand-identity') return { ar: '', en: '', tone: 'unknown', needsReview: true, checkedAt, reason: ['المصدر هنا للتعريف بالشركة أو العلامة فقط، وليس دليلاً على المقاطعة أو عدمها. معندناش هنا مصدر حملة مراجع يكفي لحكم مؤكد.', 'This source identifies the company or brand only. It is not evidence for a boycott or no-boycott verdict. We do not have enough reviewed campaign evidence here for a confirmed status.'] }
  // A tier whose class the app cannot read as a verdict keeps the vocabulary's own wording, because that
  // wording is the basis the row was ruled on. It still says needs review, so the card face can never fall
  // through to the "not on boycott lists" line, which a shopper reads as a no-boycott verdict.
  if (!row.tier?.startsWith('egypt-press-')) {
    const vocab = tierWords[row.tier]
    if (vocab?.ar && vocab.kind === 'unknown') return notRuledDetail(checkedAt, vocab)
    // A row that exists but carries no tier the app can read is unfinished, not cleared. It must never
    // borrow the "not on boycott lists" wording, and it must not print its own English sentence on an
    // Arabic screen: it uses the same ruled wording a null row uses, because it is the same answer.
    return notRuledDetail(checkedAt)
  }
  return { ar: '', en: '', tone: 'unknown', needsReview: true, checkedAt, reason: ['العلامة مذكورة في تقرير صحفي أقدم، وليس لدينا هنا مصدر حملة حالي مراجع يكفي لحكم مؤكد. الذكر الصحفي وحده مش حكم بالمقاطعة أو عدمها.', 'This is an older press mention. We do not have a reviewed current campaign source here for a confirmed verdict. A press mention alone is not a boycott or no-boycott verdict.'] }
}

// Short card-face words. Attribution, campaign category and conditions stay in
// the opened details. An unknown source never becomes a green/no-boycott label.
export function brandCardPresentation(row, detail = brandPresentation(row)) {
  if (detail.tone === 'clear') return detail
  if (detail.tone === 'boycott') return { ...detail, ar: 'مقاطعة', en: 'Boycott' }
  if (detail.tone === 'pressure') return { ...detail, tone: 'boycott', sourceTone: 'pressure', policyApplied: true, ar: 'مقاطعة', en: 'Boycott' }
  // No verdict means no label. The owner's rule is that a boycott line reads yes or no with a source, never
  // "not sure", so an unruled status renders as an empty slot instead of a badge that admits ignorance.
  // The slot must also never fill itself with the clearance sentence below, which a shopper reads as a
  // no-boycott verdict: that is why this branch returns before it.
  if (detail.needsReview || detail.tone === 'unknown') return { ...detail, tone: 'unknown', needsReview: true, ar: '', en: '' }
  return { ...detail, ar: 'لا توجد في قوائم المقاطعة', en: 'Not on boycott lists' }
}

// The admin list shows the same word the card shows, and nothing when nobody ruled on the row. It used to fall back
// to «مش عارف» so a reviewer always had something in the cell; that word is gone from the product by decision
// (Muse, 16 December 2026: nothing appears in place of an unknown verdict), so the cell stays empty like the card.
export function brandAdminVerdictWord(row, lang='ar') {
  const p=brandCardPresentation(row || null); return lang==='en'?(p.en||p.ar):p.ar
}

// Fixed prominence order for default (not searched) lists: the best-known boycott targets first.
const PROMINENT_BRANDS = ['pepsi', 'cocacola', 'nescafe', 'sprite', 'mcdonalds', 'kfc', 'nestle', 'starbucks', 'pizzahut', 'burgerking', 'dominos', 'danone', 'carrefour', 'lays', 'fanta', 'oreo', 'nivea', 'loreal', 'unilever', 'pg', 'procterandgamble']
export function brandProminenceRank(brand) {
  const key = canonicalBrandKey(brand)
  const index = PROMINENT_BRANDS.indexOf(key)
  return index === -1 ? PROMINENT_BRANDS.length : index
}
