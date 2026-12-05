import { BRAND_POLICY_RELATIONSHIPS } from '../data/brandPolicyRelationships.js'
import { BOYCOTT_BRAND_REFERENCE, BOYCOTT_TIERS } from '../data/boycottBrandReference.js'
import { mergeBrandReference } from './brandOverlay.js'
import { brandAliasesFor, canonicalBrandKey, normalizeBrandAlias } from '../data/brandAliases.js'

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
// A brand resolves on its exact key or not at all. Two rows that answer to the same string with
// different verdicts are not evidence for either one, so that string resolves to nothing and the
// product shows the unknown state. Picking one would put a confident wrong label on a shopper's screen.
const verdictKind = row => {
  const kind = BOYCOTT_TIERS[row.tier]?.kind
  return kind === 'clear' ? 'clear' : (kind === 'boycott' || kind === 'primary') ? 'boycott' : 'unknown'
}
// Every string a row answers to: its brand, each side of a slash or pipe in it, and its published aliases.
const rowClaimKeys = row => {
  const keys = new Set()
  const add = value => { const key = normalizeBrandAlias(value); if (key) keys.add(key) }
  add(row.brand)
  for (const part of String(row.brand || '').split(/[\/|]/)) if (part.trim().length >= 3) add(part)
  for (const alias of brandAliasesFor(row.brand)) add(alias)
  return keys
}
let ambiguousClaimKeys = new Set()
function buildIndexes(rows) {
  directByBrand = new Map(); relationshipByBrand = new Map(); campaignByBrand = new Map()
  const claims = new Map()
  for (const row of rows) for (const key of rowClaimKeys(row)) {
    if (!claims.has(key)) claims.set(key, new Set())
    claims.get(key).add(verdictKind(row))
  }
  ambiguousClaimKeys = new Set([...claims].filter(([, kinds]) => kinds.size > 1).map(([key]) => key))
  for (const row of rows) {
    const key = canonicalBrandKey(row.brand)
    if (ambiguousClaimKeys.has(normalizeBrandAlias(row.brand))) continue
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
  // A string two rows claim with different verdicts resolves to nothing, whichever way it is spelled.
  if (ambiguousClaimKeys.has(normalizeBrandAlias(name)) || ambiguousClaimKeys.has(normalizeBrandAlias(canonicalBrandKey(name)))) return null
  const key = canonicalBrandKey(name)
  const direct = directByBrand.get(key) || null
  if (direct?.tier?.startsWith('bds-')) return direct
  const relation = relationshipByBrand.get(key)
  const target = relation && campaignByBrand.get(canonicalBrandKey(relation.target))
  if (target) return {brand:relation.brand,company:relation.parent,tier:'rafeeq-verified-family-policy',source:target.source,checkedAt:relation.checkedAt,relationship:relation,campaignTarget:target.brand}
  return direct
}
export function brandReferenceMatches(row, term) {
  const query = canonicalBrandKey(term), rawQuery = normalizeBrandAlias(term)
  if (!query) return true
  return [row.brand, row.company, ...brandAliasesFor(row.brand), ...brandAliasesFor(row.company)].some(value => canonicalBrandKey(value).includes(query) || normalizeBrandAlias(value).includes(rawQuery))
}
export function brandPresentation(row) {
  if (!row) return { ar: 'لا توجد في قوائم المقاطعة', en: 'Not on boycott lists', tone: 'unknown', reason: ['لا يتوفر لدينا مصدر مراجع يكفي لتحديد الموقف. ده مش معناه إنها غير مقاطعة.', 'We do not have enough reviewed evidence to determine the status. This does not mean not boycotted.'] }
  const key = canonicalBrandKey(row.brand)
  const checkedAt = row.checkedAt
  if (key === 'microsoft' && row.tier === 'bds-priority') return { ar: 'ضغط ومقاطعة عند توفر بديل', en: 'Pressure; boycott where alternatives exist', tone: 'pressure', checkedAt, reason: reasons.microsoft }
  if(row.tier==='rafeeq-verified-family-policy'&&row.relationship)return {ar:'مقاطعة حسب سياسة رفيق',en:'Boycott under Rafeeq policy',tone:'boycott',checkedAt:row.checkedAt,reason:['سياسة رفيق بتربط الشركة الأم وعلاماتها لما تبعية الشركة وثبوت استهداف أحد أطرافها متحققين. المصدر الحَملي يستهدف '+row.campaignTarget+'، مش ادعاء إنه سمّى كل منتج هنا.', 'Rafeeq applies the verified parent/brand policy. The campaign names '+row.campaignTarget+', not necessarily this product.']}
  if (row.tier === 'egypt-boycott-americana') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['شركة أمريكانا (مشغّل كنتاكي وبيتزا هت وكريسبي كريم وهارديز في مصر) هي المتضرر الأكبر من المقاطعة في مصر وفق تقرير الجزيرة نت (سبتمبر 2025). بيتزا هت من أهداف حملات المقاطعة اللي بتدعمها BDS.', 'Americana, the Egypt operator of KFC, Pizza Hut, Krispy Kreme and Hardee\'s, is the main target of the boycott in Egypt per Al Jazeera (Sept 2025). Pizza Hut is a boycott target supported by BDS.'] }
  if (row.tier === 'owner-ruling') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة أو الشركة الأم بتاعتها مدرجة كمقاطعة في التصنيف المعتمد. افتح المصدر للتفاصيل.', "The brand, or the company that owns it, is listed as boycotted under the adopted classification. Open the source for details."] }
  if (row.tier === 'albadeel-boycott-list') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة مدرجة كمقاطعة في دليل البدائل (albadeel.org). افتح المصدر للتفاصيل.', 'The brand is listed as boycotted in the albadeel.org alternatives guide. Open the source for details.'] }
  if (row.tier === 'community-boycott-list') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['العلامة مدرجة كمقاطعة في قوائم مجتمعية أو تقارير منظمات، وليست هدف أولوية رسمي لـ BDS. افتح المصدر للتفاصيل.', 'The brand is listed as boycotted on community lists or NGO reports. It is not an official BDS priority target. Open the source for details.'] }
  if (row.tier === 'bds-priority') return { ar: 'مقاطعة وفق BDS', en: 'Boycott called for by BDS', tone: 'boycott', checkedAt, reason: reasons[key] || ['تدرج BDS العلامة ضمن أهداف المقاطعة ذات الأولوية. افتح المصدر لتفاصيل الحملة.', 'BDS lists this brand as a priority boycott target. Open the source for its explanation.'] }
  if (row.tier === 'bds-grassroots') return { ar: 'حملة مقاطعة تدعمها BDS', en: 'Boycott supported by BDS', tone: 'boycott', checkedAt, reason: ['تقول BDS إنها لم تبدأ هذه الحملة الشعبية لكنها تدعمها، وتذكر دعم الشركة أو فروعها أو أصحاب امتيازها في إسرائيل لإسرائيل أو تقديم تبرعات للجيش الإسرائيلي.', 'BDS says it did not initiate this grassroots campaign but supports it, citing support or military donations by the company, its Israeli branches or franchisees.'] }
  if (row.tier === 'bds-pressure') return { ar: 'هدف ضغط لدى BDS', en: 'BDS pressure target', tone: 'pressure', checkedAt, reason: reasons[key] || (key === 'google' || key === 'amazon' ? ['تذكر BDS عقد Nimbus وخدمات السحابة والذكاء الاصطناعي للحكومة والجيش الإسرائيليين. تدعو للضغط، ومنه المقاطعة عند توفر بدائل معقولة.', 'BDS cites Project Nimbus cloud and AI services for the Israeli government and military. It calls for pressure, including boycotts where reasonable alternatives exist.'] : ['تدرج BDS العلامة ضمن أهداف الضغط، وتدعو للمقاطعة عندما تتوفر بدائل معقولة. افتح المصدر لتفاصيل الحملة.', 'BDS lists the brand as a pressure target and calls for boycott where reasonable alternatives exist. Open the source for campaign details.']) }
  if (row.tier === 'us-parent-rule') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['الشركة الأم أمريكية، وقاعدة المقاطعة عندنا بتشمل الشركات الأمريكية. افتح المصدر للتفاصيل.', 'The parent company is American, which our boycott criterion covers. Open the source for details.'] }
  if (row.tier === 'israeli-registered-subsidiary') return { ar: 'مقاطعة', en: 'Boycott', tone: 'boycott', checkedAt: row.checkedAt, reason: ['للشركة شركة مسجلة أو مصانع قائمة في إسرائيل، وقاعدة المقاطعة عندنا بتشمل ده. افتح المصدر للتفاصيل.', 'The company has a registered subsidiary or active plants in Israel, which our boycott criterion covers. Open the source for details.'] }
  if (row.tier === 'egypt-local-verified') return { ar: 'مش مقاطعة', en: 'Not boycotted', tone: 'clear', checkedAt, reason: ['الشركة مصرية حسب مصدر المراجعة، وهي مش على قائمة BDS ولا في تقارير المقاطعة اللي بنعتمد عليها.', 'The company is Egyptian per the cited source, and it is not on the BDS guide or the boycott reports we rely on.'] }
  if (row.tier === 'not-boycotted-verified') return { ar: 'مش مقاطعة', en: 'Not boycotted', tone: 'clear', checkedAt, reason: ['مصدر الشركة بيوضح مين المالك، والمالك مش أمريكي ولا إسرائيلي ومالوش ارتباط بالاحتلال، والعلامة مش على قائمة BDS ولا في تقارير المقاطعة اللي بنعتمد عليها.', 'The cited company source shows the owner, who is not American or Israeli and has no known occupation link, and the brand is not on the BDS guide or the boycott reports we rely on.'] }
  if (row.tier === 'brand-identity') return { ar: 'لا توجد في قوائم المقاطعة', en: 'Not on boycott lists', tone: 'unknown', checkedAt, reason: ['المصدر هنا للتعريف بالشركة أو العلامة فقط، وليس دليلاً على المقاطعة أو عدمها. معندناش هنا مصدر حملة مراجع يكفي لحكم مؤكد.', 'This source identifies the company or brand only. It is not evidence for a boycott or no-boycott verdict. We do not have enough reviewed campaign evidence here for a confirmed status.'] }
  // A row that exists but carries no tier the app can read is unfinished, not cleared. It must never borrow
  // the "not on boycott lists" wording: a shopper reads those words as a no-boycott verdict.
  if (!row.tier?.startsWith('egypt-press-')) return {
    ar: 'محتاج مراجعة', en: 'Needs review', tone: 'unknown', needsReview: true, checkedAt,
    reason: ['عندنا سجل للعلامة دي، بس التصنيف لسه ما اتحددش. ده مش حكم بعدم المقاطعة.', 'We hold a record for this brand but its tier is not set. That is not a no-boycott verdict.'],
  }
  return { ar: 'لا توجد في قوائم المقاطعة', en: 'Not on boycott lists', tone: 'unknown', checkedAt, reason: ['العلامة مذكورة في تقرير صحفي أقدم، وليس لدينا هنا مصدر حملة حالي مراجع يكفي لحكم مؤكد. الذكر الصحفي وحده مش حكم بالمقاطعة أو عدمها.', 'This is an older press mention. We do not have a reviewed current campaign source here for a confirmed verdict. A press mention alone is not a boycott or no-boycott verdict.'] }
}

