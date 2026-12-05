import { IDENTITY_BRAND_REFERENCE } from './companyIdentityReference.js'

// Brand-level reference, kept apart from product identity rows. Each row: who names the brand, their link and the date we checked it.
// A brand missing here means we do not have enough information, not that it is safe. Ethical Consumer carry-over is excluded (not re-verified).
export const BOYCOTT_TIERS = {
  "owner-ruling": {
    "ar": "مقاطعة وفق التصنيف المعتمد",
    "en": "Boycotted under the adopted classification",
    "kind": "boycott"
  },
  "us-parent-rule": {
    "ar": "شركة أمريكية أو مملوكة لشركة أمريكية ، مقاطعة وفق قاعدة التصنيف المعتمدة (الأمريكي أو الإسرائيلي = مقاطعة)",
    "en": "American company or owned by an American parent, boycotted under the adopted classification rule",
    "kind": "boycott"
  },
  "albadeel-boycott-list": {
    "ar": "مدرجة كمقاطعة في دليل البدائل (albadeel.org)",
    "en": "Listed as boycotted in the albadeel.org alternatives guide",
    "kind": "boycott"
  },
  "community-boycott-list": {
    "ar": "مدرجة كمقاطعة في قوائم مجتمعية أو تقارير منظمات، مش هدف أولوية رسمي لـ BDS",
    "en": "Listed as boycotted on community lists or NGO reports; not an official BDS priority target",
    "kind": "boycott"
  },
  "egypt-boycott-americana": {
    "ar": "مقاطعة موثقة في مصر لمشغّل الامتياز أمريكانا (الجزيرة نت)",
    "en": "Documented boycott in Egypt of the franchise operator Americana (Al Jazeera)",
    "kind": "boycott"
  },
  "egypt-local-verified": {
    "ar": "شركة مصرية مملوكة لمصريين، ومش مدرجة في المراجع اللي بنعتمد عليها",
    "en": "Egyptian-owned company, not listed in the references we rely on",
    "kind": "clear"
  },
  "not-boycotted-verified": {
    "ar": "ملكية غير أمريكية ومش مرتبطة بالاحتلال، ومش مدرجة في دليل BDS ولا قوائم الصحف المصرية اللي بنعتمد عليها",
    "en": "Non-American ownership with no link to the occupation; not in the BDS guide or the Egyptian press lists we rely on",
    "kind": "clear"
  },
  "brand-identity": {
    "ar": "مصدر للتعريف بالشركة أو العلامة فقط؛ مش حكم مقاطعة",
    "en": "Company or brand identity source only; not a campaign verdict",
    "kind": "identity"
  },
  "bds-priority": {
    "ar": "على قائمة BDS ذات الأولوية",
    "en": "On the BDS priority list",
    "kind": "primary"
  },
  "bds-grassroots": {
    "ar": "ضمن حملات شعبية تدعمها BDS",
    "en": "Grassroots campaign supported by BDS",
    "kind": "primary"
  },
  "bds-pressure": {
    "ar": "ضمن أهداف ضغط BDS",
    "en": "BDS pressure target",
    "kind": "primary"
  },
  "egypt-press-documented": {
    "ar": "ذكرها تقرير صحفي عن أثر المقاطعة في مصر (2025-09-07)",
    "en": "Named in a press report on the boycott in Egypt (2025-09-07)",
    "kind": "press",
    "publishedAt": "2025-09-07"
  },
  "egypt-press-reported-list": {
    "ar": "ظهرت في قوائم متداولة نقلتها صحيفة (2023-11-04). قديمة ومش مصدر الحملة",
    "en": "Appeared on circulated lists reported by a newspaper (2023-11-04). Older, not the campaign source",
    "kind": "press",
    "publishedAt": "2023-11-04"
  },
  "israeli-registered-subsidiary": {
    "ar": "للشركة شركة مسجلة أو مصانع قائمة في إسرائيل (فرع إسرائيلي)",
    "en": "Company has a registered subsidiary or active plants in Israel",
    "kind": "boycott"
  }
}
export const BOYCOTT_BRAND_REFERENCE = [
  {
    brand: 'Molfix',
    company: 'Hayat Kimya (Hayat Holding, Turkey) - Molfix on Hayat\'s own brands page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Molfix-Baby-Diapers-Jumbo-Pieces/dp/B07BQV41FB',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beesline',
    company: 'Beesline International S.A.L. (Lebanon - independent, Lebanese-owned per the company\'s own sustainability report)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Beesline-4in1-Whitening-Cleanser-Skin/dp/B083VHHS53',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'StarVille',
    company: 'Parkville Pharmaceuticals (Egypt - \'Parkville is an Egyptian Pharmaceutical Company\' per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.parkvillepharma.com/our-company/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sebamed',
    company: 'Sebapharma GmbH & Co. KG (Germany, founded 1983, per the company\'s own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/%D8%B3%D9%8A%D8%A8%D8%A7%D9%85%D9%8A%D8%AF/s?k=%D8%B3%D9%8A%D8%A8%D8%A7%D9%85%D9%8A%D8%AF',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cetaphil',
    company: 'Galderma (Switzerland, SIX-listed) - Cetaphil on Galderma\'s own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Beauty-Cetaphil/s?rh=n%3A18017988031%2Cp_4%3ACetaphil',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bioderma',
    company: 'NAOS (France, Aix-en-Provence) - NAOS\'s own site: founding company behind BIODERMA',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/bioderma/s?k=bioderma',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Avene',
    company: 'Pierre Fabre (France) - Avene listed among Pierre Fabre brands on its own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Thermale-Avene-Thermal-Water-Sensitive/dp/B002D48QUC',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sudocrem',
    company: 'Teva Pharmaceutical Industries Ltd (Israel - Tel Aviv, per SEC\'s own company record); Sudocrem MAH is Teva UK Limited per the UK regulator (emc)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Sudocrem-Antiseptic-Healing-Cream-250g/dp/B07PQD9YTM',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mustela',
    company: 'Laboratoires Expanscience (France) - \'Mustela is our flagship brand\' per the company\'s own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Mustela-Bebe-Dermo-Cleansing-Hair-Body/dp/B01MFDIAQM',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bambi',
    company: 'Sanita (INDEVCO Group, Lebanon - \'a household name\' since 1972 per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Sanita-Bambi-Diapers-Large-Count/dp/B07PBQGJF2',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philips Avent',
    company: 'Royal Philips (boycotted by Ahmed\'s Nov 29 ruling; Philips Medical Systems Technologies Ltd 512695560, BX66)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Philips-AVENT-Natural-Response-Bottle/dp/B0BWFMQMV8',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent flips the brand: Avent is Philips\' baby brand (Philips\' own site). Philips was ruled boycotted by Ahmed (Nov 29) and has a registered Israeli entity (BX66). Egyptian retail on amazon.eg. Arabic alias added (فيلبس ايفنت): Arabic rendering read from the Arabic Wikipedia article titled فيلبس ايفنت - https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D9%84%D8%A8%D8%B3_%D8%A7%D9%8A%D9%81%D9%86%D8%AA Marked as a product of Philips (parent) (row BX66-005): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chicco',
    company: 'Artsana Group (Italy) - Chicco on Artsana\'s own brand page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Chicco-Adjustable-Highchair-Reclining-Compact/dp/B084CKVW9N',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pigeon',
    company: 'Pigeon Corporation (Japan - per its own company profile)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Pigeon-Standard-Neck-Bottle-White/dp/B07MVWM378',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dr. Brown\'s',
    company: 'Dr. Brown\'s Company / Handi-Craft (US - St. Louis, Missouri, per the company\'s own letterhead)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dr-Browns-Pacidose-Pacifier-Dispenser/dp/B07TTKLFQY',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own announcement letter (March 2024) on its own domain, letterhead \'Dr. ... (basis continues in the row\'s own note) Arabic alias added (دكتور براونز): Arabic product name read on an Egyptian retail or brand page (Dr Brown\'s) - https://bayteldawa.com/products/dr-browns-optionsplus-wide-neck-bottle-270ml',
    tierSource: 'transcript'
  },
  {
    brand: 'MAM',
    company: 'MAM Babyartikel GesmbH (Austria - Vienna, per the brand\'s own imprint)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/MAM-Wearable-Electric-Intensity-Adaptable/dp/B0D67DV6H4',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bigen',
    company: 'hoyu Co (Japan - Bigen is hoyu\'s brand, \'Made in Japan\' per its own global site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Bigen-speedy-no-882/dp/B081VL8FRC',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vatika',
    company: 'Dabur (India) - Vatika products on Dabur\'s own brand pages',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/stores/VATIKA/page/4AF8E010-7658-43C1-AE64-DBBF9892C24F',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'OMO',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Laundry-Detergent-unbeatable-machines-effective/dp/B0C4PKSTRC',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'DAC',
    company: 'Henkel (boycotted - own 2025 shares PDF: Henkel Soad Ltd., Natanya, 100%; BX65)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Dac-Disinfectant-Rose-4-5-Liters/dp/B07Q7YNLL5',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent (Henkel, established in BX65 with its own 2025 Information on Shares PDF) flips the brand: Dac is Henkel\'s disinfectant brand (Henkel\'s own brand pages, read live). NOTE: DAC is NOT an Egyptian bran ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Dove',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/%D8%AF%D9%88%D9%81/s?k=%D8%AF%D9%88%D9%81',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lux',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Beauty-Lux/s?rh=n%3A18017988031%2Cp_89%3ALux',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lifebuoy',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Lifebuoy-Antibacterial-Total-Silver-Formula/dp/B0GZNZNMY1',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rexona',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Rexona-Protection-Antiperspirant-Deodorant-Invisible/dp/B0CFYLQSFT',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Axe',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/AXE-Antiperspirant-protection-Protection-Anti-Sweat/dp/B0861FV6K4',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunsilk',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/%D8%A7%D9%84%D8%B9%D9%86%D8%A7%D9%8A%D8%A9-%D8%A8%D8%A7%D9%84%D8%B4%D8%B9%D8%B1-Sunsilk-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D9%8A%D9%84/s?rh=n%3A21826029031%2Cp_89%3ASunsilk',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript',
    prefixes: ['622104821']
  },
  {
    brand: 'Clear',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/CLEAR-Hair-Body-Face-180ML/dp/B09PND3FL1',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Signal',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Toothbrushes-Accessories-Signal-Oral-Hygiene-Products/s?rh=n%3A21858108031%2Cp_89%3ASignal',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Close Up',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Closeup-Action-Menthol-Fresh-Toothpaste/dp/B08WJNCKSM',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vaseline',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Vaseline-Petroleum-Jelly-Deep-Moisture/dp/B0000537JL',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cif',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Cif-Regular-Multi-Purpose-Cleaner/dp/B08YY2X5K4',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Old Spice',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Deodorants-Antiperspirants-Old-Spice/s?rh=n%3A21826051031%2Cp_89%3AOld',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tampax',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tampax-Plastic-Tampons-Absorbency-Unscented/dp/B07NQ5D435',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Safeguard',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Safeguard-Beige-Washes-Bacteria-Antibacterial/dp/B085TQZVXJ',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Febreze',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Febreze-Freshener-Odor-Fighting-Fresheners-Bathroom/dp/B09P4PFNX3',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chupa Chups',
    company: 'Perfetti Van Melle (Netherlands/Italy, privately held)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Chupa-Chups-Best-Lollipops-8401976/dp/B081TVSYKG',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mentos',
    company: 'Perfetti Van Melle (Netherlands/Italy, privately held)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Mentos-Fresh-Chewing-Wintergreen-Sugar/dp/B078C6B1PT',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vileda',
    company: 'Freudenberg Home and Cleaning Solutions (Freudenberg Group, Germany - family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Vileda-Smart-activated-spinning-microfibre/dp/B07FNY8RPR',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pilot',
    company: 'Pilot Corporation (Japan - Tokyo, per its own corporate profile)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Metropolitan-Collection-Fountain-Classic-91111/dp/B00KRPFD96',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'STABILO',
    company: 'Schwan-STABILO (Germany - \'100% family-owned\', founded 1855, per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/stabilo/s?k=stabilo',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'QV',
    company: 'Ego Pharmaceuticals (Australia - \'proudly Australian-made and owned\', per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/QV-Ego-Cream-250G-Jar/dp/B00AR6K4S0',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Avalon Pharma creams',
    company: 'Avalon Pharma - Middle East Pharmaceutical Industries Co (Saudi Arabia, Tadawul-listed)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dawaanews.com/avalon-pharma-cosmo-appe-egypt-manufacturing-partnership-2026/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nature\'s Bounty',
    company: 'Nestle Health Science - per Nestle\'s own press release completing the acquisition of The Bountiful Company core brands (Aug 2021)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Natures-Bounty-Ginseng-Complex-Capsules/dp/B07R988X1L',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Solgar',
    company: 'Nestle Health Science - Solgar is one of The Bountiful Company core brands in Nestle\'s own acquisition release',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Solgar-Coq-10-100-Softgels-Count/dp/B00016XFMS',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pif Paf',
    company: 'Reckitt Benckiser Group plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckittpro.ae/products/pif-paf-all-insect-killer',
    checkedAt: '2026-12-05',
    note: 'Owner corrected (BX384-PIFPAF-OWNER, 2026-12-05). The row had been attributed to S.C. Johnson on the strength of an SC Johnson all-brands page that no longer loads. A browser check of scjohnson.com/en/our-brands listed the pest control brands as Autan, Baygon, OFF!, Pyrel, Raid, Exposis and STEM with no Pif Paf, and SC Johnson\'s own site search for the name returned no results, so the attribution was wrong. Pif Paf is Reckitt\'s: Reckitt\'s own Middle East site sells it, and a 2002 Middle East trade report lists Pif Paf among Reckitt Benckiser\'s household brands alongside Dettol, Harpic, Vanish and Veet. The verdict is unchanged at YES, now on Reckitt\'s own registered Israeli company rather than on an American parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mirinda',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Mirinda-Orange-Soft-Drink-Bottle/dp/B07MM4SQ2Y',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Doritos',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/Doritos/s?k=Doritos',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cheetos',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Cheetos-Crunchy-Flamin-Cheese-Flavoured/dp/B0764JSNVL',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lays',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Lays-Stax-Potato-Crisps-95370646/dp/B09BDM2HCZ',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Knorr',
    company: 'Unilever (boycotted; consolidated YES family per BX109)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/b?ie=UTF8&node=28123217031',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nescafe',
    company: 'Nestle',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/NESCAFE-Classic-Instant-Robusta-Roasted/dp/B0C61RYKSH',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maggi',
    company: 'Nestle',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Recipe-Mixes-Maggi-Herbs-Spices-Seasonings/s?rh=n%3A28136639031%2Cp_89%3AMaggi',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cerelac',
    company: 'Nestle',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Cerelac-3-Fruits-Milk-500g/dp/B08WJKTV74',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nido',
    company: 'Nestle',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nido-Fiber-Milk-Powder-100g/dp/B0CKF4387L',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maltesers',
    company: 'Mars Wrigley',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Maltesers-Chocolate-Irresistibly-Delicious-Honeycomb/dp/B0DC5FLM2Z',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX388-OWNER-CITE-2, 2026-12-05): https://www.mars.com/our-brands/mars-wrigley, read live, names Maltesers, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Theraflu',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Theraflu-Daytime-Nighttime-Severe-Relief/dp/B0CWVLQ5YZ',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Haleon plc (UK). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'OGX',
    company: 'Kenvue (US - OGX in Kenvue\'s own brand stable)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/OGX-Coconut-Shampoo-Sulfate-Surfactants/dp/B0756J8PXX',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: OGX is a Kenvue brand (kenvue.com, read live - \'Our iconic brands\'); Kenvue is an American company (Somerset, NJ, J&J consumer-health spinoff). Boycotted under the US-nationality rule. Egyptian retai ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Imodium',
    company: 'Kenvue (US - Imodium in Kenvue\'s own brand stable)',
    tier: 'us-parent-rule',
    source: 'https://eldawaelmasry.com/product/%d8%a7%d9%8a%d9%85%d9%88%d8%af%d9%8a%d9%88%d9%85-6-%d9%83%d8%a8%d8%b3%d9%88%d9%84/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Imodium is a Kenvue brand (kenvue.com, read live); Kenvue is an American company. Boycotted under the US-nationality rule. Egyptian retail confirmed (eldawaelmasry.com pharmacy).',
    tierSource: 'transcript'
  },
  {
    brand: 'Nurofen',
    company: 'Reckitt (UK - Nurofen is a Reckitt brand; Reckitt boycotted with registered Israeli entity 512790908)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://egyptdwa.com/m/9090',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Nurofen is a Reckitt brand; Reckitt is boycotted (Israeli companies registry 512790908, read live earlier). Egyptian retail confirmed (egyptdwa.com).',
    tierSource: 'transcript'
  },
  {
    brand: 'Gaviscon',
    company: 'Reckitt (UK - Gaviscon is a Reckitt brand; Reckitt boycotted with registered Israeli entity 512790908)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dawaagate.com/medicine/gaviscon-liquid-24-sachets-10-ml',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Gaviscon is a Reckitt brand; Reckitt is boycotted (Israeli companies registry 512790908, read live earlier). Egyptian retail confirmed (dawaagate.com).',
    tierSource: 'transcript'
  },
  {
    brand: 'elmex',
    company: 'Colgate-Palmolive (US - elmex is a Colgate-Palmolive brand; Colgate-Palmolive boycotted)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/elmex-Sensitive-Toothpaste-Protection-Pain-Sensitive/dp/B000VJS8H2',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX385-OWNER-CITE, 2026-12-05): https://www.colgatepalmolive.com/en-us/brands, read live, names elmex, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'meridol',
    company: 'Colgate-Palmolive (US - meridol is a Colgate-Palmolive brand; Colgate-Palmolive boycotted)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/meridol-Toothpaste-Double-Pack-2x75ml/dp/B0087ARE8Q',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX385-OWNER-CITE, 2026-12-05): https://www.colgatepalmolive.com/en-us/brands, read live, names meridol, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wella',
    company: 'Coty (US - Wella is Coty\'s professional hair brand; Coty boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/WELLA-KOLESTON-Color-Creme-Brown/dp/B07N7CV6HC',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Burger King Egypt',
    company: 'Restaurant Brands International (Canada) / Burger King Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.rbi.com/English/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Popeyes Egypt',
    company: 'Restaurant Brands International (Canada) / Popeyes Louisiana Kitchen (US)',
    tier: 'us-parent-rule',
    source: 'https://www.rbi.com/English/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Loacker',
    company: 'Loacker S.p.A. (Italy - family-owned, per its own history page)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Loacker-Cremkakao-Wafers-45-gm/dp/B003TT9X84',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gandour',
    company: 'Gandour (Lebanon - per its own corporate site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/assorted-biscuits/gandour-tea-biscuits16g/p/623243',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Uber',
    company: 'Uber Technologies (US - own corporate site)',
    tier: 'us-parent-rule',
    source: 'https://www.uber.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Uber Technologies is an American company (uber.com, read live). Boycotted under the US-nationality rule. Operates in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Careem',
    company: 'Uber Technologies (US) - Uber\'s own newsroom: \'Uber Completes Acquisition of Careem\' (2020)',
    tier: 'us-parent-rule',
    source: 'https://investor.uber.com/news-events/news/press-release-details/2020/Uber-Completes-Acquisition-of-Careem/default.aspx',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Uber\'s own press release (read live) - Uber completed its acquisition of Careem. Uber is American; the parent flips the brand. Careem operates in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Talabat',
    company: 'Delivery Hero SE (Germany) - Israeli companies registry searched, no Delivery Hero entity (candidates read live: collisions)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Instashop',
    company: 'Delivery Hero SE (Germany) - Delivery Hero\'s own newsroom acquisition announcement',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/newsroom/delivery-hero-acquires-instashop-and-publishes-h1-2020-report-2/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jumia',
    company: 'Jumia Technologies AG (Germany - per its own SEC filings); registry searched clear',
    tier: 'not-boycotted-verified',
    source: 'https://www.sec.gov/Archives/edgar/data/1756708/000175670826000015/R7.htm',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Breadfast',
    company: 'Breadfast (Egyptian company, Cairo - own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.breadfast.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://breadfast.com/, read live, names Breadfast, so the row no longer rests on a marketplace listing alone. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://breadfast.com/, read live, names Breadfast, so the row no longer rests on a marketplace listing alone. Ownership citation added (BX390-OWNER-CITE-4, 2026-12-05): https://www.ycombinator.com/companies/breadfast (names Breadfast); https://www.menabytes.com/breadfast-yc-series-a/ (names Breadfast), read live, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rabbit',
    company: 'Rabbit Mart (Egyptian company, Cairo - own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.rabbitmart.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Safi water',
    company: 'National Company for Bottling Natural Water \'Safi\' - National Service Projects Organization (Egyptian state, per the NSPO\'s own page)',
    tier: 'egypt-local-verified',
    source: 'https://www.carrefouregypt.com/mafegy/ar/still-water/safi-water-600ml/p/608052',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gad',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.gad-eg.com/ar',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kazouza',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.kazouzaegypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zooba',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.zoobaeats.com/?lang=en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Schweppes',
    company: 'Coca-Cola Egypt (Coca-Cola HBC-owned) - Egyptian court ruled Coca-Cola Egypt owns Schweppes production/distribution rights in Egypt',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Schweppes-Tonic-Water-330ml/dp/B08HHVZJ4F',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Red Bull',
    company: 'Red Bull GmbH (Austria)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Red-Bull-Energy-Drink-250ml/dp/B0013G3I7W',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Red Bull GmbH (Austria). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Monster Energy',
    company: 'Monster Beverage Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Monster-Energy-Drink-500ml/dp/B00570UZ76',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Monster Beverage is an American company (Corona, California). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.monsterbevcorp.com/our-brands, read live, names Monster, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Power Horse',
    company: 'Power Horse Energy Drinks GmbH (Austria - Linz, per its own site and the Austrian Firmenbuch)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Power-Horse-Energy-Drink-250/dp/B0B2WVJ254',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nesquik',
    company: 'Nestle (boycotted by name)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nesquik-Nestl%C3%A9-Chocolate-Flavour-Milkshake/dp/B0151IEB46',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Milo',
    company: 'Nestle (boycotted by name)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nestle-Milo-Chocolate-400g/dp/B00MNAGXQK',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aptamil',
    company: 'Danone (Aptamil is Danone\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Aptamil-APTAMIL-1-400GM/dp/B09KLYV9C4',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bebelac',
    company: 'Danone (Bebelac is Danone\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Bebelac-BEBELAC-1-400GM/dp/B0BBBN3NGG',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'NAN',
    company: 'Nestle (NAN is Nestle\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nestle-NAN-Optipro-Follow-Formula/dp/B08ZSJZ8M8',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'S-26',
    company: 'Nestle (S-26 is a Nestle/Wyeth formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/S26-Infant-Formula-0-6-months/dp/B0968YT6GK',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Similac',
    company: 'Abbott (Similac is Abbott\'s formula brand; Abbott boycotted by name)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dawaagate.com/medicine/similac-2-milk-350-gm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Windex',
    company: 'SC Johnson (US - Windex in SC Johnson\'s own brand family)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Windex-Original-Glass-Cleaner-500/dp/B08WJMB52C',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ziploc',
    company: 'SC Johnson (US - Ziploc in SC Johnson\'s own brand family)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Ziploc-Sandwich-Freshness-Technology-Easier/dp/B07RFZZNSX',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Somat',
    company: 'Henkel (Germany - Somat is Henkel\'s dishwasher brand; Henkel boycotted, registry 510494321)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Somat-Dishwasher-Cleanliness-Temperatures-Encrusted/dp/B0C1K53LGR',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Somat is Henkel\'s automatic-dishwashing brand; Henkel is boycotted (Henkel Soad, Israeli companies registry 510494321, read live earlier). Egyptian retail on amazon.eg. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.henkel.com/our-businesses/somat-26504, read live, names Somat, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clairol',
    company: 'Coty (US - Clairol is a Coty brand; Coty boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Clairol-Permanent-Blonde-Color-Count/dp/B078Y219FC',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Secret',
    company: 'Procter & Gamble (US - Secret is a P&G brand; P&G boycotted, registry 513109249)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Secret-Aluminum-Deodorant-Women-Coconut/dp/B07QT9XTBR',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://us.pg.com/brands/secret/, read live, names Secret, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Camay',
    company: 'Procter & Gamble (US - Camay is a P&G brand; P&G boycotted, registry 513109249)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Camay-Bar-Soap-Romantique-110G/dp/B0GZP4F98G',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://us.pg.com/brands/camay/, read live, names Camay, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Schick',
    company: 'Edgewell Personal Care (US - Schick is Edgewell\'s razor brand; Edgewell boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Schick-Hydro-Silk-Sensitive-Moisturizing/dp/B08FP82QS5',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Haramain',
    company: 'Al Haramain Perfumes (UAE - per its own about page)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Al-Haramain-Amber-Perfume-Unisex/dp/B07TCFHYPL',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ajmal',
    company: 'Ajmal Perfumes (UAE - per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Ajmal-Perfumes-Essentials-Male-Spray/dp/B00EPCBKTO',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Swiss Arabian',
    company: 'Swiss Arabian Perfumes (UAE - per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/SWISS-ARABIAN-Sultan-Unisex-Exceptionally/dp/B0B254WHTW',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Samsung',
    company: 'Samsung Group (Korea) - THREE registered Israeli subsidiaries, all read live',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/p/samsung-galaxy-a17-256gb-8gb-ram-4g-dual-sim-black?offering_id=21d8859e-b410-41bb-a68c-da719e441409',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sony',
    company: 'Sony Group Corporation (Japan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/tv-home-theater/sony.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Sony Group Corporation (Japan). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lenovo',
    company: 'Lenovo Group (China) - registered Israeli subsidiaries Lenovo (Israel) Ltd (513646430) and Lenovo Global Technology Ltd (515514016)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/laptop-pc/laptops/b/lenovo',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'HP',
    company: 'HP Inc (US)',
    tier: 'bds-priority',
    source: 'https://btech.com/en/p/hp-15-laptop-intel-core-i7-1355u-512gb-ssd-8gb-ram-15-6-inch-fhd-gold-and-silver',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: HP Inc is an American company (Palo Alto). Boycotted under the US-nationality rule. Egyptian retail at B.Tech. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.hp.com/us-en/home.html, read live, names HP, so the row no longer rests on a marketplace listing alone. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dell',
    company: 'Dell Technologies (US)',
    tier: 'bds-priority',
    source: 'https://www.amazon.eg/-/en/Dell-Latitude-5450-Touchscreen-Keyboard/dp/B0DVTLHRCX',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Dell Technologies is an American company (Round Rock, Texas). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.dell.com/en-us, read live, names Dell, so the row no longer rests on a marketplace listing alone. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Apple',
    company: 'Apple Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://btech.com/en/c/mobiles-tablets/mobile-phones/smartphones/b/apple',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Apple Inc is an American company (Cupertino). Boycotted under the US-nationality rule. Egyptian retail at B.Tech (Apple brand page). Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.apple.com/, read live, names Apple, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fresh',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://fresh.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tornado',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.elarabygroup.com/en/shop-elaraby-brands/tornado-products/airfryer-black-ceilingfan-china-citrusjuicer-deepfryer-electricbuiltinoven-electricdigitalwaterheater-electricgrill-fruitjuicer-fullautomatic-hairstraightener_1-qledtvs-sandwichesmaker-smartoven-stainless-stainlessxblack-steamgeneratoriron-steamiron-towerfan-turkey-yoghurtmaker',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Unionaire',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://unionaire.com/ar/%d9%86%d8%a8%d8%b0%d8%a9-%d8%b9%d9%86%d8%a7/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiriazi',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://kiriazi.com/aboutus',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olympic Electric',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://olympic-electric.com/ar',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Motorola',
    company: 'Lenovo Group - registered Israeli subsidiaries Lenovo (Israel) Ltd (513646430) and Lenovo Global Technology Ltd (515514016)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/mobiles-tablets/mobile-phones/smartphones/b/motorola',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Motorola Mobility is Lenovo-owned; Lenovo has registered Israeli subsidiaries (513646430, 515514016, read live in BX137). The parent flips the brand. Egyptian retail at B.Tech.',
    tierSource: 'transcript'
  },
  {
    brand: 'JBL',
    company: 'Harman International (US), a Samsung subsidiary - both routes boycotted',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/computer-laptop-gaming/audio/speakers/jbl.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.harman.com/company, read live, names JBL, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'PlayStation',
    company: 'Sony Group - Sony Music Entertainment Israel Ltd (516352986)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/gaming-area/consoles/playstation',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Xbox',
    company: 'Microsoft (US)',
    tier: 'us-parent-rule',
    source: 'https://btech.com/en/microsoft-xbox-seriesx-console-1tb-1644329577.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Microsoft is an American company. Boycotted under the US-nationality rule. Egyptian retail at B.Tech. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.microsoft.com/en-us/store/b/xbox, read live, names Xbox, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beats',
    company: 'Apple Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Beats-Studio-Pro-Headphones-Cancelling/dp/B0FHM61VTK',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Beats keeps بيتس; Peet\'s now carries بيتس كوفي only. Original note: Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Boycotted parent: Beats is Apple-owned; Apple is American. US-nationality rule. Egyptian retail on amazon.eg. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.apple.com/beats/, read live, names Beats, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Disney',
    company: 'The Walt Disney Company (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Mattel-Disney-Pixar-Story-Interactables/dp/B0FK1LT1WG',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names The Walt Disney Company (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nokia',
    company: 'Nokia Corporation (Finland)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/moblies/mobile-phones-smartphones/smartphones/nokia.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amazon Prime Video',
    company: 'Amazon (US)',
    tier: 'us-parent-rule',
    source: 'https://www.primevideo.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. US nationality: Amazon is an American company (primevideo.com read live). Boycotted under the US-nationality rule. Available in Egypt. Marked as a product of Amazon (row BX146-009): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spotify',
    company: 'Spotify AB (Sweden), parent Spotify Technology S.A. (Luxembourg)',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/boycott-spotify',
    checkedAt: '2026-12-05',
    note: 'Tier corrected from bds-priority to bds-grassroots on the dated BDS statement, which describes an organic boycott BDS endorses; verdict unchanged at YES. Owner field no longer names a list.',
    tierSource: 'transcript'
  },
  {
    brand: 'Warner Music',
    company: 'Warner Music Group (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.wmg.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Warner Music Group (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chipsy',
    company: 'PepsiCo (US - Chipsy is PepsiCo Egypt\'s chips brand; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Chipsy-Salt-Vinegar-Chips-45-56/dp/B0DX2HG69P',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript',
    prefixes: ['622103100']
  },
  {
    brand: 'Carrefour',
    company: 'Carrefour S.A. (France) - Carrefour Egypt is run by Majid Al Futtaim under franchise',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'Owner field now names the company instead of a list, and the basis quotes the guide\'s own entry for the brand. Tier and verdict unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zara',
    company: 'Inditex, S.A. (Spain) - Zara is the group\'s flagship brand',
    tier: 'bds-grassroots',
    source: 'https://www.bdsmovement.net/news/boycott-zara-dressing-apartheid-and-genocide',
    checkedAt: '2026-12-05',
    note: 'Tier corrected from bds-priority to bds-grassroots on the dated BNC statement; verdict unchanged at YES. Owner field no longer names a list.',
    tierSource: 'transcript'
  },
  {
    brand: 'Siemens',
    company: 'Siemens AG (Germany)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'Owner field now names the company instead of a list, and the basis quotes the guide\'s own entry for the brand. Tier and verdict unchanged. Duplicate row BX178-002 (Siemens home appliances) retired into this one and its sources merged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Intel',
    company: 'Intel Corporation (US)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'Owner field now names the company instead of a list, and the basis quotes the guide\'s own entry for the brand. Tier and verdict unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Caterpillar',
    company: 'Caterpillar Inc. (US)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/make-an-impact',
    checkedAt: '2026-12-05',
    note: 'Tier kept at bds-priority and the basis rewritten to cite the dated BDS page that actually calls the boycott; owner field no longer names a list.',
    tierSource: 'transcript'
  },
  {
    brand: 'Booking.com',
    company: 'Booking Holdings Inc. (the BDS guide names the parent as Booking Holdings (Netherlands))',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/bookingcom-stop-profiting-war-crimes',
    checkedAt: '2026-12-05',
    note: 'Tier corrected from bds-priority to bds-pressure on the BDS guide\'s own classification, basis rewritten to quote the guide\'s line; verdict unchanged at YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Airbnb',
    company: 'Airbnb, Inc. (US) - the BDS guide names Airbnb (US) among its pressure targets',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/deactivateairbnb',
    checkedAt: '2026-12-05',
    note: 'Tier corrected from bds-priority to bds-pressure on the BDS guide\'s own classification, basis rewritten to quote the guide\'s line; verdict unchanged at YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Expedia',
    company: 'Expedia Group, Inc. (US) - the BDS guide names Expedia (US) among its pressure targets',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'Tier corrected from bds-priority to bds-pressure on the BDS guide\'s own classification, basis rewritten to quote the guide\'s line; verdict unchanged at YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Facebook',
    company: 'Meta Platforms, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Meta Platforms, Inc. (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Instagram',
    company: 'Meta Platforms, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Meta Platforms, Inc. (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'WhatsApp',
    company: 'Meta Platforms, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Meta Platforms, Inc. (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Google',
    company: 'Google LLC / Alphabet Inc. (US)',
    tier: 'bds-pressure',
    source: 'https://about.google/company-info/',
    checkedAt: '2026-12-05',
    note: 'The repo copy had bo=no with tier=bds-pressure and a basis line claiming \'bds-priority as the row has shipped\', so the tier, the basis and the verdict each said something different. Corrected at the source: BDS\'s own guide puts Google in the pressure section, and an American company is YES by the US-nationality rule. Tier moved from us-parent-rule to bds-pressure in the same correction so the corpus and the app\'s tier agree; verdict was already YES in the corpus (BX392) and is unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'YouTube',
    company: 'Google LLC / Alphabet Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.google/company-info/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Google LLC / Alphabet Inc. (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'X',
    company: 'X Corp (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/X_Corp.',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX391-X-CORP, 2026-12-05): https://about.x.com/en, read in a browser (the fetcher returns only a script shell), is X Corp\'s own company site and its footer reads "(c) 2026 X Corp.", so the row no longer rests on a Wikipedia article. The owner string still reads "US company / registered Israeli subsidiary", which names no company; that placeholder is left for a separate decision across all 56 rows that carry it. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names X Corp (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Snapchat',
    company: 'Snap Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.snap.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Snap Inc. (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'LinkedIn',
    company: 'Microsoft Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.microsoft.com/en-us/about',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Microsoft Corporation (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amazon',
    company: 'Amazon.com, Inc. (US)',
    tier: 'bds-pressure',
    source: 'https://www.aboutamazon.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.amazon.com/, read live, names Amazon, so the row no longer rests on a marketplace listing alone. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Amazon.com, Inc. (US). Verdict untouched. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'TikTok',
    company: 'ByteDance Ltd (China)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516180353',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names ByteDance Ltd (China). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Telegram',
    company: 'Telegram FZ-LLC (Dubai) / Pavel Durov',
    tier: 'not-boycotted-verified',
    source: 'https://www.telegram.org/faq',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'SHEIN',
    company: 'Roadget Business Pte. Ltd. (Singapore) - SHEIN Group',
    tier: 'not-boycotted-verified',
    source: 'https://www.sheingroup.com/our-group',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Temu',
    company: 'PDD Holdings',
    tier: 'owner-ruling',
    source: 'https://www.temu.com/about-temu.html',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'AliExpress',
    company: 'Alibaba Group (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alibabagroup.com/en-US/about-alibaba-businesses-1747705938191581184',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philadelphia',
    company: 'Kraft Heinz (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kraftheinz.com/philadelphia',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lurpak',
    company: 'Arla Foods (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://albadeel.org/?s=%D9%84%D9%88%D8%B1%D8%A8%D8%A7%D9%83',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lindt',
    company: 'Lindt & Sprungli (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lindt-spruengli.com/company/history/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nike',
    company: 'Nike, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.nike.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Nike, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://about.nike.com/en instead of a company name, so the row sat outside its owner group; it now reads "Nike, Inc. (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Converse',
    company: 'Nike, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.nike.com/en/topics/converse',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'New Balance',
    company: 'New Balance Athletics, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.newbalance.com/our-purpose.html',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. New Balance keeps نيو بالانس only, so it stops matching Balance (بالانس). Original note: Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New Balance Athletics is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.newbalance.com/our-purpose.html instead of a company name, so the row sat outside its owner group; it now reads "New Balance Athletics, Inc. (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Skechers',
    company: 'Skechers U.S.A., Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.skechers.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Skechers U.S.A., Inc. is an American company - US-nationality rule. Has Egyptian retail (City Stars store directory). Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://about.skechers.com/ instead of a company name, so the row sat outside its owner group; it now reads "Skechers U.S.A., Inc. (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Under Armour',
    company: 'Under Armour, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.underarmour.com/en/our-company.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Under Armour is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://about.underarmour.com/en/our-company.html instead of a company name, so the row sat outside its owner group; it now reads "Under Armour, Inc. (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Reebok',
    company: 'Authentic Brands Group (US)',
    tier: 'bds-priority',
    source: 'https://corporate.authentic.com/press-releases/abg-finalizes-reebok',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Reebok is owned by Authentic Brands Group, an American company (ABG official acquisition release). Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://corporate.authentic.com/press-releases/abg-finalizes-reebok instead of a company name, so the row sat outside its owner group; it now reads "Authentic Brands Group (US)". The URL is kept in sources. Verdict untouched. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vans',
    company: 'VF Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Vans is a VF Corporation brand; VF is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.vfc.com/brands instead of a company name, so the row sat outside its owner group; it now reads "VF Corporation (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Timberland',
    company: 'VF Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Timberland is a VF Corporation brand (American). Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.vfc.com/brands instead of a company name, so the row sat outside its owner group; it now reads "VF Corporation (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'The North Face',
    company: 'VF Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. The North Face is a VF Corporation brand (American). Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.vfc.com/brands instead of a company name, so the row sat outside its owner group; it now reads "VF Corporation (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crocs',
    company: 'Crocs, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://investors.crocs.com/overview/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Crocs, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://investors.crocs.com/overview/ instead of a company name, so the row sat outside its owner group; it now reads "Crocs, Inc. (US)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'ASICS',
    company: 'ASICS Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://corp.asics.com/en/about_asics/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://corp.asics.com/en/about_asics/ instead of a company name, so the row sat outside its owner group; it now reads "ASICS Corporation (Japan)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fila',
    company: 'Misto Holdings (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mistoholdings.com/group/eng/history.do',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.mistoholdings.com/group/eng/history.do instead of a company name, so the row sat outside its owner group; it now reads "Misto Holdings (South Korea)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Decathlon',
    company: 'Decathlon (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.decathlon.media/fr_FR/a-propos',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.decathlon.media/fr_FR/a-propos instead of a company name, so the row sat outside its owner group; it now reads "Decathlon (France)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'MUJI',
    company: 'Ryohin Keikaku Co., Ltd. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ryohin-keikaku.jp/corporate/overview',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://www.ryohin-keikaku.jp/corporate/overview instead of a company name, so the row sat outside its owner group; it now reads "Ryohin Keikaku Co., Ltd. (Japan)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mango',
    company: 'Mango Fashion Group (Spain)',
    tier: 'not-boycotted-verified',
    source: 'https://mangofashiongroup.com/en/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX394-OWNER-NAMES, 2026-12-05): it held the citation URL https://mangofashiongroup.com/en/about-us instead of a company name, so the row sat outside its owner group; it now reads "Mango Fashion Group (Spain)". The URL is kept in sources. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Levi\'s',
    company: 'Levi Strauss & Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.levistrauss.com/who-we-are/company/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Calvin Klein',
    company: 'PVH Corp. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pvh.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Calvin Klein is a PVH Corp. brand; PVH is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tommy Hilfiger',
    company: 'PVH Corp. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pvh.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Tommy Hilfiger keeps its full Arabic name only. Original note: Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Tommy Hilfiger is a PVH Corp. brand (American). Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Champion',
    company: 'Hanesbrands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.champion.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Champion is a Hanesbrands brand; Hanesbrands is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Columbia',
    company: 'Columbia Sportswear Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.columbiasportswearcompany.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Columbia Sportswear is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Marks & Spencer',
    company: 'Marks & Spencer plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://corporate.marksandspencer.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'LC Waikiki',
    company: 'LC Waikiki (Taha Group, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://corporate.lcwaikiki.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Defacto',
    company: 'DeFacto (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://kurumsal.defacto.com/hakkimizda/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Koton',
    company: 'Koton (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://kurumsal.koton.com.tr/en/about-us/general-information/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Terranova',
    company: 'Teddy Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.teddy.it/en-us/brands/terranova',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Louis Vuitton',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dior',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sephora',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ray-Ban',
    company: 'EssilorLuxottica (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names EssilorLuxottica (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oakley',
    company: 'EssilorLuxottica (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names EssilorLuxottica (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fossil',
    company: 'Fossil Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.fossilgroup.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Fossil Group is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Michael Kors',
    company: 'Capri Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://capriholdings.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Michael Kors is owned by Capri Holdings, an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Guess',
    company: 'Guess?, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.guess.com/en-us/career-page.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Guess?, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Timex',
    company: 'Timex Group (US)',
    tier: 'us-parent-rule',
    source: 'https://timexgroup.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Timex Group is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Casio',
    company: 'Casio Computer Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.casio.co.jp/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Citizen',
    company: 'Citizen Watch Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.citizen.co.jp/global/index.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seiko',
    company: 'Seiko Group (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.seiko.co.jp/en/group/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Swatch',
    company: 'Swatch Group (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.swatchgroup.com/en/brands-companies',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rolex',
    company: 'Rolex SA / Wilsdorf Foundation (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.rolex.com/about-rolex',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.rolex.com/, read live, names Rolex, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chanel',
    company: 'Chanel Ltd (France, Wertheimer family)',
    tier: 'not-boycotted-verified',
    source: 'https://www.chanel.com/us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX362-BASIS-REPAIR-4, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Givenchy',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Guerlain',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Benefit Cosmetics',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Make Up For Ever',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kenzo',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Marc Jacobs',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bvlgari',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fendi',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Celine',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Loewe',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hublot',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'TAG Heuer',
    company: 'LVMH Moët Hennessy Louis Vuitton (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names LVMH Moët Hennessy Louis Vuitton (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Persol',
    company: 'EssilorLuxottica (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names EssilorLuxottica (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vogue Eyewear',
    company: 'EssilorLuxottica (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Vogue Eyewear keeps فوج آيوير only, so it stops matching Fogg (فوج). Original note: Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict w Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names EssilorLuxottica (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Flora',
    company: 'Pyramids Paper Mills S.A.E (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.flora.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cleopatra',
    company: 'Be Cleopatra factory (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://factorya.net/be_cleopatra',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Areej',
    company: 'Areej Aromatherapy (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://areejaromatherapy.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nespresso',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/coffee/nespresso',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tylenol',
    company: 'Kenvue (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Tylenol is a Kenvue brand; Kenvue is American and already boycotted - parent flips the brand. Sold in Egypt (egyptdwa pharmacy listing).',
    tierSource: 'transcript'
  },
  {
    brand: 'Benadryl',
    company: 'Kenvue (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Benadryl is a Kenvue brand; Kenvue is American and already boycotted - parent flips the brand. Sold in Egypt (egyptvitamins listing).',
    tierSource: 'transcript'
  },
  {
    brand: 'Enfamil',
    company: 'Reckitt Benckiser Group (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/us/our-brands/enfamil/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Reckitt Benckiser Group (UK). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Canada Dry',
    company: 'Keurig Dr Pepper (US)',
    tier: 'us-parent-rule',
    source: 'https://canadadry.ca/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Canada Dry is a Keurig Dr Pepper brand; KDP is an American company - US-nationality rule. Sold in Egypt (cstore-egy listing).',
    tierSource: 'transcript'
  },
  {
    brand: 'Moro',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Moro_(chocolate_bar)',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.mondelezinternational.com/amea/countries/, read live, names Moro, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Corona (chocolate)',
    company: 'Sami Saad / Sonid Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://ar.wikipedia.org/wiki/%D9%83%D9%88%D8%B1%D9%88%D9%86%D8%A7_(%D8%B4%D8%B1%D9%83%D8%A9)',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX393-CORONA, 2026-12-05): the Egyptian Businessmen’s Association record and two press pieces; no Sonid corporate site exists to cite. Verdict untouched. Duplicate resolved 2026-12-05: the corpus row and the bundled identity row name one company (Alexandria Confectionery & Chocolate = Sonid Group, Eng. Sami Saad); the corpus row wins and the bundled row is replaced, so the brand ships once.',
    tierSource: 'transcript'
  },
  {
    brand: 'Queen pasta',
    company: 'National Service Projects Organization (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.marefa.org/%D8%B4%D8%B1%D9%83%D8%A9_%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9_%D9%83%D9%88%D9%8A%D9%86',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Eti',
    company: 'Eti Gida (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.etietieti.com/company/group-companies/eti-gida',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Solen',
    company: 'Solen Cikolata (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.solen.com.tr/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nabulsi soap',
    company: 'Nabulsi Shaheen / Nablus Soap Co. (Palestine)',
    tier: 'not-boycotted-verified',
    source: 'https://nabulsishaheen.com/products/nabulsi-shaheen-100-olive-oil-soap-125g-traditional-natural-soap',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sinalco',
    company: 'Sinalco International (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://sinalco.com/imprint/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dorco',
    company: 'Dorco Co. (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dorco.co.kr/eng/main/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lavazza',
    company: 'Luigi Lavazza S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lavazzagroup.com/en/who-we-are.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Noon',
    company: 'Noon AD Holdings - Saudi PIF + Mohamed Alabbar (UAE/Saudi)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pif.gov.sa/en/our-investments/our-portfolio/noon-investment/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cairo Poultry',
    company: 'Cairo Poultry Company (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://www.cpg.com.eg/ar/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Egyptian Bimbo',
    company: 'Bisco Misr - HSA Group (Yemen/Gulf)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/bisco-masr/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hayat water',
    company: 'Mansour Group (Mansour Manufacturing & Distribution), Egypt',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/manufacturing/hayat-water/',
    checkedAt: '2026-12-05',
    note: 'Owner source replaced: the group\'s own portfolio page now carries the ownership, instead of a third-party bottling map. Verdict and tier unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al-Durra',
    company: 'Al-Durra family company (Jordan/Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://bashaier.net/companies-guide/7575/%D8%B4%D8%B1%D9%83%D8%A9-%D8%A7%D9%84%D8%AF%D8%B1%D8%A9-%D9%84%D9%84%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA-%D8%A7%D9%84%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fayrouz',
    company: 'Al Ahram Beverages - Heineken (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alahrambeverages.com/brands/fayrouz/',
    checkedAt: '2026-12-05',
    note: 'Basis rewritten (BX358, 2026-12-05) to what is actually true: Albadeel lists it, Al Ahram Beverages produces it, Pepsi-Cola Egypt sells and distributes it. The entry\'s production clause is wrong and is recorded as wrong; the listing is the ground the app\'s verdict rests on. Verdict unchanged (NO). Distribution does not become a corpus-wide boycott reason - R-01 already settles that a distributor is not a subsidiary.',
    tierSource: 'transcript'
  },
  {
    brand: 'Birell',
    company: 'Al Ahram Beverages - Heineken (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alahrambeverages.com/brands/birell/',
    checkedAt: '2026-12-05',
    note: 'Basis rewritten (BX358, 2026-12-05) to what is actually true: Albadeel lists it, Al Ahram Beverages produces it, Pepsi-Cola Egypt sells and distributes it. The entry\'s production clause is wrong and is recorded as wrong; the listing is the ground the app\'s verdict rests on. Verdict unchanged (NO). Distribution does not become a corpus-wide boycott reason - R-01 already settles that a distributor is not a subsidiary.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bake Stix',
    company: 'Edita Food Industries (Egypt, EGX: EFID)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/bake-stix/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiger Tail',
    company: 'Edita Food Industries (Egypt, EGX: EFID)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/tiger-tail/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sina Cola',
    company: 'Masrob / Sina Cola (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://sinacolaegy.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Siwa water',
    company: 'Siwa for Manufacturing & Development (Egypt, Marsa Matrouh)',
    tier: 'egypt-local-verified',
    source: 'https://www.madeinegyptgate.com/factories/%D8%B4%D8%B1%D9%83%D8%A9-%D8%B3%D9%8A%D9%88%D8%A9-%D9%84%D9%84%D8%AA%D8%B5%D9%86%D9%8A%D8%B9-%D9%88%D8%A7%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Royal Herbs',
    company: 'Royal Herbs (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://royalherbs.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Faragalla',
    company: 'Faragalla Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://faragalla.com/ar/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'GSK',
    company: 'GSK plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names GSK plc (UK). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Augmentin',
    company: 'GSK plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ventolin',
    company: 'GSK plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Novartis',
    company: 'Novartis (Switzerland)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515140994',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Novartis (Switzerland). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cataflam',
    company: 'Novartis AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515140994',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sanofi',
    company: 'Sanofi (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Sanofi (France). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Telfast',
    company: 'Sanofi SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Flagyl',
    company: 'Sanofi SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sandoz',
    company: 'Sandoz (Switzerland)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516691417',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Sandoz (Switzerland). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bristol-Myers Squibb',
    company: 'Bristol-Myers Squibb (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512730821',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Bristol-Myers Squibb (US). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Novo Nordisk',
    company: 'Novo Nordisk (Denmark)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511411142',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Novo Nordisk (Denmark). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Claritin',
    company: 'Bayer AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514081256',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Brufen',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dawaagate.com/medicine/brufen-600mg-30-tab',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Brufen is an Abbott Laboratories brand; Abbott is an American company - US-nationality rule. Sold in Egypt (dawaagate). Ownership citation added (BX388-OWNER-CITE-2, 2026-12-05): https://www.abbott.com/brufen, read live, names Brufen, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Congestal',
    company: 'EIPICO (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.eipico.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cetal',
    company: 'CID - Chemical Industries Development (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cid-pharma.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amoun',
    company: 'Amoun Pharmaceutical (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.amoun.com/ar',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pharco',
    company: 'Pharco Pharmaceuticals (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pharco.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Adol',
    company: 'Julphar (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://julphar.net/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pfizer',
    company: 'Pfizer Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pfizer.com/news/media-resources/press-kits/corporate-media-kit',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Pfizer is an American company - US-nationality rule. Widely sold in Egypt (agpharmacies).',
    tierSource: 'transcript'
  },
  {
    brand: 'MSD',
    company: 'Merck & Co. / MSD (US)',
    tier: 'us-parent-rule',
    source: 'https://www.msd.com/company-overview/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Merck & Co. (MSD) is an American company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Eli Lilly',
    company: 'Eli Lilly and Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.lilly.com/about',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Eli Lilly keeps its full Arabic name only. Original note: Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Eli Lilly is an American company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'AstraZeneca',
    company: 'AstraZeneca (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514020551',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names AstraZeneca (UK). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nexium',
    company: 'AstraZeneca plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514020551',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Roche',
    company: 'Roche (Switzerland)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512702374',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Roche (Switzerland). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Roaccutane',
    company: 'Roche Holding',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512702374',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tropicana',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tropicana.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hala oil',
    company: 'Arma Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.armagroupeg.com/ar/our_brands/%d9%87%d9%84%d8%a7/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crystal oil',
    company: 'Arma Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.banker.news/130180',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sadia',
    company: 'BRF S.A. (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sadia.com.br/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Big Cola',
    company: 'AJE Group (Peru)',
    tier: 'not-boycotted-verified',
    source: 'https://albadeel.org/?s=Big%20Cola',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fitness',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Fitness-Nestle-Breakfast-Cereal-375g/dp/B00I1HQ850',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tang',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/tang/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Protex',
    company: 'Colgate-Palmolive (US)',
    tier: 'us-parent-rule',
    source: 'https://www.colgatepalmolive.ro/brands/protex',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'BIC',
    company: 'Societe Bic (France)',
    tier: 'not-boycotted-verified',
    source: 'https://corporate.bic.com/fr-fr/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. BIC keeps بيك; Bake Rolls keeps بيك رولز. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict wa',
    tierSource: 'transcript'
  },
  {
    brand: 'Tefal',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Luminarc',
    company: 'Arc International (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.arc-intl.com/en/activities/consumer-goods/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pasabahce',
    company: 'Sisecam (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://b2b.pasabahce.com/en/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pyrex',
    company: 'Instant Brands / Corelle Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://pyrexhome.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Pyrex is owned by Corelle Brands / Instant Brands, an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Indesit',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.indesit.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Indesit is owned by Whirlpool Corporation, an American company (indesit.com) - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Universal',
    company: 'Universal Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.universalgroup.org/ar/warranty',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Carrier',
    company: 'Carrier Global Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.carrier.com/us/en/our-company/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Carrier Global is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'YORK',
    company: 'Johnson Controls (US)',
    tier: 'us-parent-rule',
    source: 'https://info.jci.com/york-equipment',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Trane',
    company: 'Trane Technologies (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tranetechnologies.com/en/index/company.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Trane Technologies is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Whirlpool',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.whirlpoolcorp.com/our-company.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Whirlpool Corporation is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gree',
    company: 'Gree Electric Appliances (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gree.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Daikin',
    company: 'Daikin Industries (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.daikin.co.jp/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zanussi',
    company: 'Electrolux Group (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.electroluxgroup.com/en/history-of-zanussi-a-reflection-of-the-italian-wonder-28262/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'White Point',
    company: 'White Point - El Abd (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://whitepointelabd.com/ar/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'LEGO',
    company: 'LEGO Group (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lego.com/en-us/aboutus/lego-group',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hero Baby',
    company: 'Hero Group (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hero-group.ch/en/hero-baby',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'HiPP',
    company: 'HiPP GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hipp.de/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hasbro',
    company: 'Hasbro, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://corporate.hasbro.com/en-us',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hasbro is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mattel',
    company: 'Mattel, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.mattel.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Mattel is an American company - US-nationality rule. Retails in Egypt on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vitabiotics',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Osteocare',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wellman',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Feroglobin',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seven Seas',
    company: 'Procter & Gamble (US)',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal',
    company: 'L\'Oreal (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names L\'Oreal (France). Verdict untouched. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Garnier',
    company: 'L\'Oreal SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maybelline',
    company: 'L\'Oreal SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'CeraVe',
    company: 'L\'Oreal SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiehl\'s',
    company: 'L\'Oreal SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Ordinary',
    company: 'The Estee Lauder Companies (US)',
    tier: 'us-parent-rule',
    source: 'https://theordinary.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. The Ordinary is owned by Estee Lauder (American) - US-nationality rule. Retails on amazon.eg. Arabic alias added (ذا أورديناري): Arabic product name read on an Egyptian retail or brand page (The Ordinary) - https://tdawi.com/ar_eg/brand/the-ordinary',
    tierSource: 'transcript'
  },
  {
    brand: 'Avon',
    company: 'Natura &Co (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.avon.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oriflame',
    company: 'Oriflame Cosmetics (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oriflame.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Body Shop',
    company: 'Natura &Co (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.thebodyshop.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shiseido',
    company: 'Shiseido Company (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.shiseido.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Prada Beauty',
    company: 'L\'Oreal SA (Prada beauty licence)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Extra',
    company: 'Mars Wrigley (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.mars.com/our-brands/mars-snacking',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Orbit',
    company: 'Mars Wrigley (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands/mars-snacking',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chiclets',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Band-Aid',
    company: 'Kenvue (US, ex-Johnson & Johnson)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/our-brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pond\'s',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Glow & Lovely',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Whisper',
    company: 'Procter & Gamble (US)',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Danone',
    company: 'Danone SA (France)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Activia',
    company: 'Danone SA',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Danette',
    company: 'Danone SA',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Alpro',
    company: 'Danone SA',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nutrilon',
    company: 'Danone SA (Nutricia)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search, and the row name repaired: the Arabic in the name was half-Latin (نوترilon) and would not have matched anything a user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jif',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ajax',
    company: 'Colgate-Palmolive (US)',
    tier: 'us-parent-rule',
    source: 'https://www.colgatepalmolive.com/en-us/brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toilet Duck',
    company: 'S.C. Johnson & Son (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Duck-Toilet-Liquid-Rimblock-Cleaner/dp/B015ZKLFHG',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.scjohnson.com/en/brands no longer returns readable text; replaced with https://ised-isde.canada.ca/cipo/trademark-search/0706390, https://www.lenzstaehelin.com/news-and-insights/browse-deals-and-cases/dealscases-detail/sc-johnson-acquired-duck-global-licensing-ag/, re-read live and checked that it names the brand. Basis corrected (BX382-SWAP2, 2026-12-05): the 2008 acquisition is marked in the line as the adviser\'s account rather than SC Johnson\'s own announcement, which is what it is.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vodafone Egypt',
    company: 'Vodafone Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vodafone.com/our-company',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Orange Egypt',
    company: 'Orange SA (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.orange.com/en/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Etisalat',
    company: 'e& (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.eand.ae/en/c/etisalat-corporation.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'WE',
    company: 'Telecom Egypt (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://te.eg/en/personal/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Otlob',
    company: 'Delivery Hero (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/about/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Swvl',
    company: 'Swvl Holdings (Egypt/UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.swvl.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'inDrive',
    company: 'inDrive (international, ex-Russian)',
    tier: 'not-boycotted-verified',
    source: 'https://indrive.com/company',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'DiDi',
    company: 'DiDi Global (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.didiglobal.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bosch',
    company: 'Robert Bosch GmbH (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515884294',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names Robert Bosch GmbH (Germany). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'De\'Longhi',
    company: 'De\'Longhi Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.delonghigroup.com/en/group/profile',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Black+Decker',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.stanleyblackanddecker.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Black+Decker is a Stanley Black & Decker brand; the company is American - US-nationality rule. Retails on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bosch home appliances',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513102178',
    checkedAt: '2026-12-05',
    note: 'BX375-CITE, 2026-12-05: added the appliance business\'s own Israeli company (BSH Home Appliances Ltd, 513102178) beside the group entity the row already cited, and the line now says which record is which. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names BSH Hausgeräte GmbH (Germany, Bosch group). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gaggenau',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'NEFF',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Owner field corrected (BX392-TIER-LABELS, 2026-12-05): it read "US company / registered Israeli subsidiary", which named no company; it now names BSH Hausgeräte GmbH (Germany, Bosch group). Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Thermador',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Balay',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Constructa',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pitsos',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Profilo',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Junker',
    company: 'BSH Hausgeräte GmbH (Germany, Bosch group)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mercedes-Benz',
    company: 'Mercedes-Benz Group (Germany) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515501302',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Registered Israeli entity: Mercedes Benz Research & Development Tel Aviv Ltd (515501302, read live) - own Israeli operations. Boycotted. Official Egypt site mercedes-benz.com.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Volkswagen',
    company: 'Volkswagen Group (Germany) - Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. \'Konnect With the Volkswagen Group Ltd\' (515802825, read live in the Israeli register) is the VW Group\'s own Israeli entity (Konnect innovation hub) - own operations in Israel. Official Egypt site vw-eg.com.',
    tierSource: 'transcript'
  },
  {
    brand: 'MG',
    company: 'SAIC Motor (China) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515886539',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Registered Israeli entity: Saic Motor Innovation Center (Israel) Ltd (515886539, read live) - SAIC\'s own Israeli operation. Official Egypt site mgmotor.com.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toyota',
    company: 'Toyota Motor Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://toyota.com.eg/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hyundai',
    company: 'Hyundai Motor Company (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://hyundai-egypt.net/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nissan',
    company: 'Nissan Motor Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://en.nissan.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Renault',
    company: 'Renault Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://renault.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'BMW',
    company: 'BMW Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bmw-egypt.com/en/index.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Suzuki',
    company: 'Suzuki Motor Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://suzukiegypt.net/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mitsubishi',
    company: 'Mitsubishi Motors (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mitsubishimotors-eg.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'BYD',
    company: 'BYD Company (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.byd-egypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chery',
    company: 'Chery Automobile (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.chery-eg.com/en/find_us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Peugeot',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.peugeot-eg.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fiat',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.fiat.com.eg/en/tools/contattaci',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Opel',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.peugeot-eg.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Skoda',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Skoda is a VW Group brand; \'Konnect With the Volkswagen Group Ltd\' (515802825, read live) is VW\'s own Israeli entity - parent flips the brand. Official Egypt site skoda-egypt.com.',
    tierSource: 'transcript'
  },
  {
    brand: 'Porsche',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Porsche is a VW Group brand; VW\'s own Israeli entity (515802825, read live) flips the parent and its brands. Official Egypt site porsche.com/middle-east/_egypt_.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seat',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Seat/Cupra are VW Group brands; VW\'s own Israeli entity (515802825, read live) - parent flips. Arabic alias added (سيات، كوبرا): Arabic rendering read from the Arabic Wikipedia article titled سيات - https://ar.wikipedia.org/wiki/%D8%B3%D9%8A%D8%A7%D8%AA',
    tierSource: 'transcript'
  },
  {
    brand: 'Bentley',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bentley is a VW Group brand; VW\'s own Israeli entity (515802825) - parent flips. Arabic alias added (بنتلي): Arabic rendering read from the Arabic Wikipedia article titled بنتلي - https://ar.wikipedia.org/wiki/%D8%A8%D9%86%D8%AA%D9%84%D9%8A',
    tierSource: 'transcript'
  },
  {
    brand: 'Lamborghini',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Lamborghini is a VW Group brand; VW\'s own Israeli entity (515802825) - parent flips.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ford',
    company: 'Ford Motor Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.fordegypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ford is an American company - US-nationality rule. Official Egypt site fordegypt.com.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chevrolet',
    company: 'General Motors (US)',
    tier: 'us-parent-rule',
    source: 'https://www.chevroletarabia.com/eg-en',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Chevrolet is a GM brand; General Motors is American - US-nationality rule. Official Egypt site chevroletarabia.com/eg-en.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cadillac',
    company: 'General Motors (US)',
    tier: 'us-parent-rule',
    source: 'https://www.cadillacarabia.com/eg-en/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Cadillac is a GM brand; GM is American - US-nationality rule. Official Egypt site cadillacarabia.com/eg-en.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tesla',
    company: 'Tesla, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://sayaratelyoum.com/tesla-egypt-prices-models-official-dealer',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Tesla is an American company - US-nationality rule. Sold in Egypt through an official dealer channel (Egyptian auto-press coverage).',
    tierSource: 'transcript'
  },
  {
    brand: 'Jeep',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jeep.com/eg/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dodge',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dodge.com/eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Citroen',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.citroen-eg.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Alfa Romeo',
    company: 'Stellantis (Netherlands/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alfaromeo.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'MINI',
    company: 'BMW Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bmw-egypt.com/en/index.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lexus',
    company: 'Toyota Motor Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lexus.com.eg/ar',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Infiniti',
    company: 'Nissan Motor Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://en.nissan.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Volvo',
    company: 'Geely / Volvo Cars (Sweden-China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.volvocars.com/en-eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Land Rover',
    company: 'JLR - Tata Motors (India)',
    tier: 'not-boycotted-verified',
    source: 'https://www.landrover-egypt.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Geely',
    company: 'Geely Automobile (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.geely.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Changan',
    company: 'Changan Automobile (China)',
    tier: 'not-boycotted-verified',
    source: 'https://changan.com.eg/en/landing/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Haval',
    company: 'GWM - Great Wall Motor (China)',
    tier: 'not-boycotted-verified',
    source: 'https://greatwall.eg/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jetour',
    company: 'Jetour (Chery group, China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jetouregypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Emirates',
    company: 'The Emirates Group (UAE) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516253515',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Accor',
    company: 'Accor SA (France) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Movenpick',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Moevenpick is an Accor brand; Accor has registered Israeli entities (514774603, 515633360, read live) - parent flips the brand. Hotels in Egypt (Cairo, Aswan, Luxor, Sharm). Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rixos',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Rixos is an Accor brand; Accor registered Israeli entities (514774603) - parent flips. Rixos hotels operate in Egypt (Sharm, Makadi).',
    tierSource: 'transcript'
  },
  {
    brand: 'Novotel',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hilton',
    company: 'Hilton Worldwide (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hilton.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hilton is an American company - US-nationality rule. Operates in Egypt (Ramses Hilton, Hilton Pyramids, Red Sea resorts).',
    tierSource: 'transcript'
  },
  {
    brand: 'Marriott',
    company: 'Marriott International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.marriott.com/default.mi',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Marriott is an American company - US-nationality rule. Operates in Egypt (Cairo Marriott, Sheraton, Renaissance).',
    tierSource: 'transcript'
  },
  {
    brand: 'Hyatt',
    company: 'Hyatt Hotels Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hyatt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hyatt is an American company - US-nationality rule. Israeli registry search read live: collisions only (Fountain Hotels 512256629, Issta Hotels 514110824, Tyson Hotels 514152735).',
    tierSource: 'transcript'
  },
  {
    brand: 'Wyndham',
    company: 'Wyndham Hotels & Resorts (US)',
    tier: 'us-parent-rule',
    source: 'https://www.wyndhamhotels.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Wyndham is an American company - US-nationality rule. (Registry hit \'Windiam Israel Ltd\' 513563403 not relied on.)',
    tierSource: 'transcript'
  },
  {
    brand: 'Best Western',
    company: 'Best Western Hotels & Resorts (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bestwestern.com/en_US.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Best Western is an American hotel group - US-nationality rule. Operates in Egypt. Arabic alias added (بست ويسترن): Arabic rendering read from the Arabic Wikipedia article titled بست ويسترن - https://ar.wikipedia.org/wiki/%D8%A8%D8%B3%D8%AA_%D9%88%D9%8A%D8%B3%D8%AA%D8%B1%D9%86',
    tierSource: 'transcript'
  },
  {
    brand: 'EgyptAir',
    company: 'EgyptAir (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.egyptair.com/en/Pages/default.aspx/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Air Cairo',
    company: 'Air Cairo (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://aircairo.com/en-eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nile Air',
    company: 'Nile Air (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.nileair.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'FlyEgypt',
    company: 'FlyEgypt (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.flyegypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Qatar Airways',
    company: 'Qatar Airways (Qatar, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.qatarairways.com/en/homepage.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Etihad Airways',
    company: 'Etihad Airways (UAE, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.etihad.com/en-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Saudia',
    company: 'Saudia (Saudi Arabia, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://careers.saudia.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Turkish Airlines',
    company: 'Turkish Airlines (Turkey, state-owned majority)',
    tier: 'not-boycotted-verified',
    source: 'https://www.turkishairlines.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'IHG',
    company: 'InterContinental Hotels Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ihg.com/hotels/us/en/reservation',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Steigenberger',
    company: 'H-R International (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://hrewards.com/en/steigenberger-hotels-resorts',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rotana',
    company: 'Rotana Hotel Management (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.rotana.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jaz Hotels',
    company: 'Travco Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://travco.com/en/affiliated-companies/jaz-hotel-group',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunrise Resorts',
    company: 'Sunrise Resorts & Cruises (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.sunrise-resorts.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pickalbatros',
    company: 'Pickalbatros Hotels (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.pickalbatros.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tolip Hotels',
    company: 'Tolip Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://tolipgroup.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pyramisa',
    company: 'Pyramisa Hotels (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.pyramisahotels.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Agoda',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/agoda/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Agoda is a Booking Holdings brand (bookingholdings.com); Booking Holdings is American and Booking.com is already rowed YES - US-nationality rule. Arabic alias added (أجودا): Arabic rendering read from the Arabic Wikipedia article titled أجودا - https://ar.wikipedia.org/wiki/%D8%A3%D8%AC%D9%88%D8%AF%D8%A7',
    tierSource: 'transcript'
  },
  {
    brand: 'Priceline',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/priceline/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'KAYAK',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/kayak/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Trivago',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://company.trivago.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Trivago is an Expedia Group company (company.trivago.com); Expedia is American and already rowed YES - parent flips. Arabic alias added (تريفاجو): Arabic rendering read from the Arabic Wikipedia article titled تريفاجو - https://ar.wikipedia.org/wiki/%D8%AA%D8%B1%D9%8A%D9%81%D8%A7%D8%AC%D9%88',
    tierSource: 'transcript'
  },
  {
    brand: 'Hotels.com',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hotels.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hotels.com is an Expedia Group brand; American parent, already boycotted - parent flips. Arabic alias added (فنادق.كوم): Arabic rendering read from the Arabic Wikipedia article titled فنادق.كوم - https://ar.wikipedia.org/wiki/%D9%81%D9%86%D8%A7%D8%AF%D9%82.%D9%83%D9%88%D9%85',
    tierSource: 'transcript'
  },
  {
    brand: 'Vrbo',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vrbo.com/lp/b/about',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hertz',
    company: 'Hertz Global Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hertz.com/us/en',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hertz is an American car-rental company - US-nationality rule. Operates in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Budget',
    company: 'Avis Budget Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.avis.com/en/home',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Trip.com',
    company: 'Trip.com Group (China)',
    tier: 'not-boycotted-verified',
    source: 'https://group.trip.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Glovo',
    company: 'Delivery Hero (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/brands/glovo/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sixt',
    company: 'Sixt SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://about.sixt.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Europcar',
    company: 'Europcar Mobility Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.europcar-mobility-group.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clorets',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunlight',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pepsodent',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sting',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://www.stingenergy.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hell',
    company: 'Hell Energy (Hungary)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hellenergy.com/hu/rolunk/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mega ice cream',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.talabat.com/ar/egypt/talabat-mart/product/%D9%86%D8%B3%D8%AA%D9%84%D9%87-%D9%85%D9%8A%D8%AC%D8%A7-%D8%A2%D9%8A%D8%B3-%D9%83%D8%B1%D9%8A%D9%85-%D8%B4%D9%88%D9%83%D9%88%D9%84%D8%A7%D8%AA%D8%A9-%D8%B9%D9%84%D9%89-%D8%B9%D8%B5%D8%A7%D8%8C-95-%D9%85%D9%84/s/900297',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Google Pixel',
    company: 'Google LLC (US)',
    tier: 'us-parent-rule',
    source: 'https://store.google.com/us/?hl=en-US',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Pixel is Google\'s phone line; Google is an American company - US-nationality rule. Retails on amazon.eg. Arabic alias added (جوجل): Arabic alias already carried by the same brand row BX146-004 - https://about.google/company-info/ Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Google (row BX146-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bose',
    company: 'Bose Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bose.com/about',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bose is an American company - US-nationality rule. Israeli registry search read live: collisions only (Rubi Boss 511269854, Boss Advanced Technologies 513180489). Retails on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'OnePlus',
    company: 'OnePlus / BBK Electronics (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oneplus.com/global',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Anker',
    company: 'Anker Innovations (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.anker-in.com/?locale=en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'H&M',
    company: 'Hennes & Mauritz AB (Sweden)',
    tier: 'owner-ruling',
    source: 'https://eg.hm.com/en/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Adidas',
    company: 'adidas AG (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.adidas.com.eg/en',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Puma',
    company: 'Puma SE (Germany)',
    tier: 'bds-priority',
    source: 'https://eg.puma.com/en-eg',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Official BDS target (Puma - sponsorship of Israeli football clubs); Ahmed confirmed Puma boycotted. Official Egypt site eg.puma.com.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hugo Boss',
    company: 'Hugo Boss AG (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.hugoboss.com/eg/en/home',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'IKEA',
    company: 'IKEA / Ingka Group (Netherlands/Sweden)',
    tier: 'owner-ruling',
    source: 'https://www.ikea.com/eg/en/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ralph Lauren',
    company: 'Ralph Lauren Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ralphlauren.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ralph Lauren is an American company - US-nationality rule. Sold in Egypt through retail (Cairo Festival City, Mall of Egypt).',
    tierSource: 'transcript'
  },
  {
    brand: 'Coach',
    company: 'Tapestry, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coach.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Coach is a Tapestry brand; Tapestry is American - US-nationality rule. Sold in Egypt through retail.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gap',
    company: 'Gap Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.gap.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Gap Inc. is an American company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lacoste',
    company: 'MF Brands Group (Switzerland/France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lacoste.com.eg/en/home',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Diesel',
    company: 'OTB Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://diesel.com/en-us/diesel/about-diesel.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Uniqlo',
    company: 'Fast Retailing (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.uniqlo.com/us/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Primark',
    company: 'Associated British Foods (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.primark.com/en-us',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'C&A',
    company: 'C&A (Belgium/Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.c-and-a.com/eu/en/shop',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Splash',
    company: 'Landmark Group (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://helpeg.babyshopstores.com/en/support/solutions/folders/44001228847',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'KFC',
    company: 'Americana Group franchise (Yum! Brands US brand)',
    tier: 'egypt-boycott-americana',
    source: 'https://egypt.kfc.me/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Five Guys',
    company: 'Five Guys Enterprises (US)',
    tier: 'us-parent-rule',
    source: 'https://www.talabat.com/egypt/restaurant/680271/five-guys-assiut-university?aid=7242',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Five Guys is an American chain - US-nationality rule. Operating in Egypt (Talabat listing). Arabic alias added (فايف قايز): Arabic rendering read from the Arabic Wikipedia article titled فايف قايز - https://ar.wikipedia.org/wiki/%D9%81%D8%A7%D9%8A%D9%81_%D9%82%D8%A7%D9%8A%D8%B2 Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.fiveguys.com/, read live, names Five Guys, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pizza Inn',
    company: 'Pizza Inn (US)',
    tier: 'us-parent-rule',
    source: 'https://www.menuegypt.com/pizza-inn',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Pizza Inn is an American chain - US-nationality rule. Operating in Egypt (Menu Egypt listing). Arabic alias added (بيتزا إن): Arabic product name read on an Egyptian retail or brand page (Pizza Inn) - https://franchisingeg.com/article/878/afttah-mtaam-byatza-n-l-wal-mrha-balqaahrha/',
    tierSource: 'transcript'
  },
  {
    brand: 'Cilantro',
    company: 'Delicious Inc. (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://cilantro.cafe/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seoudi',
    company: 'Seoudi Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://seoudisupermarket.com/en/coffee-cocoa',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://seoudisupermarket.com/en, read live, names Seoudi, so the row no longer rests on a marketplace listing alone. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://seoudisupermarket.com/en, read live, names Seoudi, so the row no longer rests on a marketplace listing alone. Ownership citation added (BX390-OWNER-CITE-4, 2026-12-05): https://www.seoudi.com/ (names Seoudi Investment Group), read live, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tim Hortons',
    company: 'Restaurant Brands International (Canada) / Tim Hortons (Canada)',
    tier: 'owner-ruling',
    source: 'https://linkedin.com/company/tim-hortons-mena',
    checkedAt: '2026-12-05',
    note: 'Owner ruling 05/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nando\'s',
    company: 'Nando\'s (South Africa)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nandos.com/world/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'illy',
    company: 'illycaffe (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.illy.com/en-us',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. illy stops matching إيلي ليلي (Eli Lilly). Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict wa',
    tierSource: 'transcript'
  },
  {
    brand: 'Barclays',
    company: 'Barclays plc (UK) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515501807',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Deutsche Bank',
    company: 'Deutsche Bank AG (Germany) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512046053',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'UBS',
    company: 'UBS Group (Switzerland) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512515081',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Citibank',
    company: 'Citigroup (US)',
    tier: 'us-parent-rule',
    source: 'https://www.citi.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Citigroup is American - US-nationality rule. Operates in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'J.P. Morgan',
    company: 'JPMorgan Chase (US)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/515097582',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. JPMorgan Chase is American; also has J.P. Morgan Israel Limited (515097582, read live). US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bank of America',
    company: 'Bank of America Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bankofamerica.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bank of America is American - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Morgan Stanley',
    company: 'Morgan Stanley (US)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513065219',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Morgan Stanley is American; also has Morgan Stanley (Israel) Limited (513065219, read live). US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Goldman Sachs',
    company: 'The Goldman Sachs Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.goldmansachs.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Goldman Sachs is American - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Visa',
    company: 'Visa Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.visa.com/en-us',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Visa is an American company - US-nationality rule. Cards issued across Egyptian banks.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mastercard',
    company: 'Mastercard Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mastercard.com/us/en.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Mastercard is American - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'PayPal',
    company: 'PayPal Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.paypal.com/us/home',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. PayPal is American - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'HSBC',
    company: 'HSBC Holdings (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hsbc.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. HSBC stops matching إتش بي, which belongs to HP. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict wa',
    tierSource: 'transcript'
  },
  {
    brand: 'Standard Chartered',
    company: 'Standard Chartered plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sc.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'QNB',
    company: 'QNB Group (Qatar)',
    tier: 'not-boycotted-verified',
    source: 'https://www.qnb.com/sites/qnb/qnbqatar/page/en/en-home.html',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Emirates NBD',
    company: 'Emirates NBD (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.emiratesnbd.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'ADIB',
    company: 'Abu Dhabi Islamic Bank (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.adib.ae/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bank Faisal',
    company: 'Faisal Islamic Bank (Egypt/Sudan)',
    tier: 'egypt-local-verified',
    source: 'https://www.faisalbank.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Baraka Bank Egypt',
    company: 'Al Baraka Banking Group (Bahrain)',
    tier: 'not-boycotted-verified',
    source: 'https://www.albaraka.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source upgraded from plain http to https and re-read live today: Al Baraka Bank Egypt’s own site, read live over https today.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bank Audi',
    company: 'Bank Audi (Lebanon)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bankaudi.com.lb/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'NBK',
    company: 'National Bank of Kuwait (Kuwait)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nbk.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mashreq',
    company: 'Mashreq (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mashreq.com/en/uae/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bank of Alexandria',
    company: 'Intesa Sanpaolo (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alexbank.com/en/retail/our-group/who-we-are/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'National Bank of Egypt',
    company: 'National Bank of Egypt (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.nbe.com.eg/nbe/e/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Banque Misr',
    company: 'Banque Misr (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.banquemisr.com/?sc_lang=ar-EG.',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'CIB Egypt',
    company: 'Commercial International Bank (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cibeg.com/en/institutional/enterprise-and-government-entities',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fawry',
    company: 'Fawry (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.fawry.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Meeza',
    company: 'Meeza - Egyptian Banks Company (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://meeza-eg.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mo\'men',
    company: 'Mo\'men Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://momen-restaurant.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cook Door',
    company: 'Cook Door (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cookdoor.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Buffalo Burger',
    company: 'Buffalo Burger (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://buffaloburger.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pizza King',
    company: 'Pizza King Egypt (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pizzaking-eg.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'TBS - The Bakery Shop',
    company: 'TBS (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.tbsfresh.com/about-1',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spinneys Egypt',
    company: 'RMBV North Africa Fund III (Netherlands-managed private equity fund) - bought 100% from TRG, completed 2026',
    tier: 'not-boycotted-verified',
    source: 'https://www.linkedin.com/posts/rmbvpe_privateequity-developmentfinance-egypteconomy-activity-7423967456647405568-0skr',
    checkedAt: '2026-12-05',
    note: 'Verdict corrected YES to NO (BX364-SPINNEYS, 2026-12-05). The row had been YES because the seller TRG still owned the company while the RMBV sale awaited clearance. The ECA approved the sale on 6 December 2025 and it has closed: RMBV calls Spinneys Egypt its portfolio company in a post dated 2 February 2026, and reporting states the acquisition completed. A stale YES is a wrong answer a user acts on, so this is its own patch rather than part of the basis repair.',
    tierSource: 'transcript'
  },
  {
    brand: 'Metro Market',
    company: 'Mansour Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/retail/metro/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kheir Zaman',
    company: 'Mansour Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/kheir-zaman/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fathalla',
    company: 'Fathalla Markets (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.fathallamarket.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Awlad Ragab',
    company: 'Awlad Ragab (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.awladragab.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'HyperOne',
    company: 'HyperOne (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://hyper.one/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kazyon',
    company: 'Kazyon (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://disclosures.ifc.org/project-detail/SII/49989/kazyon-debt-i',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lulu Hypermarket',
    company: 'Lulu Group International (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.luluhypermarket.com/en-eg',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Choithram',
    company: 'Choithram Group (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://choithramsgcc.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Ezaby Pharmacies',
    company: 'El Ezaby (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://elezabypharmacy.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seif Pharmacies',
    company: 'Seif Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://seif-online.com/en/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Seif Pharmacies stops matching the bare سيف that belongs to Cif. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict wa',
    tierSource: 'transcript'
  },
  {
    brand: 'Yodawy',
    company: 'Yodawy (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.yodawy.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chefaa',
    company: 'Chefaa (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://chefaa.com/eg-en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dar Al Fouad',
    company: 'Alameda Healthcare (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://alameda-hc.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Mokhtabar',
    company: 'Al Mokhtabar Labs (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://almokhtabar.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Borg Labs',
    company: 'Al Borg Diagnostics (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://alborglab.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gold\'s Gym Egypt',
    company: 'Gold\'s Gym (US) franchise',
    tier: 'us-parent-rule',
    source: 'https://goldsgymegypt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Gold\'s Gym is an American brand operating in Egypt under franchise - franchises of American brands are boycotted under the criteria.',
    tierSource: 'transcript'
  },
  {
    brand: 'Anytime Fitness Egypt',
    company: 'Anytime Fitness (US) franchise',
    tier: 'us-parent-rule',
    source: 'https://www.anytimefitness.com/locations/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Corelle',
    company: 'Corelle Brands / Instant Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://pyrexhome.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tupperware',
    company: 'Tupperware Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tupperware-Ultimate-Silicone-4-Bag-Storage/dp/B0D2MTRX21',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Tupperware is an American company - US-nationality rule. Israeli registry search read live: collisions only (Target Home Houseware 515344026, Soltam-Radad 515360188). Retails on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ashley Furniture',
    company: 'Ashley Furniture Industries (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Signature-Design-Ashley-Macleary-Modern/dp/B09BDFTQF5',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ashley Furniture is an American company - US-nationality rule. Registry collisions only (Ashley diamonds 511501215, Ashlei Isr 512763558). Retails on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Moulinex',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rowenta',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Krups',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lock&Lock',
    company: 'Lock&Lock Co. (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/LocknLock-Lock-HPL520-Container-Liter/dp/B00F4PEAUC',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zwilling',
    company: 'Zwilling J.A. Henckels (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/ZWILLING-30723-261-Zwilling-Pollux-Schinkenmesser/dp/B00015M7GE',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'WMF',
    company: 'WMF Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/WMF-Induction-Cromargan-Stainless-Stackable/dp/B08GM9QBLH',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fissler',
    company: 'Fissler GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Fissler-9-Piece-Stainless-Steel-Cookware/dp/B003TJMSB8',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wilson',
    company: 'Wilson Sporting Goods Co. / Amer Sports (US-founded, US brand)',
    tier: 'us-parent-rule',
    source: 'https://www.amersports.com/brands/wilson/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spalding',
    company: 'Spalding / Fruit of the Loom Inc. (Berkshire Hathaway, US)',
    tier: 'us-parent-rule',
    source: 'https://www.fotlinc.com/our-brands/spalding/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Spalding is an American sporting-goods brand owned by Fruit of the Loom (Berkshire Hathaway, US) - US-nationality rule. Registry search read live: no Spalding company in the register.',
    tierSource: 'transcript'
  },
  {
    brand: 'Umbro',
    company: 'Umbro / Iconix International (US)',
    tier: 'us-parent-rule',
    source: 'https://iconixbrand.com/umbro/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Umbro has been owned by Iconix Brand Group (American, New York) since 2012 - US-nationality rule. Kit is sold in Egypt through licensees, which is a franchise-type arrangement and does not change the ruling.',
    tierSource: 'transcript'
  },
  {
    brand: 'Prince',
    company: 'Prince Global Sports / Authentic Brands Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/authentic-brands-group-propels-prince-sports-throughout-the-globe-with-key-operating-partners-166404106.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'HEAD',
    company: 'HEAD Sport GmbH (Austria)',
    tier: 'not-boycotted-verified',
    source: 'https://www.head.com/en_US/imprint',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Babolat',
    company: 'Babolat VS (France, family-owned, Lyon)',
    tier: 'not-boycotted-verified',
    source: 'https://www.babolat.com/us/news-articles-blog-living-heritage-company/living-heritage-company.html',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molten',
    company: 'Molten Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.molten.co.jp/corporate/en/about/outline/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yonex',
    company: 'Yonex Co., Ltd. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yonex.co.jp/en/company/info/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'arena',
    company: 'arena S.p.A. (Italy, Societa Benefit)',
    tier: 'not-boycotted-verified',
    source: 'https://about.arenasport.com/en/headquarter-local-offices/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kappa',
    company: 'BasicNet S.p.A. (Italy, Turin)',
    tier: 'not-boycotted-verified',
    source: 'https://www.kappa.com/pages/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lotto',
    company: 'Lotto Sport Italia S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lotto.it/en-eu/pages/history',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX363-BASIS-REPAIR-5, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept in the line so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Speedo',
    company: 'Speedo / Pentland Brands (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://pentlandbrands.com/where-to-find-us/',
    checkedAt: '2026-12-05',
    note: 'Speedo lead settled negative on 2026-12-05 at main\'s request: the owner\'s own office list shows no Israeli entity and no filing links the Ra\'anana Pentland Ltd to Pentland Brands. The Israeli sponsorship is kept in the line as context so a reviewer meets it here.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kotn',
    company: 'Kotn Inc. (Canada, Toronto)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/Kotn',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cottonil',
    company: 'Cottonil Misr (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cottonilonline.com/blogs/news/cottonil-misr-company',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Town Team',
    company: 'Town Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://townteam.com/pages/about-town-team',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ravin',
    company: 'CITCO LLC (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://shop.iravin.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mobaco',
    company: 'Mobaco Cottons (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mobaco.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Concrete',
    company: 'Concrete Fashion Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://concrete.store/concrete-the-company/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dice',
    company: 'Dice (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dice.eg/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dalydress',
    company: 'SETA Textiles, owned by Ezdehar Management and Gemini Holding (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dalydress.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crayola',
    company: 'Crayola LLC / Hallmark Cards (US)',
    tier: 'us-parent-rule',
    source: 'https://www.crayola.com/company',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Crayola LLC (Easton, Pennsylvania) has been part of Hallmark Cards, an American company, since 1984 - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Graco',
    company: 'Graco / Newell Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.newellbrands.com/our-brands/graco',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Graco is a Newell Brands (American) brand - US-nationality rule. Note: Graco the baby-gear brand is unrelated to Graco Inc., the US fluid-handling company.',
    tierSource: 'transcript'
  },
  {
    brand: 'Playmobil',
    company: 'geobra Brandstatter Stiftung & Co. KG / Horst Brandstatter Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.playmobil.com/de-de/content/p_impressum/P_IMPRESSUM.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ravensburger',
    company: 'Ravensburger AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ravensburger-gruppe.de/en/about-ravensburger/index.html',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spin Master',
    company: 'Spin Master Corp. (Canada, Toronto)',
    tier: 'not-boycotted-verified',
    source: 'https://www.spinmaster.com/en-US/corporate',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'VTech',
    company: 'VTech Holdings Limited (Hong Kong)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/VTech',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.vtech.com/, read live, names VTech, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Joie',
    company: 'Allison Baby UK Limited (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://joiebaby.com/uk/modern-slavery-act-statement',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Joie stops matching the bare جوي that belongs to Joy detergent and Kinder Joy. Original note: Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict',
    tierSource: 'transcript'
  },
  {
    brand: 'NUK',
    company: 'MAPA GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://mapa.de/nuk',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tommee Tippee',
    company: 'Mayborn Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mayborngroup.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'LG',
    company: 'LG Electronics (South Korea)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lg.com/il',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'BNP Paribas',
    company: 'BNP Paribas (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://banksdaily.com/info/bnpparibas-israel',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fitness First',
    company: 'Fitness First brand, MENA franchise held by Landmark Group (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://gulfnews.com/business/markets/landmark-group-acquires-fitness-first-franchise-1.691062',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Puig',
    company: 'Puig S.L. (Spain, family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.puig.com/en/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Softlan',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://theeurostore24.com/softlan-fabric-softener',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bref',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/bref-27602',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fa',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.de/marken-und-unternehmensbereiche/fa-42150',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'tesa',
    company: 'tesa SE / Beiersdorf AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.beiersdorf.com/brands/tesa',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domex',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.hul.co.in/brands/home-care/domex/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scott',
    company: 'Kimberly-Clark (US)',
    tier: 'us-parent-rule',
    source: 'https://www.scottbrand.com/en-us/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Scott is a Kimberly-Clark (American) tissue brand - US-nationality rule, same parent as Kleenex and Kotex which are already rowed YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zewa',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tork',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Plenty',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cushelle',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Macleans',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://macleans.co.uk/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Simple',
    company: 'Unilever (UK/Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.co.uk/brands/beauty-wellbeing/simple/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Carex',
    company: 'PZ Cussons plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pzcussons.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Imperial Leather',
    company: 'PZ Cussons plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pzcussons.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Coca-Cola',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-colacompany.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.coca-cola.com/eg/en no longer returns readable text; replaced with https://www.coca-colacompany.com/brands, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sprite',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/us/en/brands/sprite',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.coca-cola.com/eg/en no longer returns readable text; replaced with https://www.coca-cola.com/us/en/brands/sprite, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fanta',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/us/en/brands/fanta',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.coca-cola.com/eg/en no longer returns readable text; replaced with https://www.coca-cola.com/us/en/brands/fanta, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Twirl',
    company: 'Mondelez International (US) - Cadbury',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunbites',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/brands/sunbites',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.pepsico.com/our-brands no longer returns readable text; replaced with https://www.pepsico.com/brands/sunbites, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Del Monte',
    company: 'Del Monte Foods / Fresh Del Monte (US)',
    tier: 'us-parent-rule',
    source: 'https://www.delmonte.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Del Monte is an American food brand (US owners on both the packaged and fresh sides) - US-nationality rule. Registry search read live: collisions only (Monte-Carlo for Communication 511725590).',
    tierSource: 'transcript'
  },
  {
    brand: 'Haribo',
    company: 'Haribo GmbH & Co. KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.haribo.com/de-de/impressum',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Storck',
    company: 'August Storck KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.storck.com/en/deutschland',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Torku',
    company: 'Konya Seker / Torku (Turkey, farmer cooperative)',
    tier: 'not-boycotted-verified',
    source: 'https://torku.com.tr/en/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Goody',
    company: 'GoodyCo / Basamh Group (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://goodyco.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lipton',
    company: 'PepsiCo / Lipton (Unilever joint venture; PepsiCo in Egypt)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lipton.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ferrero Rocher',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nutella',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tic Tac',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bourjois',
    company: 'Coty Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coty.com/our-brands/consumer-brands/bourjois',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bourjois is a Coty (American) brand on Coty\'s own brand page - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rimmel',
    company: 'Coty Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coty.com/our-brands/consumer-brands/rimmel',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Rimmel is a Coty (American) brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Milani',
    company: 'Milani Cosmetics (US)',
    tier: 'us-parent-rule',
    source: 'https://www.milanicosmetics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Milani is an American cosmetics company - US-nationality rule. Registry search read live: collisions only.',
    tierSource: 'transcript'
  },
  {
    brand: 'wet n wild',
    company: 'Markwins Beauty Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.markwinsbeauty.com/pages/wet-n-wild',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. wet n wild is a Markwins Beauty Brands (American) brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bath & Body Works',
    company: 'Bath & Body Works, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bbwinc.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bath & Body Works is an American retailer and brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Optimum Nutrition',
    company: 'Optimum Nutrition / Glanbia (US brand)',
    tier: 'us-parent-rule',
    source: 'https://www.optimumnutrition.com/en-us/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Optimum Nutrition is an American sports-nutrition brand (founded 1986, US) sold in Egyptian supplement shops - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Herbalife',
    company: 'Herbalife Ltd. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.herbalife.com/en-us/about-herbalife/our-company',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Herbalife is an American nutrition company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Flormar',
    company: 'Flormar (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.flormar.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Golden Rose',
    company: 'Golden Rose (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://shop.goldenrose.com.tr/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Catrice',
    company: 'cosnova GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cosnova.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Deborah Milano',
    company: 'Sodalis Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://sodalisgroup.com/en/consumer-beauty/deborah-milano',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pupa Milano',
    company: 'Pupa (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pupamilano.com/company/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'NOTE',
    company: 'NOTE Cosmetique (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://notecosmetics.com/about-note/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pastel',
    company: 'Pinkar (Istanbul, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://pastelcosmeticsuk.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lush',
    company: 'Lush Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://find-and-update.company-information.service.gov.uk/company/02940032',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rituals',
    company: 'Rituals Cosmetics (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.rituals.com/en-nl/lp/about-rituals',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yves Rocher',
    company: 'Groupe Rocher (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yves-rocher.fr/qui-sommes-nous',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Twinings',
    company: 'Associated British Foods (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.abf.co.uk/our-businesses/food/grocery',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Eva Cosmetics',
    company: 'Eva Cosmetics (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://eva-cosmetics.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiko Milano',
    company: 'Kiko S.p.A. (Italy)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://kiko-stores.kikocosmetics.com/en-us/israel',
    checkedAt: '2026-12-05',
    note: 'Tier added (BX343-TIER): verdict already YES, tier was missing so the row rendered under the default. Original note: Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not mat',
    tierSource: 'transcript'
  },
  {
    brand: 's-he colour & style',
    company: 'dm-drogerie markt (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dm-drogeriemarkt.it/marche/s-he-colour-style',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Canon',
    company: 'Canon Inc. (Japan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515740108',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'ASUS',
    company: 'ASUS Computer Inc. (Taiwan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514846385',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hitachi',
    company: 'Hitachi Ltd (Japan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511468845',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hitachi has registered Israeli subsidiaries - Hitachi Vantara Israel Ltd (511468845, Herzliya) and Hitachi Energy Israel Ltd (516040730), plus Hitachi High-Tech Israel (512533191). Registered Israeli subsidiaries ar ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'SanDisk',
    company: 'SanDisk (Western Digital, US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520038845',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES on two grounds. SanDisk Israel Ltd (520038845, Kfar Saba) is a registered Israeli company, read live, and SanDisk is American by nationality under Western Digital.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kingston',
    company: 'Kingston Technology (US)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513143545',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Kingston is an American company (US-nationality rule), and the register also holds Kingston Technologies Ltd (513143545, Rehovot, 2001), read live.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nikon',
    company: 'Nikon Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nikon.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Epson',
    company: 'Seiko Epson Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.epson.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Acer',
    company: 'Acer Inc. (Taiwan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.acer.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Logitech',
    company: 'Logitech International S.A. (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.logitech.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Arcelik',
    company: 'Arcelik A.S. (Turkey, Koc Group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.arcelikglobal.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vestel',
    company: 'Vestel (Turkey, Zorlu Group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vestel.com.tr/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'DeWALT',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dewalt.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. DeWalt is a Stanley Black & Decker (American) power-tool brand - US-nationality rule; Black+Decker is already rowed YES under the same parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Craftsman',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.craftsman.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Craftsman is a Stanley Black & Decker (American) tool brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pottery Barn',
    company: 'Williams-Sonoma, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.williams-sonoma.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Pottery Barn is a Williams-Sonoma (American) brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ace Hardware',
    company: 'Ace Hardware Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.acehardware.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ace Hardware is an American retailer-owned cooperative - US-nationality rule. Registry search read live: no Ace Hardware company, collisions only (Abramovich Hardware, Segol Hardware, Alcon Hardware).',
    tierSource: 'transcript'
  },
  {
    brand: 'Bed Bath & Beyond',
    company: 'Bed Bath & Beyond / Beyond, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bedbathandbeyond.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Bed Bath & Beyond is an American retailer brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hilti',
    company: 'Hilti AG (Liechtenstein)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511323974',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Makita',
    company: 'Makita Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.makita.co.jp/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'STIHL',
    company: 'Andreas Stihl AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.stihl.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Husqvarna',
    company: 'Husqvarna Group (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.husqvarna.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'GARDENA',
    company: 'GARDENA / Husqvarna Group (Germany/Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gardena.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fiskars',
    company: 'Fiskars Group (Finland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.fiskars.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Einhell',
    company: 'Einhell Germany AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.einhell.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'INGCO',
    company: 'INGCO Tools (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ingco.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'JYSK',
    company: 'JYSK (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jysk.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tchibo',
    company: 'Tchibo GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.tchibo.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Segafredo',
    company: 'Segafredo Zanetti / Massimo Zanetti Beverage Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.segafredo.it/en/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kimbo',
    company: 'Caffe Kimbo S.p.A. (Italy, Naples)',
    tier: 'not-boycotted-verified',
    source: 'https://www.kimbo.it/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bialetti',
    company: 'Bialetti Industrie S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bialetti.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Peet\'s Coffee',
    company: 'JDE Peet\'s (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.peets.com/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Peet\'s keeps بيتس كوفي only, so it stops matching Beats (بيتس). Original note: Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict',
    tierSource: 'transcript'
  },
  {
    brand: 'Dallmayr',
    company: 'Alois Dallmayr KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dallmayr.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Coffee-mate',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/coffee',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nescafe Dolce Gusto',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/coffee',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a product of Nescafe (row BX120-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Goodyear',
    company: 'The Goodyear Tire & Rubber Company (US)',
    tier: 'us-parent-rule',
    source: 'https://corporate.goodyear.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Goodyear is an American tire company (Akron, Ohio) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Michelin',
    company: 'Michelin Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.michelin.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bridgestone',
    company: 'Bridgestone Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bridgestone.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pirelli',
    company: 'Pirelli & C. S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pirelli.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hankook',
    company: 'Hankook Tire & Technology (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hankooktire.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nexen',
    company: 'Nexen Tire (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nexentire.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jotun',
    company: 'Jotun A/S (Norway)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jotun.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dulux',
    company: 'AkzoNobel (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.akzonobel.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Caparol',
    company: 'DAW SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.caparol.de/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scib Paints',
    company: 'Scib Paints (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://scibpaints.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Continental',
    company: 'Continental AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reuters.com/article/us-argus-m-a-continental-idUSKBN1D31DR/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pachin',
    company: 'Pachin (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pachinpaints.com/en/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sipes',
    company: 'Sipes / UBMC Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://ubmcgroup.com/sipes/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fresh Electric',
    company: 'Fresh Electric for Home Appliances (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://fresh.com.eg/ar/about',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'TEBA United',
    company: 'TEBA United (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://tu-egy.co/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bahgat Group',
    company: 'Bahgat Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://bahgat.com/dpages.aspx?id=143',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fujitsu General',
    company: 'Fujitsu General Limited (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.fujitsu-general.com/global/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'KitchenAid',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kitchenaid.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. KitchenAid is a Whirlpool (American) brand - US-nationality rule; Whirlpool is already rowed YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vitamix',
    company: 'Vita-Mix Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vitamix.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Vitamix is an American blender maker (Cleveland, Ohio) - US-nationality rule. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.vitamix.com/us/en_us/, read live, names Vitamix, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tempur-Pedic',
    company: 'Tempur Sealy International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tempurpedic.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Tempur-Pedic belongs to Tempur Sealy International, an American company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sealy',
    company: 'Tempur Sealy International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.sealy.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Sealy is a Tempur Sealy International (American) brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Serta',
    company: 'Serta Simmons Bedding (US)',
    tier: 'us-parent-rule',
    source: 'https://www.serta.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Serta is an American mattress brand (Serta Simmons Bedding) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Simmons',
    company: 'Serta Simmons Bedding (US)',
    tier: 'us-parent-rule',
    source: 'https://www.simmons.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Simmons is an American mattress brand under Serta Simmons Bedding - US-nationality rule. Not to be confused with Simmons the Israeli bed retailer.',
    tierSource: 'transcript'
  },
  {
    brand: 'Brooklinen',
    company: 'Brooklinen (US)',
    tier: 'us-parent-rule',
    source: 'https://www.brooklinen.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Brooklinen is an American bedding company (Brooklyn) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Casper',
    company: 'Casper Sleep (US)',
    tier: 'us-parent-rule',
    source: 'https://casper.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Casper is an American mattress company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Le Creuset',
    company: 'Le Creuset Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lecreuset.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dunlopillo',
    company: 'Dunlopillo (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dunlopillo.co.uk/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sheridan',
    company: 'Sheridan (Australia, Hanes Australasia group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sheridan.com.au/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Frette',
    company: 'Frette S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.frette.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aujan Industries',
    company: 'Aujan Industries (Saudi) with a Coca-Cola Company stake',
    tier: 'us-parent-rule',
    source: 'https://investors.coca-colacompany.com/news-events/press-releases/detail/339/correcting-and-replacing-the-coca-cola-company-completes-transaction-with-aujan-industries',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Rabie',
    company: 'Al Rabie Saudi Foods (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alrabie.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Unikai',
    company: 'Unikai Foods PJSC (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.unikai.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lacnor',
    company: 'Lacnor / National Food Products Company (UAE, Sharjah)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lacnor.com/en/about',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'NADEC',
    company: 'National Agricultural Development Company (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nadec.com/en',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nabil Foods',
    company: 'Nabil Foods (Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://nabilfoods.com/our-story/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seara',
    company: 'Seara / JBS (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.seara.com.br/sobre-nos/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'MetLife',
    company: 'MetLife, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.metlife.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. MetLife is an American insurer (MetLife Egypt operates locally) - US-nationality rule. Registry search read live: no MetLife company, collisions only (Medlife 514605658).',
    tierSource: 'transcript'
  },
  {
    brand: 'AIG',
    company: 'American International Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.aig.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES on two grounds. AIG is American, and the register holds its Israeli insurer - Aig Israel Insurance Company Ltd., 512304882, Petah Tikva, incorporated 1996, read live.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cigna',
    company: 'The Cigna Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.thecignagroup.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Cigna is an American health insurer - US-nationality rule. Registry collisions rejected: Ciena Israel 514360718, Cina Insurance Agency 514043504.',
    tierSource: 'transcript'
  },
  {
    brand: 'Allianz',
    company: 'Allianz SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.allianz.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bupa',
    company: 'Bupa Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bupa.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Minute Maid',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-colacompany.com/brands',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.coca-cola.com/eg/en/brands no longer returns readable text; replaced with https://www.coca-colacompany.com/brands, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pulpy',
    company: 'The Coca-Cola Company (US) / Coca-Cola HBC bottler',
    tier: 'us-parent-rule',
    source: 'https://am.coca-colahellenic.com/en/our-24-7-portfolio/brands-a-z/Pulpy',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source swap (BX380-CITE-SWAP, 2026-12-05): dropped https://www.coca-cola.com/eg/en/brands, which no longer returns readable text; the Coca-Cola HBC Pulpy page already on the row carries the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Perrier',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/water',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'San Pellegrino',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/water',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Evian',
    company: 'Danone (France)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sbarro',
    company: 'Sbarro (US)',
    tier: 'us-parent-rule',
    source: 'https://sbarro.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Sbarro is an American pizza chain (franchise-operated in Egypt) - US-nationality rule and franchise rule both give YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Cheesecake Factory',
    company: 'The Cheesecake Factory Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://www.thecheesecakefactory.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. The Cheesecake Factory is an American restaurant company - US-nationality rule; any Egyptian operation is a franchise, which also gives YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Johnny Rockets',
    company: 'Johnny Rockets (US)',
    tier: 'us-parent-rule',
    source: 'https://www.johnnyrockets.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Johnny Rockets is an American diner chain - US-nationality rule; Egyptian outlets are franchises, which also gives YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pizza Express',
    company: 'PizzaExpress (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pizzaexpress.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bayer',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514081256',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Supradyn',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bayer.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Abbott',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.abbott.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Abbott is an American healthcare company, and the register also holds Abbott Medical Laboratories Ltd (514634427), read live. Similac, an Abbott brand, is already rowed YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ensure',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ensure.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ensure is an Abbott (American) nutrition brand - US-nationality rule, same parent as Similac and Abbott.',
    tierSource: 'transcript'
  },
  {
    brand: 'PediaSure',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pediasure.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. PediaSure is an Abbott (American) nutrition brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nature Made',
    company: 'Pharmavite (US)',
    tier: 'us-parent-rule',
    source: 'https://www.naturemade.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Nature Made is an American supplement brand (Pharmavite) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'GNC',
    company: 'GNC Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.gnc.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. GNC is an American supplement retailer - US-nationality rule; the register also holds GNC Holdings Ltd (515275352), read live.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dairy Queen',
    company: 'International Dairy Queen / Berkshire Hathaway (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dairyqueen.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Dairy Queen is an American chain owned by Berkshire Hathaway - US-nationality rule; Egyptian outlets would be franchises, which also gives YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Church\'s Chicken',
    company: 'Church\'s Texas Chicken (US)',
    tier: 'us-parent-rule',
    source: 'https://www.churchs.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Church\'s Texas Chicken is an American chain (Atlanta) - US-nationality rule. Not to be confused with Texas Chicken, which is already rowed separately.',
    tierSource: 'transcript'
  },
  {
    brand: 'Golden Corral',
    company: 'Golden Corral Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.goldencorral.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Golden Corral is an American buffet chain - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'IHOP',
    company: 'Dine Brands Global (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ihop.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. IHOP is an American chain under Dine Brands Global - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Denny\'s',
    company: 'Denny\'s Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dennys.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Denny\'s is an American diner chain - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chuck E. Cheese',
    company: 'Chuck E. Cheese (US)',
    tier: 'us-parent-rule',
    source: 'https://www.chuckecheese.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Chuck E. Cheese is an American family-entertainment and pizza chain - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonchon',
    company: 'Bonchon / Minor Food (Thailand) and Serruya Private Equity (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.globenewswire.com/news-release/2026/09/01/3354522/0/en/bonchon-acquired-by-minor-food-and-serruya-private-equity.html',
    checkedAt: '2026-12-05',
    note: 'Rule applied as main stated it on 2026-12-05: the owner\'s nationality governs, not the brand\'s origin. Applied to live ownership the answer is still NO, because the owner since 1 September 2026 is Thai (outside the Americas) and Canadian (the Americas), not American. The row was not flipped to YES: the premise that it is now American-owned was true of its headquarters, not of its owners.',
    tierSource: 'transcript'
  },
  {
    brand: 'Little Caesars',
    company: 'Little Caesar Enterprises (US)',
    tier: 'us-parent-rule',
    source: 'https://littlecaesars.com/en-us/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Little Caesars is an American pizza chain (Detroit) - US-nationality rule; Egyptian outlets would be franchises, which also gives YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cuisinart',
    company: 'Cuisinart / Conair LLC (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Cuisinart',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Cuisinart is an American kitchen-appliance brand and a subsidiary of Conair LLC (Stamford, Connecticut) - US-nationality rule. Its own site would not load, so the citations are the company profile and Conair\'s corpo ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'GIG',
    company: 'Gulf Insurance Group K.S.C.P (Kuwait)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gulfinsgroup.com/en/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wrangler',
    company: 'Kontoor Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.wrangler.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Wrangler is a Kontoor Brands (American) denim brand - US-nationality rule; Lee, its sister brand, shares the parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lee',
    company: 'Kontoor Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.lee.com/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Two-letter alias لي dropped; it matched everything. Original note: Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Lee is a Kontoor Brands (American) denim brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'United Colors of Benetton',
    company: 'Benetton Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.benetton.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sisley',
    company: 'Benetton Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sisley.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Debenhams',
    company: 'Debenhams (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.debenhams.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cotton On',
    company: 'Cotton On Group (Australia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cottonon.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tissot',
    company: 'Tissot / Swatch Group (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.swatchgroup.com/en/swatch-group/swatch-group-subsidiaries',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Row brought into line with the ruling 2026-12-05; the Swatch Group ownership research stays on the row as context.',
    tierSource: 'transcript'
  },
  {
    brand: 'Daniel Wellington',
    company: 'Daniel Wellington AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://danielwellington.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Omega',
    company: 'Omega SA / Swatch Group (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.swatchgroup.com/en/swatch-group/swatch-group-subsidiaries',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Row brought into line with the ruling 2026-12-05; the Swatch Group ownership research stays on the row as context.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pandora',
    company: 'Pandora A/S (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pandora.net/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX365-BASIS-REPAIR-6, 2026-12-05). The earlier builder had cut this line at its tail; the verdict is unchanged and the rejected registry candidates are kept so a reviewer can see what was ruled out.',
    tierSource: 'transcript'
  },
  {
    brand: 'Post-it',
    company: '3M Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.3m.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Post-it is a 3M (American) brand, and 3M also runs its own Israeli company - 3M Israel Ltd, 512112368, Ra\'anana, read live. Two independent grounds for YES.',
    tierSource: 'transcript'
  },
  {
    brand: 'Faber-Castell',
    company: 'Faber-Castell AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.faber-castell.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'STAEDTLER',
    company: 'STAEDTLER Mars GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.staedtler.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Moleskine',
    company: 'Moleskine S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.moleskine.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'uni-ball',
    company: 'Mitsubishi Pencil Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.uniball.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Russell Hobbs',
    company: 'Spectrum Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.russellhobbs.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Russell Hobbs is an American-owned small-appliance brand (Spectrum Brands, US) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hotpoint',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hotpoint.co.uk/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hotpoint is a Whirlpool (American) appliance brand - US-nationality rule; Whirlpool is already rowed YES. Registry collisions rejected: The Hot Point Ltd 511680779, Hot-Telecommunication 520040072.',
    tierSource: 'transcript'
  },
  {
    brand: 'Morphy Richards',
    company: 'Morphy Richards (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.morphyrichards.co.uk/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Breville',
    company: 'Breville Group (Australia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.breville.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Smeg',
    company: 'Smeg S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.smeg.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Funko',
    company: 'Funko, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://funko.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Funko is an American toy and collectibles company (Everett, Washington) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'MGA Entertainment',
    company: 'MGA Entertainment (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mgae.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. MGA Entertainment is an American toy company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jazwares',
    company: 'Jazwares (US, Berkshire Hathaway)',
    tier: 'us-parent-rule',
    source: 'https://www.jazwares.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Jazwares is an American toy company owned by Berkshire Hathaway - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bandai',
    company: 'Bandai Namco (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bandai.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'TOMY',
    company: 'TOMY Company (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.tomy.com/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. TOMY stops matching تومي هيلفيغر (Tommy Hilfiger) and تومي تيبي (Tommee Tippee). Original note: Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict',
    tierSource: 'transcript'
  },
  {
    brand: 'ZURU',
    company: 'ZURU (New Zealand)',
    tier: 'not-boycotted-verified',
    source: 'https://zuru.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hape',
    company: 'Hape Holding (Germany/Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hape.com/',
    checkedAt: '2026-12-05',
    note: 'Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not match it resolves to unknown, which is the correct answer. Hape stops matching كيندر هابي هيبو (Kinder Happy Hippo). Original note: Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict',
    tierSource: 'transcript'
  },
  {
    brand: 'Ergobaby',
    company: 'Ergobaby (US)',
    tier: 'us-parent-rule',
    source: 'https://ergobaby.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Ergobaby is an American baby-carrier company (Los Angeles) - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'BabyBjorn',
    company: 'BabyBjorn AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.babybjorn.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Stokke',
    company: 'Stokke AS (Norway)',
    tier: 'not-boycotted-verified',
    source: 'https://www.stokke.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'CYBEX',
    company: 'CYBEX GmbH (Germany, Goodbaby International)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cybex-online.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maxi-Cosi',
    company: 'Maxi-Cosi / Dorel Industries (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.maxi-cosi.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Britax',
    company: 'Britax Childcare Holdings Limited (UK), group parent Persimmon Midco LLC (US)',
    tier: 'not-boycotted-verified',
    source: 'https://trademarks.justia.com/500/74/britax-50074202.html',
    checkedAt: '2026-12-05',
    note: 'R-15 applied 2026-12-05 at main\'s direction: the company holding the mark is the brand company and the holding structure above it does not vote. The Egyptian registration itself was not readable from a public office database, so the test rests on the brand company that holds the mark in every register that was readable.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nuna',
    company: 'Nuna International (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nuna.eu/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Medela',
    company: 'Medela AG (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.medela.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Steve Madden',
    company: 'Steven Madden, Ltd. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.stevemadden.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Steve Madden is an American footwear company (Long Island City) - US-nationality rule. Registry collisions rejected: Steve\'s Packs 512660143, Steve Automat 514080191, Steve Car Investments 515653145.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hush Puppies',
    company: 'Wolverine World Wide (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hushpuppies.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Hush Puppies is a Wolverine World Wide (American) brand - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nine West',
    company: 'Nine West / Authentic Brands Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ninewest.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Nine West is an American brand under Authentic Brands Group - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clarks',
    company: 'Clarks (C&J Clark, UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.clarks.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'ECCO',
    company: 'ECCO Sko A/S (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ecco.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Birkenstock',
    company: 'Birkenstock Holding (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.birkenstock.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'ALDO',
    company: 'Aldo Group (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.aldoshoes.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dr. Martens',
    company: 'Dr. Martens plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.drmartens.com/',
    checkedAt: '2026-12-05',
    note: 'Tier correction (BX338-CORR). The BX332 pass pulled the string \'israeli-registered-subsidiary\' out of this row\'s own basis line and stored it as the tier, so a NO row carried a boycott tier and would have rendered as مقاطعة - the opposite of its basis. Verdict unchanged (NO); only the tier string is corrected to not-boycotted-verified. Original note: Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'SABON',
    company: 'SABON (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sabon.com/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Osem',
    company: 'Osem Investments / Nestle (Israel)',
    tier: 'owner-ruling',
    source: 'https://www.osem.co.il/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sabra',
    company: 'Sabra Dipping Company (Strauss Group, Israel / PepsiCo JV)',
    tier: 'us-parent-rule',
    source: 'https://www.sabra.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tnuva',
    company: 'Tnuva (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513566836',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Netafim',
    company: 'Netafim (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513769091',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shufersal',
    company: 'Shufersal Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520022732',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Check Point',
    company: 'Check Point Software Technologies (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520042821',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Waze',
    company: 'Waze Mobile (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514100056',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fiverr',
    company: 'Fiverr International (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514440874',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'monday.com',
    company: 'monday.com Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514744887',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gett',
    company: 'Gett (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514593573',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Super-Pharm',
    company: 'Super-Pharm (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.super-pharm.co.il/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sano',
    company: 'Sano (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511947988',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Delta Galil',
    company: 'Delta Galil Industries (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520025602',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'FOX',
    company: 'Fox-Wizel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512157603',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Castro',
    company: 'Castro Model Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520037649',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wix',
    company: 'Wix.com Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513881177',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amdocs',
    company: 'Amdocs (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511251217',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'NICE',
    company: 'NICE Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520036872',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kitan',
    company: 'Kitan Textile Industries (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520026311',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Isracard',
    company: 'Isracard Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510706153',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Al',
    company: 'El Al Israel Airlines Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520017146',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rami Levy',
    company: 'Rami Levy Chain Stores Marketing D.C.A. Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515345734',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cofix',
    company: 'Cofix Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520038258',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Golf',
    company: 'Golf & Co Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510289564',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Teva',
    company: 'Teva Pharmaceutical Industries Ltd (Israel)',
    tier: 'bds-priority',
    source: 'https://www.israel.com/companies/520013954',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Elbit Systems',
    company: 'Elbit Systems Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520043027',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tempo',
    company: 'Tempo Beer Industries Ltd (Israel)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/520032848',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mey Eden',
    company: 'Mey Eden Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511310476',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Soglowek',
    company: 'Soglowek Industries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510182702',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shamir Salads',
    company: 'Shamir Salads 2006 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513789818',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Strauss',
    company: 'Strauss Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520003781',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Elite',
    company: 'Strauss Group Ltd (Israel) - Elite brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520003781',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yotvata',
    company: 'Yotvata Dairies in Memory of Ori Chorazo Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512545377',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'ICL',
    company: 'ICL Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520027830',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Terminal X',
    company: 'Terminal X Online Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515722536',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hamashbir',
    company: 'Hamashbir 365 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513389270',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Adika',
    company: 'N. N. Adika (1995) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512245457',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Isrotel',
    company: 'Isrotel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520042482',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Israir',
    company: 'Israir Airlines & Tourism Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511483133',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. Registry record read live: Israir Airlines & Tourism Ltd., 511483133, Givatayim, active private company. Israeli airline, rowed on its own Israeli registration.',
    tierSource: 'transcript'
  },
  {
    brand: 'Coca-Cola Israel',
    company: 'the central bottling company limited (Israel)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/510482136',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Be',
    company: 'Shufersal Ltd (Israel) - Be chain',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520022732',
    checkedAt: '2026-12-05',
    note: 'Tier added (BX343-TIER): verdict already YES, tier was missing so the row rendered under the default. Original note: Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not mat',
    tierSource: 'transcript'
  },
  {
    brand: 'Electra Consumer Products',
    company: 'Electra Consumer Products (1970) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520039967',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yochananof',
    company: 'Sarit Yochananof Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516053253',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiv Taam',
    company: 'Tiv Taam Holdings 1 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041187',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Laline',
    company: 'Laline Candles and Soaps Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513057067',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hoodies',
    company: 'Hoodies Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513973099',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Renuar',
    company: 'Renwar Fashion Manufacturing & Marketing (1993) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511902801',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Materna',
    company: 'Materna Holdings Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514321850',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shilav',
    company: 'Shilav Direct Marketing to the Maternity House Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510722291',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Roladin',
    company: 'Roladin Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512054750',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Max Brenner',
    company: 'Max Brenner Industries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515134583',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dor Alon',
    company: 'Dor-Alon Energy in Israel (1988) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520043878',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kamada',
    company: 'Kamada Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511524605',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Victory',
    company: 'Victory Supermarket Chain Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514068980',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Azrieli',
    company: 'Azrieli Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510960719',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Paz',
    company: 'Paz Retail and Energy Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510216054',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sonol',
    company: 'Sonol Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510902729',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Delek',
    company: 'Delek Group Holdings Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514669878',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Golan Heights Winery',
    company: 'Golan Heights Winery Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510942840',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Barkan',
    company: 'Barkan Wineries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041682',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dexcel',
    company: 'Dexcel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510477748',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Keter',
    company: 'Keter Home and Garden Products Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513185389',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'SodaStream',
    company: 'SodaStream Industries Ltd (Israel)',
    tier: 'bds-priority',
    source: 'https://www.amazon.eg/-/en/SodaStream-Spirit-Sparkling-Water-Maker/dp/B07K35CNYT',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ahava',
    company: 'Ahava Dead Sea Laboratories Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511334252',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Moroccanoil',
    company: 'Moroccanoil Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514031053',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sea of Spa',
    company: 'Sea of Spa Dead Sea Laboratories Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515806891',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiny Love',
    company: 'Tiny Love Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511631715',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ahava, Sea of Spa, Moroccanoil',
    company: 'Ahava Dead Sea Laboratories Ltd; Sea of Spa Dead Sea Laboratories Ltd; Moroccanoil Israel Ltd',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511334252',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Elementor',
    company: 'Elementor Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515188365',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Playtika',
    company: 'Playtika Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514434133',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Similarweb',
    company: 'Similarweb Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514244714',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tabnine',
    company: 'Tabnine Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514868579',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nayax',
    company: 'Nayax Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513639013',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rapyd',
    company: 'Rapyd Payments Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516003837',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Henkel Soad',
    company: 'Henkel Soad Ltd (Israel) - Henkel Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510494321',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Alpa-BDF',
    company: 'Beiersdorf AG (Germany) - Israeli company Alpa-BDF Ltd (515865194)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515865194',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES, correction adding the registry record. Alpa-BDF Ltd (Hebrew: Alpa-BDF), 515865194, Herzliya, active private company, incorporated 25 June 2018, last annual report 2026, registered address Medinat HaYehudim 89, Herzl ... (basis continues in the row\'s own note) Owner field corrected (BX395-BEIERSDORF, 2026-12-05): it read "Alpa-BDF Ltd (Israel) - Beiersdorf Israeli company", which named the local company but not the owner of the Hansaplast brand. It now names Beiersdorf AG with Alpa-BDF kept as the registered Israeli company the tier rests on. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Netflix',
    company: 'Netflix Inc (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.netflix.com/eg/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES, availability restored with a page and a price. netflix.com/eg, read live 4 December 2026, shows the Egyptian sign-up page with "Starts at $8.99. Cancel anytime." Netflix prices Egypt in US dollars. Corrects BX142-00 ... (basis continues in the row\'s own note) Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.netflix.com/, read live, names Netflix, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shahid',
    company: 'MBC Group (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://shahid.mbc.net/en',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'OSN',
    company: 'OSN (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.osn.com/en-eg',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Anghami',
    company: 'Anghami (Lebanon-founded, Abu Dhabi HQ)',
    tier: 'not-boycotted-verified',
    source: 'https://anghami.com/en/plus',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vichy',
    company: 'L Oreal (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy.eg/en/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited. Arabic alias added (فيشي): Arabic product name read on an Egyptian retail or brand page (Vichy) - https://chefaa.com/eg-ar/now/brands/%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA-%D9%81%D9%8A%D8%B4%D9%8A-%D9%81%D9%8A%D8%AA%D8%B4%D9%8A-vichy-egypt Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clean & Clear',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/02028',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES, availability verified. Retailer: Carrefour Egypt. The Clean and Clear category page names the brand and lists items at EGP 28 and EGP 131, read live 4 December 2026. Buyable in Egypt. Arabic alias added (كلين آند كلير): Arabic rendering read from the Arabic Wikipedia article titled كلين آند كلير - https://ar.wikipedia.org/wiki/%D9%83%D9%84%D9%8A%D9%86_%D8%A2%D9%86%D8%AF_%D9%83%D9%84%D9%8A%D8%B1 Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://kenvuepro.com/en-gb/brands/clean-and-clear, read live, names Clean & Clear, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Neutrogena',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.noon.com/egypt-en/neutrogena/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES, availability verified. Retailer: noon Egypt. The Neutrogena brand page, read live 4 December 2026, lists items at EGP 1,645, 1,760 and 1,900. Buyable in Egypt. Arabic alias added (نيتروجينا): Arabic product name read on an Egyptian retail or brand page (Neutrogena) - https://www.neutrogena-me.com/ar/face-care-products/all-products',
    tierSource: 'transcript'
  },
  {
    brand: 'Glade',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/glade/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Raid',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/pest-control-repellents/raid/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry. Ownership citation added (BX385-OWNER-CITE, 2026-12-05): https://scjohnson.com/en/our-brands, read live, names Raid, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'TRESemme',
    company: 'Unilever - Unilever Israel Home and Personal Care Ltd 510516578',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/510516578',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Marlboro',
    company: 'Philip Morris International (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1413329/000162828026005939/pm-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zest',
    company: 'Unilever (not Sodalis)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.zest.com.mx/about.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Whiskas',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Whiskas-Food-Adult-Cats-Chicken/dp/B007PWERSC',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Royal Canin',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dry-Cat-Food-Royal-Canin/s?rh=n%3A21860344031%2Cp_89%3ARoyal%2BCanin',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pedigree',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/PEDIGREE-DENTASTIX-Dental-Treats-Flavor/dp/B07NJLMDNQ',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Voltaren',
    company: 'Haleon (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Voltaren-Gel/dp/B0BXN21RPN',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited. Arabic alias added (فولتارين): Arabic rendering read from the Arabic Wikipedia article titled فولتارين - https://ar.wikipedia.org/wiki/%D9%81%D9%88%D9%84%D8%AA%D8%A7%D8%B1%D9%8A%D9%86',
    tierSource: 'transcript'
  },
  {
    brand: 'Raffaello',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/raffaello-t3-coconut-choco-30g/p/173803',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Twinkies',
    company: 'Hostess Brands, owned by The J.M. Smucker Co. (USA)',
    tier: 'us-parent-rule',
    source: 'https://investors.jmsmucker.com/news/news-details/2023/The-J.M.-Smucker-Co.-Completes-the-Acquisition-of-Hostess-Brands-to-Advance-Strategy-and-Expand-Family-of-Brands-in-Growing-Categories/default.aspx',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row. The J.M. Smucker Co., a US company, completed its acquisition of Hostess Brands in 2023, per Smucker own investor release read live 4 December 2026, so Twinkies sits under a US parent and is boycotted under ... (basis continues in the row\'s own note) Applied to the app: the app shows this brand clear. The corpus basis is a registry record or the acquirer’s own announcement, which is the standard for adding a verdict.',
    tierSource: 'transcript'
  },
  {
    brand: 'Powerade',
    company: 'The Coca-Cola Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-colacompany.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Extra gum',
    company: 'Mars, Incorporated (USA) - Wrigley',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nerf',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/nerf',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row, a Hasbro brand not previously rowed by name. Nerf is Hasbro own brand store line, read live 4 December 2026; Hasbro is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Ner ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Fisher-Price',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/fisher-price',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row, a Mattel brand not previously rowed by name. Fisher-Price sits on Mattel own site under its own section, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule. On an ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'UNO',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/uno',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row. UNO is a Mattel brand, on Mattel own site read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Mattel Games UNO Classic page on Jumia Egyp ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Paw Patrol',
    company: 'Spin Master (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.spinmaster.com/en-us/brands/paw-patrol/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mega Bloks',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/bingo-mattel-mega-bloks-bigger-building-bag-150pcs-blue-134651101.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row, a Mattel building-toy brand not previously in the file. The Jumia Egypt listing names Mattel MEGA BLOKS directly; Mattel is a US company, so boycotted under the US-nationality rule (same basis as the existi ... (basis continues in the row\'s own note) Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://corporate.mattel.com/brand-portfolio/mega-bloks, read live, names Mega Bloks, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scrabble',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/scrabble',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row, a Mattel game brand not previously in the file. Scrabble is on Mattel own site, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule (same basis as BX169-006). On an ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Country',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/kinder-chocolate-w-cereal-23-5g-20/p/480718',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gillette Mach3',
    company: 'Procter & Gamble (USA) - Gillette',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Gillette (Egypt) (row BX67-007): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Remington',
    company: 'Spectrum Brands (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.spectrumbrands.com/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row. Remington is on Spectrum Brands own corporate site, read live 4 December 2026, and Spectrum Brands is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Remington R4 Style S ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Jenga',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/jenga',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row, a Hasbro game not previously in the file. Jenga is on Hasbro own brand store, read live 4 December 2026; Hasbro is a US company, so boycotted under the US-nationality rule (same basis as BX169-005). On an E ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Joy',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/kids-chocolates/kinder-joy-choco-for-boys-20g/p/419556',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Tier added (BX343-TIER): verdict already YES, tier was missing so the row rendered under the default. Original note: Alias narrowed (BX339-ALIAS): the previous alias was a generic word that also belongs to a different brand, so a scan could resolve to the wrong row and show that row\'s verdict. The alias now carries a qualifier; a product that does not mat Ownership citation added (BX388-OWNER-CITE-2, 2026-12-05): https://www.ferrero.com/int/en/our-brands/kinder, read live, names Kinder Joy, so the row no longer rests on a marketplace listing alone. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Monopoly',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/monopoly',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Play-Doh',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/play-doh',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row. Play-Doh is on Hasbro own brand store, read live 4 December 2026, and Hasbro is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Hasbro storefront on Jumia Egypt, read liv ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Matchbox',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/matchbox',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES. New row. Matchbox is on Mattel own site, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule (same basis as BX169-006). On an Egyptian shelf: the Mattel storefront on Jumia ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Priorin',
    company: 'Bayer AG (Germany) - Priorin is a Bayer Consumer Health brand on Bayer\'s own hair-health page',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bayer.com/en/portfolio/consumer-health/supporting-hair-and-scalp-health',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mirena',
    company: 'Bayer AG (Germany) - Mirena is a Bayer pharmaceutical brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.mirena-us.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Peptamen',
    company: 'Nestle SA (Switzerland) - Peptamen is a Nestle Health Science brand',
    tier: 'owner-ruling',
    source: 'https://www.nestlehealthscience.com/brands/peptamen',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Felix',
    company: 'Nestle SA (Switzerland) - Felix is a Purina (Nestle Purina PetCare) brand',
    tier: 'owner-ruling',
    source: 'https://www.purina.eu/brands/felix',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Colgate Total',
    company: 'Colgate-Palmolive Company (US) - Colgate Total is a Colgate brand line',
    tier: 'us-parent-rule',
    source: 'https://www.colgate.com/en-us/colgate-total',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry. Marked as a product of Colgate (oral care, Egypt) (row BX50-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Infallible',
    company: 'L\'Oreal SA (France) - Infallible is a L\'Oreal Paris line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lorealparisusa.com/brands/infallible',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry. Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Excellence Creme',
    company: 'L\'Oreal SA (France) - Excellence Creme is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lorealparisusa.com/hair-color/permanent/excellence-creme-permanent-triple-protection-hair-color',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). L\'Oreal Paris\'s own product page for Excellence Creme (read live today). Parent L\'Oreal is boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \' ... (basis continues in the row\'s own note) Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Casting Creme Gloss',
    company: 'L\'Oreal SA (France) - Casting Creme Gloss is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris.co.uk/hair-colour/casting-creme-gloss',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Prodigy',
    company: 'L\'Oreal SA (France) - Prodigy is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/hair-color/prodigy',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). L\'Oreal Paris\'s own Middle East site carries Prodigy (loreal-paris-me.com/en/hair-color/prodigy, read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s offi ... (basis continues in the row\'s own note) Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Paradise Extatic',
    company: 'L\'Oreal SA (France) - Paradise Extatic is a L\'Oreal Paris mascara line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/paradise-extatic/extatic-mascara',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oreal Paris Hyaluron Expert',
    company: 'L\'Oreal SA (France) - Hyaluron Expert is a L\'Oreal Paris skincare line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/face-care/hyaluron-expert',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of L\'Oreal (row BX171-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Barni',
    company: 'Mondelez International (US) - Barni is a Mondelez brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.mondelezinternational.com/our-brands/barni/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toblerone',
    company: 'Mondelez International (US) - Toblerone is a Mondelez brand',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/toblerone/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mountain Dew',
    company: 'PepsiCo (US) - Mountain Dew is a PepsiCo brand',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/brands/mountain-dew',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX367-BASIS-REPAIR-7, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line now states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Redken',
    company: 'L\'Oreal SA (France) - Redken is in L\'Oreal\'s Professional Products Division',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/brands/professional-products-division/redken/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). L\'Oreal\'s own brand page for Redken inside its Professional Products Division (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Redken st ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay Effaclar',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay-me.com/en/effaclar',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of La Roche-Posay (Egypt) (row BX40-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay Cicaplast Baume B5',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay.co.uk/en_GB/cicaplast-baume-b5-repairing-balm/LRP_035.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of La Roche-Posay (Egypt) (row BX40-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay Anthelios',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay-me.com/en/anthelios',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of La Roche-Posay (Egypt) (row BX40-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vichy Dercos',
    company: 'L\'Oreal SA (France) - Vichy is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy.fr/dercos',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Vichy (Egypt) (row BX239-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vichy Liftactiv',
    company: 'L\'Oreal SA (France) - Vichy is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy-me.com/en-ae/liftactiv',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Vichy (Egypt) (row BX239-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Garnier Micellar Cleansing Water',
    company: 'L\'Oreal SA (France) - Garnier is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.garnier.co.uk/our-brands/skin-care/micellar',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Garnier\'s own site carries Micellar Cleansing Water (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171) (Garnier rowed YES at BX171-003). Egyptian retail: Jumia\'s Ga ... (basis continues in the row\'s own note) Arabic alias added (غارنييه): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled غارنييه - https://ar.wikipedia.org/wiki/%D8%BA%D8%A7%D8%B1%D9%86%D9%8A%D9%8A%D9%87 Marked as a product of Garnier (row BX171-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Garnier Color Naturals',
    company: 'L\'Oreal SA (France) - Garnier is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.garnierarabia.com/en/about-our-brands/hair-color/color-naturals',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Garnier (row BX171-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maybelline Super Stay',
    company: 'L\'Oreal SA (France) - Maybelline is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.maybelline.com/face-makeup/foundation-makeup/super-stay-full-coverage-foundation',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Maybelline\'s own product page for Super Stay (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171) (Maybelline rowed YES at BX171-004). Egyptian retail: Jumia\'s Maybel ... (basis continues in the row\'s own note) Arabic alias added (ميبلين): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled ميبلين - https://ar.wikipedia.org/wiki/%D9%85%D9%8A%D8%A8%D9%84%D9%8A%D9%86 Marked as a product of Maybelline (row BX171-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maybelline Lash Sensational',
    company: 'L\'Oreal SA (France) - Maybelline is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.maybelline.com/eye-makeup/mascara/lash-sensational-washable-mascara',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Maybelline (row BX171-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pampers Premium Care',
    company: 'Procter & Gamble (US) - Pampers is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://www.in.pampers.com/diapers-wipes/pampers-premium-care-diaper-pants',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Pampers (Egypt) (row BX71-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oral-B Vitality',
    company: 'Procter & Gamble (US) - Oral-B is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://oralb.com/en-us/products/electric-toothbrushes/vitality-floss-action-electric-rechargeable-toothbrush/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Oral-B (Egypt) (row BX50-014): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay Regenerist',
    company: 'Procter & Gamble (US) - Olay is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://www.olay.com/collections/regenerist',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Olay (Egypt) (row BX71-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay Total Effects',
    company: 'Procter & Gamble (US) - Olay is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://www.olay.com/collections/total-effects-1',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Olay (Egypt) (row BX71-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dove Advanced Care',
    company: 'Unilever (boycotted) - Dove is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dove.com/us/en/collections/advanced-care.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Dove\'s own site carries the Advanced Care collection (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Dove rowed YES at BX109-001). Egyptian reta ... (basis continues in the row\'s own note) Arabic alias added (دوف): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled دوف - https://ar.wikipedia.org/wiki/%D8%AF%D9%88%D9%81 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Dove (row BX109-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dove Men+Care',
    company: 'Unilever (boycotted) - Dove is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dove.com/us/en/men-care/about.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Dove (row BX109-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'CeraVe Foaming Cleanser',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/cleansers/facial-cleansers',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). CeraVe\'s own facial-cleanser page lists the Foaming Cleanser (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront lists \'F ... (basis continues in the row\'s own note) Arabic alias added (سيرافي): Arabic product name read on an Egyptian retail or brand page (CeraVe) - https://medimixegypt.com/brand/cerave/ Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of CeraVe (row BX171-005): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'CeraVe Blemish Control Cleanser',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/cleansers/facial-cleansers',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). CeraVe\'s own facial-cleanser page lists the Blemish Control Cleanser (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront ... (basis continues in the row\'s own note) Arabic alias added (سيرافي): Arabic product name read on an Egyptian retail or brand page (CeraVe) - https://medimixegypt.com/brand/cerave/ Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of CeraVe (row BX171-005): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'CeraVe Moisturizing Cream',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/moisturizers',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). CeraVe\'s own moisturizer page lists the Moisturizing Cream (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront lists \'Moi ... (basis continues in the row\'s own note) Arabic alias added (سيرافي): Arabic product name read on an Egyptian retail or brand page (CeraVe) - https://medimixegypt.com/brand/cerave/ Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of CeraVe (row BX171-005): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Eucerin Pigment Perfector',
    company: 'Beiersdorf AG (Germany) - Eucerin is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://int.eucerin.com/products',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Eucerin (Egypt) (row BX69-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nivea Pearl & Beauty',
    company: 'Beiersdorf AG (Germany) - Nivea is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.nivea.co.uk/products',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Nivea\'s own product page carries the Pearl & Beauty range (read live today). Parent boycotted via Alpa-BDF Ltd, reg. 515865194 (Beiersdorf\'s Israeli entity, read live in an earlier batch) (Nivea rowed YES at B ... (basis continues in the row\'s own note) Arabic alias added (نيفيا): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled نيفيا - https://ar.wikipedia.org/wiki/%D9%86%D9%8A%D9%81%D9%8A%D8%A7 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Nivea (Egypt) (row BX39-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nivea Men',
    company: 'Beiersdorf AG (Germany) - Nivea is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.nivea.co.uk/products',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Nivea (Egypt) (row BX39-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dettol Disinfectant',
    company: 'Reckitt Benckiser Group plc - Dettol is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dettol.com.eg/en/our-products/index.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Dettol (Egypt) (row BX37-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dettol Soap',
    company: 'Reckitt Benckiser Group plc - Dettol is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dettol.com.eg/en/our-products/index.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Dettol (Egypt) (row BX37-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Veet Wax Strips',
    company: 'Reckitt Benckiser Group plc - Veet is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.veet.us/products',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Veet\'s own product page carries the wax strips (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37) (Veet rowed YES earlier). Egyptian retail: Jumia\'s V ... (basis continues in the row\'s own note) Arabic alias added (فيت): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled فيت (مزيل شعر) - https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D8%AA_%28%D9%85%D8%B2%D9%8A%D9%84_%D8%B4%D8%B9%D8%B1%29 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Veet (Egypt) (row BX74-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Veet Hair Removal Cream',
    company: 'Reckitt Benckiser Group plc - Veet is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.veet.us/products',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Veet (Egypt) (row BX74-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sensodyne Deep Clean',
    company: 'Haleon plc - Sensodyne is a Haleon brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sensodyne.com/en-gb/products/deep-clean-gel-toothpaste/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Sensodyne (Egypt) (row BX44-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Finish Powerball',
    company: 'Reckitt Benckiser Group plc - Finish is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.finishdishwashing.com/products/detergents/power/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Finish (Egypt) (row BX37-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rexona Advanced Protection',
    company: 'Unilever - Rexona is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.rexona.com/au/products/advanced-protection.html',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Rexona\'s own product page for Advanced Protection (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Rexona rowed YES earlier). Egyptian retail: Ju ... (basis continues in the row\'s own note) Arabic alias added (ريكسونا): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled ريكسونا - https://ar.wikipedia.org/wiki/%D8%B1%D9%8A%D9%83%D8%B3%D9%88%D9%86%D8%A7 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Rexona (row BX109-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vaseline Cocoa Butter Healing Jelly',
    company: 'Unilever - Vaseline is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vaseline.com/us/en/p/vaseline-healing-jelly-cocoa-butter.html/00305210069275',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Vaseline\'s own product page for the Cocoa Butter jelly (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Vaseline rowed YES earlier). Egyptian ret ... (basis continues in the row\'s own note) Arabic alias added (فازلين): line row; no brand row carries the Arabic name, so it sits here - Arabic rendering read from the Arabic Wikipedia article titled فازلين - https://ar.wikipedia.org/wiki/%D9%81%D8%A7%D8%B2%D9%84%D9%8A%D9%86 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Vaseline (row BX109-010): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Head & Shoulders Classic Clean',
    company: 'Procter & Gamble (US) - Head & Shoulders is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://headandshoulders.com/en-us/products/classic-clean-shampoo',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Head & Shoulders (Egypt) (row BX50-010): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Old Spice High Endurance',
    company: 'Procter & Gamble (US) - Old Spice is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://oldspice.com/shop-at-retailers/old-spice-high-endurance-deodorant-for-men-aluminum-free-fresh-scent-3-0-oz/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Old Spice (deodorant, Egypt) (row BX110-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Always Maxi',
    company: 'Procter & Gamble (US) - Always is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://www.always.com/en-us/shop-products/menstrual-pads/maxi-pads',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Always (Egypt) (row BX50-007): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ariel Pods',
    company: 'Procter & Gamble (US) - Ariel is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://www.ariel.co.uk/en-gb/product/by-type/pods',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Ariel (Egypt) (row BX50-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tide To Go',
    company: 'Procter & Gamble (US) - Tide is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://tide.com/en-us/shop/type/stain-remover/tide-to-go',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Tide (Egypt) (row BX50-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vicks VapoRub',
    company: 'Procter & Gamble (US) - Vicks is a P&G brand',
    tier: 'us-parent-rule',
    source: 'https://vicks.com/en-us/shop-products/vapo/vicks-vaporub-topical-cough-suppresant',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Vicks (Egypt) (row BX71-005): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pril',
    company: 'Henkel AG & Co. KGaA (Germany) - Pril is a Henkel brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/pril-27222',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Henkel\'s own brand page for Pril (read live today). Parent boycotted via Henkel Soad Ltd, reg. 510494321 (read live today). Egyptian retail: Jumia\'s Pril storefront lists \'Dishwashing Liquid Detergent 2.55L\' a ... (basis continues in the row\'s own note)',
    tierSource: 'transcript'
  },
  {
    brand: 'Close Up Deep Action',
    company: 'Unilever - Close Up is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/personal-care/close-up/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Close Up (row BX109-009): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Harpic Original',
    company: 'Reckitt Benckiser Group plc - Harpic is a Reckitt brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.harpic.co.uk/toilet/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: UPGRADE (verdict unchanged: YES). Adds a price to the Harpic row already in the file at BX117-007. Harpic\'s own toilet-cleaning page (read live today); parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 5127909 ... (basis continues in the row\'s own note) Arabic alias added (هاربيك): Arabic rendering read from the Arabic Wikipedia article titled هاربيك - https://ar.wikipedia.org/wiki/%D9%87%D8%A7%D8%B1%D8%A8%D9%8A%D9%83 Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Harpic (Egypt) (row BX37-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cif Multi-Purpose Cream',
    company: 'Unilever - Cif is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/home-care/cif/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Cif (row BX109-012): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Milka',
    company: 'Mondelez International (US) - boycotted under Ahmed\'s American-company criterion, no Israeli registration to cite (BX67 finding)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/chocolates/milka-choco-with-milk-98g/p/117482',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Bueno',
    company: 'Ferrero Group (Italy) - ruled boycotted by Ahmed (29/11)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/kinder-bueno12-5g/p/688897',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bounty',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/bounty-chocolate-coconut-50g/p/657671',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Twix',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/twix-chocolate-biscuit-50g/p/383049',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Galaxy chocolate',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/chocolates/galaxy-milk-chocolate-56g/p/485403',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mars Celebrations',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/mini-chocolates/mars-celebrations-pack-196g/p/644713',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Diva',
    company: 'ADCO - Alexandria Detergents and Chemicals Company (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.adcoegypt.com/brand.php?id=5',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'usine',
    company: 'Almarai (Saudi Arabia) - L\'usine is an Almarai bakery brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.almarai.com/en/brands/lusine',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'RichMix',
    company: 'RichMix (Egypt) - private joint stock company, El-Obour Industrial City',
    tier: 'egypt-local-verified',
    source: 'https://richmixeg.com/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Torta',
    company: 'Marassi Group (Egypt) - Torta is a Marassi Group brand',
    tier: 'egypt-local-verified',
    source: 'https://www.marassigroup.com/en/brands/torta',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dreem',
    company: 'Dreem Mashreq Foods S.A.E. (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dreem.com.eg/contactus.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Marwa',
    company: 'El Marwa for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.elmarwaegypt.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: '5 Minutes',
    company: 'Froneri (Nestle/R&R ice-cream joint venture) - Nestle holds a stake, so the parent-stake rule applies',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Haagen-Dazs',
    company: 'General Mills (US) brand, made by Froneri - boycotted on both counts',
    tier: 'us-parent-rule',
    source: 'https://www.generalmills.com/our-food/brands/haagen-dazs',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bekhero',
    company: 'Juhayna Food Industries (Egypt) - Bekhero is a Juhayna brand',
    tier: 'egypt-local-verified',
    source: 'https://www.juhayna.com/brands-category/bekhero/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fogg',
    company: 'Vini International (India) - Fogg is Vini\'s brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.viniinternational.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oreo ice cream',
    company: 'Mondelez International (US) brand, made under licence by Froneri (Nestle joint venture)',
    tier: 'us-parent-rule',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Oreo (Egypt) (row BX77-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cadbury Dairy Milk ice cream',
    company: 'Mondelez International (US) brand, made under licence by Froneri (Nestle joint venture)',
    tier: 'us-parent-rule',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Cadbury Dairy Milk (Egypt) (row BX77-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nescafe Gold',
    company: 'Nestle SA (Switzerland) - Nescafe Gold is a Nescafe line',
    tier: 'owner-ruling',
    source: 'https://www.nescafe.com/coffees/range/gold',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a product of Nescafe (row BX120-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maggi Chicken Stock',
    company: 'Nestle SA (Switzerland) - Maggi is a Nestle brand',
    tier: 'owner-ruling',
    source: 'https://www.maggiarabia.com/en/maggi%E2%80%99s-stock-range/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Alias narrowed so the bare brand alias ماجي points at the Maggi brand row alone. Marked as a product of Maggi (row BX120-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lipton Yellow Label',
    company: 'Lipton (brand) - Ahmed ruled Lipton boycotted with PepsiCo (26/11)',
    tier: 'us-parent-rule',
    source: 'https://www.lipton.com/ca/en/our-teas/yellow-label%C2%AE-black-tea/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Lipton (row BX200-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Knorr Chicken Stock cubes',
    company: 'Unilever - Knorr is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/foods/knorr/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Knorr (row BX119-007): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lipton Pure Green Tea',
    company: 'Lipton brand - Ahmed ruled Lipton boycotted with PepsiCo (26/11)',
    tier: 'us-parent-rule',
    source: 'https://www.lipton.com/ca/en/our-teas/green-tea/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX368-BASIS-REPAIR-8, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Lipton (row BX200-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Comfort Spring Dew fabric softener',
    company: 'Unilever - Comfort is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/home-care/comfort/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Unilever Arabia\'s own Comfort page (read live today); Comfort is already rowed YES at brand level and this row carries the variant with a price. Parent boycotted via Unilever Israel Home and Personal Care Ltd, ... (basis continues in the row\'s own note) Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Comfort (row BX87-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hellmann\'s Light Mayonnaise',
    company: 'Unilever - Hellmann\'s is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/foods/hellmanns/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Hellmann\'s (row BX323-002): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lion',
    company: 'Senyorita, part of Americana Foods (Americana Group, Kuwait)',
    tier: 'egypt-boycott-americana',
    source: 'https://www.potatopro.com/companies/lion',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Big Chips',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Balance',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ponky',
    company: 'Class A Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://classatrading.com/brand/ponky-2/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pretzo',
    company: 'Kemet for Natural Food (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.kemetfood.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rusky',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shani',
    company: 'PepsiCo',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Shani_(drink)',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maxi Cola',
    company: 'Water Products Egypt (WAPCO), part of BPC Holding (Lebanon)',
    tier: 'not-boycotted-verified',
    source: 'https://wapcoegypt.com/who-we-are/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aqua Delta',
    company: 'Water Products Egypt (WAPCO), part of BPC Holding (Lebanon)',
    tier: 'not-boycotted-verified',
    source: 'https://wapcoegypt.com/who-we-are/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'belVita',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/belvita/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lotus Biscoff',
    company: 'Lotus Bakeries NV (Belgium)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lotusbakeries.com/lotus-bakeries-nice-meet-you',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bakey\'s',
    company: 'AFI Foods, part of K Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://kgroup-eg.com/unveiling-bakeys-a-culinary-triumph-crafted-by-afi-foods-a-k-group-subsidiary/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crunchy',
    company: 'PepsiCo (Chipsy for Food Industries)',
    tier: 'us-parent-rule',
    source: 'https://almalnews.com/486647/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dr. Oetker',
    company: 'Dr. Oetker / Oetker Group (Germany, Bielefeld)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oetker.com/about-us/who-we-are/corporate-structure',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonne Maman',
    company: 'Andros (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bonne-maman.com/pages/mentions-legales',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Betty Crocker',
    company: 'General Mills (US)',
    tier: 'us-parent-rule',
    source: 'https://www.generalmills.com/our-food/brands/betty-crocker',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: '7 Days',
    company: 'Mondelez International (US) via Chipita Global S.A.',
    tier: 'us-parent-rule',
    source: 'https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Melitta',
    company: 'Melitta Group (Germany, Minden) - family-owned',
    tier: 'not-boycotted-verified',
    source: 'https://www.melitta-group.com/en/ueber-uns/familienunternehmen',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dilmah',
    company: 'MJF Group (Sri Lanka) - Fernando family',
    tier: 'not-boycotted-verified',
    source: 'https://www.dilmahtea.com/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Elvan',
    company: 'Elvan Gida Sanayi ve Ticaret A.S. (Turkey, Istanbul)',
    tier: 'not-boycotted-verified',
    source: 'https://www.elvan.com.tr/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bebeto',
    company: 'Kervan Gida (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://kervangida.com/en/our-brands/bebeto',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Duplo',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Happy Hippo',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Tronky',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Schoko Bons',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Marked as a product of Kinder (row BX200-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Temmy\'s',
    company: 'Kellanova (US) via Mass Food Group, acquired 2015',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/kellogg-company-acquires-mass-food-group-egypts-leading-cereal-company-300149679.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX369-BASIS-REPAIR-9, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s Corn Flakes',
    company: 'Kellanova (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kelloggs.com/me/en/who-we-are/about-kellogg-menat-and-sa.html',
    checkedAt: '2026-12-05',
    note: 'Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Marked as a product of Kellogg\'s (cereals, Egypt) (row BX52-006): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nesquik Cereal',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/allbrands/nesquik',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Marked as a product of Nesquik (row BX131-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Barilla',
    company: 'Barilla G. e R. Fratelli S.p.A. (Italy, Parma) - family-owned',
    tier: 'not-boycotted-verified',
    source: 'https://albadeel.org/?s=Barilla',
    checkedAt: '2026-12-05',
    note: 'Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Tier corrected from egypt-local-verified to not-boycotted-verified: the owner is not Egyptian, and the Egyptian-shelves line in the note is where the product is sold, not who owns it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Givrex',
    company: 'Robert Mansour & Co. (Egypt, Alexandria) - Mansour family',
    tier: 'egypt-local-verified',
    source: 'https://givrex.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Ownership citation added (BX389-OWNER-CITE-3, 2026-12-05): https://www.givrex.com/about.html, read live, names Givrex, so the row no longer rests on a marketplace listing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Basma',
    company: 'El Orouba / AJWA Group for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://oroubafoods.com/en/brands/basma',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Temmy\'s NutriFit',
    company: 'Kellanova (US) via Mass Food Group',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/kellogg-company-acquires-mass-food-group-egypts-leading-cereal-company-300149679.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Temmy\'s (row BX277-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s Coco Pops',
    company: 'Kellanova (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kelloggs.com/me/en/who-we-are/about-kellogg-menat-and-sa.html',
    checkedAt: '2026-12-05',
    note: 'Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Marked as a product of Kellogg\'s (cereals, Egypt) (row BX52-006): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunbulah',
    company: 'Sunbulah Group (Saudi Arabia, Jeddah)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sunbulah.com/en',
    checkedAt: '2026-12-05',
    note: 'Re-tiered from the placeholder \'unmapped\', which the app does not recognise and drops. Verdict unchanged. The tier is taken from the basis the row already carries. Tier corrected from egypt-local-verified to not-boycotted-verified: the owner is not Egyptian, and the Egyptian-shelves line in the note is where the product is sold, not who owns it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Imtenan',
    company: 'Imtenan (Egypt, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://imtenan.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gardino',
    company: 'UEFCON - Upper Egypt for Concentrates and Juices (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://uefcon.com/giardino/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wadi Food',
    company: 'Wadi Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.wadi-food.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Menz & Gasser',
    company: 'Menz & Gasser (family-owned, Trentino-Alto Adige, Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.menz-gasser.it/en/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Abu Auf',
    company: 'Abu Auf (Egypt, founded 2010)',
    tier: 'egypt-local-verified',
    source: 'https://www.abuauf.com/en/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript',
    prefixes: ['622301143','622300631','622300169','622300476']
  },
  {
    brand: 'Don Lopez',
    company: 'Don Lopez (brand whose own site names an Egyptian mother company)',
    tier: 'egypt-local-verified',
    source: 'https://don-lopez.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Obour Land',
    company: 'Obour Land for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.obourland.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Katilo',
    company: 'Abd El-Moneim Katilo & Sons (Egypt, family business since 1910)',
    tier: 'egypt-local-verified',
    source: 'https://madeinegypt.imc-egypt.org/company/25',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Harvest',
    company: 'Harvest Foods (Egypt, private shareholding company founded 1998)',
    tier: 'egypt-local-verified',
    source: 'https://buymassry.com/harvest-foods-en/tomato-paste-by-harvest-foods/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'American Garden',
    company: 'GEMCO, Global Export Marketing Co. (New York, USA)',
    tier: 'us-parent-rule',
    source: 'https://www.globalxport.com/company/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Almarai',
    company: 'Almarai Company (Saudi Arabia, listed on Tadawul)',
    tier: 'not-boycotted-verified',
    source: 'https://www.almarai.com/en/contact-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Italiano',
    company: 'Savola Foods / Afia International (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gulfood.com/gulfood-2026-products/italiano',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Regina',
    company: 'Regina Company for Pasta and Food Industries (Egypt, since 1986)',
    tier: 'egypt-local-verified',
    source: 'https://pastaregina.com/corporate/about-us/our-heritage/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dina Farms',
    company: 'Dina Farms (Egypt), a Qalaa Holdings company',
    tier: 'egypt-local-verified',
    source: 'https://www.dinafarms.com/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pinar',
    company: 'Pinar Sut, Yasar Holding (Turkey, Izmir)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yasar.com.tr/en/companies-and-sector-activities/detail/Pinar-Sut/115/187/0',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Arosa',
    company: 'El Arosa Tea (Egypt)',
    tier: 'egypt-local-verified',
    source: 'http://elarosatea.com/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Source recorded over plain http 2026-12-05: elarosatea.com does not serve https (the TLS connection fails), while http://elarosatea.com/about/ returns 200, so the plain-http URL is the only reachable first-party source for this row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ahmad Tea',
    company: 'Ahmad Tea Limited (UK, family company)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ahmadtea.com/our-story/',
    checkedAt: '2026-12-04',
    note: 'NO. British. Ahmad Tea is a family-owned UK tea company, registered at Companies House as Ahmad Tea Limited, company number 02019274. British ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Ahmad Tea English Breakfast 250g EGP 221.99 at Carrefour.',
    tierSource: 'transcript'
  },
  {
    brand: 'Orouba',
    company: 'Orouba Coffee (Egypt, since 1945)',
    tier: 'egypt-local-verified',
    source: 'https://oroubacoffee.com/ar/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shaheen',
    company: 'Shaheen Coffee (Egypt, founded 1937)',
    tier: 'egypt-local-verified',
    source: 'https://shaheencoffee.com/ar/pages/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cofftea',
    company: 'Cofftea Trading Co. Ltd (Khartoum, Sudan)',
    tier: 'not-boycotted-verified',
    source: 'https://cofftea.net/en/contact-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mario',
    company: 'Mansour Manufacturing & Distribution Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Montana',
    company: 'The United Company for Food Industry (Egypt, family-owned since 1985)',
    tier: 'egypt-local-verified',
    source: 'https://www.montanaeg.com/en/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Green House',
    company: 'UEFFI, Upper Egypt for Food Industries (Egypt, founded 2009 by the National Bank of Egypt and Banque Misr)',
    tier: 'egypt-local-verified',
    source: 'https://ueffi.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX370-BASIS-REPAIR-10, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beyti',
    company: 'Almarai (Saudi Arabia); Beyti is its Egyptian subsidiary',
    tier: 'not-boycotted-verified',
    source: 'https://beyti.eg/corporate/about-beyti/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Juhayna',
    company: 'Juhayna Food Industries (Egypt, listed on the Egyptian exchange as JUFO)',
    tier: 'egypt-local-verified',
    source: 'https://english.mubasher.info/markets/EGX/stocks/JUFO/profile/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Labanita',
    company: 'Mansour Manufacturing & Distribution Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crystal',
    company: 'ARMA Group (Egypt), a subsidiary of the Hayel Saeed Anam Group, HSA (Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zeina',
    company: 'Zeina Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://zeinagroup.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Vache Qui Rit',
    company: 'Bel Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.belfoodservice.com/about-us/bel-at-glance/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiri',
    company: 'Bel Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.belfoodservice.com/about-us/bel-at-glance/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pfanner',
    company: 'Hermann Pfanner Getranke (Austria, family-owned since 1856)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pfanner.com/en/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Roots',
    company: 'Roots Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://rootsegy.com/pages/about',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Teama',
    company: 'Best Cheese Company for Dairy Products (Egyptian operating company, Obour City), a subsidiary of Lactalis (France)',
    tier: 'not-boycotted-verified',
    source: 'https://tmtdistribution.com/en/dairy-teama.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rehana',
    company: 'Rehana (founded 1997 as Haboba Family Company, 100% Egyptian capital)',
    tier: 'egypt-local-verified',
    source: 'https://www.rehanaproducts.com/en/home',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nana',
    company: 'Essity AB (Stockholm, Sweden, listed on Nasdaq Stockholm)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nana-me.com/en-ae/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Feba',
    company: 'ADCO, Alexandria Detergents and Chemicals Company (Egypt), part of ABCO Group',
    tier: 'egypt-local-verified',
    source: 'https://www.adcoegypt.com/brand.php?id=3',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oxi',
    company: 'ARMA Soap and Detergents (Egypt), part of the MASMAN Group (family business from Yemen, 1938)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/ar/_files/ugd/323294_ce8699258f604005b6d1523669b93410.pdf',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ludwik',
    company: 'Grupa INCO (Poland)',
    tier: 'not-boycotted-verified',
    source: 'https://inco.pl/en/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fine Baby',
    company: 'Fine Hygienic Holding (Jordan; Nuqul Group). Same owner as Fine tissues, BX291-001',
    tier: 'not-boycotted-verified',
    source: 'https://finehh.com/brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Fine (row BX46-001): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s Noodles',
    company: 'Kellanova (Kellogg), through the Kellogg Tolaram joint venture with Tolaram Group',
    tier: 'owner-ruling',
    source: 'https://newsroom.kellanova.com/2025-6-3A-Decade-of-Impact-How-Our-Partnership-with-Tolaram-Fuels-Strategic-Growth-in-Africa',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a product of Kellogg\'s (cereals, Egypt) (row BX52-006): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Americana Foul',
    company: 'Americana Group (Kuwait-origin, Dubai-based; Americana Foods)',
    tier: 'egypt-boycott-americana',
    source: 'https://www.americanafoods.com/our-history/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Alias narrowed on 5 December 2026 so the bare brand name points at the brand row and this row is found by its own wording. Marked as a product of Americana (row BX312-004): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Koki',
    company: 'Americana Group (Kuwait-origin, Dubai-based), Egyptian Americana brand',
    tier: 'egypt-boycott-americana',
    source: 'https://www.koki.com.eg/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'California Garden',
    company: 'Americana Foods / Americana Solutions (Americana Group), acquired 2024',
    tier: 'egypt-boycott-americana',
    source: 'https://solutions.americanafoods.com/company-history/2024/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tolido',
    company: 'Talas Group (Syria), which owns the Tolido brand; Egyptian branch in Qalubiya',
    tier: 'not-boycotted-verified',
    source: 'https://tolido-group.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Terra',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zaza',
    company: 'Alporsaideya for Food Industries (البورسعيدية للصناعات الغذائية), South Port Said, part of Suleiman Group, which produces Zaza; Carrefour sells it as one of its own-label oils',
    tier: 'not-boycotted-verified',
    source: 'https://portsfi.com/zaza-edible-sunflower-oil/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nile Garden',
    company: 'Nile Garden for Food Industries (Egypt), founded 2014',
    tier: 'not-boycotted-verified',
    source: 'https://www.nile-garden.com/About',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dobella',
    company: 'Al Mashreq Gardens for Import and Trade (Egypt), which sells the Dobella brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Almashreq-Gardinz-Trade-Dobella-Vanilla/dp/B0CP61N32G',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX371-BASIS-REPAIR-11, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gold Alex',
    company: 'Gulf Egyptian Center (Egypt), privately owned by Mohamed Tarek Fouad, founded 1990',
    tier: 'not-boycotted-verified',
    source: 'https://www.goldalex.net/Profile-En.htm',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Bawadi',
    company: 'Harvest Foods (Egypt), the Alexandria canner that sells the El Bawadi brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.earabicmarket.com/en/elbawadi',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hero Delicia',
    company: 'Hero Group (Switzerland), through Hero MEA',
    tier: 'not-boycotted-verified',
    source: 'https://herodelicia.heromea.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Elano',
    company: 'Valley Water for Water and Beverage Bottling (100% Egyptian joint stock company), Wadi El Natrun',
    tier: 'not-boycotted-verified',
    source: 'https://valleywaterco.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shahrazad',
    company: 'Upper Egypt for Food Industries (UEFFI), Egyptian shareholding company in Beni Suef, founded 2009',
    tier: 'egypt-local-verified',
    source: 'https://www.ueffi.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mntra Gardens',
    company: 'MNTRA Food Group (Egypt, Dokki, Cairo), private-label and own-brand IQF frozen fruit and vegetable supplier',
    tier: 'egypt-local-verified',
    source: 'https://mntraeg.com/mntra-gardens/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Americana',
    company: 'Americana Group (Kuwait-origin, Dubai-based; Adeptio and Saudi PIF shareholders), frozen fruit and vegetable plants in Egypt',
    tier: 'egypt-boycott-americana',
    source: 'https://www.americanafoods.com/our-history/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunshine',
    company: 'Mansour Manufacturing & Distribution Group (MMD), part of the Egyptian Mansour Group',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Xpress',
    company: 'Mansour Manufacturing & Distribution Group (MMD), Egyptian Mansour Group',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Blanco',
    company: 'Mansour Manufacturing & Distribution Group (MMD), Egyptian Mansour Group',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Belhana',
    company: 'Mansour Manufacturing & Distribution Group (MMD), Egyptian Mansour Group; made at SECLAM',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'YES!',
    company: 'Mansour Manufacturing & Distribution Group (MMD), Egyptian Mansour Group; made at SECLAM',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dolphin',
    company: 'AM Group Misr (Egyptian trading and food company, Cairo, established 1995)',
    tier: 'egypt-local-verified',
    source: 'https://amgroup-egypt.com/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mazaq',
    company: 'AM Group Misr (Egyptian, Cairo), own brand alongside Dolphin and Mix Mix',
    tier: 'egypt-local-verified',
    source: 'https://amgroup-egypt.com/about/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Break',
    company: 'Al Jawhara Group (Egypt, Alexandria; food manufacturer since 1979)',
    tier: 'egypt-local-verified',
    source: 'https://www.aljawharagroup.com/en/snacks.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Windows',
    company: 'Americana Group (Kuwait-origin, Dubai-based; Adeptio and Saudi PIF shareholders), made in its Egyptian plants',
    tier: 'egypt-boycott-americana',
    source: 'https://www.americanafoods.com/product-category/snacks/extruded-products/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lino Oats',
    company: '4A Nutrition (Cairo, Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://linooats.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fury Energy',
    company: 'Coca-Cola HBC (the Coca-Cola Company\'s bottling group), sold in Egypt through Coca-Cola HBC Egypt',
    tier: 'us-parent-rule',
    source: 'https://eg.coca-colahellenic.com/en/our-24-7-portfolio/brands/coca-cola-energy/fury-energy',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Agwad',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ranvito',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shiny',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Darahem',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gold Sesame',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Raphy\'s',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Premier',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Almazag',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'HAMA',
    company: 'Majid Al Futtaim Retail (UAE), the Carrefour franchise operator in Egypt; the label belongs to the retailer, not to the Egyptian factory that packs it',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX372-BASIS-REPAIR-12, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ezbetna',
    company: 'Ezbetna (Egyptian dairy, Zamalek, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://ezbetna.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Milkman',
    company: 'Milky\'s (Egyptian family dairy farm, Giza, Sheikh Zayed; farm since 1996)',
    tier: 'egypt-local-verified',
    source: 'https://milkys.net/Our-Story',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Reefy',
    company: 'Milky\'s (Egyptian family dairy farm, Giza, Sheikh Zayed)',
    tier: 'egypt-local-verified',
    source: 'https://www.milkys.net/Reefy',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Egyptian Growers',
    company: 'Egyptian Growers Co., part of Hashem Brothers (Egyptian essential-oils and food producer), Cairo',
    tier: 'egypt-local-verified',
    source: 'https://egyptiangrowers.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bahi',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clorel',
    company: 'ADCO, Alexandria Detergents and Chemicals Company (Egypt, New Borg El Arab), part of ABCO Group',
    tier: 'egypt-local-verified',
    source: 'https://www.adcoegypt.com/brand.php?id=4',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rivoli',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Brix',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dosh',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/brands',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Wafeer',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Joy',
    company: 'Arma Soap & Detergents (Arma Group, Egypt), part of the Hayel Saeed Anam Group (HSA, Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mood',
    company: 'Mood Egypt (Egyptian hair and skin care brand, Mohandseen, Giza)',
    tier: 'egypt-local-verified',
    source: 'https://moodeg.com/ar/product/%d9%85%d9%88%d9%88%d8%af-%d9%83%d9%8a%d8%b1%d8%a7%d8%aa%d9%8a%d9%86-%d8%a8%d9%84%d8%b3-%d8%b4%d8%a7%d9%85%d8%a8%d9%88-%d8%a5%d8%b5%d9%84%d8%a7%d8%ad-%d9%85%d9%83%d8%ab%d9%81-%d8%ae%d8%a7%d9%84%d9%8d/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Haj Arafa',
    company: 'Arafa El Attar Group for Food Industries and Cosmetics (Egyptian, founded 1968, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://hajarafa.com/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Puvana',
    company: 'Global Industrial & Development LLC (Global for Industrialization & Development), Cairo, Egypt',
    tier: 'egypt-local-verified',
    source: 'http://puvana.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Daria',
    company: 'Nahrain for Food Industries (Egyptian, founded 2000, Maadi, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://nahrain.info/en/about.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hania',
    company: 'Nahrain for Food Industries (Egyptian, founded 2000, Maadi, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://nahrain.info/en/about.html',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Squeasy',
    company: 'AWA Food Solutions (AWA Group), Cairo, Egypt',
    tier: 'egypt-local-verified',
    source: 'https://squeasy.me/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amira',
    company: 'IFFCO (UAE multinational), made by IFFCO Egypt, established 1999, with a refining plant in Suez',
    tier: 'not-boycotted-verified',
    source: 'https://iffco.com/international-operations/egypt/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dayma',
    company: 'Mediterraneo (Egyptian commodities and food group, offices in Cairo, factories in Fayoum, Gamasa and Damietta)',
    tier: 'egypt-local-verified',
    source: 'https://dayma-eg.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dixie Mills',
    company: 'Green Meadows for Food Industries (Egypt, 6th of October City, Giza)',
    tier: 'egypt-local-verified',
    source: 'https://www.dixie-mills.com/en/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chefy Mix',
    company: 'EGEU Foods (Egypt, Nasr City head office, factory in 10th of Ramadan City)',
    tier: 'egypt-local-verified',
    source: 'https://egeufoods.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bubuzy',
    company: 'Smartverse (Egyptian distribution group, New Cairo), through its Smart Goods FMCG arm',
    tier: 'egypt-local-verified',
    source: 'https://smartverse-eg.com/bubuzy/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Avanti',
    company: 'Khaled Khoshala for Industry and Trading Co. (Egypt, Obour City, Qalyubia)',
    tier: 'egypt-local-verified',
    source: 'https://khoshala.net/brands/avanti/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mobi',
    company: 'Mobi for Development and Processing (Egyptian cheese maker, Cairo, since 1990)',
    tier: 'egypt-local-verified',
    source: 'https://mobidp.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Rashidi El Mizan',
    company: 'Olayan Group (Saudi Arabia), which bought 100% of the company from Qalaa Holdings in November 2015',
    tier: 'not-boycotted-verified',
    source: 'https://dailynewsegypt.com/2015/11/10/qalaa-seals-sale-and-purchase-of-rashidi-el-mizan/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mlekovita',
    company: 'Mlekovita dairy cooperative (Poland, Wysokie Mazowieckie)',
    tier: 'not-boycotted-verified',
    source: 'https://mlekovita.com.pl/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domestos',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/brands/home-care/domestos/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Unilever brand (Unilever\'s own brand page). Unilever is boycotted by Ahmed\'s ruling, so the brand follows the parent. Sold widely in Egyptian supermarkets.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hellmann\'s',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Unilever brand. Unilever boycotted by Ahmed\'s ruling; the brand follows the parent. On Egyptian shelves (jars and squeeze packs). Source swap (BX382-SWAP2, 2026-12-05): the Hellmann\'s page under unilever.com/brands/foods-and-refreshment no longer returns readable text; replaced with Unilever\'s brands index, re-read live, which names Hellmann\'s. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Actimel',
    company: 'Danone (France)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/brands/dairy-plant-based-products/actimel.html',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Danone brand; Danone boycotted by Ahmed\'s ruling. Sold in Egyptian supermarkets in the chilled dairy aisle.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bugles',
    company: 'General Mills (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bugles.com/',
    checkedAt: '2026-12-05',
    note: 'YES. General Mills brand per the brand\'s own site. US parent rule. Sold in Egyptian supermarkets and kiosks.',
    tierSource: 'transcript'
  },
  {
    brand: 'OFF!',
    company: 'S.C. Johnson & Son (US)',
    tier: 'us-parent-rule',
    source: 'https://scjohnson.com/en/impact/insect-borne-disease/decades-of-expertise',
    checkedAt: '2026-12-05',
    note: 'YES. SC Johnson brand (SC Johnson\'s own history page). US parent rule. Insect repellents sold in Egyptian pharmacies and supermarkets.',
    tierSource: 'transcript'
  },
  {
    brand: 'Movenpick ice cream',
    company: 'Nestle (Switzerland), made through Froneri (Nestle/R&R ice-cream joint venture)',
    tier: 'owner-ruling',
    source: 'https://www.bus-ex.com/article/nestlr-egypt',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Owner correction to BX181-003: that row is the Mövenpick HOTEL brand (Accor SA, France) and stays as it is. The ice cream sold in Egyptian freezers is a different business: Nestle bought the international ice cream rights in 2003, the Egyptian Nestle plant has been the only one outside Europe producing it, and since 2016 it is made through Froneri (Nestle/R&R). Nestle is boycotted by Ahmed\'s ruling, so the ice cream is YES. Both roads lead to YES, but the row should name the ice-cream owner, not Accor. Marked as a product of Movenpick (row BX181-003): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Miko',
    company: 'The Magnum Ice Cream Company N.V. (Netherlands), 19.85% held by Unilever',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/investors/the-magnum-ice-cream-company-demerger/tmicc-frequently-asked-questions/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Answers the held question in BX323. Miko is the name Unilever\'s Heartbrand ice cream sells under in Egypt, and TMICC\'s own brand list still assigns Miko to Egypt. Unilever kept 19.85% of TMICC after the 6 December 2025 demerger (its own demerger FAQ says about 19.9%; the SEC filing and TMICC\'s AFM substantial-holder table both give 19.85%), and it plans to sell down over up to five years. Under Ahmed\'s any-stake rule that residual stake keeps the brand boycotted, so Miko is YES while the stake stands. Re-check when Unilever discloses a sale of the retained shares.',
    tierSource: 'transcript'
  },
  {
    brand: 'Magnum ice cream',
    company: 'The Magnum Ice Cream Company N.V. (Netherlands), 19.85% held by Unilever',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/investors/the-magnum-ice-cream-company-demerger/tmicc-frequently-asked-questions/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Magnum is TMICC\'s flagship brand and the ice cream sticks are sold in Egypt (amazon.eg listing, read live). Unilever\'s retained 19.85% stake in TMICC makes it boycotted under the any-stake rule. Re-check if Unilever sells the retained shares.',
    tierSource: 'transcript'
  },
  {
    brand: 'Baraka water',
    company: 'Nestle Waters Egypt (Nestle, Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.masrawy.com/news/news_economy/details/2019/10/27/1660003/%D9%86%D8%B3%D8%AA%D9%84%D9%87-%D9%85%D8%B5%D8%B1-%D9%84%D9%84%D9%85%D9%8A%D8%A7%D9%87-%D8%AA%D8%B9%D8%AA%D8%B2%D9%85-%D8%A7%D8%B3%D8%AA%D8%AB%D9%85%D8%A7%D8%B1-%D9%85%D9%84%D9%8A%D8%A7%D8%B1-%D8%AC%D9%86%D9%8A%D9%87-%D9%81%D9%8A-%D9%85%D8%B5%D8%B1-%D8%AE%D9%84%D8%A7%D9%84-6-%D8%B3%D9%86%D9%88%D8%A7%D8%AA-%D8%AD%D9%88%D8%A7%D8%B1-',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Flip of BX56-004, which was NO on a Yellow Pages entry for \'Baraka Mineral Water Co.\'. Baraka is Nestle Waters Egypt\'s own brand: its general manager told Masrawy in 2019 that the company bottles Baraka and Nestle water and holds about 40% of Egypt\'s bottled-water market, and the Nestle Water Egypt company profile lists Baraka as one of its products. Nestle is boycotted by Ahmed\'s ruling, so the water on the Egyptian shelf is YES. The earlier NO rested on a directory listing, which is not ownership proof.',
    tierSource: 'transcript'
  },
  {
    brand: '7 Up',
    company: 'Keurig Dr Pepper (US) owns the 7UP trademark. PepsiCo Egypt bottles it in Egypt (bottler relationship, recorded on BX119-002).',
    tier: 'us-parent-rule',
    source: 'https://www.keurigdrpepper.com/brands',
    checkedAt: '2026-12-05',
    note: 'BX339-ALIAS: brand relationship clarified, PepsiCo Egypt named as the bottler. Verdict unchanged (YES). Original note: YES. Dedupe, as Main asked: BX119-002 is the row that stays and 7UP becomes an alias of it; BX246-001 is merged into this row. The two earlier rows named different owners (PepsiCo in BX119-002, Keurig Dr Pepper in BX246-001) because both are right for differen',
    tierSource: 'transcript'
  },
  {
    brand: 'Huawei',
    company: 'Huawei Technologies Co., Ltd. (Shenzhen, China), owner of Huawei Israel R&D Ltd (formerly Toga Networks)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.ivc-online.com/companies/DB96093E-207A-E111-AC59-00155D32A403',
    checkedAt: '2026-12-05',
    note: 'YES. Flip of BX138-003, which was NO on a btech.com product page alone. Huawei owns an Israeli operating subsidiary: Huawei Israel R&D Ltd, formerly Toga Networks, a Hod Hasharon R&D centre it acquired in 2016 and still operates (the Matam Park tenant list carries it as \'Toga Networks Ltd. (Huawei)\'; IVC profiles it as Huawei\'s Israeli R&D subsidiary; it was added to the US Entity List in 2020 as a Huawei affiliate). It also runs a local marketing subsidiary, Huawei Israel. A registered Israeli subsidiary is a boycott condition under Ahmed\'s rule, so the verdict flips to YES. Note the trend: Toga\'s storage division closed in 2023 and its cloud division closed in February 2026 while the centre continued operating, so this row is worth a re-check if Huawei exits Israel. Applied to the app: the app shows this brand clear. The corpus basis is a registry record or the acquirer’s own announcement, which is the standard for adding a verdict.',
    tierSource: 'transcript'
  },
  {
    brand: 'Xiaomi',
    company: 'Xiaomi Corporation (Cayman Islands / Beijing, China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mi-il.co.il/terms',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-002, which rested on a btech.com product page. Xiaomi sells in Israel through Xiaomi Israel, a site run by Hamilton Electric & Electronics Ltd, which its own terms page names as the official Xiaomi importer with Israeli company number 513620708; Xiaomi\'s corporate materials do not show an Israeli subsidiary or R&D centre. An independent importer is not ownership, and importer-only presence is not a boycott condition, so NO stands on a real source now instead of a retailer listing.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oppo',
    company: 'Guangdong OPPO Mobile Telecommunications Corp., Ltd. (Dongguan, China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oppo.com/dk/legal/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-003, which rested on a btech.com product page. OPPO\'s legal notice identifies a Chinese company, and its Israeli presence is distribution only: Ronlight Group was named OPPO\'s official Israeli importer in February 2021 and still lists the brand, with no OPPO-owned Israeli company, factory or R&D site identified. Distribution through an independent importer is not ownership, so NO stands on a real source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tecno',
    company: 'Shenzhen Transsion Holdings Co., Ltd. (China), which owns TECNO',
    tier: 'not-boycotted-verified',
    source: 'https://www.transsion.com/en/about',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-006, which rested on a btech.com product page. Transsion\'s own site lists TECNO, itel and Infinix in its brand portfolio and identifies Shenzhen Transsion Holdings as a Chinese company dual-listed on the SSE STAR Market and HKEX. Registry check: the only similarly named Israeli company found is Transision Ltd (Hebrew תרנזיציון בע"מ), company 516555539, a private Tel Aviv company incorporated 7 February 2022 whose registered description is real-estate investment and rental. Nothing ties it to Transsion Holdings and it is not counted as an Israeli subsidiary, but it is the one loose end in this row, so it is flagged rather than buried.',
    tierSource: 'transcript'
  },
  {
    brand: 'Infinix',
    company: 'Shenzhen Transsion Holdings Co., Ltd. (China), which owns Infinix',
    tier: 'not-boycotted-verified',
    source: 'https://www.transsion.com/en/about',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-005, which rested on a btech.com product page. Infinix is one of Transsion\'s brands alongside TECNO and itel (Transsion\'s own site), and Transsion is a Shenzhen company. Same registry loose end as TECNO: a similarly named Israeli company, Transision Ltd (516555539), exists but is not established as Transsion\'s.',
    tierSource: 'transcript'
  },
  {
    brand: 'Panasonic',
    company: 'Panasonic Holdings Corporation (Japan); Panasonic Asia Pacific Pte Ltd is registered in Israel as foreign company 560032435',
    tier: 'israeli-registered-subsidiary',
    source: 'https://dbi.org.il/company/560032435',
    checkedAt: '2026-12-05',
    note: 'YES. Flip of BX138-006, which was NO on a btech.com product page alone. Panasonic is not merely imported: Panasonic Asia Pacific Pte Ltd is an active foreign company registered in Israel (number 560032435, registered 2 March 2016, Derech Begin 132 Tel Aviv), and Panasonic also has an Israeli company in Yokneam Illit that makes wireless communication systems for civil aircraft. Its consumer goods also come through an independent importer (Eurocom), but its own registered Israeli presence is what decides the row. A registered Israeli subsidiary is a boycott condition under Ahmed\'s rule. Applied to the app: the app shows this brand clear. The corpus basis is a registry record or the acquirer’s own announcement, which is the standard for adding a verdict.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toshiba',
    company: 'Toshiba Corporation (Japan); TV business sold to Hisense in 2017',
    tier: 'not-boycotted-verified',
    source: 'https://www.ynet.co.il/economy/article/ByTOcu11kw',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-007, which rested on a btech.com product page. Toshiba reaches Israel through independent importers, not its own operations: the Toshiba television franchise went to a joint company formed by the importers Newpan and Exit, and Toshiba air conditioners are distributed exclusively by Tadiran Carrier. Toshiba also sold its television business to Hisense in 2017. Import through third parties is not ownership and not a boycott condition, so NO stands on real sources.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sharp',
    company: 'Sharp Corporation (Japan); Israeli distribution through Ralco Agencies',
    tier: 'not-boycotted-verified',
    source: 'https://www.sharp-israel.co.il/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-008, which rested on a btech.com product page. Sharp has no Israeli subsidiary in the record: its Israeli site is Ralco\'s, and Ralco describes itself as the company that has represented Sharp in Israel since 1993 and is the official importer. Distribution through an independent importer is not ownership, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Electrolux',
    company: 'Electrolux AB (Sweden); Israeli site operated by Mini Line Ltd (Israeli distributor)',
    tier: 'not-boycotted-verified',
    source: 'https://www.electrolux.co.il/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-009, which rested on an amazon.eg product page. Electrolux products in Israel are handled by Mini Line Ltd (company 520039116, registered 5 July 1982, Granit 12 Petah Tikva), which its own purchase terms name as the company behind the Electrolux Israel site and the importer of the products. That is distribution, not ownership. No Electrolux-owned Israeli subsidiary appears in the record, so NO stands, but this is the one row in the cluster where the local operator\'s ownership should be re-checked if a deeper link turns up.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beko',
    company: 'Arcelik A.S. / Koc Group (Turkey); sold its Israeli subsidiary Beko Israel Household Appliances Ltd on 24 February 2025',
    tier: 'not-boycotted-verified',
    source: 'https://openintel.uk/beko/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-010, which rested on a btech.com product page. Beko\'s parent Arcelik did own an Israeli subsidiary, Beko Israel Household Appliances Ltd, which took over direct import and sales on 3 May 2024; Arcelik\'s filings record the sale of all its shares on 24 February 2025 and zero ownership by 31 March 2025. Ahmed\'s rule: a fully divested past presence is not boycotted. Beko Europe still holds an Israeli trademark registration, which is an IP right rather than an operation and does not flip the row. If the brand ever comes back under a group-owned Israeli entity, the row changes.',
    tierSource: 'transcript'
  },
  {
    brand: 'TCL',
    company: 'TCL Electronics (China); Israeli distribution through Electra Consumer Products',
    tier: 'not-boycotted-verified',
    source: 'https://tcl.ecp.co.il/dealers/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-005, which rested on a btech.com product page. TCL products in Israel are imported and marketed by Electra Consumer Products, whose TCL site names it as the official importer and handles warranty and authorised dealers. Distribution is not ownership, so NO stands on a real source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Midea',
    company: 'Midea Group (China); Israeli distribution through the Hamilton Group',
    tier: 'not-boycotted-verified',
    source: 'https://www.midea.co.il/about',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX138-011, which rested on a btech.com product page. Midea\'s own Israeli site states the brand is imported by the Hamilton Group, an Israeli import and distribution company founded in 1990 that holds the exclusive franchise for Midea alongside Xiaomi, Sansui and Hemilton. A franchise or importer arrangement is not ownership, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vivo',
    company: 'vivo Mobile Communication Co., Ltd. (China, BBK group); Israeli import by Benda Magnetics',
    tier: 'not-boycotted-verified',
    source: 'https://tech.walla.co.il/item/3505074',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-002, which rested on a btech.com product page. vivo launched in Israel in May 2022 through Benda Magnetics as the official importer, with the local vivo site and warranty run through that importer. Distribution through an independent importer is not ownership, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Realme',
    company: 'Realme (China, BBK group); Israeli import by BUG (Bug Multi-System Ltd)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lnk.co.il/shorty/realme-israel',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-003, which rested on a btech.com product page. Realme arrived in Israel in June 2020 through the BUG retail chain as its official importer, and Realme\'s Israeli warranty terms place the local importer and seller between the brand and the customer. Distribution is not ownership, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Honor',
    company: 'Honor Device Co., Ltd. (China; independent of Huawei since 2020); Israeli import by Cell-Now',
    tier: 'not-boycotted-verified',
    source: 'https://www.ynet.co.il/digital/mobile/article/s1zgxarcc',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX140-004, which rested on a btech.com product page. Honor separated from Huawei in 2020, when Huawei sold the brand to Zhixin New Information, and it operates as an independent company, so Huawei\'s Israeli R&D subsidiary does not carry over to it. In Israel the brand is imported by Cell-Now. No Honor-owned Israeli entity identified, so NO stands on real sources.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bake Rolls',
    company: 'Mondelez International (US), through its 2022 acquisition of Chipita Global S.A.',
    tier: 'owner-ruling',
    source: 'https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Flip of BX199-008, which was NO on a Wikipedia line alone. Bake Rolls is a Chipita brand, and Mondelez International completed its acquisition of Chipita Global S.A. on 3 January 2022; Mondelez\'s own release names the acquired brand portfolio and Romanian trade coverage records Bake Rolls among the brands now in Mondelez\'s portfolio. Mondelez is boycotted by Ahmed\'s ruling, so the parent flips the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bahlsen',
    company: 'Bahlsen GmbH & Co. KG (Germany, family-owned); Israeli import by Leiman Schlissel',
    tier: 'not-boycotted-verified',
    source: 'https://www.bahlsen.com/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX271-002, which rested on a Carrefour page plus a Wikipedia line. Bahlsen is a German family-owned biscuit maker, and its Israeli route to market is an independent importer: Leiman Schlissel states that all Bahlsen products in Israel are imported and marketed by it, and it has been launching Bahlsen lines in Israel since at least 2018. Import is not ownership, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Alfa Market',
    company: 'Alfa Market for Trade and Retail (Egypt), owned by Egyptian investors',
    tier: 'egypt-local-verified',
    source: 'https://www.shorouknews.com/news/view.aspx?cdate=10062023&id=4bcc5d77-b6db-436e-8d61-27afaa202ee2',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX191-010, which rested on a LinkedIn page. Alfa Market is an Egyptian chain founded in 1984; Shorouk News records that three Egyptian investors (Mamdouh El Amin, Mohamed Hussein, Mustafa El Sharif) bought the whole company in December 2019, and Cairo 24 records the later sale of individual branches to the Saudi Panda group during its debt restructuring. Egyptian ownership, no Israeli tie found, so NO stands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gourmet',
    company: 'Gourmet Group of Companies / Gourmet Egypt (Egypt), majority-held by B Investments',
    tier: 'egypt-local-verified',
    source: 'https://bpepartners.com/portfolio/gourmet/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX191-006, which rested on the retailer\'s own site. Gourmet is an Egyptian company founded in 2006 with 19 stores and two food factories; B Investments announced in September 2018 that it acquired 40% and funded a capital increase to reach about 53% of Gourmet Group, and BPE Partners lists it as an Egyptian food retailing and manufacturing business. Egyptian ownership, no Israeli tie found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beano\'s',
    company: 'La Poire Group (Egypt, Diab family)',
    tier: 'egypt-local-verified',
    source: 'https://www.cntravellerme.com/story/guide-to-zamalek-cairo',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX188-005, which rested on a mall directory page. Beano\'s belongs to La Poire Group, an Egyptian family business founded in 1975 and headquartered in Cairo; Condé Nast Traveller quotes La Poire\'s chief executive Shahira Diab describing Beano\'s as having grown out of a La Poire coffee shop, and the group\'s own page lists La Poire and Beano\'s Cafe among its brands. Egyptian ownership, no Israeli tie found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vezeeta',
    company: 'DrBridge Holdings Ltd (Vezeeta), founded in Egypt by Amir Barsoum and Ahmed Badr',
    tier: 'egypt-local-verified',
    source: 'https://www.vezeeta.com/en/Generic/OurTeam',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX191-014, which rested on the company\'s own directory page. Vezeeta is Egyptian-founded: the IFC\'s investment disclosure names DrBridge Holdings Ltd (Vezeeta) with its corporate headquarters at 124 Othman Ibn Affan Street, Heliopolis, Cairo, launched in Egypt in 2012, with the two co-founders among the primary shareholders. Egyptian ownership, no Israeli tie found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Funday',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX263-003, which rested on as-export and a noon listing. Ayman Shahin Group\'s own portfolio page lists its own labels created in 2014 as Al Tahya, Frooba, Fisherman, Funday and Sweetlife, and the Funday brand page says it is manufactured in the group\'s Egyptian factories. Ayman Shahin Group is Egyptian, founded in 1991, based in Heliopolis with factories in Obour City. Egyptian ownership, no Israeli tie found. Note the earlier reading of this brand as a Carrefour house label was wrong, and this row corrects it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Tahya',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX263-004, which rested on as-export alone. Ayman Shahin Group lists Al Tahya among the five own labels it created in 2014, and the brand page states the brand is owned by the Egyptian company Ayman Shahin Group, covering basmati rice and canned foods. Egyptian ownership, no Israeli tie found. Same correction as Funday: not a Carrefour house label.',
    tierSource: 'transcript'
  },
  {
    brand: 'Frooba',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX263-005, which rested on as-export alone. Frooba is one of the five own labels Ayman Shahin Group created in 2014, per the group\'s own portfolio page; the group is Egyptian, founded in 1991. Egyptian ownership, no Israeli tie found. Same correction: not a Carrefour house label.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fisherman',
    company: 'Ayman Shahin Group (Egypt) - own label, launched April 2018',
    tier: 'egypt-local-verified',
    source: 'https://fishermaneg.com/about-us',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX263-006, which rested on as-export alone. Fisherman\'s own site states it is part of the Ayman Shahin Group, one of Egypt\'s FMCG distributors and manufacturers, established April 2018 and selling canned tuna, sardines, caviar and pastes; the group\'s portfolio page lists Fisherman among the labels it created in 2014 and launched in 2018. Egyptian ownership, no Israeli tie found. Not a Carrefour house label.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sweetlife',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX263-007, which rested on as-export alone. Sweetlife is one of the five own labels Ayman Shahin Group created in 2014 per the group\'s portfolio page; the group is Egyptian, founded in 1991. Egyptian ownership, no Israeli tie found. The search also turns up unrelated businesses called Sweet Life in Dubai and Kuwait, which are not this brand and were not counted. Not a Carrefour house label.',
    tierSource: 'transcript'
  },
  {
    brand: 'elmenus',
    company: 'elmenus SAE (Egypt), founded 2011 by Amir Allam',
    tier: 'egypt-local-verified',
    source: 'https://www.global.vc/founders/elmenus',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX127-008, which rested on the company\'s own directory page. elmenus is an Egyptian food discovery and ordering platform founded in 2011 by Amir Allam and based in Cairo; Global Ventures lists it as an Egyptian portfolio company and EnterpriseAM records the 2025 CEO change from founder Allam to Walid El Saadany, with USD 30m raised from Algebra Ventures, Careem and Global Ventures. Egyptian ownership, no Israeli tie found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nintendo',
    company: 'Nintendo Co., Ltd. (Kyoto, Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nintendo.co.jp/ir/en/',
    checkedAt: '2026-12-05',
    note: 'NO. Re-sourced from BX141-005, which rested on a btech.com product page. Nintendo is a Kyoto-based Japanese company (its own investor relations site); its consoles reach Israel and Egypt through independent importers and distributors, and no Nintendo-owned or Nintendo-registered entity in Israel was identified. Under the Israeli-entity test an importer-only link is not a boycott condition, so NO stands. If a Nintendo subsidiary in Israel ever appears, this row flips.',
    tierSource: 'transcript'
  },
  {
    brand: 'McDonald\'s Egypt',
    company: 'McDonald\'s Corporation (US), which now owns and operates its Israeli restaurants directly after buying Alonyal Limited on 2 July 2024',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/63908/000006390824000123/R20.htm',
    checkedAt: '2026-12-05',
    note: 'YES, and the reason is now stronger than the franchise rule. McDonald\'s Corporation bought its Israeli franchisee: its SEC subsequent-events note records the completion of the Alonyal Limited acquisition on 2 July 2024, covering 228 restaurants in Israel, now consolidated as company-owned and operated rather than franchised. Reuters, AP, BBC and CNBC reported the deal in April 2024. In Egypt the brand runs through Manfoods-McDonald\'s Egypt, the Mansour Group franchisee that has held the licence since 1994. So the row rests on two independent facts: a US parent and McDonald\'s own Israeli operations.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hardee\'s Egypt',
    company: 'CKE Restaurants Holdings (US); Americana Restaurants is the MENA franchisee',
    tier: 'us-parent-rule',
    source: 'https://www.americanarestaurants.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-003, which rested on an elmenus listing. Hardee\'s belongs to CKE Restaurants Holdings, a US company, and Americana Restaurants states it has held the Hardee\'s franchise for forty years and operates the brand across ten MENA markets including Egypt, with 45 Egyptian stores at the end of 2022. US parent, and the Egyptian operator is a franchisee, which is context rather than ownership. Alias added: Hardee\'s Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domino\'s Pizza Egypt',
    company: 'Domino\'s Pizza, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dominos.com/en/about-pizza/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-004, which rested on an elmenus listing. Domino\'s Pizza is a US company (its own corporate site). Its Israeli business is run by the independent master franchisee Elgad Pizza Ltd and its Egyptian business by a local franchisee; both are franchise relationships, not ownership, so the row rests on the US parent. Alias added: Domino\'s Pizza Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pizza Hut Egypt',
    company: 'Yum! Brands (US); Egyptian and Israeli operations run by franchisees (Tabasco Holdings in Israel)',
    tier: 'us-parent-rule',
    source: 'https://www.yum.com/wps/portal/yumbrands/Yumbrands/company/our-brands',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-005, which rested on an elmenus listing. Pizza Hut belongs to Yum! Brands, a US company. In Israel the chain is run by Tabasco Holdings Ltd (514179803), an independent franchisee that has held the franchise since 2008, which is context and not ownership. The Egyptian business is likewise franchised. US parent decides the row. Alias added: Pizza Hut Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Subway Egypt',
    company: 'Subway (US, Roark Capital)',
    tier: 'us-parent-rule',
    source: 'https://www.subway.com/en-us/aboutus',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-007, which rested on an elmenus listing. Subway is a US company (its own corporate site); Egyptian restaurants are run by franchisees, which is context rather than ownership. The verdict rests on the US parent. Alias added: Subway Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dunkin\' Egypt',
    company: 'Inspire Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://inspirebrands.com/brands/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-010, which rested on an elmenus listing. Dunkin\' is an Inspire Brands brand (Inspire\'s own brand list), and Inspire is a US company. Egyptian outlets are franchisee-run, which is context rather than ownership. Alias added: Dunkin\' Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Baskin-Robbins Egypt',
    company: 'Inspire Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://inspirebrands.com/brands/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-011, which rested on an elmenus listing. Baskin-Robbins is an Inspire Brands brand (Inspire\'s own brand list), a US company. Egyptian outlets are franchisee-run, which is context rather than ownership.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chili\'s Egypt',
    company: 'Brinker International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.brinker.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-012, which rested on an elmenus listing. Chili\'s belongs to Brinker International, a US company whose corporate site carries Chili\'s and Maggiano\'s. Egyptian outlets are franchisee-run, which is context rather than ownership. Alias added: Chili\'s Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Starbucks Egypt',
    company: 'Starbucks Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.starbucks.com/about-us/company-information',
    checkedAt: '2026-12-05',
    note: 'YES, on the US parent. Re-sourced from BX124-013, which rested on an elmenus listing. Starbucks is a US company, and Egyptian stores run through a local licensee, which is context rather than ownership. Worth recording for accuracy: Starbucks is not in Israel and has not been since 2003, when it closed its six Tel Aviv stores and dissolved the Shalom Coffee joint venture with Delek (Starbucks held 19.5%). So this row should never be justified by an Israeli presence; the US parent is the whole basis. Alias added: Starbucks Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Costa Coffee Egypt',
    company: 'Costa Coffee, owned by The Coca-Cola Company (US)',
    tier: 'owner-ruling',
    source: 'https://www.coca-cola.com/gb/en/brands/costa-coffee',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Re-sourced from BX124-014, which rested on an elmenus listing. Costa Coffee sits in Coca-Cola\'s brand portfolio (Coca-Cola\'s own brand page), and Coca-Cola is boycotted by Ahmed\'s ruling, so the parent flips the brand. Egyptian outlets are franchisee-run. Alias added: Costa Coffee Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted. Source swap (BX382-SWAP2, 2026-12-05): the US Costa page no longer returns readable text; replaced with the Coca-Cola UK Costa page, re-read live, which names Costa.',
    tierSource: 'transcript'
  },
  {
    brand: 'TGI Friday\'s Egypt',
    company: 'TGI Friday\'s Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tgifridays.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX125-001, which rested on an elmenus listing. TGI Friday\'s is a US brand (its own site); Egyptian outlets are run by a franchisee, which is context rather than ownership. The US parent decides the row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Texas Chicken Egypt',
    company: 'Church\'s Texas Chicken (US)',
    tier: 'us-parent-rule',
    source: 'https://churchs.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX125-002, which rested on an elmenus listing. Texas Chicken is Church\'s Texas Chicken, a US brand (its own site). Egyptian outlets are franchisee-run, which is context rather than ownership.',
    tierSource: 'transcript'
  },
  {
    brand: 'Caribou Coffee Egypt',
    company: 'Caribou Coffee (US)',
    tier: 'us-parent-rule',
    source: 'https://www.cariboucoffee.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX125-003, which rested on an elmenus listing. Caribou Coffee is a US company (its own corporate page); Egyptian outlets run through a franchisee, which is context rather than ownership.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cold Stone Creamery Egypt',
    company: 'MTY Food Group (Canada), through its Kahala Brands subsidiary (US)',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/mty-completes-the-acquisition-of-kahala-brands-ltd-588307062.html',
    checkedAt: '2026-12-05',
    note: 'Parent line updated: the owner is MTY Food Group since the 2016 merger, which the Kahala brand list alone did not show. Verdict and tier unchanged, and the basis now says which rule carries it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Papa John\'s Egypt',
    company: 'Papa John\'s International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.papajohns.com/company/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-006, which rested on an elmenus listing. Papa John\'s is a US company (its own corporate site); Egyptian outlets run through a franchisee, which is context rather than ownership. Alias added: Papa John\'s Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Krispy Kreme Egypt',
    company: 'Krispy Kreme, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://investors.krispykreme.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-008, which rested on an elmenus listing. Krispy Kreme, Inc. is a US company (its own investor relations site); the Egyptian business runs through a franchisee, which is context rather than ownership. The US parent decides the row. Alias added: Krispy Kreme Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cinnabon Egypt',
    company: 'GoTo Foods (formerly Focus Brands, US)',
    tier: 'us-parent-rule',
    source: 'https://www.gotofoods.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX124-009, which rested on an elmenus listing. Cinnabon is a GoTo Foods brand (the company\'s own site lists Cinnabon and Auntie Anne\'s among its brands; GoTo Foods is the former Focus Brands, based in Atlanta). Egyptian outlets are franchisee-run, which is context rather than ownership. Alias added: Cinnabon Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Auntie Anne\'s Egypt',
    company: 'GoTo Foods (formerly Focus Brands, US)',
    tier: 'us-parent-rule',
    source: 'https://www.gotofoods.com/',
    checkedAt: '2026-12-05',
    note: 'YES. Re-sourced from BX125-004, which rested on an elmenus listing. Auntie Anne\'s is a GoTo Foods brand (the company\'s own site lists it alongside Cinnabon); GoTo Foods is the former Focus Brands, based in Atlanta. Egyptian outlets are franchisee-run, which is context rather than ownership. Alias added: Auntie Anne\'s Egypt. The app holds an Egypt-specific row and a base row for this brand; both carry the same verdict, so the Egypt name becomes an alias of the base brand and both rows stand. Nothing is merged or deleted.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kit Kat',
    company: 'Nestlé (Societe des Produits Nestle S.A.) - US registration 1022181',
    tier: 'owner-ruling',
    source: 'https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=KIT%20KAT&offices=EG',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Owner proof is the USPTO record read on the page today: KIT KAT, registration 1022181, current owner Societe des Produits Nestle S.A. The register is the right jurisdiction here because the owner is the Swiss parent that holds the mark worldwide, not a local distributor. Egyptian shelf: Carrefour Egypt lists KitKat 2 Finger Dark 17.7g and a four-finger multipack. Nestlé is one of Ahmed\'s ruled parents, so the brand is boycotted without needing a separate Israeli link. Egyptian jurisdiction check, read today in TMview filtered to Egypt: the Egyptian record for HAVE A BREAK, HAVE A KIT KAT, application EG/505421, filed 27/04/2023, class 30, status Registered, names the applicant as Societe des Produits Nestle S.A., a Swiss company. That is the Egyptian register naming the same owner as the US record, so the owner does not depend on the US filing alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'M&M\'s',
    company: 'Mars, Incorporated - US registration 0396914',
    tier: 'us-parent-rule',
    source: 'https://trademarks.justia.com/714/42/m-m-71442665.html',
    checkedAt: '2026-12-05',
    note: 'YES. Owner proof is the USPTO record read on the page today: M&M\'S, registration 0396914, current owner Mars, Incorporated. Egyptian shelf: Amazon Egypt carries M&M\'s Choco Pouch 150g and a peanut 45g pack. Mars is American, and American nationality alone makes the brand boycotted under R-13.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sheba',
    company: 'Mars, Incorporated - US registration 3151761',
    tier: 'us-parent-rule',
    source: 'https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=SHEBA&offices=EG',
    checkedAt: '2026-12-05',
    note: 'YES. Owner proof is the USPTO record read on the page today: SHEBA, registration 3151761, goods \'cat food\', owner Mars, Incorporated. The earlier SHEBA records in the same class are cancelled, so the live registration is the one cited. Egyptian shelf: Jumia Egypt carries a Sheba brand store. Mars is American, so the brand is boycotted under R-13; the pet-food line sits with Whiskas and Pedigree already rowed. Egyptian jurisdiction check, read today in TMview filtered to Egypt: 17 SHEBA records exist and none of them is Mars pet food. They are accessories, shapewear, an import-export company and the Kingdom of Sheba hotel group. So the Egyptian register carries no Mars SHEBA filing, which is recorded here rather than hidden; the owner evidence is the US registration plus the brand being on sale in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Friskies',
    company: 'Nestlé (Societe des Produits Nestle S.A.) - US registration 2412558',
    tier: 'owner-ruling',
    source: 'https://www.tmdn.org/tmview/#/tmview/results?page=1&pageSize=30&criteria=C&basicSearch=FRISKIES&offices=EG',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. YES. Owner proof is the USPTO record read on the page today: FRISKIES, registration 2412558, goods \'pet food\', owner Societe des Produits Nestle S.A. The word search alone threw up a company called Friskie Fries and several Purina marks, which is why the record was read by registration rather than by name. Egyptian shelf: Carrefour Egypt lists Purina Friskies cat food in 300g, 1.7kg and two 85g pouch flavours. Nestlé is a ruled parent, so the brand is boycotted. Egyptian jurisdiction check, read today in TMview filtered to Egypt: no rows found for FRISKIES. The Egyptian register carries no filing under that name, so the owner evidence is the US registration plus the Egyptian shelf page, and the product itself is branded Purina Friskies on the Carrefour listing.',
    tierSource: 'transcript'
  },
  {
    brand: 'Luna',
    company: 'Luna Co. for Perfumes & Cosmetics (Luna PAC), Luna Group, Egyptian, Amin family',
    tier: 'egypt-local-verified',
    source: 'https://luna.com.eg/pages/about-luna',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Arabic alias added (لونا): Arabic alias already carried by the same brand row BX152-001 - https://luna.com.eg/pages/about-luna',
    tierSource: 'transcript'
  },
  {
    brand: 'Bobana',
    company: 'Egyptian Company for Cosmetics (ECC Group, Egypt; operated via Vision Cosmetics); minority stake held by Lorax Capital Partners Fund II (Cairo PE, Dec 2021)',
    tier: 'egypt-local-verified',
    source: 'https://eccmasria.en.ecplaza.net/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ritter Sport',
    company: 'Alfred Ritter GmbH & Co. KG (Waldenbuch, Germany) - family business, imprint read live',
    tier: 'not-boycotted-verified',
    source: 'https://www.ritter-sport.com/imprint',
    checkedAt: '2026-12-05',
    note: 'New brand row. Six Ritter Sport lines are on the Egyptian shelf; the Alpine Milk 100 g bar was EGP 172.99 on the Carrefour Egypt product page read live 5 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Babybel',
    company: 'Bel Group (France) - Babybel is a Bel brand on Bel\'s own brand page',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupe-bel.com/en/our-brands/babybel/',
    checkedAt: '2026-12-05',
    note: 'Line row under the Bel parent row BX64-001. Carrefour Egypt lists it as "La Vache Qui Rit Babybel" 100 g at EGP 122.50, read live 5 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Merci',
    company: 'August Storck KG (Berlin, Germany) - Merci is a Storck brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.storck.com/en/company/storck-worldwide',
    checkedAt: '2026-12-05',
    note: 'Line row under the Storck parent row BX199-010. Merci Finest Selection 400 g was EGP 799.99 on the Carrefour Egypt product page read live 5 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toffifee',
    company: 'August Storck KG (Berlin, Germany) - Toffifee is a Storck brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.storck.com/en/company/storck-worldwide',
    checkedAt: '2026-12-05',
    note: 'Line row under the Storck parent row BX199-010. Toffifee 125 g was EGP 309.99 on the Carrefour Egypt product page read live 5 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ilou',
    company: 'Soreal (Brie, France) - Ilou is Soreal\'s brand, produced in Egypt by Soreal ME&NA, El Obour City',
    tier: 'not-boycotted-verified',
    source: 'https://www.soreal.fr/en/corporate/presentation/soreal-me&na',
    checkedAt: '2026-12-05',
    note: 'New brand row. Made in Egypt by a French company does not make it Egyptian-owned: the Egyptian registration itself names the French joint-stock company as applicant. Price read on the Carrefour Egypt product page just before writing: Ilou cheddar sauce 400 g, EGP 108.50.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fini',
    company: 'The Fini Company (Molina de Segura, Murcia, Spain) - Fini Golosinas',
    tier: 'not-boycotted-verified',
    source: 'https://www.finicompany.com/en/about-the-fini-company/who-we-are/',
    checkedAt: '2026-12-05',
    note: 'New brand row. Six Fini lines are on the Egyptian shelf; the Roller 20 g was EGP 32.50 on the Carrefour Egypt product page read live 5 Dec 2026. Register absence established by reading all 158 records of the contains query, not the first page.',
    tierSource: 'transcript'
  },
  {
    brand: 'Persil',
    company: 'Henkel AG & Co. KGaA (Henkel Egypt for Industry and Trade)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.persilegypt.com/meta/imprint.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rabea tea',
    company: 'AMS Baeshen & Co. (Saudi); distributed in Egypt by Tiba (Juhayna) and Raya FMCG for HoReCa',
    tier: 'not-boycotted-verified',
    source: 'https://www.juhayna.com/media-center/rabea-tea-joins-the-family-of-tiba-company-for-trade-and-distribution/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mimix',
    company: 'Edita Food Industries (Egypt), controlled by Berzi family via Quantum Investment BV (48.75%), Kingsway Fund, free float',
    tier: 'not-boycotted-verified',
    source: 'https://ir.edita.com.eg/en/share-corporate-information-overview',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'General',
    company: 'Henkel AG & Co. KGaA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.takeoff-egypt.com/employers/henkel',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Perwoll',
    company: 'Henkel AG & Co. KGaA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://cosmestry.com/henkel-egypt-investment-export-hub/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: Henkel\'s 2025 list of shares shows Henkel Soad Ltd., Natanya, Israel, 100% owned (page \'Israel\' entry). Arabic alias added (بيرول): Arabic product name read on an Egyptian retail or brand page (Perwoll) - https://www.carrefouregypt.com/mafegy/ar/detergent-specific/perwoll-gel-sport0-9kg/p/656105',
    tierSource: 'transcript'
  },
  {
    brand: 'Dettol',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/israel/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Harpic',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/brands/harpic/',
    checkedAt: '2026-12-05',
    note: 'Source moved to https after the same page was read live over TLS on 5 December 2026. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Finish',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.contact-us-reckitt.com/finish/finish.eg/en/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Microsoft',
    company: 'Microsoft Corporation (USA)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ring',
    company: 'Ring LLC / Amazon.com, Inc. (USA)',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hewlett Packard Enterprise',
    company: 'Hewlett Packard Enterprise Company (USA)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: '3M',
    company: '3M Company (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512112368',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kodak',
    company: 'Eastman Kodak Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.kodak.com/content/pdfs/corp/ISO-9001-2015-Certificate-Kodak-Israel-EN.PDF',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Marvel',
    company: 'Marvel Entertainment / The Walt Disney Company (USA)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line. Tier restored 2026-12-05: the corpus had replaced the campaign tier with an ownership tier; the campaign tier is what the row shipped with and what the app campaign reasoning reads.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gatorade',
    company: 'PepsiCo, Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/brands/gatorade',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX374-COVERAGE-ELEC, 2026-12-05): the app carries this brand and the corpus had no row for it. The verdict rests on the owner nationality or the registered Israeli company named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Borio',
    company: 'Mondelez Egypt Foods S.A.E. (Mondelez International, USA)',
    tier: 'us-parent-rule',
    source: 'https://www.trademarkelite.com/wipo/trademark/trademark-detail/802605/BORIO',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tasali',
    company: 'PepsiCo, Inc. (USA) - through Saudi Snack Foods',
    tier: 'us-parent-rule',
    source: 'https://manga.com.sa/news/grendizer-on-the-package-of-tasali-chips-in-collaboration-between-manga-productions-and-pepsico/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Food Trip',
    company: 'Food Trip (Egypt), fully owned by local shareholders',
    tier: 'egypt-local-verified',
    source: 'https://www.foodtripegypt.com/about-food-trip/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spuds',
    company: 'Food Trip (Egypt) - Spuds is a Food Trip brand',
    tier: 'egypt-local-verified',
    source: 'https://www.foodtripegypt.com/spuds-premium-potato-chips/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'HiGeen',
    company: 'Household and Toiletries Manufacturing Co. (HTM) / Munir Sukhtian Group (Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://higeen.co/pages/about-us',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Today',
    company: 'Philadelphia Chocolate Manufacturing Co. (Amman, Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://todaychocolate.com/about/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX376-BRANDS, 2026-12-05): a shelf brand the corpus did not carry, read from the owner\'s own page or the trademark record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ritz',
    company: 'Mondelez International (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Daim',
    company: 'Mondelez International (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cheez-It',
    company: 'Kellanova (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/55067/000162828025007118/k-20241228.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pop-Tarts',
    company: 'Kellanova (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/55067/000162828025007118/k-20241228.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Special K',
    company: 'Kellanova (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/55067/000162828025007118/k-20241228.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crest',
    company: 'Procter & Gamble (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lysol',
    company: 'Reckitt Benckiser Group (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512790908',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX377-BRANDS, 2026-12-05): read from the owner\'s own brands page, the owner\'s SEC filing, or the Israeli registry record named in the line.',
    tierSource: 'transcript'
  },
  {
    brand: 'Stayfree',
    company: 'Kenvue Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/brands',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX378-HOUSEHOLD, 2026-12-05): Stayfree is listed on Kenvue\'s own brands page, read live. Kenvue is the American consumer-health company spun off from Johnson & Johnson in 2023. No Israeli entity, Egyptian operator or licence was established for this row; the verdict rests on American ownership alone.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vitafusion',
    company: 'Church & Dwight Co., Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Church & Dwight\'s FY2025 10-K carries Vitafusion in its brand list, which is the ownership proof; the American nationality of the parent is what makes it boycotted. No Israeli entity or Egyptian operator was established for this row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Batiste',
    company: 'Church & Dwight Co., Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Church & Dwight\'s FY2025 10-K carries Batiste in its brand list. Verdict rests on the parent\'s American nationality; no separate Israeli or Egyptian entity was established for the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Waterpik',
    company: 'Church & Dwight Co., Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Church & Dwight\'s FY2025 10-K carries Waterpik in its brand list. Verdict rests on the parent\'s American nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'Trojan',
    company: 'Church & Dwight Co., Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Church & Dwight\'s FY2025 10-K carries Trojan in its brand list. Verdict rests on the parent\'s American nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'First Response',
    company: 'Church & Dwight Co., Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Church & Dwight\'s FY2025 10-K carries First Response in its brand list. Verdict rests on the parent\'s American nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'NYX',
    company: 'L\'Oreal SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-finance.com/site/URD24/app/en/uploads/2074/Document/loreal-urd-2024-en.82fc3.pdf',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): ownership comes from L\'Oreal\'s Universal Registration Document, which lists NYX among its brands; the boycott reason is L\'Oreal\'s own registered Israeli company, 520041757, read live on the Israeli register. L\'Oreal is French, so the row does not rest on nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'Urban Decay',
    company: 'L\'Oreal SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-finance.com/site/URD24/app/en/uploads/2074/Document/loreal-urd-2024-en.82fc3.pdf',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): ownership comes from L\'Oreal\'s Universal Registration Document, which lists Urban Decay among its brands; the boycott reason is L\'Oreal\'s own registered Israeli company, 520041757, read live on the Israeli register.',
    tierSource: 'transcript'
  },
  {
    brand: 'Thorntons',
    company: 'Ferrero Group (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.retail-week.com/finance/ferrero-completes-112m-acquisition-of-chocolatier-thorntons/5078149.article',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. New brand row (BX379-FILINGS, 2026-12-05): Ferrero bought Thorntons in 2015 and the completion was reported then; the boycott reason is Ahmed\'s direct ruling on Ferrero, not the brand\'s own nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jolly Rancher',
    company: 'The Hershey Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.hersheyland.com/brands',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Hershey\'s own brands page carries Jolly Rancher, which is the ownership proof; the American nationality of the parent is the boycott reason.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hefty',
    company: 'Reynolds Consumer Products Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.reynoldsconsumerproducts.com/brands',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): the brand page proves Reynolds owns Hefty; Reynolds is American by incorporation and listing. The New Zealand majority shareholder is named in the basis so it is not mistaken for an oversight; it changes nothing under R-13 or R-14.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scrubbing Bubbles',
    company: 'S.C. Johnson & Son, Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://scjohnson.com/en/our-brands',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): the page was reached at scjohnson.com/en/our-brands after the deeper product sub-paths returned no readable text; it lists Scrubbing Bubbles among SC Johnson\'s brands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clif',
    company: 'Mondelez International, Inc. (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000110398225000030/mdlz-20241231.htm',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX379-FILINGS, 2026-12-05): Mondelez\'s 10-K names Clif, which is the ownership proof after the 2022 acquisition; the parent\'s American nationality is the boycott reason.',
    tierSource: 'transcript'
  },
  {
    brand: 'Air Wick',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/egypt/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vanish',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/israel/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Durex',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/brands/durex/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Strepsils',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://drugs.doseshq.com/en/manufacturer/be5269ce-edd8-4a10-b935-6b2e35bae012/reckitt-benckiser-healthcare-united-partners-company',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sour Patch Kids',
    company: 'Mondelez International, Inc. (USA) through Mondelez Canada Inc.',
    tier: 'us-parent-rule',
    source: 'https://ised-isde.canada.ca/cipo/trademark-search/1164230',
    checkedAt: '2026-12-05',
    note: 'New brand row (BX381-MARKS, 2026-12-05): built on the trademark register record for the mark plus Mondelez International\'s Exhibit 21 subsidiary list, which names Mondelez Canada Inc. The register alone would have put this row on Canadian nationality; the filing is what carries it to the boycotted parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Estathé',
    company: 'Ferrero S.p.A. (Italy)',
    tier: 'owner-ruling',
    source: 'https://ised-isde.canada.ca/cipo/trademark-search/0376883',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. New brand row (BX381-MARKS, 2026-12-05): the trademark register names Ferrero S.p.A. as current owner of the mark, which is the ownership proof; the boycott reason is Ahmed\'s direct ruling on Ferrero, not the brand\'s nationality.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nivea',
    company: 'Beiersdorf AG (Beiersdorf Nivea Egypt LLC)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.beiersdorf.com/about-us/locations/global-presence',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: Beiersdorf\'s own site lists Israel entity Alpa-BDF Ltd.; its annual report names Alpa-BDF among consolidated entities with non-controlling interests (60% held by Beiersdorf per third-party audit https://openintel.uk/beie ... (basis continues in the row\'s own note) Arabic alias added (نيفيا): Arabic rendering read from the Arabic Wikipedia article titled نيفيا - https://ar.wikipedia.org/wiki/%D9%86%D9%8A%D9%81%D9%8A%D8%A7 Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hansaplast',
    company: 'Beiersdorf AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.beiersdorf.com/about-us/locations/global-presence',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oréal Paris',
    company: 'L\'Oréal S.A.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Arabic alias carried over from BX171-002 (BX397-DUPLICATES, 2026-12-05) when the duplicate row was retired. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay',
    company: 'L\'Oréal S.A.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/brands/dermatological-beauty-division/la-roche-posay/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: L\'Oréal Israel Ltd, registered Israeli company (see BX39). Arabic alias added (لاروش بوزيه): Arabic product name read on an Egyptian retail or brand page (La Roche-Posay) - https://www.noon.com/egypt-ar/la_roche_posay/ Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'NYX Professional Makeup',
    company: 'L\'Oréal S.A. (acquired 2014)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-finance.com/eng/news-release/loreal-signs-agreement-acquire-nyx-cosmetics',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: L\'Oréal Israel Ltd, registered Israeli company (see BX39). Arabic alias added (نيكس): Arabic product name read on an Egyptian retail or brand page (NYX) - https://tdawi.com/ar_eg/brand/nyx-professional-makeup',
    tierSource: 'transcript'
  },
  {
    brand: 'Pepsi',
    company: 'PepsiCo, Inc. (US) - Pepsi is PepsiCo\'s flagship cola brand per PepsiCo\'s own brand page',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/brands/pepsi',
    checkedAt: '2026-12-05',
    note: 'The corpus carried PepsiCo (parent, BX89-001) and the PepsiCo water and snack brands but not the cola itself. Pepsi is the most searched brand in the Egyptian list.',
    tierSource: 'transcript',
    prefixes: ['622300136']
  },
  {
    brand: 'Lactel',
    company: 'Lactalis Group (France, Besnier family-owned) - Lactel is a Lactalis brand per the group\'s own international brand page',
    tier: 'not-boycotted-verified',
    source: 'https://www.lactalis-international.com/en/brands/lactel',
    checkedAt: '2026-12-05',
    note: 'Added from the Arabic search list: Lactel is on Egyptian shelves and the corpus carried the Lactalis dairy rows without the brand itself.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kérastase',
    company: 'L\'Oréal S.A.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://int.lorealaccess.com/eg/brands/kerastase',
    checkedAt: '2026-12-05',
    note: 'Group brand list names Lancôme, YSL Beauté, Kérastase; L\'Oréal Israel Ltd registered in Israel (see BX39). Arabic alias carried over from BX239-005 (BX397-DUPLICATES, 2026-12-05) when the duplicate row was retired. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lancôme',
    company: 'L\'Oréal S.A.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.mallofegypt.com/en/stores/lancme',
    checkedAt: '2026-12-05',
    note: 'Group brand list names Lancôme, YSL Beauté, Kérastase; L\'Oréal Israel Ltd registered in Israel (see BX39). Arabic alias carried over from BX239-006 (BX397-DUPLICATES, 2026-12-05) when the duplicate row was retired. Verdict untouched.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yves Saint Laurent Beauty',
    company: 'L\'Oréal S.A.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.faces.eg/en/brands/ysl',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Maleka',
    company: 'Savola Group (Saudi)',
    tier: 'not-boycotted-verified',
    source: 'https://www.savola.com/en/investments/food-investments/savola-foods/el-maleka',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rashidi El-Mizan',
    company: 'Olayan Group (Saudi) via acquisition from Qalaa\'s Gozour (2015)',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2022/12/11/el-rashidi-el-mizan-to-embark-on-usd-150-mn-expansion-next-year/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Panda',
    company: 'Arab Dairy Products Co. (EGX: ADPC): Gadwa/Jadwa Industrial Development 36.7% (33.4% per Mubasher), Baraka for Trade and Investment 12.2%, El Hessn Consulting 8.8%',
    tier: 'egypt-local-verified',
    source: 'https://www.arabdairy.com/webfiles/annual_shareholders_report/BR2024_1_Eng.pdf',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Arosa tea',
    company: 'Badawy Group for Food Industries (Egyptian Badawy family; also Hawaa pasta)',
    tier: 'egypt-local-verified',
    source: 'http://www.badawygroup.net/ar/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Panadol',
    company: 'Haleon plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://dailynewsegypt.com/2025/06/01/haleon-captures-over-20-market-share-in-egypt-locally-manufactures-90-of-product-portfolio/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: Haleon CH Israel Ltd (reg. 515690758, Petah Tikva, formerly GSK Consumer Healthcare Israel) is an active registered Israeli company; Haleon\'s own supplier notice on haleon.com confirms it. Arabic alias added (بنادول): Arabic alias already carried by the same brand row BX121-001 - https://www.dawaagate.com/medicine/panadol-advance-500-mg-24-fctabs',
    tierSource: 'transcript'
  },
  {
    brand: 'Sensodyne',
    company: 'Haleon plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.haleonhealthpartner.com/en-eg/oral-health/brands/sensodyne/products/',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: Haleon CH Israel Ltd (reg. 515690758, Petah Tikva, formerly GSK Consumer Healthcare Israel) is an active registered Israeli company; Haleon\'s own supplier notice on haleon.com confirms it. Arabic alias added (سنسوداين): Arabic alias already carried by the same brand row BX121-002 - https://www.amazon.eg/-/en/Sensodyne-Toothpaste-Deep-Clean-Gel/dp/B085Q64735 Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bepanthen',
    company: 'Bayer AG (Bayer Limited Egypt LLC)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bepanthen.eg/en/imprint.php',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rani',
    company: 'Rani Refreshments, Aujan Group Holding with The Coca-Cola Company',
    tier: 'us-parent-rule',
    source: 'https://aujan.com/our-companies/fmgc/aujan-coca-cola-beverages-company/',
    checkedAt: '2026-12-05',
    note: 'Parent line corrected to Rani Refreshments, Aujan with The Coca-Cola Company after both lanes checked it against Coca-Cola and Aujan material on 5 December 2026. The brand rights sit with Rani Refreshments (Coca-Cola 50%) and the bottler Aujan Coca-Cola Beverages is 49% Coca-Cola, per Coca-Cola\'s SEC correspondence of 13 April 2018; the PepsiCo parent that a third-party ownership aggregator states is wrong and must not be reinstated from that source. Verdict and tier unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fine',
    company: 'Fine Hygienic Holding (Nuqul Group, Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://finehh.com/history/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'فاين مناديل جيب فلافي',
    company: 'Fine Hygienic Holding (Nuqul Group, Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://hypergreentree.com/products/cleaning-paper-6294018813460',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Barbican',
    company: 'Rani Refreshments, Aujan Group Holding with The Coca-Cola Company',
    tier: 'us-parent-rule',
    source: 'https://aujan.com/our-companies/fmgc/aujan-coca-cola-beverages-company/',
    checkedAt: '2026-12-05',
    note: 'Parent line corrected to Rani Refreshments, Aujan with The Coca-Cola Company after both lanes checked it against Coca-Cola and Aujan material on 5 December 2026. The brand rights sit with Rani Refreshments (Coca-Cola 50%) and the bottler Aujan Coca-Cola Beverages is 49% Coca-Cola, per Coca-Cola\'s SEC correspondence of 13 April 2018; the PepsiCo parent that a third-party ownership aggregator states is wrong and must not be reinstated from that source. Verdict and tier unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vimto',
    company: 'Brand: Nichols plc (UK, clean). Licensed regional manufacturer/bottler: Aujan Coca-Cola Beverages Company (49% Coca-Cola Company)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/cordial-drinks/vimto-syrup-650m/p/168832',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Colgate',
    company: 'Colgate-Palmolive Company (Colgate-Palmolive Egypt)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/514850486',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Palmolive',
    company: 'Colgate-Palmolive Company',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/514850486',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ariel',
    company: 'Procter & Gamble (P&G Egypt)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tide',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Downy',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonux',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Arabic alias added (بونوكس): Arabic alias already carried by the same brand row BX108-002 - https://www.amazon.eg/-/en/Bonux-Automatic-Powder-Detergent-Kilogram/dp/B0BHC1K1ZY',
    tierSource: 'transcript'
  },
  {
    brand: 'Always',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Braun',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Head & Shoulders',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pantene',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Herbal Essences',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fairy',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (YES): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Arabic alias added (فيري): Arabic product name read on an Egyptian retail or brand page (Fairy) - https://www.noon.com/egypt-ar/home-and-kitchen/household-supplies/dishwashing/dishwasher-detergent/fairy/feba/',
    tierSource: 'transcript'
  },
  {
    brand: 'Oral-B',
    company: 'Procter & Gamble',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pledge',
    company: 'S.C. Johnson & Son',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513650507',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Baygon',
    company: 'S.C. Johnson & Son',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513650507',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Estee Lauder',
    company: 'The Estee Lauder Companies Inc.',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'MAC Cosmetics',
    company: 'The Estee Lauder Companies Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bobbi Brown',
    company: 'The Estee Lauder Companies Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited. Arabic alias added (بوبي براون): Arabic product name read on an Egyptian retail or brand page (Bobbi Brown) - https://ramfabeauty.com/collections/bobbi-brown',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiger',
    company: 'Egypt Foods Group (Egyptian, est. 1999; chairman Hisham Kamal per Food Today)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jaguar',
    company: 'Egypt Foods Group',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kalbaz',
    company: 'Egypt Foods Group',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Halwani Bros',
    company: 'Halwani Bros Co. (Saudi-listed; Egyptian subsidiary Halwani Bros Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.halwani.com/halwani-egypt/',
    checkedAt: '2026-12-05',
    note: 'Saudi-listed food company with Egyptian operations (own site + MadeInEgypt supplier page). Same pattern as Savola (BX42): no boycotted holder, NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'BabyJoy',
    company: 'Unicharm Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.unicharm.com.eg/en/company/business-field.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s',
    company: 'Kellogg Company / Kellanova (US)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/corn-flakes/kellogg-s-corn-falkes-plain-500g/p/19321',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bisco Misr',
    company: 'Arma Group (Hayel Saeed Anam Group, Yemen/UAE) since 2025',
    tier: 'not-boycotted-verified',
    source: 'https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scotch-Brite',
    company: '3M Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/512112368',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clorox',
    company: 'The Clorox Company (US), Egypt via Clorox-HCPC JV',
    tier: 'us-parent-rule',
    source: 'https://cloroxegypt.com/en/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Glad',
    company: 'Glad Products Company (Clorox/P&G joint venture; Clorox Company majority)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/glad/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spiro Spathis',
    company: 'Spiro Spathis Company (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.spirospathis.com/about-spiro-spathis/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'V Cola',
    company: 'Vitality for Industry and Trade (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Name verified 2026-12-05: the corpus spelling "V Cola" and the alias spelling "Vicola" are the same Vitality cola, confirmed against Egyptian Gazette and Zawya; merged to one row under the app\'s existing name.',
    tierSource: 'transcript'
  },
  {
    brand: 'V7',
    company: 'Vitality for Industry and Trade (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'PICO juice',
    company: 'PICO Modern Agriculture Company (Egyptian group)',
    tier: 'egypt-local-verified',
    source: 'https://www.picoagriculture.com/about/whoAreWe',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Listerine',
    company: 'Kenvue Inc. (US, spun off from Johnson & Johnson 2023)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Johnson\'s Baby',
    company: 'Kenvue Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aveeno',
    company: 'Kenvue Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited. Arabic alias added (افينو): Arabic product name read on an Egyptian retail or brand page (Aveeno) - https://www.noon.com/egypt-ar/aveeno/',
    tierSource: 'transcript'
  },
  {
    brand: 'Carefree',
    company: 'Kenvue Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The row already carried the owner in its owner field but no basis line; the basis is the owner\'s established Israeli entity or American nationality, cited here, and the rule that makes it sufficient. No verdict was revisited. Arabic alias added (كير فري): Arabic product name read on an Egyptian retail or brand page (Carefree) - https://www.carrefouregypt.com/mafegy/ar/c/02027',
    tierSource: 'transcript'
  },
  {
    brand: 'Aseel',
    company: 'IFFCO (UAE, Allana family group), IFFCO Egypt operations',
    tier: 'not-boycotted-verified',
    source: 'https://iffco.com/international-operations/egypt/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunbula pasta',
    company: 'El Sonbola for Trade / Ihab Mostafa Abdel Aaty & Partners (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.madeinegyptgate.com/factories/%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9-%D8%A7%D9%84%D8%B3%D9%86%D8%A8%D9%84%D8%A9/',
    checkedAt: '2026-12-05',
    note: 'Basis line completed (BX359-BASIS-REPAIR-1, 2026-12-05). The earlier builder had cut this line at 220 characters, so it stopped mid-sentence; the fact is unchanged and every source was re-read live today.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dabur',
    company: 'Dabur India Ltd (Indian, Burman family)',
    tier: 'not-boycotted-verified',
    source: 'https://www.zawya.com/en/projects/industry/dabur-egypt-plans-to-open-first-phase-of-new-50000-sqm-factory-in-q1-2023-436159',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Himalaya',
    company: 'Himalaya Wellness Company (Indian, privately held)',
    tier: 'not-boycotted-verified',
    source: 'https://himalayawellness.in/pages/our-story',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ulker',
    company: 'Ulker (Yildiz Holding, Turkish)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ulker.com.tr/en/brands/biskrem',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Eva',
    company: 'EVA Group for Cosmetics (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://eva-cosmetics.com/ar/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A-%D9%85%D8%AC%D9%84%D8%B3-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sanita',
    company: 'Sanita for Consumer Products (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://sanita-egypt.com/ar/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'St. Ives',
    company: 'Unilever (MEA rights) / Elida Beauty sold to Yellow Wood Partners (US) for North America and Europe in 2024',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.noon.com/egypt-en/st_ives/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Isis Organic',
    company: 'Isis Company, SEKEM Group (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://sekem.com/en/economy/sekem-companies/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Covertina',
    company: 'Covertina Company (Egyptian, since 1963)',
    tier: 'egypt-local-verified',
    source: 'https://www.covertina.com/aboutus',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Tier label corrected to egypt-local-verified: the basis says Egyptian ownership, which is what that string means.',
    tierSource: 'transcript'
  },
  {
    brand: 'Greenland',
    company: 'Greenland (100% Lactalis-Halawa since 2019; Groupe Lactalis, France)',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2019/01/23/lactalis-halawa-acquires-100-of-egyptian-cheesemaker-greenland/',
    checkedAt: '2026-12-05',
    note: 'Basis line completed (BX359-BASIS-REPAIR-1, 2026-12-05). The earlier builder had cut this line at 220 characters, so it stopped mid-sentence; the fact is unchanged and every source was re-read live today.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Gawhara',
    company: 'El Gawhara for Food Industries (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'http://www.expoegypt.gov.eg/co/%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9-%D9%84%D9%84%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%A7%D9%84%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Watania Poultry',
    company: 'Watania Poultry Co. (Egyptian, EGX-tracked)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alamalbusiness.com/%D8%AE%D8%A7%D8%B5-%D9%87%D9%8A%D8%B1%D9%85%D8%B3-%D8%AA%D9%8F%D8%AF%D9%8A%D8%B1-%D8%B7%D8%B1%D8%AD-%D8%A7%D9%84%D9%88%D8%B7%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AF%D9%88%D8%A7%D8%AC/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shaheen Coffee',
    company: 'Shaheen Coffee (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://shaheencoffee.com/ar/pages/about',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Abdel Maboud coffee',
    company: 'Abdelmaboud Elmalek Elsaleh Coffee (Egyptian)',
    tier: 'not-boycotted-verified',
    source: 'https://www.abdelmaboud.com/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bel',
    company: 'Groupe Bel SA (France, family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://albadeel.org/?s=Bel',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Henkel',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'X-tra detergent',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/xtra-49516',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Palette',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Schwarzkopf',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gliss',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Gliss-Schwarzkopf-Ultimate-Damaged-Shampoo/dp/B00QCAV9QG',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pattex',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Pattex-901274-super-glue-gel/dp/B08DD4D1BX',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Loctite',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/LOCTITE-401-Universal-Cyanoacrylate-Materials/dp/B00Y8DOMFY',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Labello',
    company: 'Beiersdorf AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/beiersdorf-ags-shareholding-list.html',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kimberly-Clark',
    company: 'Kimberly-Clark Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510390321',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Huggies',
    company: 'Kimberly-Clark Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Huggies-Extra-Care-Newborn-Diapers/dp/B07SDWCZBH',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kleenex',
    company: 'Kimberly-Clark Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Kleenex-Extra-Large-Tissues-White/dp/B07JGLQKQN',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kotex',
    company: 'Kimberly-Clark Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Kotex-Maxi-Pads-Super-Wings/dp/B077G76VGH',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philips',
    company: 'Koninklijke Philips N.V. (Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512695560',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Duplicate row BX66-006 retired into this one and its sources merged (5 December 2026). Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philips personal care',
    company: 'Koninklijke Philips N.V. (Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://dbi.org.il/company/512817339',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Syoss',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Syoss-Shampoo-Keratin-Hair-Perfection/dp/B01KM94J6Y',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Taft',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/TAFT-Power-Cashmere-150ml-Piece/dp/B07NJP1WWY',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mars bar',
    company: 'Mars, Incorporated (US, private)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513432419',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Snickers',
    company: 'Mars, Incorporated (US, private)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513432419',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Skittles',
    company: 'Mars, Incorporated (US, private)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513432419',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gillette',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gillette Venus',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a product of Gillette (Egypt) (row BX67-007): the same brand on the shelf, rowed separately because it carries its own price and source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Braun shavers/grooming',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Purina',
    company: 'Nestle SA (Switzerland) - ruled boycotted by name',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Cat-Supplies-Purina-Pet/s?rh=n%3A21860180031%2Cp_89%3APurina',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: ADD (YES). Purina is Nestle Purina PetCare (purina.com, a Nestle site); Nestle is ruled boycotted by name under the standing rulings, so its brands flip YES. Retailed in Egypt. Not on albadeel.org\'s boycott list. Arabic alias added (فريسكيز): Arabic rendering read from the Arabic Wikipedia article titled فريسكيز - https://ar.wikipedia.org/wiki/%D9%81%D8%B1%D9%8A%D8%B3%D9%83%D9%8A%D8%B2',
    tierSource: 'transcript'
  },
  {
    brand: 'Eucerin',
    company: 'Beiersdorf AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Skin-Care-Products-Eucerin-Beauty/s?rh=n%3A21826030031%2Cp_89%3AEucerin',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Otrivin',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vezeeta.com/en-eg/pharmacy/otrivin-0-05-pediatric-nasal-drops-15-ml',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Centrum',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Vitamins-Minerals-Supplements-Centrum/s?rh=n%3A21858036031%2Cp_89%3ACentrum',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aquafresh',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Aquafresh-Fresh-Minty-Tp-100Ml/dp/B0D1YLG83Q',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Parodontax',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Parodontax-Extra-Fresh-Toothpaste-Bleeding/dp/B0B9NMN55J',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pampers',
    company: 'Procter & Gamble Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Pampers-Premium-Diapers-11-25-diapers/dp/B07BQQQ4BB',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay',
    company: 'Procter & Gamble Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Olay-Complete-Lightweight-Moisturiser-normal/dp/B000T9E8LY',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lenor',
    company: 'Procter & Gamble Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Lenor-Laundry-Booster-Awakening-Freshness/dp/B08TH3P792',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ambi Pur',
    company: 'Procter & Gamble Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Ambipur-Air-Freshener-Oud-300Ml/dp/B004LCJND8',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vicks',
    company: 'Procter & Gamble Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Vicks-Decongestant-Suppressant-Ointment-Original/dp/B004S81LOE',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mr. Muscle',
    company: 'S.C. Johnson & Son (US)',
    tier: 'us-parent-rule',
    source: 'https://www.talabat.com/ar/egypt/talabat-mart/product/%D9%85%D8%B3%D8%AA%D8%B1-%D9%85%D8%A7%D8%B3%D9%84-%D9%85%D9%86%D8%B8%D9%81-%D8%B3%D8%A7%D8%A6%D9%84-%D9%85%D8%AA%D8%B9%D8%AF%D8%AF-%D8%A7%D9%84%D8%A3%D8%BA%D8%B1%D8%A7%D8%B6-%D8%A8%D8%B1%D8%A7%D8%A6%D8%AD%D8%A9-%D8%A7%D9%84%D9%84%D8%A7%D9%81%D9%86%D8%AF%D8%B1%D8%8C-1-%D9%84%D8%AA%D8%B1/s/901233',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened. Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.scjohnson.com/en-us/brands no longer returns readable text; replaced with https://ised-isde.canada.ca/cipo/trademark-search/0368751, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scotch tape',
    company: '3M Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/3M-26334-Scotch-Performance-Masking/dp/B000I0ZA2A',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Command',
    company: '3M Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Command-17091CLR-ES-B007RKFCUY-Medium-Clear/dp/B007RKFCUY',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sanex',
    company: 'Colgate-Palmolive Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Sanex-Natur-Protect-Deodorant-Normal/dp/B01K7RQJM8',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Speed Stick',
    company: 'Colgate-Palmolive Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Speed-Stick-Deodorant-Cool-Night/dp/B0101915DU',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Canesten',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vezeeta.com/ar-eg/pharmacy/%D9%83%D8%A7%D9%86%D8%B3%D8%AA%D9%86-3-2-%D9%83%D8%B1%D9%8A%D9%85-%D9%85%D9%87%D8%A8%D9%84%D9%8A-20-%D8%AC%D9%85',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aspirin',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vezeeta.com/en-eg/pharmacy/aspirin-plus-c-10-eff-tablet',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES via Bayer Israel Ltd (reg. 514081256, active, Hod HaSharon, inc. 2008 - read live today). Boycotted parent flips the brand. add-or-upgrade: BX44 covered Bepanthen only; upgrade in place if a row exists. Bayer ownersh ... (basis continues in the row\'s own note) Arabic alias added (أسبرين): Arabic rendering read from the Arabic Wikipedia article titled أسبرين - https://ar.wikipedia.org/wiki/%D8%A3%D8%B3%D8%A8%D8%B1%D9%8A%D9%86',
    tierSource: 'transcript'
  },
  {
    brand: 'Redoxon',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Redoxon-Double-Powders-Flavour-Satches/dp/B08ZJSJMDX',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Veet',
    company: 'Reckitt plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Beauty-VEET/s?rh=n%3A18017988031%2Cp_89%3AVEET',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES via Reckitt Benckiser (Near East) Ltd (reg. 512790908, active, Hod HaSharon, inc. 1999 - read live today; established BX37). Boycotted parent flips the brand. Arabic alias added (فيت): Arabic rendering read from the Arabic Wikipedia article titled فيت (مزيل شعر) - https://ar.wikipedia.org/wiki/%D9%81%D9%8A%D8%AA_%28%D9%85%D8%B2%D9%8A%D9%84_%D8%B4%D8%B9%D8%B1%29 Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pritt',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Pritt-1658976-Glue-stick/dp/B076QP9C8F',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Edita Food Industries',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://ir.edita.com.eg/en/share-corporate-information-overview',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molto',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/molto/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript',
    prefixes: ['622301517']
  },
  {
    brand: 'HoHos',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/hohos/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Todo',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bake Rolz',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Freska',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domty',
    company: 'Arabian Food Industries S.A.E. (Domty), EGX-listed (DOMT.CA), El-Damaty family (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://domty.org/ar/financial-report/',
    checkedAt: '2026-12-05',
    note: 'Source added: Domty\'s own investor page, which lists its EGX filings. Verdict, tier and owner unchanged; the Arla bid is still not a completed sale.',
    tierSource: 'transcript',
    prefixes: ['622300075','622301657']
  },
  {
    brand: 'Atyab',
    company: 'Agthia Group PJSC (UAE) - acquired Ismailia Investments (\'Atyab\') Feb 2026',
    tier: 'not-boycotted-verified',
    source: 'https://www.agthia.com/en/media-hub/agthia-group-completes-acquisition-renowned-egyptian-processed-meat-producer',
    checkedAt: '2026-12-05',
    note: 'Basis line completed (BX359-BASIS-REPAIR-1, 2026-12-05). The earlier builder had cut this line at 220 characters, so it stopped mid-sentence; the fact is unchanged and every source was re-read live today. The acquisition date and stake size are corrected here: majority stake, September 2021.',
    tierSource: 'transcript'
  },
  {
    brand: 'Arma',
    company: 'Hayel Saeed Anam Group - HSA (Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://armagroupeg.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oreo',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cadbury Dairy Milk',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Trident',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Halls',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'TUC',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pringles',
    company: 'Kellanova (US - incorporated in Delaware, HQ 412 N. Wells Street, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/55067/000162828025007118/k-20241228.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'SunTop',
    company: 'CO-RO A/S (Denmark, foundation-owned since 1942)',
    tier: 'not-boycotted-verified',
    source: 'https://www.co-ro.com/our-refreshment-brands/',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kraft Heinz',
    company: 'Kraft Heinz Co (US - Delaware inc., One PPG Place, Pittsburgh PA + Chicago, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1637459/000163745926000009/khc-20251227.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Heinz',
    company: 'Kraft Heinz Co (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Heinz-Ketchup-Bottle-460-g/dp/B091Q6VWSS',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript',
    prefixes: ['622103300','622103317']
  },
  {
    brand: 'Hershey\'s',
    company: 'Hershey Co (US - Delaware inc., Hershey PA, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/HERSHEYS-Chocolate-Whole-Almonds-Candy/dp/B000IXWCR8',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Hershey 10-K cover (FY2025): incorporate ... (basis continues in the row\'s own note) Arabic alias added (هيرشي): Arabic alias already carried by the same brand row BX323-006 - https://www.thehersheycompany.com/en_us/brands.html Source swap (BX380-CITE-SWAP, 2026-12-05): https://www.thehersheycompany.com/en_us/brands.html no longer returns readable text; replaced with https://www.hersheyland.com/brands, re-read live and checked that it names the brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Arm & Hammer',
    company: 'Church & Dwight Co (US - Delaware inc., Ewing NJ, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Hammer-Advance-White-Toothpaste-75ml/dp/B016IPZZGO',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Church & Dwight 10-K cover (FY2025, peri ... (basis continues in the row\'s own note) Arabic alias added (أرم أند هامر): Arabic rendering read from the Arabic Wikipedia article titled أرم أند هامر - https://ar.wikipedia.org/wiki/%D8%A3%D8%B1%D9%85_%D8%A3%D9%86%D8%AF_%D9%87%D8%A7%D9%85%D8%B1',
    tierSource: 'transcript'
  },
  {
    brand: 'Wilkinson Sword',
    company: 'Edgewell Personal Care Co (US - Missouri inc., Shelton CT, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Wilkinson-Sword-Intuition-Sensitive-Razor/dp/B01N5NK5DF',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Max Factor',
    company: 'Coty Inc (US - New York NY HQ, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Max-Factor-Facefinity-Flawless-Foundation/dp/B07TRBTYGV',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Coty 10-K cover (FY2026, period ended Ju ... (basis continues in the row\'s own note) Arabic alias added (ماكس فاكتور): Arabic product name read on an Egyptian retail or brand page (Max Factor) - https://www.jumia.com.eg/ar/max-factor/',
    tierSource: 'transcript'
  },
  {
    brand: 'Energizer',
    company: 'Energizer Holdings Inc (US - Missouri inc., Saint Louis MO, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Energizer-Batteries-Double-Long-Lasting-Alkaline/dp/B09RTVD1GF',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Energizer 10-K cover (FY2026, period end ... (basis continues in the row\'s own note) Arabic alias added (إنرجايزر): Arabic rendering read from the Arabic Wikipedia article titled إنرجايزر - https://ar.wikipedia.org/wiki/%D8%A5%D9%86%D8%B1%D8%AC%D8%A7%D9%8A%D8%B2%D8%B1',
    tierSource: 'transcript'
  },
  {
    brand: 'Duracell',
    company: 'Berkshire Hathaway Inc (US, Omaha NE - Duracell listed on Berkshire\'s own subsidiary page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Duracell-Alkaline-MN2400-Batteries-Lasting/dp/B09HXDMBTC',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Owner evidence: Berkshire Hathaway\'s own subsidiary-companies page (berkshirehathaway.com/subs/sublink ... (basis continues in the row\'s own note) Arabic alias added (دوراسيل): Arabic rendering read from the Arabic Wikipedia article titled دوراسيل - https://ar.wikipedia.org/wiki/%D8%AF%D9%88%D8%B1%D8%A7%D8%B3%D9%8A%D9%84',
    tierSource: 'transcript'
  },
  {
    brand: 'Revlon',
    company: 'Revlon Group Holdings LLC (US - corporate HQ New York, NY, per the company\'s own corporate page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Colorstay-Suede-InkTM-Lipstick-Boom/dp/B0BHJKC5FR',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Nationality evidence: Revlon\'s own corporate page (revloncorp.com/pages/corporate) shows corporate HQ ... (basis continues in the row\'s own note) Arabic alias added (ريڤلون): Arabic rendering read from the Arabic Wikipedia article titled ريڤلون - https://ar.wikipedia.org/wiki/%D8%B1%D9%8A%DA%A4%D9%84%D9%88%D9%86',
    tierSource: 'transcript'
  },
  {
    brand: 'Lamar',
    company: 'Alexandria Agricultural Company (Lamar Egypt) - Talaat Mostafa family holdings since 2002, per the company\'s own management page',
    tier: 'egypt-local-verified',
    source: 'https://www.lamaregypt.com/en/management',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Halwani Bros Egypt',
    company: 'Halwani Bros Co (Saudi Arabia - Tadawul 6001); Egyptian operation listed on the Saudi parent\'s own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.halwani.com/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'McVitie\'s',
    company: 'pladis (Yildiz Holding, Turkey) - per pladis\' own about page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/McvitieS-Digestive-Biscuits-24-Pieces/dp/B07G84GVHG',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clinique',
    company: 'Estee Lauder Companies Inc (US - Delaware inc., New York NY, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Beauty-CLINIQUE/s?rh=n%3A18017988031%2Cp_89%3ACLINIQUE',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Estee Lauder 10-K cover (FY2026, period ... (basis continues in the row\'s own note) Arabic alias added (كلينيك): Arabic rendering read from the Arabic Wikipedia article titled كلينيك - https://ar.wikipedia.org/wiki/%D9%83%D9%84%D9%8A%D9%86%D9%8A%D9%83',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonjorno',
    company: 'Nestle SA (boycotted) - Nestle\'s own press release: acquired Caravan Marketing Company SAE, owner of the Bonjorno brand (2017); inaugurated Bonjorno coffee factory in Egypt (2019)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/media/news/nestle-signs-agreement-egyptian-instant-coffee-company-caravan',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunquick',
    company: 'CO-RO A/S (Denmark - fully owned by a foundation since 1942, per the company\'s own brands page)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Sunquick-Mango-Drink-Concentrate-840/dp/B07NF78VY9',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Quaker',
    company: 'PepsiCo Inc (US - boycotted, parent evidence on file from earlier batches)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Quaker-Quick-Cooking-White-Oats/dp/B07M8BK5ZP',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Indomie',
    company: 'Indofood Sukses Makmur (Indonesia); Egyptian market served by licensed local manufacture (Salem Wazran Abu Atta) per the brand\'s own Egyp...',
    tier: 'not-boycotted-verified',
    source: 'https://indomie.com.eg/faqs/',
    checkedAt: '2026-12-05',
    note: 'Verdict NO stands. Pitutur, an Indonesian outlet, reported on 27 November 2023 that the consumer site bdnaash had put Indomie and Indofood on a pro-Israel boycott list over an alleged link to Bumble and bumble (pitutur.id/food-travel/1403327980/). A list published by a consumer site is not a boycotted list for R-16, Ahmed\'s ruling of 5 December 2026, and nothing behind that claim is an Israeli entity or a boycotted stake, so the claim is recorded here rather than left unmentioned, and it does not flip the row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Comfort',
    company: 'Unilever (boycotted, parent evidence on file from earlier batches)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Comfort-Concentrate-Indulgence-fragrance-Packaging/dp/B09KY7CNSW',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types. Marked as a brand row on 5 December 2026, so its product rows can point at it.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vitrac',
    company: 'Hero Group (Switzerland, privately family-owned) - per the brand\'s own MEA about page',
    tier: 'not-boycotted-verified',
    source: 'https://vitrac.heromea.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Capri-Sun',
    company: 'Capri Sun Group (Baar, Switzerland) - owner Dr. Hans-Peter Wild, per the group\'s own newsroom',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Capri-Sun-246279-Capri-Orange-200ml/dp/B07X4PSSVS',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'PepsiCo',
    company: 'PepsiCo Inc (US - North Carolina inc., Purchase NY, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Puck',
    company: 'Arla Foods (Danish cooperative) - Puck is an Arla brand per Arla\'s own brand page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Puck-Cream-Cheese-Spread-500g/dp/B01H0KMNCK',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'President',
    company: 'Lactalis Group (France, Besnier family-owned) - President is a Lactalis brand per the group\'s own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/President-Cheddar-Cheese-Spread-Grams/dp/B0DR33T725',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Afia',
    company: 'Savola Group (Saudi Arabia, Tadawul-listed) - brand on Savola\'s own site',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Afia-oil-Yellow-1-6-liter/dp/B09JGMK57G',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ganna',
    company: 'Savola Group (Saudi Arabia, Tadawul-listed) - brand on Savola\'s own site, Egypt market stated',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Ganna-Ghee-1-5-Kg-Packaging/dp/B07G87Z8W7',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rawabi',
    company: 'Savola Group (Saudi Arabia, Tadawul-listed) - brand on Savola\'s own site, Egypt market stated',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Rawaby-ghee-700-grams/dp/B09S6PHF9J',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Doha',
    company: 'Al Doha Group (Egypt) - Egyptian food manufacturer since 1981, per the company\'s own site',
    tier: 'egypt-local-verified',
    source: 'https://aldohagroup.com/ar/timeline',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nestle Pure Life',
    company: 'Nestle SA (boycotted, parent evidence on file)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nestl%C3%A9-Pure-Life-Bottled-Drinking/dp/B07X4RG1MX',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026. Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aquafina',
    company: 'PepsiCo Inc (US - boycotted, 10-K basis upgraded in BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Aquafina-Drinking-Water-Recyclable-330Ml/dp/B088D294TP',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dasani',
    company: 'Coca-Cola Co (US - boycotted, parent evidence on file)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dasani-Dasani-1-5L-12-Plastic-Bottles/dp/B017BOH3QQ',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the brand is on the hundred most searched in Egypt and the row carried no Arabic name. Verdict, tier and sources unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Arousa',
    company: 'Badawy Group (Egypt - Egyptian food group, 55+ years, per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.badawygroup.net/ar/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX361-BASIS-REPAIR-3, 2026-12-05). The earlier builder had cut this line; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hawaa',
    company: 'Badawy Group (Egypt) - own site: Hawaa pasta is produced by Badawy Group',
    tier: 'egypt-local-verified',
    source: 'https://www.badawygroup.net/ar/',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited. Source upgraded from plain http to https and re-read live today: Badawy Group’s own Arabic site, read live over https today.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tabasco',
    company: 'McIlhenny Company (US - family-owned, Avery Island, Louisiana, per the brand\'s own history page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tabasco-Jalapeno-Favourite-Premium-Quality/dp/B077NR1DWL',
    checkedAt: '2026-12-05',
    note: 'Tier only, verdict unchanged (YES). The tier records the basis this row already carries: YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: TABASCO\'s own history page (read live) - made by McIlhenny Company, founded 1868 on A ... (basis continues in the row\'s own note) Arabic alias added (تاباسكو): Arabic rendering read from the Arabic Wikipedia article titled صلصة تاباسكو - https://ar.wikipedia.org/wiki/%D8%B5%D9%84%D8%B5%D8%A9_%D8%AA%D8%A7%D8%A8%D8%A7%D8%B3%D9%83%D9%88',
    tierSource: 'transcript'
  },
  {
    brand: 'El Abd',
    company: 'El Abd (Egyptian family business, Cairo since 1974, per the company\'s own site)',
    tier: 'egypt-local-verified',
    source: 'https://elabdfoods.com/about-us',
    checkedAt: '2026-12-05',
    note: 'Tier refresh only, verdict unchanged (NO): the row was built before the tier vocabulary existed, so the tier assigned in the Dec 4 retroactive table is applied here from that table\'s basis line. No new ownership research was done for this row and no verdict was revisited.',
    tierSource: 'transcript'
  },
  {
    brand: 'Farm Frites',
    company: 'Farm Frites (Netherlands, privately owned family company) - Egypt ops founded 1988 as JV with Kuwait Food Co (Americana), per the company...',
    tier: 'not-boycotted-verified',
    source: 'https://www.farmfrites.com/en-eg/about-us/our-story/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX373-BASIS-REPAIR-13, 2026-12-05). The earlier builder had cut this line mid-sentence at a fixed length; the verdict is unchanged and the line states only what the cited sources carry.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rich Bake',
    company: 'Rich Bake group (Egypt - Egyptian bakery group since 1997, per the company\'s own about page)',
    tier: 'egypt-local-verified',
    source: 'https://richbake.com/about-us/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'KDD',
    company: 'Kuwaiti Danish Dairy Co KCSC (Kuwait - head office Sabhan, Kuwait, per the company\'s own site)',
    tier: 'not-boycotted-verified',
    source: 'https://www.kddc.com/about-kdd/',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Familia',
    company: 'Hayat Kimya (Hayat Holding, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Familia-Tissue-Toilet-paper-Compressed/dp/B08WJPR3GP',
    checkedAt: '2026-12-05',
    note: 'Arabic alias added for search: the Arabic name sat inside the row name and the alias field was empty, so the brand was not findable by the spelling an Egyptian user types.',
    tierSource: 'transcript'
  },
  {
    brand: 'Papia',
    company: 'Hayat Kimya (Hayat Holding, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Papia-Facial-Tissue-Single-Pack/dp/B0FL9YCMVW',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molped',
    company: 'Hayat Kimya (Hayat Holding, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Molped-Extra-Hygiene-Family-Pack/dp/B0BSXRRMMX',
    checkedAt: '2026-12-05',
    note: 'Basis line rewritten (BX360-BASIS-REPAIR-2, 2026-12-05). The earlier builder had cut this line, so it stopped mid-sentence; the verdict is unchanged and the basis is a fresh claim, each source re-read live today rather than the cut text lengthened.',
    tierSource: 'transcript'
  },
  {
    brand: 'Betadine',
    company: 'iNova Pharmaceuticals (Singapore) - TPG Inc. (USA) majority shareholder',
    tier: 'us-parent-rule',
    source: 'https://inovapharma.com/about/ownership/',
    checkedAt: '2026-12-05',
    note: 'New row, written after both the owner and the Israeli record were explained. Betadine moved from Mundipharma to iNova, which launched it in Egypt in March 2026 and lists an Egypt office in New Cairo. Sold at Egyptian pharmacies: the 120 ml solution was EGP 85 when the price page was re-read on 5 December 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chevron',
    company: 'Chevron (Caltex/Texaco)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'AXA',
    company: 'AXA',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Disney+',
    company: 'Disney',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'RE/MAX',
    company: 'RE/MAX',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'McDonald\\\'s',
    company: 'McDonald\\\'s',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Burger King',
    company: 'Burger King',
    tier: 'albadeel-boycott-list',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Papa John\\\'s',
    company: 'Papa John\\\'s',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pizza Hut',
    company: 'Yum! Brands',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Domino\\\'s',
    company: 'Domino\\\'s Pizza',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Krispy Kreme',
    company: 'Americana (Egypt operator)',
    tier: 'egypt-press-documented',
    source: 'https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Hardee\\\'s',
    company: 'Americana (Egypt operator)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Starbucks',
    company: 'Starbucks',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b3%d8%aa%d8%a7%d8%b1%d8%a8%d9%83%d8%b3-starbucks/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Johnson & Johnson',
    company: 'Kenvue Inc. (US consumer health, separated from Johnson & Johnson Aug 2023)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-03',
    note: 'Kenvue Israel site. BX57: legacy Johnson & Johnson pack branding on consumer products maps to the Kenvue parent post-2023.',
    tierSource: 'transcript'
  },
  {
    brand: 'Unilever',
    company: 'Unilever',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d8%b1%d9%8a%d8%b3%d9%8a%d9%85%d9%8a-tresemme/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Cadbury',
    company: 'Mondelez International (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/cadbury/',
    checkedAt: '2026-12-01',
    note: 'Cadbury is listed as a Mondelez International brand on its own brand page. Mondelez Egypt, a Mondelez International business, is on https://www.mondelezinternational.com/egypt/ .',
    tierSource: 'transcript',
    prefixes: ['762220173']
  },
  {
    brand: 'PICO',
    company: 'PICO Modern Agriculture Company (Egyptian family-owned group)',
    tier: 'egypt-local-verified',
    source: 'https://www.picoagriculture.com/about/whoAreWe',
    checkedAt: '2026-12-03',
    note: 'BX56-005: PICO juice. Own site: family-owned Egyptian shareholding company, founded 1974 by Dr. Kamel Tawfik Diab, Giza. Group profile: egyptianeconomy.com/groups/pico-modern-agriculture. Distinct from Beko (appliances).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sofy',
    company: 'Unicharm Corporation (Japan; own Egyptian operations)',
    tier: 'not-boycotted-verified',
    source: 'https://www.unicharm.com.eg/en/company/business-field.html',
    checkedAt: '2026-12-03',
    tierSource: 'transcript'
  },
  {
    brand: 'Caltex',
    company: 'Chevron (Caltex/Texaco)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Texaco',
    company: 'Chevron (Caltex/Texaco)',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Union Air',
    company: 'Unionaire Group (Egyptian-owned since 1995; brand has an older American origin, hence the old press lists)',
    tier: 'egypt-press-reported-list',
    source: 'https://unionaire.com/ar/%d9%86%d8%a8%d8%b0%d8%a9-%d8%b9%d9%86%d8%a7/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Hugo',
    company: 'Hugo',
    tier: 'egypt-press-reported-list',
    source: 'https://www.cairo24.com/1896213',
    checkedAt: '2026-11-26',
    tierSource: 'transcript'
  },
  {
    brand: 'Scania',
    company: 'Scania',
    tier: 'egypt-press-reported-list',
    source: 'https://www.cairo24.com/1896213',
    checkedAt: '2026-11-26',
    tierSource: 'transcript'
  },
  {
    brand: 'Nestlé',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b3%d8%a7%d9%86-%d8%a8%d9%8a%d9%84%d9%8a%d8%ac%d8%b1%d9%8a%d9%86%d9%88-s-pellegrino/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Dairy Milk',
    company: 'شركة مونديليز',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%83%d8%a7%d8%af%d8%a8%d9%88%d8%b1%d9%8a-%d8%af%d9%8a%d8%b1%d9%8a-%d9%85%d9%8a%d9%84%d9%83-cadbury-dairy-milk/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Bubbly',
    company: 'Nestlé (Aero Bubbly)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Flake',
    company: 'Cadbury / Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Mars',
    company: 'Mars',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%ac%d8%a7%d9%84%d8%a7%d9%83%d8%b3%d9%8a-%d8%ac%d9%88%d8%a7%d9%87%d8%b1-galaxy-jewels/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Galaxy',
    company: 'شركة مارس الأمريكية',
    tier: 'israeli-registered-subsidiary',
    source: 'https://albadeel.org/%d8%ac%d8%a7%d9%84%d9%83%d8%b3%d9%8a-%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-galaxy-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript',
    prefixes: ['622113400']
  },
  {
    brand: 'Pert',
    company: 'شركة هاي ريدج براندز الأمريكية',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a8%d8%b1%d8%aa-%d8%a8%d9%84%d8%a7%d8%b3-pert-plus/',
    checkedAt: '2026-12-01',
    note: 'US company, no Israeli ops found',
    tierSource: 'transcript'
  },
  {
    brand: 'Kraft',
    company: 'Kraft',
    tier: 'egypt-press-reported-list',
    source: 'https://albadeel.org/%d9%83%d8%b1%d8%a7%d9%81%d8%aa-kraft/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Johnson\\\'s',
    company: 'Kenvue Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-03',
    note: 'BX57-002: Kenvue (J&J consumer-health separation finalized Aug 2023, J&J investor release) is the US parent; Kenvue runs its own Israel site listing Johnson\\\'s Baby (johnsonsbaby.co.il). Johnson\\\'s Baby SKUs at Carrefour Egypt. Moved from albadeel-boycott-list to us-parent-rule 03/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Subway',
    company: 'Subway (owned by Roark Capital, US)',
    tier: 'us-parent-rule',
    source: 'https://newsroom.subway.com/2024-04-30-Subway-R-Sale-to-Roark-is-Complete',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Dunkin\\\'',
    company: 'Dunkin\\\' (Inspire Brands, US - Atlanta, GA)',
    tier: 'us-parent-rule',
    source: 'https://inspirebrands.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chili\\\'s',
    company: 'Chili\\\'s (Brinker International, US - Dallas, TX)',
    tier: 'us-parent-rule',
    source: 'https://www.brinker.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Applebee\\\'s',
    company: 'Applebee\\\'s (Dine Brands Global, US)',
    tier: 'us-parent-rule',
    source: 'https://www.dinebrands.com',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Cinnabon',
    company: 'Cinnabon (GoTo Foods, US)',
    tier: 'us-parent-rule',
    source: 'https://www.gotofoods.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Auntie Anne\\\'s',
    company: 'Auntie Anne\\\'s (GoTo Foods, US)',
    tier: 'us-parent-rule',
    source: 'https://www.gotofoods.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Costa Coffee',
    company: 'Costa Coffee (The Coca-Cola Company, US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d9%83%d9%88%d9%83%d8%a7%d9%83%d9%88%d9%84%d8%a7-coca-cola/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MAC',
    company: 'MAC Cosmetics (The Estée Lauder Companies, US)',
    tier: 'us-parent-rule',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-03',
    note: 'Estee Lauder\\\'s own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (physical MAC stores, Mall of Egypt directory). Checked 03/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'American Eagle',
    company: 'American Eagle Outfitters, Inc. (US - Pittsburgh, PA)',
    tier: 'us-parent-rule',
    source: 'https://www.aeo-inc.com',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Tseppas',
    company: 'Tseppas (Egyptian patisserie since 1912)',
    tier: 'egypt-local-verified',
    source: 'https://tseppas.com/about-us',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'La Poire',
    company: 'La Poire Group (Egyptian homegrown brand since 1975)',
    tier: 'egypt-local-verified',
    source: 'https://lapoire-group.com/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Etoile',
    company: 'Etoile Patisserie (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://etoileeg.online/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Metro Markets',
    company: 'Metro Markets (Mansour Group, Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/retail/metro/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Haier',
    company: 'Haier Smart Home (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.haier.com/eg-ar/about-haier/haier-eg-ar/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Ariston',
    company: 'Ariston Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.aristongroup.com/content/dam/aristoninvestors/documents/press-releases/2022-01-05%20Chromagen_Closing_ENG.pdf',
    checkedAt: '2026-12-01',
    note: 'Ariston Group owns Chromagen (100%, acquired Jan 2022) with Israeli plants, still expanding 2026',
    tierSource: 'transcript'
  },
  {
    brand: 'Hisense',
    company: 'Hisense Group (China)',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2025/02/18/hisense-fbb-break-ground-on-usd-38-mn-factory/',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Nestle Extreme',
    company: 'Nestlé (Switzerland)',
    tier: 'albadeel-boycott-list',
    source: 'https://spinneys-egypt.com/en/nestle-extreme-choco-brownies-cono-ice-cream-110ml',
    checkedAt: '2026-12-01',
    note: 'Nestle Extreme ice cream is sold in Egyptian retail under the Nestle name and follows the Nestle ruling, same tier as the other Nestle rows.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chipsy Forno',
    company: 'PepsiCo (Chipsy Egypt)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pepsico202510-kexhibit21.htm',
    checkedAt: '2026-12-01',
    note: 'Chipsy Forno is a Chipsy product, and the Chipsy brand is on the albadeel list (kept consistent with it). PepsiCo\\\'s subsidiary list names Chipsy for Food Industries S.A.E. Second source: https://madeometer.com/p/69b00bd8ddbbade3e4cd4cea/Chipsy-Forno-Fusion-Mediterranean-Greek-Mix (Chipsy Forno product page).',
    tierSource: 'transcript'
  },
  {
    brand: 'Isispharma',
    company: 'Dewavrin Cosmetics (France, family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dewavrin.com/?lang=en',
    checkedAt: '2026-12-01',
    note: 'Weak NO, based on absence of evidence: Dewavrin lists Isispharma as its dermo-cosmetics laboratory (ISISPHARMA FRANCE, Lyon). Second source: https://www.isispharma.com/en/hub/ (country hub lists Egypt, Saudi, Gulf, Levant and others; no Israel entity or page). No American or Israeli parent and no Israeli operation found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Thiriet',
    company: 'Maison Thiriet (France, family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://fr.wikipedia.org/wiki/Maison_Thiriet_(entreprise)',
    checkedAt: '2026-12-01',
    note: 'Weak NO, based on absence of evidence: French family company created in 1902, shareholder section family-held. Second source: https://www.linkedin.com/company/maisonthiriet . No American or Israeli parent and no Israeli presence found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hero',
    company: 'Hero Group (Switzerland)',
    tier: 'egypt-local-verified',
    source: 'https://www.hero-group.ch/en/hero-baby',
    checkedAt: '2026-12-04',
    note: 'NO. Hero Baby is a Hero Group brand (Switzerland, hero-group.ch). Israeli registry search \\\'Hero Baby\\\' read live: candidates are name-collisions (Hyper Baby 511261059, Herzel Bibi 513095539, Home Hero 516753266). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Hero-Baby-Infant-Formula-Birth/dp/B08WJJG2PK.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Venus Gillette',
    company: 'Procter & Gamble (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.pgcareers.com/global/en/locations/israel',
    checkedAt: '2026-12-01',
    note: 'P&G Israel operating since 2001 (P&G careers page)',
    tierSource: 'transcript'
  },
  {
    brand: 'S.Pellegrino',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b3%d8%a7%d9%86-%d8%a8%d9%8a%d9%84%d9%8a%d8%ac%d8%b1%d9%8a%d9%86%d9%88-s-pellegrino/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Toffo',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d9%88%d9%81%d9%88-toffo/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'POLO',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d9%88%d9%84%d9%88-polo/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Quality Street',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%83%d9%88%d8%a7%d9%84%d9%8a%d8%aa%d9%8a-%d8%b3%d8%aa%d8%b1%d9%8a%d8%aa-quality-street/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Baraka',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b1%d9%83%d8%a9-baraka/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Ghadeer Water',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/ghadeer-water-%d9%85%d9%8a%d8%a7%d9%87-%d8%ba%d8%af%d9%8a%d8%b1/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Fitness Toasties',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%81%d9%8a%d8%aa%d9%86%d8%b3-%d8%aa%d9%88%d8%b3%d8%aa%d9%8a%d8%b2-fitness-toasties/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Promise PE Gold',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b1%d9%88%d9%85%d9%8a%d8%b3-pe-%d8%ac%d9%88%d9%84%d8%af-promise-pe-gold/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Progress Kids',
    company: 'Nestlé',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b1%d9%88%d8%ac%d8%b1%d8%b3-%d8%a8%d8%b1%d9%88%d9%83%d9%8a%d8%af%d8%b2-progress-kids/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Mondelez',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'The Coca-Cola Company',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d8%b1%d9%88%d9%89-arwa/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Ferrero',
    company: 'Ferrero (Italy)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Colgate-Palmolive',
    company: 'Colgate-Palmolive (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/speed-stick-%d8%b3%d8%a8%d9%8a%d8%af-%d8%b3%d8%aa%d9%8a%d9%83/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Procter & Gamble',
    company: 'Procter & Gamble (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/venus-gillette-%d8%ac%d9%8a%d9%84%d9%8a%d8%aa-%d9%81%d9%8a%d9%86%d9%88%d8%b3/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Safi',
    company: 'Safi / Wataneya Natural Water Co., owned by the NSPO (Egyptian armed forces)',
    tier: 'egypt-local-verified',
    source: 'https://www.nspo.com.eg/nspo/ar/safi.html',
    checkedAt: '2026-11-29',
    tierSource: 'transcript'
  },
  {
    brand: 'Reckitt',
    company: 'Reckitt Benckiser (UK/Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%81%d8%a7%d9%86%d9%8a%d8%b4-vanish/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Monster',
    company: 'Monster Beverage Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Monster-Energy-Drink-500ml/dp/B00570UZ76',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Monster Beverage is an American company (Corona, California). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cheetos crunchy',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%aa%d8%b4%d9%8a%d8%aa%d9%88%d8%b3-cheetos/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: '7UP, Pepsi',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%b3%d9%81%d9%86-%d8%a2%d8%a8-7up/',
    checkedAt: '2026-12-01',
    note: 'PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies.',
    tierSource: 'transcript'
  },
  {
    brand: 'Anastasia Beverly Hills',
    company: 'Anastasia Beverly Hills, Inc. (private) (US)',
    tier: 'us-parent-rule',
    source: 'https://www.happi.com/top-company-profile/anastasia-beverly-hills/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'cadbyry',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Coco pops',
    company: 'Mars (acquired Kellanova/Kellogg\\\'s Dec 2025) (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a8%d8%b1%d9%86%d8%ac%d9%84%d8%b2-pringles/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Abu Auf - Coffe & chocolate',
    company: 'Agthia Group (ADQ), about 80% of Auf Group; Auf family founders remain shareholders (UAE / Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.agthia.com/en/media-hub/agthia-group-consolidates-additional-10-stake-egyptian-healthy-snacks-and-coffee-company-abu-auf-group',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Abu Auf Instant Coffee Gold',
    company: 'Agthia Group (ADQ), about 80% of Auf Group; Auf family founders remain shareholders (UAE / Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.agthia.com/en/media-hub/agthia-group-consolidates-additional-10-stake-egyptian-healthy-snacks-and-coffee-company-abu-auf-group',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Bake rollz',
    company: 'Edita Food Industries, controlled by Quantum Investment B.V. (Dutch holding of the Berzi family) about 49%; Egyptian-based',
    tier: 'not-boycotted-verified',
    source: 'https://disclosures.ifc.org/project-detail/SII/52787/edita-iraq',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'LU',
    company: 'Mondelēz International (United States)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'LOL Surprise',
    company: 'MGA Entertainment (United States)',
    tier: 'us-parent-rule',
    source: 'https://www.mgae.com/modern-slavery-act-statement/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Kroger',
    company: 'The Kroger Co. (United States)',
    tier: 'us-parent-rule',
    source: 'https://www.thekrogerco.com/about/our-business/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Mega - Nestle',
    company: 'Nestlé (Switzerland)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/آيس-كريم-ميجا-نستله-nestle-mega-ice-cream/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Froneri',
    company: 'Froneri (JV of Nestlé and PAI Partners) (UK/Switzerland)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/آيس-كريم-outshine-ice-cream/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'London Dairy',
    company: 'IFFCO (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://iffco.com/brands/london-dairy/',
    checkedAt: '2026-12-02',
    note: 'London Dairy ice cream is a brand of IFFCO, based in the UAE. Second source: https://www.bloomberg.com/news/articles/2025-10-03/london-diary-owner-iffco-taps-rothschild-for-2-billion-debt-rejig',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mcvitiee',
    company: 'pladis (Yıldız Holding) (Turkey)',
    tier: 'brand-identity',
    source: 'https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%af%d8%a7%d9%8a%d8%ac%d8%b3%d8%aa%d9%81-digestive-biscuit/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Godiva',
    company: 'Yıldız Holding via pladis (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.foodprocessing.com/workforce/people-on-the-move/news/55017401/godiva-integrated-into-pladis-names-steve-lesnard-ceo',
    checkedAt: '2026-12-01',
    note: 'No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak.',
    tierSource: 'transcript'
  },
  {
    brand: 'Masreya',
    company: 'Juhayna Food Industries (Pharon Investment 50.1%, RIMCO 10.9%, Baladna 16.3%, free float 22.7%; Masreya plant acquired 2005) (Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.juhayna.com/ownership-profile/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Jaouda',
    company: 'COPAG (Coopérative Agricole de Taroudant, farmer cooperative) (Morocco)',
    tier: 'albadeel-boycott-list',
    source: 'https://madeometer.com/b/69753bf90b663a28bd41e824/Jaouda',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Haday',
    company: 'Foshan Haitian Flavouring & Food Co. (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.haday.com/en/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'konti',
    company: 'KONTI Group (owner Borys Kolesnikov) (Ukraine)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/Konti_Group',
    checkedAt: '2026-11-30',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Milky Way',
    company: 'Mars, Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d9%85%d8%a7%d8%b1%d8%b3-mars/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Morrisons',
    company: 'Clayton, Dubilier & Rice (CD&R) (US (owner) / UK)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Morrisons',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Nesstle',
    company: 'Nestlé S.A. (Nestlé Breakfast Cereals via Cereal Partners Worldwide JV with General Mills) (CH)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Nestle fitness',
    company: 'Nestlé S.A. (Nestlé Breakfast Cereals via Cereal Partners Worldwide JV with General Mills) (CH)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Ogx beauty pure and simple',
    company: 'Kenvue (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/neutrogena-%d9%86%d9%8a%d8%aa%d8%b1%d9%88%da%86%d9%8a%d9%86%d8%a7/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Palmer\\\'s',
    company: 'E.T. Browne Drug Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://palmers.com/pages/our-story',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'PepsiCo Inc.',
    company: 'PepsiCo, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/',
    checkedAt: '2026-12-01',
    note: 'PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies.',
    tierSource: 'transcript'
  },
  {
    brand: 'Perdue',
    company: 'Perdue Farms (family-owned) (US)',
    tier: 'us-parent-rule',
    source: 'https://corporate.perduefarms.com/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Prego',
    company: 'Campbell\\\'s (US)',
    tier: 'us-parent-rule',
    source: 'https://brandtree.org/brand/prego',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Puritan\\\'s Pride',
    company: 'Puritan\\\'s Pride (Holbrook NY; listed under Nestlé Health Science) (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rodolfi',
    company: 'Rodolfi Mansueto S.p.A. (completely family-owned) (IT)',
    tier: 'not-boycotted-verified',
    source: 'https://tomatonews.com/interview-aldo-rodolfi/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Sante',
    company: 'Sante, Kowalski family company (PL)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sante.com.pl/about-sante/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Simple Truth',
    company: 'The Kroger Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.thekrogerco.com/about/our-business/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Veet Pure',
    company: 'Reckitt (UK/NL) (UK)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%af%d9%8a%d8%aa%d9%88%d9%84-dettol/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'WAITROSE',
    company: 'John Lewis Partnership (employee-owned) (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/Waitrose',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Westland Kaasexport B.V.',
    company: 'Westland Holding BV (100% family-owned) (NL)',
    tier: 'not-boycotted-verified',
    source: 'https://westlandkaas.nl/en/about-us/',
    checkedAt: '2026-11-30',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'White Castle',
    company: 'White Castle System, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/White_Castle_(restaurant)',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Wilkinson',
    company: 'Edgewell Personal Care (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/carefree-%d9%83%d9%8a%d8%b1%d9%81%d8%b1%d9%8a/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Wonderful',
    company: 'The Wonderful Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.wonderful.com/press/Wonderful-Fortune-Best-Place-To-Work/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Wrigley',
    company: 'Mars, Incorporated (Wrigley) (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/extra-%d8%a7%d9%83%d8%b3%d8%aa%d8%b1%d8%a7/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Power Crunch',
    company: 'Ferrero Group (Italy), acquired Jan 2025. Ownership: ferrero.com news',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Danone Oikos',
    company: 'Danone (France)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/',
    checkedAt: '2026-12-01',
    note: 'Oikos is a Danone brand. Danone\\\'s own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cocoa Lovers',
    company: 'BiscoMisr, HSA Group (ARMA Group Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/bisco-misr-products/cocoa-lovers/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Datto',
    company: 'BiscoMisr, HSA Group (ARMA Group Egypt)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/bisco-masr/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'تروبيكانا Tropicana',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d8%b1%d9%88%d8%a8%d9%8a%d9%83%d8%a7%d9%86%d8%a7-tropicana/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'توبليرون Toblerone',
    company: '',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%aa%d9%88%d8%a8%d9%84%d9%8a%d8%b1%d9%88%d9%86-toblerone/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'مورو Moro',
    company: '',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d9%85%d9%88%d8%b1%d9%88-moro/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'فلوتس Flutes',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%81%d9%84%d9%88%d8%aa%d8%b3-flutes/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'بونكس Bonux',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt\\\'s official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'اكسترا X.TRA',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/xtra-49516',
    checkedAt: '2026-12-03',
    note: 'BX65-005: Verdict unchanged (YES); evidence upgraded from albadeel\\\'s German-nationality rationale to official grade: Henkel\\\'s own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Henkel\\\'s own X-tra brand page plus Egyptian retail presence; boycotted parent flips the brand. YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'جونسون Johnson',
    company: 'Kenvue / Johnson & Johnson',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-01',
    note: 'Kenvue Israel site',
    tierSource: 'transcript'
  },
  {
    brand: 'لوكس Lux',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b5%d8%a7%d8%a8%d9%88%d9%86-%d9%84%d9%88%d9%83%d8%b3-lux/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'إلسيڤ ELSEVE',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'transcript'
  },
  {
    brand: 'الفيف ELVIVE',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'فير أند لفلي Fair & Lovely',
    company: 'Unilever',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/Unilever_Israel',
    checkedAt: '2026-12-01',
    note: 'Unilever Israel is a subsidiary of Unilever (Wikipedia)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'فا Fa',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-03',
    note: 'BX65-004: Verdict unchanged (YES); evidence upgraded from albadeel\\\'s German-nationality rationale to official grade: Henkel\\\'s own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'نانا nana',
    company: 'Essity AB (Stockholm, Sweden, listed on Nasdaq Stockholm)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nana-me.com/en-ae/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Refresh of BX104-002, same verdict, checked in full. Nana is Essity\\\'s feminine-care brand: the Nana site names Essity as its parent (Stockholm, Nasdaq Stockholm). Not the Saudi grocery app Nana or the Egyptian shops and textile firms of that name. Israel check, completed: I read the full text of Essity\\\'s 2025 annual report (16 MB PDF, about 880 KB of text) and the word Israel does not appear anywhere in it, including the group-company note. That note lists major companies only, so it is not a full legal-entity register, but the whole report names no Israeli entity or operation. Essity\\\'s regional legal-entity PDFs (Europe) also show none. The Israeli registry search page on israel.com did not return results for Essity (it loads dynamically), so a registry-number check could not be done and is not claimed. Conflict in sources: Boykot Market lists Essity as boycotted for supplying hygiene products into Israel through distribution; masjidalaqsa.com says there is no verified evidence of ties. Selling through a distributor is not a registered subsidiary or own operations under the criteria, so the verdict is NO and the tier is not-boycotted-verified; the community-list claim is recorded here, not used as the verdict. No price claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'ستينج Sting',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b3%d8%aa%d9%8a%d9%86%d8%ac-sting/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'فيوري Fury',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%81%d9%8a%d9%88%d8%b1%d9%8a-fury/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'أهلاوي',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%a3%d9%87%d9%84%d8%a7%d9%88%d9%8a/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'سوبر ماري Marie Super',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%b3%d9%88%d8%a8%d8%b1-%d9%85%d8%a7%d8%b1%d9%8a-marie-super/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'باريلا barilla',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%a7%d8%b1%d9%8a%d9%84%d8%a7-barilla/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ليجوري Liguori',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%84%d9%8a%d8%ac%d9%88%d8%b1%d9%8a-liguori/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'لورباك lurpak',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%84%d9%88%d8%b1%d8%a8%d8%a7%d9%83-lurpak/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'جف Jif',
    company: 'Unilever',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/Unilever_Israel',
    checkedAt: '2026-12-01',
    note: 'Unilever Israel is a subsidiary of Unilever (Wikipedia)',
    tierSource: 'transcript'
  },
  {
    brand: 'سيف Cif',
    company: 'Unilever',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/Unilever_Israel',
    checkedAt: '2026-12-01',
    note: 'Unilever Israel is a subsidiary of Unilever (Wikipedia)',
    tierSource: 'transcript'
  },
  {
    brand: 'rani راني',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/rani-%d8%b1%d8%a7%d9%86%d9%8a/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'فيمتو Vimto',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%81%d9%8a%d9%85%d8%aa%d9%88-vimto/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'vichy فيتشي',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'transcript'
  },
  {
    brand: 'شاني shani',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d8%a7%d9%86%d9%8a-shani/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'تسالي Tasali',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d8%b3%d8%a7%d9%84%d9%8a-tasali/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Speed Stick سبيد ستيك',
    company: 'Colgate-Palmolive',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sec.gov/Archives/edgar/data/21665/000002166525000008/exhibit2112312024.htm',
    checkedAt: '2026-12-01',
    note: 'Colgate-Palmolive Israel Ltd listed in 10-K subsidiaries',
    tierSource: 'transcript'
  },
  {
    brand: 'أروى arwa',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a3%d8%b1%d9%88%d9%89-arwa/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Stayfree ستاي فري',
    company: 'Edgewell (US) / Kenvue ex-US',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il/carefree',
    checkedAt: '2026-12-01',
    note: 'Ex-US Carefree is sold by Kenvue Israel; Egypt owner unconfirmed, boycotted either way',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'كاليفورنيا جاردن California Garden',
    company: 'Americana Foods / Americana Solutions (Americana Group), acquired 2024',
    tier: 'egypt-boycott-americana',
    source: 'https://solutions.americanafoods.com/company-history/2024/',
    checkedAt: '2026-12-04',
    note: 'YES. Corrects BX156-002, which marked the tuna line not boycotted. That row was written before the Americana ruling was applied to the brand; BX287-001 already rows California Garden YES on the 2024 Americana Solutions acquisition, so this row brings the tuna line into line with it. Shelf evidence: California Garden foul, peeled foul and tuna tins at Carrefour Egypt. Other sources: https://solutions.americanafoods.com/, https://www.carrefouregypt.com/mafegy/en/foul-medamas-broad-beans/california-garden-egyptian-foul400g/p/454182.',
    tierSource: 'transcript'
  },
  {
    brand: 'sport cola سبورت كولا',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/sport-cola-%d8%b3%d8%a8%d9%88%d8%b1%d8%aa-%d9%83%d9%88%d9%84%d8%a7/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'كراش Crush',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%83%d8%b1%d8%a7%d8%b4-crush/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Barbican باربيكان',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/barbican-%d8%a8%d8%a7%d8%b1%d8%a8%d9%8a%d9%83%d8%a7%d9%86/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'أمستل Amstel',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a3%d9%85%d8%b3%d8%aa%d9%84-amstel/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tropicana Frutz تروبيكانا فروتز',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/tropicana-frutz-%d8%aa%d8%b1%d9%88%d8%a8%d9%8a%d9%83%d8%a7%d9%86%d8%a7-%d9%81%d8%b1%d9%88%d8%aa%d8%b2/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Victoria’s Secret فيكتوريا سيكريت',
    company: 'Victoria\\\'s Secret & Co (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/victorias-secret-%d9%81%d9%8a%d9%83%d8%aa%d9%88%d8%b1%d9%8a%d8%a7-%d8%b3%d9%8a%d9%83%d8%b1%d9%8a%d8%aa/',
    checkedAt: '2026-12-01',
    note: 'US company; no Israeli subsidiary checked',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NYX نيكس',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'kerastase Paris كريستاس باريس',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'transcript'
  },
  {
    brand: 'Giorgio Armani چورچيو أرماني',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'lancome paris لانكوم باريس',
    company: 'L\\\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\\\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Raffaello رافايلو',
    company: '',
    tier: 'owner-ruling',
    source: 'https://albadeel.org/raffaello-%d8%b1%d8%a7%d9%81%d8%a7%d9%8a%d9%84%d9%88/',
    checkedAt: '2026-12-04',
    note: 'Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Thorntons ثورنتون',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/thorntons-%d8%ab%d9%88%d8%b1%d9%86%d8%aa%d9%88%d9%86/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'كيندر Kinder Chocolate',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'سبارتن للصناعات الحديثة Spartan sml',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d8%b1%d9%83%d8%a9-%d8%b3%d8%a8%d8%a7%d8%b1%d8%aa%d9%86-%d9%84%d9%84%d8%b5%d9%86%d8%a7%d8%b9%d8%a7%d8%aa-%d8%a7%d9%84%d8%ad%d8%af%d9%8a%d8%ab%d8%a9-spartan-sml/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'تودي Today Chocolate',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d8%aa%d9%88%d8%af%d9%8a-today-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'هاي جين HiGeen',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%87%d8%a7%d9%8a-%d8%ac%d9%8a%d9%86-higeen/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'دايجستف Digestive biscuit',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%af%d8%a7%d9%8a%d8%ac%d8%b3%d8%aa%d9%81-digestive-biscuit/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'تيفاني بريك Tiffany Break',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d9%8a%d9%81%d8%a7%d9%86%d9%8a-%d8%a8%d8%b1%d9%8a%d9%83-tiffany-break/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'بيج كولا Big Cola',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d9%8a%d8%ac-%d9%83%d9%88%d9%84%d8%a7-big-cola/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'شيبسي فوكس FOX',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%b4%d9%8a%d8%a8%d8%b3%d9%8a-%d9%81%d9%88%d9%83%d8%b3-fox/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'الطاقة فولت Volt',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d8%b4%d8%b1%d9%88%d8%a8-%d8%a7%d9%84%d8%b7%d8%a7%d9%82%d8%a9-%d9%81%d9%88%d9%84%d8%aa-volt/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'تيم Teem',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%aa%d9%8a%d9%85-teem/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'تريسيمي Tresemme',
    company: 'Unilever',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/Unilever_Israel',
    checkedAt: '2026-12-01',
    note: 'Unilever Israel is a subsidiary of Unilever (Wikipedia)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hayat',
    company: 'Hayat Water — Mansour Manufacturing & Distribution Group / الحياة للتصنيع والتنمية (مصر)',
    tier: 'not-boycotted-verified',
    source: 'https://mmd.mansourgroup.com/manufacturing/hayat-water/',
    checkedAt: '2026-12-03',
    note: 'BX56-006: Mansour Group\\\'s own page confirms Hayat water, founded by the group in 2000 (Siwa spring). Egyptian Mansour Group. Distinct from Hayat Kimya (Turkey).',
    tierSource: 'transcript'
  },
  {
    brand: 'كريم نيفيا Nivea cream',
    company: 'Beiersdorf',
    tier: 'israeli-registered-subsidiary',
    source: 'https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html',
    checkedAt: '2026-12-01',
    note: 'Beiersdorf annual report 2025 names Alpa-BDF Ltd (Israeli JV) as a consolidated subsidiary with non-controlling interests. 60% stake per openintel.uk; the exact % is not stated in the excerpt I read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Neutrogena نيتروچينا',
    company: 'Kenvue',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-01',
    note: 'Kenvue Israel site',
    tierSource: 'transcript'
  },
  {
    brand: 'Clean & Clear كلين اند كلير',
    company: 'Kenvue',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-01',
    note: 'Kenvue Israel site',
    tierSource: 'transcript'
  },
  {
    brand: 'Carefree كيرفري',
    company: 'Edgewell (US) / Kenvue ex-US',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il/carefree',
    checkedAt: '2026-12-01',
    note: 'Ex-US Carefree is sold by Kenvue Israel; Egypt owner unconfirmed, boycotted either way',
    tierSource: 'transcript'
  },
  {
    brand: 'Kotex كوتكس',
    company: 'Kimberly-Clark',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sec.gov/Archives/edgar/data/55785/000005578525000013/kmb10k2024exhibit21.htm',
    checkedAt: '2026-12-01',
    note: 'Kimberly-Clark Israel Ltd listed in 10-K subsidiaries',
    tierSource: 'transcript'
  },
  {
    brand: 'Flash',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.pgcareers.com/global/en/locations/israel',
    checkedAt: '2026-12-01',
    note: 'Flash owner in Egypt not stated on the retail page I read',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mr Proper',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.pgcareers.com/global/en/locations/israel',
    checkedAt: '2026-12-01',
    note: 'P&G Israel since 2001',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ace',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.pgcareers.com/global/en/locations/israel',
    checkedAt: '2026-12-01',
    note: 'Ace is a P&G brand in some markets; confirm Egypt SKU before showing',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yopolis',
    company: 'Yopolis (GREKO)',
    tier: 'brand-identity',
    source: 'https://yopolis.co/pages/about',
    checkedAt: '2026-11-26',
    tierSource: 'transcript',
    identityNoteAr: 'موقع العلامة يصفها بأنها علامة ألبان مصرية من إنشاء GREKO.',
    identityNoteEn: 'The brand site describes Yopolis as an Egyptian dairy brand created by GREKO.'
  },
  {
    brand: 'Chipita',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/',
    checkedAt: '2026-12-01',
    note: 'Mondelez (US) completed the Chipita acquisition 3 Jan 2022; Israeli presence is a Mondelez Europe Services Israel branch (Mondelez privacy entities PDF); Mondelez International Israel Ltd is wilfully dissolved, so branch only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jacob\\\'s',
    company: 'pladis / Yildiz Holding (Turkey)',
    tier: 'brand-identity',
    source: 'https://www.pladisglobal.com/about-us',
    checkedAt: '2026-12-01',
    note: 'No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Spinneys',
    company: 'RMBV North Africa Fund III (private equity), reported buyer Nov 2025',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2025/11/19/mid-market-investment-firm-rmbv-said-to-buy-spinneys-egypt-for-egp-2-5-bn/',
    checkedAt: '2026-12-01',
    note: 'deal reported, not verified closed. Weak.',
    tierSource: 'transcript'
  },
  {
    brand: 'Enjoy',
    company: 'Nile Company for Food Industries; bought 2009 by Gozour (Citadel Capital, Egypt)',
    tier: 'brand-identity',
    source: 'https://www.meed.com/citadel-capital-subsidiary-buys-enjoy/',
    checkedAt: '2026-12-01',
    note: 'Egyptian owners as of 2009;',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Volt',
    company: 'AJE Group (Peru)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ajegroup.com/en/marca/volt/',
    checkedAt: '2026-12-02',
    note: 'Volt is an energy drink of AJE Group from Peru. No American or Israeli owner found. Second source: https://albadeel.org/%d9%85%d8%b4%d8%b1%d9%88%d8%a8-%d8%a7%d9%84%d8%b7%d8%a7%d9%82%d8%a9-%d9%81%d9%88%d9%84%d8%aa-volt/',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiffany',
    company: 'IFFCO (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://iffco.com/brands/tiffany/',
    checkedAt: '2026-12-02',
    note: 'Tiffany biscuits are a brand of IFFCO, based in the UAE. Second source: https://www.bloomberg.com/news/articles/2025-10-03/london-diary-owner-iffco-taps-rothschild-for-2-billion-debt-rejig',
    tierSource: 'transcript'
  },
  {
    brand: 'Braun shavers',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Evidence replaced with registry-grade: Procter & Gamble Israel M.D.O. Ltd (reg. 513109249, active) per israel.com (established in BX50); us.pg.com/brands lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Supersedes the albadeel.org listing as the row\\\'s basis. If no matching reference row exists, skip. SCOPE LIMIT: Braun shavers, trimmers and epilators are P&G (us.pg.com/brands). Braun-branded KITCHEN appliances (blenders, coffee makers, irons) are made by De\\\'Longhi under license - a separate Italian company; NOT covered by this row. Do not extend the YES to Braun kitchen appliances without a separate De\\\'Longhi ruling. Other sources: https://us.pg.com/brands/.',
    tierSource: 'inferred-from-note'
  }
]