// Short card-face words. Attribution, campaign category and conditions stay in
// the opened details. An unknown source never becomes a green/no-boycott label.
export function brandCardPresentation(row) {
  const detail = brandPresentation(row)
  if (detail.tone === 'clear') return detail
  if (detail.tone === 'boycott') return { ...detail, ar: 'مقاطعة', en: 'Boycott' }
  if (detail.tone === 'pressure') return { ...detail, tone: 'boycott', sourceTone: 'pressure', policyApplied: true, ar: 'مقاطعة', en: 'Boycott' }
  if (detail.needsReview) return detail
  return { ...detail, ar: 'لا توجد في قوائم المقاطعة', en: 'Not on boycott lists' }
}

// Fixed prominence order for default (not searched) lists: the best-known boycott targets first.
const PROMINENT_BRANDS = ['pepsi', 'cocacola', 'nescafe', 'sprite', 'mcdonalds', 'kfc', 'nestle', 'starbucks', 'pizzahut', 'burgerking', 'dominos', 'danone', 'carrefour', 'lays', 'fanta', 'oreo', 'nivea', 'loreal', 'unilever', 'pg', 'procterandgamble']
export function brandProminenceRank(brand) {
  const key = canonicalBrandKey(brand)
  const index = PROMINENT_BRANDS.indexOf(key)
  return index === -1 ? PROMINENT_BRANDS.length : index
}
