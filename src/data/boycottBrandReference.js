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
    brand: 'EVA',
    company: 'EVA Group for Cosmetics (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://eva-cosmetics.com/ar/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A-%D9%85%D8%AC%D9%84%D8%B3-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9/',
    checkedAt: '2026-12-03',
    note: 'Egyptian cosmetics company (own board page + Egyptian export portal listing + Al Borsa factory-expansion coverage). Egyptian-owned, NO. Other sources: http://www.expoegypt.gov.eg/co/%D8%A7%D9%8A%D9%81%D8%A7-%D9%84%D9%85%D8%B3%D8%AA%D8%AD%D8%B6%D8%B1%D8%A7%D8%AA-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D9%8A%D9%84-%D8%B4-%D9%85-%D9%85, https://www.alborsaanews.com/2016/12/05/939231.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fresh',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://fresh.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Fresh\'s own site (read live) - Egyptian appliance company. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiriazi',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://kiriazi.com/aboutus',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Kiriazi\'s own about page (read live) - Egyptian appliance manufacturer. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'transcript'
  },
  {
    brand: 'TORNADO',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.elarabygroup.com/en/shop-elaraby-brands/tornado-products/airfryer-black-ceilingfan-china-citrusjuicer-deepfryer-electricbuiltinoven-electricdigitalwaterheater-electricgrill-fruitjuicer-fullautomatic-hairstraightener_1-qledtvs-sandwichesmaker-smartoven-stainless-stainlessxblack-steamgeneratoriron-steamiron-towerfan-turkey-yoghurtmaker',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Tornado is ELARABY Group\'s own brand (elarabygroup.com brand page, read live); ELARABY is an Egyptian group. Egyptian-owned = NO under the criteria.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oxi',
    company: 'ARMA Soap and Detergents (Egypt), part of the MASMAN Group (family business from Yemen, 1938)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armacorporate.com/ar/_files/ugd/323294_ce8699258f604005b6d1523669b93410.pdf',
    checkedAt: '2026-12-04',
    note: 'NO. Yemeni-owned, Egyptian-operated. ARMA\'s own company profile, headed A subsidiary of, says the MASMAN Empire began as a family business in Yemen in 1938 and set up ARMA in Egypt in 1992, and it names Oxi as its brand and one of Egypt\'s top three detergent brands. Yemeni ownership is not a boycott condition and no Israeli operation or boycotted stake found. The profile\'s heading gives the parent name only as MASMAN; it is separate from the HSA Group that owns Crystal (BX290). No price claimed: the Carrefour page (Oxi 600ml) printed none.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dettol',
    company: 'Reckitt Benckiser (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/israel/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Dettol liquid disinfectant 235 ml product page, read live 4 December 2026, shows EGP 156. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Harpic',
    company: 'Reckitt (UK - Harpic is a Reckitt brand; Reckitt boycotted with registered Israeli entity)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Harpic-Toilet-Cleaner-Liquid-Original/dp/B07R3WC837',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Harpic is a Reckitt brand; Reckitt is boycotted (Israeli companies registry entity 512790908, read live in an earlier session). Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vanish',
    company: 'Reckitt (UK - Vanish is a Reckitt brand; Reckitt boycotted with registered Israeli entity)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/israel/',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Vanish is a Reckitt brand; Reckitt is boycotted (Israeli companies registry entity 512790908, read live in an earlier session). Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Finish',
    company: 'Reckitt Benckiser (UK)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.carrefouregypt.com/mafegy/en/auto-dishwash-powder/finish-dishwash-powder-1k/p/4620',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Finish dishwasher powder 1 kg product page, read live 4 December 2026, shows EGP 644. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molfix',
    company: 'Hayat Kimya (Hayat Holding, Turkey) - Molfix on Hayat\'s own brands page',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Molfix-Baby-Diapers-Jumbo-Pieces/dp/B07BQV41FB',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish-owned: Hayat Kimya\'s own brands page (read live) lists Molfix (launched 1998, 100+ countries). Same parent as Familia/Papia/Molped (BX98). Turkish ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Molfix-Pants-Diapers-Mega-Pieces/dp/B0B5Y9C33P, https://www.hayat.com/en-tr/our-brands/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molped',
    company: 'Hayat Kimya (Hayat Holding, Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Molped-Extra-Hygiene-Family-Pack/dp/B0BSXRRMMX',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish-owned: Hayat Kimya\'s own brands page (read live) lists this brand (Turkish company; brands used \'not only in Turkey but in more than 60 countries\'); Hayat Egypt\'s own press release on hayat.com confirms the Egypt launch. Turkish ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.hayat.com/ar-eg/%D8%B9%D9%84%D8%A7%D9%85%D8%AA%D9%86%D8%A7-%D8%A7%D9%84%D8%AA%D8%AC%D8%A7%D8%B1%D9%8A%D8%A9/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Papia',
    company: 'Hayat Kimya (Hayat Holding, Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Papia-Facial-Tissue-Single-Pack/dp/B0FL9YCMVW',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish-owned: Hayat Kimya\'s own brands page (read live) lists this brand (Turkish company; brands used \'not only in Turkey but in more than 60 countries\'); Hayat Egypt\'s own press release on hayat.com confirms the Egypt launch. Turkish ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.hayat.com/ar-eg/%D8%B9%D9%84%D8%A7%D9%85%D8%AA%D9%86%D8%A7-%D8%A7%D9%84%D8%AA%D8%AC%D8%A7%D8%B1%D9%8A%D8%A9/, https://www.hayat.com/media/xhgdhjqi/hayat-kimya-papia-familia-en-prl_-final.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Olympic Electric',
    company: 'Egyptian-owned (per its own site)',
    tier: 'not-boycotted-verified',
    source: 'https://olympic-electric.com/ar',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Olympic Electric\'s own site (read live) - Egyptian appliance manufacturer. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Downy',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003; Downy on P&G Egypt official brands page. Other sources: https://en-eg.pg.com/brands-and-products/.',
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
    brand: 'Intel',
    company: 'BDS official campaign target',
    tier: 'bds-priority',
    source: 'https://www.bdsmovement.net/Apartheid-Chips-BoycottIntel',
    checkedAt: '2026-12-04',
    note: 'YES. BDS campaign page \'Apartheid Chips - Boycott Intel\' (read live). Intel processors retail in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Intel-Core-Ultra-Processor-265KF/dp/B0DFK2WHF8.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dell',
    company: 'Dell Technologies (US)',
    tier: 'bds-priority',
    source: 'https://www.amazon.eg/-/en/Dell-Latitude-5450-Touchscreen-Keyboard/dp/B0DVTLHRCX',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Dell Technologies is an American company (Round Rock, Texas). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Siemens',
    company: 'BDS official campaign target',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Call-to-Boycott-Chevron-Siemens',
    checkedAt: '2026-12-04',
    note: 'YES. BDS call to boycott Chevron and Siemens (read live). Siemens appliances retail in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Siemens-K%C3%BChlschr-KF96NAXEA-IQ500-Multi/dp/B09DQ51KG2.',
    tierSource: 'transcript'
  },
  {
    brand: 'HP',
    company: 'HP Inc (US)',
    tier: 'bds-priority',
    source: 'https://btech.com/en/p/hp-15-laptop-intel-core-i7-1355u-512gb-ssd-8gb-ram-15-6-inch-fhd-gold-and-silver',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: HP Inc is an American company (Palo Alto). Boycotted under the US-nationality rule. Egyptian retail at B.Tech.',
    tierSource: 'transcript'
  },
  {
    brand: 'Microsoft',
    company: 'Microsoft',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Carrefour',
    company: 'BDS official campaign target',
    tier: 'bds-priority',
    source: 'https://www.bdsmovement.net/boycott-carrefour',
    checkedAt: '2026-12-04',
    note: 'YES. BDS\'s own boycott page (bdsmovement.net/boycott-carrefour, read live). Rule: an official BDS listing keeps a brand YES. Carrefour operates in Egypt (Majid Al Futtaim franchise, carrefouregypt.com). Other sources: https://www.carrefouregypt.com/.',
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
    brand: 'Reebok',
    company: 'https://corporate.authentic.com/press-releases/abg-finalizes-reebok',
    tier: 'bds-priority',
    source: 'https://corporate.authentic.com/press-releases/abg-finalizes-reebok',
    checkedAt: '2026-12-04',
    note: 'YES. Reebok is owned by Authentic Brands Group, an American company (ABG official acquisition release). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Reebok-Shoes-Training-Running-Sneakers/dp/B0DP3KNBXZ.',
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
    brand: 'Teva',
    company: 'Teva Pharmaceutical Industries Ltd (Israel)',
    tier: 'bds-priority',
    source: 'https://www.israel.com/companies/520013954',
    checkedAt: '2026-12-04',
    note: 'YES. Upgrades BX162-001, which cited only Teva own site: registry record read live, Teva Pharmaceutical Industries Limited, 520013954, Tel Aviv-Yafo, active public company.',
    tierSource: 'transcript'
  },
  {
    brand: 'SodaStream',
    company: 'SodaStream Industries Ltd (Israel)',
    tier: 'bds-priority',
    source: 'https://www.amazon.eg/-/en/SodaStream-Spirit-Sparkling-Water-Maker/dp/B07K35CNYT',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The SodaStream Spirit page on amazon.eg, re-read 4 December 2026, still reads "Currently unavailable" in English, so the scan bug does not explain it. Listing only.',
    tierSource: 'transcript'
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
    brand: 'McDonald\'s',
    company: 'McDonald\'s',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Coca-Cola',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/eg/en',
    checkedAt: '2026-12-04',
    note: 'YES. Coca-Cola is ruled boycotted by name (Ahmed\'s standing ruling) and is an American company.',
    tierSource: 'transcript'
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
    brand: 'Papa John\'s',
    company: 'Papa John\'s',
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
    brand: 'Domino\'s',
    company: 'Domino\'s Pizza',
    tier: 'bds-grassroots',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wix',
    company: 'Wix.com Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513881177',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Wix.Com Ltd (513881177, Tel Aviv), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Google',
    company: 'US company / registered Israeli subsidiary',
    tier: 'bds-pressure',
    source: 'https://about.google/company-info/',
    checkedAt: '2026-12-04',
    note: 'YES. American company - US-nationality rule.',
    tierSource: 'transcript'
  },
  {
    brand: 'Amazon',
    company: 'US company / registered Israeli subsidiary',
    tier: 'bds-pressure',
    source: 'https://www.aboutamazon.com/about-us',
    checkedAt: '2026-12-04',
    note: 'YES. American company - US-nationality rule. (Prime Video already YES in BX142; this covers the Amazon marketplace used in Egypt.)',
    tierSource: 'transcript'
  },
  {
    brand: 'Booking',
    company: 'BDS official campaign target',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/bookingcom-stop-profiting-war-crimes',
    checkedAt: '2026-12-04',
    note: 'YES. BDS campaign page \'Booking.com: stop profiting from war crimes\' (read live). Widely used in Egypt. Other sources: https://www.booking.com/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Airbnb',
    company: 'BDS official campaign target',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/deactivateairbnb',
    checkedAt: '2026-12-04',
    note: 'YES. BDS campaign page \'Deactivate Airbnb\' (read live). Active in Egypt. (Also American - US-nationality rule applies.) Other sources: https://www.airbnb.com/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Expedia',
    company: 'BDS official campaign target',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-12-04',
    note: 'YES. Expedia appears on BDS\'s official boycott guide (read live). Used in Egypt. (Also American - US-nationality rule applies.) Other sources: https://www.expedia.com/.',
    tierSource: 'transcript'
  },
  {
    brand: 'KFC',
    company: 'Americana Group franchise (Yum! Brands US brand)',
    tier: 'us-parent-rule',
    source: 'https://egypt.kfc.me/',
    checkedAt: '2026-12-04',
    note: 'YES. KFC in Egypt is run by Americana Group, which Ahmed ruled boycotted (26/11), and KFC itself was on his boycott list (26/11 20:18). US brand + Americana franchisee - YES.',
    tierSource: 'transcript'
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
    brand: 'Hardee\'s',
    company: 'Americana (Egypt operator)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chipsy',
    prefixes: ['622103100'],
    company: 'PepsiCo (US - Chipsy is PepsiCo Egypt\'s chips brand; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Chipsy-Salt-Vinegar-Chips-45-56/dp/B0DX2HG69P',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Chipsy is PepsiCo Egypt\'s potato-chips brand (made by Chipsy for Food Industries, PepsiCo\'s Egyptian snacks arm); PepsiCo is boycotted (US incorporation/HQ per its own 10-K cover, read live in BX89). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pepsi',
    prefixes: ['622300136'],
    company: 'PepsiCo',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/',
    checkedAt: '2026-12-01',
    note: 'PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies.',
    tierSource: 'transcript'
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
    brand: 'Ariel',
    company: 'Procter & Gamble (P&G Egypt)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'Procter & Gamble Israel M.D.O. Ltd, registered Israeli company no. 513109249 (israel.com + checkid). Ariel listed on P&G Egypt\'s official brands page. Pampers already ruled YES separately by Ahmed\'s standing ruling. Other sources: https://en.checkid.co.il/company/PROCTER+&+GAMBLE+ISRAEL+M.D.O.+LTD-rM3LZxK-513109249, https://en-eg.pg.com/brands-and-products/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tide',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003; Tide on P&G Egypt official brands page. Other sources: https://en-eg.pg.com/brands-and-products/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Omo',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Laundry-Detergent-unbeatable-machines-effective/dp/B0C4PKSTRC',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches; OMO is Unilever\'s laundry brand) flips the brand. Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunlight',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Sunlight is a Unilever brand; Unilever is boycotted by name - parent flips. Sold in Egypt (Carrefour Egypt dishwashing category). Other sources: https://www.carrefouregypt.com/mafegy/en/c/NFEGY2302045. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Adidas',
    company: 'adidas AG (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.adidas.com.eg/en',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted by Ahmed directly (Nov 29, 01:21). Official Egypt site adidas.com.eg. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nike',
    company: 'https://about.nike.com/en',
    tier: 'us-parent-rule',
    source: 'https://about.nike.com/en',
    checkedAt: '2026-12-04',
    note: 'YES. Nike, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Nike-Leather-Mens-Shoes-Black/dp/B09NMJHNNQ.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zara',
    company: 'BDS official campaign target',
    tier: 'bds-pressure',
    source: 'https://www.bdsmovement.net/news/boycott-zara-dressing-apartheid-and-genocide',
    checkedAt: '2026-12-04',
    note: 'YES. BDS campaign page \'Boycott Zara\' (read live). Zara\'s own Egypt store locator (Mall of Egypt branch) confirms Egyptian presence. Other sources: https://www.zara.com/eg/ar/stores-locator/zara-cairo-mall-of-egypt-s11720.',
    tierSource: 'transcript'
  },
  {
    brand: 'H&M',
    company: 'Hennes & Mauritz AB (Sweden)',
    tier: 'owner-ruling',
    source: 'https://eg.hm.com/en/',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted by Ahmed directly (Nov 29, 01:21: \'H&M\' named boycotted). Official Egypt store eg.hm.com. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'PepsiCo',
    company: 'PepsiCo Inc (US - North Carolina inc., Purchase NY, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm',
    checkedAt: '2026-12-04',
    note: 'Basis upgrade only (verdict stays YES). Official-grade source: PepsiCo\'s own SEC 10-K cover (FY2025, period ended Dec 27 2025), read live - incorporated in North Carolina; principal executive offices Purchase, New York. YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). This hardens the basis that Quaker (BX86) and other PepsiCo parent-flip rows inherit.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay',
    company: 'L\'Oréal S.A.',
    tier: 'egypt-press-reported-list',
    source: 'https://www.loreal.com/en/brands/dermatological-beauty-division/la-roche-posay/',
    checkedAt: '2026-12-02',
    note: 'L\'Oréal Israel Ltd, registered Israeli company (see BX39). Other sources: https://tdawi.com/en_eg/brand/la-roche-posay, https://www.israel.com/companies/520041757.',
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
    prefixes: ['762220173'],
    company: 'Mondelez International (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/cadbury/',
    checkedAt: '2026-12-01',
    note: 'Cadbury is listed as a Mondelez International brand on its own brand page. Mondelez Egypt, a Mondelez International business, is on https://www.mondelezinternational.com/egypt/ .',
    tierSource: 'transcript'
  },
  {
    brand: 'Danone',
    company: 'Danone SA (France)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Danone is boycotted by name under the criteria; already applied to Aptamil/Bebelac in BX132. This rows the parent explicitly. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Netflix',
    company: 'Netflix Inc (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.netflix.com/eg/',
    checkedAt: '2026-12-04',
    note: 'YES, availability restored with a page and a price. netflix.com/eg, read live 4 December 2026, shows the Egyptian sign-up page with "Starts at $8.99. Cancel anytime." Netflix prices Egypt in US dollars. Corrects BX142-001 only on the availability sentence, verdict unchanged.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nescafe',
    company: 'Nestle',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/NESCAFE-Classic-Instant-Robusta-Roasted/dp/B0C61RYKSH',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg. Nescafe is Nestle\'s coffee brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Schweppes',
    company: 'Coca-Cola Egypt (Coca-Cola HBC-owned) - Egyptian court ruled Coca-Cola Egypt owns Schweppes production/distribution rights in Egypt',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Schweppes-Tonic-Water-330ml/dp/B08HHVZJ4F',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted operator: Al Mal (read live) reports the Egyptian Economic Court ruled Coca-Cola Egypt holds the Schweppes trademark rights in Egypt; Coca-Cola HBC\'s own release confirms it owns the Coca-Cola Bottling Company of Egypt. Schweppes in Egypt is a Coca-Cola operation; Coca-Cola is boycotted by name. Egyptian retail on amazon.eg. Other sources: https://almalnews.com/439496/%D8%AD%DA%AF%D9%85-%D9%82%D8%B6%D8%A7%D8%A6%D9%8A-%D8%A8%D8%A3%D8%AD%D9%82%D9%8A%D8%A9-%D9%83%D9%88%D9%83%D8%A7%D9%83%D9%88%D9%84%D8%A7-%D9%85%D8%B5%D8%B1-%D9%81%D9%8A-%D8%B9%D9%84%D8%A7%D9%85%D8%A9/, https://www.coca-colahellenic.com/en/media/news/corporate_news/2021/coca-cola-hbc-ag-acquires-coca-cola-bottling-company-of-egypt-.',
    tierSource: 'transcript'
  },
  {
    brand: 'L\'Oréal',
    company: 'L\'Oreal SA (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: L\'Oreal Israel Ltd (520041757, read live). Boycotted parent; L\'Oreal Egypt is an official subsidiary operation. Other sources: https://www.loreal.com/en/egypt/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Marlboro',
    company: 'Philip Morris International (USA)',
    tier: 'egypt-press-reported-list',
    source: 'https://www.sec.gov/Archives/edgar/data/1413329/000162828026005939/pm-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES. Official-grade source: Philip Morris International own Form 10-K for the year ended 31 December 2025, filed with the SEC and read live 4 December 2026, describes Marlboro as its brand, the world-s best-selling international cigarette accounting for roughly 43 per cent of its volumes, and lists it among the brands it owns or has the right to use. US parent, so it is boycotted under the US-nationality rule. This replaces the Wikipedia article as the source.',
    tierSource: 'transcript'
  },
  {
    brand: 'Glad',
    company: 'Clorox Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/glad/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified, correcting BX241-008. Retailer: Jumia Egypt, Arabic page. The Glad category page, re-read 4 December 2026, lists items at 74.99 and 162.00 Egyptian pounds. Buyable in Egypt. Earlier "listing only" was the scan bug.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zest',
    company: 'Unilever (not Sodalis)',
    tier: 'owner-ruling',
    source: 'https://www.zest.com.mx/about.html',
    checkedAt: '2026-12-04',
    note: 'YES, and the ownership in the row was wrong. Zest is Unilever, not Sodalis USA: the brand-s own Mexican site is titled Unilever Zest and names Unilever, and Reuters reported P and G selling its Camay and Zest soap brands to Unilever. So Zest follows the Unilever ruling and is YES, not on a Sodalis attribution. Nothing found anywhere tying Zest to Sodalis, so that attribution should be dropped rather than replaced with a guess. Other sources: https://www.reuters.com/article/business/p-g-to-sell-soap-brands-camay-and-zest-to-unilever-idUSKBN0K01OM/. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Head & Shoulders',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003. Other sources: https://en-eg.pg.com/brands-and-products/.',
    tierSource: 'transcript'
  },
  {
    brand: 'V7',
    company: 'Vitality for Industry and Trade (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519',
    checkedAt: '2026-12-03',
    note: 'Same Egyptian parent as BX56-002; own brand site. Other sources: https://v7-benefits.com/ar/.',
    tierSource: 'transcript'
  },
  {
    brand: 'V Cola',
    company: 'Vitality for Industry and Trade (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519',
    checkedAt: '2026-12-03',
    note: 'Egyptian company Vitality owns V Cola and V7 (Al Mal: PM inaugurated its Sadat City plant; Zawya; Capital News on its EGP 4bn investment plan). NO. Other sources: https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519, https://capitalnewseg.com/251791/.',
    tierSource: 'inferred-from-note'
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
    brand: 'Spiro Spathis',
    company: 'Spiro Spathis Company (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.spirospathis.com/about-spiro-spathis/',
    checkedAt: '2026-12-03',
    note: 'Historic Egyptian soda brand (first soda water in Egypt per its own site), Egyptian-owned. NO. Other sources: https://en.wikipedia.org/wiki/Spiro_Spathis.',
    tierSource: 'transcript'
  },
  {
    brand: 'Juhayna',
    company: 'Juhayna Food Industries (Egypt, listed on the Egyptian exchange as JUFO)',
    tier: 'egypt-local-verified',
    source: 'https://english.mubasher.info/markets/EGX/stocks/JUFO/profile/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Juhayna Food Industries trades on the Egyptian exchange as JUFO and is one of Egypt\'s largest dairy and juice makers. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Juhayna Full Cream Milk - 1 Liter" at EGP 53.50, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domty',
    prefixes: ['622300075','622301657'],
    company: 'Arabian Food Industries (Domty), Egypt - Arla Foods bid withdrawn',
    tier: 'egypt-local-verified',
    source: 'https://www.arla.com/company/news-and-press/2024/pressrelease/arla-foods-makes-bid-for-food-and-beverage-company-in-egypt/',
    checkedAt: '2026-12-04',
    note: 'NO, verdict unchanged - note added because the ownership file is a live story. Arla Foods made a non-binding bid in October 2024 for up to 100 percent of Domty at about EGP 8.8bn, and Domty\'s board let Arla start due diligence; Arla then cancelled the acquisition, per the market record dated 13 April 2025. So the announced sale never completed and Domty is still Egyptian, which is the signed-versus-completed rule in action. A Cayman vehicle, International Dairy Investment, holds about 24.6 percent of the shares alongside Gulf investors; that is portfolio money, not a boycotted parent. Other sources: https://www.marketscreener.com/quote/stock/ARABIAN-FOOD-INDUSTRIES-C-27769057/news/Arla-Foods-amba-cancelled-the-acquisition-of-an-unknown-majority-stake-in-Arabian-Food-Industries-Co-49624750/, https://english.mubasher.info/news/4354955/Domty-receives-EGP-8-8bn-acquisition-offer/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Almarai',
    company: 'Almarai Company (Saudi Arabia, listed on Tadawul)',
    tier: 'not-boycotted-verified',
    source: 'https://www.almarai.com/en/contact-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi. Almarai\'s own contact page gives a Riyadh address and a Saudi phone number, and it is a Saudi-listed dairy. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Its feta and cheddar feta are on the Carrefour white-cheese shelf; the product pages printed no price, so no price is claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Puck',
    company: 'Arla Foods (Danish cooperative) - Puck is an Arla brand per Arla\'s own brand page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Puck-Cream-Cheese-Spread-500g/dp/B01H0KMNCK',
    checkedAt: '2026-12-04',
    note: 'NO. Arla\'s own Puck brand page (read live): \'Puck from Arla\' across the Middle East. Per the criteria, Arla\'s distributor-only Israel presence is not boycotted (criteria file, Arla example); Danish cooperative ownership is not boycotted. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Puck-Sterilized-Cream-160-White/dp/B0B9KWZCY9, https://www.arla.com/brands/puck/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Obour Land',
    company: 'Obour Land for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.obourland.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Obour Land\'s own site describes it as Egypt\'s leading dairy manufacturer, locally producing for the Egyptian market. Egyptian ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Obour Land Gold Soft White Natural Cheese - 500 gm" at EGP 108.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Edita',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://ir.edita.com.eg/en/share-corporate-information-overview',
    checkedAt: '2026-12-04',
    note: 'Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://ir.edita.com.eg/en/share-corporate-information-overview, https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/. Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lamar',
    company: 'Alexandria Agricultural Company (Lamar Egypt) - Talaat Mostafa family holdings since 2002, per the company\'s own management page',
    tier: 'egypt-local-verified',
    source: 'https://www.lamaregypt.com/en/management',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Lamar\'s own management page (read live) states the Talaat Mostafa family has held significant holdings in the Alexandria Agricultural Company (Lamar) since 2002, with Eng. Hani Talaat as chairman. Corroborated by Reuters via Argaam naming him chairman of Alexandria Agricultural (Lamar). Other sources: https://www.argaam.com/ar/article/articledetail/id/429621.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dina Farms',
    company: 'Dina Farms (Egypt), a Qalaa Holdings company',
    tier: 'egypt-local-verified',
    source: 'https://www.dinafarms.com/about',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Dina Farms describes itself as one of the largest integrated private dairy farms in Egypt, and its parent Qalaa Holdings is an Egyptian investment company that lists it as a subsidiary. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Dina Farms Cheddar Spread Cheese - 500 gram" at EGP 179.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Corona (chocolate)',
    company: 'Alexandria Confectionery & Chocolate (Soneed Group)',
    tier: 'brand-identity',
    source: 'https://www.cairo24.com/1896213',
    checkedAt: '2026-11-26',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiger',
    company: 'Egypt Foods Group (Egyptian, est. 1999; chairman Hisham Kamal per Food Today)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/about-us/',
    checkedAt: '2026-12-03',
    note: 'Egyptian snacks manufacturer since 1999 (own site); Food Today names chairman Hisham Kamal and lists Tiger and Jaguar among its 25 products. Egyptian-owned, NO. Other sources: https://egyptfoodsgroup.com/our-brands/, https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%AE%D8%A7%D8%B5-%D9%85%D9%86%D9%87%D8%A7-%D8%AA%D8%A7%D9%8A%D8%AC%D8%B1-%D9%88-%D8%AC%D8%A7%D8%AC%D9%88%D8%A7%D8%B1-%D9%87%D8%B4%D8%A7%D9%85-%D9%83%D9%85%D8%A7%D9%84-25-%D9%85%D9%86%D8%AA%D8%AC%D8%A7-%D9%84%D9%80-%D8%A5%D9%8A%D8%AC%D9%8A%D8%A8%D8%AA-%D9%81%D9%88%D8%AF%D8%B2-%D8%A8%D8%A7%D9%84%D8%A3%D8%B3%D9%88%D8%A7%D9%82-23387.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jaguar',
    company: 'Egypt Foods Group',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-03',
    note: 'Same Egyptian parent as BX52-001. Other sources: https://egyptfoodsgroup.com/about-us/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kalbaz',
    company: 'Egypt Foods Group',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/about-us/',
    checkedAt: '2026-12-03',
    note: 'Egypt Foods\' first product (2000) per its own site. Same Egyptian parent as BX52-001. Other sources: https://egyptfoodsgroup.com/our-brands/.',
    tierSource: 'transcript'
  },
  {
    brand: 'BabyJoy',
    company: 'Unicharm Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.unicharm.com.eg/en/company/business-field.html',
    checkedAt: '2026-12-03',
    note: 'Japanese parent with its own Egyptian operations (unicharm.com.eg). No Israeli subsidiary or boycotted-company stake found; 2025 Africa JV is with Toyota Tsusho (Japanese). NO. Other sources: https://www.sofy-africa.com/en/company/affiliate.html, https://www.jumia.com.eg/babyjoy/.',
    tierSource: 'transcript'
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
    brand: 'Faragalla',
    company: 'Faragalla Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://faragalla.com/ar/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Faragalla is an Egyptian food group (own about/companies pages, faragalla.com). Egyptian-owned = NO. Other sources: https://faragalla.com/ar/companies/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rich Bake',
    company: 'Rich Bake group (Egypt - Egyptian bakery group since 1997, per the company\'s own about page)',
    tier: 'brand-identity',
    source: 'https://richbake.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: the company\'s own about page (read live) - established 1997, \'redefining Egypt\'s bakery landscape\', brands Rich Bake, Brunch, Razz Cake. No foreign or boycotted-company tie indicated on its own site. Other sources: https://richbake.com/ar/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Panda',
    company: 'Arab Dairy Products Co. (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.arabdairy.com/panda-brand.html',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Panda is the main brand of Arab Dairy Products Co., whose own site presents it as Panda Cheese Egypt and lists white, feta and processed cheese for the Egyptian market. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Panda Spread Processed Cheese With Cream - 500 gm" at EGP 224.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Americana',
    company: 'Americana Group (Kuwait-origin, Dubai-based; Americana Foods)',
    tier: 'egypt-boycott-americana',
    source: 'https://www.americanafoods.com/our-history/',
    checkedAt: '2026-12-04',
    note: 'YES. Corrects BX158-005, which marked the Americana brand not boycotted. The owner ruled Americana boycotted on 26 November, and this run already applies that ruling to California Garden (BX287-001), KFC (BX188-001) and Lion (BX269-002), so the frozen-food row was stale. This row covers Americana\'s canned foul line on the Egyptian shelf: Americana Foul Iskandarani, Fava Beans with Olive Oil, with Lemon and Cumin, with Tomato Sauce and Spicy, all 400g. Price read on the Carrefour product page just before writing: peeled fava beans with oil and tomato paste 400g, EGP 27.50. Other sources: https://www.pif.gov.sa/en/news-and-insights/press-releases/2016/pif-to-acquire-stake-in-americana-group/, https://www.carrefouregypt.com/mafegy/en/foul-medamas-broad-beans/americana-foul-w-tomato-paste-400g/p/453411.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lay\'s',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Lays-Stax-Potato-Crisps-95370646/dp/B09BDM2HCZ',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Lay\'s is a PepsiCo (Frito-Lay) brand; PepsiCo is boycotted (own 10-K cover, BX89). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pantene',
    company: 'Procter & Gamble',
    tier: 'egypt-press-reported-list',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003. Other sources: https://en-eg.pg.com/brands-and-products/.',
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
    brand: 'Marvel',
    company: 'The Walt Disney Company',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Ring',
    company: 'Amazon',
    tier: 'bds-pressure',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Hewlett Packard Enterprise',
    company: 'HP Inc / HPE',
    tier: 'bds-priority',
    source: 'https://bdsmovement.net/Guide-to-BDS-Boycott',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'Camay',
    company: 'Procter & Gamble (US - Camay is a P&G brand; P&G boycotted, registry 513109249)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Camay-Bar-Soap-Romantique-110G/dp/B0GZP4F98G',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Camay is a P&G brand; P&G is boycotted (P&G Israel M.D.O., registry 513109249, read live earlier). Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Twix',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/twix-chocolate-biscuit-50g/p/383049',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds a Carrefour Egypt price to BX67-003: \'Twix Chocolate Biscuit\' at EGP 34.99 (read live today). Parent basis unchanged - Mars Wrigley Israel Ltd, 512478041 (read live today).',
    tierSource: 'transcript'
  },
  {
    brand: 'Pampers',
    company: 'Procter & Gamble (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Pampers-Premium-Diapers-11-25-diapers/dp/B07BQQQ4BB',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The product page, read live 4 December 2026, shows EGP 1,022.28 and EGP 1,026.61. Buyable in Egypt.',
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
    brand: 'Kodak',
    company: 'Eastman Kodak Company, Rochester NY (US)',
    tier: 'us-parent-rule',
    source: 'https://investor.kodak.com/shareholder-services/investor-faqs',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Lux',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Beauty-Lux/s?rh=n%3A18017988031%2Cp_89%3ALux',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'transcript'
  },
  {
    brand: 'Axe',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/AXE-Antiperspirant-protection-Protection-Anti-Sweat/dp/B0861FV6K4',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rexona',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Rexona-Protection-Antiperspirant-Deodorant-Invisible/dp/B0CFYLQSFT',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists. Other sources: https://www.amazon.eg/-/en/Rexona-antiperspirant-deodorant-roll-50ml/dp/B0813S24C6.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunsilk',
    prefixes: ['622104821'],
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/%D8%A7%D9%84%D8%B9%D9%86%D8%A7%D9%8A%D8%A9-%D8%A8%D8%A7%D9%84%D8%B4%D8%B9%D8%B1-Sunsilk-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D9%8A%D9%84/s?rh=n%3A21826029031%2Cp_89%3ASunsilk',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dove',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/%D8%AF%D9%88%D9%81/s?k=%D8%AF%D9%88%D9%81',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lipton',
    company: 'Unilever (Lipton tea)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Lipton-Yellow-Label-Black-Teabags/dp/B091NXQ1NS',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Lipton Yellow Label 100 teabags page on amazon.eg, re-read 4 December 2026, still reads "Currently unavailable", which is a real absence of stock and not the scan bug. Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Volvo',
    company: 'Geely / Volvo Cars (Sweden-China)',
    tier: 'egypt-press-reported-list',
    source: 'https://www.volvocars.com/en-eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Volvo Cars is Swedish, owned by Geely (China). Israeli registry search \'Volvo\' read live: collisions (E. V0Lin 512158577, Ovo Film 515411312, Ovo Technology 515725679). Official Egypt site volvocars.com/en-eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Comfort',
    company: 'Unilever (boycotted, parent evidence on file from earlier batches)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Comfort-Concentrate-Indulgence-fragrance-Packaging/dp/B09KY7CNSW',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Comfort is a Unilever fabric-care brand; Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Comfort-Spring-Dew-Fabric-Softener/dp/B07P8QD4VJ.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spotify',
    company: 'Spotify AB (Sweden) - BDS official campaign target',
    tier: 'egypt-press-reported-list',
    source: 'https://bdsmovement.net/boycott-spotify',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES. The earlier NO rested on the Israeli registry being clear for Spotify, but the BDS Movement\'s own campaign page lists Spotify as a target, and Ahmed\'s standing rule keeps an officially BDS-listed brand YES even when the registry is clear. Matches BX144-001 and BX236-002. Other sources: https://www.spotify.com/eg-EG/premium.',
    tierSource: 'transcript'
  },
  {
    brand: 'IKEA',
    company: 'IKEA / Ingka Group (Netherlands/Sweden)',
    tier: 'owner-ruling',
    source: 'https://www.ikea.com/eg/en/',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted by Ahmed directly (Nov 29, 01:21). Official Egypt site ikea.com/eg. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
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
    brand: 'Vaseline',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Vaseline-Petroleum-Jelly-Deep-Moisture/dp/B0000537JL',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lifebuoy',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Lifebuoy-Antibacterial-Total-Silver-Formula/dp/B0GZNZNMY1',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Knorr',
    company: 'Unilever (boycotted; consolidated YES family per BX109)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/b?ie=UTF8&node=28123217031',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Knorr is Unilever\'s foods brand; Unilever is boycotted (BX109 consolidation). Egyptian retail on amazon.eg (Knorr brand store node).',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s',
    company: 'Kellanova (Kellogg joint venture in Egypt)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/corn-flakes/kellogg-s-corn-falkes-plain-500g/p/19321',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Kellogg\'s Corn Flakes 500 g product page, read live 4 December 2026, shows EGP 247. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philips',
    company: 'Koninklijke Philips N.V. (Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512695560',
    checkedAt: '2026-12-03',
    note: 'Koninklijke Philips has active registered Israeli subsidiaries, incl. Philips Medical Systems Technologies Ltd (reg. 512695560, active, incorporated 1998), and operates philips.com.eg for Egypt. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Other sources: https://www.philips.com.eg/en/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Chiclets',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Chiclets is a Mondelez brand; Mondelez is American and boycotted - parent flips the brand. Retails in Egypt (Carrefour Egypt). Other sources: https://www.carrefouregypt.com/mafegy/en/chewing-gum/chiclets-gum-mint-new-10p/p/412513.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dasani',
    company: 'Coca-Cola Co (US - boycotted, parent evidence on file)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dasani-Dasani-1-5L-12-Plastic-Bottles/dp/B017BOH3QQ',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Coca-Cola, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Dasani-Water-Bottle-Package-Pieces/dp/B08YXTHTN4.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay',
    company: 'Procter & Gamble (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Olay-Complete-Lightweight-Moisturiser-normal/dp/B000T9E8LY',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Braun',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003; Braun listed under P&G Egypt grooming. Other sources: https://en-eg.pg.com/brands-and-products/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maggi',
    company: 'Nestle',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Recipe-Mixes-Maggi-Herbs-Spices-Seasonings/s?rh=n%3A28136639031%2Cp_89%3AMaggi',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg. Maggi is Nestle\'s culinary brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Doritos',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/Doritos/s?k=Doritos',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Doritos is a PepsiCo (Frito-Lay) brand; PepsiCo is boycotted (own 10-K cover, BX89). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cheetos',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Cheetos-Crunchy-Flamin-Cheese-Flavoured/dp/B0764JSNVL',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Cheetos is a PepsiCo (Frito-Lay) brand; PepsiCo is boycotted (own 10-K cover, BX89). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: '7Up',
    company: 'Keurig Dr Pepper (USA)',
    tier: 'egypt-press-reported-list',
    source: 'https://www.keurigdrpepper.com/brands',
    checkedAt: '2026-12-04',
    note: 'YES. New row, not previously in the file. 7UP is a Keurig Dr Pepper brand, listed on KDP own brands page read live 4 December 2026; KDP is a US company, so the brand is boycotted under the US-nationality rule. On an Egyptian shelf: the 7Up 1.5 litre page on Carrefour Egypt, read live the same day, shows EGP 35 and EGP 39.99. Other sources: https://www.carrefouregypt.com/mafegy/en/lemonade-mixers/7up-1-5-liter/p/3792.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sprite',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/eg/en',
    checkedAt: '2026-12-04',
    note: 'YES. Sprite is a Coca-Cola brand and Coca-Cola is ruled by name; the brand follows the parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pringles',
    company: 'Kellanova (US - incorporated in Delaware, HQ 412 N. Wells Street, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/55067/000162828025007118/k-20241228.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Kellanova 10-K cover (FY2024): incorporated in Delaware; principal executive offices Chicago, Illinois.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oreo',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Mondelez 10-K cover (FY2025): incorporated in Virginia; principal executive offices Chicago, Illinois.',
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
    brand: 'Bounty',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/bounty-chocolate-coconut-50g/p/657671',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds a Carrefour Egypt price to BX67-004: \'Bounty Coconut Chocolate Bar 50g\' at EGP 46.99 (read live today). Parent basis unchanged - Mars Wrigley Israel Ltd, 512478041 (read live today).',
    tierSource: 'transcript'
  },
  {
    brand: 'Snickers',
    company: 'Mars, Incorporated (US, private)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/512478041',
    checkedAt: '2026-12-04',
    note: 'CORRECTS the registry number cited in the original patch: it wrongly listed israel.com/companies/513432419, which is \'Mars Pacific International Trade Ltd\' (Nof HaGalil, 2003) - not linkable to Mars, Inc. Verified live today: the Mars confectionery entity is Mars Wrigley Israel Ltd, reg. 512478041, active, Ra\'anana, incorporated 1997. Mars Wrigley Israel Ltd is Mars\'s registered Israeli confectionery subsidiary; mars.com\'s brands page lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Other sources: https://www.mars.com/about/brands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Signal',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Toothbrushes-Accessories-Signal-Oral-Hygiene-Products/s?rh=n%3A21858108031%2Cp_89%3ASignal',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mirinda',
    company: 'PepsiCo (US - boycotted; basis: PepsiCo\'s own 10-K, BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Mirinda-Orange-Soft-Drink-Bottle/dp/B07MM4SQ2Y',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Mirinda is a PepsiCo brand; PepsiCo is boycotted (US incorporation/HQ per its own 10-K cover, read live in BX89). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pep-20251227.htm.',
    tierSource: 'transcript'
  },
  {
    brand: 'Danette',
    company: 'Danone SA',
    tier: 'albadeel-boycott-list',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Danette is a Danone brand; boycotted parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Danette-Chocolate-Pudding-Dessert-85/dp/B0G1YPK1B7.',
    tierSource: 'transcript'
  },
  {
    brand: 'Activia',
    company: 'Danone SA',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Activia is a Danone brand; Danone is boycotted by name - parent flips. Retails in Egypt (Carrefour Egypt). Other sources: https://www.carrefouregypt.com/mafegy/en/full-fat-yogurt/activia-yogurt-plain-85g-6pc/p/665782. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'KitKat',
    company: 'Nestle',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Kitkat-Finger-Milk-Chocolate-Wafer/dp/B07DC8J7MC',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg. KitKat is a Nestle brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Galaxy',
    prefixes: ['622113400'],
    company: 'شركة مارس الأمريكية',
    tier: 'israeli-registered-subsidiary',
    source: 'https://albadeel.org/%d8%ac%d8%a7%d9%84%d9%83%d8%b3%d9%8a-%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-galaxy-chocolate/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Fanta',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/eg/en',
    checkedAt: '2026-12-04',
    note: 'YES. Fanta is a Coca-Cola brand and Coca-Cola is ruled by name; the brand follows the parent.',
    tierSource: 'transcript'
  },
  {
    brand: 'Halls',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Mondelez 10-K cover (FY2025): incorporated in Virginia; principal executive offices Chicago, Illinois.',
    tierSource: 'transcript'
  },
  {
    brand: 'TUC',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'egypt-press-reported-list',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Mondelez 10-K cover (FY2025): incorporated in Virginia; principal executive offices Chicago, Illinois.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clear',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/CLEAR-Hair-Body-Face-180ML/dp/B09PND3FL1',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Trident',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Mondelez 10-K cover (FY2025): incorporated in Virginia; principal executive offices Chicago, Illinois.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Clorets',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Clorets is a Mondelez brand; Mondelez is American and boycotted - parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Clorets-Chewing-Original-Refreshing-Chlorophyll/dp/B0GSBLPLXN.',
    tierSource: 'transcript'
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
    brand: 'Aquafina',
    company: 'PepsiCo Inc (US - boycotted, 10-K basis upgraded in BX89)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Aquafina-Drinking-Water-Recyclable-330Ml/dp/B088D294TP',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (PepsiCo, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Aquafina-Natural-Water-Bottles-Liter/dp/B087CNNXH3.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tang',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/tang/',
    checkedAt: '2026-12-04',
    note: 'YES. Tang is a Mondelez brand (mondelezinternational.com); Mondelez is American and already boycotted - parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Tang-Orange-Instant-Drink-Jar/dp/B0B39R4CBY.',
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
    brand: 'Persil',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'egypt-press-reported-list',
    source: 'https://www.amazon.eg/-/en/Persil-Automatic-Universal-Laundry-Detergent/dp/B0B1BWZPFB',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified to the new standard. The Persil Automatic Universal 5 kg page on amazon.eg, read live 4 December 2026, shows EGP 314.99. Buyable in Egypt. Registry record for the Israeli subsidiary Henkel Soad Ltd, 510494321, read live. Other sources: https://www.israel.com/companies/510494321.',
    tierSource: 'transcript'
  },
  {
    brand: 'Johnson\'s',
    company: 'Kenvue Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-03',
    note: 'BX57-002: Kenvue (J&J consumer-health separation finalized Aug 2023, J&J investor release) is the US parent; Kenvue runs its own Israel site listing Johnson\'s Baby (johnsonsbaby.co.il). Johnson\'s Baby SKUs at Carrefour Egypt. Moved from albadeel-boycott-list to us-parent-rule 03/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Neutrogena',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.noon.com/egypt-en/neutrogena/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: noon Egypt. The Neutrogena brand page, read live 4 December 2026, lists items at EGP 1,645, 1,760 and 1,900. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clean & Clear',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/02028',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. The Clean and Clear category page names the brand and lists items at EGP 28 and EGP 131, read live 4 December 2026. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aveeno',
    company: 'Kenvue Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.kenvuebrands.com/il',
    checkedAt: '2026-12-03',
    note: 'Kenvue basis as BX57-001. Aveeno sold at Tdawi Egypt pharmacy. Other sources: https://tdawi.com/en_eg/brand/aveeno.',
    tierSource: 'transcript'
  },
  {
    brand: 'Carefree',
    company: 'Kenvue (US - Carefree in Kenvue\'s own brand stable)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/CAREFREE-Effect-Intimate-Vitamin-Extract/dp/B07ZDPFCGL',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Carefree is a Kenvue brand (kenvue.com, read live); Kenvue is an American company. Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Other sources: https://www.kenvue.com/.',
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
    brand: 'Dunkin\'',
    company: 'Dunkin\' (Inspire Brands, US - Atlanta, GA)',
    tier: 'us-parent-rule',
    source: 'https://inspirebrands.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chili\'s',
    company: 'Chili\'s (Brinker International, US - Dallas, TX)',
    tier: 'us-parent-rule',
    source: 'https://www.brinker.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Applebee\'s',
    company: 'Applebee\'s (Dine Brands Global, US)',
    tier: 'us-parent-rule',
    source: 'https://www.dinebrands.com',
    checkedAt: '2026-11-27',
    tierSource: 'transcript'
  },
  {
    brand: 'IHOP',
    company: 'Dine Brands Global (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ihop.com/',
    checkedAt: '2026-12-04',
    note: 'YES. IHOP is an American chain under Dine Brands Global - US-nationality rule.',
    tierSource: 'inferred-from-note'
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
    brand: 'Auntie Anne\'s',
    company: 'Auntie Anne\'s (GoTo Foods, US)',
    tier: 'us-parent-rule',
    source: 'https://www.gotofoods.com',
    checkedAt: '2026-11-27',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sbarro',
    company: 'Sbarro (US)',
    tier: 'us-parent-rule',
    source: 'https://sbarro.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Sbarro is an American pizza chain (franchise-operated in Egypt) - US-nationality rule and franchise rule both give YES.',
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
    brand: 'Hershey\'s',
    company: 'Hershey Co (US - Delaware inc., Hershey PA, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/HERSHEYS-Chocolate-Whole-Almonds-Candy/dp/B000IXWCR8',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Hershey 10-K cover (FY2025): incorporated in Delaware; principal executive offices Hershey, Pennsylvania. Other sources: https://www.amazon.eg/-/en/Hersheys-Kisses-Milk-Chocolate-100/dp/B0B9RYBSJ6, https://www.sec.gov/Archives/edgar/data/47111/000162828026008586/hsy-20251231.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'M&M\'s',
    company: 'Mars, Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. M&M\'s is a Mars (American) brand - US-nationality rule; Mars parent and Snickers/Twix/Bounty are already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ritz',
    company: 'Ritz (Mondelēz International, US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gatorade',
    company: 'Gatorade (PepsiCo, US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Häagen-Dazs',
    company: 'General Mills (US) brand, made by Froneri - boycotted on both counts',
    tier: 'us-parent-rule',
    source: 'https://www.generalmills.com/our-food/brands/haagen-dazs',
    checkedAt: '2026-12-04',
    note: ', closing the hold. General Mills\' own brands page carries Haagen-Dazs (read live today) and General Mills is American, boycotted under Ahmed\'s nationality criterion; separately the brand is made by Froneri, the Nestle joint venture, and Nestle is boycotted by name with a stake in Froneri (Nestle\'s own release, read live today). Boycotted twice over. Egyptian retail: Carrefour Egypt runs a Haagen-Dazs ice-cream section and lists individual 100g tubs (read live today); no per-item price was printed on the page I opened, so this row makes no price claim. Other sources: https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri, https://www.carrefouregypt.com/mafegy/en/c/13439.',
    tierSource: 'transcript'
  },
  {
    brand: 'Huggies',
    company: 'Kimberly-Clark (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Huggies-Extra-Care-Newborn-Diapers/dp/B07SDWCZBH',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Huggies Extra Care newborn page on amazon.eg, re-read 4 December 2026, still reads "Currently unavailable". Listing only, real absence.',
    tierSource: 'transcript'
  },
  {
    brand: 'Raid',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.jumia.com.eg/ar/pest-control-repellents/raid/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified, correcting BX241-007. Retailer: Jumia Egypt, Arabic page. The Raid category page, re-read 4 December 2026, lists items at 137.00 and 163.20 Egyptian pounds. Buyable in Egypt. Earlier "listing only" was the scan bug.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mr. Muscle',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/multi-purpose-cleaner/mr-muscle-mpc-glade-floral1l/p/403121',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Mr Muscle multi-purpose cleaner 1 litre product page, read live 4 December 2026, shows EGP 184. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Listerine',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/listerine/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Jumia Egypt. The Listerine category page, read live 4 December 2026, lists items at EGP 143, 147 and 153. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'MAC',
    company: 'MAC Cosmetics (The Estée Lauder Companies, US)',
    tier: 'us-parent-rule',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-03',
    note: 'Estee Lauder\'s own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (physical MAC stores, Mall of Egypt directory). Checked 03/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clinique',
    company: 'Estee Lauder Companies (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.noon.com/egypt-en/beauty/skin-care-16813/clinique/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: noon Egypt. The Clinique skin-care page, read live 4 December 2026, lists items from EGP 1,100 to 1,999. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Baygon',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/insect-killer-spray-repellents/baygon-crawling-insect-kill-300m/p/4155',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Baygon crawling insect killer 300 ml product page, read live 4 December 2026, shows EGP 129. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Estee Lauder',
    company: 'Estee Lauder Companies (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.noon.com/egypt-en/estee_lauder/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: noon Egypt. The Estee Lauder brand page, read live 4 December 2026, lists items at EGP 1,000 and 1,299. Buyable in Egypt, which is worth noting because most of the premium beauty brands had no priced Egyptian page.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bobbi Brown',
    company: 'The Estee Lauder Companies Inc.',
    tier: 'us-parent-rule',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-03',
    note: 'Estee Lauder basis as BX51-006; Bobbi Brown SKUs at Noon Egypt. Other sources: https://www.noon.com/egypt-en/vitamin-enriched-face-base-beige/N37564539A/p/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Skechers',
    company: 'https://about.skechers.com/',
    tier: 'us-parent-rule',
    source: 'https://about.skechers.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Skechers U.S.A., Inc. is an American company - US-nationality rule. Has Egyptian retail (City Stars store directory). Other sources: https://www.citystars-heliopolis.com.eg/en/directory/store/skechers.',
    tierSource: 'transcript'
  },
  {
    brand: 'Levi\'s',
    company: 'Levi Strauss & Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.levistrauss.com/who-we-are/company/',
    checkedAt: '2026-12-04',
    note: 'YES. Levi Strauss & Co. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Levis-Mens-Trucker-Truckers-Indigo/dp/B082Q1TW83.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tommy Hilfiger',
    company: 'PVH Corp. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pvh.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Tommy Hilfiger is a PVH Corp. brand (American). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Tommy-Hilfiger-Engineered-Oxford-Casual/dp/B078YDVFNL.',
    tierSource: 'inferred-from-note'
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
    brand: 'Crocs',
    company: 'https://investors.crocs.com/overview/',
    tier: 'us-parent-rule',
    source: 'https://investors.crocs.com/overview/',
    checkedAt: '2026-12-04',
    note: 'YES. Crocs, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Crocs-Classic-Unisex-Adult-Clogs/dp/B0C3C8RS5G.',
    tierSource: 'transcript'
  },
  {
    brand: 'New Balance',
    company: 'https://www.newbalance.com/our-purpose.html',
    tier: 'us-parent-rule',
    source: 'https://www.newbalance.com/our-purpose.html',
    checkedAt: '2026-12-04',
    note: 'YES. New Balance Athletics is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/New-Balance-Lifestyle-WS327GD-MOONBEAM/dp/B0C9W21MBW.',
    tierSource: 'transcript'
  },
  {
    brand: 'Converse',
    company: 'https://about.nike.com/en/topics/converse',
    tier: 'us-parent-rule',
    source: 'https://about.nike.com/en/topics/converse',
    checkedAt: '2026-12-04',
    note: 'YES. Converse is a Nike brand; boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Converse-Chuck-Taylor-Star-Ultra/dp/B098P99ZYC.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Abd',
    company: 'El Abd (Egyptian family business, Cairo since 1974, per the company\'s own site)',
    tier: 'egypt-local-verified',
    source: 'https://elabdfoods.com/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: the company\'s own about page (read live) - founded in Cairo (Talaat Harb St.) in 1974, Egyptian patisserie family business. No foreign or boycotted-company tie found. Other sources: https://elabdfoods.com/.',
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
    brand: 'Cilantro',
    company: 'Delicious Inc. (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://cilantro.cafe/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Cilantro is an Egyptian chain (own site: \'Egypt\'s first and leading homegrown\' coffee chain); its parent is Delicious Inc. (Daily News Egypt). Egyptian-owned = NO. Other sources: https://dailynewsegypt.com/2009/09/02/cilantros-parent-company-delicious-branches-out/.',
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
    brand: 'Kazyon',
    company: 'Kazyon (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://disclosures.ifc.org/project-detail/SII/49989/kazyon-debt-i',
    checkedAt: '2026-12-04',
    note: 'NO. Kazyon is an Egyptian discount chain (IFC project disclosure). Egyptian-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Seoudi',
    company: 'Seoudi Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://seoudisupermarket.com/en/coffee-cocoa',
    checkedAt: '2026-12-04',
    note: 'NO. Seoudi is an Egyptian family group (seoudisupermarket.com). Egyptian-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hyper One',
    company: 'HyperOne (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://hyper.one/',
    checkedAt: '2026-12-04',
    note: 'NO. HyperOne is an Egyptian hypermarket chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Puma',
    company: 'Puma SE (Germany)',
    tier: 'bds-pressure',
    source: 'https://eg.puma.com/en-eg',
    checkedAt: '2026-12-04',
    note: 'YES. Official BDS target (Puma - sponsorship of Israeli football clubs); Ahmed confirmed Puma boycotted. Official Egypt site eg.puma.com.',
    tierSource: 'transcript'
  },
  {
    brand: 'Decathlon',
    company: 'https://www.decathlon.media/fr_FR/a-propos',
    tier: 'not-boycotted-verified',
    source: 'https://www.decathlon.media/fr_FR/a-propos',
    checkedAt: '2026-12-04',
    note: 'NO. Decathlon is a French company (decathlon.media). Israeli registry search \'Decathlon\' read live: candidates are name-collisions (510827827, 516990868). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Decathlon-Foldable-Fitness-Duffle-Bag/dp/B09WYJSFFW.',
    tierSource: 'transcript'
  },
  {
    brand: 'LC Waikiki',
    company: 'LC Waikiki (Taha Group, Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://corporate.lcwaikiki.com/',
    checkedAt: '2026-12-04',
    note: 'NO. LC Waikiki is Turkish (corporate.lcwaikiki.com). Israeli registry search read live: candidates are name-collisions (L.C. Holdings 513703926, Clarity LC Finance 516207636, LC Maritime Engineering 516488590). Own Egyptian store listing on its corporate site. Other sources: https://corporate.lcwaikiki.com/en-US/Store-Detail?VID=EG06.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Uber',
    company: 'Uber Technologies (US - own corporate site)',
    tier: 'us-parent-rule',
    source: 'https://www.uber.com/',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Uber Technologies is an American company (uber.com, read live). Boycotted under the US-nationality rule. Operates in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Careem',
    company: 'Uber Technologies (US) - Uber\'s own newsroom: \'Uber Completes Acquisition of Careem\' (2020)',
    tier: 'us-parent-rule',
    source: 'https://investor.uber.com/news-events/news/press-release-details/2020/Uber-Completes-Acquisition-of-Careem/default.aspx',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Uber\'s own press release (read live) - Uber completed its acquisition of Careem. Uber is American; the parent flips the brand. Careem operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Little Caesars',
    company: 'Little Caesar Enterprises (US)',
    tier: 'us-parent-rule',
    source: 'https://littlecaesars.com/en-us/',
    checkedAt: '2026-12-04',
    note: 'YES. Little Caesars is an American pizza chain (Detroit) - US-nationality rule; Egyptian outlets would be franchises, which also gives YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ülker',
    company: 'Ulker (Yildiz Holding, Turkish)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ulker.com.tr/en/brands/biskrem',
    checkedAt: '2026-12-03',
    note: 'Turkish Yildiz Holding brand (own brand page + holding about page); sold at Spinneys Egypt and Amazon.eg. NO. Other sources: https://www.yildizholding.com.tr/en/corporate/about-us, https://www.spinneys-egypt.com/en/product/biskrem-68g, https://www.amazon.eg/%D8%A7%D9%88%D9%84%D9%83%D8%B1/s?k=%D8%A7%D9%88%D9%84%D9%83%D8%B1.',
    tierSource: 'transcript'
  },
  {
    brand: 'Halwani',
    company: 'Halwani Bros Co. (Saudi Arabia, listed on the Saudi exchange)',
    tier: 'not-boycotted-verified',
    source: 'https://www.halwani.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi. Halwani Bros states on its own site that it was founded in 1950 in Saudi Arabia and it files an annual report with the Saudi exchange. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Its jams are on Egyptian shelves; no price was read, so none is claimed. Other sources: https://www.saudiexchange.sa/Resources/fsPdf/469_0_2026-03-30_21-54-13_En.pdf.',
    tierSource: 'transcript'
  },
  {
    brand: 'talabat',
    company: 'Delivery Hero SE (Germany) - Israeli companies registry searched, no Delivery Hero entity (candidates read live: collisions)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/',
    checkedAt: '2026-12-04',
    note: 'NO. German-owned: Talabat is Delivery Hero\'s MENA brand; Delivery Hero is a German company (Berlin, deliveryhero.com). Registry check per the standing rule: no Delivery Hero entity found; candidates (Herzliya Delivery, Deliverider, Delivery World) read live and are name-collisions. No Israeli tie found.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Energizer',
    company: 'Energizer Holdings Inc (US - Missouri inc., Saint Louis MO, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Energizer-Batteries-Double-Long-Lasting-Alkaline/dp/B09RTVD1GF',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Energizer 10-K cover (FY2026, period ended Sep 30 2026): incorporated in Missouri; principal executive offices Saint Louis, Missouri. Other sources: https://www.amazon.eg/-/en/Energizer-Ultimate-Lithium-Batteries-Double/dp/B0023T8OUY, https://www.sec.gov/Archives/edgar/data/1632790/000163279026000113/enr-20260930.htm.',
    tierSource: 'transcript'
  },
  {
    brand: 'Duracell',
    company: 'Berkshire Hathaway Inc (US, Omaha NE - Duracell listed on Berkshire\'s own subsidiary page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Duracell-Alkaline-MN2400-Batteries-Lasting/dp/B09HXDMBTC',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Owner evidence: Berkshire Hathaway\'s own subsidiary-companies page (berkshirehathaway.com/subs/sublinks.html) lists Duracell, read live. Berkshire Hathaway is a US company (Omaha, Nebraska). Boycotted parent flips the brand. Other sources: https://www.amazon.eg/-/en/Duracell-Plus-AAA-Batteries-Pack/dp/B094R47H8Q, https://www.berkshirehathaway.com/subs/sublinks.html.',
    tierSource: 'transcript'
  },
  {
    brand: '3M',
    company: '3M Company (US - St. Paul, MN)',
    tier: 'us-parent-rule',
    source: 'https://www.3misrael.co.il/3M/en_IL/company-v2-il/',
    checkedAt: '2026-12-03',
    note: '3M\'s own Israeli site (read 03/12/2026). Registry: 3M Israel Ltd, active private company no. 512112368, Ra\'anana, incorporated 1995 (https://www.israel.com/companies/512112368). Egypt presence: https://www.3megypt.com.eg/3M/en_EG/company-mea/our-brands/ .',
    tierSource: 'transcript'
  },
  {
    brand: 'Scotch-Brite',
    company: '3M (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/scotch-brite-purpose-cleaning-cloth-9-pcs-free-bag-18507606.html',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Jumia Egypt. The Scotch-Brite cleaning cloth 9-piece product page, read live 4 December 2026, shows EGP 249 (with EGP 30 and 300 variants). Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Carrier',
    company: 'Carrier Global Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.carrier.com/us/en/our-company/',
    checkedAt: '2026-12-04',
    note: 'YES. Carrier Global is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Carrier-53QHCT-12-Optimax-Cooling-Conditioner/dp/B089G97MK3.',
    tierSource: 'transcript'
  },
  {
    brand: 'Regina',
    company: 'Regina Company for Pasta and Food Industries (Egypt, since 1986)',
    tier: 'egypt-local-verified',
    source: 'https://pastaregina.com/corporate/about-us/our-heritage/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Regina Company for Pasta and Food Industries has made pasta in Egypt since 1986 and its own site describes it as a leading MENA pasta manufacturer with its own semolina milling in Egypt. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Regina Spaghetti Pasta - 400gm" at EGP 26.99 (was EGP 29.99), read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Al Doha',
    company: 'Al Doha Group (Egypt) - Egyptian food manufacturer since 1981, per the company\'s own site',
    tier: 'egypt-local-verified',
    source: 'https://aldohagroup.com/ar/timeline',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: the company\'s own timeline page (read live) documents continuous Egyptian manufacturing since 1981, including a SATAKE-partnered rice line \'one of the largest and most modern production lines in Egypt\' (2002). No foreign or boycotted-company ownership indicated on its own site. Other sources: https://aldohagroup.com/ar.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beko',
    company: 'Beko (Arcelik / Koc Holding) (Turkish)',
    tier: 'not-boycotted-verified',
    source: 'https://btech.com/en/c/large-home-appliances/refrigerators/b/beko',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish-owned (Beko (Arcelik / Koc Holding)). Israeli companies registry searched and every candidate entity read live: no Beko (Arcelik / Koc Holding) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Samsung',
    company: 'Samsung Group (Korea) - THREE registered Israeli subsidiaries, all read live',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/p/samsung-galaxy-a17-256gb-8gb-ram-4g-dual-sim-black?offering_id=21d8859e-b410-41bb-a68c-da719e441409',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiaries: Samsung Semiconductor Israel R&D Center Ltd (512827627), Samsung Electronics Israel Ltd (514797851) and Samsung Bioepis IL Ltd (515723419) - all read live on the Israeli companies registry. Registered Israeli subsidiary = boycotted under the criteria. Egyptian retail at B.Tech. Other sources: https://www.israel.com/companies/512827627, https://www.israel.com/companies/514797851, https://www.israel.com/companies/515723419.',
    tierSource: 'transcript'
  },
  {
    brand: 'LG',
    company: 'LG Electronics (South Korea) - own Israeli operation at lg.com/il',
    tier: 'not-boycotted-verified',
    source: 'https://www.lg.com/il',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES. Sent as NO after a registry search came back clear, but the registry is the wrong test here: LG runs its own Israeli operation, lg.com/il, read live today - Hebrew site, local model list, Israeli support line. Own operations in Israel is a boycotted condition. Matches BX196-001. Other sources: https://www.lg.com/il/support.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sony',
    company: 'Sony Group (Japan) - registered Israeli subsidiary Sony Music Entertainment Israel Ltd (516352986)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/tv-home-theater/sony.html',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Sony Music Entertainment Israel Ltd, company number 516352986, read live on the Israeli companies registry. Registered Israeli subsidiary = boycotted under the criteria; the group flips its brands. Egyptian retail at B.Tech. Other sources: https://www.israel.com/companies/516352986.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Midea',
    company: 'Midea Group (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/c/large-home-appliances/refrigerators/b/midea',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Midea Group). Israeli companies registry searched and every candidate entity read live: no Midea Group entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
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
    brand: 'TCL',
    company: 'TCL Technology (Chinese)',
    tier: 'not-boycotted-verified',
    source: 'https://btech.com/en/p/22d7b59b-ff75-4127-8a37-a947bd656080',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (TCL Technology). Israeli companies registry searched and every candidate entity read live: no TCL Technology entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zanussi',
    company: 'Electrolux Group (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.electroluxgroup.com/en/history-of-zanussi-a-reflection-of-the-italian-wonder-28262/',
    checkedAt: '2026-12-04',
    note: 'NO. Zanussi is an Electrolux Group brand (electroluxgroup.com own page); Electrolux is Swedish and already ruled NO (registry-clear) - brand follows its NO parent. Retails in Egypt on btech. Other sources: https://btech.com/ar/c/large-home-appliances/cookers/b/zanussi.',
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
    brand: 'Bisco Misr',
    company: 'Arma Group (Hayel Saeed Anam Group, Yemen/UAE) since 2025',
    tier: 'not-boycotted-verified',
    source: 'https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO NO. This row said YES on Kellogg\'s 2015 majority acquisition, but Kellanova sold its entire stake: agreement 10 September 2024, and HSA\'s own announcement confirms Arma Group started operations at Bisco Misr on 23 June 2025. The owner is now a Yemeni/UAE family conglomerate with no Israeli operation or boycotted stake found, so the row is NO. Consistent with BX53-001 and BX240-003. Other sources: https://dailynewsegypt.com/2024/09/10/hsa-group-acquires-majority-stake-in-egyptian-biscuit-maker-bisco-misr-from-kellanova/, https://www.carrefouregypt.com/mafegy/en/c/13764.',
    tierSource: 'transcript'
  },
  {
    brand: 'Heinz',
    prefixes: ['622103300','622103317'],
    company: 'Kraft Heinz Co (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Heinz-Ketchup-Bottle-460-g/dp/B091Q6VWSS',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Boycotted parent (Kraft Heinz, US) flips the brand. albadeel.org has a Kraft page, so a reference row may exist - upgrade in place. Other sources: https://www.amazon.eg/-/en/Heinz-Tomato-Ketchup-285-gm/dp/B0994PD2F8, https://www.sec.gov/Archives/edgar/data/1637459/000163745926000009/khc-20251227.htm.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beyti',
    company: 'Almarai (Saudi Arabia); Beyti is its Egyptian subsidiary',
    tier: 'not-boycotted-verified',
    source: 'https://beyti.eg/corporate/about-beyti/',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi-owned, Egyptian-operated. Beyti\'s own corporate page calls it an Almarai subsidiary, and Almarai bought PepsiCo\'s remaining 48% stake in the parent in 2023, so the brand is now fully Saudi-owned. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Beyti Full Cream Milk - 900 ml" at EGP 50.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Milkman',
    company: 'Milky\'s (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://milkys.net/The-milkman',
    checkedAt: '2026-12-01',
    note: 'The Milkman is the brand of Milky\'s, an Egyptian family dairy company. Second source: https://www.milkys.net/Our-Story .',
    tierSource: 'transcript'
  },
  {
    brand: 'Borio',
    company: 'Mondelez International (USA)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Borio',
    checkedAt: '2026-12-01',
    note: 'Kraft Foods bought the Egyptian biscuit maker in 2003 (https://www.bakeryonline.com/doc/kraft-foods-buys-egyptian-biscuit-maker-0001 ). Mondelez International is the former Kraft Foods snacks business. No Mondelez brand page for Borio was found, so the current owner rests on the Wikipedia page.',
    tierSource: 'transcript'
  },
  {
    brand: 'Italiano',
    company: 'Savola Foods / Afia International (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gulfood.com/gulfood-2026-products/italiano',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi-owned, Egyptian-made. Italiano looks Italian on the shelf, but the brand belongs to Savola Foods / Afia International, the Saudi group, and is manufactured in Egypt. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Italiano Spaghetti Pasta - 400 gm" at EGP 23.50 (was EGP 26.99), read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hellmann\'s',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Mayonnaise-Hellmanns-Traditional-250-g/dp/B00F0RHZPQ',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Hellmann\'s is a Unilever brand; Egyptian retail on amazon.eg. (Calve mayonnaise not confirmed in Egyptian retail tonight - not rowed.)',
    tierSource: 'inferred-from-note'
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
    brand: 'Goody',
    company: 'GoodyCo / Basamh Group (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://goodyco.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Goody is a Saudi food brand owned by the Basamh group - not American, not Israeli, no Israeli tie found, no BDS listing. Other sources: https://basamhgroup.com/en/our-company/goody-co.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Rabie',
    company: 'Al Rabie Saudi Foods (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alrabie.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Al Rabie is a Saudi juice and food company - not American, not Israeli, no Israeli tie found, no BDS listing. Registry collisions rejected: ק. אלרבי 511368862, Rabie Naggar 515228195.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chipsy Forno',
    company: 'PepsiCo (Chipsy Egypt)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pepsico202510-kexhibit21.htm',
    checkedAt: '2026-12-01',
    note: 'Chipsy Forno is a Chipsy product, and the Chipsy brand is on the albadeel list (kept consistent with it). PepsiCo\'s subsidiary list names Chipsy for Food Industries S.A.E. Second source: https://madeometer.com/p/69b00bd8ddbbade3e4cd4cea/Chipsy-Forno-Fusion-Mediterranean-Greek-Mix (Chipsy Forno product page).',
    tierSource: 'transcript'
  },
  {
    brand: 'Similac',
    company: 'Abbott (Similac is Abbott\'s formula brand; Abbott boycotted by name)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.dawaagate.com/medicine/similac-2-milk-350-gm',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Abbott (Similac is Abbott\'s formula brand; Abbott boycotted by name) is boycotted by name under the criteria; the parent flips the brand. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nan',
    company: 'Nestle (NAN is Nestle\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Nestle-NAN-Optipro-Follow-Formula/dp/B08ZSJZ8M8',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle (NAN is Nestle\'s formula brand) is boycotted by name under the criteria; the parent flips the brand. Egyptian retail confirmed. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Afia',
    company: 'Savola Group (Saudi Arabia) via Savola Foods',
    tier: 'not-boycotted-verified',
    source: 'https://www.savola.com/en/investments/food-investments/savola-foods/afia',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi: Afia appears on Savola Group\'s own site under Savola Foods, described as a household cooking-oil brand in the Arab market since 1980. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Afia Corn Oil 2.2 litres EGP 283.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1760407.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Maleka',
    company: 'Savola Group (Saudi)',
    tier: 'not-boycotted-verified',
    source: 'https://www.savola.com/en/investments/food-investments/savola-foods/el-maleka',
    checkedAt: '2026-12-02',
    note: 'Savola Group (Saudi): holders Assila Investments 11.23%, Al-Muhaidib & Sons 9.85%, Al Rabiah & Partners 8.55% (Tadawul register, Aug 2026); no boycotted holder. Other sources: https://english.ahram.org.eg/News/29223.aspx, https://www.savola.com/en/corporate-governance/list-of-major-shareholders.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Arosa',
    company: 'Badawy Group for Food Industries (Egypt) - El Arosa tea brand',
    tier: 'egypt-local-verified',
    source: 'https://www.badawygroup.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. The brand\'s own site describes El Arosa as the leading tea brand for Egyptian consumers and lists an Egyptian hotline and Cairo phone numbers; that site serves http only (its https certificate fails), so the parent group\'s https page is cited as the row source and the brand site is kept in this note. Badawy Group for Food Industries presents El Arosa tea. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. El Arosa black tea 250g is on the Carrefour loose-tea shelf; the price was not read live today, so none is claimed. Other sources: http://elarosatea.com/about/, http://elarosatea.com/contact-us/, https://iprop-ua.com/madrid/607051/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rani',
    company: 'Rani Refreshments (Aujan Group, Saudi Arabia, joint venture with The Coca-Cola Company)',
    tier: 'us-parent-rule',
    source: 'https://aujan.com/our-companies/fmgc/rani-refreshments-2/',
    checkedAt: '2026-12-04',
    note: 'YES. Substantive stake in the brand owner. Aujan\'s own page says Rani Refreshments is the trademark owner of Rani and Barbican, and that Rani Refreshments and the bottler were set up in 2012 as a partnership between The Coca-Cola Company and Aujan. Coca-Cola\'s own 2012 release says it acquired 50 percent of the Aujan entity that holds the rights to Aujan-owned brands, and 49 percent of the bottling operations. Aujan\'s 2015 release calls Rani Refreshments a US$1 billion joint venture with Coca-Cola. A 50 percent stake in the brand owner is substantive, not a passive holding, so the brand flips under the owner\'s criteria. Carrefour Egypt lists "Rani Mango Juice - 235 ml" at EGP 17.99, read live 04/12/2026.',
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
    brand: 'Teama',
    company: 'Best Cheese Company for Dairy Products (Egyptian operating company, Obour City), a subsidiary of Lactalis (France)',
    tier: 'not-boycotted-verified',
    source: 'https://tmtdistribution.com/en/dairy-teama.html',
    checkedAt: '2026-12-04',
    note: 'NO. Corrects BX292-004, which named Arab Co. for Food Industries as owner; that name came from a business directory listing only. A distributor page says Teama is produced by Best Cheese Company for Dairy Products, a subsidiary of Lactalis, headquartered in Egypt, and an Egyptian company database lists the Teama triangle cheese under Best Cheese Company as a Lactalis Group licensed product. The owner is Lactalis (France), operating through its Egyptian subsidiary. French ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Teama Milk Triangle Cheese - 8 Pieces" at EGP 45.99 (was EGP 57.50), read live 04/12/2026. Other sources: https://atlasdatabase-net.atlasdatabase.com/company/8547/best-cheese-for-dairy-products, https://www.just-food.com/news/egypt-lactalis-makes-second-acquisition/.',
    tierSource: 'transcript'
  },
  {
    brand: 'California Garden',
    company: 'Americana Foods / Americana Solutions (Americana Group, Kuwait-origin, Dubai-based)',
    tier: 'egypt-boycott-americana',
    source: 'https://solutions.americanafoods.com/company-history/2024/',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted owner. California Garden was acquired in 2024 by Americana Solutions, which sits under Americana Foods, the Kuwait-origin Americana group the owner ruled boycotted, so the brand follows the group rather than its American-sounding name. Carrefour Egypt lists "California Garden Egyptian Foul - 400 gram" at EGP 30.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'McVitie\'s',
    company: 'pladis (Yildiz Holding, Turkey) - per pladis\' own about page',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/McvitieS-Digestive-Biscuits-24-Pieces/dp/B07G84GVHG',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish-owned: pladis\' own about page (read live) states its parent company is Yildiz Holding and lists McVitie\'s among its brands. Turkish ownership is not boycotted under the criteria; no Israeli tie found. Other sources: https://www.pladisglobal.com/our-brands, https://www.pladisglobal.com/about-us.',
    tierSource: 'transcript'
  },
  {
    brand: 'Haribo',
    company: 'Haribo GmbH & Co. KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.haribo.com/de-de/impressum',
    checkedAt: '2026-12-04',
    note: 'NO. Haribo is a German confectionery company (Grafschaft) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Harbo Technologies 514977420, Hasibo 516657061.',
    tierSource: 'transcript'
  },
  {
    brand: 'Président',
    company: 'Lactalis (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lactalis.com/',
    checkedAt: '2026-12-04',
    note: 'NO. French. Lactalis describes President as its historic and emblematic brand, sold in France and internationally. French ownership is not a boycott condition and no Israeli operation or boycotted stake was found. President processed cheese 8 triangles is on the Carrefour shelf but the page printed no price, so none is claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hero',
    company: 'Hero Group (Switzerland)',
    tier: 'egypt-local-verified',
    source: 'https://www.hero-group.ch/en/hero-baby',
    checkedAt: '2026-12-04',
    tierSource: 'inferred-from-note',
    note: 'NO. Hero Baby is a Hero Group brand (Switzerland, hero-group.ch). Israeli registry search \'Hero Baby\' read live: candidates are name-collisions (Hyper Baby 511261059, Herzel Bibi 513095539, Home Hero 516753266). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Hero-Baby-Infant-Formula-Birth/dp/B08WJJG2PK.'
  },
  {
    brand: 'Atyab',
    company: 'Agthia Group PJSC (UAE) - acquired Ismailia Investments (\'Atyab\') Feb 2026',
    tier: 'egypt-local-verified',
    source: 'https://www.agthia.com/en/media-hub/agthia-group-completes-acquisition-renowned-egyptian-processed-meat-producer',
    checkedAt: '2026-12-04',
    note: 'Agthia\'s own release (2026-02-25): acquisition of Ismailia Investments (\'Atyab\'), four processed-meat brands. UAE-owned = NO. NOTE: Atyab (Ismailia Investments) is NOT Cairo Poultry Co (POUL.CA) - separate company, not covered here.',
    tierSource: 'transcript'
  },
  {
    brand: 'Farm Frites',
    company: 'Farm Frites (Netherlands, privately owned family company) - Egypt ops founded 1988 as JV with Kuwait Food Co (Americana), per the company\'s own story page',
    tier: 'not-boycotted-verified',
    source: 'https://www.farmfrites.com/en-eg/about-us/our-story/',
    checkedAt: '2026-12-04',
    note: 'NO. The company\'s own Egypt story page (read live): Farm Frites founded in the Netherlands (1971, de Bruijne family), established in Egypt in 1988 as a JV between Farm Frites Netherlands and Kuwait Food Company (Americana); its own leaflet states Farm Frites is still a privately owned family company. Dutch/Kuwaiti ownership is not boycotted under the criteria; no Israeli tie found. Other sources: https://www.farmfrites.com/assets/f/251978/x/241eaf629b/leaflet-farm-frites-egypt.pdf.',
    tierSource: 'transcript'
  },
  {
    brand: 'Imtenan',
    company: 'Imtenan (Egypt, Cairo)',
    tier: 'egypt-local-verified',
    source: 'https://imtenan.com/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Imtenan\'s own site gives its address as Cairo, Egypt, and sells Egyptian mountain honey under its own label. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Imtenan Citrus Honey 450g EGP 144.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/natural-honey/imtenan-citrus-honey-glass-jar-450g/p/570976.',
    tierSource: 'transcript'
  },
  {
    brand: 'Breadfast',
    company: 'Breadfast (Egyptian company, Cairo - own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.breadfast.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Breadfast\'s own site (read live) - Egyptian q-commerce company (Cairo, EGP). Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Always',
    company: 'Procter & Gamble',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003; Always on P&G Egypt official brands page. Other sources: https://en-eg.pg.com/brands-and-products/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Fairy',
    company: 'Procter & Gamble (US - Fairy is a P&G brand; P&G boycotted with registered Israeli entity)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dishwashing-Supplies-FAIRY-Home-Care-Cleaning/s?rh=n%3A21858053031%2Cp_89%3AFAIRY',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Fairy is a long-established P&G brand; P&G is boycotted (P&G Israel M.D.O., Israeli companies registry entity 513109249, read live in an earlier session). Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gillette',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Evidence replaced with registry-grade: Procter & Gamble Israel M.D.O. Ltd (reg. 513109249, active) per israel.com (established in BX50); us.pg.com/brands lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Supersedes the albadeel.org listing as the row\'s basis. If no matching reference row exists, skip. Other sources: https://us.pg.com/brands/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Oral-B',
    company: 'Procter & Gamble (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/tooth-brush/oral-b-gum-enamel-t-brush-x-soft/p/521043',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Oral-B Gum and Enamel toothbrush product page, read live 4 December 2026, shows EGP 124 and EGP 142.99. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Crest',
    company: 'Procter & Gamble (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.pgcareers.com/global/en/locations/israel',
    checkedAt: '2026-12-01',
    note: 'P&G Israel operating since 2001 (P&G careers page)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Old Spice',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Deodorants-Antiperspirants-Old-Spice/s?rh=n%3A21826051031%2Cp_89%3AOld',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (P&G, established with the live Israel Companies Registry entry in BX67) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Herbal Essences',
    company: 'Procter & Gamble',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'P&G basis as BX50-003. Other sources: https://en-eg.pg.com/brands-and-products/.',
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
    brand: 'Perrier',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/water',
    checkedAt: '2026-12-04',
    note: 'YES. Perrier sits in Nestle\'s waters and premium beverages portfolio, on Nestle\'s own page; Nestle parent is already rowed YES. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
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
    brand: 'Lion',
    company: 'Senyorita, part of Americana Foods (Americana Group, Kuwait)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.potatopro.com/companies/lion',
    checkedAt: '2026-12-04',
    note: 'YES. Lion is a Senyorita brand, and Senyorita sits inside Americana Foods, the food arm of Americana Group, which Ahmed ruled boycotted on 26 November. PotatoPro\'s brand entry names Senyorita as the maker and lists americafoods.com as the brand\'s company; Senyorita\'s contact for the brand is customer.service@senyorita-ag.com. Egyptian shelves: Lion Chips with Spicy Cheese 51g EGP 9.99, Lion Chili and Lemon 51g 9.99, Lion Ketchup 51g 9.99, Lion Kebab 51g 9.99. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'transcript'
  },
  {
    brand: 'Coffee mate',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/coffee',
    checkedAt: '2026-12-04',
    note: 'YES. Coffee-mate is a Nestle coffee brand listed on Nestle\'s own coffee-brand page; Nestle is already rowed YES (Nescafe, KitKat, Cerelac, Pure Life), so the brand follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonjorno',
    company: 'Nestle SA (boycotted) - Nestle\'s own press release: acquired Caravan Marketing Company SAE, owner of the Bonjorno brand (2017); inaugurated Bonjorno coffee factory in Egypt (2019)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/media/news/nestle-signs-agreement-egyptian-instant-coffee-company-caravan',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent flips the brand: Nestle\'s own press releases (read live) state Nestle acquired Caravan Marketing Company SAE, \'owner of the Bonjorno brand\' (Jan 2017) and inaugurated the Bonjorno coffee factory in Egypt (Jan 2019, EGP 250m investment). Nestle is boycotted under the criteria. Other sources: https://www.nestle.com/media/news/nestle-inaugurates-bonjorno-coffee-factory-egypt. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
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
    brand: 'Cerelac',
    company: 'Nestle',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Cerelac-3-Fruits-Milk-500g/dp/B08WJKTV74',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg. Cerelac is Nestle\'s infant-cereal brand.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nesquik',
    company: 'Nestle (boycotted by name)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Nesquik-Nestl%C3%A9-Chocolate-Flavour-Milkshake/dp/B0151IEB46',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nesquik is a Nestle brand (Nestle named on the retail listing); Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nido',
    company: 'Nestle',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Nido-Fiber-Milk-Powder-100g/dp/B0CKF4387L',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg. Nido is Nestle\'s milk-powder brand.',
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
    brand: 'Henkel',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-03',
    note: '(verdict unchanged: YES). Evidence replaced with official-grade sources: Henkel\'s own 2025 information-on-shares lists \'Henkel Soad Ltd., Natanya, Israel, 100.00%\' - a wholly-owned registered Israeli subsidiary - plus the israel.com registry page (510494321). Supersedes the albadeel.org German-nationality rationale, which was the right verdict on a weak basis. Boycotted parent flips the brand. Other sources: https://www.israel.com/companies/510494321.',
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
    brand: 'Aqua Delta',
    company: 'Water Products Egypt (WAPCO), part of BPC Holding (Lebanon)',
    tier: 'brand-identity',
    source: 'https://wapcoegypt.com/who-we-are/',
    checkedAt: '2026-12-04',
    note: 'NO. Same owner as Maxi Cola: WAPCO\'s own page names Aqua Delta as its flagship bottled water, sourced from a deep well in Sadat City and bottled in Egypt, under a holding based in Beirut. No Israeli operation or boycotted stake found. Egyptian shelves: Aqua Delta 600 ml EGP 5.95 at Carrefour. Other sources: https://bpcholding.com/bpc-holding/egypt/wapco/, https://www.carrefouregypt.com/mafegy/en/still-water/aqua-delta-water-600m/p/510163.',
    tierSource: 'transcript'
  },
  {
    brand: 'Indomie',
    company: 'Indofood Sukses Makmur (Indonesia); Egyptian market served by licensed local manufacture (Salem Wazran Abu Atta) per the brand\'s own Egypt site',
    tier: 'not-boycotted-verified',
    source: 'https://indomie.com.eg/faqs/',
    checkedAt: '2026-12-04',
    note: 'NO. The brand\'s own Egypt FAQ (read live): Indomie is produced by the global company Indofood Sukses Makmur (Indonesia) and manufactured locally in Egypt under license (Badr City since 2009, Robbiki since 2020). Indonesian ownership is not boycotted under the criteria; no Israeli tie found.',
    tierSource: 'transcript'
  },
  {
    brand: 'Abu Auf',
    prefixes: ['622301143','622300631','622300169','622300476'],
    company: 'Abu Auf (Egypt, founded 2010)',
    tier: 'not-boycotted-verified',
    source: 'https://www.abuauf.com/en/about',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Abu Auf\'s own site says it was founded in 2010 by Ahmed, Mohamed and Ayman Auf and is an Egyptian specialty food company. Egyptian ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Abu Auf Peanut Butter 330g EGP 147.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/peanut-butter/abu-auf-peanut-butter-330g/p/485770.',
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
    brand: 'Fine',
    company: 'Fine Hygienic Holding (Jordan; founded by Elia Nuqul, Nuqul Group)',
    tier: 'not-boycotted-verified',
    source: 'https://finehh.com/history/',
    checkedAt: '2026-12-04',
    note: 'NO. Jordanian. Fine Hygienic Holding\'s own history page traces the company to its founder Elia Nuqul and the Nuqul Group of Jordan, and Fine is one of the tissue brands most widely sold in Egypt. Jordanian ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Fine Toilet Tissue - Deluxe - 6 Rolls" at EGP 65.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hugo Boss',
    company: 'Hugo Boss AG (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.hugoboss.com/eg/en/home',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted by Ahmed directly (Nov 29 11:52: \'كل دول مقاطعة\'). Official Egypt site hugoboss.com/eg. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Monster',
    company: 'Monster Beverage Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Monster-Energy-Drink-500ml/dp/B00570UZ76',
    checkedAt: '2026-12-04',
    tierSource: 'inferred-from-note',
    note: 'YES. US nationality: Monster Beverage is an American company (Corona, California). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg.'
  },
  {
    brand: 'Nivea',
    company: 'Beiersdorf AG (Beiersdorf Nivea Egypt LLC)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.beiersdorf.com/about-us/locations/global-presence',
    checkedAt: '2026-12-02',
    note: 'Beiersdorf\'s own site lists Israel entity Alpa-BDF Ltd.; its annual report names Alpa-BDF among consolidated entities with non-controlling interests (60% held by Beiersdorf per third-party audit https://openintel.uk/beiersdorf/). Israeli operations rule gives YES. Other sources: https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html, https://www.beiersdorf.de/ueber-uns/standorte/global-presence.',
    tierSource: 'transcript'
  },
  {
    brand: 'Clorox',
    company: 'Clorox Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/ar/bleach/clorox-bleach-1-89l/p/4676',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Clorox bleach 1.89 litre product page, read live 4 December 2026, shows EGP 56. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pril',
    company: 'Henkel AG & Co. KGaA (Germany) - Pril is a Henkel brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/pril-27222',
    checkedAt: '2026-12-04',
    note: 'Henkel\'s own brand page for Pril (read live today). Parent boycotted via Henkel Soad Ltd, reg. 510494321 (read live today). Egyptian retail: Jumia\'s Pril storefront lists \'Dishwashing Liquid Detergent 2.55L\' at EGP 129.00, 4L at EGP 199.00 and 600ml at EGP 47.00 (read live today). Other sources: https://www.jumia.com.eg/pril/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Milka',
    company: 'Mondelez International (US) - boycotted under Ahmed\'s American-company criterion, no Israeli registration to cite (BX67 finding)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/chocolates/milka-choco-with-milk-98g/p/117482',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds the availability half to BX77-003, and corrects my own BX257 note, which said Milka had no Egyptian listing. Carrefour Egypt lists \'Milka Alpine Milk Chocolate 98g\' at EGP 79.99, down from EGP 98.99 (read live today), plus Bubbly 90g and Hazelnut 85g variants. Verdict basis unchanged: Mondelez parent, American-company criterion, no registration number to cite.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cadbury Dairy Milk',
    company: 'Mondelez International, Inc. (US - incorporated in Virginia, HQ 905 West Fulton Market, Chicago, Illinois, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1103982/000162828026005345/mdlz-20251231.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (voice notes Nov 27 01:07-01:09: an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة»). CORRECTS my BX67 framing, which wrongly called the basis unsupported: US nationality alone boycotts under his rules, no Israeli-ops evidence needed. Official source read live: the company\'s own SEC 10-K cover page. UPGRADE the existing albadeel-sourced row\'s evidence in place (verdict stays YES); if no row exists, treat as ADD (retail presence in Egypt is established for these brands). Mondelez 10-K cover (FY2025): incorporated in Virginia; principal executive offices Chicago, Illinois.',
    tierSource: 'transcript'
  },
  {
    brand: 'Nestlé Pure Life',
    company: 'Nestle SA (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Nestl%C3%A9-Pure-Life-Bottled-Drinking/dp/B07X4RG1MX',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Nestle, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Nestle-Pure-Life-Water-12X600/dp/B07X1L4R7H.',
    tierSource: 'transcript'
  },
  {
    brand: 'Red Bull',
    company: 'Red Bull GmbH (Austria) - registered Israeli subsidiary Red Bull (Israel) Ltd (513975508)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Red-Bull-Energy-Drink-250ml/dp/B0013G3I7W',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Red Bull (Israel) Ltd, company number 513975508, entity page read live on the Israeli companies registry. Registered Israeli subsidiary = boycotted under the criteria. Egyptian retail on amazon.eg. Other sources: https://www.israel.com/companies/513975508.',
    tierSource: 'transcript'
  },
  {
    brand: 'Spuds',
    company: 'Food Trip for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.foodtripegypt.com/about-food-trip/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Food Trip',
    company: 'Food Trip for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.foodtripegypt.com/about-food-trip/',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Nutella',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Nutella is a Ferrero brand and Ahmed ruled Ferrero boycotted (Nov 29); the brand follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'AJAX',
    company: 'Colgate-Palmolive (US)',
    tier: 'us-parent-rule',
    source: 'https://www.colgatepalmolive.com/en-us/brands',
    checkedAt: '2026-12-04',
    note: 'YES. Ajax is a Colgate-Palmolive brand; Colgate is American - US-nationality rule. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Laundry-Detergent-Ajax-Concentrated-Colorstay/dp/B07BGLSJ8S.',
    tierSource: 'transcript'
  },
  {
    brand: 'Colgate',
    company: 'Colgate-Palmolive (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.jumia.com.eg/colgate-total-advanced-whitening-toothpaste-181g-135255559.html',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified to the new standard. The Colgate Total Advanced Whitening 181g product page on Jumia Egypt, read live 4 December 2026, shows live prices in Egyptian pounds (EGP 25 for a single item listing alongside EGP 468 and EGP 515 packs). Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Palmolive',
    company: 'Colgate-Palmolive Company',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/514850486',
    checkedAt: '2026-12-02',
    note: 'Same Colgate-Palmolive basis (BX50-001). Palmolive sold in Egypt via Jumia and Noon Egypt. Other sources: https://www.jumia.com.eg/colgate-palmolive/, https://www.noon.com/egypt-en/palmolive/.',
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
    brand: 'Close Up',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Closeup-Action-Menthol-Fresh-Toothpaste/dp/B08WJNCKSM',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'transcript'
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
    brand: 'Daim',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Twinkies',
    company: 'Hostess Brands, owned by The J.M. Smucker Co. (USA)',
    tier: 'egypt-local-verified',
    source: 'https://investors.jmsmucker.com/news/news-details/2023/The-J.M.-Smucker-Co.-Completes-the-Acquisition-of-Hostess-Brands-to-Advance-Strategy-and-Expand-Family-of-Brands-in-Growing-Categories/default.aspx',
    checkedAt: '2026-12-04',
    note: 'YES. New row. The J.M. Smucker Co., a US company, completed its acquisition of Hostess Brands in 2023, per Smucker own investor release read live 4 December 2026, so Twinkies sits under a US parent and is boycotted under the US-nationality rule. On an Egyptian shelf: the Twinkies 12-piece pack on noon Egypt, read live the same day, shows EGP 15.42, with EGP 185 and EGP 350 packs listed. Other sources: https://www.noon.com/egypt-en/twinkies-sponge-cake-with-double-cream-filling-pack-of-12-pieces/Z906C8A0E177DA036BE97Z/p/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Coco pops',
    company: 'Mars (acquired Kellanova/Kellogg\'s Dec 2025) (US)',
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
    brand: 'Crystal',
    company: 'ARMA Group (Egypt), a subsidiary of the Hayel Saeed Anam Group, HSA (Yemen)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/about/',
    checkedAt: '2026-12-04',
    note: 'NO. Yemeni-owned, Egyptian-operated. ARMA, which owns Crystal, states on its own site that it is a subsidiary of the Hayel Saeed Anam Group of Yemen, so the owner is Yemeni rather than Egyptian even though Crystal is made and sold in Egypt. Yemeni ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Crystal Sunflower Oil - 1 Liter" at EGP 123.50, read live 04/12/2026.',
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
    brand: 'Bake Rolz',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'not-boycotted-verified',
    source: 'https://edita.com.eg/our-brands/',
    checkedAt: '2026-12-04',
    note: 'Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://ir.edita.com.eg/en/share-corporate-information-overview, https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/.',
    tierSource: 'transcript'
  },
  {
    brand: 'American Garden',
    company: 'GEMCO, Global Export Marketing Co. (New York, USA)',
    tier: 'us-parent-rule',
    source: 'https://www.globalxport.com/company/',
    checkedAt: '2026-12-04',
    note: 'YES. American parent. American Garden is GEMCO\'s own brand, and GEMCO\'s company page gives its address as 25 West 31st Street, New York, and says it started in New York and launched American Garden itself. A US-owned brand falls under the American-company rule regardless of how local the packaging looks. Widely stocked in Egypt (whole peeled tomatoes 400g on the Carrefour shelf); no price read, so none is claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maltesers',
    company: 'Mars Wrigley',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Maltesers-Chocolate-Irresistibly-Delicious-Honeycomb/dp/B0DC5FLM2Z',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Mars Wrigley is boycotted by name under the criteria. Egyptian retail on amazon.eg. Maltesers is a Mars Wrigley brand (Mars Wrigley Israel, registry 512478041, read live earlier).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jolly Rancher',
    company: 'The Hershey Company (United States)',
    tier: 'us-parent-rule',
    source: 'https://investors.thehersheycompany.com/content/hersheyland/en-us/home/our-brands/jolly-rancher.html',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Hefty',
    company: 'Reynolds Consumer Products (United States)',
    tier: 'us-parent-rule',
    source: 'https://www.hefty.com/about-hefty',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Lenor',
    company: 'Procter & Gamble (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Lenor-Laundry-Booster-Awakening-Freshness/dp/B08TH3P792',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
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
    brand: 'Ganna',
    company: 'Savola Group (Saudi Arabia, Tadawul-listed) - brand on Savola\'s own site, Egypt market stated',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Ganna-Ghee-1-5-Kg-Packaging/dp/B07G87Z8W7',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi-owned: Savola Group\'s own site (read live) states Ganna was launched by Savola in 2001 and is a leading premium ghee brand in Egypt. Saudi ownership is not boycotted under the criteria. Egyptian retail on amazon.eg. Other sources: https://www.savola.com/en/investments/food-investments/savola-foods/ganna.',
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
    brand: 'Mountain dew',
    company: 'PepsiCo (US) - Mountain Dew is a PepsiCo brand',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/brands/mountain-dew',
    checkedAt: '2026-12-04',
    note: 'PepsiCo\'s own brands page carries Mountain Dew (read live today); PepsiCo is boycotted under Ahmed\'s ruling of 26/11 (PepsiCo incl. Lipton), so the brand follows the parent. No registration number is cited for PepsiCo - the basis is the by-name ruling, not an Israeli registration. Egyptian retail: noon Egypt lists \'Mountain Dew Double Kick Citrus-Flavored Soft Drink 355ml\' at EGP 23.84 (read live today). Other sources: https://www.noon.com/egypt-en/search/?q=mountain+dew. Price read on https://www.noon.com/egypt-en/search/?q=mountain+dew today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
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
    brand: 'Palette',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-03',
    note: '(verdict unchanged: YES). Evidence replaced with official-grade sources: Henkel\'s own 2025 information-on-shares lists \'Henkel Soad Ltd., Natanya, Israel, 100.00%\' - a wholly-owned registered Israeli subsidiary - plus the israel.com registry page (510494321). Supersedes the albadeel.org German-nationality rationale, which was the right verdict on a weak basis. Boycotted parent flips the brand. Other sources: https://www.israel.com/companies/510494321.',
    tierSource: 'transcript'
  },
  {
    brand: 'Palmer\'s',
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
    brand: 'Pharco',
    company: 'Pharco Pharmaceuticals (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pharco.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Pharco is an Egyptian pharmaceutical company (pharco.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'POWER ADE',
    company: 'The Coca-Cola Company (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-colacompany.com/brands',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Powerade is listed on The Coca-Cola Company own brands page, read live 4 December 2026, and Coca-Cola was ruled boycotted by Ahmed on 1 December. On an Egyptian shelf: the Powerade Mountain Blast 500 ml page on Carrefour Egypt, read live the same day, shows EGP 34. Other sources: https://www.carrefouregypt.com/mafegy/en/sport-drinks/powerade-sports-drink-500-ml-pet/p/637921.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Prego',
    company: 'Campbell\'s (US)',
    tier: 'us-parent-rule',
    source: 'https://brandtree.org/brand/prego',
    checkedAt: '2026-11-30',
    tierSource: 'transcript'
  },
  {
    brand: 'Puritan\'s Pride',
    company: 'Puritan\'s Pride (Holbrook NY; listed under Nestlé Health Science) (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/',
    checkedAt: '2026-12-01',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Quaker',
    company: 'PepsiCo Inc (US - boycotted, parent evidence on file from earlier batches)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Quaker-Quick-Cooking-White-Oats/dp/B07M8BK5ZP',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (PepsiCo, established with primary source in earlier batches) flips the brand. Quaker is a PepsiCo brand. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Quaker-Whole-Oats-1-kilogram/dp/B08BPY8XGS.',
    tierSource: 'transcript'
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
    brand: 'Schwarzkopf',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf',
    checkedAt: '2026-12-03',
    note: '(verdict unchanged: YES). Evidence replaced with official-grade sources: Henkel\'s own 2025 information-on-shares lists \'Henkel Soad Ltd., Natanya, Israel, 100.00%\' - a wholly-owned registered Israeli subsidiary - plus the israel.com registry page (510494321). Supersedes the albadeel.org German-nationality rationale, which was the right verdict on a weak basis. Boycotted parent flips the brand. Other sources: https://www.israel.com/companies/510494321.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sensodyne',
    company: 'Haleon plc (UK) - registered Israeli subsidiary Haleon CH Israel Ltd (515690758)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Sensodyne-Toothpaste-Deep-Clean-Gel/dp/B085Q64735',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Sensodyne is in Haleon\'s own brand portfolio (haleon.com, read live); Haleon CH Israel Ltd registered (515690758, read live). Egyptian retail on amazon.eg. Other sources: https://www.israel.com/companies/515690758, https://www.haleon.com/our-brands.',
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
    brand: 'Skittles',
    company: 'Mars, Incorporated (US, private)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512478041',
    checkedAt: '2026-12-04',
    note: 'CORRECTS the registry number cited in the original patch: it wrongly listed israel.com/companies/513432419, which is \'Mars Pacific International Trade Ltd\' (Nof HaGalil, 2003) - not linkable to Mars, Inc. Verified live today: the Mars confectionery entity is Mars Wrigley Israel Ltd, reg. 512478041, active, Ra\'anana, incorporated 1997. Mars Wrigley Israel Ltd is Mars\'s registered Israeli confectionery subsidiary; mars.com\'s brands page lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Other sources: https://www.mars.com/about/brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Staedtler',
    company: 'STAEDTLER Mars GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.staedtler.com/',
    checkedAt: '2026-12-04',
    note: 'NO. STAEDTLER is German (Nuremberg) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Leonardo Stadler 512255761, שטטלר שעונים ותכשיטים 511268062.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Strepsils',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://drugs.doseshq.com/en/manufacturer/be5269ce-edd8-4a10-b935-6b2e35bae012/reckitt-benckiser-healthcare-united-partners-company',
    checkedAt: '2026-12-02',
    note: 'Registered Israeli subsidiary Reckitt Benckiser (Near East) Ltd (see BX37). Other sources: https://www.vezeeta.com/en-eg/pharmacy/strepsils-cool-16-lozenges, https://www.reckitt.com/offices/israel/, https://www.israel.com/companies/512790908.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sunquick',
    company: 'CO-RO A/S (Denmark - fully owned by a foundation since 1942, per the company\'s own brands page)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Sunquick-Mango-Drink-Concentrate-840/dp/B07NF78VY9',
    checkedAt: '2026-12-04',
    note: 'NO. CO-RO\'s own brands page (read live) lists Sunquick and states the company is fully owned by a foundation since 1942 (Danish). Danish foundation ownership is not boycotted under the criteria; no Israeli tie found. Same owner evidence as SunTop, ruled NO in BX77. Other sources: https://www.amazon.eg/-/en/Sunquick-Orange-Juice-Concentrate-840ml/dp/B0BFX7S742, https://co-ro.com/our-refreshment-brands/.',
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
    brand: 'Vitafusion',
    company: 'Church & Dwight, sold to Piping Rock Health Products (both US) (US)',
    tier: 'us-parent-rule',
    source: 'https://www.businesswire.com/news/home/20251209447986/en/Church-Dwight-to-Sell-VitaFusion-and-Lil-Critters-Brands',
    checkedAt: '2026-11-30',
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
    brand: 'Wilkinson Sword',
    company: 'Edgewell Personal Care Co (US - Missouri inc., Shelton CT, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Wilkinson-Sword-Intuition-Sensitive-Razor/dp/B01N5NK5DF',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Edgewell 10-K cover (FY2026, period ended Sep 30 2026): incorporated in Missouri; principal executive offices Shelton, Connecticut. Boycotted parent flips the brand (also covers Schick). Other sources: https://www.amazon.eg/-/en/Wilkinson-Sword-Intuition-Womens-Refills/dp/B01MZ8R4J0, https://www.sec.gov/Archives/edgar/data/1096752/000162828026073923/epc-20260930.htm.',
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
    brand: 'Fayroz',
    company: 'Al Ahram Beverages - Heineken (Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.alahrambeverages.com/brands/fayrouz/',
    checkedAt: '2026-12-04',
    note: 'NO. Fayrouz is an Al Ahram Beverages brand (own brand page); Al Ahram Beverages is Heineken-owned (Dutch). Israeli registry search \'Heineken\' read live: candidates do not name Heineken (International Beer Breweries 511704819 is a local brewer name, unproven link; 512211467, 520006289 unrelated). Not boycotted. Other sources: https://www.alahrambeverages.com/home-page/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Temmy\'s',
    company: 'Kellanova (US) via Mass Food Group, acquired 2015',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/kellogg-company-acquires-mass-food-group-egypts-leading-cereal-company-300149679.html',
    checkedAt: '2026-12-04',
    note: 'YES. Temmy\'s is the brand of Mass Food Group, the Cairo cereal maker Kellogg Company bought outright in September 2015 for about 50 million dollars - Kellogg\'s own release names Temmy\'s cereals and NutriFit bars as Mass Food\'s brands and quotes the founding El Bahay family on the sale. Kellogg/Kellanova is boycotted in this file, so the Egyptian-looking cereal is YES. Mass Food\'s own about page still presents the company as the 1996 Egyptian pioneer of extruded cereals and does not mention the sale, which is exactly why the acquisition release matters. No divestment of Mass Food turned up in a search. Egyptian shelves: Temmy\'s Corn Flakes 225g EGP 61.99, 425g EGP 108.99, 850g EGP 204.99, Choco Pillow 400g EGP 154.99, Choco Scoops 300g EGP 92.99 at Carrefour. Other sources: https://buymassry.com/temmys/about-us/, https://www.carrefouregypt.com/mafegy/en/c/FEGY1720000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tic Tac',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Tic Tac is a Ferrero brand; Ferrero is ruled boycotted (Nov 29), so the brand follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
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
    brand: 'Birell',
    company: 'Al Ahram Beverages - Heineken (Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.alahrambeverages.com/brands/birell/',
    checkedAt: '2026-12-04',
    note: 'NO. Birell is an Al Ahram Beverages brand (own brand page); Heineken-owned (Dutch), registry check as above. Not boycotted. Other sources: https://www.alahrambeverages.com/home-page/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Evian',
    company: 'Danone (France)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Evian is Danone\'s water brand and Danone is ruled boycotted (Ahmed, Dec 1) - the brand follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kiri',
    company: 'Bel Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.belfoodservice.com/about-us/bel-at-glance/',
    checkedAt: '2026-12-04',
    note: 'NO. French. Kiri is listed among Bel\'s own brands on the group\'s site, which describes Bel as a French family group with its registered office in Suresnes. Same owner as La Vache Qui Rit, matching the earlier ruling on the Bel licence. French ownership is not a boycott condition; no Israeli operation or boycotted stake found. Kiri 8 triangles is on the Carrefour shelf but the page printed no price, so none is claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maybelline',
    company: 'L\'Oreal SA',
    source: 'https://www.israel.com/companies/520041757',
    tier: 'israeli-registered-subsidiary',
    checkedAt: '2026-12-04',
    note: 'YES. Maybelline is a L\'Oreal brand; boycotted parent (520041757) flips it. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Maybelline-Coverage-Liquid-Foundation-Classic/dp/B074VD4X89.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cerave',
    company: 'L\'Oreal SA',
    source: 'https://www.israel.com/companies/520041757',
    tier: 'israeli-registered-subsidiary',
    checkedAt: '2026-12-04',
    note: 'YES. CeraVe is a L\'Oreal brand; boycotted parent (520041757) flips it. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/CeraVe-Moisturizing-Cream-16-ounce/dp/B07CHPWFXK.',
    tierSource: 'transcript'
  },
  {
    brand: 'Garnier',
    company: 'L\'Oreal SA',
    source: 'https://www.israel.com/companies/520041757',
    tier: 'israeli-registered-subsidiary',
    checkedAt: '2026-12-04',
    note: 'YES. Garnier is a L\'Oreal brand; boycotted parent (520041757) flips it. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Garnier-Moisture-Rescue-Refreshing-Gel-Cream/dp/B00ALB397Y.',
    tierSource: 'transcript'
  },
  {
    brand: 'Danone Oikos',
    company: 'Danone (France)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/',
    checkedAt: '2026-12-01',
    note: 'Oikos is a Danone brand. Danone\'s own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Vache qui rit',
    company: 'Bel Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.belfoodservice.com/about-us/bel-at-glance/',
    checkedAt: '2026-12-04',
    note: 'NO. French. Bel\'s own site lists The Laughing Cow among its brands and describes the Bel Group as a French family group, with its registered office in Suresnes, France. This matches the owner\'s earlier ruling that the Bel licence is not a boycott case. French ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "La Vache Qui Rit Triangle Cheese - 8 Pieces" at EGP 39.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bel',
    company: 'Groupe Bel SA (France, family-owned)',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%83%d9%8a%d8%b1%d9%8a-kiri/',
    checkedAt: '2026-12-03',
    note: 'What the list actually claims: albadeel.org\'s Kiri page boycotts Kiri \'because they are French products and France is among the biggest supporters of the Zionist entity with money and weapons\' — a nationality rationale, not a claim of Israeli operations, subsidiary, or stake by Bel. Tested against Bel\'s own corporate disclosures: its international-presence page lists 51 subsidiaries worldwide with Egypt production and distribution entities and no Israeli entity; no Israeli subsidiary or boycotted-company stake was found anywhere (the Israeli \'Bel\' hits are Bel Fuse electronics, unrelated). Under the standing rules, French nationality alone does not flip a company, so the list\'s basis does not hold. Internal inconsistency corroborating this: the same albadeel page recommends Greenland as an Egyptian alternative, and Greenland is 100% Lactalis (French) since 2019. FLIP Bel to NO, tier not-boycotted-verified. Other sources: https://www.groupe-bel.com/en/our-journey/international-presence/, https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Molto',
    prefixes: ['622301517'],
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/molto/',
    checkedAt: '2026-12-04',
    note: 'Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://ir.edita.com.eg/en/share-corporate-information-overview, https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/.',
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
    brand: 'HoHos',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/hohos/',
    checkedAt: '2026-12-04',
    note: 'Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://ir.edita.com.eg/en/share-corporate-information-overview, https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tiger Tail',
    company: 'Edita Food Industries (Egypt, EGX: EFID)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/tiger-tail/',
    checkedAt: '2026-12-04',
    note: 'NO. Tiger Tail is an Edita brand (edita.com.eg own brand page); Edita is Egyptian, already ruled NO in BX75.',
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
    brand: 'كرانشي',
    company: '',
    tier: 'albadeel-boycott-list',
    source: 'https://albadeel.org/%d9%83%d8%b1%d8%a7%d9%86%d8%b4%d9%8a/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'بونكس Bonux',
    company: 'Procter & Gamble',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-02',
    note: 'Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt\'s official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'اكسترا X.TRA',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/xtra-49516',
    checkedAt: '2026-12-03',
    note: 'BX65-005: Verdict unchanged (YES); evidence upgraded from albadeel\'s German-nationality rationale to official grade: Henkel\'s own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Henkel\'s own X-tra brand page plus Egyptian retail presence; boycotted parent flips the brand. YES.',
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
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
    tierSource: 'transcript'
  },
  {
    brand: 'الفيف ELVIVE',
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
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
    note: 'BX65-004: Verdict unchanged (YES); evidence upgraded from albadeel\'s German-nationality rationale to official grade: Henkel\'s own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'نانا nana',
    company: 'Essity AB (Stockholm, Sweden, listed on Nasdaq Stockholm)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nana-me.com/en-ae/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Refresh of BX104-002, same verdict, checked in full. Nana is Essity\'s feminine-care brand: the Nana site names Essity as its parent (Stockholm, Nasdaq Stockholm). Not the Saudi grocery app Nana or the Egyptian shops and textile firms of that name. Israel check, completed: I read the full text of Essity\'s 2025 annual report (16 MB PDF, about 880 KB of text) and the word Israel does not appear anywhere in it, including the group-company note. That note lists major companies only, so it is not a full legal-entity register, but the whole report names no Israeli entity or operation. Essity\'s regional legal-entity PDFs (Europe) also show none. The Israeli registry search page on israel.com did not return results for Essity (it loads dynamically), so a registry-number check could not be done and is not claimed. Conflict in sources: Boykot Market lists Essity as boycotted for supplying hygiene products into Israel through distribution; masjidalaqsa.com says there is no verified evidence of ties. Selling through a distributor is not a registered subsidiary or own operations under the criteria, so the verdict is NO and the tier is not-boycotted-verified; the community-list claim is recorded here, not used as the verdict. No price claimed.',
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
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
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
    company: 'Victoria\'s Secret & Co (US)',
    tier: 'us-parent-rule',
    source: 'https://albadeel.org/victorias-secret-%d9%81%d9%8a%d9%83%d8%aa%d9%88%d8%b1%d9%8a%d8%a7-%d8%b3%d9%8a%d9%83%d8%b1%d9%8a%d8%aa/',
    checkedAt: '2026-12-01',
    note: 'US company; no Israeli subsidiary checked',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NYX نيكس',
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'kerastase Paris كريستاس باريس',
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
    tierSource: 'transcript'
  },
  {
    brand: 'Giorgio Armani چورچيو أرماني',
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'lancome paris لانكوم باريس',
    company: 'L\'Oreal',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/israel/',
    checkedAt: '2026-12-01',
    note: 'L\'Oreal Israel (loreal.com)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Raffaello رافايلو',
    company: '',
    tier: 'owner-ruling',
    source: 'https://albadeel.org/raffaello-%d8%b1%d8%a7%d9%81%d8%a7%d9%8a%d9%84%d9%88/',
    checkedAt: '2026-12-04',
    note: ' Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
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
    note: 'BX56-006: Mansour Group\'s own page confirms Hayat water, founded by the group in 2000 (Siwa spring). Egyptian Mansour Group. Distinct from Hayat Kimya (Turkey).',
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
    brand: 'Windex',
    company: 'SC Johnson (US - Windex in SC Johnson\'s own brand family)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Windex-Original-Glass-Cleaner-500/dp/B08WJMB52C',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Windex is in SC Johnson\'s own brand family (scjohnson.com, read live); American family company. Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Other sources: https://scjohnson.com/en/our-brands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Glade',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/glade/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified, correcting BX241-006. Retailer: Jumia Egypt, Arabic page. The Glade category page, re-read 4 December 2026 with the Arabic currency pattern, lists items from 102 to 113 Egyptian pounds. Buyable in Egypt. My earlier "listing only" was a scan bug, not a missing price.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pledge',
    company: 'S. C. Johnson & Son (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.jumia.com.eg/pledge/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Jumia Egypt. The Pledge category page, read live 4 December 2026, lists items at EGP 187, 239 and 300. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scrubbing Bubbles',
    company: 'SC Johnson & Son (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513650507',
    checkedAt: '2026-12-01',
    note: 'S.C. Johnson Israel Ltd, Kiryat Ono, registered 2005 [sale in Egypt unverified]',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ziploc',
    company: 'SC Johnson (US - Ziploc in SC Johnson\'s own brand family)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Ziploc-Sandwich-Freshness-Technology-Easier/dp/B07RFZZNSX',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Ziploc is in SC Johnson\'s own brand family (scjohnson.com, read live); American family company. Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Other sources: https://scjohnson.com/en/our-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Veet',
    company: 'Reckitt plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Beauty-VEET/s?rh=n%3A18017988031%2Cp_89%3AVEET',
    checkedAt: '2026-12-04',
    note: 'YES via Reckitt Benckiser (Near East) Ltd (reg. 512790908, active, Hod HaSharon, inc. 1999 - read live today; established BX37). Boycotted parent flips the brand. Other sources: https://www.amazon.eg/-/en/Veet-hair-removal-cream-sensitive/dp/B01L8WL20U, https://www.israel.com/companies/512790908.',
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
    brand: 'Domestos',
    company: 'Unilever',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/Unilever_Israel',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Lysol',
    company: 'Reckitt',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/israel/',
    checkedAt: '2026-12-01',
    tierSource: 'transcript'
  },
  {
    brand: 'Air Wick',
    company: 'Reckitt Benckiser Group plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/offices/egypt/',
    checkedAt: '2026-12-02',
    note: 'Registered Israeli subsidiary Reckitt Benckiser (Near East) Ltd (see BX37). Other sources: https://www.elghazawy.com/en/product/168935/Air-Wick-Air-Freshener-Freshmatic-Gadget-and-Paradise-Retreat-250ml, https://www.reckitt.com/offices/israel/, https://www.israel.com/companies/512790908.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yopolis',
    company: 'Yopolis (GREKO)',
    tier: 'brand-identity',
    source: 'https://yopolis.co/pages/about',
    checkedAt: '2026-11-26',
    identityNoteAr: 'موقع العلامة يصفها بأنها علامة ألبان مصرية من إنشاء GREKO.',
    identityNoteEn: 'The brand site describes Yopolis as an Egyptian dairy brand created by GREKO.',
    tierSource: 'transcript'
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
    brand: '7Days',
    company: 'Mondelez International (US) via Chipita Global S.A.',
    tier: 'us-parent-rule',
    source: 'https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/',
    checkedAt: '2026-12-04',
    note: 'YES. 7 Days is Chipita\'s croissant brand, and Mondelez International completed its acquisition of Chipita Global on 3 January 2022 per Mondelez\'s own investor release, so the brand sits with a boycotted parent. Sold in Egypt: not on the Carrefour or Jumia shelves I checked, but an Egyptian grocery site lists 7 Days croissant vanilla at EGP 79.50, and it also reaches Egypt through import listings, so availability is real but thin - the note is the honest picture rather than a shelf claim. Other sources: https://www.confectioneryproduction.com/news/38162/mondelez-completes-deal-for-greek-snacks-business-chipita-global/, https://tamwenatelzekrayat.com/products/7-days-croussant-vanilla.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cheez-It',
    company: 'Mars (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova',
    checkedAt: '2026-12-01',
    note: 'Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra\'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Special K',
    company: 'Mars (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova',
    checkedAt: '2026-12-01',
    note: 'Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra\'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pop-Tarts',
    company: 'Mars (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova',
    checkedAt: '2026-12-01',
    note: 'Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra\'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jacob\'s',
    company: 'pladis / Yildiz Holding (Turkey)',
    tier: 'brand-identity',
    source: 'https://www.pladisglobal.com/about-us',
    checkedAt: '2026-12-01',
    note: 'No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kleenex',
    company: 'Kimberly-Clark (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Kleenex-Extra-Large-Tissues-White/dp/B07JGLQKQN',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. The Kleenex Extra Large tissues page on amazon.eg, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tupperware',
    company: 'Tupperware Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tupperware-Ultimate-Silicone-4-Bag-Storage/dp/B0D2MTRX21',
    checkedAt: '2026-12-04',
    note: 'YES. Tupperware is an American company - US-nationality rule. Israeli registry search read live: collisions only (Target Home Houseware 515344026, Soltam-Radad 515360188). Retails on amazon.eg. Other sources: https://www.israel.com/companies/515344026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zeina',
    company: 'Zeina Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://zeinagroup.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Zeina Group makes kitchen rolls, toilet paper and facial tissues and describes itself as an Egyptian and North African market leader in the tissue trade press. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Zeina Ultra Toilet Rolls - 4-ply - 6 Rolls" at EGP 94.99 (was EGP 110.99), read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sharp',
    company: 'Sharp Corporation (Foxconn/Hon Hai) (Japanese/Taiwanese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/sharp',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese/Taiwanese-owned (Sharp Corporation (Foxconn/Hon Hai)). Israeli companies registry searched and every candidate entity read live: no Sharp Corporation (Foxconn/Hon Hai) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fresh Electric',
    company: 'Fresh Electric for Home Appliances (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://fresh.com.eg/ar/about',
    checkedAt: '2026-12-04',
    note: 'NO. Fresh is an Egyptian appliance manufacturer and exporter (cookers, TVs, small appliances) selling under its own name in Egypt - Egyptian-owned rule. Other sources: https://fresh.com.eg/en.',
    tierSource: 'transcript'
  },
  {
    brand: 'DeFacto',
    company: 'DeFacto (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://kurumsal.defacto.com/hakkimizda/',
    checkedAt: '2026-12-04',
    note: 'NO. DeFacto is Turkish (kurumsal.defacto.com). Israeli registry search \'Defacto\' read live: candidates are name-collisions (De-Facto Ltd 514113406, De Facto Priority 515791622, Deocto 516472388). Official Egypt site lists Cairo stores. Other sources: https://www.defacto.com.eg/en-eg/stores/cairo-citystars-mall-402.',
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
    brand: 'Rashidi El-Mizan',
    company: 'Olayan Group (Saudi) via acquisition from Qalaa\'s Gozour (2015)',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2022/12/11/el-rashidi-el-mizan-to-embark-on-usd-150-mn-expansion-next-year/',
    checkedAt: '2026-12-02',
    note: 'Ahmed\'s ruling Dec 2 2026 16:00 (via main): NOT boycotted. Owner\'s partnership/JV with a boycotted company (Olayan\'s Coca-Cola bottling JV) does not make the owner or brands boycotted; only the company\'s own Israeli operations/subsidiary or a direct stake counts. Other sources: https://dailynewsegypt.com/2015/11/10/qalaa-seals-sale-and-purchase-of-rashidi-el-mizan/, https://qalaaholdings.com/media/Qalaa%20Holding/Files/28122020163108-qh-ar15.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lacnor',
    company: 'Lacnor / National Food Products Company (UAE, Sharjah)',
    tier: 'brand-identity',
    source: 'https://www.lacnor.com/en/about',
    checkedAt: '2026-12-04',
    note: 'NO. Lacnor is a UAE dairy and juice producer based in Sharjah - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Loginor 515855062, Aynor 516088176, Galnor Medical 512075284.',
    tierSource: 'transcript'
  },
  {
    brand: 'Durex',
    company: 'Reckitt Benckiser (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/condoms/durex-condoms-performa-intense-10p/p/447131',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Durex Performa page on Carrefour Egypt, re-read 4 December 2026, shows neither a price nor an out-of-stock marker, so the page is not enough either way. Listing only until a priced page is found.',
    tierSource: 'transcript'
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
    brand: 'Fox',
    company: 'Fox-Wizel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512157603',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Fox - Wizel Ltd (512157603, Kiryat Sde HaTeufa), an active public company. Not Fox Corporation.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Aseel',
    company: 'IFFCO (UAE, Allana family group), IFFCO Egypt operations',
    tier: 'egypt-local-verified',
    source: 'https://iffco.com/international-operations/egypt/',
    checkedAt: '2026-12-03',
    note: 'IFFCO\'s own site documents its Egypt operations and its brand portfolio (Aseel among them). UAE family-owned group, not American/Israeli, no Israeli operations found. NO. (aseeleg.com is an unrelated honey brand.) Other sources: https://iffco.com/ar/brands/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sunbula Pasta',
    company: 'El Sonbola for Trade / Ihab Mostafa Abdel Aaty & Partners (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.madeinegyptgate.com/factories/%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9-%D8%A7%D9%84%D8%B3%D9%86%D8%A8%D9%84%D8%A9/',
    checkedAt: '2026-12-03',
    note: 'Egyptian export-portal listing names the owning partnership; Made in Egypt platform lists the Sunbula pasta factory. Egyptian-owned, NO. Distinct from the Saudi Sunbulah Group (also non-boycotted) — keep the two separate in the reference. Other sources: https://www.madeinegyptgate.com/factories/%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9-%D8%A7%D9%84%D8%B3%D9%86%D8%A8%D9%84%D8%A9/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dabur',
    company: 'Dabur India Ltd (Indian, Burman family)',
    tier: 'not-boycotted-verified',
    source: 'https://www.zawya.com/en/projects/industry/dabur-egypt-plans-to-open-first-phase-of-new-50000-sqm-factory-in-q1-2023-436159',
    checkedAt: '2026-12-03',
    note: 'Indian FMCG company with its own Egyptian factory (Zawya project report + Daily News Egypt + Al Mal). Not American/Israeli, no Israeli operations found. NO. Other sources: https://dailynewsegypt.com/2016/08/29/dabur-egypt-achieves-25-sales-increase-q1-2016/, https://almalnews.com/1350599/%C2%AB%D8%AF%D8%A7%D8%A8%D8%B1-%D9%85%D8%B5%D8%B1%C2%BB-%D8%A5%D9%86%D9%87%D8%A7%D8%A1-%D8%A7%D9%84%D9%85%D8%B1%D8%AD%D9%84%D8%A9-%D8%A7%D9%84%D8%A3%D9%88%D9%84%D9%89-%D9%85%D9%86-%D8%A7%D9%84%D8%AA%D9%88%D8%B3%D8%B9%D8%A7%D8%AA/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Himalaya',
    company: 'Himalaya Wellness Company (India - founded 1930, per its own story page)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Facial-Skin-Care-Products-Himalaya/s?rh=n%3A21826077031%2Cp_89%3AHimalaya',
    checkedAt: '2026-12-04',
    note: 'NO. Indian-owned: Himalaya\'s own story page (read live) - founded 1930 by Mr. M. Manal, Indian wellness company (Bangalore). Indian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://himalayawellness.in/pages/our-story.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sanita',
    company: 'Sanita for Consumer Products (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://sanita-egypt.com/ar/',
    checkedAt: '2026-12-03',
    note: 'Own Egyptian site plus Made in Egypt platform factory listing. Egyptian-owned, NO. Other sources: https://www.madeinegyptgate.com/factories/%D8%B4%D8%B1%D9%83%D8%A9-%D8%B3%D8%A7%D9%86%D9%8A%D8%AA%D8%A7-%D9%84%D9%84%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA-%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D9%87%D9%84%D8%A7%D9%83%D9%8A%D8%A9/.',
    tierSource: 'transcript'
  },
  {
    brand: 'St. Ives',
    company: 'Unilever (MEA rights) / Yellow Wood Partners (NA-EU)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.noon.com/egypt-en/st_ives/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: noon Egypt. The St. Ives brand page, read live 4 December 2026, lists items at EGP 227.95 and EGP 260. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wadi Food',
    company: 'Wadi Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.wadi-food.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Wadi Food\'s own site describes it as a major Egyptian table-olives processor and exporter, and it sits under the Egyptian Wadi Group agribusiness. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. On the Carrefour sauces shelf (Healthy Ketchup 320g) but the product page prints no price, so this row claims no price. Other sources: https://www.wadigroup.com/corporate/about, https://www.carrefouregypt.com/mafegy/en/ketchup/wadi-food-healthy-ketchup-320gm/p/594861.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Isis Organic',
    company: 'Isis Company, SEKEM Group (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://sekem.com/en/economy/sekem-companies/',
    checkedAt: '2026-12-03',
    note: 'SEKEM\'s own site lists Isis among its companies; Isis Organic\'s own site confirms the Egyptian organic brand. NO. Other sources: https://www.isisorganic.com/, https://sekem.com/ar/%d8%b4%d8%b1%d9%83%d8%a9-%d8%a5%d9%8a%d8%b2%d9%8a%d8%b3-%d8%a7%d9%84%d8%aa%d8%a7%d8%a8%d8%b9%d8%a9-%d9%84%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%b3%d9%8a%d9%83%d9%85-%d8%b7%d8%b1%d9%81-%d9%84/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Covertina',
    company: 'Covertina Company (Egyptian, since 1963)',
    tier: 'egypt-local-verified',
    source: 'https://www.covertina.com/aboutus',
    checkedAt: '2026-12-03',
    note: 'Egyptian chocolate maker since 1963 (own about page, Wikipedia, Rosa El Youssef profile). NO. Other sources: https://ar.wikipedia.org/wiki/%D9%83%D9%88%D9%81%D8%B1%D8%AA%D9%8A%D9%86%D8%A7_(%D8%B4%D8%B1%D9%83%D8%A9), https://rosaelyoussef.com/1166356.',
    tierSource: 'transcript'
  },
  {
    brand: 'Greenland',
    company: 'Greenland (100% Lactalis-Halawa since 2019; Groupe Lactalis, France)',
    tier: 'not-boycotted-verified',
    source: 'https://enterpriseam.com/egypt/2019/01/23/lactalis-halawa-acquires-100-of-egyptian-cheesemaker-greenland/',
    checkedAt: '2026-12-03',
    note: 'Lactalis (French) owns Greenland outright (Enterprise + just-food, 2019). Lactalis has no Israeli subsidiary; its only Israel link found is kosher export shipments (import-grade, ruled not boycotted). NO. Current-ownership check done per the new standard. Other sources: https://www.just-food.com/news/lactalis-builds-emerging-market-presence-with-acquisitions-in-india-egypt/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Montana',
    company: 'The United Company for Food Industry (Egypt, family-owned since 1985)',
    tier: 'egypt-local-verified',
    source: 'https://www.montanaeg.com/en/about',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Montana is the brand of The United Company for Food Industry, a family-owned Egyptian frozen vegetable and fruit maker working since 1985, per its own site. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Montana Frozen Spinach - 400 gram" at EGP 17.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'El Gawhara',
    company: 'El Gawhara for Food Industries (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B9%D8%A7%D8%AF%D9%84-%D8%B3%D9%84%D8%A7%D9%85%D8%A9-%D8%AE%D9%84%D8%A7%D9%84-%D9%86%D8%AF%D9%88%D8%A9-food-today-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9-%D8%AA%D9%86%D8%AA%D8%AC-6-%D8%A3%D8%B7%D9%86%D8%A7%D9%86-%D8%B4%D9%8A%D8%A8%D8%B3-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D8%A7%D8%B9%D8%A9-20573',
    checkedAt: '2026-12-03',
    note: 'Egyptian export-portal company listing plus Food Today coverage of El Gawhara\'s chips production. Egyptian-owned, NO. Other sources: https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B9%D8%A7%D8%AF%D9%84-%D8%B3%D9%84%D8%A7%D9%85%D8%A9-%D8%AE%D9%84%D8%A7%D9%84-%D9%86%D8%AF%D9%88%D8%A9-food-today-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9-%D8%AA%D9%86%D8%AA%D8%AC-6-%D8%A3%D8%B7%D9%86%D8%A7%D9%86-%D8%B4%D9%8A%D8%A8%D8%B3-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D8%A7%D8%B9%D8%A9-20573.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shaheen Coffee',
    company: 'Shaheen Coffee (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://shaheencoffee.com/ar/pages/about',
    checkedAt: '2026-12-03',
    note: 'Egyptian coffee roaster/retailer (own about and branch pages). Egyptian-owned, NO. Other sources: https://shaheencoffee.com/ar/pages/store-locations.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Abdel Maboud',
    company: 'Abdelmaboud Elmalek Elsaleh Coffee (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://www.abdelmaboud.com/',
    checkedAt: '2026-12-03',
    note: 'BX63-004: Historic Cairo coffee brand (80+ years) with its own store (abdelmaboud.com; Al-Yemeni Cafe Abdelmaboud). Egyptian-owned, NO. Historic Cairo coffee brand with its own sites (abdelmaboud.com; Al-Yemeni Cafe Abdelmaboud). Egyptian-owned, NO. Other sources: https://yemenicafe.com/en.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gliss',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Gliss-Schwarzkopf-Ultimate-Damaged-Shampoo/dp/B00QCAV9QG',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. The Gliss Ultimate Repair shampoo page on amazon.eg, read live 4 December 2026, carries neither a price nor an availability marker, so it is not enough either way. Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pattex',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Pattex-901274-super-glue-gel/dp/B08DD4D1BX',
    checkedAt: '2026-12-03',
    note: 'Boycotted parent: Henkel Soad Ltd. (Netanya, Israel, reg. 510494321) is a wholly-owned (100.00%) subsidiary in Henkel\'s official 2025 information-on-shares. Israeli-subsidiary rule gives YES. Other sources: https://www.amazon.eg/-/en/Pattex-Super-Glue-3-grams/dp/B09KCFHH3T, https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf, https://www.israel.com/companies/510494321.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Loctite',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/LOCTITE-401-Universal-Cyanoacrylate-Materials/dp/B00Y8DOMFY',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Loctite 401 page, read live 4 December 2026, shows EGP 1,035.50 and EGP 1,055.07. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Labello',
    company: 'Beiersdorf (Germany) - Israeli company Alpa-BDF 515865194',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/02008',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified to the new standard. The Carrefour Egypt lip-care listing, read live 4 December 2026, shows Labello items at EGP 105.99 and EGP 127.99. Buyable in Egypt. Registry record for Alpa-BDF Ltd, 515865194, read live. Other sources: https://www.israel.com/companies/515865194.',
    tierSource: 'transcript'
  },
  {
    brand: 'Familia',
    company: 'Hayat Kimya (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.familia.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Familia\'s own Egyptian site (familia.com.eg) states it is a Hayat Kimya (Turkish) brand, made in Hayat Kimya plants including its Egyptian factory since 2017. Turkish-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Luna',
    company: 'Luna Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://luna.com.eg/pages/about-luna',
    checkedAt: '2026-12-04',
    note: 'NO. Luna PAC is part of Luna Group, founded 1966, factory in 6th of October City - Egyptian (own about page, luna.com.eg). Egyptian-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bobana',
    company: 'Egyptian-owned (Bobana)',
    tier: 'egypt-local-verified',
    source: 'https://bobana-eg.com/pages/about',
    checkedAt: '2026-12-04',
    note: 'NO. Own site (bobana-eg.com/about) describes Bobana as an Egyptian skincare/haircare brand. Egyptian-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Areej',
    company: 'Areej Aromatherapy (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://areejaromatherapy.com/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Areej Aromatherapy is an Egyptian natural skincare brand (own site + buymassry, an Egyptian-made marketplace). Egyptian-owned = NO. Other sources: https://buymassry.com/areej-aromatherapy/about-us/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rabea tea',
    company: 'AMS Baeshen & Co. (Saudi); distributed in Egypt by Tiba (Juhayna) and Raya FMCG for HoReCa',
    tier: 'egypt-local-verified',
    source: 'https://www.juhayna.com/media-center/rabea-tea-joins-the-family-of-tiba-company-for-trade-and-distribution/',
    checkedAt: '2026-12-02',
    note: 'Saudi family brand. Distribution only by Egyptian firms. No Israeli or boycotted-parent link found. Other sources: https://rayafmcg.com/raya-fmcg-partners-with-ams-baeshen-company-for-al-rabea-tea-distribution-in-egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mimix',
    company: 'Edita Food Industries (Egypt), controlled by Berzi family via Quantum Investment BV (48.75%), Kingsway Fund, free float',
    tier: 'egypt-local-verified',
    source: 'https://ir.edita.com.eg/en/share-corporate-information-overview',
    checkedAt: '2026-12-02',
    note: 'IFC page names Hani Berzi family vehicle Quantum as controller. Chipita (acquired by Mondelez Jan 2022) is no longer in the current holder table; earlier anchor stake not in current filings. Other sources: https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://disclosures.ifc.org/project-detail/SII/52787/edita-iraq.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'General',
    company: 'Henkel AG & Co. KGaA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.takeoff-egypt.com/employers/henkel',
    checkedAt: '2026-12-02',
    note: 'Henkel\'s 2025 list of shares shows Henkel Soad Ltd., Natanya, Israel, 100% owned (page \'Israel\' entry). Other sources: https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fa',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.henkel.de/marken-und-unternehmensbereiche/fa-42150',
    checkedAt: '2026-12-04',
    note: 'YES. Fa is a Henkel personal-care brand (soaps, deodorants, shower gels); Henkel parent already YES, brand follows. Other sources: https://en.wikipedia.org/wiki/Fa_(brand).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Perwoll',
    company: 'Henkel AG & Co. KGaA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://cosmestry.com/henkel-egypt-investment-export-hub/',
    checkedAt: '2026-12-02',
    note: 'Henkel\'s 2025 list of shares shows Henkel Soad Ltd., Natanya, Israel, 100% owned (page \'Israel\' entry). Other sources: https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Eucerin',
    company: 'Beiersdorf (Germany) - Israeli company Alpa-BDF 515865194',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.noon.com/egypt-en/eucerin/',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified to the new standard. The Eucerin brand page on noon Egypt, read live 4 December 2026, lists items with live prices in Egyptian pounds from EGP 456.90 to EGP 719.11. Buyable in Egypt. Registry record for the Israeli company Alpa-BDF Ltd, 515865194, read live. Other sources: https://www.israel.com/companies/515865194.',
    tierSource: 'transcript'
  },
  {
    brand: 'Hansaplast',
    company: 'Beiersdorf AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.beiersdorf.com/about-us/locations/global-presence',
    checkedAt: '2026-12-02',
    note: 'Beiersdorf\'s own site lists Israel entity Alpa-BDF Ltd.; its annual report names Alpa-BDF among consolidated entities with non-controlling interests (60% held by Beiersdorf per third-party audit https://openintel.uk/beiersdorf/). Israeli operations rule gives YES. Other sources: https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html, https://www.sweetcare.com/eg/b/hansaplast.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oréal Paris',
    company: 'L\'Oreal SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-04',
    note: 'YES. L\'Oreal Paris is the group\'s flagship brand; L\'Oreal has a registered Israeli subsidiary (520041757) - boycotted parent flips the brand. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/LOreal-Paris-Sulfate-Moisture-Shampoo/dp/B07DFRLC4H.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vichy',
    company: 'L Oreal (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy.eg/en/',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. The existing source is the brand own Egyptian site, which carries no price, and no Carrefour Egypt or noon Egypt product page for Vichy turned up in search on 4 December 2026. Needs a retailer page before any shelf claim.',
    tierSource: 'transcript'
  },
  {
    brand: 'NYX Professional Makeup',
    company: 'L\'Oréal S.A. (acquired 2014)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-finance.com/eng/news-release/loreal-signs-agreement-acquire-nyx-cosmetics',
    checkedAt: '2026-12-02',
    note: 'L\'Oréal Israel Ltd, registered Israeli company (see BX39). Other sources: https://tdawi.com/en_eg/brand/nyx-professional-makeup, https://www.israel.com/companies/520041757.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kérastase',
    company: 'L\'Oreal SA (France) - Kerastase is in L\'Oreal\'s Professional Products Division',
    tier: 'owner-ruling',
    source: 'https://www.loreal.com/en/professional-products-division/kerastase/',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Upgrades BX239-005 Kerastase, which was YES with availability unverified - the availability half is now filled. L\'Oreal\'s own brand page for Kerastase (read live today); parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Kerastase storefront lists \'Discipline Masque Oleo-Relax 200ml\' at EGP 2,492.00 and \'Genesis Bain Hydra-Fortifiant 250ml\' at EGP 2,075.00 (read live today). Other sources: https://www.jumia.com.eg/kerastase/. Price read on https://www.jumia.com.eg/kerastase/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lancôme',
    company: 'L Oreal (France)',
    tier: 'owner-ruling',
    source: 'https://www.mallofegypt.com/en/stores/lancme',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Source is a Mall of Egypt store listing with no price; noon Egypt returns Lancome perfumes but the product titles do not name the brand, so I did not treat them as verified. Needs a retailer page with the brand named and a price. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Yves Saint Laurent Beauty',
    company: 'L Oreal (France)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.faces.eg/en/brands/ysl',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Source is the Faces Egypt brand page, which carries no price; noon Egypt returns YSL perfumes but the titles do not name the brand, so not treated as verified. Needs a priced retailer page.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Arosa tea',
    company: 'Badawy Group for Food Industries (Egyptian Badawy family; also Hawaa pasta)',
    tier: 'not-boycotted-verified',
    source: 'https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B2%D9%8A%D8%A7%D8%AF%D8%A9-%D9%85%D8%B1%D8%AA%D9%82%D8%A8%D8%A9-%D9%81%D9%8A-%D8%A3%D8%B3%D8%B9%D8%A7%D8%B1-%D8%B4%D8%A7%D9%8A-%D8%A7%D9%84%D8%B9%D8%B1%D9%88%D8%B3%D8%A9-%D8%A7%D9%84%D9%83%D9%8A%D9%84%D9%88-%D9%8A%D8%B5%D9%84-%D9%84200-%D8%AC%D9%86%D9%8A%D9%87-34751',
    checkedAt: '2026-12-02',
    note: 'Food Today names Badawy Group as owner of the El Arosa brand and Hawaa pasta; the Badawy family firm is Egyptian. No foreign holder found. Other sources: https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B2%D9%8A%D8%A7%D8%AF%D8%A9-%D9%85%D8%B1%D8%AA%D9%82%D8%A8%D8%A9-%D9%81%D9%8A-%D8%A3%D8%B3%D8%B9%D8%A7%D8%B1-%D8%B4%D8%A7%D9%8A-%D8%A7%D9%84%D8%B9%D8%B1%D9%88%D8%B3%D8%A9-%D8%A7%D9%84%D9%83%D9%8A%D9%84%D9%88-%D9%8A%D8%B5%D9%84-%D9%84200-%D8%AC%D9%86%D9%8A%D9%87-34751.',
    tierSource: 'transcript'
  },
  {
    brand: 'Panadol',
    company: 'Haleon plc (UK) - registered Israeli subsidiary Haleon CH Israel Ltd (515690758)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dawaagate.com/medicine/panadol-advance-500-mg-24-fctabs',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Panadol is in Haleon\'s own brand portfolio (haleon.com, read live); Haleon has a registered Israeli subsidiary, Haleon CH Israel Ltd (registry 515690758, read live). Registered Israeli subsidiary = boycotted under the criteria. Egyptian retail confirmed (dawaagate.com, Egyptian pharmacy aggregator). Other sources: https://www.israel.com/companies/515690758, https://www.haleon.com/our-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bepanthen',
    company: 'Bayer (Germany) - Israeli subsidiary Bayer Israel 514081256',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bepanthen.eg/en/imprint.php',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Source is the brand own Egyptian site, no price. noon Egypt returns Bepanthen-style skin creams whose titles do not name the brand, so not treated as verified. Needs a priced retailer page.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Barbican',
    company: 'Rani Refreshments (Aujan Group, Saudi Arabia, joint venture with The Coca-Cola Company)',
    tier: 'us-parent-rule',
    source: 'https://aujan.com/our-companies/fmgc/rani-refreshments-2/',
    checkedAt: '2026-12-04',
    note: 'YES. Substantive stake in the brand owner. Aujan\'s own page says Rani Refreshments is the trademark owner of Rani and Barbican, and that Rani Refreshments and the bottler were set up in 2012 as a partnership between The Coca-Cola Company and Aujan. Coca-Cola\'s own 2012 release says it acquired 50 percent of the Aujan entity that holds the rights to Aujan-owned brands, and 49 percent of the bottling operations. Aujan\'s 2015 release calls Rani Refreshments a US$1 billion joint venture with Coca-Cola. A 50 percent stake in the brand owner is substantive, not a passive holding, so the brand flips under the owner\'s criteria. Carrefour Egypt lists it on the shelf; the price was not read live today, so none is claimed here.',
    tierSource: 'transcript'
  },
  {
    brand: 'Vimto',
    company: 'Aujan Coca-Cola Beverages (Vimto brand, Nichols licence)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/cordial-drinks/vimto-syrup-650m/p/168832',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Vimto syrup 650 ml product page, read live 4 December 2026, shows EGP 133. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bonux',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Bonux-Automatic-Powder-Detergent-Kilogram/dp/B0BHC1K1ZY',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (P&G, established with the live Israel Companies Registry entry in BX67; Bonux is a P&G brand) flips the brand. Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MAC Cosmetics',
    company: 'The Estee Lauder Companies Inc.',
    tier: 'albadeel-boycott-list',
    source: 'https://www.esteelauder.co.il/corp_info',
    checkedAt: '2026-12-03',
    note: 'Estee Lauder basis as BX51-006. MAC has physical stores in Egypt (Mall of Egypt store directory). Other sources: https://www.mallofegypt.com/en/stores/mac.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Baraka water',
    company: 'Baraka Mineral Water Co. (Egyptian)',
    tier: 'egypt-local-verified',
    source: 'https://yellowpages.com.eg/en/profile/baraka-mineral-water/164919',
    checkedAt: '2026-12-03',
    note: 'Egyptian bottled-water company (Yellow Pages Egypt; on the Health Ministry licensed list; Carrefour Egypt SKU). NO. Other sources: https://www.carrefouregypt.com/mafegy/ar/still-water/baraka-natural-water-600m/p/205635, https://dailynewsegypt.com/2013/05/15/health-minister-lists-18-licensed-bottled-water-companies/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'PICO juice',
    company: 'PICO Modern Agriculture Company (Egyptian group)',
    tier: 'egypt-local-verified',
    source: 'https://www.picoagriculture.com/about/whoAreWe',
    checkedAt: '2026-12-03',
    note: 'Egyptian agricultural group (own site + Egyptian Economy group profile). NO. Other sources: https://egyptianeconomy.com/groups/pico-modern-agriculture/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hayat water',
    company: 'Mansour Holding Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://merfaq.com/%D9%85%D9%86-%D9%8A%D9%85%D9%84%D9%83-%D9%85%D9%8A%D8%A7%D9%87%D9%86%D8%A7%D8%9F-%D8%AE%D8%B1%D9%8A%D8%B7%D8%A9-%D8%B4%D8%B1%D9%83%D8%A7%D8%AA-%D8%AA%D8%B9%D8%A8%D8%A6%D8%A9-%D8%A7%D9%84%D9%85%D9%8A/',
    checkedAt: '2026-12-04',
    note: 'NO. Hayat mineral water is owned by Mansour Holding Group, one of Egypt\'s largest private conglomerates (merfaq bottling-ownership map + Mansour Group LinkedIn). Egyptian-owned = NO. Other sources: https://linkedin.com/company/mansour-group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Johnson\'s Baby',
    company: 'Kenvue (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.carrefouregypt.com/mafegy/en/baby-sahmpoo-conditioners/j-j-baby-bath-500-ml/p/626666',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: Carrefour Egypt. Johnson\'s Baby bath 500 ml product page, read live 4 December 2026, shows EGP 181. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Labanita',
    company: 'Mansour Manufacturing & Distribution Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Labanita is on the brand list of the Mansour Manufacturing & Distribution Group, the Egyptian industrial and distribution group, and it makes yoghurt and dairy for the Egyptian market. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Labanita Natural Yogurt - 105 gram - 6 Count" at EGP 46.99 (was EGP 54.50), read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Watania Poultry',
    company: 'Watania Poultry Co. (Egyptian, EGX-tracked)',
    tier: 'egypt-local-verified',
    source: 'https://www.alamalbusiness.com/%D8%AE%D8%A7%D8%B5-%D9%87%D9%8A%D8%B1%D9%85%D8%B3-%D8%AA%D9%8F%D8%AF%D9%8A%D8%B1-%D8%B7%D8%B1%D8%AD-%D8%A7%D9%84%D9%88%D8%B7%D9%86%D9%8A%D8%A9-%D9%84%D9%84%D8%AF%D9%88%D8%A7%D8%AC/',
    checkedAt: '2026-12-03',
    note: 'Egyptian poultry company covered by Al Mal/Alam Al Business on its EGX IPO and market share. Egyptian, NO. Distinct from Saudi Arabia\'s Al Watania Poultry (alwatania.sa) — do not merge the records. Other sources: https://almalnews.com/348913/%D8%AF%D9%88%D8%A7%D8%AC%D9%86-%D8%A7%D9%84%D9%88%D8%B7%D9%86%D9%8A%D8%A9-%D8%A7%D9%84%D8%AD%D8%B5%D8%A9-%D8%A7%D9%84%D8%B3%D9%88%D9%82%D9%8A%D8%A9-%D9%84%D9%84%D8%B4%D8%B1%D9%83%D8%A9-%D8%AA%D8%A8%D9%84%D8%BA-45/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'X-tra detergent',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.henkel.com/our-businesses/xtra-49516',
    checkedAt: '2026-12-03',
    note: '(verdict unchanged: YES). Evidence replaced with official-grade sources: Henkel\'s own 2025 information-on-shares lists \'Henkel Soad Ltd., Natanya, Israel, 100.00%\' - a wholly-owned registered Israeli subsidiary - plus the israel.com registry page (510494321). Supersedes the albadeel.org German-nationality rationale, which was the right verdict on a weak basis. Boycotted parent flips the brand. Other sources: https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf, https://www.israel.com/companies/510494321.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kimberly-Clark',
    company: 'Kimberly-Clark Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510390321',
    checkedAt: '2026-12-03',
    note: 'Kimberly-Clark Israel Ltd (reg. 510390321, active, incorporated 1963) and Kimberly Clark Israel Marketing Ltd (reg. 510953904, active, 1982) are registered Israeli companies; kimberly-clark.com\'s own brands page lists HUGGIES, Kleenex and Kotex. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Other sources: https://www.israel.com/companies/510953904, https://www.kimberly-clark.com/en-us/brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kotex',
    company: 'Kimberly-Clark (USA)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Kotex-Maxi-Pads-Super-Wings/dp/B077G76VGH',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. The Kotex Maxi Super Wings page on amazon.eg, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Philips personal care',
    company: 'Philips (Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Philips-Electric-S1151-00-Warranty/dp/B0CQCL4SK5',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Philips Series 1000 shaver S1151 page, read live 4 December 2026, shows EGP 1,583.34. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Philips Avent',
    company: 'Philips (Netherlands)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Philips-AVENT-Natural-Response-Bottle/dp/B0BWFMQMV8',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Philips Avent Natural Response bottle page, read live 4 December 2026, shows EGP 1,375.40. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Syoss',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Syoss-Shampoo-Keratin-Hair-Perfection/dp/B01KM94J6Y',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. The Syoss Keratin shampoo page on amazon.eg, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Taft',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/TAFT-Power-Cashmere-150ml-Piece/dp/B07NJP1WWY',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Taft Power Cashmere 150 ml page, read live 4 December 2026, shows EGP 1,011.75 and EGP 1,021.25. Buyable in Egypt.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mars bar',
    company: 'Mars, Incorporated (US, private)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512478041',
    checkedAt: '2026-12-04',
    note: 'CORRECTS the registry number cited in the original patch: it wrongly listed israel.com/companies/513432419, which is \'Mars Pacific International Trade Ltd\' (Nof HaGalil, 2003) - not linkable to Mars, Inc. Verified live today: the Mars confectionery entity is Mars Wrigley Israel Ltd, reg. 512478041, active, Ra\'anana, incorporated 1997. Mars Wrigley Israel Ltd is Mars\'s registered Israeli confectionery subsidiary; mars.com\'s brands page lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Other sources: https://www.mars.com/about/brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Galaxy chocolate',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/chocolates/galaxy-milk-chocolate-56g/p/485403',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds a Carrefour Egypt price to BX67-005: \'Galaxy Smooth Milk Chocolate 56g\' at EGP 43.45, marked down from EGP 66.25 (read live today). Parent basis unchanged - Mars Wrigley Israel Ltd, 512478041 (read live today).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Braun shavers',
    company: 'Procter & Gamble Co. (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513109249',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Evidence replaced with registry-grade: Procter & Gamble Israel M.D.O. Ltd (reg. 513109249, active) per israel.com (established in BX50); us.pg.com/brands lists the brand. Israeli-subsidiary rule gives YES; boycotted parent flips the brand. Supersedes the albadeel.org listing as the row\'s basis. If no matching reference row exists, skip. SCOPE LIMIT: Braun shavers, trimmers and epilators are P&G (us.pg.com/brands). Braun-branded KITCHEN appliances (blenders, coffee makers, irons) are made by De\'Longhi under license - a separate Italian company; NOT covered by this row. Do not extend the YES to Braun kitchen appliances without a separate De\'Longhi ruling. Other sources: https://us.pg.com/brands/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Royal Canin',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dry-Cat-Food-Royal-Canin/s?rh=n%3A21860344031%2Cp_89%3ARoyal%2BCanin',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Royal Canin category page, read live 4 December 2026, lists dry cat food at EGP 1,538 and EGP 1,748. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Whiskas',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Whiskas-Food-Adult-Cats-Chicken/dp/B007PWERSC',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The Whiskas adult cat food page, read live 4 December 2026, shows EGP 102.32 with smaller pack sizes from EGP 16.64. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pedigree',
    company: 'Mars (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/PEDIGREE-DENTASTIX-Dental-Treats-Flavor/dp/B07NJLMDNQ',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Purina',
    company: 'Nestle SA (Switzerland) - ruled boycotted by name',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Cat-Supplies-Purina-Pet/s?rh=n%3A21860180031%2Cp_89%3APurina',
    checkedAt: '2026-12-04',
    note: 'Purina is Nestle Purina PetCare (purina.com, a Nestle site); Nestle is ruled boycotted by name under the standing rulings, so its brands flip YES. Retailed in Egypt. Not on albadeel.org\'s boycott list. Other sources: https://www.amazon.eg/-/en/Purina-Friskies-Chicken-Vegetables-1-7kg/dp/B08WJL2V5L, https://www.purina.com/. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Voltaren',
    company: 'Haleon (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Voltaren-Gel/dp/B0BXN21RPN',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'transcript'
  },
  {
    brand: 'Otrivin',
    company: 'Haleon plc (UK) - registered Israeli subsidiary Haleon CH Israel Ltd (515690758)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://dwaprices.com/med.php?id=9462',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Otrivin is in Haleon\'s own brand portfolio (haleon.com, read live); Haleon CH Israel Ltd registered (515690758, read live). Egyptian retail confirmed (dwaprices.com, EGP 2026). Other sources: https://www.israel.com/companies/515690758, https://www.haleon.com/our-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Centrum',
    company: 'Haleon plc (UK) - registered Israeli subsidiary Haleon CH Israel Ltd (515690758)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515690758',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES. Sent as NO on British nationality alone, which missed the subsidiary. Haleon CH Israel Ltd, company number 515690758, Petah Tikva, incorporated 2017, active - re-read live today on the Israeli companies registry. A registered Israeli subsidiary is a boycotted condition, so Centrum is YES, matching BX118-001 and BX70-003. Other sources: https://www.haleon.com/our-brands.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aquafresh',
    company: 'Haleon (UK)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Aquafresh-Fresh-Minty-Tp-100Ml/dp/B0D1YLG83Q',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Parodontax',
    company: 'Haleon (UK)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Parodontax-Extra-Fresh-Toothpaste-Bleeding/dp/B0B9NMN55J',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The product page, read live 4 December 2026, shows EGP 105.00. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ambi Pur',
    company: 'Procter & Gamble (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Ambipur-Air-Freshener-Oud-300Ml/dp/B004LCJND8',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vicks',
    company: 'Procter & Gamble (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Vicks-Decongestant-Suppressant-Ointment-Original/dp/B004S81LOE',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Scotch tape',
    company: '3M (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/3M-26334-Scotch-Performance-Masking/dp/B000I0ZA2A',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Command',
    company: '3M (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Command-17091CLR-ES-B007RKFCUY-Medium-Clear/dp/B007RKFCUY',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sanex',
    company: 'Colgate-Palmolive (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Sanex-Natur-Protect-Deodorant-Normal/dp/B01K7RQJM8',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Speed Stick',
    company: 'Colgate-Palmolive (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Speed-Stick-Deodorant-Cool-Night/dp/B0101915DU',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Canesten',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vezeeta.com/ar-eg/pharmacy/%D9%83%D8%A7%D9%86%D8%B3%D8%AA%D9%86-3-2-%D9%83%D8%B1%D9%8A%D9%85-%D9%85%D9%87%D8%A8%D9%84%D9%8A-20-%D8%AC%D9%85',
    checkedAt: '2026-12-04',
    note: 'YES via Bayer Israel Ltd (reg. 514081256, active, Hod HaSharon, inc. 2008 - read live today). Boycotted parent flips the brand. add-or-upgrade: BX44 covered Bepanthen only; upgrade in place if a row exists. Bayer ownership: bayer.com portfolio page (women\'s intimate health). Other sources: https://www.israel.com/companies/514081256, https://www.bayer.com/en/portfolio/consumer-health/women%e2%80%99s-intimate-health.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Aspirin',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vezeeta.com/en-eg/pharmacy/aspirin-plus-c-10-eff-tablet',
    checkedAt: '2026-12-04',
    note: 'YES via Bayer Israel Ltd (reg. 514081256, active, Hod HaSharon, inc. 2008 - read live today). Boycotted parent flips the brand. add-or-upgrade: BX44 covered Bepanthen only; upgrade in place if a row exists. Bayer ownership: bayer.com/en/portfolio/aspirin. Other sources: https://www.vezeeta.com/en-eg/pharmacy/aspirin-protect-100-mg-30-tablets, https://www.israel.com/companies/514081256, https://www.bayer.com/en/portfolio/aspirin.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Redoxon',
    company: 'Bayer (Germany) - Israeli subsidiary Bayer Israel 514081256',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Redoxon-Double-Powders-Flavour-Satches/dp/B08ZJSJMDX',
    checkedAt: '2026-12-04',
    note: 'YES, availability not verified. Retailer: amazon.eg. The product page, read live 4 December 2026, reads "Currently unavailable". Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pritt',
    company: 'Henkel (Germany) - Israeli subsidiary Henkel Soad 510494321',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Pritt-1658976-Glue-stick/dp/B076QP9C8F',
    checkedAt: '2026-12-04',
    note: 'YES, availability verified. Retailer: amazon.eg. The product page, read live 4 December 2026, shows EGP 318.00. Buyable in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Todo',
    company: 'Edita Food Industries S.A.E. (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/',
    checkedAt: '2026-12-04',
    note: 'Egyptian-owned: Edita Food Industries S.A.E., EGX-listed (EFID.CA). Own IR page (read live): Quantum Investment B.V. 48%, free float 42%; Edita\'s own news page and press name Quantum as founder Hani Berzi\'s (Egyptian) vehicle. No Israeli or boycotted-company stake. Egyptian-owned = NO. Other sources: https://ir.edita.com.eg/en/share-corporate-information-overview, https://edita.com.eg/quantum-investment-bv-increases-stake-in-edita-food-industries-in-egp-1-26-billion-transaction/, https://www.billionaires.africa/2025/12/24/hani-berzi-quantum-invest-increases-edita-food-stake/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Arma',
    company: 'Hayel Saeed Anam Group - HSA (Yemen)',
    tier: 'egypt-local-verified',
    source: 'https://armagroupeg.com/about-us',
    checkedAt: '2026-12-04',
    note: 'Arma\'s own about page (read live): established in Egypt 1992, subsidiary of the Hayel Saeed Anam Group (HSA), chairman Muneer Ahmed Hayel Saeed. Yemeni family-owned, not boycotted; no Israeli or boycotted-company stake. Yemeni-owned = NO. (Bisco Misr NO row BX53 already rests on this ownership.) Other sources: https://www.hsaglobal.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'SunTop',
    company: 'Saudi Company for... (SCOP, Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://scop.com.sa/products/%D8%B3%D9%86-%D8%AA%D9%88%D8%A8-%D8%A8%D8%B1%D8%AA%D9%82%D8%A7%D9%84-1',
    checkedAt: '2026-12-04',
    note: 'NO. Suntop is made by a Saudi company (manufacturer\'s own product page, scop.com.sa). Saudi-owned = NO. Sold in Egypt (Osman Market category page). Other sources: https://www.osmanmarket.com/department/%D8%B9%D8%B5%D8%A7%D8%A6%D8%B1%20juices/category/%D8%B3%D9%86%20%D8%AA%D9%88%D8%A8.',
    tierSource: 'transcript'
  },
  {
    brand: 'Toblerone',
    company: 'Mondelez International (US) - Toblerone is a Mondelez brand',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/toblerone/',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Duplicate of BX77-004 Toblerone, which is already YES under Ahmed\'s American-company criterion; this adds the availability half. Mondelez\'s own brands page carries Toblerone (read live today). Egyptian retail: noon Egypt lists \'Toblerone Swiss Milk Chocolate, 100 g\' at EGP 870 and a 6-pack at EGP 4,800 (read live today) - imported stock, priced and available in Egypt. No registration number to cite for Mondelez (BX67 finding); the basis is the nationality criterion plus the parent rule. Other sources: https://www.noon.com/egypt-en/search/?q=toblerone. Price read on https://www.noon.com/egypt-en/search/?q=toblerone today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kraft Heinz',
    company: 'Kraft Heinz Co (US - Delaware inc., One PPG Place, Pittsburgh PA + Chicago, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.sec.gov/Archives/edgar/data/1637459/000163745926000009/khc-20251227.htm',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Kraft Heinz 10-K cover (FY2025): incorporated in Delaware; principal executive offices Pittsburgh PA (co-HQ Chicago).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Arm & Hammer',
    company: 'Church & Dwight Co (US - Delaware inc., Ewing NJ, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Hammer-Advance-White-Toothpaste-75ml/dp/B016IPZZGO',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Church & Dwight 10-K cover (FY2025, period ended Dec 31 2025): incorporated in Delaware; principal executive offices Ewing, New Jersey. Boycotted parent flips the brand. Other sources: https://www.amazon.eg/-/en/Essentials-Strengthen-Fluoride-Toothpaste-Natural/dp/B081R32W7N, https://www.sec.gov/Archives/edgar/data/313927/000119312526048139/chd-20251231.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Max Factor',
    company: 'Coty Inc (US - New York NY HQ, per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Max-Factor-Facefinity-Flawless-Foundation/dp/B07TRBTYGV',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own SEC 10-K cover, read live. Coty 10-K cover (FY2026, period ended Jun 30 2026): principal executive offices New York, NY. Boycotted parent flips the brand (also covers Rimmel, Bourjois, Sally Hansen). Other sources: https://www.amazon.eg/-/en/Beauty-max-factor/s?rh=n%3A18017988031%2Cp_89%3Amax%2Bfactor, https://www.sec.gov/Archives/edgar/data/1024305/000102430526000048/coty-20260630.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Revlon',
    company: 'Revlon Group Holdings LLC (US - corporate HQ New York, NY, per the company\'s own corporate page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Colorstay-Suede-InkTM-Lipstick-Boom/dp/B0BHJKC5FR',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Nationality evidence: Revlon\'s own corporate page (revloncorp.com/pages/corporate) shows corporate HQ New York, NY (US), read live. Revlon is private post-2023 (lender-owned) but remains a US-headquartered company, so the nationality criterion applies. Other sources: https://www.amazon.eg/-/en/REVLON-Lustrous-Lipstick-Hydration-Unapologetic/dp/B07XTXGM2Q, https://www.revloncorp.com/pages/corporate.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wafeer',
    company: 'Arma (El Arma Group, Egypt - Egyptian-owned, ruled NO in BX76)',
    tier: 'egypt-local-verified',
    source: 'https://arma.com.eg/en/brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: brand listed on Arma\'s own brands page (arma.com.eg/en/brands/), read live. Arma itself ruled NO in BX76 (Egyptian-owned).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Joy',
    company: 'Arma (El Arma Group, Egypt - Egyptian-owned, ruled NO in BX76)',
    tier: 'egypt-local-verified',
    source: 'https://arma.com.eg/en/brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: brand listed on Arma\'s own brands page (arma.com.eg/en/brands/), read live. Arma itself ruled NO in BX76.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Halwani Bros Egypt',
    company: 'Halwani Bros Co (Saudi Arabia - Tadawul 6001); Egyptian operation listed on the Saudi parent\'s own site',
    tier: 'egypt-local-verified',
    source: 'https://www.halwani.com/',
    checkedAt: '2026-12-04',
    note: 'NO. The Egyptian Halwani business is a subsidiary of Halwani Bros Co (Saudi): the Saudi company\'s own site (read live) lists its Egypt operation (10th of Ramadan industrial zone), and Erem News explicitly names Halwani Egypt as its Egyptian subsidiary. Saudi ownership is not boycotted under the criteria (only US/Israeli ties flip). Other sources: https://www.eremnews.com/economy/348218, https://www.halwani.com/investor-relations/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vitrac',
    company: 'Hero Group (Switzerland, privately family-owned) - per the brand\'s own MEA about page',
    tier: 'egypt-local-verified',
    source: 'https://vitrac.heromea.com/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. The brand\'s own MEA about page (read live): the Swiss Hero Group incorporated Vitrac into its portfolio in November 2002; Vitrac was introduced in Egypt in 1982 and owns the biggest jam factory in the Middle East and Africa. Swiss family ownership is not boycotted under the criteria; no Israeli tie found.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Capri-Sun',
    company: 'Capri Sun Group (Baar, Switzerland) - owner Dr. Hans-Peter Wild, per the group\'s own newsroom',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Capri-Sun-246279-Capri-Orange-200ml/dp/B07X4PSSVS',
    checkedAt: '2026-12-04',
    note: 'NO. Capri Sun Group\'s own company page (read live): the group is the owner of the Capri-Sun brand; its own newsroom (Aug 2026) names owner and chairman Dr. Hans-Peter Wild (Baar, Switzerland). Swiss/German private ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.capri-sun.com/en/our-company/, https://newsroom.capri-sun.com/capri-sun-congratulates-owner-dr-hans-peter-wild-on-his-marriage.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rawabi',
    company: 'Savola Group (Saudi Arabia, Tadawul-listed) - brand on Savola\'s own site, Egypt market stated',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Rawaby-ghee-700-grams/dp/B09S6PHF9J',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi-owned: Savola Group\'s own site (read live) states Rawabi holds a leading position in Egypt\'s vegetable ghee sector. Saudi ownership is not boycotted under the criteria. Egyptian retail on amazon.eg. Other sources: https://www.savola.com/en/investments/food-investments/savola-foods/rawabi.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Arousa',
    company: 'Badawy Group (Egypt - Egyptian food group, 55+ years, per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.badawygroup.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Badawy Group\'s own site (read live) presents El Arousa tea as its flagship product (\'the best-selling tea in Egypt\') and states Shorouk Land was founded as a Badawy Group company, owner of El Arousa Tea. Egyptian group, no boycotted-company tie.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hawaa',
    company: 'Badawy Group (Egypt) - own site: Hawaa pasta is produced by Badawy Group',
    tier: 'egypt-local-verified',
    source: 'https://www.badawygroup.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Badawy Group\'s own site (read live) states Hawaa pasta is produced by Badawy Group, an established Egyptian name in food industries for over 55 years. No boycotted-company tie.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tabasco',
    company: 'McIlhenny Company (US - family-owned, Avery Island, Louisiana, per the brand\'s own history page)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tabasco-Jalapeno-Favourite-Premium-Quality/dp/B077NR1DWL',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: TABASCO\'s own history page (read live) - made by McIlhenny Company, founded 1868 on Avery Island, Louisiana, \'still family-owned and -operated on that very same island\'. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Tabasco-Original-Authentic-Classic-Flavour/dp/B014G3LZT6, https://www.tabasco.com/mcilhenny-company/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'KDD',
    company: 'Kuwaiti Danish Dairy Co KCSC (Kuwait - head office Sabhan, Kuwait, per the company\'s own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.kddc.com/about-kdd/',
    checkedAt: '2026-12-04',
    note: 'NO. The company\'s own site (read live): The Kuwaiti Danish Dairy Co KCSC, head office Sabhan Industrial Area, Kuwait, dairy company founded 1962. Kuwaiti ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.kddc.com/, https://www.amazon.eg/-/en/Kdd-2724643141170-Bechamel-Sauce-500ml/dp/B07NF942TY, https://www.amazon.eg/-/en/Kdd-Chocolate-Milk-18-180/dp/B08FCHRQHF.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Flora',
    company: 'Pyramids Paper Mills S.A.E (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.flora.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Flora is made by Pyramids Paper Mills S.A.E, an Egyptian company (flora.com.eg). Egyptian-owned = NO.',
    tierSource: 'transcript'
  },
  {
    brand: 'Beesline',
    company: 'Beesline International S.A.L. (Lebanon - independent, Lebanese-owned per the company\'s own sustainability report)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Beesline-4in1-Whitening-Cleanser-Skin/dp/B083VHHS53',
    checkedAt: '2026-12-04',
    note: 'NO. Lebanese-owned: Beesline\'s own 2024 Sustainability Report (read live) - \'Beesline International S.A.L. is an independent, Lebanese-owned\' company, \'Born in Lebanon\'; own about page: founded 30 years ago in Lebanon. Lebanese ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://beesline.com/en-lb/pages/about, https://shopbeesline.com/become-an-agent/assets/pdf/Beesline-Sustainabilty-Report-2024.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'StarVille',
    company: 'Parkville Pharmaceuticals (Egypt - \'Parkville is an Egyptian Pharmaceutical Company\' per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.parkvillepharma.com/our-company/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Parkville\'s own about page (read via live search excerpt) - \'Parkville is an Egyptian Pharmaceutical Company\'; StarVille is Parkville\'s brand, sold on its own store eparkville.com. No boycotted-company tie found. Other sources: https://eparkville.com/collections/starville.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sebamed',
    company: 'Sebapharma GmbH & Co. KG (Germany, founded 1983, per the company\'s own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/%D8%B3%D9%8A%D8%A8%D8%A7%D9%85%D9%8A%D8%AF/s?k=%D8%B3%D9%8A%D8%A8%D8%A7%D9%85%D9%8A%D8%AF',
    checkedAt: '2026-12-04',
    note: 'NO. German-owned: Sebamed\'s own company page (read live) - Sebapharma GmbH & Co. KG, founded 1983, Boppard Germany. German ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://sebamed.com/en/info/company/about-us/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cetaphil',
    company: 'Galderma (Switzerland, SIX-listed) - Cetaphil on Galderma\'s own site',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Beauty-Cetaphil/s?rh=n%3A18017988031%2Cp_4%3ACetaphil',
    checkedAt: '2026-12-04',
    note: 'NO. Swiss-owned: Galderma\'s own Cetaphil page (read live) - Cetaphil is a Galderma brand; Galderma is headquartered in Zug, Switzerland (independent since 2019, SIX-listed). Swiss ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.galderma.com/cetaphil.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bioderma',
    company: 'NAOS (France, Aix-en-Provence) - NAOS\'s own site: founding company behind BIODERMA',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/bioderma/s?k=bioderma',
    checkedAt: '2026-12-04',
    note: 'NO. French-owned: NAOS\'s own site (read live) - NAOS is the founding company behind BIODERMA, INSTITUT ESTHEDERM and ETAT PUR; French independent group. French ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://naos.com/en/who-we-are/who-is-naos, https://naos.com/en/our-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Avene',
    company: 'Pierre Fabre (France) - Avene listed among Pierre Fabre brands on its own site',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Thermale-Avene-Thermal-Water-Sensitive/dp/B002D48QUC',
    checkedAt: '2026-12-04',
    note: 'NO. French-owned: the brand\'s own site (read live) lists Avene among Pierre Fabre laboratories\' brands; Pierre Fabre is a French group. French ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.eau-thermale-avene.fr/les-marques-pierre-fabre.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sudocrem',
    company: 'Tosara Pharma - Teva (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.wipo.int/amc/en/domains/decisions/pdf/2022/d2022-5036.pdf',
    checkedAt: '2026-12-04',
    note: 'YES. Sudocrem is made by Tosara Pharma Ltd, \'a wholly owned subsidiary of the NYSE listed Israeli multinational pharmaceutical company Teva\' (WIPO decision D2022-5036, official text). Teva is Israeli - boycotted parent flips the brand. Sold in Egypt (Talaat Pharmacy). Other sources: https://talaat-ph.com/Companies/SUDOCREM.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mustela',
    company: 'Laboratoires Expanscience (France) - \'Mustela is our flagship brand\' per the company\'s own site',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Mustela-Bebe-Dermo-Cleansing-Hair-Body/dp/B01MFDIAQM',
    checkedAt: '2026-12-04',
    note: 'NO. French-owned: Expanscience\'s own site (read live) - \'Mustela is our flagship brand\'; Laboratoires Expanscience is a French dermo-cosmetic laboratory (Epernon, France). French ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Baby-Products-mustela/s?rh=n%3A18017931031%2Cp_89%3Amustela, https://www.expanscience.com/en.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bambi',
    company: 'Sanita (INDEVCO Group, Lebanon - \'a household name\' since 1972 per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Sanita-Bambi-Diapers-Large-Count/dp/B07PBQGJF2',
    checkedAt: '2026-12-04',
    note: 'NO. Lebanese-owned: Sanita\'s own site (read live) - established 1972, Lebanese household consumer-products company (INDEVCO Group); the Egyptian retail listings themselves are branded \'Sanita Bambi\'. Lebanese ownership is not boycotted under the criteria; no Israeli tie found. Other sources: https://www.amazon.eg/-/en/Sanita-Diapers-Bambi-Baby-Size/dp/B098BHLH1L, https://sanitalb.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nana',
    company: 'Essity AB (Sweden, Stockholm) - Nana brandmark on Essity\'s own brands page',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Nana-Goodnight-Sanitary-Maximum-Absorption/dp/B08KJY5Q6H',
    checkedAt: '2026-12-04',
    note: 'NO. Swedish-owned: Essity\'s own brands page (read live) shows the Nana brandmark (Essity AB, Stockholm). Swedish ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.essity.com/brands/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chicco',
    company: 'Artsana Group (Italy) - Chicco on Artsana\'s own brand page',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Chicco-Adjustable-Highchair-Reclining-Compact/dp/B084CKVW9N',
    checkedAt: '2026-12-04',
    note: 'NO. Italian-owned: Artsana\'s own brand page (read live) - Chicco is an Artsana Group brand, \'one of the top 10 Italian consumer goods brands\'. Italian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.artsana.com/brand/chicco/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pigeon',
    company: 'Pigeon Corporation (Japan - per its own company profile)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Pigeon-Standard-Neck-Bottle-White/dp/B07MVWM378',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned: Pigeon\'s own company profile page (read live) - Pigeon Corporation, Japanese baby-products company. Japanese ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.pigeon.com/about/corporate/companyprofile/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dr. Brown\'s',
    company: 'Dr. Brown\'s Company / Handi-Craft (US - St. Louis, Missouri, per the company\'s own letterhead)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Dr-Browns-Pacidose-Pacifier-Dispenser/dp/B07TTKLFQY',
    checkedAt: '2026-12-04',
    note: 'YES under Ahmed\'s nationality criterion (an American company is boycotted - «الشركة أمريكية ... فهي مقاطعة», Nov 27). Official source: the company\'s own announcement letter (March 2024) on its own domain, letterhead \'Dr. Brown\'s Company, 4433 Fyler Avenue, St. Louis, Missouri\'. Egyptian retail on amazon.eg. Other sources: http://www.drbrownsmedical.com/wp-content/uploads/2024/03/Announcement-Letter-to-Customers.pdf, https://drbrownsbaby.com/pages/about.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MAM',
    company: 'MAM Babyartikel GesmbH (Austria - Vienna, per the brand\'s own imprint)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/MAM-Wearable-Electric-Intensity-Adaptable/dp/B0D67DV6H4',
    checkedAt: '2026-12-04',
    note: 'NO. Austrian-owned: MAM\'s own imprint (read live) - MAM Babyartikel GesmbH, Lorenz-Mandl-Gasse, Vienna; founded 1976. Austrian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.mambaby.com/en-us/imprint/, https://www.mambaby.com/why-mam/about-mam/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bigen',
    company: 'hoyu Co (Japan - Bigen is hoyu\'s brand, \'Made in Japan\' per its own global site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Bigen-speedy-no-882/dp/B081VL8FRC',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned: Bigen\'s own global site (read live) - hoyu\'s brand, \'Made in Japan\'; hoyu Co is Japanese (Nagoya). Japanese ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.bigen.jp/global/en/, https://www.hoyu.co.jp/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vatika',
    company: 'Dabur (India) - Vatika products on Dabur\'s own brand pages',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/stores/VATIKA/page/4AF8E010-7658-43C1-AE64-DBBF9892C24F',
    checkedAt: '2026-12-04',
    note: 'NO. Indian-owned: Dabur\'s own brand pages (read live) carry Dabur Vatika products; Dabur is an Indian company (Ghaziabad). Indian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg (own brand store). Other sources: https://www.dabur.com/our-brand/dabur-vatika-enriched-coconut-hair-oil, https://www.dabur.com/our-brand/vatika-health-shampoo.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'DAC',
    company: 'Henkel (boycotted - own 2025 shares PDF: Henkel Soad Ltd., Natanya, 100%; BX65)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Dac-Disinfectant-Rose-4-5-Liters/dp/B07Q7YNLL5',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Henkel, established in BX65 with its own 2025 Information on Shares PDF) flips the brand: Dac is Henkel\'s disinfectant brand (Henkel\'s own brand pages, read live). NOTE: DAC is NOT an Egyptian brand - it is Henkel\'s. Egyptian retail on amazon.eg. Other sources: https://www.amazon.eg/-/en/Disinfectant-Lavender-Cleaner-liters-bacteria/dp/B07SJNY1JM, https://www.henkel.com/our-businesses/dac-27274, https://www.henkel-gcc.com/ar/brands-and-businesses/dac-656342.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TRESemme',
    company: 'Unilever - Unilever Israel Home and Personal Care Ltd 510516578',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510516578',
    checkedAt: '2026-12-04',
    note: 'YES. The company-level basis, stated plainly: Ahmed ruled Unilever boycotted on 1 December, and Unilever operates in Israel through Unilever Israel Home and Personal Care Ltd, 510516578, Haifa, an active private company read live in the registry 4 December 2026. That registry record is the primary source for the company, and it replaces the albadeel Tresemme page, which only showed that a list names Tresemme. TRESemme is a Unilever hair-care brand, so the boycotted parent flips it. Same company-level citation applies to every Unilever-family row in the file (Comfort, Hellmann-s, OMO, Dove, Lux, Lifebuoy, Rexona, Axe, Sunsilk and the rest).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cif',
    company: 'Unilever (boycotted, parent evidence on file)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Cif-Regular-Multi-Purpose-Cleaner/dp/B08YY2X5K4',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (Unilever, established with primary source in earlier batches) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tampax',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Tampax-Plastic-Tampons-Absorbency-Unscented/dp/B07NQ5D435',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (P&G, established with the live Israel Companies Registry entry in BX67) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'transcript'
  },
  {
    brand: 'Safeguard',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Safeguard-Beige-Washes-Bacteria-Antibacterial/dp/B085TQZVXJ',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (P&G, established with the live Israel Companies Registry entry in BX67) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Febreze',
    company: 'Procter & Gamble (boycotted - P&G Israel M.D.O. 513109249, BX67)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Febreze-Freshener-Odor-Fighting-Fresheners-Bathroom/dp/B09P4PFNX3',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent (P&G, established with the live Israel Companies Registry entry in BX67) flips the brand. Egyptian retail on amazon.eg. Upgrade in place if a reference row exists.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chupa Chups',
    company: 'Perfetti Van Melle (Netherlands/Italy, privately held)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Chupa-Chups-Best-Lollipops-8401976/dp/B081TVSYKG',
    checkedAt: '2026-12-04',
    note: 'NO. Perfetti Van Melle\'s own brands page (read live) lists this brand; Perfetti Van Melle is a privately held Dutch-Italian confectionery group. Dutch-Italian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.perfettivanmelle.com/our-brands/overview/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mentos',
    company: 'Perfetti Van Melle (Netherlands/Italy, privately held)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Mentos-Fresh-Chewing-Wintergreen-Sugar/dp/B078C6B1PT',
    checkedAt: '2026-12-04',
    note: 'NO. Perfetti Van Melle\'s own brands page (read live) lists this brand; Perfetti Van Melle is a privately held Dutch-Italian confectionery group. Dutch-Italian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.perfettivanmelle.com/our-brands/overview/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vileda',
    company: 'Freudenberg Home and Cleaning Solutions (Freudenberg Group, Germany - family-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Vileda-Smart-activated-spinning-microfibre/dp/B07FNY8RPR',
    checkedAt: '2026-12-04',
    note: 'NO. German-owned: Freudenberg\'s own page (read live) names Vileda among its Freudenberg Home and Cleaning Solutions brands; Freudenberg is a German family-owned technology group (Weinheim). German family ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.freudenberg.com/en/technologies/pioneering-portfolio/freudenberg-home-and-cleaning-solutions, https://www.vileda.com/about-vileda.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'BIC',
    company: 'Societe Bic (France)',
    tier: 'egypt-local-verified',
    source: 'https://corporate.bic.com/fr-fr/',
    checkedAt: '2026-12-04',
    note: 'NO. BIC is French (corporate.bic.com). Israeli registry search read live: candidates are name-collisions (Emek Shave 514214295, Elias Shavers 514451251, Super Shave 516265386). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/BIC-5-Blade-Titanium-Disposable-Individually/dp/B083F5GK56.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pilot',
    company: 'Pilot Corporation (Japan - Tokyo, per its own corporate profile)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Metropolitan-Collection-Fountain-Classic-91111/dp/B00KRPFD96',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned: Pilot\'s own corporate profile (read live) - PILOT CORPORATION, Japanese writing-instruments manufacturer (Tokyo). Japanese ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://corp.pilot.co.jp/english/company/overview/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'STABILO',
    company: 'Schwan-STABILO (Germany - \'100% family-owned\', founded 1855, per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/stabilo/s?k=stabilo',
    checkedAt: '2026-12-04',
    note: 'NO. German-owned: Schwan-STABILO\'s own site (read live) - \'100% FAMILY-OWNED\', founded 1855, German group (Heroldsberg). German family ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.schwan-stabilo.com/en/company-group/at-a-glance.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'QV',
    company: 'Ego Pharmaceuticals (Australia - \'proudly Australian-made and owned\', per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/QV-Ego-Cream-250G-Jar/dp/B00AR6K4S0',
    checkedAt: '2026-12-04',
    note: 'NO. Australian-owned: Ego\'s own site (read live) - \'Ego Pharmaceuticals, proudly Australian-made and owned\', founded 1953, Melbourne. Australian ownership is not boycotted under the criteria; no Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.egopharm.com/au/en/about-us/history.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Avalon Pharma creams',
    company: 'Avalon Pharma - Middle East Pharmaceutical Industries Co (Saudi Arabia, Tadawul-listed)',
    tier: 'egypt-local-verified',
    source: 'https://www.dawaanews.com/avalon-pharma-cosmo-appe-egypt-manufacturing-partnership-2026/',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi-owned: press (dawaanews.com, read live) identifies Avalon Pharma as the Saudi Middle East Pharmaceutical Industries Co; own corporate site is avalonpharmaceutical.com. Saudi ownership is not boycotted under the criteria. Sold widely in Egyptian pharmacies. Other sources: https://www.avalonpharmaceutical.com/ar.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nature\'s Bounty',
    company: 'Nestle Health Science - per Nestle\'s own press release completing the acquisition of The Bountiful Company core brands (Aug 2021)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Natures-Bounty-Ginseng-Complex-Capsules/dp/B07R988X1L',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle\'s own press release (read live) - \'Nestle Health Science announces the successful completion of its acquisition of the core brands of The Bountiful Company\' including Nature\'s Bounty. Nestle is boycotted; the parent flips the brand. Egyptian retail on amazon.eg. Other sources: https://www.nestle.com/media/pressreleases/allpressreleases/nestle-completes-acquisition-bountiful-company-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Solgar',
    company: 'Nestle Health Science - Solgar is one of The Bountiful Company core brands in Nestle\'s own acquisition release',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Solgar-Coq-10-100-Softgels-Count/dp/B00016XFMS',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: same Nestle press release (read live) - Solgar among the acquired Bountiful Company core brands. Nestle is boycotted; the parent flips the brand. Egyptian retail on amazon.eg. Other sources: https://www.nestle.com/media/pressreleases/allpressreleases/nestle-completes-acquisition-bountiful-company-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vitabiotics',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Vitabiotics is a British company (vitabiotics.com). Israeli registry search \'Vitabiotics\' read live: candidates are name-collisions (Vitalife Life Sciences 513031286, Lifebiotic 514220227, Tivan Biotech 514798164). Other sources: https://www.dawaagate.com/medicine/osteocare-30-tabs.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pif Paf',
    company: 'SC Johnson (US - Pif Paf in SC Johnson\'s own brand list)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/PIF-PAF-Crawling-Insect-Killer/dp/B08515KHRW',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Pif Paf is an SC Johnson brand (SC Johnson\'s own all-brands page, read live); American family company. Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Other sources: https://www.scjohnson.com/en-gb/our-products/all-brands..',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tropicana',
    company: 'PepsiCo (US)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.tropicana.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Tropicana is a PepsiCo brand; PepsiCo is boycotted (US + Chipsy Egypt) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Tropicana-Frutz-Pommegranate-275ml-Bottle/dp/B09BG3FSJN.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Theraflu',
    company: 'Haleon plc (UK) - registered Israeli subsidiary Haleon CH Israel Ltd (515690758)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Theraflu-Daytime-Nighttime-Severe-Relief/dp/B0CWVLQ5YZ',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Theraflu is in Haleon\'s own brand portfolio (haleon.com, read live); Haleon CH Israel Ltd registered (515690758, read live). Egyptian retail on amazon.eg. Other sources: https://www.israel.com/companies/515690758, https://www.haleon.com/our-brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'OGX',
    company: 'Kenvue (US - OGX in Kenvue\'s own brand stable)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/OGX-Coconut-Shampoo-Sulfate-Surfactants/dp/B0756J8PXX',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: OGX is a Kenvue brand (kenvue.com, read live - \'Our iconic brands\'); Kenvue is an American company (Somerset, NJ, J&J consumer-health spinoff). Boycotted under the US-nationality rule. Egyptian retail on amazon.eg. Other sources: https://www.kenvue.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Imodium',
    company: 'Kenvue (US - Imodium in Kenvue\'s own brand stable)',
    tier: 'us-parent-rule',
    source: 'https://eldawaelmasry.com/product/%d8%a7%d9%8a%d9%85%d9%88%d8%af%d9%8a%d9%88%d9%85-6-%d9%83%d8%a8%d8%b3%d9%88%d9%84/',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Imodium is a Kenvue brand (kenvue.com, read live); Kenvue is an American company. Boycotted under the US-nationality rule. Egyptian retail confirmed (eldawaelmasry.com pharmacy). Other sources: https://www.kenvue.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nurofen',
    company: 'Reckitt (UK - Nurofen is a Reckitt brand; Reckitt boycotted with registered Israeli entity 512790908)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://egyptdwa.com/m/9090',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nurofen is a Reckitt brand; Reckitt is boycotted (Israeli companies registry 512790908, read live earlier). Egyptian retail confirmed (egyptdwa.com). Other sources: https://www.israel.com/companies/512790908.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gaviscon',
    company: 'Reckitt (UK - Gaviscon is a Reckitt brand; Reckitt boycotted with registered Israeli entity 512790908)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dawaagate.com/medicine/gaviscon-liquid-24-sachets-10-ml',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Gaviscon is a Reckitt brand; Reckitt is boycotted (Israeli companies registry 512790908, read live earlier). Egyptian retail confirmed (dawaagate.com). Other sources: https://www.israel.com/companies/512790908.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'elmex',
    company: 'Colgate-Palmolive (US - elmex is a Colgate-Palmolive brand; Colgate-Palmolive boycotted)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/elmex-Sensitive-Toothpaste-Protection-Pain-Sensitive/dp/B000VJS8H2',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: elmex is a Colgate-Palmolive brand (GABA); Colgate-Palmolive is boycotted (American, per earlier rows). Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'meridol',
    company: 'Colgate-Palmolive (US - meridol is a Colgate-Palmolive brand; Colgate-Palmolive boycotted)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/meridol-Toothpaste-Double-Pack-2x75ml/dp/B0087ARE8Q',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: meridol is a Colgate-Palmolive brand (GABA); Colgate-Palmolive is boycotted (American, per earlier rows). Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wella',
    company: 'Coty (US - Wella is Coty\'s professional hair brand; Coty boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/WELLA-KOLESTON-Color-Creme-Brown/dp/B07N7CV6HC',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Wella is a Coty brand; Coty is boycotted (US incorporation per its own 10-K cover, read live in BX79). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/1024305/000102430526000048/coty-20260630.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'McDonald\'s Egypt',
    company: 'McDonald\'s Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/mcdonalds-3q54',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Burger King Egypt',
    company: 'Restaurant Brands International / Burger King (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/burger-king-3la7',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hardee\'s Egypt',
    company: 'CKE Restaurants (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/hardees-4o9x',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Domino\'s Pizza Egypt',
    company: 'Domino\'s Pizza Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/dominos-pizza-m8np',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pizza Hut Egypt',
    company: 'Yum! Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/pizza-hut-5oyq',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Papa John\'s Egypt',
    company: 'Papa John\'s International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/papa-johns-pizza-d7q7',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Subway Egypt',
    company: 'Subway (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/subway-z6mo',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Krispy Kreme Egypt',
    company: 'Krispy Kreme Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/krispy-kreme-wqxad',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cinnabon Egypt',
    company: 'Focus Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/cinnabon-bakery-cafe-8zw2',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dunkin\' Egypt',
    company: 'Inspire Brands / Dunkin\' (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/dunkin--9w2k',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Baskin-Robbins Egypt',
    company: 'Inspire Brands / Baskin-Robbins (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/baskin-robbins--2n5n',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chili\'s Egypt',
    company: 'Brinker International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/chilis-79yv',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Starbucks Egypt',
    company: 'Starbucks Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/starbucks%C2%AE-coffee-qzk7',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Costa Coffee Egypt',
    company: 'The Coca-Cola Company (US) - Costa is Coca-Cola-owned',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/costa-coffee-qqnr',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing). Costa is owned by Coca-Cola (boycotted by name); the parent flips the brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TGI Friday\'s Egypt',
    company: 'TGI Fridays / TriArtisan (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/tgi-fridays-v2y5',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Texas Chicken Egypt',
    company: 'Church\'s Texas Chicken (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/texas-chicken-m8ggp',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Caribou Coffee Egypt',
    company: 'Caribou Coffee (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/caribou-coffee-4k33',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Auntie Anne\'s Egypt',
    company: 'Focus Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/auntie-annes-xpwk',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Popeyes Egypt',
    company: 'Restaurant Brands International / Popeyes (US)',
    tier: 'us-parent-rule',
    source: 'https://www.cairo360.com/ar/venue/%D9%85%D8%B7%D8%A7%D8%B9%D9%85/%D8%A8%D9%88%D8%A8%D8%A7%D9%8A%D8%B2-popeyes/',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Loacker',
    company: 'Loacker S.p.A. (Italy - family-owned, per its own history page)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Loacker-Cremkakao-Wafers-45-gm/dp/B003TT9X84',
    checkedAt: '2026-12-04',
    note: 'NO. Italian-owned: Loacker\'s own site (read live) - family-owned Italian company (South Tyrol). Israeli companies registry searched and every candidate read live: no Loacker entity (candidates were \'Locker\' name-collisions). No Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://www.loacker.com/int/en/about-us/the-story-of-a-family/our-history.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gandour',
    company: 'Gandour (Lebanon - per its own corporate site)',
    tier: 'egypt-local-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/assorted-biscuits/gandour-tea-biscuits16g/p/623243',
    checkedAt: '2026-12-04',
    note: 'NO. Lebanese-owned: Gandour\'s own site (read live) - Lebanese confectionery group (Beirut, family-owned). Israeli companies registry searched and every candidate read live: no Gandour entity (candidates were \'Gandourim/Ghandour\' name-collisions). No Israeli tie found. Egyptian retail at Carrefour Egypt. Other sources: https://gandour.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Instashop',
    company: 'Delivery Hero SE (Germany) - Delivery Hero\'s own newsroom acquisition announcement',
    tier: 'egypt-local-verified',
    source: 'https://www.deliveryhero.com/newsroom/delivery-hero-acquires-instashop-and-publishes-h1-2020-report-2/',
    checkedAt: '2026-12-04',
    note: 'NO. German-owned: Delivery Hero\'s own newsroom (read live) - \'Delivery Hero acquires Instashop\'. Parent registry-checked clear (see Talabat row). No Israeli tie found. Egyptian-origin app operating in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jumia',
    company: 'Jumia Technologies AG (Germany - per its own SEC filings); registry searched clear',
    tier: 'not-boycotted-verified',
    source: 'https://www.sec.gov/Archives/edgar/data/1756708/000175670826000015/R7.htm',
    checkedAt: '2026-12-04',
    note: 'NO. German-incorporated: Jumia\'s own SEC filings (Jumia Technologies AG, Berlin). Israeli companies registry searched and candidates read live (Jumbomail, Jumboard, Jia Import): name-collisions, no Jumia entity. NYSE listing does not change nationality.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rabbit',
    company: 'Rabbit Mart (Egyptian company, Cairo - own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.rabbitmart.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Rabbit\'s own site (read live) - Egyptian quick-commerce company. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'elmenus',
    company: 'elmenus (Egyptian company, Cairo - own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.elmenus.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: elmenus\' own site (read live) - Egyptian food-discovery/delivery platform. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Safi water',
    company: 'National Company for Bottling Natural Water \'Safi\' - National Service Projects Organization (Egyptian state, per the NSPO\'s own page)',
    tier: 'egypt-local-verified',
    source: 'https://www.carrefouregypt.com/mafegy/ar/still-water/safi-water-600ml/p/608052',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian state-owned: the National Service Projects Organization\'s own page (read live) - the National Company for Producing and Bottling Natural Water \'Safi\', established 1996 in Siwa Oasis. Egyptian state ownership is not boycotted under the criteria. Egyptian retail at Carrefour Egypt. Other sources: https://www.nspo.com.eg/nspo/ar/safi.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gad',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.gad-eg.com/ar',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Gad\'s own site (read live) - Egyptian fast-food chain. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cook Door',
    company: 'Cook Door (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cookdoor.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Cook Door is an Egyptian chain (cookdoor.com.eg). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kazouza',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.kazouzaegypt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Kazouza\'s own site (read live) - Egyptian oriental food chain. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Zooba',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.zoobaeats.com/?lang=en',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Zooba\'s own site (read live) - Egyptian street-food restaurant group founded in Cairo. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cold Stone Creamery Egypt',
    company: 'Kahala Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.elmenus.com/cairo/cold-stone-creamery-2oqv',
    checkedAt: '2026-12-04',
    note: 'YES. Franchise of an American brand = boycotted under Ahmed\'s standing rule. Egyptian presence confirmed (elmenus.com Cairo listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Power Horse',
    company: 'Power Horse Energy Drinks GmbH (Austria - Linz, per its own site and the Austrian Firmenbuch)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Power-Horse-Energy-Drink-250/dp/B0B2WVJ254',
    checkedAt: '2026-12-04',
    note: 'NO. Austrian-owned: powerhorse.com (read live) - headquartered in Linz, Austria; Austrian Firmenbuch record for Power Horse Energy Drinks GmbH. Israeli companies registry searched: no Power Horse entity. No Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://powerhorse.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Milo',
    company: 'Nestle (boycotted by name)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Nestle-Milo-Chocolate-400g/dp/B00MNAGXQK',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Milo is a Nestle brand (Nestle named on the retail listing); Nestle is boycotted by name under the criteria. Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ahmad Tea',
    company: 'Ahmad Tea Limited (UK, family company)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ahmadtea.com/our-story/',
    checkedAt: '2026-12-04',
    note: 'NO. British. Ahmad Tea is a family-owned UK tea company, registered at Companies House as Ahmad Tea Limited, company number 02019274. British ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Ahmad Tea English Breakfast - 250Gm" at EGP 214.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Aptamil',
    company: 'Danone (Aptamil is Danone\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Aptamil-APTAMIL-1-400GM/dp/B09KLYV9C4',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Danone (Aptamil is Danone\'s formula brand) is boycotted by name under the criteria; the parent flips the brand. Egyptian retail confirmed. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bebelac',
    company: 'Danone (Bebelac is Danone\'s formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/Bebelac-BEBELAC-1-400GM/dp/B0BBBN3NGG',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Danone (Bebelac is Danone\'s formula brand) is boycotted by name under the criteria; the parent flips the brand. Egyptian retail confirmed. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'S-26',
    company: 'Nestle (S-26 is a Nestle/Wyeth formula brand)',
    tier: 'owner-ruling',
    source: 'https://www.amazon.eg/-/en/S26-Infant-Formula-0-6-months/dp/B0968YT6GK',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Nestle (S-26 is a Nestle/Wyeth formula brand) is boycotted by name under the criteria; the parent flips the brand. Egyptian retail confirmed. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Somat',
    company: 'Henkel (Germany - Somat is Henkel\'s dishwasher brand; Henkel boycotted, registry 510494321)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Somat-Dishwasher-Cleanliness-Temperatures-Encrusted/dp/B0C1K53LGR',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Somat is Henkel\'s automatic-dishwashing brand; Henkel is boycotted (Henkel Soad, Israeli companies registry 510494321, read live earlier). Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Clairol',
    company: 'Coty (US - Clairol is a Coty brand; Coty boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Clairol-Permanent-Blonde-Color-Count/dp/B078Y219FC',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Clairol is a Coty brand; Coty is boycotted (US incorporation per its own 10-K cover, read live in BX79). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/1024305/000102430526000048/coty-20260630.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Secret',
    company: 'Procter & Gamble (US - Secret is a P&G brand; P&G boycotted, registry 513109249)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Secret-Aluminum-Deodorant-Women-Coconut/dp/B07QT9XTBR',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Secret is a P&G brand; P&G is boycotted (P&G Israel M.D.O., registry 513109249, read live earlier). Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Schick',
    company: 'Edgewell Personal Care (US - Schick is Edgewell\'s razor brand; Edgewell boycotted per its own 10-K cover)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Schick-Hydro-Silk-Sensitive-Moisturizing/dp/B08FP82QS5',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Schick is an Edgewell Personal Care brand; Edgewell is boycotted (US incorporation per its own 10-K cover, read live in BX79; same parent as Wilkinson Sword, rowed). Egyptian retail on amazon.eg. Other sources: https://www.sec.gov/Archives/edgar/data/1096752/000109675226000018/epc-20260930.htm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Haramain',
    company: 'Al Haramain Perfumes (UAE - per its own about page)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Al-Haramain-Amber-Perfume-Unisex/dp/B07TCFHYPL',
    checkedAt: '2026-12-04',
    note: 'NO. UAE-owned: Al Haramain\'s own about page (read live) - UAE perfume house (Makkah-founded, HQ UAE). Israeli companies registry searched and candidates read live (Or Haraam, Pesga of Haramah, Al Haram for General Trade): name-collisions, no Al Haramain entity. No Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://ahp.alharamainperfumes.com/about-us/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ajmal',
    company: 'Ajmal Perfumes (UAE - per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Ajmal-Perfumes-Essentials-Male-Spray/dp/B00EPCBKTO',
    checkedAt: '2026-12-04',
    note: 'NO. UAE-owned: Ajmal\'s own site (read live) - UAE perfume house (Dubai). Israeli companies registry searched and candidates read live (Ajami Diamonds, Ajami Properties, Jamal Bros painting): name-collisions, no Ajmal entity. No Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://en-ae.ajmal.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Swiss Arabian',
    company: 'Swiss Arabian Perfumes (UAE - per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/SWISS-ARABIAN-Sultan-Unisex-Exceptionally/dp/B0B254WHTW',
    checkedAt: '2026-12-04',
    note: 'NO. UAE-owned: Swiss Arabian\'s own site (read live) - UAE perfume house (Sharjah, founded 1974). Israeli companies registry searched and candidates read live (Swiss Bar Aviation, Arabians Horses, D.S. Arabians): name-collisions, no Swiss Arabian entity. No Israeli tie found. Egyptian retail on amazon.eg. Other sources: https://uae.swissarabian.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lenovo',
    company: 'Lenovo Group (China) - registered Israeli subsidiaries Lenovo (Israel) Ltd (513646430) and Lenovo Global Technology Ltd (515514016)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/laptop-pc/laptops/b/lenovo',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiaries: Lenovo (Israel) Ltd (513646430) and Lenovo Global Technology Ltd (515514016), both read live on the Israeli companies registry. Registered Israeli subsidiary = boycotted under the criteria. Egyptian retail at B.Tech. Other sources: https://www.israel.com/companies/513646430, https://www.israel.com/companies/515514016.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Apple',
    company: 'Apple Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://btech.com/en/c/mobiles-tablets/mobile-phones/smartphones/b/apple',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Apple Inc is an American company (Cupertino). Boycotted under the US-nationality rule. Egyptian retail at B.Tech (Apple brand page).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Xiaomi',
    company: 'Xiaomi Corporation (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/mobile-phones-smartphones/xiaomi.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Xiaomi Corporation). Israeli companies registry searched and every candidate entity read live: no Xiaomi Corporation entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Huawei',
    company: 'Huawei Technologies (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/moblies/mobile-phones-smartphones/smartphones/huawei.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Huawei Technologies). Israeli companies registry searched and every candidate entity read live: no Huawei Technologies entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Oppo',
    company: 'Oppo (BBK) (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/mobile-phones-smartphones/oppo.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Oppo (BBK)). Israeli companies registry searched and every candidate entity read live: no Oppo (BBK) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Panasonic',
    company: 'Panasonic Holdings (Japanese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/c/small-home-appliances/microwaves-ovens/microwaves/b/panasonic',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned (Panasonic Holdings). Israeli companies registry searched and every candidate entity read live: no Panasonic Holdings entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Toshiba',
    company: 'Toshiba (appliances now Midea-owned Toshiba Lifestyle, China/Japan) (Japanese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/major-domestic-appliances/shop-all-mda/toshiba.html',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned (Toshiba (appliances now Midea-owned Toshiba Lifestyle, China/Japan)). Israeli companies registry searched and every candidate entity read live: no Toshiba (appliances now Midea-owned Toshiba Lifestyle, China/Japan) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Electrolux',
    company: 'Electrolux AB (Swedish)',
    tier: 'egypt-local-verified',
    source: 'https://www.amazon.eg/-/en/Electrolux-Automatic-Inverter-Ew6F5722Bb-manufacturer/dp/B08N12181J',
    checkedAt: '2026-12-04',
    note: 'NO. Swedish-owned (Electrolux AB). Israeli companies registry searched and every candidate entity read live: no Electrolux AB entity (candidates were name-collisions). No Israeli tie found. Egyptian retail confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Unionaire',
    company: 'Egyptian-owned (per its own site)',
    tier: 'egypt-local-verified',
    source: 'https://unionaire.com/ar/%d9%86%d8%a8%d8%b0%d8%a9-%d8%b9%d9%86%d8%a7/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-owned: Unionaire\'s own about page (read live) - Egyptian appliance manufacturer. Egyptian-owned = NO under the criteria. Brand-level basis; no share register reviewed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Motorola',
    company: 'Lenovo Group - registered Israeli subsidiaries Lenovo (Israel) Ltd (513646430) and Lenovo Global Technology Ltd (515514016)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/mobiles-tablets/mobile-phones/smartphones/b/motorola',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Motorola Mobility is Lenovo-owned; Lenovo has registered Israeli subsidiaries (513646430, 515514016, read live in BX137). The parent flips the brand. Egyptian retail at B.Tech. Other sources: https://www.israel.com/companies/513646430, https://www.israel.com/companies/515514016.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vivo',
    company: 'Vivo (BBK) (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/vivo.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Vivo (BBK)). Israeli companies registry searched and every candidate entity read live: no Vivo (BBK) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail at B.Tech confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Realme',
    company: 'Realme (BBK) (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/mobile-phones-smartphones/realme.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Realme (BBK)). Israeli companies registry searched and every candidate entity read live: no Realme (BBK) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail at B.Tech confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Honor',
    company: 'Honor Device Co (Shenzhen) (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/mobile-phones-smartphones/honor.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Honor Device Co (Shenzhen)). Israeli companies registry searched and every candidate entity read live: no Honor Device Co (Shenzhen) entity (candidates were name-collisions). No Israeli tie found. Egyptian retail at B.Tech confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Infinix',
    company: 'Transsion Holdings (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/ar/c/mobiles-tablets/mobile-phones/b/infinix',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Transsion Holdings). Israeli companies registry searched and every candidate entity read live: no Transsion Holdings entity (candidates were name-collisions). No Israeli tie found. Egyptian retail at B.Tech confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tecno',
    company: 'Transsion Holdings (Chinese)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/ar/mobile-phones-smartphones/tecno.html',
    checkedAt: '2026-12-04',
    note: 'NO. Chinese-owned (Transsion Holdings). Israeli companies registry searched and every candidate entity read live: no Transsion Holdings entity (candidates were name-collisions). No Israeli tie found. Egyptian retail at B.Tech confirmed.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nokia',
    company: 'Nokia Corporation (Finland) - registered Israeli subsidiary Nokia Solutions and Networks Israel Ltd (512897216)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512897216',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES. The earlier NO cleared HMD Global, the phone licensee, but the brand belongs to Nokia Corporation, which has a registered Israeli subsidiary: Nokia Solutions and Networks Israel Ltd, 512897216, Kfar Saba, incorporated 2000, active - re-read live today. Brand owner flips the brand, so YES. Matches BX141-CORR-007. Other sources: https://btech.com/en/moblies/mobile-phones-smartphones/smartphones/nokia.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'JBL',
    company: 'Harman International (US), a Samsung subsidiary - both routes boycotted',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/computer-laptop-gaming/audio/speakers/jbl.html',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality (Harman is American) and boycotted parent (Samsung owns Harman; Samsung has three registered Israeli subsidiaries, BX137). Egyptian retail at B.Tech.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'PlayStation',
    company: 'Sony Group - Sony Music Entertainment Israel Ltd (516352986)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://btech.com/en/c/gaming-area/consoles/playstation',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: PlayStation is Sony\'s console brand; Sony has a registered Israeli subsidiary (Sony Music Entertainment Israel Ltd, 516352986, read live). Egyptian retail at B.Tech. Other sources: https://www.israel.com/companies/516352986.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Xbox',
    company: 'Microsoft (US)',
    tier: 'us-parent-rule',
    source: 'https://btech.com/en/microsoft-xbox-seriesx-console-1tb-1644329577.html',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Microsoft is an American company. Boycotted under the US-nationality rule. Egyptian retail at B.Tech.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Beats',
    company: 'Apple Inc (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Beats-Studio-Pro-Headphones-Cancelling/dp/B0FHM61VTK',
    checkedAt: '2026-12-04',
    note: 'YES. Boycotted parent: Beats is Apple-owned; Apple is American. US-nationality rule. Egyptian retail on amazon.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nintendo',
    company: 'Nintendo Co (Japan) - registry searched, no Nintendo entity (candidates read live: collisions)',
    tier: 'egypt-local-verified',
    source: 'https://btech.com/en/c/gaming-area/consoles/nintendo-switch',
    checkedAt: '2026-12-04',
    note: 'NO. Japanese-owned (Nintendo Co, Kyoto). Israeli companies registry searched and every candidate read live: no Nintendo entity (Rinar Games etc. were collisions). No Israeli tie found. Egyptian retail at B.Tech.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Disney',
    company: 'The Walt Disney Company (US) - registered Israeli subsidiary The Walt Disney Company Israel Ltd (512889965)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Mattel-Disney-Pixar-Story-Interactables/dp/B0FK1LT1WG',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality AND registered Israeli subsidiary: The Walt Disney Company Israel Ltd (512889965), read live on the Israeli companies registry. Disney-branded products retail in Egypt on amazon.eg. Other sources: https://www.israel.com/companies/512889965.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Amazon Prime Video',
    company: 'Amazon (US)',
    tier: 'us-parent-rule',
    source: 'https://www.primevideo.com/',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality: Amazon is an American company (primevideo.com read live). Boycotted under the US-nationality rule. Available in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shahid',
    company: 'MBC Group (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://shahid.mbc.net/en',
    checkedAt: '2026-12-04',
    note: 'NO, Saudi-owned, verdict unchanged. Availability not verified to the new standard: the home page loads but no plan price is readable in the page text; the VIP plan page returned nothing. Needs the browser to read the EGP price.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'OSN',
    company: 'OSN (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.osn.com/en-eg',
    checkedAt: '2026-12-04',
    note: 'NO, UAE-owned, verdict unchanged. An Egyptian country page exists (osn.com/en-eg, titled OSNtv Egypt, read live 4 December 2026) but no plan price is readable in the page text. Needs the browser to read the EGP price before claiming availability.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Anghami',
    company: 'Anghami (Lebanon-founded, Abu Dhabi HQ)',
    tier: 'egypt-local-verified',
    source: 'https://anghami.com/en/plus',
    checkedAt: '2026-12-04',
    note: 'NO, Lebanese/UAE-owned, verdict unchanged. The Anghami Plus page returned nothing readable, so availability in Egypt is not verified to the new standard. Needs the browser.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Warner Music',
    company: 'Warner Music Group (US) - registered Israeli subsidiary Warner Music Israel Ltd (516593555)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.wmg.com/',
    checkedAt: '2026-12-04',
    note: 'YES. US nationality AND registered Israeli subsidiary: Warner Music Israel Ltd (516593555), read live on the Israeli companies registry. Found during the Spotify registry sweep. Other sources: https://www.israel.com/companies/516593555.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Caterpillar',
    company: 'BDS official campaign target',
    tier: 'albadeel-boycott-list',
    source: 'https://bdsmovement.net/make-an-impact',
    checkedAt: '2026-12-04',
    note: 'YES. Caterpillar is a long-standing BDS target (bdsmovement.net, read live). Egyptian presence via Mantrac (official Cat dealer, mantracgroup.com/en-eg). Other sources: https://www.mantracgroup.com/en-eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Facebook',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-04',
    note: 'YES. Owned by Meta Platforms, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Instagram',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-04',
    note: 'YES. Owned by Meta Platforms, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'WhatsApp',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.meta.com/about/company-info/',
    checkedAt: '2026-12-04',
    note: 'YES. Owned by Meta Platforms, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'YouTube',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://about.google/company-info/',
    checkedAt: '2026-12-04',
    note: 'YES. Owned by Google, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'X',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://en.wikipedia.org/wiki/X_Corp.',
    checkedAt: '2026-12-04',
    note: 'YES. X Corp. is an American company - US-nationality rule. (about.x.com did not load for citation; X Corp. ownership cited via Wikipedia.)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Snapchat',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.snap.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Snap Inc. is an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'LinkedIn',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.microsoft.com/en-us/about',
    checkedAt: '2026-12-04',
    note: 'YES. Owned by Microsoft, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TikTok',
    company: 'US company / registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516180353',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Tiktok Information Technologies Tel-Aviv Ltd (516180353, read live in the Israeli company register).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Telegram',
    company: 'Telegram FZ-LLC (Dubai) / Pavel Durov',
    tier: 'not-boycotted-verified',
    source: 'https://www.telegram.org/faq',
    checkedAt: '2026-12-04',
    note: 'NO. Dubai-based company founded by Pavel Durov (telegram.org/faq). Israeli registry search \'Telegram\' read live: all candidates are name-collisions (Text-Time Communication 515237139, Gilat Telecom Global 520041674, Telran Immediate Messages 514003631).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'SHEIN',
    company: 'Roadget Business Pte. Ltd. (Singapore) - SHEIN Group',
    tier: 'not-boycotted-verified',
    source: 'https://www.sheingroup.com/our-group',
    checkedAt: '2026-12-04',
    note: 'NO. Singapore-headquartered SHEIN Group (sheingroup.com). Israeli registry search \'Shein\' read live: all candidates are name-collisions (511094617, 511331241 Shemer-Shain, 515012854 Shaheen Fashion).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Temu',
    company: 'PDD Holdings',
    tier: 'owner-ruling',
    source: 'https://www.temu.com/about-temu.html',
    checkedAt: '2026-12-04',
    note: 'NO. Owned by PDD Holdings (temu.com/about). Israeli registry search \'Temu\' read live: all candidates are name-collisions (Tema Projects 512593450, Temcom 513861617, Tema Ad. 516454907). Owner ruling 04/12/2026 (Ahmed) supersedes the earlier NO: the brand is boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'AliExpress',
    company: 'Alibaba Group (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alibabagroup.com/en-US/about-alibaba-businesses-1747705938191581184',
    checkedAt: '2026-12-04',
    note: 'NO. Owned by Alibaba Group (alibabagroup.com). Israeli registry search \'Alibaba\' read live: all candidates are name-collisions (510772064, 510828338, 511157638).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Philadelphia',
    company: 'Kraft Heinz (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kraftheinz.com/philadelphia',
    checkedAt: '2026-12-04',
    note: 'YES. Kraft Heinz is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Kraft-Philadelphia-Light-Cream-Cheese/dp/B0849LJCLZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lurpak',
    company: 'Arla Foods (Denmark)',
    tier: 'egypt-local-verified',
    source: 'https://www.arla.com/our-brands/lurpak/',
    checkedAt: '2026-12-04',
    note: 'NO. Arla Foods is Danish (arla.com/our-brands/lurpak). Israeli registry search \'Arla\' read live earlier tonight: no matching entity (name-collisions only). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Lurpak-Butter-Block-Unsalted-200g/dp/B08LYFF8BD.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lindt',
    company: 'Lindt & Sprungli (Switzerland)',
    tier: 'egypt-local-verified',
    source: 'https://www.lindt-spruengli.com/company/history/',
    checkedAt: '2026-12-04',
    note: 'NO. Lindt & Sprungli is Swiss (official company history page). Israeli registry search \'Lindt\' read live earlier tonight: no matching entity. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Lindt-Excellence-Chocolate-Cocoa-Premium/dp/B07DP4T3LZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Under Armour',
    company: 'https://about.underarmour.com/en/our-company.html',
    tier: 'us-parent-rule',
    source: 'https://about.underarmour.com/en/our-company.html',
    checkedAt: '2026-12-04',
    note: 'YES. Under Armour is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Under-Armour-Short-Sleeve-T-Shirt-Medium/dp/B077ZXNCWP.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vans',
    company: 'https://www.vfc.com/brands',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-04',
    note: 'YES. Vans is a VF Corporation brand; VF is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Vans-VN000EYEBWW109500M-Classic-Slip-Whtchckerboard/dp/B000E7VPI0.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Timberland',
    company: 'https://www.vfc.com/brands',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-04',
    note: 'YES. Timberland is a VF Corporation brand (American). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Timberland-Premium-Waterproof-Boots-Nubuck/dp/B000VX6YRE.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'The North Face',
    company: 'https://www.vfc.com/brands',
    tier: 'us-parent-rule',
    source: 'https://www.vfc.com/brands',
    checkedAt: '2026-12-04',
    note: 'YES. The North Face is a VF Corporation brand (American). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/NORTH-FACE-Canyonlands-Shady-Heather-NPF/dp/B0CNC4NJYT.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ASICS',
    company: 'https://corp.asics.com/en/about_asics/',
    tier: 'egypt-local-verified',
    source: 'https://corp.asics.com/en/about_asics/',
    checkedAt: '2026-12-04',
    note: 'NO. ASICS Corporation is Japanese (corp.asics.com). Israeli registry search \'Asics\' read live: candidates are name-collisions (Asicserve 512747841, F.C.D. Asics 513150946). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/ASICS-Mens-Gel-Nimbus-26Sneaker-Black/dp/B0C68VD2LV.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fila',
    company: 'https://www.mistoholdings.com/group/eng/history.do',
    tier: 'egypt-local-verified',
    source: 'https://www.mistoholdings.com/group/eng/history.do',
    checkedAt: '2026-12-04',
    note: 'NO. Fila is owned by Misto Holdings (formerly Fila Holdings), South Korea (mistoholdings.com). Israeli registry search \'Fila\' read live: candidates are name-collisions (Pila Marketing Solutions 513504910, Fila Art and Craft 515804474). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Fila-Float-Running-Graphite-F01r00116-972-12/dp/B0D7WYBGB4.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MUJI',
    company: 'https://www.ryohin-keikaku.jp/corporate/overview',
    tier: 'egypt-local-verified',
    source: 'https://www.ryohin-keikaku.jp/corporate/overview',
    checkedAt: '2026-12-04',
    note: 'NO. MUJI is owned by Ryohin Keikaku Co., Japan (ryohin-keikaku.jp). Israeli registry search \'Muji\' read live: candidates are name-collisions (Studio Mu 513066241, Mugics 515724276, Mushi Enterprise 516609757). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/MUJI-Point-0-5mm-Black-color/dp/B00E1IBPGU.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mango',
    company: 'https://mangofashiongroup.com/en/about-us',
    tier: 'egypt-local-verified',
    source: 'https://mangofashiongroup.com/en/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Mango (Mango Fashion Group) is Spanish (mangofashiongroup.com). Israeli registry search \'Mango\' read live: candidates are name-collisions (Mango Investments 513669531, Mango Strategic Marketing 515111961, Mango R.P.M.V.M 516362670). Has Egyptian stores (shop.mango.com/eg store finder). Other sources: https://shop.mango.com/eg/en/help/stores/find-store.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Calvin Klein',
    company: 'PVH Corp. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pvh.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Calvin Klein is a PVH Corp. brand; PVH is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Calvin-Klein-Everyday-Essential-Leather/dp/B0DFQXKR1T.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Champion',
    company: 'Hanesbrands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.champion.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Champion is a Hanesbrands brand; Hanesbrands is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Champion-Mens-Classic-Jersey-Purple/dp/B01N1PRLGT.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Columbia',
    company: 'Columbia Sportswear Co. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.columbiasportswearcompany.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Columbia Sportswear is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Columbia-Declination-Trail-Athletic-Shirt/dp/B01GOV2UA6.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Marks & Spencer',
    company: 'Marks & Spencer plc (UK)',
    tier: 'egypt-local-verified',
    source: 'https://corporate.marksandspencer.com/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Marks & Spencer is British (corporate.marksandspencer.com). Israeli registry search \'Marks Spencer\' read live: candidates are name-collisions (512065475, Spencer Manufacturing 515659399, Marks Engineering 515817534). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Marks-Spencer-Stretch-Jeans-T171615SBLACK/dp/B0BN35FGVP.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Koton',
    company: 'Koton (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://kurumsal.koton.com.tr/en/about-us/general-information/',
    checkedAt: '2026-12-04',
    note: 'NO. Koton is Turkish (kurumsal.koton.com.tr). Israeli registry search \'Koton\' read live: candidates are name-collisions (Koton Yair law firm 515437069, Koton Yair Properties 516737723). Mall of Egypt store listing. Other sources: https://www.mallofegypt.com/ar/stores/koton.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Terranova',
    company: 'Teddy Group (Italy)',
    tier: 'egypt-local-verified',
    source: 'https://www.teddy.it/en-us/brands/terranova',
    checkedAt: '2026-12-04',
    note: 'NO. Terranova is a Teddy Group brand (Italy, teddy.it). Israeli registry search \'Terranova\' read live: candidates are name-collisions (513147066, 517066932). Egyptian store presence via fashyas directory. Other sources: https://www.fashyas.com/EG/Cairo/104320481837683/Terranova.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Louis Vuitton',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entity Louis Vuitton Ltd (لوي ויטון בע"מ, 512972811, Tel Aviv, incorporated 2000, active) read live in the Israeli company register; Louis Vuitton Malletier is an LVMH maison - boycotted parent flips the brand. Official LV store locator. Other sources: https://www.lvmh.com/en/our-maisons, https://eu.louisvuitton.com/eng-e1/stores.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dior',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. Dior is an LVMH maison; LVMH has a registered Israeli entity (Louis Vuitton Ltd 512972811, read live) - boycotted parent flips the brand. Dior has opened in Egypt (This Is Cairo). Other sources: https://www.lvmh.com/en/our-maisons, https://www.thisiscairo.com/en/20860/dior-has-officially-arrived-in-egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sephora',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. Sephora is an LVMH maison; LVMH has a registered Israeli entity (512972811) - boycotted parent flips the brand. Sephora has Egyptian stores (Cairo24 listing). Other sources: https://www.lvmh.com/en/our-maisons, https://www.cairo24.com/2507511.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ray-Ban',
    company: 'EssilorLuxottica (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entity Essilor Israeli Holdings Ltd (514522937, Jerusalem, active) read live; Ray-Ban is an EssilorLuxottica brand - boycotted parent flips. Retails in Egypt on amazon.eg. Other sources: https://www.essilorluxottica.com/en/brands/eyewear/, https://www.amazon.eg/-/en/Ray-Ban-Photochromic-Aviator-Sunglasses-Photochromatic/dp/B07Y65KF6V.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Oakley',
    company: 'EssilorLuxottica (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-04',
    note: 'YES. Oakley is an EssilorLuxottica brand; Essilor Israeli Holdings Ltd (514522937) read live - boycotted parent flips. Retails in Egypt on amazon.eg. Other sources: https://www.essilorluxottica.com/en/brands/eyewear/, https://www.amazon.eg/-/en/Oakley-OO9238-Squared-Rectangular-Sunglasses/dp/B00N57OIJ4.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fossil',
    company: 'Fossil Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.fossilgroup.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Fossil Group is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Fossil-Smartwatch-Customizable-Notifications-FTW7082/dp/B0BQVZQ9WP.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Michael Kors',
    company: 'Capri Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://capriholdings.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Michael Kors is owned by Capri Holdings, an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Michael-Kors-Nomad-Function-Contemporary/dp/B09GY21YZ5.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Guess',
    company: 'Guess?, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.guess.com/en-us/career-page.html',
    checkedAt: '2026-12-04',
    note: 'YES. Guess?, Inc. is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/GUESS-SMCAVILEA27-Guess-Calabria-Pouches/dp/B0C2FQ1MGB.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Timex',
    company: 'Timex Group (US)',
    tier: 'us-parent-rule',
    source: 'https://timexgroup.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'YES. Timex Group is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Timex-Reissue-Stainless-Bracelet-Silver/dp/B07VVMFTCJ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Casio',
    company: 'Casio Computer Co. (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.casio.co.jp/',
    checkedAt: '2026-12-04',
    note: 'NO. Casio is Japanese (casio.co.jp). Israeli registry search \'Casio\' read live: candidates are name-collisions (Caspi Aviation 511691438, Cashyo Online 516023686, Cas-Med 516720836). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Casio-DH-16-dh-16-desktop-calculator/dp/B07Z833S5N.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Citizen',
    company: 'Citizen Watch Co. (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.citizen.co.jp/global/index.html',
    checkedAt: '2026-12-04',
    note: 'NO. Citizen is Japanese (citizen.co.jp). Israeli registry search \'Citizen\' read live: candidates are name-collisions (513818492, Citizen Cafe 516069382). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Citizen-Eco-Drive-Stainless-Classic-Silver-Tone/dp/B004JKBEUM.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Seiko',
    company: 'Seiko Group (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.seiko.co.jp/en/group/',
    checkedAt: '2026-12-04',
    note: 'NO. Seiko is Japanese (seiko.co.jp). Israeli registry search \'Seiko\' read live: candidates are name-collisions (Keiko Holdings 513265678, Mori Seiki Israel 515327260, Seiko Sushi Wok 516436318). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Seiko-Automatic-Movement-Display-Strap-SRPD83K1/dp/B07WDJXS2H.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Swatch',
    company: 'Swatch Group (Switzerland)',
    tier: 'egypt-local-verified',
    source: 'https://www.swatchgroup.com/en/brands-companies',
    checkedAt: '2026-12-04',
    note: 'NO. Swatch is Swiss (swatchgroup.com). Israeli registry search \'Swatch\' read live: candidates are name-collisions (Switchup 515676583, Switch Insurance 516309093). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Swatch-Swiss-Quartz-Silicone-Spectrum/dp/B08BX67PPW.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rolex',
    company: 'Rolex SA / Wilsdorf Foundation (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.rolex.com/about-rolex',
    checkedAt: '2026-12-04',
    note: 'NO. Rolex SA is Swiss, owned by the Wilsdorf Foundation (rolex.com/about-rolex). Israeli registry search \'Rolex\' read live: candidates are a local watch importer (510610728), a local retailer \'The Masters - Rolexshops\' (512844986) and Orlando Watches (516193067) - none is Rolex SA; rejected as collisions. Official Cairo dealer listed on rolex.com. Other sources: https://www.rolex.com/en-us/rolex-dealers/felopateerpalace-665/rswi_3672-cairo-egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chanel',
    company: 'Chanel Ltd (France, Wertheimer family)',
    tier: 'egypt-local-verified',
    source: 'https://www.chanel.com/us/',
    checkedAt: '2026-12-04',
    note: 'NO. Chanel is French, privately owned by the Wertheimer family (chanel.com). Israeli registry search \'Chanel\' read live: candidates are name-collisions (Channel Investigations 516270592, Channel Economic Communication 516301314, Channel Image 516808680). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Chanel-Universelle-Compacte-Natural-Pressed/dp/B000ITQZIY.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Givenchy',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Givenchy-Couture-Parfum-100ml-Women/dp/B000E7SSF8.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Guerlain',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Mon-Guerlain-Parfum-Women-30ml/dp/B01N293J5N.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Benefit Cosmetics',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/BENEFIT-COSMETICS-dandelion-Details-brightening/dp/B000FBK5IQ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Make Up For Ever',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Make-Up-Ever-Foundation-Alabaster/dp/B0BM8Z7KR9.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kenzo',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Kenzo-Homme-EDP-100/dp/B098BC5XWD.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Marc Jacobs',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Marc-Jacobs-Daisy-Dream-100ml/dp/B00M4IVB4U.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bvlgari',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Bvlgari-Gemme-Tygar-100ml-unisex/dp/B07KDYXLMP.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fendi',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/FENDI-FIRENZE-100ml-WOMEN-DISCONTINUED/dp/B091JN21KC.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Celine',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/C%C3%A9line-Womens-CL41069-Sunglasses-Solid/dp/B000J1Q63U.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Loewe',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Loewe-Quizas-Pasion-Women-Toilette/dp/B098PLGH4K.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hublot',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/Hublot-Classic-Fusion-Automatic-Watch/dp/B00AZWYTVY.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TAG Heuer',
    company: 'LVMH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512972811',
    checkedAt: '2026-12-04',
    note: 'YES. LVMH maison; registered Israeli entity Louis Vuitton Ltd (512972811, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.lvmh.com/en/our-maisons, https://www.amazon.eg/-/en/TAG-Heuer-WAR211C-BA0782-Carrera-Automatic/dp/B00LZERKFS.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Persol',
    company: 'EssilorLuxottica (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-04',
    note: 'YES. EssilorLuxottica brand; registered Israeli entity Essilor Israeli Holdings Ltd (514522937, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.essilorluxottica.com/en/brands/eyewear/, https://www.amazon.eg/-/en/Persol-PO3310S-Aviator-Sunglasses-Havana/dp/B0BXJLJXJB.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vogue Eyewear',
    company: 'EssilorLuxottica (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514522937',
    checkedAt: '2026-12-04',
    note: 'YES. EssilorLuxottica brand; registered Israeli entity Essilor Israeli Holdings Ltd (514522937, read live) - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.essilorluxottica.com/en/brands/eyewear/, https://www.amazon.eg/-/en/Vogue-Butterfly-Prescription-Eyewear-Transparent/dp/B09GHDR1XH.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cleopatra',
    company: 'Be Cleopatra factory (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://factorya.net/be_cleopatra',
    checkedAt: '2026-12-04',
    note: 'NO. Be Cleopatra is an Egyptian detergents and cosmetics factory in Old Cairo (factorya.net factory page + company LinkedIn). Egyptian-owned = NO. Other sources: https://linkedin.com/company/becleopatra.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nespresso',
    company: 'Nestle (Switzerland)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.nestle.com/brands/coffee/nespresso',
    checkedAt: '2026-12-04',
    note: 'YES. Nespresso is a Nestle brand (nestle.com); Nestle is already boycotted - boycotted parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Nespresso-Original-Line-Capsules-Selection/dp/B084LZV7GH.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tylenol',
    company: 'Kenvue (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Tylenol is a Kenvue brand; Kenvue is American and already boycotted - parent flips the brand. Sold in Egypt (egyptdwa pharmacy listing). Other sources: https://egyptdwa.com/m/11790.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Benadryl',
    company: 'Kenvue (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Benadryl is a Kenvue brand; Kenvue is American and already boycotted - parent flips the brand. Sold in Egypt (egyptvitamins listing). Other sources: https://egyptvitamins.com/ar/product/benadryl-ultratabs-allergy-medicine-25-mg-diphenhydramine-hcl-antihistamine-tablets-for-cold-allergy-relief-of-symptoms-like-sneezing-runny-nose-itchy-eyes-throat-hay-fever-100-tablets/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Enfamil',
    company: 'Reckitt (UK, registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reckitt.com/us/our-brands/enfamil/',
    checkedAt: '2026-12-04',
    note: 'YES. Enfamil is a Reckitt brand (reckitt.com); Reckitt is already boycotted (Reckitt Benckiser Israel 512790908, read live in a previous batch) - parent flips the brand. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Enfamil-iron-Fer-Sol-Drops/dp/B00N6FYNPO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Canada Dry',
    company: 'Keurig Dr Pepper (US)',
    tier: 'us-parent-rule',
    source: 'https://canadadry.ca/',
    checkedAt: '2026-12-04',
    note: 'YES. Canada Dry is a Keurig Dr Pepper brand; KDP is an American company - US-nationality rule. Sold in Egypt (cstore-egy listing). Other sources: https://cstore-egy.com/nasrcity_store_en/canada-dry-ginger-ale-275-ml.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Moro',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Moro_(chocolate_bar)',
    checkedAt: '2026-12-04',
    note: 'YES. Moro\'s current owner is Mondelez International, an American company (Wikipedia + Mondelez Egypt press) - US-nationality rule. Sold in Egypt (amazon.eg Cadbury-Moro listing). Other sources: https://www.amazon.eg/-/en/Caramel-Coated-Covered-Chocolate-Cadbury/dp/B0FTMFK7HX.',
    tierSource: 'transcript'
  },
  {
    brand: 'Queen pasta',
    company: 'National Service Projects Organization (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.marefa.org/%D8%B4%D8%B1%D9%83%D8%A9_%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9_%D9%83%D9%88%D9%8A%D9%86',
    checkedAt: '2026-12-04',
    note: 'NO. Queen Pasta is an NSPO (Egyptian Armed Forces National Service Projects) company (marefa + almasryalyoum) - Egyptian state-owned = NO. Same category as Safi water (NSPO). Retails on amazon.eg. Other sources: https://www.amazon.eg/dp/B01A0ZQHBU.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Eti',
    company: 'Eti Gida (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://www.etietieti.com/company/group-companies/eti-gida',
    checkedAt: '2026-12-04',
    note: 'NO. Eti Gida is Turkish (etietieti.com). Israeli registry search \'Eti\' read live: candidates are name-collisions (Eti dental 510821861, Eti Bags 512712217, Eti Nails 516399094). Sold in Egypt (ubuy.com.eg brand page). Other sources: https://www.ubuy.com.eg/ar/brand/eti.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Solen',
    company: 'Solen Cikolata (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://www.solen.com.tr/',
    checkedAt: '2026-12-04',
    note: 'NO. Solen is Turkish (solen.com.tr). Israeli registry search \'Solen\' read live: candidates are name-collisions (510146285, 510950439, Solan Systems 516090818). Sold in Egypt (elmahalawystores). Other sources: https://elmahalawystores.com/product/%d8%b4%d9%88%d9%84%d9%86-%d8%a7%d9%88%d8%b2%d9%85%d9%88-%d8%b4%d9%8a%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d8%a7%d8%b4%d9%83%d8%a7%d9%84-30%d8%ac%d9%85.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nabulsi soap',
    company: 'Nabulsi Shaheen / Nablus Soap Co. (Palestine)',
    tier: 'egypt-local-verified',
    source: 'https://nabulsishaheen.com/products/nabulsi-shaheen-100-olive-oil-soap-125g-traditional-natural-soap',
    checkedAt: '2026-12-04',
    note: 'NO. Nablus soap is Palestinian-made (nabulsishaheen.com, the maker\'s own site; nablussoap.ps). Palestinian-owned = NO. Sold in Egypt (Al Mohamdy pharmacy). Other sources: https://almohamdypharmacy.com/product/%d8%b5%d8%a7%d8%a8%d9%88%d9%86-%d9%86%d8%a7%d8%a8%d9%84%d8%b3%d9%8a-%d8%b4%d8%a7%d9%87%d9%8a%d9%86-%d8%a8%d8%b2%d9%8a%d8%aa-%d8%a7%d9%84%d8%b2%d9%8a%d8%aa%d9%88%d9%86-100-125-%d8%ac%d9%85-%d9%84%d8%aa.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sinalco',
    company: 'Sinalco International (Germany)',
    tier: 'egypt-local-verified',
    source: 'https://sinalco.com/imprint/',
    checkedAt: '2026-12-04',
    note: 'NO. Sinalco is German (sinalco.com). Israeli registry search \'Sinalco\' read live: candidates are name-collisions (Sealco Engineering 512046566, Silco Pita Center 514368380, Celinco 516097136). Sold in Egypt (masry100x100). Other sources: https://masry100x100.com/shop/beverage/soft-drinks/%D8%B3%D9%8A%D9%86%D8%A7%D9%84%D9%83%D9%88/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dorco',
    company: 'Dorco Co. (South Korea)',
    tier: 'egypt-local-verified',
    source: 'https://www.dorco.co.kr/eng/main/',
    checkedAt: '2026-12-04',
    note: 'NO. Dorco is South Korean (dorco.co.kr). Israeli registry search \'Dorco\' read live: candidates are name-collisions (Dormeco 512064858, Dorico Bar 515702306, Dorbor Holdings 516450988). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Dorco-Pace-Worlds-System-Cartridges/dp/B016APMT9I.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lavazza',
    company: 'Luigi Lavazza S.p.A. (Italy)',
    tier: 'egypt-local-verified',
    source: 'https://www.lavazzagroup.com/en/who-we-are.html',
    checkedAt: '2026-12-04',
    note: 'NO. Lavazza is Italian, family-owned (lavazzagroup.com). Israeli registry search \'Lavazza\' read live: candidates are name-collisions (Lanova Italina Coffee 512949090, Arcaffe 513033555, Lavy Coffee 515345031). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Lavazza-Qualit%C3%A0-Ground-Coffee-Medium/dp/B0069K3K20.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Noon',
    company: 'Noon AD Holdings - Saudi PIF + Mohamed Alabbar (UAE/Saudi)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pif.gov.sa/en/our-investments/our-portfolio/noon-investment/',
    checkedAt: '2026-12-04',
    note: 'NO. Noon is backed by Saudi Arabia\'s PIF (official PIF portfolio page) and Mohamed Alabbar (UAE). Israeli registry search \'Noon\' read live: candidates are name-collisions (Noon Aesthetics 514720192, Mem.Shin.Noon 515419513, Noon Labs 515591063). Gulf-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cairo Poultry',
    company: 'Cairo Poultry Company (Egypt, EGX-listed)',
    tier: 'egypt-local-verified',
    source: 'https://www.cpg.com.eg/ar/',
    checkedAt: '2026-12-04',
    note: 'NO. Cairo Poultry (CPC) is an Egyptian EGX-listed company (own site cpg.com.eg + Forbes Middle East Egypt\'s Top 50 Listed Companies 2024). Egyptian-owned = NO. Other sources: https://www.forbesmiddleeast.com/ar/lists/egypts-top-50-listed-companies-2024/cairo-poultry-company-cpc/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Egyptian Bimbo',
    company: 'Bisco Misr - HSA Group (Yemen/Gulf)',
    tier: 'not-boycotted-verified',
    source: 'https://www.armagroupeg.com/bisco-masr/',
    checkedAt: '2026-12-04',
    note: 'NO. Bimbo is a Bisco Misr biscuit brand; Bisco Misr is now part of the HSA Group (Arma\'s official Bisco Misr page + HSA Group\'s own announcement). HSA (Hayel Saeed Anam) is Yemeni - not boycotted. (Bisco Misr itself was already corrected YES->NO in BX53; this rows the Bimbo brand explicitly.) Other sources: https://www.hsaglobal.com/ar/news/egyptian-food-company---bisco-misr.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al-Durra',
    company: 'Al-Durra family company (Jordan/Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://bashaier.net/companies-guide/7575/%D8%B4%D8%B1%D9%83%D8%A9-%D8%A7%D9%84%D8%AF%D8%B1%D8%A9-%D9%84%D9%84%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA-%D8%A7%D9%84%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9',
    checkedAt: '2026-12-04',
    note: 'NO. Al-Durra Food Products is the Al-Durra family company (bashaier company guide; foodtoday covers its new Egyptian factory). Arab family-owned, no Israeli/US/boycotted link - NO. Other sources: https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%A7%D9%84%D8%AF%D8%B1%D8%A9-%D9%84%D9%84%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA-%D8%A7%D9%84%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9-%D8%AA%D8%B3%D8%AA%D8%B9%D8%AF-%D9%84%D8%A7%D9%81%D8%AA%D8%AA%D8%A7%D8%AD-%D9%85%D8%B5%D9%86%D8%B9-%D8%AC%D8%AF%D9%8A%D8%AF-%D8%A8%D9%85%D8%B3%D8%A7%D8%AD%D8%A9-30-%D8%A3%D9%84%D9%81-%D9%85%D8%AA%D8%B1-%D9%88%D8%AA%D8%B5%D8%AF%D9%8A%D8%B1-%D9%85%D9%86%D8%AA%D8%AC%D8%A7%D8%AA%D9%87-%D8%A8%D9%86%D8%B3%D8%A8%D8%A9-100-36496.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bake Stix',
    company: 'Edita Food Industries (Egypt, EGX: EFID)',
    tier: 'egypt-local-verified',
    source: 'https://edita.com.eg/our-brands/bake-stix/',
    checkedAt: '2026-12-04',
    note: 'NO. Bake Stix is an Edita brand (edita.com.eg own brand page); Edita is Egyptian, already ruled NO in BX75.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Koki',
    company: 'Americana Group (Kuwait-origin, Dubai-based), Egyptian Americana brand',
    tier: 'egypt-boycott-americana',
    source: 'https://www.koki.com.eg/',
    checkedAt: '2026-12-04',
    note: 'YES. Corrects BX158-006, which marked Koki not boycotted. Koki\'s own Egyptian site and Americana\'s history page put the brand inside Americana Group, and the owner ruled Americana boycotted on 26 November, so the brand follows the group. No new price read for this row; the earlier row\'s shelf evidence stands. Other sources: https://www.americanafoods.com/our-history/.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sina Cola',
    company: 'Masrob / Sina Cola (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://sinacolaegy.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Sina Cola is an Egyptian soda brand (own about page, sinacolaegy.com, operating since 2008). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Siwa water',
    company: 'Siwa for Manufacturing & Development (Egypt, Marsa Matrouh)',
    tier: 'egypt-local-verified',
    source: 'https://www.madeinegyptgate.com/factories/%D8%B4%D8%B1%D9%83%D8%A9-%D8%B3%D9%8A%D9%88%D8%A9-%D9%84%D9%84%D8%AA%D8%B5%D9%86%D9%8A%D8%B9-%D9%88%D8%A7%D9%84%D8%AA%D9%86%D9%85%D9%8A%D8%A9/',
    checkedAt: '2026-12-04',
    note: 'NO. Siwa-branded water is made by Siwa for Manufacturing & Development, an Egyptian food company in Marsa Matrouh (Made in Egypt gate verified directory). Egyptian-owned = NO. Resolves the BX114 open question: Siwa is distinct from NSPO\'s Safi.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Royal Herbs',
    company: 'Royal Herbs (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://royalherbs.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Royal Herbs is Egyptian (own site + Egyptian export portal expoegypt.gov.eg listing). Egyptian-owned = NO. Other sources: http://www.expoegypt.gov.eg/co/%D8%B1%D9%88%D9%8A%D8%A7%D9%84-%D9%87%D9%8A%D8%B1%D8%A8%D8%B3.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'GSK',
    company: 'GSK plc (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Glaxosmithkline (Israel) Ltd (512896622, read live in the Israeli company register). Boycotted parent. Other sources: https://agpharmacies.com/brand/augmentin.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Augmentin',
    company: 'GSK plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-04',
    note: 'YES. Augmentin is a GSK brand; GSK has a registered Israeli subsidiary (512896622, read live) - boycotted parent flips the brand. Sold in Egypt (agpharmacies). Other sources: https://agpharmacies.com/brand/augmentin.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ventolin',
    company: 'GSK plc',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/512896622',
    checkedAt: '2026-12-04',
    note: 'YES. Ventolin is a GSK brand; boycotted parent (512896622) flips the brand. Widely sold in Egypt. Other sources: https://agpharmacies.com/brand/augmentin.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Novartis',
    company: 'Novartis AG (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515140994',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Novartis Israel Ltd (515140994, read live). Boycotted parent. Other sources: https://www.dawaagate.com/medicine/cataflam-50-mg-20-sugar-ctabs.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cataflam',
    company: 'Novartis AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515140994',
    checkedAt: '2026-12-04',
    note: 'YES. Cataflam is a Novartis brand; Novartis has a registered Israeli subsidiary (515140994, read live) - boycotted parent flips. Sold in Egypt (dawaagate). Other sources: https://www.dawaagate.com/medicine/cataflam-50-mg-20-sugar-ctabs.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sanofi',
    company: 'Sanofi SA (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Sanofi Israel Ltd (512645052, read live). Boycotted parent. Other sources: https://elsaeedpharmacyeg.com/product/telfast-120-mg-20tab.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Telfast',
    company: 'Sanofi SA',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-04',
    note: 'YES. Telfast is a Sanofi brand; Sanofi has a registered Israeli subsidiary (512645052, read live) - boycotted parent flips. Sold in Egypt (El Saeed Pharmacy). Other sources: https://elsaeedpharmacyeg.com/product/telfast-120-mg-20tab.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Flagyl',
    company: 'Sanofi SA',
    tier: 'owner-ruling',
    source: 'https://www.israel.com/companies/512645052',
    checkedAt: '2026-12-04',
    note: 'YES. Flagyl is a Sanofi brand; boycotted parent (512645052) flips the brand. Widely sold in Egypt. Other sources: https://elsaeedpharmacyeg.com/product/telfast-120-mg-20tab. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sandoz',
    company: 'Sandoz (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516691417',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Sandoz Pharmaceuticals Israel Ltd (516691417, read live). Boycotted company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bristol-Myers Squibb',
    company: 'Bristol-Myers Squibb (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512730821',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Bristol-Myers Squibb (Israel) Ltd (512730821, read live). Boycotted company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Novo Nordisk',
    company: 'Novo Nordisk (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511411142',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Novo Nordisk Ltd. (511411142, read live). Boycotted company (Ozempic/Victoza maker).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Claritin',
    company: 'Bayer AG',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514081256',
    checkedAt: '2026-12-04',
    note: 'YES. Claritin is a Bayer brand; Bayer has a registered Israeli subsidiary (514081256, read live in a previous batch) - boycotted parent flips the brand. Sold in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Brufen',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dawaagate.com/medicine/brufen-600mg-30-tab',
    checkedAt: '2026-12-04',
    note: 'YES. Brufen is an Abbott Laboratories brand; Abbott is an American company - US-nationality rule. Sold in Egypt (dawaagate).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Congestal',
    company: 'EIPICO (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.eipico.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Congestal is made by EIPICO, an Egyptian company (eipico.com.eg). Egyptian-owned = NO. Other sources: https://pharonline.com/dawa/congestal-10409.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cetal',
    company: 'CID - Chemical Industries Development (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cid-pharma.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Cetal is made by CID (Chemical Industries Development), an Egyptian pharmaceutical company (cid-pharma.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Amoun',
    company: 'Amoun Pharmaceutical (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.amoun.com/ar',
    checkedAt: '2026-12-04',
    note: 'NO. Amoun is an Egyptian pharmaceutical company (amoun.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Adol',
    company: 'Julphar (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://julphar.net/en',
    checkedAt: '2026-12-04',
    note: 'NO. Adol is a Julphar (Gulf Pharmaceutical Industries, UAE) brand (julphar.net). Gulf-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pfizer',
    company: 'Pfizer Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pfizer.com/news/media-resources/press-kits/corporate-media-kit',
    checkedAt: '2026-12-04',
    note: 'YES. Pfizer is an American company - US-nationality rule. Widely sold in Egypt (agpharmacies). Other sources: https://agpharmacies.com/product/viagra-100mg-4-f-c-tablets--9ae468ac-dd39-4e55-984c-f48d899ea0b5.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MSD',
    company: 'Merck & Co. / MSD (US)',
    tier: 'us-parent-rule',
    source: 'https://www.msd.com/company-overview/',
    checkedAt: '2026-12-04',
    note: 'YES. Merck & Co. (MSD) is an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Eli Lilly',
    company: 'Eli Lilly and Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.lilly.com/about',
    checkedAt: '2026-12-04',
    note: 'YES. Eli Lilly is an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'AstraZeneca',
    company: 'AstraZeneca plc (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514020551',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Astrazeneca (Israel) Ltd (514020551, read live). Boycotted parent. Other sources: https://pharonline.com/dawa/nexium-9433.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nexium',
    company: 'AstraZeneca plc',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514020551',
    checkedAt: '2026-12-04',
    note: 'YES. Nexium is an AstraZeneca brand; AstraZeneca has a registered Israeli subsidiary (514020551, read live) - boycotted parent flips. Sold in Egypt (pharonline). Other sources: https://pharonline.com/dawa/nexium-9433.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Roche',
    company: 'Roche Holding (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512702374',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Roche Pharmaceuticals (Israel) Ltd. (512702374, read live). Boycotted parent. Other sources: https://egyptdwa.com/m/26226.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Roaccutane',
    company: 'Roche Holding',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512702374',
    checkedAt: '2026-12-04',
    note: 'YES. Roaccutane is a Roche brand; Roche has a registered Israeli subsidiary (512702374, read live) - boycotted parent flips. Sold in Egypt (egyptdwa). Other sources: https://egyptdwa.com/m/26226.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hala oil',
    company: 'Arma Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.armagroupeg.com/ar/our_brands/%d9%87%d9%84%d8%a7/',
    checkedAt: '2026-12-04',
    note: 'NO. Hala is an Arma Group brand (Arma\'s official brand page). Arma is Egyptian (HSA Group) - NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Crystal oil',
    company: 'Arma Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.banker.news/130180',
    checkedAt: '2026-12-04',
    note: 'NO. Crystal oil is one of Arma Group\'s oil brands (banker.news: \'Arma and Savola raise prices\', Crystal listed under Arma). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sadia',
    company: 'BRF S.A. (Brazil)',
    tier: 'egypt-local-verified',
    source: 'https://www.sadia.com.br/',
    checkedAt: '2026-12-04',
    note: 'NO. Sadia is a BRF brand (Brazil, sadia.com.br). Not boycotted. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Sadia-Frozen-Chicken-1200-gm/dp/B01M254GYF.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Big Cola',
    company: 'AJE Group (Peru)',
    tier: 'egypt-local-verified',
    source: 'https://www.ajegroup.com/marca/big-cola/',
    checkedAt: '2026-12-04',
    note: 'NO. Big Cola is an AJE Group brand (Peru, ajegroup.com own brand page). Not boycotted. Sold in Egypt (Carrefour Egypt). Other sources: https://www.carrefouregypt.com/mafegy/ar/cola/big-cola-200m/p/533290.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fitness',
    company: 'Nestle (Switzerland)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.amazon.eg/-/en/Fitness-Nestle-Breakfast-Cereal-375g/dp/B00I1HQ850',
    checkedAt: '2026-12-04',
    note: 'YES. Fitness is a Nestle cereal brand (amazon.eg listing names Nestle); Nestle is already boycotted - boycotted parent flips the brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Protex',
    company: 'Colgate-Palmolive (US)',
    tier: 'us-parent-rule',
    source: 'https://www.colgatepalmolive.ro/brands/protex',
    checkedAt: '2026-12-04',
    note: 'YES. Protex is a Colgate-Palmolive brand (official brand page); Colgate-Palmolive is American - US-nationality rule. Sold in Egypt (ubuy.com.eg brand page). Other sources: https://www.ubuy.com.eg/ar/brand/protex.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tefal',
    company: 'Groupe SEB (France)',
    tier: 'egypt-local-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-04',
    note: 'NO. Tefal is a Groupe SEB brand (France, groupeseb.com). Israeli registry searches \'Groupe SEB\'/\'Tefal\' read live: all candidates are name-collisions (S.B. Group 514045954, Tchelet S.B 515435931, S.B Pro 516009875, Tefenplast 511032625, Tefal Investments 512974338). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Tefal-Tempo-Fry-Size-16-20-24/dp/B0B8DVSP59.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Luminarc',
    company: 'Arc International (France)',
    tier: 'egypt-local-verified',
    source: 'https://www.arc-intl.com/en/activities/consumer-goods/',
    checkedAt: '2026-12-04',
    note: 'NO. Luminarc is an Arc International brand (France, arc-intl.com). Israeli registry searches read live: all candidates are name-collisions (Arkas 512299850, M. Arka 513840157, Global Arc 514099449, Luminare 513901066, Luminarium 514608389, Luminar LTC 516168929). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Luminarc-Carina-46-Piece-Opalware-Dinner/dp/B07Y3G1DZJ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pasabahce',
    company: 'Sisecam (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://b2b.pasabahce.com/en/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Pasabahce is a Sisecam brand (Turkey, pasabahce.com). Israeli registry search \'Sisecam\' read live: candidates are name-collisions (Sisense 513587931, Sicamex 513997908). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Pasabahce-Bolero-Highball-Glass-Multicolor/dp/B09TTCXFWJ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pyrex',
    company: 'Instant Brands / Corelle Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://pyrexhome.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Pyrex is owned by Corelle Brands / Instant Brands, an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/pyrex-Heatproof-Glassware-Set-340SF01/dp/B091J8C7S7.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Indesit',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.indesit.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Indesit is owned by Whirlpool Corporation, an American company (indesit.com) - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Indesit-XWE-91483X-EU-Washing/dp/B00WJKE2WQ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Universal',
    company: 'Universal Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.universalgroup.org/ar/warranty',
    checkedAt: '2026-12-04',
    note: 'NO. Universal appliances are made by Universal Group, an Egyptian company (universalgroup.org). Egyptian-owned = NO. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Universal-Loading-Washing-Machine-Smart/dp/B091KM7L68.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'YORK',
    company: 'Johnson Controls (US)',
    tier: 'us-parent-rule',
    source: 'https://info.jci.com/york-equipment',
    checkedAt: '2026-12-04',
    note: 'YES. YORK is a Johnson Controls brand; JCI is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/YORK-ICEBERG-Split-31800-Conditioner/dp/B0BCKY82LV.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Trane',
    company: 'Trane Technologies (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tranetechnologies.com/en/index/company.html',
    checkedAt: '2026-12-04',
    note: 'YES. Trane Technologies is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/TRANE-CNT00531-Open-Temperature-Control/dp/B00ELNA6G0.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Whirlpool',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.whirlpoolcorp.com/our-company.html',
    checkedAt: '2026-12-04',
    note: 'YES. Whirlpool Corporation is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Whirlpool-freestanding-digital-refrigerator-liters/dp/B074T91G1T.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gree',
    company: 'Gree Electric Appliances (China)',
    tier: 'egypt-local-verified',
    source: 'https://www.gree.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Gree is Chinese (gree.com). Israeli registry search \'Gree\' read live: candidates are name-collisions (Grey Industries 515338788, G.R.E Investments 515715233, Greet and Green 516656394). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Gree-Inverter-Conditioner-Compressor-GWC12ATBXB-K6DNA1A/dp/B0GSKTWZYH.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Daikin',
    company: 'Daikin Industries (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.daikin.co.jp/',
    checkedAt: '2026-12-04',
    note: 'NO. Daikin is Japanese (daikin.co.jp). Israeli registry search \'Daikin\' read live: candidates are name-collisions (510010960, Auto Diak 511655185, Duek & Nizri 513223610). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Daikin-MC55VB-Electrostatic-Technology-Allergens/dp/B08VNLVFLT.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'White Point',
    company: 'White Point - El Abd (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://whitepointelabd.com/ar/',
    checkedAt: '2026-12-04',
    note: 'NO. White Point is an Egyptian brand (own site whitepointelabd.com). Egyptian-owned = NO. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/White-Point-WPR-463-Refrigerator/dp/B091NYKXC6.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'LEGO',
    company: 'LEGO Group (Denmark)',
    tier: 'egypt-local-verified',
    source: 'https://www.lego.com/en-us/aboutus/lego-group',
    checkedAt: '2026-12-04',
    note: 'NO. LEGO Group is Danish (lego.com/aboutus). Israeli registry search \'LEGO\' read live: candidates are name-collisions (Lego Food 515284768, Mariolego 515748093, Lego Technology Solutions 516822988). Has an Egyptian store (Cairo Festival City directory). Other sources: https://www.festivalcitymallcairo.com/home/whats-inside/shop/services_toys_and_hobbies/lego.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'HiPP',
    company: 'HiPP GmbH (Germany)',
    tier: 'egypt-local-verified',
    source: 'https://www.hipp.de/',
    checkedAt: '2026-12-04',
    note: 'NO. HiPP is German (hipp.de). Israeli registry search \'HiPP\' read live: candidates are name-collisions (Hipper Pharm 514699099, H.I.P. Engineering 514870963, Hipper Green Pharm 515721520). Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Sensitive-Parabens-Biodegradable-Packaging-recyclable/dp/B0B18FYDLT.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hasbro',
    company: 'Hasbro, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://corporate.hasbro.com/en-us',
    checkedAt: '2026-12-04',
    note: 'YES. Hasbro is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Hasbro-Transformers-Studio-Series-Megatron/dp/B0922R3PJC.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mattel',
    company: 'Mattel, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://about.mattel.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Mattel is an American company - US-nationality rule. Retails in Egypt on amazon.eg. Other sources: https://www.amazon.eg/-/en/Barbie-HTH66-Barbie%C2%AE-65th-Anniversary/dp/B0CMGBY44Y.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Osteocare',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'egypt-local-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Osteocare is a Vitabiotics brand (British, registry-clear). Sold in Egypt (dawaagate). Other sources: https://www.dawaagate.com/medicine/osteocare-30-tabs.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wellman',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'egypt-local-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Wellman/Wellwoman are Vitabiotics brands (British, registry-clear). Sold in Egypt (Magdy El Haddad pharmacy). Other sources: https://magdyelhaddad.com/ar/products/%D9%88%D9%8A%D9%84%D9%88%D9%85%D8%A7%D9%86-%D8%A7%D9%88%D8%B1%D8%AC%D9%8A%D9%86%D8%A7%D9%84-60%D9%82%D8%B1%D8%B5-60753.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Feroglobin',
    company: 'Vitabiotics Ltd (UK)',
    tier: 'egypt-local-verified',
    source: 'https://www.vitabiotics.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Feroglobin is a Vitabiotics brand (British, registry-clear). Sold in Egypt (dawaagate). Other sources: https://www.dawaagate.com/medicine/feroglobin-30-caps.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Seven Seas',
    company: 'Procter & Gamble (US)',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Seven Seas is a Procter & Gamble brand (P&G acquired it with Merck KGaA\'s consumer health unit); P&G is American and already boycotted - parent flips the brand. Sold in Egypt (Bayt El Dawa). Other sources: https://bayteldawa.com/products/seven-seas-multivitamin-60-capsules.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kiehl\'s',
    company: 'L\'Oreal SA',
    tier: 'albadeel-boycott-list',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-04',
    note: 'YES. Kiehl\'s is a L\'Oreal brand; boycotted parent (520041757) flips it. Retails on amazon.eg. Other sources: https://www.amazon.eg/dp/B00XDIHDDS.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'The Ordinary',
    company: 'The Estee Lauder Companies (US)',
    tier: 'us-parent-rule',
    source: 'https://theordinary.com/',
    checkedAt: '2026-12-04',
    note: 'YES. The Ordinary is owned by Estee Lauder (American) - US-nationality rule. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Ordinary-Niacinamide-10-Zinc-1/dp/B01MDTVZTZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Avon',
    company: 'Natura &Co (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.avon.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Avon is owned by Natura &Co (Brazil) since 2020 - not an American parent any more. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Avon-Nourishing-Cocoa-Butter-Lotion/dp/B00O7P4VFE.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oriflame',
    company: 'Oriflame Cosmetics (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oriflame.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Oriflame is Swedish (oriflame.com). Israeli registry search read live: candidates are name-collisions (Ofir Et Shel Pharm 511439903, Orit Mor Beauty 516562618, Orskin Cosmetics 516824158). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/ORIFLAME-Everlasting-Matte-Foundation-protection/dp/B09S8SJCD9.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'The Body Shop',
    company: 'Natura &Co (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.thebodyshop.com/',
    checkedAt: '2026-12-04',
    note: 'NO. The Body Shop is Brazilian-owned (Natura &Co). Israeli registry search \'Natura\' read live: candidates are name-collisions (Natura Design 512106006, Natura Holdings 515674133). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Body-Shop-Breathe-Weightless-Gel-Cream/dp/B09VCQK7H1.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shiseido',
    company: 'Shiseido Company (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.shiseido.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Shiseido is Japanese. Israeli registry search read live: candidates are name-collisions (Tropical Degil 511500761, Ein Gedi 511676306). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Shiseido-Ultimune-Power-Infusing-Concentrate/dp/B07H3DN2N7.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Prada Beauty',
    company: 'L\'Oreal SA (Prada beauty licence)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041757',
    checkedAt: '2026-12-04',
    note: 'YES. Prada Beauty is a L\'Oreal-licensed line; L\'Oreal has a registered Israeli subsidiary (520041757) - boycotted parent flips the licensed brand. Other sources: https://www.loreal.com/en/egypt/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Extra',
    company: 'Mars Wrigley (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands/mars-snacking',
    checkedAt: '2026-12-04',
    note: 'YES. Extra is a Mars Wrigley brand; Mars Wrigley has a registered Israeli subsidiary (512478041, read live in an earlier batch) - boycotted parent flips the brand. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Extra-mint-Gum-84-piece/dp/B00J3TSD94.',
    tierSource: 'transcript'
  },
  {
    brand: 'Orbit',
    company: 'Mars Wrigley (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands/mars-snacking',
    checkedAt: '2026-12-04',
    note: 'YES. Orbit is a Mars Wrigley brand (mars.com own brands page); Mars Wrigley is boycotted (512478041) - parent flips the brand. Sold in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Band-Aid',
    company: 'Kenvue (US, ex-Johnson & Johnson)',
    tier: 'us-parent-rule',
    source: 'https://www.kenvue.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Band-Aid is a Kenvue brand; Kenvue is American (ex-J&J consumer) and already ruled YES - US-nationality rule. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/BAND-AID-Hydrocolloid-Advanced-Waterproof-Adhesive/dp/B0G227RM3L.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pond\'s',
    company: 'Unilever (UK/Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Pond\'s is a Unilever brand; Unilever is already boycotted - parent flips the brand. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Ponds-Hydra-Active-Moisturizing-Hyaluronic/dp/B08KJKMQ8P.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Glow & Lovely',
    company: 'Unilever (UK/Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Glow & Lovely (formerly Fair & Lovely) is a Unilever brand; Unilever is boycotted - parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Formerly-Lovely-Glow-Advanced-Vitamin/dp/B09CDVWRP4.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Whisper',
    company: 'Procter & Gamble (US)',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Whisper is P&G\'s Always brand name in Egypt/Asia; P&G is American and boycotted - parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Whisper-Ultra-Soft-Sanitary-XL/dp/B07HS687TN.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Alpro',
    company: 'Danone SA',
    tier: 'albadeel-boycott-list',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Alpro is a Danone brand; boycotted parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Alpro-almond-milk-unsweetened-1l/dp/B00EGXX0SG.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nutrilon',
    company: 'Danone SA (Nutricia)',
    tier: 'owner-ruling',
    source: 'https://www.danone.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Nutrilon is Danone\'s Nutricia formula brand; boycotted parent flips. Formula range sold in Egypt. Other sources: https://www.amazon.eg/-/en/Nutrini-Drink-Powder-Vanilla-Flavour/dp/B08D9N9491. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Jif',
    company: 'Unilever (UK/Netherlands)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Jif is a Unilever brand; Unilever is boycotted by name - parent flips the brand. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Jif-Cream-Cleaner-Anti-Bacterial-500ml/dp/B07PJ74SLV.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Toilet Duck',
    company: 'S.C. Johnson & Son (US)',
    tier: 'us-parent-rule',
    source: 'https://www.scjohnson.com/en/brands',
    checkedAt: '2026-12-04',
    note: 'YES. Toilet Duck (Duck) is an S.C. Johnson brand; SC Johnson is American and already boycotted - parent flips. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Duck-Toilet-Liquid-Rimblock-Cleaner/dp/B015ZKLFHG.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vodafone Egypt',
    company: 'Vodafone Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vodafone.com/our-company',
    checkedAt: '2026-12-04',
    note: 'NO. Vodafone Group is British (vodafone.com). Israeli registry search \'Vodafone\' read live: candidates are unrelated (Verizon Israel 512840224, Deutsche Telekom BD 515062842, Bezeq 520031931). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Orange Egypt',
    company: 'Orange SA (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.orange.com/en/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Orange is French (orange.com). Checked BDS first as instructed: BDS\'s own pages record Orange as a DIVESTMENT SUCCESS, not a current target - \'Orange drops Israel affiliate following inspiring BDS campaign\' (6 Jan 2016, termination of the Partner Communications franchise) and the economic-boycott page lists Orange among companies that \'have all exited the Israeli market\'. Reuters (Jan 2016): Partner cuts last ties with Orange. Fully divested past presence = not boycotted under the criteria. Registry search also collision-only (Orange Aviation 512270216, Orange Forwarding 515413235, Orange Holdings 515633576). Other sources: https://bdsmovement.net/news/orange-drops-israel-affiliate-following-inspiring-bds-campaign, https://bdsmovement.net/economic-boycott, https://www.reuters.com/article/idUKKCN0VP1NM/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Etisalat',
    company: 'e& (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.eand.ae/en/c/etisalat-corporation.html',
    checkedAt: '2026-12-04',
    note: 'NO. Etisalat is Emirati (e&). Israeli registry search read live: candidates are collisions (Etia Capital 514983980, E-Travel Israel 515833556, Intelsat Israel 516011046).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'WE',
    company: 'Telecom Egypt (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://te.eg/en/personal/',
    checkedAt: '2026-12-04',
    note: 'NO. Telecom Egypt (WE) is Egyptian and state-owned (te.eg). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Otlob',
    company: 'Delivery Hero (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/about/',
    checkedAt: '2026-12-04',
    note: 'NO. Otlob is a Delivery Hero brand (Germany). Israeli registry search \'Delivery Hero\' read live: candidates are collisions (Herzliya Delivery 516311735, Deliverider 516351749, Delivery World 516531241).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Swvl',
    company: 'Swvl Holdings (Egypt/UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.swvl.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Swvl is an Egyptian-founded company (swvl.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'inDrive',
    company: 'inDrive (international, ex-Russian)',
    tier: 'not-boycotted-verified',
    source: 'https://indrive.com/company',
    checkedAt: '2026-12-04',
    note: 'NO. inDrive is a global ride-hailing company (indrive.com). Israeli registry search read live: candidates are collisions (In Direct Line 513283465, Prodrive 515282523, New Drive 516171949).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'DiDi',
    company: 'DiDi Global (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.didiglobal.com/',
    checkedAt: '2026-12-04',
    note: 'NO. DiDi is Chinese (didiglobal.com). Israeli registry search read live: candidates are collisions (Didi Industrial 514872761, Didi Primor 516339173, Didi Systems 516874666).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bosch',
    company: 'Robert Bosch GmbH (Germany) - registered Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515884294',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli subsidiary: Robert Bosch Technologies Israel Ltd (515884294, read live; own LinkedIn page il.linkedin.com/company/robert-bosch-technologies-israel). Boycotted company under the registered-subsidiary rule. Retails on amazon.eg. Other sources: https://il.linkedin.com/company/robert-bosch-technologies-israel, https://www.amazon.eg/dp/B091NZ8BZW.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'De\'Longhi',
    company: 'De\'Longhi Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.delonghigroup.com/en/group/profile',
    checkedAt: '2026-12-04',
    note: 'NO. De\'Longhi is Italian (delonghigroup.com). Israeli registry search read live: candidates are name-collisions (De-Toledo Diamonds 510961519, Longo Engineering 515199131, Dilong 516221579). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/DeLonghi-EC685-W-Dedica-Espresso-Machine/dp/B06X3ZWVZ7.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Black+Decker',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.stanleyblackanddecker.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Black+Decker is a Stanley Black & Decker brand; the company is American - US-nationality rule. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/BLACK-DECKER-Programmable-Electric-Pressure/dp/B096WKCP7T.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bosch home appliances',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515884294',
    checkedAt: '2026-12-04',
    note: 'YES. Bosch home appliances are made by BSH (Bosch group). Robert Bosch Technologies Israel Ltd (515884294, read live) is Bosch\'s own Israeli entity - registered-subsidiary rule. Official Egypt site bosch-home.com/eg. Other sources: https://www.bsh-group.com/products-brands/appliance-brands/, https://www.bosch-home.com/eg/ar/homepage/homepage.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Siemens home appliances',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Siemens home appliances are a BSH brand (bsh-group.com appliance brands), and Bosch has a registered Israeli subsidiary (515884294) - parent flips. (Siemens was already rowed YES in BX145-003 via the BDS Siemens campaign; this adds the BSH/Bosch basis.) Other sources: https://www.amazon.eg/-/en/HB572ABS3-ActiveClean-Pyrolysis-Self-Cleaning-CookControl10/dp/B0DH4Y2R7L.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gaggenau',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Gaggenau is a BSH brand (bsh-group.com appliance brands); BSH is Bosch\'s appliance company and Bosch has a registered Israeli subsidiary (515884294) - parent flips the brand. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NEFF',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. NEFF is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Thermador',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Thermador is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Balay',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Balay is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Constructa',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Constructa is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pitsos',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Pitsos is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Profilo',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Profilo is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Junker',
    company: 'BSH / Robert Bosch GmbH (registered Israeli subsidiary)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bsh-group.com/products-brands/appliance-brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Junker is a BSH brand (bsh-group.com appliance brands); Bosch registered Israeli subsidiary (515884294) - parent flips. Other sources: https://www.israel.com/companies/515884294.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mercedes-Benz',
    company: 'Mercedes-Benz Group (Germany) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515501302',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entity: Mercedes Benz Research & Development Tel Aviv Ltd (515501302, read live) - own Israeli operations. Boycotted. Official Egypt site mercedes-benz.com.eg. Other sources: https://www.mercedes-benz.com.eg/en.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Volkswagen',
    company: 'Volkswagen Group (Germany) - Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. \'Konnect With the Volkswagen Group Ltd\' (515802825, read live in the Israeli register) is the VW Group\'s own Israeli entity (Konnect innovation hub) - own operations in Israel. Official Egypt site vw-eg.com. Other sources: https://www.vw-eg.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MG',
    company: 'SAIC Motor (China) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515886539',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entity: Saic Motor Innovation Center (Israel) Ltd (515886539, read live) - SAIC\'s own Israeli operation. Official Egypt site mgmotor.com.eg. Other sources: https://www.mgmotor.com.eg/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Toyota',
    company: 'Toyota Motor Corporation (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://toyota.com.eg/en',
    checkedAt: '2026-12-04',
    note: 'NO. Toyota is Japanese. Israeli registry search read live: candidates are collisions (Japanauto Holdings 513713552, Toyota Towers 514552447). Egypt presence via official toyota.com.eg (importer model).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hyundai',
    company: 'Hyundai Motor Company (South Korea)',
    tier: 'egypt-local-verified',
    source: 'https://hyundai-egypt.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Hyundai is South Korean. Israeli registry search read live: candidates are local dealers/collisions (Galron Honda garage 511215196, Dorit Hyundai Eilat 511965154 - a dealer, not Hyundai\'s own entity). Official Egypt site hyundai-egypt.net.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nissan',
    company: 'Nissan Motor Co. (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://en.nissan.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Nissan is Japanese. Israeli registry search read live: collisions (Nissan Computers 511063489, Nissan Holdings 512291477, Nissan Medical 520040940). Official Egypt site nissan.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Renault',
    company: 'Renault Group (France)',
    tier: 'egypt-local-verified',
    source: 'https://renault.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Renault is French. Israeli registry search read live: collisions (Ronel Electronics 511421745, a Renault garage 511515348, Ronel Advanced 515586675). Official Egypt site renault.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'BMW',
    company: 'BMW Group (Germany)',
    tier: 'egypt-local-verified',
    source: 'https://www.bmw-egypt.com/en/index.html',
    checkedAt: '2026-12-04',
    note: 'NO. BMW is German. Israeli registry search read live: collisions (MB Motors 515480762, BM Chemie 515633824, BM Energy 516508843) - no BMW-owned Israeli entity found. Official Egypt site bmw-egypt.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Suzuki',
    company: 'Suzuki Motor Corporation (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://suzukiegypt.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Suzuki is Japanese. Israeli registry search read live: collisions (O.P. Suzuka 514393362, Ramot Suzuki Tower 516179009). Official Egypt site suzukiegypt.net.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mitsubishi',
    company: 'Mitsubishi Motors (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.mitsubishimotors-eg.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Mitsubishi Motors is Japanese. Israeli registry search read live: collisions (Japanauto 511013369, M.T.M. 511826687). Official Egypt site mitsubishimotors-eg.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'BYD',
    company: 'BYD Company (China)',
    tier: 'egypt-local-verified',
    source: 'https://www.byd-egypt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. BYD is Chinese. Israeli registry search read live: collisions (B.Y.D.S Investments 515864304, B.Y.D. Amudey Shlomo 516214244). Official Egypt site byd-egypt.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chery',
    company: 'Chery Automobile (China)',
    tier: 'egypt-local-verified',
    source: 'https://www.chery-eg.com/en/find_us',
    checkedAt: '2026-12-04',
    note: 'NO. Chery is Chinese. Israeli registry search read live: \'Debon Chery Ltd\' (514583780) is a local Chery dealer/import name, not Chery\'s own entity; Cherry Ecommerce 516963832 is unrelated. Official Egypt site chery-eg.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Peugeot',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.peugeot-eg.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Peugeot is a Stellantis brand; Stellantis is Dutch/French. Israeli registry search read live: collisions (Universal Motors Israel 510541253, D.L. Nordan 513148114, Vulcan Automotive 520036518) - importer model, no own entity. Official Egypt site peugeot-eg.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fiat',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.fiat.com.eg/en/tools/contattaci',
    checkedAt: '2026-12-04',
    note: 'NO. Fiat is a Stellantis brand; Stellantis is Dutch/French, registry-clear (collisions above). Official Egypt site fiat.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Opel',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.peugeot-eg.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Opel is a Stellantis brand; Stellantis registry-clear (collisions listed under Peugeot). Sold in Egypt through the Stellantis importer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Skoda',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. Skoda is a VW Group brand; \'Konnect With the Volkswagen Group Ltd\' (515802825, read live) is VW\'s own Israeli entity - parent flips the brand. Official Egypt site skoda-egypt.com. Other sources: https://www.skoda-egypt.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Porsche',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. Porsche is a VW Group brand; VW\'s own Israeli entity (515802825, read live) flips the parent and its brands. Official Egypt site porsche.com/middle-east/_egypt_. Other sources: https://www.porsche.com/middle-east/_egypt_/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Seat',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. Seat/Cupra are VW Group brands; VW\'s own Israeli entity (515802825, read live) - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bentley',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. Bentley is a VW Group brand; VW\'s own Israeli entity (515802825) - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lamborghini',
    company: 'Volkswagen Group (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515802825',
    checkedAt: '2026-12-04',
    note: 'YES. Lamborghini is a VW Group brand; VW\'s own Israeli entity (515802825) - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ford',
    company: 'Ford Motor Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.fordegypt.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ford is an American company - US-nationality rule. Official Egypt site fordegypt.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chevrolet',
    company: 'General Motors (US)',
    tier: 'us-parent-rule',
    source: 'https://www.chevroletarabia.com/eg-en',
    checkedAt: '2026-12-04',
    note: 'YES. Chevrolet is a GM brand; General Motors is American - US-nationality rule. Official Egypt site chevroletarabia.com/eg-en.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cadillac',
    company: 'General Motors (US)',
    tier: 'us-parent-rule',
    source: 'https://www.cadillacarabia.com/eg-en/',
    checkedAt: '2026-12-04',
    note: 'YES. Cadillac is a GM brand; GM is American - US-nationality rule. Official Egypt site cadillacarabia.com/eg-en.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tesla',
    company: 'Tesla, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://sayaratelyoum.com/tesla-egypt-prices-models-official-dealer',
    checkedAt: '2026-12-04',
    note: 'YES. Tesla is an American company - US-nationality rule. Sold in Egypt through an official dealer channel (Egyptian auto-press coverage).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jeep',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.jeep.com/eg/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Jeep is a Stellantis brand; Stellantis is Dutch/French and registry-clear (collisions under Peugeot in BX179). Official Egypt site jeep.com/eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dodge',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.dodge.com/eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Dodge is a Stellantis brand; Stellantis registry-clear. Official Egypt site dodge.com/eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Citroen',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.citroen-eg.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Citroen is a Stellantis brand; Stellantis registry-clear. Official Egypt site citroen-eg.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Alfa Romeo',
    company: 'Stellantis (Netherlands/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.alfaromeo.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Alfa Romeo is a Stellantis brand; Stellantis registry-clear. Official Egypt site alfaromeo.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MINI',
    company: 'BMW Group (Germany)',
    tier: 'egypt-local-verified',
    source: 'https://www.bmw-egypt.com/en/index.html',
    checkedAt: '2026-12-04',
    note: 'NO. MINI is a BMW Group brand; BMW is German and registry-clear (collisions in BX179). Sold in Egypt via the BMW importer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lexus',
    company: 'Toyota Motor Corporation (Japan)',
    tier: 'egypt-local-verified',
    source: 'https://www.lexus.com.eg/ar',
    checkedAt: '2026-12-04',
    note: 'NO. Lexus is Toyota\'s brand; Toyota is Japanese and registry-clear (collisions in BX179). Official Egypt site lexus.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Infiniti',
    company: 'Nissan Motor Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://en.nissan.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Infiniti is Nissan\'s brand; Nissan registry-clear (collisions in BX179).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Land Rover',
    company: 'JLR - Tata Motors (India)',
    tier: 'egypt-local-verified',
    source: 'https://www.landrover-egypt.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Land Rover is a JLR brand owned by Tata Motors (India). Israeli registry search \'Tata\' read live: collisions (Tata Technologies 516496239, Tata Kama 516827136). Official Egypt site landrover-egypt.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Geely',
    company: 'Geely Automobile (China)',
    tier: 'egypt-local-verified',
    source: 'https://www.geely.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Geely is Chinese. Israeli registry search read live: collisions (Jolly Motor Israel 512434770, Geely Habanim Eilat 516936580 - a local dealer name). Official Egypt site geely.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Changan',
    company: 'Changan Automobile (China)',
    tier: 'egypt-local-verified',
    source: 'https://changan.com.eg/en/landing/',
    checkedAt: '2026-12-04',
    note: 'NO. Changan is Chinese. Israeli registry search read live: collisions (Chang Ba 515190361, CRRC Changchun 515356244). Official Egypt site changan.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Haval',
    company: 'GWM - Great Wall Motor (China)',
    tier: 'egypt-local-verified',
    source: 'https://greatwall.eg/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Haval is GWM\'s brand (China). Israeli registry search \'Haval\' read live: collisions (P.SH.D. Hovalut 511760266, A.S.L Hovalot 515710523, Havel David 516170693). Official Egypt site greatwall.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jetour',
    company: 'Jetour (Chery group, China)',
    tier: 'egypt-local-verified',
    source: 'https://www.jetouregypt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Jetour is Chinese (Chery group). Israeli registry search read live: collisions (Jet Ways 514297845, Jeep Tour Oranit 516144722, Entertour 516772167). Official Egypt site jetouregypt.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Emirates',
    company: 'The Emirates Group (UAE) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516253515',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entity: Emirates Israel Ltd (516253515, read live in the Israeli register) - Emirates\' own Israeli company. Boycotted under the registered-subsidiary rule. Other sources: https://www.emirates.com/english/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Accor',
    company: 'Accor SA (France) - registered Israeli entity',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entities: Accor Israel Ltd (514774603) and Ibis & Pullman Jerusalem Hotels Management Ltd (515633360), both read live. Boycotted under the registered-subsidiary rule. Other sources: https://www.israel.com/companies/515633360.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Movenpick',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-04',
    note: 'YES. Moevenpick is an Accor brand; Accor has registered Israeli entities (514774603, 515633360, read live) - parent flips the brand. Hotels in Egypt (Cairo, Aswan, Luxor, Sharm).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rixos',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-04',
    note: 'YES. Rixos is an Accor brand; Accor registered Israeli entities (514774603) - parent flips. Rixos hotels operate in Egypt (Sharm, Makadi).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Novotel',
    company: 'Accor SA (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514774603',
    checkedAt: '2026-12-04',
    note: 'YES. All are Accor brands; Accor has registered Israeli entities (514774603, 515633360, read live) - parent flips the brands. All operate in Egypt. Other sources: https://www.israel.com/companies/515633360.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hilton',
    company: 'Hilton Worldwide (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hilton.com/en/',
    checkedAt: '2026-12-04',
    note: 'YES. Hilton is an American company - US-nationality rule. Operates in Egypt (Ramses Hilton, Hilton Pyramids, Red Sea resorts).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Marriott',
    company: 'Marriott International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.marriott.com/default.mi',
    checkedAt: '2026-12-04',
    note: 'YES. Marriott is an American company - US-nationality rule. Operates in Egypt (Cairo Marriott, Sheraton, Renaissance).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hyatt',
    company: 'Hyatt Hotels Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.hyatt.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Hyatt is an American company - US-nationality rule. Israeli registry search read live: collisions only (Fountain Hotels 512256629, Issta Hotels 514110824, Tyson Hotels 514152735).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wyndham',
    company: 'Wyndham Hotels & Resorts (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.wyndhamhotels.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Wyndham is an American company - US-nationality rule. (Registry hit \'Windiam Israel Ltd\' 513563403 not relied on.)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Best Western',
    company: 'Best Western Hotels & Resorts (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bestwestern.com/en_US.html',
    checkedAt: '2026-12-04',
    note: 'YES. Best Western is an American hotel group - US-nationality rule. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'EgyptAir',
    company: 'EgyptAir (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.egyptair.com/en/Pages/default.aspx/',
    checkedAt: '2026-12-04',
    note: 'NO. EgyptAir is Egyptian and state-owned - Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Air Cairo',
    company: 'Air Cairo (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://aircairo.com/en-eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Air Cairo is Egyptian (aircairo.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nile Air',
    company: 'Nile Air (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.nileair.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Nile Air is Egyptian (nileair.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'FlyEgypt',
    company: 'FlyEgypt (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.flyegypt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. FlyEgypt is Egyptian (flyegypt.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Qatar Airways',
    company: 'Qatar Airways (Qatar, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.qatarairways.com/en/homepage.html',
    checkedAt: '2026-12-04',
    note: 'NO. Qatar Airways is Qatari state-owned. Israeli registry search read live: only collision (Q Trade 2025 Ltd 516260213).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Etihad Airways',
    company: 'Etihad Airways (UAE, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.etihad.com/en-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Etihad is Emirati state-owned. Israeli registry search read live: collisions only (A.S-Etad 514913789, Etihad Sport 515536704).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Saudia',
    company: 'Saudia (Saudi Arabia, state-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://careers.saudia.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Saudia is Saudi state-owned. Israeli registry search read live: collisions only (510586985, Coating Technologies Saadi 515175529, Saida Resorts 516703667).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Turkish Airlines',
    company: 'Turkish Airlines (Turkey, state-owned majority)',
    tier: 'not-boycotted-verified',
    source: 'https://www.turkishairlines.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish Airlines is Turkish (state-majority). Not boycotted under the criteria.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'IHG',
    company: 'InterContinental Hotels Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ihg.com/hotels/us/en/reservation',
    checkedAt: '2026-12-04',
    note: 'NO. IHG is British. Israeli registry search read live: collisions only (Israel Canada Hotels 511809832, Club Hotels International 520036286). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Steigenberger',
    company: 'H-R International (Germany)',
    tier: 'egypt-local-verified',
    source: 'https://hrewards.com/en/steigenberger-hotels-resorts',
    checkedAt: '2026-12-04',
    note: 'NO. Steigenberger is a German hotel brand (H-R International). Not boycotted. Hotels in Egypt (Cairo, Luxor, Red Sea).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rotana',
    company: 'Rotana Hotel Management (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.rotana.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Rotana is Emirati. Israeli registry search read live: only collision (Rotana Tobacco & Hookahs 515454510). Hotels in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jaz Hotels',
    company: 'Travco Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://travco.com/en/affiliated-companies/jaz-hotel-group',
    checkedAt: '2026-12-04',
    note: 'NO. Jaz is the Travco Group\'s hotel brand - Egyptian (travco.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sunrise Resorts',
    company: 'Sunrise Resorts & Cruises (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.sunrise-resorts.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Sunrise is an Egyptian hotel group (sunrise-resorts.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pickalbatros',
    company: 'Pickalbatros Hotels (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.pickalbatros.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Pickalbatros is an Egyptian hotel group (pickalbatros.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tolip Hotels',
    company: 'Tolip Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://tolipgroup.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Tolip is an Egyptian hotel group (tolipgroup.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pyramisa',
    company: 'Pyramisa Hotels (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.pyramisahotels.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Pyramisa is an Egyptian hotel group (pyramisahotels.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Agoda',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/agoda/',
    checkedAt: '2026-12-04',
    note: 'YES. Agoda is a Booking Holdings brand (bookingholdings.com); Booking Holdings is American and Booking.com is already rowed YES - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Priceline',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/priceline/',
    checkedAt: '2026-12-04',
    note: 'YES. Priceline is Booking Holdings\' flagship brand; American parent, already boycotted - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'KAYAK',
    company: 'Booking Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bookingholdings.com/brands/kayak/',
    checkedAt: '2026-12-04',
    note: 'YES. KAYAK is a Booking Holdings brand; American parent - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Trivago',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://company.trivago.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Trivago is an Expedia Group company (company.trivago.com); Expedia is American and already rowed YES - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hotels.com',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hotels.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Hotels.com is an Expedia Group brand; American parent, already boycotted - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vrbo',
    company: 'Expedia Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vrbo.com/lp/b/about',
    checkedAt: '2026-12-04',
    note: 'YES. Vrbo is an Expedia Group brand (own about page); American parent - parent flips.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hertz',
    company: 'Hertz Global Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hertz.com/us/en',
    checkedAt: '2026-12-04',
    note: 'YES. Hertz is an American car-rental company - US-nationality rule. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Budget',
    company: 'Avis Budget Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.avis.com/en/home',
    checkedAt: '2026-12-04',
    note: 'YES. Budget is an Avis Budget Group brand; Avis is American and already rowed YES - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Trip.com',
    company: 'Trip.com Group (China)',
    tier: 'not-boycotted-verified',
    source: 'https://group.trip.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Trip.com is Chinese (group.trip.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Glovo',
    company: 'Delivery Hero (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.deliveryhero.com/brands/glovo/',
    checkedAt: '2026-12-04',
    note: 'NO. Glovo is a Delivery Hero brand (Germany); Delivery Hero is registry-clear (collisions in BX176). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sixt',
    company: 'Sixt SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://about.sixt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Sixt is German (about.sixt.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Europcar',
    company: 'Europcar Mobility Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.europcar-mobility-group.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Europcar is French (europcar-mobility-group.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pepsodent',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.unilever.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. Pepsodent is a Unilever brand; Unilever is boycotted by name - parent flips. Sold in Egypt (Carrefour Egypt oral-care category). Other sources: https://www.carrefouregypt.com/mafegy/en/c/NFEGY2010000. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Sting',
    company: 'PepsiCo (US)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.stingenergy.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Sting is a PepsiCo energy brand (stingenergy.com); PepsiCo is boycotted - parent flips the brand. Retails in Egypt (Carrefour Egypt product page). Other sources: https://www.carrefouregypt.com/mafegy/ar/energy-drinks/sting-energy-drink-malt-275m/p/685052.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hell',
    company: 'Hell Energy (Hungary)',
    tier: 'egypt-local-verified',
    source: 'https://www.hellenergy.com/hu/rolunk/',
    checkedAt: '2026-12-04',
    note: 'NO. Hell Energy is Hungarian (hellenergy.com). Israeli registry search read live: collisions only (HM Energy 513219014, Hulda Energy 515251221, Up-Hill Energy 515915601). Retails in Egypt. Other sources: https://mahmoudelfar.com/products/%D9%87%D9%8A%D9%84-%D9%85%D8%B4%D8%B1%D9%88%D8%A8-%D8%B7%D8%A7%D9%82%D9%87-%D9%83%D9%84%D8%A7%D8%B3%D9%8A%D9%83-250-%D9%85%D9%84-5999884034469.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mega ice cream',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.talabat.com/ar/egypt/talabat-mart/product/%D9%86%D8%B3%D8%AA%D9%84%D9%87-%D9%85%D9%8A%D8%AC%D8%A7-%D8%A2%D9%8A%D8%B3-%D9%83%D8%B1%D9%8A%D9%85-%D8%B4%D9%88%D9%83%D9%88%D9%84%D8%A7%D8%AA%D8%A9-%D8%B9%D9%84%D9%89-%D8%B9%D8%B5%D8%A7%D8%8C-95-%D9%85%D9%84/s/900297',
    checkedAt: '2026-12-04',
    note: 'YES. Mega ice cream is sold in Egypt as a Nestle product (Talabat Egypt lists \'Nestle Mega ice cream\' chocolate and vanilla sticks); Nestle is already boycotted - parent flips the brand. Resolves the earlier secondary-source park. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Google Pixel',
    company: 'Google LLC (US)',
    tier: 'us-parent-rule',
    source: 'https://store.google.com/us/?hl=en-US',
    checkedAt: '2026-12-04',
    note: 'YES. Pixel is Google\'s phone line; Google is an American company - US-nationality rule. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Google-Pixel-Smartphone-Assistant-Fast-Charging/dp/B0FFTV1LXZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bose',
    company: 'Bose Corporation (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bose.com/about',
    checkedAt: '2026-12-04',
    note: 'YES. Bose is an American company - US-nationality rule. Israeli registry search read live: collisions only (Rubi Boss 511269854, Boss Advanced Technologies 513180489). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Bose-Smart-Soundbar-Dolby-assistant/dp/B09PLT1886.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'OnePlus',
    company: 'OnePlus / BBK Electronics (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.oneplus.com/global',
    checkedAt: '2026-12-04',
    note: 'NO. OnePlus is Chinese (BBK group). Israeli registry search read live: collisions only (One Computer Systems 512909425, Phone Plus 513590489, One Software 520034695). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/OnePlus-15-Violet-International-Version/dp/B0FXM222QZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Anker',
    company: 'Anker Innovations (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.anker-in.com/?locale=en',
    checkedAt: '2026-12-04',
    note: 'NO. Anker Innovations is Chinese (anker-in.com). Israeli registry search read live: collisions only (Anchor Team 513589309, Yaakov Anker 514695493, Ankor Insurance 516687407). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Anker-Charging-Battery-Samsung-MacBook/dp/B0DSZF8HNJ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ralph Lauren',
    company: 'Ralph Lauren Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ralphlauren.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ralph Lauren is an American company - US-nationality rule. Sold in Egypt through retail (Cairo Festival City, Mall of Egypt).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Coach',
    company: 'Tapestry, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coach.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Coach is a Tapestry brand; Tapestry is American - US-nationality rule. Sold in Egypt through retail.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gap',
    company: 'Gap Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.gap.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Gap Inc. is an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lacoste',
    company: 'MF Brands Group (Switzerland/France)',
    tier: 'egypt-local-verified',
    source: 'https://www.lacoste.com.eg/en/home',
    checkedAt: '2026-12-04',
    note: 'NO. Lacoste is owned by MF Brands Group (Swiss). Israeli registry search read live: collisions only (Bigood Haofna Lacol 512517475, Lace Lingerie 513239921). Official Egypt site lacoste.com.eg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Diesel',
    company: 'OTB Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://diesel.com/en-us/diesel/about-diesel.html',
    checkedAt: '2026-12-04',
    note: 'NO. Diesel is an OTB Group brand (Italy, diesel.com own about page). Israeli registry search read live: collisions only (diesel-fuel companies 510176316, Diesel Haifa Garage 514167758, Metro Diesel 514479872).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Uniqlo',
    company: 'Fast Retailing (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.uniqlo.com/us/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Uniqlo is Japanese (Fast Retailing). Already registry-clear from an earlier pass; official site uniqlo.com.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Primark',
    company: 'Associated British Foods (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.primark.com/en-us',
    checkedAt: '2026-12-04',
    note: 'NO. Primark is British (part of Associated British Foods, primark.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'C&A',
    company: 'C&A (Belgium/Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.c-and-a.com/eu/en/shop',
    checkedAt: '2026-12-04',
    note: 'NO. C&A is a Dutch/Belgian retailer (c-and-a.com). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Splash',
    company: 'Landmark Group (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://helpeg.babyshopstores.com/en/support/solutions/folders/44001228847',
    checkedAt: '2026-12-04',
    note: 'NO. Splash, Babyshop, Max Fashion, Centrepoint and Home Centre are Landmark Group brands (UAE). Gulf-owned = NO. All operate in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Five Guys',
    company: 'Five Guys Enterprises (US)',
    tier: 'us-parent-rule',
    source: 'https://www.talabat.com/egypt/restaurant/680271/five-guys-assiut-university?aid=7242',
    checkedAt: '2026-12-04',
    note: 'YES. Five Guys is an American chain - US-nationality rule. Operating in Egypt (Talabat listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pizza Inn',
    company: 'Pizza Inn (US)',
    tier: 'us-parent-rule',
    source: 'https://www.menuegypt.com/pizza-inn',
    checkedAt: '2026-12-04',
    note: 'YES. Pizza Inn is an American chain - US-nationality rule. Operating in Egypt (Menu Egypt listing).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Beano\'s',
    company: 'Beano\'s (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.mallofegypt.com/en/dine/beanos-caf',
    checkedAt: '2026-12-04',
    note: 'NO. Beano\'s is an Egyptian cafe chain (Mall of Egypt dining directory). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tim Hortons',
    company: 'Restaurant Brands International (Canada)',
    tier: 'egypt-local-verified',
    source: 'https://linkedin.com/company/tim-hortons-mena',
    checkedAt: '2026-12-04',
    note: 'NO. Tim Hortons is Canadian (RBI). Israeli registry search read live: collisions only (Burgers Bar 513563494, T.I.M Pizza 516104478, Timo Italiano 516631538). Operates in Egypt (Tim Hortons MENA).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nando\'s',
    company: 'Nando\'s (South Africa)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nandos.com/world/',
    checkedAt: '2026-12-04',
    note: 'NO. Nando\'s is South African (nandos.com). Israeli registry search read live: collisions only (Nando Nadlan 515304939, Nando Technologies 515994192).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'illy',
    company: 'illycaffe (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.illy.com/en-us',
    checkedAt: '2026-12-04',
    note: 'NO. illy is Italian. Israeli registry search read live: collisions only (Eli Lilly Israel 512462847, Illy Fitness 514271600, A. Illy Finance 515564649).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Barclays',
    company: 'Barclays plc (UK) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515501807',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entities: Barclays Israel Holdings Ltd (515501807) and Barclays Dead Sea Ltd (515501245), both read live. Registered-subsidiary rule. Other sources: https://www.israel.com/companies/515501245, https://home.barclays/who-we-are/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Deutsche Bank',
    company: 'Deutsche Bank AG (Germany) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512046053',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entities: Deutsche Securities Israel Ltd (512046053), Deutsche Global Markets Ltd (512874538), Deutsche Capital Ltd (515179158), read live. Registered-subsidiary rule. Other sources: https://www.db.com/who-we-are/index?language_id=1.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'UBS',
    company: 'UBS Group (Switzerland) - registered Israeli entities',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512515081',
    checkedAt: '2026-12-04',
    note: 'YES. Registered Israeli entities: U.B.S Securities Israel Ltd (512515081) and U.B.S. Wealth Management Israel Ltd (514345990), read live. Registered-subsidiary rule. Other sources: https://www.ubs.com/global/en.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Citibank',
    company: 'Citigroup (US)',
    tier: 'us-parent-rule',
    source: 'https://www.citi.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Citigroup is American - US-nationality rule. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'J.P. Morgan',
    company: 'JPMorgan Chase (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515097582',
    checkedAt: '2026-12-04',
    note: 'YES. JPMorgan Chase is American; also has J.P. Morgan Israel Limited (515097582, read live). US-nationality rule. Other sources: https://www.jpmorganchase.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bank of America',
    company: 'Bank of America Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bankofamerica.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Bank of America is American - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Morgan Stanley',
    company: 'Morgan Stanley (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513065219',
    checkedAt: '2026-12-04',
    note: 'YES. Morgan Stanley is American; also has Morgan Stanley (Israel) Limited (513065219, read live). US-nationality rule. Other sources: https://www.morganstanley.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Goldman Sachs',
    company: 'The Goldman Sachs Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.goldmansachs.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Goldman Sachs is American - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Visa',
    company: 'Visa Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.visa.com/en-us',
    checkedAt: '2026-12-04',
    note: 'YES. Visa is an American company - US-nationality rule. Cards issued across Egyptian banks.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mastercard',
    company: 'Mastercard Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mastercard.com/us/en.html',
    checkedAt: '2026-12-04',
    note: 'YES. Mastercard is American - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'PayPal',
    company: 'PayPal Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.paypal.com/us/home',
    checkedAt: '2026-12-04',
    note: 'YES. PayPal is American - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'HSBC',
    company: 'HSBC Holdings (UK)',
    tier: 'egypt-local-verified',
    source: 'https://www.hsbc.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. HSBC is British. Israeli registry search read live: collisions only (H.B.S.C External Studies 514418987, H.S.C Holdings 515448157, H.S.G Finance 515673440). HSBC Egypt operates locally.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Standard Chartered',
    company: 'Standard Chartered plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sc.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Standard Chartered is British. Israeli registry search read live: no matching entity (results were Morgan Stanley/J.P. Morgan entities).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'QNB',
    company: 'QNB Group (Qatar)',
    tier: 'egypt-local-verified',
    source: 'https://www.qnb.com/sites/qnb/qnbqatar/page/en/en-home.html',
    checkedAt: '2026-12-04',
    note: 'NO. QNB is Qatari state-linked. Israeli registry search read live: collisions only (GNB Ventures 515247419, Q.N.P Communication 516158896, NBN 516983285). QNB Alahli operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Emirates NBD',
    company: 'Emirates NBD (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.emiratesnbd.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Emirates NBD is Emirati. Not boycotted. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ADIB',
    company: 'Abu Dhabi Islamic Bank (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.adib.ae/en',
    checkedAt: '2026-12-04',
    note: 'NO. ADIB is Emirati. Not boycotted. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bank Faisal',
    company: 'Faisal Islamic Bank (Egypt/Sudan)',
    tier: 'egypt-local-verified',
    source: 'https://www.faisalbank.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Faisal Bank Egypt is Egyptian-registered (faisalbank.com.eg). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Baraka Bank Egypt',
    company: 'Al Baraka Banking Group (Bahrain)',
    tier: 'egypt-local-verified',
    source: 'https://www.albaraka.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Al Baraka Bank Egypt is part of Bahrain\'s Al Baraka Group. Gulf-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bank Audi',
    company: 'Bank Audi (Lebanon)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bankaudi.com.lb/',
    checkedAt: '2026-12-04',
    note: 'NO. Bank Audi is Lebanese. Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NBK',
    company: 'National Bank of Kuwait (Kuwait)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nbk.com/',
    checkedAt: '2026-12-04',
    note: 'NO. NBK is Kuwaiti. Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mashreq',
    company: 'Mashreq (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mashreq.com/en/uae/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Mashreq is Emirati (mashreq.com own about page). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bank of Alexandria',
    company: 'Intesa Sanpaolo (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.alexbank.com/en/retail/our-group/who-we-are/',
    checkedAt: '2026-12-04',
    note: 'NO. Bank of Alexandria is owned by Intesa Sanpaolo (Italy, alexbank.com own group page); Intesa registry search read live: collisions only (Integra Holdings 514763002, Integra Pension 515492585, Intela Publishing 516109741). Italian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'National Bank of Egypt',
    company: 'National Bank of Egypt (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.nbe.com.eg/nbe/e/',
    checkedAt: '2026-12-04',
    note: 'NO. NBE is Egyptian state-owned (nbe.com.eg). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Banque Misr',
    company: 'Banque Misr (Egypt, state-owned)',
    tier: 'egypt-local-verified',
    source: 'https://www.banquemisr.com/?sc_lang=ar-EG.',
    checkedAt: '2026-12-04',
    note: 'NO. Banque Misr is Egyptian state-owned. Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'CIB Egypt',
    company: 'Commercial International Bank (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cibeg.com/en/institutional/enterprise-and-government-entities',
    checkedAt: '2026-12-04',
    note: 'NO. CIB is an Egyptian bank (cibeg.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fawry',
    company: 'Fawry (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.fawry.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Fawry is Egyptian (fawry.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Meeza',
    company: 'Meeza - Egyptian Banks Company (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://meeza-eg.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Meeza is the Egyptian national payment scheme (meeza-eg.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mo\'men',
    company: 'Mo\'men Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://momen-restaurant.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Mo\'men is an Egyptian restaurant chain (momen-restaurant.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Buffalo Burger',
    company: 'Buffalo Burger (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://buffaloburger.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Buffalo Burger is an Egyptian chain (buffaloburger.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pizza King',
    company: 'Pizza King Egypt (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pizzaking-eg.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Pizza King is an Egyptian chain (pizzaking-eg.com). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TBS - The Bakery Shop',
    company: 'TBS (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.tbsfresh.com/about-1',
    checkedAt: '2026-12-04',
    note: 'NO. TBS is an Egyptian bakery chain (tbsfresh.com own about page). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Spinneys Egypt',
    company: 'TRG (US, New York) - sale to RMBV North Africa Fund III signed Nov 2025, awaiting Egyptian Competition Authority clearance',
    tier: 'us-parent-rule',
    source: 'https://enterpriseam.com/egypt/2025/11/19/mid-market-investment-firm-rmbv-said-to-buy-spinneys-egypt-for-egp-2-5-bn/',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES, superseding BX267-CORR. The earlier notes treated the RMBV deal as completed; it is a signed agreement subject to Egyptian Competition Authority clearance, so the owner today is still the seller, TRG, an emerging-markets investor founded in New York in 2002. Present American ownership makes the row YES. When ECA clearance completes and RMBV\'s North Africa Fund III holds 100 percent, the row moves to NO - the integrator should keep it as a conditional. Other sources: https://www.foodbusinessmea.com/rmbv-fund-agrees-to-buy-retailer-spinneys-egypt-for-about-us-52-4m/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Metro Market',
    company: 'Mansour Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/retail/metro/',
    checkedAt: '2026-12-04',
    note: 'NO. Metro Market Egypt is a Mansour Group retail banner (Mansour Group\'s own MMD site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kheir Zaman',
    company: 'Mansour Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/kheir-zaman/',
    checkedAt: '2026-12-04',
    note: 'NO. Kheir Zaman is a Mansour Group retail banner (own MMD site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fathalla',
    company: 'Fathalla Markets (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.fathallamarket.com.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Fathalla is an Egyptian supermarket chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Awlad Ragab',
    company: 'Awlad Ragab (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.awladragab.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Awlad Ragab is an Egyptian chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gourmet',
    company: 'Gourmet Egypt (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://gourmetegypt.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Gourmet is an Egyptian food retailer (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lulu Hypermarket',
    company: 'Lulu Group International (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://www.luluhypermarket.com/en-eg',
    checkedAt: '2026-12-04',
    note: 'NO. Lulu is Emirati (Lulu Group International). Gulf-owned = NO. Operates in Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Alfa Market',
    company: 'Alfa Market (Lebanon/Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.linkedin.com/company/alfa-market-eg',
    checkedAt: '2026-12-04',
    note: 'NO. Alfa Market is a Lebanese-origin grocery chain operating in Egypt (company page). Not boycotted.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Choithram',
    company: 'Choithram Group (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://choithramsgcc.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Choithram is a UAE-based grocery group. Gulf-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Ezaby Pharmacies',
    company: 'El Ezaby (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://elezabypharmacy.com/',
    checkedAt: '2026-12-04',
    note: 'NO. El Ezaby is an Egyptian pharmacy chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Seif Pharmacies',
    company: 'Seif Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://seif-online.com/en/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Seif is an Egyptian pharmacy chain (own about page). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vezeeta',
    company: 'Vezeeta (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.vezeeta.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Vezeeta is an Egyptian health platform (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yodawy',
    company: 'Yodawy (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.yodawy.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Yodawy is an Egyptian pharmacy-delivery platform. Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chefaa',
    company: 'Chefaa (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://chefaa.com/eg-en',
    checkedAt: '2026-12-04',
    note: 'NO. Chefaa is an Egyptian health platform. Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dar Al Fouad',
    company: 'Alameda Healthcare (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://alameda-hc.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Dar Al Fouad is part of Alameda Healthcare, an Egyptian hospital group (own sites). Egyptian-owned = NO. Other sources: https://daralfouadoctober.alameda-hc.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Mokhtabar',
    company: 'Al Mokhtabar Labs (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://almokhtabar.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Al Mokhtabar is an Egyptian lab chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Borg Labs',
    company: 'Al Borg Diagnostics (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://alborglab.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Al Borg is an Egyptian diagnostics chain (own site). Egyptian-owned = NO.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gold\'s Gym Egypt',
    company: 'Gold\'s Gym (US) franchise',
    tier: 'us-parent-rule',
    source: 'https://goldsgymegypt.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Gold\'s Gym is an American brand operating in Egypt under franchise - franchises of American brands are boycotted under the criteria.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Anytime Fitness Egypt',
    company: 'Anytime Fitness (US) franchise',
    tier: 'us-parent-rule',
    source: 'https://www.anytimefitness.com/locations/',
    checkedAt: '2026-12-04',
    note: 'YES. Anytime Fitness is an American gym franchise (anytimefitness.com); American franchise in Egypt = YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Corelle',
    company: 'Corelle Brands / Instant Brands (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://pyrexhome.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Corelle is a Corelle Brands (Instant Brands, American) brand - US-nationality rule. Israeli registry search read live: collisions only. Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Corelle-16-Piece-Vitrelle-Resistant-Service/dp/B000EGO44I.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ashley Furniture',
    company: 'Ashley Furniture Industries (US)',
    tier: 'us-parent-rule',
    source: 'https://www.amazon.eg/-/en/Signature-Design-Ashley-Macleary-Modern/dp/B09BDFTQF5',
    checkedAt: '2026-12-04',
    note: 'YES. Ashley Furniture is an American company - US-nationality rule. Registry collisions only (Ashley diamonds 511501215, Ashlei Isr 512763558). Retails on amazon.eg. Other sources: https://www.israel.com/companies/511501215.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Moulinex',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-04',
    note: 'NO. Moulinex is a Groupe SEB brand (France) - same parent as Tefal (already NO). Registry search read live: collisions only (Lumilex 513763409, Luminex 514814797). Other sources: https://www.amazon.eg/-/en/Rowenta-QR1411U1-Professional-Steamer-Adjustable/dp/B084JJHHNZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rowenta',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-04',
    note: 'NO. Rowenta is a Groupe SEB brand (France); SEB is registry-clear (collisions: Rokoa 510526577, A. Rosenthal 511541641). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Rowenta-QR1411U1-Professional-Steamer-Adjustable/dp/B084JJHHNZ.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Krups',
    company: 'Groupe SEB (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.groupeseb.com/en/tefal',
    checkedAt: '2026-12-04',
    note: 'NO. Krups is a Groupe SEB brand (France); registry-clear (collisions: Rachel Krup 514971563, Kraus Nirosta 516748852). Retails on amazon.eg. Other sources: https://www.amazon.eg/-/en/Evidence-EA8918-Espresso-machine-EA891810/dp/B0757R8BG9.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lock&Lock',
    company: 'Lock&Lock Co. (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/LocknLock-Lock-HPL520-Container-Liter/dp/B00F4PEAUC',
    checkedAt: '2026-12-04',
    note: 'NO. Lock&Lock is South Korean. Registry search read live: collisions only (Intlock 513731901, Knock N\'Lock 513957258). Retails on amazon.eg. Other sources: https://www.israel.com/companies/513731901.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Zwilling',
    company: 'Zwilling J.A. Henckels (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/ZWILLING-30723-261-Zwilling-Pollux-Schinkenmesser/dp/B00015M7GE',
    checkedAt: '2026-12-04',
    note: 'NO. Zwilling is German. Registry search read live: collisions only (Josef Zwillinger Holdings 512920257, Studio Mira Zwillinger 515175776). Retails on amazon.eg. Other sources: https://www.israel.com/companies/512920257.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'WMF',
    company: 'WMF Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/WMF-Induction-Cromargan-Stainless-Stackable/dp/B08GM9QBLH',
    checkedAt: '2026-12-04',
    note: 'NO. WMF is German. Registry search read live: collisions only (W.M. Investments 512559717, WM Integrated 513887562). Retails on amazon.eg. Other sources: https://www.israel.com/companies/512559717.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fissler',
    company: 'Fissler GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.amazon.eg/-/en/Fissler-9-Piece-Stainless-Steel-Cookware/dp/B003TJMSB8',
    checkedAt: '2026-12-04',
    note: 'NO. Fissler is German. Registry search read live: collisions only (two law offices: Dov Fishler 513265827, Fischler Pinchas 513478727). Retails on amazon.eg. Other sources: https://www.israel.com/companies/513265827.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wilson',
    company: 'Wilson Sporting Goods Co. / Amer Sports (US-founded, US brand)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amersports.com/brands/wilson/',
    checkedAt: '2026-12-04',
    note: 'YES. Wilson is a US sporting-goods company (Chicago, 1914), a brand of Amer Sports - US-nationality rule. Israeli registry search read live: no Wilson company, collisions only. Other sources: https://www.wilson.com/en-us/pages/about-us.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Spalding',
    company: 'Spalding / Fruit of the Loom Inc. (Berkshire Hathaway, US)',
    tier: 'us-parent-rule',
    source: 'https://www.fotlinc.com/our-brands/spalding/',
    checkedAt: '2026-12-04',
    note: 'YES. Spalding is an American sporting-goods brand owned by Fruit of the Loom (Berkshire Hathaway, US) - US-nationality rule. Registry search read live: no Spalding company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Umbro',
    company: 'Umbro / Iconix International (US)',
    tier: 'us-parent-rule',
    source: 'https://iconixbrand.com/umbro/',
    checkedAt: '2026-12-04',
    note: 'YES. Umbro has been owned by Iconix Brand Group (American, New York) since 2012 - US-nationality rule. Kit is sold in Egypt through licensees, which is a franchise-type arrangement and does not change the ruling. Other sources: https://www.prnewswire.com/news-releases/iconix-brand-group-completes-acquisition-of-umbro-181820431.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Prince',
    company: 'Prince Global Sports / Authentic Brands Group (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.prnewswire.com/news-releases/authentic-brands-group-propels-prince-sports-throughout-the-globe-with-key-operating-partners-166404106.html',
    checkedAt: '2026-12-04',
    note: 'YES. Prince is a US racquet brand licensed/owned through Authentic Brands Group (New York). Registry collision rejected: Prince - Segal Brothers Ltd (513107474, Rishon LeZion) is an Israeli licensee, not the brand owner. Other sources: https://www.israel.com/companies/513107474.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'HEAD',
    company: 'HEAD Sport GmbH (Austria)',
    tier: 'not-boycotted-verified',
    source: 'https://www.head.com/en_US/imprint',
    checkedAt: '2026-12-04',
    note: 'NO. HEAD Sport GmbH is Austrian (Kennelbach) - no Israeli subsidiary, no own operations, no BDS listing found. Registry search read live: no HEAD company, collisions only (H.D.S. Sport Ltd 514202977, City Sport Limited 511234239).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Babolat',
    company: 'Babolat VS (France, family-owned, Lyon)',
    tier: 'not-boycotted-verified',
    source: 'https://www.babolat.com/us/news-articles-blog-living-heritage-company/living-heritage-company.html',
    checkedAt: '2026-12-04',
    note: 'NO. Babolat is a French family-owned company headquartered in Lyon - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Babcom Centers Ltd 514151117, Mabat group). Other sources: https://babolat.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Molten',
    company: 'Molten Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.molten.co.jp/corporate/en/about/outline/',
    checkedAt: '2026-12-04',
    note: 'NO. Molten Corporation is Japanese (Hiroshima, 1958) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Molten company in the register. Other sources: https://about.fiba.basketball/en/services/equipment-and-venue/partners/92854-molten-corporation.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yonex',
    company: 'Yonex Co., Ltd. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yonex.co.jp/en/company/info/',
    checkedAt: '2026-12-04',
    note: 'NO. Yonex is a Japanese company (Tokyo, listed on the Tokyo exchange) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Yonyx Technologies 513904060, Rayonex Israel 515415198, Onex entities.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'arena',
    company: 'arena S.p.A. (Italy, Societa Benefit)',
    tier: 'not-boycotted-verified',
    source: 'https://about.arenasport.com/en/headquarter-local-offices/',
    checkedAt: '2026-12-04',
    note: 'NO. arena is Italian (headquarters Tolentino, Italy) - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Alle Swimwear Ltd (515003952) is an unrelated Israeli swimwear label. Other sources: https://about.arenasport.com/en/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kappa',
    company: 'BasicNet S.p.A. (Italy, Turin)',
    tier: 'not-boycotted-verified',
    source: 'https://www.kappa.com/pages/about',
    checkedAt: '2026-12-04',
    note: 'NO. Kappa belongs to BasicNet S.p.A., Italian and listed in Italy (Turin) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Basic Brands Ltd 515605921, Basic Connect Ltd 516017712. Other sources: https://www.basicfinance.net/default.asp?language=EN.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lotto',
    company: 'Lotto Sport Italia S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lotto.it/en-eu/pages/history',
    checkedAt: '2026-12-04',
    note: 'NO. Lotto Sport Italia is Italian (Montebelluna/Treviso) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Lotto Sport company, collisions only (Lottery Center 515039717, sport distributors).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Speedo',
    company: 'Speedo / Pentland Brands (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://pentlandbrands.com/brands/speedo/',
    checkedAt: '2026-12-04',
    note: 'NO, flagged. Speedo belongs to Pentland Brands (UK, family-owned) - no BDS listing and no documented Israeli subsidiary. FLAG: the register holds \'Pentland Ltd\' (516010550, Ra\'anana, incorporated 2019, purpose \'any lawful business\'); its page shows no ownership link to Pentland Group, so it is treated as a name match, not a subsidiary. If Ahmed wants this treated as a subsidiary tie, Speedo flips to YES. Other sources: https://www.israel.com/companies/516010550.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kotn',
    company: 'Kotn Inc. (Canada, Toronto)',
    tier: 'egypt-local-verified',
    source: 'https://en.wikipedia.org/wiki/Kotn',
    checkedAt: '2026-12-04',
    note: 'NO. Kotn is a Canadian company (Toronto, founded 2015); its Egyptian-cotton supply chain is sourcing, not ownership. Registry search read live: no Kotn company. Other sources: https://our.kotn.com/about-us-main/our-history.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cottonil',
    company: 'Cottonil Misr (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.cottonilonline.com/blogs/news/cottonil-misr-company',
    checkedAt: '2026-12-04',
    note: 'NO. Cottonil is an Egyptian company (Cottonil Misr, founded 1999, Cairo, 4 factories in Egypt) - Egyptian-owned rule. Other sources: https://en.wikipedia.org/wiki/Cottonil.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Town Team',
    company: 'Town Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://townteam.com/pages/about-town-team',
    checkedAt: '2026-12-04',
    note: 'NO. Town Team is an Egyptian brand of Town Group (founded 1998, Egypt HQ, own factories in Sadat and Tanta) - Egyptian-owned rule. Sister label River Nine is under the same owner. Other sources: https://linkedin.com/company/towngrouporg.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ravin',
    company: 'CITCO LLC (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://shop.iravin.com/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Ravin Jeanswear is owned by CITCO LLC, an Egyptian company founded in Cairo in 2004 - Egyptian-owned rule. Other sources: https://www.attracta.com/badge/verify/3127019.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mobaco',
    company: 'Mobaco Cottons (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mobaco.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Mobaco Cottons is an Egyptian clothing company; its owner is identified as an Egypt-based businessman in a 2014 diaspora-ministry item - Egyptian-owned rule. Other sources: https://old.hayernaysor.am/en/archives/42282.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Concrete',
    company: 'Concrete Fashion Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://concrete.store/concrete-the-company/',
    checkedAt: '2026-12-04',
    note: 'NO. Concrete was acquired by Arafa Holding in 1996 and in March 2024 Arafa demerged and rebranded as Concrete Fashion Group, an Egyptian group - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dice',
    company: 'Dice (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dice.eg/',
    checkedAt: '2026-12-04',
    note: 'NO. Dice is an Egyptian vertically integrated garment maker and retailer (est. 1989, 14 plants, 322 stores in Egypt) - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dalydress',
    company: 'SETA Textiles, owned by Ezdehar Management and Gemini Holding (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dalydress.com/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Dalydress sits on SETA Textiles (1958) and is owned by Egyptian investors Ezdehar Management and Gemini Holding - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Crayola',
    company: 'Crayola LLC / Hallmark Cards (US)',
    tier: 'us-parent-rule',
    source: 'https://www.crayola.com/company',
    checkedAt: '2026-12-04',
    note: 'YES. Crayola LLC (Easton, Pennsylvania) has been part of Hallmark Cards, an American company, since 1984 - US-nationality rule. Other sources: https://www.crayola.com/company/about-us.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Graco',
    company: 'Graco / Newell Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.newellbrands.com/our-brands/graco',
    checkedAt: '2026-12-04',
    note: 'YES. Graco is a Newell Brands (American) brand - US-nationality rule. Note: Graco the baby-gear brand is unrelated to Graco Inc., the US fluid-handling company. Other sources: https://www.gracobaby.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Playmobil',
    company: 'geobra Brandstatter Stiftung & Co. KG / Horst Brandstatter Group (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.playmobil.com/de-de/content/p_impressum/P_IMPRESSUM.html',
    checkedAt: '2026-12-04',
    note: 'NO. Playmobil is made by geobra Brandstatter in Zirndorf, Germany, part of the Horst Brandstatter Group - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Brand Group M.G 520040346). Other sources: https://www.horst-brandstaetter-group.com/en/contact.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ravensburger',
    company: 'Ravensburger AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ravensburger-gruppe.de/en/about-ravensburger/index.html',
    checkedAt: '2026-12-04',
    note: 'NO. Ravensburger AG is a German puzzles and toys company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Ravcorp Ltd 515686277. Other sources: https://en.wikipedia.org/wiki/Ravensburger.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Spin Master',
    company: 'Spin Master Corp. (Canada, Toronto)',
    tier: 'not-boycotted-verified',
    source: 'https://www.spinmaster.com/en-US/corporate',
    checkedAt: '2026-12-04',
    note: 'NO. Spin Master is Canadian (Toronto, founded 1994) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Spin Marketing 511999617, Global Spin 514523158, Spin Plus 513916379. Other sources: https://www.spinmaster.com/en-US/corporate/our-story/history.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'VTech',
    company: 'VTech Holdings Limited (Hong Kong)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/VTech',
    checkedAt: '2026-12-04',
    note: 'NO. VTech Holdings is Hong Kong-based and listed in Hong Kong (SEHK: 0303) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Vtech Projects Management 516162427, Vtec Agencies 514762822.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Joie',
    company: 'Allison Baby UK Limited (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://joiebaby.com/uk/modern-slavery-act-statement',
    checkedAt: '2026-12-04',
    note: 'NO. Joie is a brand of Allison Baby UK Limited - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (A B Baby 512706102, My Baby 512630468, A. Baby World 515991107). Other sources: https://joiebaby.com/uk.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NUK',
    company: 'MAPA GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://mapa.de/nuk',
    checkedAt: '2026-12-04',
    note: 'NO. NUK belongs to MAPA GmbH, a German company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Mapa Financial Services 514467794, Mapa Mapping and Publishing 511781924, Mapa Holdings 511217333. Other sources: https://mapa.de/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tommee Tippee',
    company: 'Mayborn Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.mayborngroup.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Tommee Tippee is a Mayborn Group brand, UK - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: May Edn Group 515769016, Mayoran 511646309. Other sources: https://www.mayborngroup.com/our-brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'BNP Paribas',
    company: 'BNP Paribas (France)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://banksdaily.com/info/bnpparibas-israel',
    checkedAt: '2026-12-04',
    note: 'YES. BNP Paribas has operated its own office in Israel since October 1996 (Asia House, 4 Weizman St, Tel Aviv) and appears on the Bank of Israel list of foreign bank offices - own operations in Israel. Lifts the earlier park. Other sources: https://www.hanner.co.il/Israel-Lawyers/IsraelAddresses/ForeignBankBranches.htm, https://www.boi.org.il/media/tpanhhd4/202313en.pdf.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fitness First',
    company: 'Fitness First brand, MENA franchise held by Landmark Group (UAE)',
    tier: 'egypt-local-verified',
    source: 'https://gulfnews.com/business/markets/landmark-group-acquires-fitness-first-franchise-1.691062',
    checkedAt: '2026-12-04',
    note: 'NO. Fitness First Egypt is a franchise of the UK fitness brand run in MENA by Landmark Group (UAE/India). Not American, not Israeli, no Israeli subsidiary or own operations, no BDS listing - so NO. Lifts the earlier park.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Puig',
    company: 'Puig S.L. (Spain, family-owned)',
    tier: 'not-boycotted-verified',
    source: 'https://www.puig.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Puig is a Spanish family-owned beauty and fashion group - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Puig company, collisions only (Push Brands 515088201). Lifts the earlier park; its fragrance licences (Carolina Herrera, Nina Ricci, Rabanne, Jean Paul Gaultier, Dries Van Noten) follow the parent.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Softlan',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'owner-ruling',
    source: 'https://theeurostore24.com/softlan-fabric-softener',
    checkedAt: '2026-12-04',
    note: 'YES. Softlan is a Henkel fabric-softener brand, and Henkel is already rowed YES as a parent - brand follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bref',
    company: 'Henkel AG & Co. KGaA (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.henkel.com/our-businesses/bref-27602',
    checkedAt: '2026-12-04',
    note: 'YES. Bref is Henkel\'s toilet-care brand on Henkel\'s own brand page; Henkel parent is already rowed YES, so the brand follows it. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'tesa',
    company: 'tesa SE / Beiersdorf AG (Germany)',
    tier: 'owner-ruling',
    source: 'https://www.beiersdorf.com/brands/tesa',
    checkedAt: '2026-12-04',
    note: 'YES. tesa is Beiersdorf\'s adhesives business; Beiersdorf brands (Nivea, Eucerin, Hansaplast) are already rowed YES, so tesa follows the same parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Domex',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.hul.co.in/brands/home-care/domex/',
    checkedAt: '2026-12-04',
    note: 'YES. Domex is Unilever\'s toilet cleaner (sold as Domestos in many markets); Unilever is boycotted by name, so the brand is YES. Other sources: https://www.unilever.com/brands/home-care/domestos/. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Scott',
    company: 'Kimberly-Clark (US)',
    tier: 'us-parent-rule',
    source: 'https://www.scottbrand.com/en-us/',
    checkedAt: '2026-12-04',
    note: 'YES. Scott is a Kimberly-Clark (American) tissue brand - US-nationality rule, same parent as Kleenex and Kotex which are already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Zewa',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-04',
    note: 'NO. Zewa is an Essity brand (Sweden) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Essity company, collisions only (Essentia 516965266, Essia Property 517047890, Essence Security 512848383).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tork',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-04',
    note: 'NO. Tork is Essity\'s professional hygiene brand (Sweden) - same parent as Zewa, no Israeli tie found, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Plenty',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-04',
    note: 'NO. Plenty is an Essity kitchen-towel brand (Sweden) - no Israeli subsidiary, no own operations, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cushelle',
    company: 'Essity AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.essity.com/brands',
    checkedAt: '2026-12-04',
    note: 'NO. Cushelle is an Essity toilet-tissue brand (Sweden) - same parent as Zewa and Tork.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Macleans',
    company: 'Haleon plc (UK)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://macleans.co.uk/',
    checkedAt: '2026-12-04',
    note: 'YES. Macleans is a Haleon oral-care brand, and Haleon runs its own Israeli company - Haleon CH Israel Ltd, 515690758, Petah Tikva, read live. Parodontax and Aquafresh (same parent) are already YES. Other sources: https://www.israel.com/companies/515690758.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Simple',
    company: 'Unilever (UK/Netherlands)',
    tier: 'owner-ruling',
    source: 'https://www.unilever.co.uk/brands/beauty-wellbeing/simple/',
    checkedAt: '2026-12-04',
    note: 'YES. Simple is a Unilever skincare brand on Unilever\'s own brand page; Unilever is boycotted by name, so the brand follows. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Carex',
    company: 'PZ Cussons plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pzcussons.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Carex is a PZ Cussons (UK) hand-wash brand - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Cousins Diamond 513552661, B. Konson 512495045). Other sources: https://www.pzcussons.com/about-us/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Imperial Leather',
    company: 'PZ Cussons plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pzcussons.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Imperial Leather is a PZ Cussons (UK) soap brand - same parent as Carex, no Israeli tie found, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Twirl',
    company: 'Mondelez International (US) - Cadbury',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Twirl is a Cadbury brand under Mondelez (American) - US-nationality rule; Cadbury and Galaxy are already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sunbites',
    company: 'PepsiCo (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pepsico.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Sunbites is a PepsiCo (American) snack brand - US-nationality rule; Chipsy, Doritos and Lay\'s are already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Del Monte',
    company: 'Del Monte Foods / Fresh Del Monte (US)',
    tier: 'us-parent-rule',
    source: 'https://www.delmonte.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Del Monte is an American food brand (US owners on both the packaged and fresh sides) - US-nationality rule. Registry search read live: collisions only (Monte-Carlo for Communication 511725590).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bake Rolls',
    company: 'Chipita S.A. (Greece)',
    tier: 'not-boycotted-verified',
    source: 'https://en.wikipedia.org/wiki/Chipita',
    checkedAt: '2026-12-04',
    note: 'NO. Bake Rolls is made by Chipita, a Greek snacks company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: צ\'יקיטה ספורט 516317278, Chipopola 516307493.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Storck',
    company: 'August Storck KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.storck.com/en/deutschland',
    checkedAt: '2026-12-04',
    note: 'NO. Storck is a German confectionery company - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Storenext Ltd 513166421.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Torku',
    company: 'Konya Seker / Torku (Turkey, farmer cooperative)',
    tier: 'not-boycotted-verified',
    source: 'https://torku.com.tr/en/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Torku is the brand of Konya Seker, a Turkish farmer cooperative - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only. Other sources: https://www.konyaseker.com.tr/en/icerik/detay/6460/konya-seker.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ferrero Rocher',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ahmed ruled Ferrero boycotted directly (Nov 29, 11:52, «كل دول مقاطعة»), overriding the earlier community-level grading. Ruled by the owner, not by nationality. Other sources: https://www.ferrero.com/int/en/our-brands. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder',
    company: 'Ferrero Group (Italy)',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Kinder is Ferrero\'s children\'s chocolate line; Ferrero is ruled boycotted (Nov 29), so the line follows the parent. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bourjois',
    company: 'Coty Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coty.com/our-brands/consumer-brands/bourjois',
    checkedAt: '2026-12-04',
    note: 'YES. Bourjois is a Coty (American) brand on Coty\'s own brand page - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rimmel',
    company: 'Coty Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coty.com/our-brands/consumer-brands/rimmel',
    checkedAt: '2026-12-04',
    note: 'YES. Rimmel is a Coty (American) brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Milani',
    company: 'Milani Cosmetics (US)',
    tier: 'us-parent-rule',
    source: 'https://www.milanicosmetics.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Milani is an American cosmetics company - US-nationality rule. Registry search read live: collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'wet n wild',
    company: 'Markwins Beauty Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.markwinsbeauty.com/pages/wet-n-wild',
    checkedAt: '2026-12-04',
    note: 'YES. wet n wild is a Markwins Beauty Brands (American) brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bath & Body Works',
    company: 'Bath & Body Works, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bbwinc.com/about-us',
    checkedAt: '2026-12-04',
    note: 'YES. Bath & Body Works is an American retailer and brand - US-nationality rule. US company; no Israeli subsidiary checked',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Optimum Nutrition',
    company: 'Optimum Nutrition / Glanbia (US brand)',
    tier: 'us-parent-rule',
    source: 'https://www.optimumnutrition.com/en-us/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'YES. Optimum Nutrition is an American sports-nutrition brand (founded 1986, US) sold in Egyptian supplement shops - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Herbalife',
    company: 'Herbalife Ltd. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.herbalife.com/en-us/about-herbalife/our-company',
    checkedAt: '2026-12-04',
    note: 'YES. Herbalife is an American nutrition company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Flormar',
    company: 'Flormar (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://www.flormar.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Flormar is a Turkish cosmetics company (born in Milan in the 1950s, now Turkish-owned and Istanbul-based) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Florma Ltd 510519986, Floren 515215143.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Golden Rose',
    company: 'Golden Rose (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://shop.goldenrose.com.tr/',
    checkedAt: '2026-12-04',
    note: 'NO. Golden Rose is a Turkish cosmetics brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Golden Carmel Rose 511790263, Golden Touch 513566554.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Catrice',
    company: 'cosnova GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cosnova.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Catrice is a cosnova GmbH brand (Germany, with essence which is already rowed) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Osnova 515978047, Sonova Israel 512820721.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Deborah Milano',
    company: 'Sodalis Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://sodalisgroup.com/en/consumer-beauty/deborah-milano',
    checkedAt: '2026-12-04',
    note: 'NO. Deborah Milano belongs to Sodalis Group, Italian - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Milano Tel Aviv 515389930, A.H. Milano 515291714).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pupa Milano',
    company: 'Pupa (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pupamilano.com/company/',
    checkedAt: '2026-12-04',
    note: 'NO. Pupa is an Italian cosmetics company (made in Italy) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Milano Group 516747177, Milano Food 511746612.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NOTE',
    company: 'NOTE Cosmetique (Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://notecosmetics.com/about-note/',
    checkedAt: '2026-12-04',
    note: 'NO. NOTE is a Turkish cosmetics brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Nota Scent Marketing 514721521, Notev 511764847.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pastel',
    company: 'Pinkar (Istanbul, Turkey)',
    tier: 'not-boycotted-verified',
    source: 'https://pastelcosmeticsuk.com/pages/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Pastel is made by Pinkar, founded in Istanbul in 1938 - no Israeli subsidiary, no own operations, no BDS listing. FLAG: the register has \'Pastel Cosmetics Labs Ltd\' (514988716) and \'Pastel Paris Ltd\' (513752006); neither is linked to Pinkar, so both are treated as separate local businesses.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lush',
    company: 'Lush Ltd (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://find-and-update.company-information.service.gov.uk/company/02940032',
    checkedAt: '2026-12-04',
    note: 'NO. Lush is a UK company (LUSH LTD., company 02940032, on the UK register) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Lushlush Holdings 516998044, Englilush 514808823.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rituals',
    company: 'Rituals Cosmetics (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.rituals.com/en-nl/lp/about-rituals',
    checkedAt: '2026-12-04',
    note: 'NO. Rituals is a Dutch cosmetics company (Amsterdam) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Shevet Rituals 516953015, Fine Rituals 516325198, Beauty & Ritual 516626439.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yves Rocher',
    company: 'Groupe Rocher (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yves-rocher.fr/qui-sommes-nous',
    checkedAt: '2026-12-04',
    note: 'NO. Yves Rocher is French (Groupe Rocher, Brittany) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Yves Attal Holdings 515696763, Dr. Yves Bloch\'s Clinic 516686342.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Twinings',
    company: 'Associated British Foods (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.abf.co.uk/our-businesses/food/grocery',
    checkedAt: '2026-12-04',
    note: 'NO. Twinings is an Associated British Foods (UK) grocery brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Twin Towers 511365546, Twiner 515240802.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Eva Cosmetics',
    company: 'Eva Cosmetics (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://eva-cosmetics.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Eva Cosmetics is Egyptian, founded in 1972 by Dr. Mounir Armanious - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kiko Milano',
    company: 'Kiko S.p.A. (Italy)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://kiko-stores.kikocosmetics.com/en-us/israel',
    checkedAt: '2026-12-04',
    note: 'YES. Kiko runs its own Israeli store network - 22 stores listed on its official Israeli site and store locator (Ramat Gan Ayalon Mall and others). Own operations in Israel is a boycotted condition, so this lifts the earlier park. Other sources: https://www.kikocosmetics.co.il/stores.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 's-he colour & style',
    company: 'dm-drogerie markt (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dm-drogeriemarkt.it/marche/s-he-colour-style',
    checkedAt: '2026-12-04',
    note: 'NO. s-he is the own brand of dm-drogerie markt, a German drugstore chain - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no dm entity, collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Canon',
    company: 'Canon Inc. (Japan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515740108',
    checkedAt: '2026-12-04',
    note: 'YES. Canon has its own Israeli company - Canon Israel Imaging and Business Solutions Ltd, 515740108, Rehovot, incorporated 2017, active, read live. Registered Israeli subsidiary is a boycotted condition.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ASUS',
    company: 'ASUS Computer Inc. (Taiwan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514846385',
    checkedAt: '2026-12-04',
    note: 'YES. ASUS has its own Israeli company - Asus Israel (Technology) Ltd, 514846385, Petah Tikva, incorporated 2012, active, read live. (Asus Holdings Ltd 515628980 in Ilaniya is a separate local firm and is not used as evidence.)',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hitachi',
    company: 'Hitachi Ltd (Japan)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511468845',
    checkedAt: '2026-12-04',
    note: 'YES. Hitachi has registered Israeli subsidiaries - Hitachi Vantara Israel Ltd (511468845, Herzliya) and Hitachi Energy Israel Ltd (516040730), plus Hitachi High-Tech Israel (512533191). Registered Israeli subsidiaries are a boycotted condition. Other sources: https://www.israel.com/companies/516040730.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'SanDisk',
    company: 'SanDisk (Western Digital, US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520038845',
    checkedAt: '2026-12-04',
    note: 'YES on two grounds. SanDisk Israel Ltd (520038845, Kfar Saba) is a registered Israeli company, read live, and SanDisk is American by nationality under Western Digital.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kingston',
    company: 'Kingston Technology (US)',
    tier: 'us-parent-rule',
    source: 'https://www.israel.com/companies/513143545',
    checkedAt: '2026-12-04',
    note: 'YES. Kingston is an American company (US-nationality rule), and the register also holds Kingston Technologies Ltd (513143545, Rehovot, 2001), read live.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nikon',
    company: 'Nikon Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nikon.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Nikon is a Japanese company - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Nikon company, collisions only (Nokia Solutions 512897216, Nike Ltd 511561250, Tech Niko 514626100).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Epson',
    company: 'Seiko Epson Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.epson.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Epson is Japanese (Seiko Epson) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Epsilon Tech 513881524, Epsilon Industries 512867375).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Acer',
    company: 'Acer Inc. (Taiwan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.acer.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Acer is Taiwanese - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Acer company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Logitech',
    company: 'Logitech International S.A. (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.logitech.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Logitech is Swiss - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Logitronics 516049574, Logos Technologies 515224871.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Arcelik',
    company: 'Arcelik A.S. (Turkey, Koc Group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.arcelikglobal.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Arcelik is Turkish (Koc Group); Beko, its brand, is already rowed NO after selling its Israeli unit in 2025. No Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vestel',
    company: 'Vestel (Turkey, Zorlu Group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.vestel.com.tr/',
    checkedAt: '2026-12-04',
    note: 'NO. Vestel is Turkish (Zorlu Group) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Vestal Technology 513718742, Vesttoo 515935344.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'DeWALT',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dewalt.com/',
    checkedAt: '2026-12-04',
    note: 'YES. DeWalt is a Stanley Black & Decker (American) power-tool brand - US-nationality rule; Black+Decker is already rowed YES under the same parent.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Craftsman',
    company: 'Stanley Black & Decker (US)',
    tier: 'us-parent-rule',
    source: 'https://www.craftsman.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Craftsman is a Stanley Black & Decker (American) tool brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pottery Barn',
    company: 'Williams-Sonoma, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.williams-sonoma.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Pottery Barn is a Williams-Sonoma (American) brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ace Hardware',
    company: 'Ace Hardware Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.acehardware.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ace Hardware is an American retailer-owned cooperative - US-nationality rule. Registry search read live: no Ace Hardware company, collisions only (Abramovich Hardware, Segol Hardware, Alcon Hardware).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bed Bath & Beyond',
    company: 'Bed Bath & Beyond / Beyond, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.bedbathandbeyond.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Bed Bath & Beyond is an American retailer brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hilti',
    company: 'Hilti AG (Liechtenstein)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511323974',
    checkedAt: '2026-12-04',
    note: 'YES. Hilti has its own Israeli company - Hilti (Israel) Ltd., 511323974, Petah Tikva, incorporated 1988, active, read live. Registered Israeli subsidiary is a boycotted condition.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Makita',
    company: 'Makita Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.makita.co.jp/',
    checkedAt: '2026-12-04',
    note: 'NO. Makita is Japanese - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Makita company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'STIHL',
    company: 'Andreas Stihl AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.stihl.com/',
    checkedAt: '2026-12-04',
    note: 'NO. STIHL is German - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: S.T.G. Steltech 514262831, Stilco 511379992.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Husqvarna',
    company: 'Husqvarna Group (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.husqvarna.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Husqvarna is Swedish - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Husky Injection Molding Systems Israel 512850744, Bushcar Group 514075092.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'GARDENA',
    company: 'GARDENA / Husqvarna Group (Germany/Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.gardena.com/',
    checkedAt: '2026-12-04',
    note: 'NO. GARDENA is Husqvarna Group\'s garden brand - same parent as Husqvarna, no Israeli tie, no BDS listing. Registry collisions rejected: Gardenia Aylool 514764653, Garden Pro 513245860.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fiskars',
    company: 'Fiskars Group (Finland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.fiskars.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Fiskars is Finnish - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Fiskus Grop 516602687, Fishel Ceramica 513923656.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Einhell',
    company: 'Einhell Germany AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.einhell.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Einhell is a German tool maker - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'INGCO',
    company: 'INGCO Tools (China)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ingco.com/',
    checkedAt: '2026-12-04',
    note: 'NO. INGCO is a Chinese tool brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Inco Import 515348480, Inco Fashion 515109759.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'JYSK',
    company: 'JYSK (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jysk.com/',
    checkedAt: '2026-12-04',
    note: 'NO. JYSK is a Danish home-furnishing chain - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Y.S.K. 516563202, J.V.S.K 515512689.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tchibo',
    company: 'Tchibo GmbH (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.tchibo.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Tchibo is a German coffee and retail company (Hamburg) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only (Tchubik Real Estate 515008886).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Segafredo',
    company: 'Segafredo Zanetti / Massimo Zanetti Beverage Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.segafredo.it/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Segafredo Zanetti is Italian (Massimo Zanetti Beverage Group) - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Segpro Ltd (515691020, Tel Aviv, 2017) is a different company, not the Italian group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kimbo',
    company: 'Caffe Kimbo S.p.A. (Italy, Naples)',
    tier: 'not-boycotted-verified',
    source: 'https://www.kimbo.it/',
    checkedAt: '2026-12-04',
    note: 'NO. Kimbo is an Italian coffee roaster (Naples) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Kimba AI 516886397, Konimbo 514764208, Kimico 514462761.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bialetti',
    company: 'Bialetti Industrie S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bialetti.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Bialetti is an Italian coffee-maker company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Bialiks 517205811, Bialik on the Boardwalk 517012381.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Peet\'s Coffee',
    company: 'JDE Peet\'s (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.peets.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Peet\'s belongs to JDE Peet\'s, a Dutch group - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Peat Sadeh 515856482, Peteat 516897675, Peot Meshi 516126455.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dallmayr',
    company: 'Alois Dallmayr KG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dallmayr.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Dallmayr is a German coffee and delicatessen company (Munich) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Dallcatessen Ami and Sons 517093225.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nescafe Dolce Gusto',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/coffee',
    checkedAt: '2026-12-04',
    note: 'YES. Dolce Gusto is Nestle\'s capsule coffee system, on Nestle\'s own coffee-brand page; Nestle parent is already rowed YES. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Goodyear',
    company: 'The Goodyear Tire & Rubber Company (US)',
    tier: 'us-parent-rule',
    source: 'https://corporate.goodyear.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Goodyear is an American tire company (Akron, Ohio) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Michelin',
    company: 'Michelin Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.michelin.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Michelin is a French group (Clermont-Ferrand) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Michelinio Ltd 514291988, מיכלין ושות\' 510087760.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bridgestone',
    company: 'Bridgestone Corporation (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bridgestone.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Bridgestone is Japanese - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Bridge-Point Ltd 517112603.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pirelli',
    company: 'Pirelli & C. S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pirelli.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Pirelli is Italian - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Pirelli company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hankook',
    company: 'Hankook Tire & Technology (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hankooktire.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Hankook is South Korean - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Hankin 4 Holon 516824489, הנקוק שירותי פיקוח 516542420.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nexen',
    company: 'Nexen Tire (South Korea)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nexentire.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Nexen Tire is South Korean - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Nexxen International 513956060, Nexex Trade 516935392, Nexite 515694990.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jotun',
    company: 'Jotun A/S (Norway)',
    tier: 'not-boycotted-verified',
    source: 'https://www.jotun.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Jotun is a Norwegian paint company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Jotpop 514509942, Iokun Group 513894550, Junta Services 514343110.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dulux',
    company: 'AkzoNobel (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.akzonobel.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Dulux is AkzoNobel\'s paint brand, a Dutch company - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Amiel Industries 514328798.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Caparol',
    company: 'DAW SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.caparol.de/',
    checkedAt: '2026-12-04',
    note: 'NO. Caparol is the main brand of DAW SE, a German paint maker - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Capolinea 512625104, Kapro Industries 511414666.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Scib Paints',
    company: 'Scib Paints (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://scibpaints.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Scib Paints is an Egyptian paint manufacturer - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Continental',
    company: 'Continental AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.reuters.com/article/us-argus-m-a-continental-idUSKBN1D31DR/',
    checkedAt: '2026-12-04',
    note: 'YES. Continental AG bought Israel\'s Argus Cyber Security in November 2017 (Reuters and Times of Israel both report it), and Argus became part of Continental\'s Elektrobit subsidiary - so Continental owns and runs an Israeli company. Own operations in Israel is a boycotted condition, which outranks the German nationality. FLAG: this is the one row in this batch where the Israeli tie decides against a European parent; say if Ahmed wants it reviewed. Other sources: https://www.timesofisrael.com/germanys-continental-confirms-buy-of-israel-cybersecurity-firm-argus/, https://plaxidityx.com/company/newsroom/press-releases/boosting-cyber-security-competence-continental-acquires-argus-cyber-security/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pachin',
    company: 'Pachin (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://pachinpaints.com/en/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Pachin is an Egyptian paint manufacturer with 60+ years in Egypt (decorative, industrial, marine, printing inks) - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sipes',
    company: 'Sipes / UBMC Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://ubmcgroup.com/sipes/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Sipes is an Egyptian paint brand run by UBMC Group in Egypt - Egyptian-owned rule. Its own site loaded this pass after two earlier failures.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TEBA United',
    company: 'TEBA United (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://tu-egy.co/about/',
    checkedAt: '2026-12-04',
    note: 'NO. TEBA United is an Egyptian industrial group (three decades in Egypt, subsidiaries TEBA for Developed Industries and TEBA for Trading and Engineering) - Egyptian-owned rule. It distributes global electrical brands but owns none of them.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bahgat Group',
    company: 'Bahgat Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://bahgat.com/dpages.aspx?id=143',
    checkedAt: '2026-12-04',
    note: 'NO. Bahgat Group is an Egyptian group with a home appliances and white goods division - Egyptian-owned rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fujitsu General',
    company: 'Fujitsu General Limited (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.fujitsu-general.com/global/',
    checkedAt: '2026-12-04',
    note: 'NO. Fujitsu General is Japanese; its own site notes the company renamed to GENERAL Inc. effective 1 January 2026. No Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Fujicom Ltd 513758326.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'KitchenAid',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kitchenaid.com/',
    checkedAt: '2026-12-04',
    note: 'YES. KitchenAid is a Whirlpool (American) brand - US-nationality rule; Whirlpool is already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vitamix',
    company: 'Vita-Mix Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.vitamix.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Vitamix is an American blender maker (Cleveland, Ohio) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tempur-Pedic',
    company: 'Tempur Sealy International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.tempurpedic.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Tempur-Pedic belongs to Tempur Sealy International, an American company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sealy',
    company: 'Tempur Sealy International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.sealy.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Sealy is a Tempur Sealy International (American) brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Serta',
    company: 'Serta Simmons Bedding (US)',
    tier: 'us-parent-rule',
    source: 'https://www.serta.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Serta is an American mattress brand (Serta Simmons Bedding) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Simmons',
    company: 'Serta Simmons Bedding (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.simmons.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Simmons is an American mattress brand under Serta Simmons Bedding - US-nationality rule. Not to be confused with Simmons the Israeli bed retailer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Brooklinen',
    company: 'Brooklinen (US)',
    tier: 'us-parent-rule',
    source: 'https://www.brooklinen.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Brooklinen is an American bedding company (Brooklyn) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Casper',
    company: 'Casper Sleep (US)',
    tier: 'us-parent-rule',
    source: 'https://casper.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Casper is an American mattress company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Le Creuset',
    company: 'Le Creuset Group (France)',
    tier: 'not-boycotted-verified',
    source: 'https://www.lecreuset.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Le Creuset is a French cookware maker - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Le Creuset company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dunlopillo',
    company: 'Dunlopillo (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.dunlopillo.co.uk/',
    checkedAt: '2026-12-04',
    note: 'NO. Dunlopillo is a UK mattress brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Dunlop Holdings 515639680, Dolomite Tunneling 514863786.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sheridan',
    company: 'Sheridan (Australia, Hanes Australasia group)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sheridan.com.au/',
    checkedAt: '2026-12-04',
    note: 'NO. Sheridan is an Australian bed-linen brand - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Broiklyn Bedding 515541506, Cotton Club Beddings 514472000, Wieder Beds 511695496.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Frette',
    company: 'Frette S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.frette.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Frette is an Italian luxury linen house - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: FR\'e Skincare 515311470, Lynx Ferret Topco 516409000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Aujan Industries',
    company: 'Aujan Industries (Saudi) with a Coca-Cola Company stake',
    tier: 'albadeel-boycott-list',
    source: 'https://investors.coca-colacompany.com/news-events/press-releases/detail/339/correcting-and-replacing-the-coca-cola-company-completes-transaction-with-aujan-industries',
    checkedAt: '2026-12-04',
    note: 'YES. The Coca-Cola Company completed its transaction with Aujan Industries in September 2012, taking a stake in the business - a boycotted-company strategic stake flips the target. This also explains why Rani and Barbican, Aujan\'s own brands, are already rowed YES. Other sources: https://www.aujan.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Unikai',
    company: 'Unikai Foods PJSC (UAE)',
    tier: 'not-boycotted-verified',
    source: 'https://www.unikai.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Unikai Foods is a UAE dairy and juice company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Unicko Technologies 516436847, Unica Digital 516282324.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NADEC',
    company: 'National Agricultural Development Company (Saudi Arabia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nadec.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. NADEC is a Saudi dairy and food company - not American, not Israeli, no Israeli tie found, no BDS listing. Registry collisions rejected: Nadel N Investments 515427581, Naged Enterprises 513686055.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nabil Foods',
    company: 'Nabil Foods (Jordan)',
    tier: 'not-boycotted-verified',
    source: 'https://nabilfoods.com/our-story/',
    checkedAt: '2026-12-04',
    note: 'NO. Nabil Foods is a Jordanian frozen and chilled food maker since 1945 - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Nabil Salman & Sons 511299315, Nabil Shajrawi Investments 513960005.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Seara',
    company: 'Seara / JBS (Brazil)',
    tier: 'not-boycotted-verified',
    source: 'https://www.seara.com.br/sobre-nos/',
    checkedAt: '2026-12-04',
    note: 'NO. Seara is a Brazilian food brand and part of JBS (Brazil) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Searat Nefesh 515068872, Searoni 513672485.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MetLife',
    company: 'MetLife, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.metlife.com/',
    checkedAt: '2026-12-04',
    note: 'YES. MetLife is an American insurer (MetLife Egypt operates locally) - US-nationality rule. Registry search read live: no MetLife company, collisions only (Medlife 514605658).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'AIG',
    company: 'American International Group (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.aig.com/',
    checkedAt: '2026-12-04',
    note: 'YES on two grounds. AIG is American, and the register holds its Israeli insurer - Aig Israel Insurance Company Ltd., 512304882, Petah Tikva, incorporated 1996, read live. Other sources: https://www.israel.com/companies/512304882.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cigna',
    company: 'The Cigna Group (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.thecignagroup.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Cigna is an American health insurer - US-nationality rule. Registry collisions rejected: Ciena Israel 514360718, Cina Insurance Agency 514043504.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Allianz',
    company: 'Allianz SE (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.allianz.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Allianz is a German insurer - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: B.K. Allianz Nadlan 516293610, אליאנס סוכנות לביטוח 515122604 (both unrelated Israeli businesses).',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bupa',
    company: 'Bupa Group (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bupa.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Bupa is a UK health insurer - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: א.ב.פ.א. 511663338, B. Pure Environmental 512402470.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Minute Maid',
    company: 'The Coca-Cola Company (US)',
    tier: 'us-parent-rule',
    source: 'https://www.coca-cola.com/eg/en/brands',
    checkedAt: '2026-12-04',
    note: 'YES. Minute Maid is a Coca-Cola juice brand, and Coca-Cola is ruled boycotted by name - the brand follows the parent.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pulpy',
    company: 'The Coca-Cola Company (US) / Coca-Cola HBC bottler',
    tier: 'us-parent-rule',
    source: 'https://am.coca-colahellenic.com/en/our-24-7-portfolio/brands-a-z/Pulpy',
    checkedAt: '2026-12-04',
    note: 'YES. Pulpy is a Coca-Cola juice brand (listed in the Coca-Cola HBC portfolio, which includes Egypt) - Coca-Cola is ruled boycotted by name. Other sources: https://www.coca-cola.com/eg/en/brands.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'San Pellegrino',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/water',
    checkedAt: '2026-12-04',
    note: 'YES. San Pellegrino is part of Nestle\'s premium water portfolio; Nestle parent is already rowed YES. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'The Cheesecake Factory',
    company: 'The Cheesecake Factory Incorporated (US)',
    tier: 'us-parent-rule',
    source: 'https://www.thecheesecakefactory.com/',
    checkedAt: '2026-12-04',
    note: 'YES. The Cheesecake Factory is an American restaurant company - US-nationality rule; any Egyptian operation is a franchise, which also gives YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Johnny Rockets',
    company: 'Johnny Rockets (US)',
    tier: 'us-parent-rule',
    source: 'https://www.johnnyrockets.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Johnny Rockets is an American diner chain - US-nationality rule; Egyptian outlets are franchises, which also gives YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pizza Express',
    company: 'PizzaExpress (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pizzaexpress.com/',
    checkedAt: '2026-12-04',
    note: 'NO. PizzaExpress is a UK restaurant chain - not American, not Israeli, no Israeli subsidiary or own operations found, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bayer',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514081256',
    checkedAt: '2026-12-04',
    note: 'YES. Bayer has its own Israeli company - Bayer Israel Ltd, 514081256, Hod HaSharon, incorporated 2008, active, read live. Registered Israeli subsidiary is a boycotted condition, so the German nationality does not save it. This is consistent with Aspirin, Bepanthen and Canesten, Bayer brands already rowed YES. Other sources: https://www.bayer.com/en/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Supradyn',
    company: 'Bayer AG (Germany)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bayer.com/en/',
    checkedAt: '2026-12-04',
    note: 'YES. Supradyn is a Bayer supplement brand; Bayer is YES on its Israeli subsidiary (Bayer Israel Ltd 514081256), so the brand follows. This lifts the earlier park. Other sources: https://www.israel.com/companies/514081256.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Abbott',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.abbott.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Abbott is an American healthcare company, and the register also holds Abbott Medical Laboratories Ltd (514634427), read live. Similac, an Abbott brand, is already rowed YES. Other sources: https://www.israel.com/companies/514634427.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ensure',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ensure.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ensure is an Abbott (American) nutrition brand - US-nationality rule, same parent as Similac and Abbott.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'PediaSure',
    company: 'Abbott Laboratories (US)',
    tier: 'us-parent-rule',
    source: 'https://www.pediasure.com/',
    checkedAt: '2026-12-04',
    note: 'YES. PediaSure is an Abbott (American) nutrition brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nature Made',
    company: 'Pharmavite (US)',
    tier: 'us-parent-rule',
    source: 'https://www.naturemade.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Nature Made is an American supplement brand (Pharmavite) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'GNC',
    company: 'GNC Holdings (US)',
    tier: 'us-parent-rule',
    source: 'https://www.gnc.com/',
    checkedAt: '2026-12-04',
    note: 'YES. GNC is an American supplement retailer - US-nationality rule; the register also holds GNC Holdings Ltd (515275352), read live. Other sources: https://www.israel.com/companies/515275352.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dairy Queen',
    company: 'International Dairy Queen / Berkshire Hathaway (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dairyqueen.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Dairy Queen is an American chain owned by Berkshire Hathaway - US-nationality rule; Egyptian outlets would be franchises, which also gives YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Church\'s Chicken',
    company: 'Church\'s Texas Chicken (US)',
    tier: 'us-parent-rule',
    source: 'https://www.churchs.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Church\'s Texas Chicken is an American chain (Atlanta) - US-nationality rule. Not to be confused with Texas Chicken, which is already rowed separately.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Golden Corral',
    company: 'Golden Corral Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.goldencorral.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Golden Corral is an American buffet chain - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Denny\'s',
    company: 'Denny\'s Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.dennys.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Denny\'s is an American diner chain - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Chuck E. Cheese',
    company: 'Chuck E. Cheese (US)',
    tier: 'us-parent-rule',
    source: 'https://www.chuckecheese.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Chuck E. Cheese is an American family-entertainment and pizza chain - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bonchon',
    company: 'Bonchon (South Korea/US)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bonchon.com/',
    checkedAt: '2026-12-04',
    note: 'NO, flagged. Bonchon is a Korean fried-chicken chain now headquartered in the US (Dallas) but Korean-founded; on the nationality test its US headquarters argues YES, on origin it argues NO. Ruled NO on origin, flagged for your call.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cuisinart',
    company: 'Cuisinart / Conair LLC (US)',
    tier: 'us-parent-rule',
    source: 'https://en.wikipedia.org/wiki/Cuisinart',
    checkedAt: '2026-12-04',
    note: 'YES. Cuisinart is an American kitchen-appliance brand and a subsidiary of Conair LLC (Stamford, Connecticut) - US-nationality rule. Its own site would not load, so the citations are the company profile and Conair\'s corporate site. Other sources: https://www.conair.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'GIG',
    company: 'Gulf Insurance Group K.S.C.P (Kuwait)',
    tier: 'egypt-local-verified',
    source: 'https://www.gulfinsgroup.com/en/',
    checkedAt: '2026-12-04',
    note: 'NO. GIG is a Kuwaiti public shareholding insurance group operating across MENA including Egypt - not American, not Israeli, no Israeli subsidiary or own operations found, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Wrangler',
    company: 'Kontoor Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.wrangler.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Wrangler is a Kontoor Brands (American) denim brand - US-nationality rule; Lee, its sister brand, shares the parent. Other sources: https://www.kontoorbrands.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lee',
    company: 'Kontoor Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.lee.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Lee is a Kontoor Brands (American) denim brand - US-nationality rule. Other sources: https://www.kontoorbrands.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'United Colors of Benetton',
    company: 'Benetton Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.benetton.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Benetton Group is Italian (Treviso) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Bennon Holdings 512869405, Beterton 511730699.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sisley',
    company: 'Benetton Group (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sisley.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Sisley is Benetton Group\'s fashion line (Italy) - same parent as United Colors of Benetton, no Israeli tie, no BDS listing. Registry search read live: no Sisley company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Debenhams',
    company: 'Debenhams (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.debenhams.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Debenhams is a UK department store brand (now online-led) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: דברה לונדון 516739521, Dabbah Mall 514097401.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cotton On',
    company: 'Cotton On Group (Australia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cottonon.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Cotton On is an Australian fashion retailer (Geelong) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Best Cotton 515923878, Cotton Club Beddings 514472000, S.A. Pure Cotton 515624633.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tissot',
    company: 'Tissot / Swatch Group (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.tissotwatches.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Tissot is a Swatch Group brand (Switzerland), and Swatch is already rowed NO - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Tisot Ltd 514947530. Owner ruling 04/12/2026 (Ahmed) supersedes the earlier NO: the brand is boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Daniel Wellington',
    company: 'Daniel Wellington AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://danielwellington.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Daniel Wellington is a Swedish watch and jewellery brand (Stockholm) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Daniel Weinstock & Sons 514847987, Daniel Lowenstein 516067519.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Omega',
    company: 'Omega SA / Swatch Group (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.omegawatches.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Omega is a Swatch Group brand (Switzerland), same parent as Swatch which is already rowed NO. Registry collisions rejected: JRN Watches 513605709, Orlando Watches 516193067, אומגה מיסבים 510781891. Owner ruling 04/12/2026 (Ahmed) supersedes the earlier NO: the brand is boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pandora',
    company: 'Pandora A/S (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pandora.net/',
    checkedAt: '2026-12-04',
    note: 'NO. Pandora is a Danish jewellery company (Copenhagen) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: פנדורין 514342500, Padani Jewellers 510365927, Paz Chen Jewellery 510958051.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Post-it',
    company: '3M Company (US)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.3m.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Post-it is a 3M (American) brand, and 3M also runs its own Israeli company - 3M Israel Ltd, 512112368, Ra\'anana, read live. Two independent grounds for YES. Other sources: https://www.israel.com/companies/512112368.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Faber-Castell',
    company: 'Faber-Castell AG (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.faber-castell.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Faber-Castell is a German stationery maker - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Faber Technologies 516766243, Castel Commerce 511781684, פבר 510014707.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Moleskine',
    company: 'Moleskine S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.moleskine.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Moleskine is an Italian notebook brand (Milan) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Moline 512985540, מונוליין 510900285, Molek-Lapidot 511287229.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'uni-ball',
    company: 'Mitsubishi Pencil Co. (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.uniball.com/',
    checkedAt: '2026-12-04',
    note: 'NO. uni-ball is a Mitsubishi Pencil (Japanese) brand - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Mitsubishi Pencil entity.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Russell Hobbs',
    company: 'Spectrum Brands (US)',
    tier: 'us-parent-rule',
    source: 'https://www.russellhobbs.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Russell Hobbs is an American-owned small-appliance brand (Spectrum Brands, US) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hotpoint',
    company: 'Whirlpool Corporation (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hotpoint.co.uk/',
    checkedAt: '2026-12-04',
    note: 'YES. Hotpoint is a Whirlpool (American) appliance brand - US-nationality rule; Whirlpool is already rowed YES. Registry collisions rejected: The Hot Point Ltd 511680779, Hot-Telecommunication 520040072.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Morphy Richards',
    company: 'Morphy Richards (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.morphyrichards.co.uk/',
    checkedAt: '2026-12-04',
    note: 'NO. Morphy Richards is a UK small-appliance brand - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Breville',
    company: 'Breville Group (Australia)',
    tier: 'not-boycotted-verified',
    source: 'https://www.breville.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Breville is an Australian appliance company - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Brevel Ltd 515504892.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Smeg',
    company: 'Smeg S.p.A. (Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.smeg.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Smeg is an Italian appliance maker - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Smeg company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Funko',
    company: 'Funko, Inc. (US)',
    tier: 'us-parent-rule',
    source: 'https://funko.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Funko is an American toy and collectibles company (Everett, Washington) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'MGA Entertainment',
    company: 'MGA Entertainment (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mgae.com/',
    checkedAt: '2026-12-04',
    note: 'YES. MGA Entertainment is an American toy company - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jazwares',
    company: 'Jazwares (US, Berkshire Hathaway)',
    tier: 'us-parent-rule',
    source: 'https://www.jazwares.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Jazwares is an American toy company owned by Berkshire Hathaway - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bandai',
    company: 'Bandai Namco (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.bandai.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Bandai is Japanese (Bandai Namco) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Bandai company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'TOMY',
    company: 'TOMY Company (Japan)',
    tier: 'not-boycotted-verified',
    source: 'https://www.tomy.com/',
    checkedAt: '2026-12-04',
    note: 'NO. TOMY is a Japanese toy company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Tomy Karagula 514378645, Tomi Accessories 516671609.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ZURU',
    company: 'ZURU (New Zealand)',
    tier: 'not-boycotted-verified',
    source: 'https://zuru.com/',
    checkedAt: '2026-12-04',
    note: 'NO. ZURU is a New Zealand toy company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Zoro Holdings 515149607, Zur Group 515119196.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hape',
    company: 'Hape Holding (Germany/Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.hape.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Hape is a European wooden-toy maker - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Hotoys 513715110, Hypertoy 514638303.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ergobaby',
    company: 'Ergobaby (US)',
    tier: 'us-parent-rule',
    source: 'https://ergobaby.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Ergobaby is an American baby-carrier company (Los Angeles) - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'BabyBjorn',
    company: 'BabyBjorn AB (Sweden)',
    tier: 'not-boycotted-verified',
    source: 'https://www.babybjorn.com/',
    checkedAt: '2026-12-04',
    note: 'NO. BabyBjorn is Swedish - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Baby Star Motzarei Tinokot 514270081, Shnir Babies\' Products 511563355.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Stokke',
    company: 'Stokke AS (Norway)',
    tier: 'not-boycotted-verified',
    source: 'https://www.stokke.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Stokke is Norwegian - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: סטוקופין ישראל 510184419.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'CYBEX',
    company: 'CYBEX GmbH (Germany, Goodbaby International)',
    tier: 'not-boycotted-verified',
    source: 'https://www.cybex-online.com/',
    checkedAt: '2026-12-04',
    note: 'NO. CYBEX is a German baby-gear brand owned by Goodbaby International (China) - no Israeli subsidiary, no own operations, no BDS listing. Registry collision rejected: Cyex Ltd 515376283.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Maxi-Cosi',
    company: 'Maxi-Cosi / Dorel Industries (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.maxi-cosi.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Maxi-Cosi belongs to Dorel Industries, a Canadian group - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Dorel Real Estate 514683614, Dorel Construction 516588456.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Britax',
    company: 'Britax Child Safety (UK/US)',
    tier: 'not-boycotted-verified',
    source: 'https://www.britax.com/',
    checkedAt: '2026-12-04',
    note: 'NO, flagged. Britax child seats are run out of the UK/US under a holding structure that has changed hands; no Israeli subsidiary or own operations found, no BDS listing. FLAG: if Ahmed treats the US operating company as decisive the way he does for American brands, this would flip to YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nuna',
    company: 'Nuna International (Netherlands)',
    tier: 'not-boycotted-verified',
    source: 'https://www.nuna.eu/',
    checkedAt: '2026-12-04',
    note: 'NO. Nuna is a Dutch baby-gear brand - no Israeli subsidiary, no own operations, no BDS listing.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Medela',
    company: 'Medela AG (Switzerland)',
    tier: 'not-boycotted-verified',
    source: 'https://www.medela.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Medela is a Swiss breastfeeding-equipment company - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Meda Trust Assets 517001202, Medlab Medical 512179359.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Steve Madden',
    company: 'Steven Madden, Ltd. (US)',
    tier: 'us-parent-rule',
    source: 'https://www.stevemadden.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Steve Madden is an American footwear company (Long Island City) - US-nationality rule. Registry collisions rejected: Steve\'s Packs 512660143, Steve Automat 514080191, Steve Car Investments 515653145.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hush Puppies',
    company: 'Wolverine World Wide (US)',
    tier: 'us-parent-rule',
    source: 'https://www.hushpuppies.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Hush Puppies is a Wolverine World Wide (American) brand - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nine West',
    company: 'Nine West / Authentic Brands Group (US)',
    tier: 'us-parent-rule',
    source: 'https://www.ninewest.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Nine West is an American brand under Authentic Brands Group - US-nationality rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Clarks',
    company: 'Clarks (C&J Clark, UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.clarks.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Clarks is a British shoe company (Somerset) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Clarks company, only Israeli shoe retailers and Skechers Footwear Ltd 515493070.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ECCO',
    company: 'ECCO Sko A/S (Denmark)',
    tier: 'not-boycotted-verified',
    source: 'https://www.ecco.com/',
    checkedAt: '2026-12-04',
    note: 'NO. ECCO is Danish - no Israeli subsidiary, no own operations, no BDS listing. Registry near-match rejected: E.P.I Ecco Products Israel Ltd (517109815) looks like a local distributor, not the Danish maker.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Birkenstock',
    company: 'Birkenstock Holding (Germany)',
    tier: 'not-boycotted-verified',
    source: 'https://www.birkenstock.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Birkenstock is German - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: no Birkenstock company in the register.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ALDO',
    company: 'Aldo Group (Canada)',
    tier: 'not-boycotted-verified',
    source: 'https://www.aldoshoes.com/',
    checkedAt: '2026-12-04',
    note: 'NO. ALDO is a Canadian footwear group (Montreal) - no Israeli subsidiary, no own operations, no BDS listing. Registry collisions rejected: Eli David Shoes, Danilo Shoes, Meir Daniel\'s Shoes.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dr. Martens',
    company: 'Dr. Martens plc (UK)',
    tier: 'not-boycotted-verified',
    source: 'https://www.drmartens.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Dr. Martens is a British company (listed in London) - no Israeli subsidiary, no own operations, no BDS listing. Registry search read live: collisions only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Keter',
    company: 'Keter Home and Garden Products Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.amazon.eg/-/en/Keter-Darwin-Outdoor-Garden-Storage/dp/B09MNBMW6Y',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Keter Darwin page on amazon.eg, re-read 4 December 2026, still reads "Currently unavailable". Listing only, real absence.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'AHAVA',
    company: 'Ahava Dead Sea Laboratories Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.noon.com/egypt-en/dead-sea-mineral-body-exfoliator/N29322855A/p/',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The AHAVA page on noon Egypt, re-read 4 December 2026, carries no price in either English or Arabic and no out-of-stock marker either, so it stays listing only. The brand is named on the page; the price is simply not there.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'SABON',
    company: 'SABON (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sabon.com/',
    checkedAt: '2026-12-04',
    note: 'YES. SABON is an Israeli bath and body brand - Israeli nationality.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Moroccanoil',
    company: 'Moroccanoil Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514031053',
    checkedAt: '2026-12-04',
    note: 'YES, sold in both Egypt and the Gulf. Registry record read live: Moroccanoil Israel Ltd, 514031053. noon Egypt brand store from BX232-004 plus the Moroccanoil styling category on noon UAE, both read live; merge with the BX232 row. Other sources: https://www.noon.com/egypt-en/moroccanoil/, https://www.noon.com/uae-en/beauty/hair-care/styling-products-17991/moroccanoil/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Osem',
    company: 'Osem Investments / Nestle (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.osem.co.il/',
    checkedAt: '2026-12-04',
    note: 'YES. Osem is an Israeli food company (Nestle-controlled since 2016) - Israeli nationality gives YES, and Nestle is already rowed YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Elite',
    company: 'Strauss Group Ltd (Israel) - Elite brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520003781',
    checkedAt: '2026-12-04',
    note: 'YES. Elite is the chocolate, candy and coffee brand of Strauss Group (brand page read live), and Strauss Group Ltd is an active Israeli public company, 520003781, read live in the registry. Elite has no separate registry record under its brand or legal name, which is why it was held; the ownership chain is the citation. Other sources: https://brands.mako.co.il/brands/strauss-elite.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tnuva',
    company: 'Tnuva (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513566836',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Tnuva International Ltd (513566836, Petah Tikva), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sabra',
    company: 'Sabra Dipping Company (Strauss Group, Israel / PepsiCo JV)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sabra.com/',
    checkedAt: '2026-12-04',
    note: 'YES. Sabra is the Strauss Group\'s Israeli-US hummus brand - Israeli ownership, so YES.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Netafim',
    company: 'Netafim (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513769091',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Netafim Ltd (513769091, Givatayim), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shufersal',
    company: 'Shufersal Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520022732',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Shufersal Ltd (520022732, Rishon LeZion, 1957), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Check Point',
    company: 'Check Point Software Technologies (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520042821',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Check Point Software Technologies Ltd. (520042821, Tel Aviv), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Waze',
    company: 'Waze Mobile (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514100056',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Waze Mobile Ltd (514100056, Tel Aviv), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fiverr',
    company: 'Fiverr International (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514440874',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Fiverr International Ltd (514440874, Tel Aviv, 2010), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'monday.com',
    company: 'monday.com Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514744887',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Monday.Com Ltd (514744887, Tel Aviv), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Gett',
    company: 'Gett (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514593573',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: GT Get Taxi Systems Ltd (514593573, Tel Aviv, 2011), active - Gett\'s Israeli entity.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sano',
    company: 'Sano (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511947988',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Sano International Ltd (511947988, Hod HaSharon, 1994), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kitan',
    company: 'Kitan Textile Industries (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520026311',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Kitan Textile Industries Ltd (Hebrew: Tashluvet Kitan), 520026311, Tel Aviv-Yafo, incorporated 1958, active. This corrects the BX225-CORR hold: the brand name did not match, the legal name does.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Delta Galil',
    company: 'Delta Galil Industries (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520025602',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Delta Galil Industries Ltd. (520025602, Caesarea, 1961), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Castro',
    company: 'Castro Model Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520037649',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Castro Model Ltd (520037649, Bat Yam, 1973), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Super-Pharm',
    company: 'Super-Pharm (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.super-pharm.co.il/',
    checkedAt: '2026-12-04',
    note: 'YES. Super-Pharm is Israel\'s largest pharmacy and cosmetics chain - Israeli nationality.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Amdocs',
    company: 'Amdocs (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511251217',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Amdocs (Israel) Ltd. (511251217, Ra\'anana), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'NICE',
    company: 'NICE Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520036872',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Nice Ltd (520036872, Ra\'anana, 1986), an active public company. Not the biscuit brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Isracard',
    company: 'Isracard Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510706153',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Isracard Ltd (510706153, Bnei Brak, 1975), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Al',
    company: 'El Al Israel Airlines Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520017146',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: El Al Israel Airlines Ltd (520017146, Lod, 1948), an active public company. El Al is the Israeli flag carrier, distinct from the foreign carriers held under the branch-office ruling.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rami Levy',
    company: 'Rami Levy Chain Stores Marketing D.C.A. Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515345734',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Rami Levy Chain Stores Marketing D.C.A. Ltd (515345734, Jerusalem), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cofix',
    company: 'Cofix Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520038258',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Cofix Group Ltd (520038258, Modi-in-Maccabim-Re-ut, 1992), active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Golf',
    company: 'Golf & Co Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510289564',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Golf & Co Group Ltd (510289564, Netanya), an active public company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Elbit Systems',
    company: 'Elbit Systems Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520043027',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Elbit Systems Ltd (Hebrew: Elbit Maarachot), 520043027, Haifa, active public company. Israeli defence and electronics group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tempo',
    company: 'Tempo Beer Industries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520032848',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Tempo Beer Industries Ltd (Hebrew: Tempo Taasiyot Bira), 520032848, Netanya, active private company. Owner of the Goldstar and Maccabee beer brands and the Israeli PepsiCo franchise bottler.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mey Eden',
    company: 'Mey Eden Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511310476',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Mey Eden Ltd (Hebrew: Mei Eden), 511310476, Petah Tikva, active private company. Israeli mineral-water bottler.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Soglowek',
    company: 'Soglowek Industries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510182702',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Soglowek Industries Ltd (Hebrew: Zoglowek Taasiyot), 510182702, Shlomi, incorporated 1958, active private company. Also holds Soglowek Marketing Ltd (513442160), its sales arm.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shamir Salads',
    company: 'Shamir Salads 2006 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513789818',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Shamir Salads 2006 Ltd (Hebrew: Salatei Shamir 2006), 513789818, Barqan, active private company. Related entity Shamir Israel Ltd (513140723) also active.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Strauss',
    company: 'Strauss Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520003781',
    checkedAt: '2026-12-04',
    note: 'YES. Closes the BX225-CORR hold: Strauss Group Ltd, 520003781, Petah Tikva, active public company, incorporated 1933, read live in the registry. The group own site was dead, the registry record is the citation.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yotvata',
    company: 'Yotvata Dairies in Memory of Ori Chorazo Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512545377',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Yotvata Dairies in Memory of Ori Chorazo Ltd., 512545377, Petah Tikva, active private company.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'ICL',
    company: 'ICL Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520027830',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: ICL Group Ltd (Hebrew: ICL Group), 520027830, Tel Aviv-Yafo, active public company. The Israeli fertilizer and specialty-chemicals group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Terminal X',
    company: 'Terminal X Online Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515722536',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Terminal X Online Ltd, 515722536, Bnei Brak, active public company. Israeli online fashion retailer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hamashbir',
    company: 'Hamashbir 365 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513389270',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Hamashbir 365 Ltd (Hebrew: HaMashbir 365), 513389270, Netanya, active public company. Israeli department store chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Adika',
    company: 'N. N. Adika (1995) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512245457',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: N. N. Adika (1995) Ltd (Hebrew: Adika), 512245457, Jerusalem, active private company. Israeli fashion retailer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Isrotel',
    company: 'Isrotel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520042482',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Isrotel Ltd, 520042482, Tel Aviv-Yafo, active public company. Israeli hotel chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Israir',
    company: 'Israir Airlines & Tourism Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511483133',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Israir Airlines & Tourism Ltd., 511483133, Givatayim, active private company. Israeli airline, rowed on its own Israeli registration.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Coca-Cola Israel',
    company: 'the central bottling company limited (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510482136',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: the central bottling company limited (Hebrew: HaChevra HaMerkazit LeYitzur Mashkaot Kalim), 510482136, Bnei Brak, active private company. The Israeli Coca-Cola bottler and franchise holder.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Be',
    company: 'Shufersal Ltd (Israel) - Be chain',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520022732',
    checkedAt: '2026-12-04',
    note: 'YES. Be is the Israeli drugstore chain formerly called New-Pharm, acquired by Shufersal in 2017 and rebranded Be in 2018 (Globes, read live). Shufersal Ltd, 520022732, is an active Israeli public company read live in the registry. Chase done: Bifarm Ltd is not the operator, so it is not used. Other sources: https://en.globes.co.il/en/article-shufersal-rebrands-new-pharm-launches-as-be-1001262363.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Electra Consumer Products',
    company: 'Electra Consumer Products (1970) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520039967',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Electra Consumer Products (1970) Ltd, 520039967, Rishon LeZion, active public company. Israeli electrical and consumer-goods retail group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Yochananof',
    company: 'Sarit Yochananof Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516053253',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Sarit Yochananof Ltd (Hebrew: Sarit Yochananof), 516053253, Rishon LeZion, active private company. Israeli supermarket chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tiv Taam',
    company: 'Tiv Taam Holdings 1 Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041187',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Tiv Taam Holdings 1 Ltd, 520041187, Emek Hefer industrial park, active public company. Israeli supermarket chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tiny Love',
    company: 'Tiny Love Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.noon.com/uae-en/tiny-love-gymini-deluxe-infant-activity-mat/Z0F68B60E3DAF0682B0A6Z/p/',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Gymini Deluxe page on noon UAE, re-read 4 December 2026, says the product is not available in Arabic, so the absence is real. Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Laline',
    company: 'Laline Candles and Soaps Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513057067',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Laline Candles and Soaps Ltd (Hebrew: Laline), 513057067, Lod, incorporated 2000, active private company. Israeli bath and body brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sea of Spa',
    company: 'Sea of Spa Dead Sea Laboratories Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.noon.com/egypt-en/sea-of-spa-black-pearl-smooth-out-eye-and-lip-contour-cream-1-ounce/Z51C1C31D21AD762FA84FZ/p/',
    checkedAt: '2026-12-04',
    note: 'YES, availability still not verified after re-check. The Sea of Spa Black Pearl page on noon Egypt, re-read 4 December 2026, carries no price in either script and no stock marker. Listing only.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hoodies',
    company: 'Hoodies Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513973099',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Hoodies Ltd (Hebrew: Hoodies), 513973099, Rosh HaAyin, incorporated 2007, active private company. Israeli fashion retail chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Renuar',
    company: 'Renwar Fashion Manufacturing & Marketing (1993) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511902801',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Renwar Fashion Manufacturing & Marketing (1993) Ltd (Hebrew: Renuar Ofna), 511902801, Rishon LeZion, active private company. Israeli fashion chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Materna',
    company: 'Materna Holdings Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514321850',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Materna Holdings Ltd (Hebrew: Materna Holdings), 514321850, Shoham, active private company. Israeli infant-formula maker.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shilav',
    company: 'Shilav Direct Marketing to the Maternity House Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510722291',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Shilav Direct Marketing to the Maternity House Ltd (Hebrew: Shilav), 510722291, Kiryat Sde HaTeufa, active private company. Israeli baby and maternity store chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Roladin',
    company: 'Roladin Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/512054750',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Roladin Ltd (Hebrew: Roladin), 512054750, Kadima, active private company. Israeli bakery-cafe chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Max Brenner',
    company: 'Max Brenner Industries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515134583',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Max Brenner Industries Ltd (Hebrew: Max Brenner Taasiyot), 515134583, Petah Tikva, active private company. Also Max Brenner Retail Ltd (516222247). Israeli chocolate brand.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dor Alon',
    company: 'Dor-Alon Energy in Israel (1988) Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520043878',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Dor-Alon Energy in Israel (1988) Ltd, 520043878, Yokneam, active public company. Israeli fuel and convenience retail group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kamada',
    company: 'Kamada Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511524605',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Kamada Ltd (Hebrew: Kamada), 511524605, Rehovot, active public company. Israeli plasma-derived pharmaceutical maker.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Victory',
    company: 'Victory Supermarket Chain Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514068980',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Victory Supermarket Chain Ltd (Hebrew: Victory Rashet Supermarketim), 514068980, Yavne, active public company. Israeli supermarket chain.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Azrieli',
    company: 'Azrieli Group Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510960719',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Azrieli Group Ltd. (Hebrew: Kvutzat Azrieli), 510960719, Tel Aviv-Yafo, incorporated 1983, active public company. Israeli mall and real-estate group.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Paz',
    company: 'Paz Retail and Energy Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510216054',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Paz Retail and Energy Ltd (Hebrew: Paz Kmaonaut VeEnergia), 510216054, Yokneam, active public company. Israeli fuel and convenience retail group, owner of the Yellow convenience stores.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sonol',
    company: 'Sonol Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510902729',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Sonol Israel Ltd (Hebrew: Sonol Israel), 510902729, Netanya, active private company. Israeli fuel retailer.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Delek',
    company: 'Delek Group Holdings Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514669878',
    checkedAt: '2026-12-04',
    note: 'YES. Registry records read live: Delek Group Holdings Israel Ltd, 514669878, Herzliya, active private company, and Delek Petroleum Ltd, 513343285, Herzliya, active private company. Israeli fuel and energy group. Other sources: https://www.israel.com/companies/513343285.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Golan Heights Winery',
    company: 'Golan Heights Winery Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510942840',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Golan Heights Winery Ltd (Hebrew: Yekev Ramat HaGolan), 510942840, Katzrin, active private company. Makers of the Yarden, Gamla and Golan wines.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Barkan',
    company: 'Barkan Wineries Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/520041682',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Barkan Wineries Ltd (Hebrew: Yekvei Barkan), 520041682, Hulda, active private company. Israeli winery.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dexcel',
    company: 'Dexcel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510477748',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Dexcel Ltd., 510477748, Or Akiva, active private company. Israeli pharmaceutical maker.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ahava, Sea of Spa, Moroccanoil',
    company: 'Ahava Dead Sea Laboratories Ltd; Sea of Spa Dead Sea Laboratories Ltd; Moroccanoil Israel Ltd',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/511334252',
    checkedAt: '2026-12-04',
    note: 'YES, but the Gulf half of BX233-004, 005 and 006 is not verified to the new standard. The noon UAE brand and category pages for these three list products, but I did not open individual items to see a buyable price, so treat them as listed, not confirmed available, until checked item by item. Verdicts unchanged: Ahava 511334252, Sea of Spa 515806891, Moroccanoil 514031053, all read live. Other sources: https://www.israel.com/companies/515806891, https://www.israel.com/companies/514031053, https://www.noon.com/uae-en/beauty/sea_of_spa/, https://www.noon.com/uae-en/beauty/hair-care/styling-products-17991/moroccanoil/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Elementor',
    company: 'Elementor Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515188365',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Elementor Ltd (Hebrew: Elementor), 515188365, Ramat Gan, active private company. Website builder used by Egyptian web designers and agencies, several of which advertise Elementor work (negmaia.com, read live). Other sources: https://negmaia.com/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Playtika',
    company: 'Playtika Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514434133',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Playtika Ltd (Hebrew: Playtika), 514434133, Herzliya, active private company. Free-to-play mobile games (Bingo Blitz, Slotomania and others) distributed worldwide through the app stores, so reachable from Egypt.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Similarweb',
    company: 'Similarweb Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514244714',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Similarweb Ltd, 514244714, Givatayim, active public company. Web-analytics service used by marketers; business tool rather than a consumer product.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tabnine',
    company: 'Tabnine Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/514868579',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Tabnine Ltd (Hebrew: Tabnine), 514868579, Ra-anana, incorporated 2013, active private company. AI coding assistant used by developers; business tool rather than a consumer product.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nayax',
    company: 'Nayax Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/513639013',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Nayax Ltd, 513639013, Herzliya, active public company. Cashless payment and telemetry for vending and retail machines; business tool rather than a consumer product.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rapyd',
    company: 'Rapyd Payments Israel Ltd (Israel)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/516003837',
    checkedAt: '2026-12-04',
    note: 'YES. Registry record read live: Rapyd Payments Israel Ltd, 516003837, Tel Aviv-Yafo, active private company. Payments infrastructure; business tool rather than a consumer product.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Henkel Soad',
    company: 'Henkel Soad Ltd (Israel) - Henkel Israeli subsidiary',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/510494321',
    checkedAt: '2026-12-04',
    note: 'YES, correction adding the registry record. Henkel Soad Ltd. (Hebrew: Henkel Soad), 510494321, Netanya, active private company, incorporated 11 March 1968, last annual report 2026, registered address Regev Arie 4, Netanya. Read live. The Israeli subsidiary behind the Henkel home-care brands including Perwoll; already YES on the parent filing, this row supplies the missing company number.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Alpa-BDF',
    company: 'Alpa-BDF Ltd (Israel) - Beiersdorf Israeli company',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.israel.com/companies/515865194',
    checkedAt: '2026-12-04',
    note: 'YES, correction adding the registry record. Alpa-BDF Ltd (Hebrew: Alpa-BDF), 515865194, Herzliya, active private company, incorporated 25 June 2018, last annual report 2026, registered address Medinat HaYehudim 89, Herzliya. Read live. The Beiersdorf Israeli company behind Hansaplast; already YES on the parent filing, this row supplies the missing company number.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Raffaello',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/raffaello-t3-coconut-choco-30g/p/173803',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Ferrero-owned: the Carrefour Egypt product listing itself reads "Ferrero Rocher Raffaello Coconut Chocolate", and Ahmed ruled Ferrero boycotted on 29 November (all its countries and brands). On an Egyptian shelf: the 30 g Raffaello page on Carrefour Egypt, read live 4 December 2026, shows EGP 51.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Extra gum',
    company: 'Mars, Incorporated (USA) - Wrigley',
    tier: 'us-parent-rule',
    source: 'https://www.mars.com/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. New row. EXTRA is listed on Mars own brands page, read live 4 December 2026, under the Wrigley confectionery business; Mars is a US company, so the brand is boycotted under the US-nationality rule. On an Egyptian shelf: the Extra spearmint 14 g page on Carrefour Egypt shows EGP 13, and the 60-piece peppermint pack shows EGP 114, both read live the same day. Other sources: https://www.carrefouregypt.com/mafegy/en/chewing-gum/extra-gum-spearmint-14g/p/19504.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nerf',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/nerf',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Hasbro brand not previously rowed by name. Nerf is Hasbro own brand store line, read live 4 December 2026; Hasbro is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Nerf Elite 2.0 Trio SD-3 page on Jumia Egypt, read live the same day, shows EGP 1,162.00. Other sources: https://www.jumia.com.eg/nerf-elite-2.0-trio-sd-3-135098345.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fisher-Price',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/fisher-price',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Mattel brand not previously rowed by name. Fisher-Price sits on Mattel own site under its own section, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Fisher-Price 3-in-1 Spin and Sort Activity Center on Jumia Egypt, read live the same day, shows EGP 4,020.00. Other sources: https://www.jumia.com.eg/fisher-price-3-in-1-spin-sort-activity-center-ggc60-134847309.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kinder Bueno',
    company: 'Ferrero Group (Italy) - ruled boycotted by Ahmed (29/11)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/kinder-bueno12-5g/p/688897',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds an Egyptian supermarket price to the Kinder row already in the file (BX248): Carrefour Egypt lists \'Kinder Bueno Chocolate 12.5g\' at EGP 27.99 (read live today). Ferrero is boycotted by Ahmed\'s own ruling of 29/11, so the basis is unchanged. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'UNO',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/uno',
    checkedAt: '2026-12-04',
    note: 'YES. New row. UNO is a Mattel brand, on Mattel own site read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Mattel Games UNO Classic page on Jumia Egypt, read live the same day, shows EGP 25.00 and EGP 80.00. Other sources: https://www.jumia.com.eg/general-mattel-games-uno-classic-card-game-133807373.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Paw Patrol',
    company: 'Spin Master (Canada)',
    tier: 'egypt-local-verified',
    source: 'https://www.spinmaster.com/en-us/brands/paw-patrol/',
    checkedAt: '2026-12-04',
    note: 'NO. New row. Paw Patrol is a Spin Master brand, on Spin Master own brand page read live 4 December 2026. Spin Master is Canadian, and the existing Spin Master row in this file (BX195-005) is NO for that reason: no Israeli subsidiary, no own operations, no BDS listing. So Paw Patrol follows it as NO. On an Egyptian shelf all the same: the Spin Master Paw Patrol Rescue Mission set on Jumia Egypt, read live 4 December 2026, shows EGP 1,651.00 and EGP 2,139.00. Other sources: https://www.jumia.com.eg/spin-master-paw-patrol-rescue-mission-6047061-135125205.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mega Bloks',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.jumia.com.eg/ar/bingo-mattel-mega-bloks-bigger-building-bag-150pcs-blue-134651101.html',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Mattel building-toy brand not previously in the file. The Jumia Egypt listing names Mattel MEGA BLOKS directly; Mattel is a US company, so boycotted under the US-nationality rule (same basis as the existing Mattel row BX169-006). Price on Jumia Egypt, read live 4 December 2026: 6,300.00 Egyptian pounds for the 150-piece bag, with 25.00 pounds shipping shown separately.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Scrabble',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/scrabble',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Mattel game brand not previously in the file. Scrabble is on Mattel own site, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule (same basis as BX169-006). On an Egyptian shelf: the Mattel Scrabble Board Game page on Jumia Egypt, read live the same day, shows EGP 225.00 and EGP 275.00. Other sources: https://www.jumia.com.eg/mattel-scrabble-board-game-134661693.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kinder Country',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/kinder-chocolate-w-cereal-23-5g-20/p/480718',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Ferrero line not previously rowed by name. Ahmed ruled Ferrero boycotted on 29 November, all its countries and brands. On an Egyptian shelf: the Kinder Country 23.5 g 20-pack page on Carrefour Egypt, read live 4 December 2026, shows EGP 596. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gillette Mach3',
    company: 'Procter & Gamble (USA) - Gillette',
    tier: 'us-parent-rule',
    source: 'https://us.pg.com/brands/',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Gillette product line not previously rowed by name. Gillette is on Procter and Gamble own brands page, read live 4 December 2026, and P and G is a US company, so boycotted under the US-nationality rule. The Jumia Egypt listing names the brand itself ("Mach3 Men-s Handle + 2 Blades - Gillette"), read live the same day, at EGP 339 and EGP 410; Carrefour Egypt lists the 8-blade pack too. Other sources: https://www.jumia.com.eg/gillette-mach3-mens-handle-2-blades-45131191.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Remington',
    company: 'Spectrum Brands (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.spectrumbrands.com/',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Remington is on Spectrum Brands own corporate site, read live 4 December 2026, and Spectrum Brands is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Remington R4 Style Series rotary shaver on Carrefour Egypt, read live the same day, shows EGP 4,169. Other sources: https://www.carrefouregypt.com/mafegy/en/men-s-shavers/remington-m-shaver-r4002/p/675924.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Jenga',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/jenga',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Hasbro game not previously in the file. Jenga is on Hasbro own brand store, read live 4 December 2026; Hasbro is a US company, so boycotted under the US-nationality rule (same basis as BX169-005). On an Egyptian shelf: the Hasbro Jenga Tetris game on Jumia Egypt, read live the same day, shows EGP 260.00 and EGP 299.00. Other sources: https://www.jumia.com.eg/hasbro-jenga-tetris-game-a4843-135041927.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kinder Joy',
    company: 'Ferrero (Italy/Luxembourg)',
    tier: 'owner-ruling',
    source: 'https://www.carrefouregypt.com/mafegy/en/kids-chocolates/kinder-joy-choco-for-boys-20g/p/419556',
    checkedAt: '2026-12-04',
    note: 'YES. New row, a Ferrero line not previously rowed by name. Ahmed ruled Ferrero boycotted on 29 November, all its countries and brands. On an Egyptian shelf: the Kinder Joy 20 g page on Carrefour Egypt, read live 4 December 2026, shows EGP 54, with a 16-pack also listed. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Monopoly',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/monopoly',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Monopoly is on Hasbro own brand store, read live 4 December 2026; Hasbro is a US company, so boycotted under the US-nationality rule (same basis as BX169-005). On an Egyptian shelf: the Hasbro brand storefront on Jumia Egypt, read live the same day, lists the Hasbro Games Monopoly Deal card game at EGP 85.00, down from EGP 93.50. This corrects my earlier pass, which only found generic copies. Other sources: https://www.jumia.com.eg/hasbro/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Play-Doh',
    company: 'Hasbro (USA)',
    tier: 'us-parent-rule',
    source: 'https://shop.hasbro.com/en-us/play-doh',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Play-Doh is on Hasbro own brand store, read live 4 December 2026, and Hasbro is a US company, so boycotted under the US-nationality rule. On an Egyptian shelf: the Hasbro storefront on Jumia Egypt, read live the same day, lists the Play-Doh Dino Crew Growin Tall Bronto at EGP 1,327.00. Earlier I only found third-party play-dough, which is why this was not rowed before. Other sources: https://www.jumia.com.eg/hasbro/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Matchbox',
    company: 'Mattel (USA)',
    tier: 'us-parent-rule',
    source: 'https://www.mattel.com/en-us/matchbox',
    checkedAt: '2026-12-04',
    note: 'YES. New row. Matchbox is on Mattel own site, read live 4 December 2026; Mattel is a US company, so boycotted under the US-nationality rule (same basis as BX169-006). On an Egyptian shelf: the Mattel storefront on Jumia Egypt, read live the same day, lists Matchbox die-cast vehicles at EGP 170.00 and EGP 197.00. Other sources: https://www.jumia.com.eg/mattel/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Priorin',
    company: 'Bayer AG (Germany) - Priorin is a Bayer Consumer Health brand on Bayer\'s own hair-health page',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.bayer.com/en/portfolio/consumer-health/supporting-hair-and-scalp-health',
    checkedAt: '2026-12-04',
    note: 'Bayer\'s own consumer-health page for hair and scalp health lists \'Priorin(R)\' as its product (read live today). Bayer is already boycotted with a registry basis: Bayer Israel Ltd, reg. 514081256, Hod HaSharon (read live in BX73), so the brand follows the parent. Egyptian retail: Jumia\'s official Bayer storefront lists \'Priorin N 90 Capsules\' at EGP 1,745.00 and \'Priorin 120 Capsules\' at EGP 4,320.00 (read live today) - the storefront settles that the product is genuine and priced in Egypt; the verdict rests on Bayer\'s own page plus the registry entry. Other sources: https://www.jumia.com.eg/bayer/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mirena',
    company: 'Bayer AG (Germany) - Mirena is a Bayer pharmaceutical brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.mirena-us.com/',
    checkedAt: '2026-12-04',
    note: 'Mirena is Bayer\'s levonorgestrel IUD; its own product site (mirena-us.com, read live today) is Bayer\'s brand site and Bayer\'s own portfolio page carries the product. Boycotted parent flips the brand - Bayer Israel Ltd, reg. 514081256 (read live in BX73). Egyptian retail: Jumia\'s official Bayer storefront lists \'Mirena INTRAUTERINE DEVICES (Hormonal Contraceptive)\' at EGP 2,999.00 (read live today). Both halves: Bayer ownership page + storefront price. Other sources: https://www.jumia.com.eg/bayer/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Peptamen',
    company: 'Nestle SA (Switzerland) - Peptamen is a Nestle Health Science brand',
    tier: 'owner-ruling',
    source: 'https://www.nestlehealthscience.com/brands/peptamen',
    checkedAt: '2026-12-04',
    note: 'Nestle Health Science\'s own global site carries Peptamen as a brand (nestlehealthscience.com/brands/peptamen, read live today). Nestle is boycotted by name under the criteria (Nescafe, KitKat, Cerelac and other Nestle rows already YES), so the brand follows the parent. Egyptian retail: Jumia\'s official Nestle storefront lists \'NESTLE Peptamen Junior Milk Powder 400g - Specialized Nutritional Formula for Children\' at EGP 1,850.00 (read live today). Other sources: https://www.jumia.com.eg/nestle/. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Felix',
    company: 'Nestle SA (Switzerland) - Felix is a Purina (Nestle Purina PetCare) brand',
    tier: 'owner-ruling',
    source: 'https://www.purina.eu/brands/felix',
    checkedAt: '2026-12-04',
    note: 'Purina\'s own brand page for Felix (purina.eu/brands/felix, read live today) sits inside Nestle Purina PetCare, and Purina is already rowed YES at BX68-004 under the Nestle by-name ruling; the line follows the parent. Egyptian retail: Jumia\'s official Nestle storefront lists \'NESTLE Purina Felix Cat Food With Chicken Pouch 85g Pack of 26\' at EGP 1,600.00 and the kitten variant at EGP 1,610.00 (read live today). Other sources: https://www.jumia.com.eg/nestle/. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Colgate Total',
    company: 'Colgate-Palmolive Company (US) - Colgate Total is a Colgate brand line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.colgate.com/en-us/colgate-total',
    checkedAt: '2026-12-04',
    note: 'Colgate\'s own site carries Colgate Total as its own line (colgate.com/en-us/colgate-total, read live today). Colgate-Palmolive is already boycotted with a registry basis: Colgate Palmolive Israel Ltd, reg. 514850486, Petah Tikva (read live in BX50), so the line follows the parent. Egyptian retail: Jumia\'s official Colgate storefront lists \'Colgate Total Advanced Whitening Toothpaste 181g\' at EGP 470.00 and at EGP 421.00 from a second seller (read live today). Other sources: https://www.jumia.com.eg/colgate/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Infallible',
    company: 'L\'Oreal SA (France) - Infallible is a L\'Oreal Paris line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lorealparisusa.com/brands/infallible',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own site carries Infallible as a brand line (lorealparisusa.com/brands/infallible, read live today). L\'Oreal is already boycotted with a registry basis: L\'Oreal Israel Ltd, reg. 520041757 (rowed at BX171), so the line follows the parent. Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Infaillible More Than Concealer - 329 Cashew\' at EGP 609.00 and \'Infaillible 24H Fresh Wear Foundation In A Powder 20 Ivory\' at EGP 800.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Excellence Creme',
    company: 'L\'Oreal SA (France) - Excellence Creme is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.lorealparisusa.com/hair-color/permanent/excellence-creme-permanent-triple-protection-hair-color',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own product page for Excellence Creme (read live today). Parent L\'Oreal is boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Excellence Creme Hair Color - 4 Brown\' at EGP 335.00 and \'- 5.3 Light Golden Brown\' at EGP 335.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Casting Creme Gloss',
    company: 'L\'Oreal SA (France) - Casting Creme Gloss is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris.co.uk/hair-colour/casting-creme-gloss',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own page for Casting Creme Gloss (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Casting Creme Gloss Hair Color - 500 Light Brown\' at EGP 409.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Prodigy',
    company: 'L\'Oreal SA (France) - Prodigy is a L\'Oreal Paris hair-color line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/hair-color/prodigy',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own Middle East site carries Prodigy (loreal-paris-me.com/en/hair-color/prodigy, read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Prodigy Ammonia Free Hair Color - 5.3 Light Golden Brown\' at EGP 401.00 and \'- 6.32 Pearl Brown\' at EGP 401.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Paradise Extatic',
    company: 'L\'Oreal SA (France) - Paradise Extatic is a L\'Oreal Paris mascara line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/paradise-extatic/extatic-mascara',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own Middle East site carries Paradise Extatic (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Paradise Extatic Waterproof Mascara\' at EGP 405.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'Oreal Paris Hyaluron Expert',
    company: 'L\'Oreal SA (France) - Hyaluron Expert is a L\'Oreal Paris skincare line',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal-paris-me.com/en/face-care/hyaluron-expert',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal Paris\'s own Middle East site carries Hyaluron Expert (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (BX171). Egyptian retail: Jumia\'s official L\'Oreal storefront lists \'Hyaluron Expert 1.5% Hyaluronic Acid Serum 15ml\' at EGP 389.00, the day cream 50ml at EGP 260.00 (eye cream) and the night cream mask at EGP 471.00 (read live today). Other sources: https://www.jumia.com.eg/loreal/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Barni',
    company: 'Mondelez International (US) - Barni is a Mondelez brand',
    tier: 'not-boycotted-verified',
    source: 'https://www.mondelezinternational.com/our-brands/barni/',
    checkedAt: '2026-12-04',
    note: 'No price in this row - verdict only, and nothing in it claims a shelf price.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Redken',
    company: 'L\'Oreal SA (France) - Redken is in L\'Oreal\'s Professional Products Division',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.loreal.com/en/brands/professional-products-division/redken/',
    checkedAt: '2026-12-04',
    note: 'L\'Oreal\'s own brand page for Redken inside its Professional Products Division (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Redken storefront lists \'Redken Extreme Conditioner 1L\' at EGP 299.00 and \'Redken 25 One United All-In-One Treatment\' at EGP 249.00 (read live today). Other sources: https://www.jumia.com.eg/redken/. Price read on https://www.jumia.com.eg/redken/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'La Roche-Posay Effaclar',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay-me.com/en/effaclar',
    checkedAt: '2026-12-04',
    note: 'La Roche-Posay\'s own Middle East site carries Effaclar as a line (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s La Roche-Posay storefront lists \'Effaclar Gel Moussant Purifiant 200ml\' at EGP 730.00 and \'Effaclar Micropeeling Purifying Gel 200ml\' at EGP 791.00 (read live today). Other sources: https://www.jumia.com.eg/la-roche-posay/. Price read on https://www.jumia.com.eg/la-roche-posay/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay Cicaplast Baume B5',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay.co.uk/en_GB/cicaplast-baume-b5-repairing-balm/LRP_035.html',
    checkedAt: '2026-12-04',
    note: 'La Roche-Posay\'s own product page for Cicaplast Baume B5+ (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s La Roche-Posay storefront lists \'Cicaplast Baume B5+ Ultra Repairing Soothing Balm 40ml\' at EGP 866.00 (read live today). Other sources: https://www.jumia.com.eg/la-roche-posay/. Price read on https://www.jumia.com.eg/la-roche-posay/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'La Roche-Posay Anthelios',
    company: 'L\'Oreal SA (France) - La Roche-Posay is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.laroche-posay-me.com/en/anthelios',
    checkedAt: '2026-12-04',
    note: 'La Roche-Posay\'s own Middle East site carries Anthelios (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s La Roche-Posay storefront lists \'Anthelios SPF50+ Age Correct Cream 50ml\' at EGP 1,299.00 and \'Anthelios Anti-Shine Invisible Fresh Mist 75ml\' at EGP 994.00 (read live today). Other sources: https://www.jumia.com.eg/la-roche-posay/. Price read on https://www.jumia.com.eg/la-roche-posay/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vichy Dercos',
    company: 'L\'Oreal SA (France) - Vichy is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy.fr/dercos',
    checkedAt: '2026-12-04',
    note: 'Vichy\'s own site carries the Dercos range (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171) (Vichy already rowed YES at BX40-002). Egyptian retail: Jumia\'s Vichy storefront lists \'Dercos Anti-Dandruff Shampoo Normal to Oily 200ml\' at EGP 1,099.00 and \'Dercos Densi-Solutions Shampoo 250ml\' at EGP 999.00 (read live today). Other sources: https://www.jumia.com.eg/vichy/. Price read on https://www.jumia.com.eg/vichy/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vichy Liftactiv',
    company: 'L\'Oreal SA (France) - Vichy is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vichy-me.com/en-ae/liftactiv',
    checkedAt: '2026-12-04',
    note: 'Vichy\'s own Middle East site carries the Liftactiv range (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Vichy storefront lists \'Liftactiv Collagen Specialist Day Cream 50ml\' at EGP 1,794.00 (read live today). Other sources: https://www.jumia.com.eg/vichy/. Price read on https://www.jumia.com.eg/vichy/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Garnier Micellar Cleansing Water',
    company: 'L\'Oreal SA (France) - Garnier is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.garnier.co.uk/our-brands/skin-care/micellar',
    checkedAt: '2026-12-04',
    note: 'Garnier\'s own site carries Micellar Cleansing Water (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171) (Garnier rowed YES at BX171-003). Egyptian retail: Jumia\'s Garnier storefront lists \'Micellar Water 100ml\' at EGP 90.00 and \'SkinActive Micellar Brightening 400ml\' at EGP 222.00 (read live today). Other sources: https://www.jumia.com.eg/garnier/. Price read on https://www.jumia.com.eg/garnier/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Garnier Color Naturals',
    company: 'L\'Oreal SA (France) - Garnier is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.garnierarabia.com/en/about-our-brands/hair-color/color-naturals',
    checkedAt: '2026-12-04',
    note: 'Garnier Arabia\'s own page for Color Naturals (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Garnier storefront lists \'Color Naturals Permanent Creme Hair Color - 6 Dark Blonde\' at EGP 122.00 and \'- 1 Black\' at EGP 165.00 (read live today). Other sources: https://www.jumia.com.eg/garnier/. Price read on https://www.jumia.com.eg/garnier/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Maybelline Super Stay',
    company: 'L\'Oreal SA (France) - Maybelline is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.maybelline.com/face-makeup/foundation-makeup/super-stay-full-coverage-foundation',
    checkedAt: '2026-12-04',
    note: 'Maybelline\'s own product page for Super Stay (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171) (Maybelline rowed YES at BX171-004). Egyptian retail: Jumia\'s Maybelline storefront lists \'Superstay Matte Ink Lipstick - 65 Seductress 5ml\' at EGP 557.00 (read live today). Other sources: https://www.jumia.com.eg/maybelline/. Price read on https://www.jumia.com.eg/maybelline/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Maybelline Lash Sensational',
    company: 'L\'Oreal SA (France) - Maybelline is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.maybelline.com/eye-makeup/mascara/lash-sensational-washable-mascara',
    checkedAt: '2026-12-04',
    note: 'Maybelline\'s own product page for Lash Sensational (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s Maybelline storefront lists \'Lash Sensational Sky High Mascara - Blue Mist\' at EGP 495.00 (read live today). Other sources: https://www.jumia.com.eg/maybelline/. Price read on https://www.jumia.com.eg/maybelline/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pampers Premium Care',
    company: 'Procter & Gamble (US) - Pampers is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.in.pampers.com/diapers-wipes/pampers-premium-care-diaper-pants',
    checkedAt: '2026-12-04',
    note: 'Pampers\' own site carries the Premium Care line (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live at BX71) (Pampers rowed YES at BX71-001). Egyptian retail: Jumia\'s Pampers storefront lists \'Premium Care Diapers Size 1 Newborn 2-5 kg\' at EGP 509.00 and \'Premium 5 Diapers 50 pieces\' at EGP 616.00 (read live today). Other sources: https://www.jumia.com.eg/pampers/. Price read on https://www.jumia.com.eg/pampers/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Oral-B Vitality',
    company: 'Procter & Gamble (US) - Oral-B is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://oralb.com/en-us/products/electric-toothbrushes/vitality-floss-action-electric-rechargeable-toothbrush/',
    checkedAt: '2026-12-04',
    note: 'Oral-B\'s own product page for the Vitality line (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live at BX71) (Oral-B rowed YES at BX50-014). Egyptian retail: Jumia\'s Oral-B storefront lists \'Oral-B Vitality 100 Cross Action Rechargeable Electric Toothbrush, Black\' at EGP 2,999.00 (read live today). Other sources: https://www.jumia.com.eg/oral-b/. Price read on https://www.jumia.com.eg/oral-b/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay Regenerist',
    company: 'Procter & Gamble (US) - Olay is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.olay.com/collections/regenerist',
    checkedAt: '2026-12-04',
    note: 'Olay\'s own site carries the Regenerist collection (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live at BX71) (Olay rowed YES at BX71-002). Egyptian retail: Jumia\'s Olay storefront lists \'Regenerist Whip 1.7 oz\' at EGP 3,212.00 and \'Regenerist Micro-Sculpting Cream SPF30\' at EGP 3,652.00 (read live today). Other sources: https://www.jumia.com.eg/olay/. Price read on https://www.jumia.com.eg/olay/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Olay Total Effects',
    company: 'Procter & Gamble (US) - Olay is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.olay.com/collections/total-effects-1',
    checkedAt: '2026-12-04',
    note: 'Olay\'s own site carries the Total Effects collection (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live at BX71). Egyptian retail: Jumia\'s Olay storefront lists \'Total Effects 7 in 1 Night 1.7 oz\' at EGP 3,845.00 (read live today). Other sources: https://www.jumia.com.eg/olay/. Price read on https://www.jumia.com.eg/olay/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dove Advanced Care',
    company: 'Unilever (boycotted) - Dove is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dove.com/us/en/collections/advanced-care.html',
    checkedAt: '2026-12-04',
    note: 'Dove\'s own site carries the Advanced Care collection (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Dove rowed YES at BX109-001). Egyptian retail: Jumia\'s Dove storefront lists \'Advanced Care Antiperspirant Deodorant Spray Even Tone 50ml\' at EGP 93.00 and 150ml at EGP 191.00 (read live today). Other sources: https://www.jumia.com.eg/dove/. Price read on https://www.jumia.com.eg/dove/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'transcript'
  },
  {
    brand: 'Dove Men+Care',
    company: 'Unilever (boycotted) - Dove is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.dove.com/us/en/men-care/about.html',
    checkedAt: '2026-12-04',
    note: 'Dove\'s own Men+Care page (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch). Egyptian retail: Jumia\'s official Unilever storefront lists \'Unilever Men+Care Extra Fresh Anti-Perspirant Deodorant Spray 250ml\' at EGP 265.00 (read live today). Other sources: https://www.jumia.com.eg/unilever/. Price read on https://www.jumia.com.eg/unilever/ today; that page is the brand\'s own Jumia shelf and is the page the integrator should re-read.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'CeraVe Foaming Cleanser',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/cleansers/facial-cleansers',
    checkedAt: '2026-12-04',
    note: 'CeraVe\'s own facial-cleanser page lists the Foaming Cleanser (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront lists \'Foaming Cleanser Normal to Oily 236ml\' at EGP 618.00 and 473ml at EGP 1,149.00 (read live today). Other sources: https://www.jumia.com.eg/cerave/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'CeraVe Blemish Control Cleanser',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/cleansers/facial-cleansers',
    checkedAt: '2026-12-04',
    note: 'CeraVe\'s own facial-cleanser page lists the Blemish Control Cleanser (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront lists \'Blemish Control Cleanser 236ml\' at EGP 712.00 (read live today). Other sources: https://www.jumia.com.eg/cerave/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'CeraVe Moisturizing Cream',
    company: 'L\'Oreal SA (France) - CeraVe is a L\'Oreal brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.cerave.com/skincare/moisturizers',
    checkedAt: '2026-12-04',
    note: 'CeraVe\'s own moisturizer page lists the Moisturizing Cream (read live today). Parent boycotted via L\'Oreal Israel Ltd, reg. 520041757 (read live at BX171). Egyptian retail: Jumia\'s CeraVe storefront lists \'Moisturizing Cream 340g\' at EGP 849.00 (read live today). Other sources: https://www.jumia.com.eg/cerave/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Eucerin Pigment Perfector',
    company: 'Beiersdorf AG (Germany) - Eucerin is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://int.eucerin.com/products',
    checkedAt: '2026-12-04',
    note: 'Eucerin\'s own international product page carries the Pigment Perfector line (read live today). Parent boycotted via Alpa-BDF Ltd, reg. 515865194 (Beiersdorf\'s Israeli entity, read live in an earlier batch). Egyptian retail: Jumia\'s Eucerin storefront lists \'Pigment Perfector Day Cream 50ml\' at EGP 1,772.00 and \'Pigment Perfector Cleansing Gel 200ml\' at EGP 867.00 (read live today). Other sources: https://www.jumia.com.eg/eucerin/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nivea Pearl & Beauty',
    company: 'Beiersdorf AG (Germany) - Nivea is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.nivea.co.uk/products',
    checkedAt: '2026-12-04',
    note: 'Nivea\'s own product page carries the Pearl & Beauty range (read live today). Parent boycotted via Alpa-BDF Ltd, reg. 515865194 (Beiersdorf\'s Israeli entity, read live in an earlier batch) (Nivea rowed YES at BX39-001). Egyptian retail: Jumia\'s Nivea storefront lists \'Pearl & Beauty Antiperspirant Roll-On 50ml\' at EGP 96.00 and the spray 150ml at EGP 190.00 (read live today). Other sources: https://www.jumia.com.eg/nivea/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nivea Men',
    company: 'Beiersdorf AG (Germany) - Nivea is a Beiersdorf brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.nivea.co.uk/products',
    checkedAt: '2026-12-04',
    note: 'Nivea\'s own product page carries the men\'s range (read live today). Parent boycotted via Alpa-BDF Ltd, reg. 515865194 (Beiersdorf\'s Israeli entity, read live in an earlier batch). Egyptian retail: Jumia\'s Nivea storefront lists \'Nivea Men Deep Dark Wood Antiperspirant Roll-On 50ml\' at EGP 100.00 and the spray 150ml at EGP 190.00 (read live today). Other sources: https://www.jumia.com.eg/nivea/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dettol Disinfectant',
    company: 'Reckitt Benckiser Group plc - Dettol is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.dettol.com.eg/en/our-products/index.html',
    checkedAt: '2026-12-04',
    note: 'Dettol\'s own Egypt product page carries the disinfectant range (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37) (Dettol rowed YES at BX37-001). Egyptian retail: Jumia\'s Dettol storefront lists \'Dettol Disinfectant 235ml\' at EGP 240.00 and 725ml at EGP 690.00 (read live today). Other sources: https://www.jumia.com.eg/dettol/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dettol Soap',
    company: 'Reckitt Benckiser Group plc - Dettol is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.dettol.com.eg/en/our-products/index.html',
    checkedAt: '2026-12-04',
    note: 'Dettol\'s own Egypt product page carries the soap range (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37). Egyptian retail: Jumia\'s Dettol storefront lists \'Dettol Soap Blue 85g\' at EGP 55.00 and \'Soap Honey 115ml\' at EGP 65.00 (read live today). Other sources: https://www.jumia.com.eg/dettol/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Veet Wax Strips',
    company: 'Reckitt Benckiser Group plc - Veet is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.veet.us/products',
    checkedAt: '2026-12-04',
    note: 'Veet\'s own product page carries the wax strips (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37) (Veet rowed YES earlier). Egyptian retail: Jumia\'s Veet storefront lists \'Wax Strips for Sensitive Skin 12 Stripes\' at EGP 143.00 and the bikini & underarm pack at EGP 169.00 (read live today). Other sources: https://www.jumia.com.eg/veet/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Veet Hair Removal Cream',
    company: 'Reckitt Benckiser Group plc - Veet is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.veet.us/products',
    checkedAt: '2026-12-04',
    note: 'Veet\'s own product page carries the hair-removal creams (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37). Egyptian retail: Jumia\'s Veet storefront lists \'Hair Removal Cream Sensitive Skin 100g\' at EGP 102.00 (read live today). Other sources: https://www.jumia.com.eg/veet/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sensodyne Deep Clean',
    company: 'Haleon plc - Sensodyne is a Haleon brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.sensodyne.com/en-gb/products/deep-clean-gel-toothpaste/',
    checkedAt: '2026-12-04',
    note: 'Sensodyne\'s own product page for Deep Clean (read live today). Parent boycotted via Haleon CH Israel Ltd, reg. 515690758 (read live in an earlier batch) (Sensodyne rowed YES earlier). Egyptian retail: Jumia\'s Sensodyne storefront lists \'Deep Clean Gel 100ml pack of 6\' at EGP 534.00 and 50ml at EGP 79.00 (read live today). Other sources: https://www.jumia.com.eg/sensodyne/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Finish Powerball',
    company: 'Reckitt Benckiser Group plc - Finish is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.finishdishwashing.com/products/detergents/power/',
    checkedAt: '2026-12-04',
    note: 'Finish\'s own product page for the Power range (read live today). Parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live at BX37) (Finish rowed YES at BX37-003). Egyptian retail: Jumia\'s Finish storefront lists \'Powerball Dishwasher Tablets 50 tabs Lemon Sparkle\' at EGP 599.00 and 77 tabs at EGP 1,174.00 (read live today). Other sources: https://www.jumia.com.eg/finish/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rexona Advanced Protection',
    company: 'Unilever - Rexona is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.rexona.com/au/products/advanced-protection.html',
    checkedAt: '2026-12-04',
    note: 'Rexona\'s own product page for Advanced Protection (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Rexona rowed YES earlier). Egyptian retail: Jumia\'s Rexona storefront lists \'Men Advanced Protection 72H+ Spray 150ml\' at EGP 176.00 and the roll-on 50ml at EGP 80.00 (read live today). Other sources: https://www.jumia.com.eg/rexona/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vaseline Cocoa Butter Healing Jelly',
    company: 'Unilever - Vaseline is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.vaseline.com/us/en/p/vaseline-healing-jelly-cocoa-butter.html/00305210069275',
    checkedAt: '2026-12-04',
    note: 'Vaseline\'s own product page for the Cocoa Butter jelly (read live today). Parent boycotted via Unilever Israel HPC Ltd, reg. 510516578 (read live in an earlier batch) (Vaseline rowed YES earlier). Egyptian retail: Jumia\'s Vaseline storefront lists \'Cocoa Butter Moisturizing Jelly 100ml\' at EGP 103.00 (read live today). Other sources: https://www.jumia.com.eg/vaseline/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Head & Shoulders Classic Clean',
    company: 'Procter & Gamble (US) - Head & Shoulders is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://headandshoulders.com/en-us/products/classic-clean-shampoo',
    checkedAt: '2026-12-04',
    note: 'Head & Shoulders\' own product page for Classic Clean (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today). Egyptian retail: Jumia\'s Head & Shoulders storefront lists \'Classic Clean 600ml\' at EGP 352.00 and \'Daily Clean 600ml\' at EGP 324.00 (read live today). Other sources: https://www.jumia.com.eg/head-shoulders/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Old Spice High Endurance',
    company: 'Procter & Gamble (US) - Old Spice is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://oldspice.com/shop-at-retailers/old-spice-high-endurance-deodorant-for-men-aluminum-free-fresh-scent-3-0-oz/',
    checkedAt: '2026-12-04',
    note: 'Old Spice\'s own product page for High Endurance (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today) (Old Spice rowed YES earlier). Egyptian retail: Jumia\'s Old Spice storefront lists \'High Endurance Original Deodorant Stick 63g\' at EGP 379.00 and \'Spice Deodorant Original 50ml\' at EGP 345.00 (read live today). Other sources: https://www.jumia.com.eg/old-spice/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Always Maxi',
    company: 'Procter & Gamble (US) - Always is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.always.com/en-us/shop-products/menstrual-pads/maxi-pads',
    checkedAt: '2026-12-04',
    note: 'Always\' own Maxi Pads page (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today) (Always rowed YES earlier). Egyptian retail: Jumia\'s Always storefront lists \'Maxi Extra Long 16 pcs\' at EGP 82.00 and \'Maxi Extra Long 24 pads\' at EGP 112.00 (read live today). Other sources: https://www.jumia.com.eg/always/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ariel Pods',
    company: 'Procter & Gamble (US) - Ariel is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.ariel.co.uk/en-gb/product/by-type/pods',
    checkedAt: '2026-12-04',
    note: 'Ariel\'s own PODS product page (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today) (Ariel rowed YES earlier). Egyptian retail: Jumia\'s Ariel storefront lists \'Ariel Pods Capsules with Downy 15CT Mega Box 120 Pcs\' at EGP 2,666.00 (read live today). Other sources: https://www.jumia.com.eg/ariel/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Tide To Go',
    company: 'Procter & Gamble (US) - Tide is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://tide.com/en-us/shop/type/stain-remover/tide-to-go',
    checkedAt: '2026-12-04',
    note: 'Tide\'s own product page for To Go (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today) (Tide rowed YES earlier). Egyptian retail: Jumia\'s Tide storefront lists \'To Go Stain Remover 5 Count\' at EGP 4,321.00 - an import price far above any Egyptian shelf price, so treat the figure as proof of listing, not as a normal retail price (read live today). Other sources: https://www.jumia.com.eg/tide/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Vicks VapoRub',
    company: 'Procter & Gamble (US) - Vicks is a P&G brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://vicks.com/en-us/shop-products/vapo/vicks-vaporub-topical-cough-suppresant',
    checkedAt: '2026-12-04',
    note: 'Vicks\' own VapoRub product page (read live today). Parent boycotted via Procter & Gamble Israel M.D.O. Ltd, reg. 513109249 (read live today) (Vicks rowed YES earlier). Egyptian retail: Jumia\'s Vicks storefront lists \'VapoRub 50g\' at EGP 545.00 and 100g at EGP 865.00 (read live today). Other sources: https://www.jumia.com.eg/vicks/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Close Up Deep Action',
    company: 'Unilever - Close Up is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/personal-care/close-up/',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds the line and a price to the Close Up row already in the file at BX109-009. Unilever\'s own brand page for Close Up (read live today); parent boycotted via Unilever Israel Home and Personal Care Ltd, reg. 510516578 (read live today). Egyptian retail: Jumia\'s Close Up storefront lists \'Deep Action Toothpaste 100ml\' at EGP 56.00 and \'Green 100ml\' at EGP 80.00 (read live today). Other sources: https://www.jumia.com.eg/closeup/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Harpic Original',
    company: 'Reckitt Benckiser Group plc - Harpic is a Reckitt brand',
    tier: 'albadeel-boycott-list',
    source: 'https://www.harpic.co.uk/toilet/',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds a price to the Harpic row already in the file at BX117-007. Harpic\'s own toilet-cleaning page (read live today); parent boycotted via Reckitt Benckiser (Near East) Ltd, reg. 512790908 (read live today). Egyptian retail: Jumia\'s Harpic storefront lists \'Original Toilet Cleaner 700ml\' at EGP 219.00 and 450ml at EGP 159.00 (read live today). Other sources: https://www.jumia.com.eg/harpic/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cif Multi-Purpose Cream',
    company: 'Unilever - Cif is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever.com/brands/home-care/cif/',
    checkedAt: '2026-12-04',
    note: '(verdict unchanged: YES). Adds a price to the Cif row already in the file at BX109-012. Unilever\'s own brand page for Cif (read live today); parent boycotted via Unilever Israel Home and Personal Care Ltd, reg. 510516578 (read live today). Egyptian retail: Jumia\'s Cif storefront lists \'Multi-Purpose Cleaning Cream Lemon 500ml\' at EGP 140.00 (read live today). Other sources: https://www.jumia.com.eg/cif/.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Mars Celebrations',
    company: 'Mars, Incorporated (US) - Mars Wrigley Israel Ltd, reg. 512478041 (read live today)',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.carrefouregypt.com/mafegy/en/mini-chocolates/mars-celebrations-pack-196g/p/644713',
    checkedAt: '2026-12-04',
    note: 'Mars Celebrations is sold in Egypt: Carrefour Egypt carries \'Mars Celebrations Assorted Chocolates 196g\' and a 600g pack (pages read live today). The 196g page printed no price, so this row makes no price claim - verdict only. Parent basis: Mars Wrigley Israel Ltd, reg. 512478041 (read live today), and the Mars parent rule.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Diva',
    company: 'ADCO - Alexandria Detergents and Chemicals Company (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.adcoegypt.com/brand.php?id=5',
    checkedAt: '2026-12-04',
    note: 'ADCO\'s own site lists DIVA as its brand with the full hand-soap and foam range (read live today); ADCO is the Alexandria Detergents and Chemicals Company, an Egyptian manufacturer. Egyptian-owned is not boycotted under the criteria. On the Egyptian shelf: Carrefour Egypt\'s soap and shower-gel aisle carries Diva liquid hand soap 500ml and Diva shower gel 1 litre (category page read live today). No price claim is made here - the category listing gives availability, not a per-item price. Other sources: https://www.carrefouregypt.com/mafegy/en/c/NFEGY2080000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'L\'usine',
    company: 'Almarai (Saudi Arabia) - L\'usine is an Almarai bakery brand',
    tier: 'egypt-local-verified',
    source: 'https://www.almarai.com/en/brands/lusine',
    checkedAt: '2026-12-04',
    note: 'Almarai\'s own brand page carries L\'usine bakery products (read live today) - Almarai is Saudi, and Saudi ownership is not boycotted under the criteria, nor does Almarai carry an Israeli subsidiary in any check I have run. Sold in Egypt: Carrefour Egypt\'s cake and muffin aisle lists L\'usine items (read live today). Note this is the bakery brand, not a French company despite the name. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1710103.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'RichMix',
    company: 'RichMix (Egypt) - private joint stock company, El-Obour Industrial City',
    tier: 'egypt-local-verified',
    source: 'https://richmixeg.com/about/',
    checkedAt: '2026-12-04',
    note: 'RichMix\'s own About page (read live today): established 1999, \'a private sector joint stock company\', privately owned and family-run, address El-Obour Industrial City, Egypt, EFSA white-listed. Egyptian-owned is not boycotted. On the Egyptian shelf: Carrefour Egypt\'s cake and muffin aisle carries Rich and RichMix items (read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1710103.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Torta',
    company: 'Marassi Group (Egypt) - Torta is a Marassi Group brand',
    tier: 'egypt-local-verified',
    source: 'https://www.marassigroup.com/en/brands/torta',
    checkedAt: '2026-12-04',
    note: 'Marassi Group\'s own brand page for Torta states \'Origin: Egypt - Available through Marassi Group\', with the Cairo/El Obour address (read live today). Egyptian-owned is not boycotted. Sold in Egypt: Carrefour Egypt\'s cake aisle lists Torta items (read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1710103.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dreem',
    company: 'Dreem Mashreq Foods S.A.E. (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://dreem.com.eg/contactus.html',
    checkedAt: '2026-12-04',
    note: 'The company\'s own contact page (read live today) gives \'Company: Dreem Mashreq Foods S.A.E., Address: Smouha Industrial Zone, Alexandria, Egypt\'. Egyptian-owned is not boycotted under the criteria. On the Egyptian shelf: Carrefour Egypt\'s frozen and dessert aisles carry Dreem ice cream (Dreem Chocolate Flavour Ice Cream 80g seen in the dessert listing, read live today). No price claim is made here. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1120000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Marwa',
    company: 'El Marwa for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.elmarwaegypt.com/',
    checkedAt: '2026-12-04',
    note: 'El Marwa\'s own site (read live today): \'From the Heart of Egypt to the World - our journey began in Egypt\'s rich farmlands\', with BRC, FSSC and FDA certifications listed on the same page. Egyptian-owned is not boycotted under the criteria. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1710100.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: '5 Minutes',
    company: 'Froneri (Nestle/R&R ice-cream joint venture) - Nestle holds a stake, so the parent-stake rule applies',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-04',
    note: 'on the parent-stake basis. Nestle\'s own release (read live today) states Nestle and R&R set up Froneri as a joint venture combining their ice-cream activities, and Nestle is boycotted by name; under the criteria any stake held by a boycotted company makes the product boycotted, controlling or not. Egyptian retail: Carrefour Egypt lists \'5 Minutes Chocolate Ice Cream 200g\' at EGP 50.75 with \'Origin - Egypt\' (read live today), and noon Egypt lists the 75g packs at EGP 26.84. GAP STATED PLAINLY: I could not find a page that names Froneri as the maker - Froneri Egypt\'s own site renders its brand list only as images, and neither retailer page names a manufacturer. The stake basis rests on Nestle\'s release; the maker attribution is not independently sourced. Other sources: https://www.carrefouregypt.com/mafegy/en/jellies/5minutes-ice-cream-chocolate-200g/p/336728, https://www.noon.com/egypt-en/search/?q=5%20minutes%20ice%20cream. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Funday',
    company: 'Ayman Shahin Group / Ayman Shahin Export (Egypt) - Funday is the group\'s own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'Ayman Shahin Export\'s own About page (read live today): the group is \'a leading FMCG distributor and manufacturer in Egypt, founded in 1991\', and in 2014 \'we created our own labels: the brands Al Tahya, Frooba, Fisherman, Funday, and Sweetlife\'. Egyptian-owned is not boycotted. Egyptian retail: noon Egypt lists Funday strawberry and tropical lollipop bags at EGP 42.50 and EGP 39.95 (read live today). Other sources: https://www.noon.com/egypt-en/search/?q=funday.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Al Tahya',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'Same source, read live today: Ayman Shahin Export lists Al Tahya among the brands it created as its own labels in 2014, and the group is an Egyptian manufacturer founded in 1991. Egyptian-owned is not boycotted. No availability claim in this row.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Frooba',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'Same source: Frooba is one of Ayman Shahin Export\'s own labels, created 2014, and the group is Egyptian. Egyptian-owned is not boycotted. No availability claim.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fisherman',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'Same source: Fisherman is one of Ayman Shahin Export\'s own labels, created 2014, and the group is Egyptian. Egyptian-owned is not boycotted. No availability claim.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sweetlife',
    company: 'Ayman Shahin Group (Egypt) - own label',
    tier: 'egypt-local-verified',
    source: 'https://www.as-export.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'Same source: Sweetlife is one of Ayman Shahin Export\'s own labels, created 2014, and the group is Egyptian. Egyptian-owned is not boycotted. No availability claim.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bekhero',
    company: 'Juhayna Food Industries (Egypt) - Bekhero is a Juhayna brand',
    tier: 'egypt-local-verified',
    source: 'https://www.juhayna.com/brands-category/bekhero/',
    checkedAt: '2026-12-04',
    note: 'Verdict unchanged (NO, Juhayna of Egypt). Aliases added for name search.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Fogg',
    company: 'Vini Cosmetics (India) - majority-owned by KKR (US) since July 2021',
    tier: 'us-parent-rule',
    source: 'https://www.businesswire.com/news/home/20210715005533/en/KKR-Completes-Purchase-of-A-Majority-Interest-in-Vini-Cosmetics',
    checkedAt: '2026-12-04',
    note: 'CORRECTED TO YES. This row was sent as NO in BX264 on Indian nationality alone. That was wrong: Businesswire\'s release (read live today) records \'KKR, a global investment firm... announced the completion of KKR\'s purchase of a majority stake in Vini\', completed 15 July 2021, and Vini owns Fogg. KKR is American, so under the parent-stake rule - any stake held by a boycotted company makes the product boycotted, controlling or not - Fogg is boycotted. Ahmed\'s instruction of 01/12 to settle open brands by applying his criteria is what this applies. Egyptian shelf evidence unchanged: Carrefour Egypt\'s toiletries aisle lists Fogg. No price claim. Other sources: https://www.viniinternational.com/, https://www.carrefouregypt.com/mafegy/en/c/NFEGY2100000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Oreo ice cream',
    company: 'Mondelez International (US) brand, made under licence by Froneri (Nestle joint venture)',
    tier: 'us-parent-rule',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-04',
    note: 'Verdict unchanged (YES, Mondelez brand made by Froneri with Nestle\'s stake). Aliases added for name search.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Cadbury Dairy Milk ice cream',
    company: 'Mondelez International (US) brand, made under licence by Froneri (Nestle joint venture)',
    tier: 'us-parent-rule',
    source: 'https://www.nestle.com/media/pressreleases/allpressreleases/nestle-rr-joint-venture-froneri',
    checkedAt: '2026-12-04',
    note: 'Verdict unchanged (YES, same basis). Aliases added for name search.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nescafe Gold',
    company: 'Nestle SA (Switzerland) - Nescafe Gold is a Nescafe line',
    tier: 'owner-ruling',
    source: 'https://www.nescafe.com/coffees/range/gold',
    checkedAt: '2026-12-04',
    note: 'Nescafe\'s own site carries the Gold Range as a line (nescafe.com/coffees/range/gold, read live today). Nestle is boycotted by name under the criteria, so the line follows the parent. Egyptian retail: Carrefour Egypt lists \'Nescafe Gold Instant Coffee 95g\' at EGP 265.99, with 47.5g and sachet packs also on the shelf (product page read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/premium-coffee/nescafe-gold-instant-coffee-95g/p/592162. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Maggi Chicken Stock',
    company: 'Nestle SA (Switzerland) - Maggi is a Nestle brand',
    tier: 'owner-ruling',
    source: 'https://www.maggiarabia.com/en/maggi%E2%80%99s-stock-range/',
    checkedAt: '2026-12-04',
    note: 'Maggi Arabia\'s own stock-range page carries the stock cube range (read live today). Nestle is boycotted by name, so Maggi lines follow the parent (Maggi already rowed YES at BX120-003). Egyptian retail: Carrefour Egypt lists \'Maggi Chicken Stock 108g - 12 cubes\' at EGP 18.99 (product page read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/chicken-cubes/maggi-chicken-bouillon-12cubes-108g/p/491231. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Lipton Yellow Label',
    company: 'Lipton (brand) - Ahmed ruled Lipton boycotted with PepsiCo (26/11)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.lipton.com/ca/en/our-teas/yellow-label%C2%AE-black-tea/',
    checkedAt: '2026-12-04',
    note: 'Lipton\'s own site carries Yellow Label black tea (read live today). The verdict basis is Ahmed\'s ruling of 26/11 that PepsiCo including Lipton is boycotted, not the tea company\'s current ownership structure. Egyptian retail: Carrefour Egypt lists \'Lipton Yellow Label Black Tea - 100 Bags\' (product page read live today); that page printed no price, so this row makes no price claim. Other sources: https://www.carrefouregypt.com/mafegy/en/tea-bags/lipton-tea-100tb/p/17079.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Knorr Chicken Stock cubes',
    company: 'Unilever - Knorr is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/foods/knorr/',
    checkedAt: '2026-12-04',
    note: 'Unilever Arabia\'s own Knorr page (read live today); Knorr is already rowed YES at brand level and this row carries the stock-cube line with a price. Parent boycotted via Unilever Israel Home and Personal Care Ltd, reg. 510516578 (read live in an earlier batch). Egyptian retail: Carrefour Egypt lists \'Knorr Chicken Stock Cubes 72g - 8 cubes\' at EGP 12.99 and a 24-cube pack (product page read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/chicken-cubes/knorr-chicken-bouillon-8-cubes/p/246159.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lipton Pure Green Tea',
    company: 'Lipton brand - Ahmed ruled Lipton boycotted with PepsiCo (26/11)',
    tier: 'albadeel-boycott-list',
    source: 'https://www.lipton.com/ca/en/our-teas/green-tea/',
    checkedAt: '2026-12-04',
    note: 'Lipton\'s own site carries Green Tea as a line (read live today). Verdict rests on Ahmed\'s 26/11 ruling that PepsiCo including Lipton is boycotted, not on the tea business\'s current ownership. Egyptian retail: Carrefour Egypt lists \'Lipton Pure Green Tea - 50 Tea Bags\' at EGP 64.99 (product page read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/green-tea-bags/lipton-green-tea-pure-50tb/p/654595.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Comfort Spring Dew fabric softener',
    company: 'Unilever - Comfort is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/home-care/comfort/',
    checkedAt: '2026-12-04',
    note: 'Unilever Arabia\'s own Comfort page (read live today); Comfort is already rowed YES at brand level and this row carries the variant with a price. Parent boycotted via Unilever Israel Home and Personal Care Ltd, reg. 510516578 (read live in an earlier batch). Egyptian retail: Carrefour Egypt lists \'Comfort Spring Dew Fabric Softener 1 Litre\' at EGP 103.99 (product page read live today). Other sources: https://www.carrefouregypt.com/mafegy/en/fabric-softener/comfort-softener-blue-1l/p/153382.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Hellmann\'s Light Mayonnaise',
    company: 'Unilever - Hellmann\'s is a Unilever brand',
    tier: 'israeli-registered-subsidiary',
    source: 'https://www.unilever-arabia.com/brands/foods/hellmanns/',
    checkedAt: '2026-12-04',
    note: 'Unilever Arabia\'s own Hellmann\'s page (read live today); Hellmann\'s is already rowed YES at brand level and this row carries the light mayonnaise line. Parent boycotted via Unilever Israel Home and Personal Care Ltd, reg. 510516578 (read live in an earlier batch). Egyptian retail: Carrefour Egypt lists \'Hellmann\'s Light Mayonnaise 250ml\' (product page read live today); that page printed no price, so this row makes no price claim. Other sources: https://www.carrefouregypt.com/mafegy/en/mayonnaise/hellmanns-light-mayo-sqzy-250ml/p/670564.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Big Chips',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Egypt Foods\' own page introduces Big Chips as \'the vibrant and trendy flat potato chips brand from Egypt Foods\', with Big Chips Kettle Cooked and Kettle Gold ranges and potatoes from Egyptian farms. Egyptian shelves: Big Chips Sour Cream and Onion 58g EGP 14.99, Big Chips Classic 58g 14.99, Big Chips Kettle Steak and Onion 85g 19.99, Big Chips Kettle Gold Smoked Chili 85g 19.99. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Balance',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Balance is Egypt Foods\' protein snack brand, introduced in 2023 per the company\'s own brand page, with Protein Shots, Balance Puffs and Rice Chips added since. Egyptian shelves: Balance Protein Crackers Sweet Chili 70g EGP 14.99, Sweet Lemon 70g 14.99, with Sour Cream 70g 14.99. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Ponky',
    company: 'Class A Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://classatrading.com/brand/ponky-2/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Class A Food Industries\' own brand page for Ponky gives its addresses as Nasr City, Cairo and Badr City, Cairo, with Egyptian phone numbers, and lists the full Ponky range. Egyptian shelves: Ponky Long Potato Chips Original 75g EGP 27.99, Cheese 75g 27.99, Sour Cream and Onion 75g 27.99. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Pretzo',
    company: 'Kemet for Natural Food (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.kemetfood.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Kemet for Natural Food\'s own site says it has been baking snacks in Egypt since 1998, \'starting with the successful introduction of Pretzo\', and lists Pretzo, Mixy and Munchos as its brands. Egyptian shelves: Pretzo Mini Sticks with Cheese 70g EGP 17.99, Pretzo Mini Sticks Salt 70g 17.99. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Rusky',
    company: 'Egypt Foods Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://egyptfoodsgroup.com/our-brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Rusky is Egypt Foods\' bread snack brand, launched September 2018 per the company\'s own brand page, in Mexican Salsa, Cheese and Herbs, and Lime and Herbs flavours. No Egyptian shelf price captured in this pass.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Shani',
    company: 'PepsiCo',
    tier: 'albadeel-boycott-list',
    source: 'https://en.wikipedia.org/wiki/Shani_(drink)',
    checkedAt: '2026-12-04',
    note: 'YES. Shani is a PepsiCo soft drink, not a local brand: the English and Arabic encyclopedia entries both give PepsiCo as the manufacturer, and PepsiCo\'s Jordan bottler lists Shani among its Pepsi soft drinks. PepsiCo is boycotted per Ahmed\'s 26 November ruling, so the Egyptian-named berry drink is YES. No Egyptian shelf price captured in this pass - Shani did not come up on Carrefour - so nothing here claims availability. Other sources: https://ar.wikipedia.org/wiki/%D8%B4%D8%A7%D9%86%D9%8A_(%D9%85%D8%B4%D8%B1%D9%88%D8%A8), https://pepsijordan.com/soft-drinks/shani.html.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Maxi Cola',
    company: 'Water Products Egypt (WAPCO), part of BPC Holding (Lebanon)',
    tier: 'egypt-local-verified',
    source: 'https://wapcoegypt.com/who-we-are/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian production, Lebanese holding. WAPCO\'s own page says the company was established in 2001, bottles in Sadat Industrial City and describes its mission as delivering \'100% Egyptian\' products, with Maxi Cola as its own carbonated brand; BPC Holding\'s page places WAPCO in Egypt under Aqua Delta for water and Maxi for soft drinks, with the holding\'s address in Beirut. Neither shows an Israeli operation or a boycotted-company stake. Egyptian shelves: Maxi Cola 1 litre EGP 24.99 at Carrefour. Other sources: https://bpcholding.com/bpc-holding/egypt/wapco/, https://www.carrefouregypt.com/mafegy/en/c/FEGY1550100.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'belVita',
    company: 'Mondelez International (US)',
    tier: 'us-parent-rule',
    source: 'https://www.mondelezinternational.com/our-brands/belvita/',
    checkedAt: '2026-12-04',
    note: 'YES. belVita is a Mondelez International brand - Mondelez\'s own brand page carries it, introduced 1998, and the encyclopedia entry gives Mondelez as current owner. Mondelez is boycotted in this file (same parent as Oreo), so belVita is YES. No Egyptian shelf price captured in this pass, so nothing here claims availability. Other sources: https://en.wikipedia.org/wiki/Belvita.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bahlsen',
    company: 'Bahlsen GmbH & Co. KG (Germany, Hanover)',
    tier: 'egypt-local-verified',
    source: 'https://en.wikipedia.org/wiki/Bahlsen',
    checkedAt: '2026-12-04',
    note: 'NO. German family company: Bahlsen GmbH & Co. KG is based in Hanover, founded 1889, and remains privately funded with no outside owner. German ownership is not a boycott condition and no Israeli operation or boycotted stake turned up. Egyptian shelves: Bahlsen Leibniz Butter Biscuits 100g EGP 118.99 at Carrefour; Choco Leibniz 125g and Hit cocoa cream 134g also listed. Other sources: https://www.carrefouregypt.com/mafegy/en/assorted-biscuits/bahlsen-leibniz-butter-biscuit-100g/p/19365.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Lotus Biscoff',
    company: 'Lotus Bakeries NV (Belgium)',
    tier: 'egypt-local-verified',
    source: 'https://www.lotusbakeries.com/lotus-bakeries-nice-meet-you',
    checkedAt: '2026-12-04',
    note: 'NO. Belgian: Lotus Bakeries\' own pages give Belgium as its headquarters and describe a listed family company making Biscoff since 1932. Belgian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Lotus Biscuit Cinnamon 124g EGP 109.99 at Carrefour. Other sources: https://www.lotusbakeries.com/contact, https://www.carrefouregypt.com/mafegy/en/c/FEGY1710400.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Roots',
    company: 'Roots Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://rootsegy.com/pages/about',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Roots states on its own site that it was founded in Egypt, and it sells juices, coffee, herbs and spices under its own name for the Egyptian market. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Roots Guava Juice - 1 Liter" at EGP 35.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Bakey\'s',
    company: 'AFI Foods, part of K Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://kgroup-eg.com/unveiling-bakeys-a-culinary-triumph-crafted-by-afi-foods-a-k-group-subsidiary/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. K Group\'s own announcement describes BAKEY\'S as crafted by AFI Foods, a K Group subsidiary, with K Group\'s manufacturing arm based in Egypt. Egyptian ownership is not a boycott condition. Egyptian shelves: Bakey\'s Plain Biscuit 20-piece pack EGP 10.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1710400.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Crunchy',
    company: 'PepsiCo (Chipsy for Food Industries)',
    tier: 'albadeel-boycott-list',
    source: 'https://almalnews.com/486647/',
    checkedAt: '2026-12-04',
    note: 'YES. Crunchy is a Chipsy brand, and Chipsy is PepsiCo. Al Mal, the Egyptian financial daily, reported Chipsy raising Crunchy prices and states in the same piece that Chipsy belongs to PepsiCo and that its brands include Doritos, Crunchy and Cheetos; 140online files the Crunchy brand under Chipsy Egypt for Food Industries, with the plant at Arab El Awamer, Asyut. PepsiCo is boycotted per Ahmed\'s 26 November ruling, so Crunchy is YES. This closes the BX269 hold: the K Group lead was a red herring - K Group is an Egyptian family-owned conglomerate that distributes and co-manufactures for PepsiCo, which is a customer relationship and not ownership. Egyptian shelves: Crunchy Potato Chips Sweet Chili 105g EGP 9.50 and Crunchy Flamin Hot Mix Grill 72g EGP 9.50 at Carrefour. Other sources: https://www.140online.com/brand/1827/%D9%83%D8%B1%D8%A7%D9%86%D8%B4%D9%89, https://www.carrefouregypt.com/mafegy/en/c/FEGY1730200.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dr. Oetker',
    company: 'Dr. Oetker / Oetker Group (Germany, Bielefeld)',
    tier: 'egypt-local-verified',
    source: 'https://www.oetker.com/about-us/who-we-are/corporate-structure',
    checkedAt: '2026-12-04',
    note: 'NO. German family company: Dr. Oetker\'s own corporate page describes it as the founding company and a member of the Oetker Group, and the Oetker Group\'s site calls itself one of the largest family-owned companies in Europe. German family ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Dr. Oetker Baking Powder 16g EGP 4.99 at Carrefour. Other sources: https://www.oetker-gruppe.de/en, https://www.carrefouregypt.com/mafegy/en/baking-soda-rising-agents-shortenings/dr-oetker-baking-powder-16g/p/537018.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bonne Maman',
    company: 'Andros (France)',
    tier: 'egypt-local-verified',
    source: 'https://www.bonne-maman.com/pages/mentions-legales',
    checkedAt: '2026-12-04',
    note: 'NO. French: Bonne Maman\'s own legal notice names ANDROS as the publishing company, registered at the Cahors commercial register, so the brand belongs to the French Andros group. French ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Bonne Maman Fig Preserve 370g EGP 309.99 at Carrefour, with Forest Berries and Apricot 370g also listed. Other sources: https://www.carrefouregypt.com/mafegy/en/fruity-jam/bonne-maman-fig-jam-370/p/374732.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Betty Crocker',
    company: 'General Mills (US)',
    tier: 'us-parent-rule',
    source: 'https://www.generalmills.com/our-food/brands/betty-crocker',
    checkedAt: '2026-12-04',
    note: 'YES. Betty Crocker is a General Mills brand - General Mills\' own brands page carries it, in the kitchen since 1921 - and General Mills is a US company, boycotted in this file (same parent as Bugles and Old El Paso). Egyptian shelves: Betty Crocker Super Moist Chocolate Fudge Cake Mix 360g EGP 137.00 at Carrefour, with Strawberry and Dark Chocolate mixes also listed. Other sources: https://www.carrefouregypt.com/mafegy/en/ready-mixes/betty-crockecakemixchocofudge-360g/p/406991.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Melitta',
    company: 'Melitta Group (Germany, Minden) - family-owned',
    tier: 'egypt-local-verified',
    source: 'https://www.melitta-group.com/en/ueber-uns/familienunternehmen',
    checkedAt: '2026-12-04',
    note: 'NO. German family group: Melitta\'s own site presents it as a family business with 120 years behind it, and its press fact sheet describes the Melitta Group as an internationally active family-owned group of companies based in Minden. German family ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Melitta Grand Aroma ground coffee 500g EGP 649.99 at Carrefour. Other sources: https://www.melitta-group.com/content/dam/melitta-hq/group/general/Melitta_general_Fact-sheet-Melitta-Group.pdf.coredownload.pdf, https://www.carrefouregypt.com/mafegy/en/ground-coffee/melitta-grand-aroma-coffee-500g/p/551682.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Dilmah',
    company: 'MJF Group (Sri Lanka) - Fernando family',
    tier: 'egypt-local-verified',
    source: 'https://www.dilmahtea.com/about',
    checkedAt: '2026-12-04',
    note: 'NO. Sri Lankan: Dilmah\'s own about page traces the brand to Merrill J. Fernando and the MJF Group in Sri Lanka, founded 1985 as the first producer-owned tea brand. Sri Lankan ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Dilmah Gourmet English Breakfast 100 tea bags EGP 430.50 at Carrefour, with a 25-bag pack and a 100-bag black tea also listed. Other sources: https://www.carrefouregypt.com/mafegy/en/tea-bags/dilmahenglishbreakfasttea100teabags/p/686280.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Elvan',
    company: 'Elvan Gida Sanayi ve Ticaret A.S. (Turkey, Istanbul)',
    tier: 'egypt-local-verified',
    source: 'https://www.elvan.com.tr/about-us',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish: Elvan\'s own about page traces the company to a confectionery shop opened in Istanbul in 1952 and describes it as an international candy producer today. Turkish ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Elvan Toffix filled candy 40g EGP 10.99, Elvan Ibon fruity milk candy 105g EGP 24.99, Toffix fruit toffee 650g EGP 114.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1740100.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Bebeto',
    company: 'Kervan Gida (Turkey)',
    tier: 'egypt-local-verified',
    source: 'https://kervangida.com/en/our-brands/bebeto',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish: Kervan Gida\'s own brand page carries Bebeto, and its about page describes Kervan as Turkey\'s largest soft-candy producer with 116,000 square metres of plant. Turkish ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Bebeto Sour Sticks 30g EGP 11.99, Bebeto Peach Rings 80g EGP 35.99, Bebeto Funny Bears 35g EGP 14.99 at Carrefour. Other sources: https://kervangida.com/en/about-us, https://www.carrefouregypt.com/mafegy/en/c/FEGY1740100.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Duplo',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Duplo is a Kinder line - Carrefour\'s Kinder brand page carries it as Duplo Hazelnut Chocolate - and Kinder is a Ferrero brand per Ferrero\'s own brands page. Ferrero is boycotted per Ahmed\'s 29 November ruling, so the line is YES. Egyptian shelves: Duplo Hazelnut 26g EGP 37.20 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/snacking-chocolates/duplo-choco-haznt-26g/p/19481. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Happy Hippo',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Kinder Happy Hippo sits on Carrefour\'s Kinder brand page and Kinder is a Ferrero brand per Ferrero\'s own brands page; Ferrero is boycotted, so YES. Egyptian shelves: Happy Hippo Cacao wafer 20.7g EGP 26.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/50773. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Tronky',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Kinder Tronky is on Carrefour\'s Kinder brand page, Kinder belongs to Ferrero, and Ferrero is boycotted, so YES. Egyptian shelves: Tronky cocoa wafer 18g EGP 24.99 at Carrefour, also sold in 24-piece packs. Other sources: https://www.carrefouregypt.com/mafegy/en/c/50773. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kinder Schoko Bons',
    company: 'Ferrero (Italy) - Kinder line',
    tier: 'owner-ruling',
    source: 'https://www.ferrero.com/int/en/our-brands',
    checkedAt: '2026-12-04',
    note: 'YES. Kinder Schoko Bons is on Carrefour\'s Kinder brand page and Kinder belongs to Ferrero, which is boycotted, so YES. Egyptian shelves: Schoko Bons 125g EGP 187.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/50773. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s Corn Flakes',
    company: 'Kellanova (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kelloggs.com/me/en/who-we-are/about-kellogg-menat-and-sa.html',
    checkedAt: '2026-12-04',
    note: 'YES. A Kellogg\'s line under a boycotted parent - Kellogg\'s MENAT site covers the region and the file already rows the Kellogg\'s brand YES. Egyptian shelves: Kellogg\'s Plain Corn Flakes 500g EGP 247.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1720000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Nesquik Cereal',
    company: 'Nestle (Switzerland)',
    tier: 'owner-ruling',
    source: 'https://www.nestle.com/brands/allbrands/nesquik',
    checkedAt: '2026-12-04',
    note: 'YES. The cereal line of Nesquik, a Nestle brand already rowed YES in the file. Egyptian shelves: Nesquik Cereal chocolate 330g EGP 123.99 and Nesquik cereal bar 25g EGP 21.50 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY1720000. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  },
  {
    brand: 'Barilla',
    company: 'Barilla G. e R. Fratelli S.p.A. (Italy, Parma) - family-owned',
    tier: 'egypt-local-verified',
    source: 'https://www.barillagroup.com/en/who-we-are/',
    checkedAt: '2026-12-04',
    note: 'NO. Italian family company: Barilla Group is owned by the Barilla family and based in Parma. Italian family ownership is not a boycott condition and no Israeli operation or boycotted stake turned up. Egyptian shelves: Barilla Spaghettini No.3 500g, Fusilli 500g and Tortiglioni 500g are listed at Carrefour; the pages I opened did not print a price, so nothing here claims one. Other sources: https://www.carrefouregypt.com/mafegy/en/spaghetti/barilla-pasta-spaghettini-500g-no-3/p/112676.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Givrex',
    company: 'Robert Mansour & Co. (Egypt, Alexandria) - Mansour family',
    tier: 'egypt-local-verified',
    source: 'https://givrex.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Givrex\'s own site says the company (Robert Mansour & Co.) is privately owned by the Mansour family in Alexandria, Egypt, and that the factory was established there in 1978 by Robert Mansour. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Givrex Frozen Minced Molokhia 400g EGP 23.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/c/FEGY6000000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Basma',
    company: 'El Orouba / AJWA Group for Food Industries (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://oroubafoods.com/en/brands/basma',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Basma is the frozen vegetables and fruits brand of El Orouba, which AJWA Group lists as its Egypt business, and Orouba\'s own brand page carries Basma\'s frozen range. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Egyptian shelves: Basma Frozen Spinach 400g EGP 16.99 and Basma Frozen Mixed Vegetables 400g at Carrefour. Other sources: https://ajwa.com/businesses/ajwa-el-orouba---egypt, https://www.carrefouregypt.com/mafegy/en/c/FEGY6000000.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Temmy\'s NutriFit',
    company: 'Kellanova (US) via Mass Food Group',
    tier: 'us-parent-rule',
    source: 'https://www.prnewswire.com/news-releases/kellogg-company-acquires-mass-food-group-egypts-leading-cereal-company-300149679.html',
    checkedAt: '2026-12-04',
    note: 'YES. Kellogg\'s acquisition release of September 2015 names both Temmy\'s cereals and NutriFit cereal bars as Mass Food Group\'s brands, so the bar line carries the same boycotted parent as Temmy\'s. Egyptian shelves: Temmy\'s NutriFit Strawberry Flakes bar 35g EGP 19.00 at Carrefour, with hazelnut and 12-count packs also listed. Other sources: https://www.carrefouregypt.com/mafegy/en/cereal-bars/temmy-s-nutrifit-strawberry-bar-35g/p/508519.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Kellogg\'s Coco Pops',
    company: 'Kellanova (US)',
    tier: 'us-parent-rule',
    source: 'https://www.kelloggs.com/me/en/who-we-are/about-kellogg-menat-and-sa.html',
    checkedAt: '2026-12-04',
    note: 'YES. A Kellogg\'s line under a boycotted parent, sold in Egypt as Choco Pops. Egyptian shelves: Kellogg\'s Choco Pops 330g listed at Carrefour; the page I opened did not print a price, so nothing here claims one. Other sources: https://www.carrefouregypt.com/mafegy/en/corn-flakes/kellogs-coco-pops-330g/p/19326.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Sunbulah',
    company: 'Sunbulah Group (Saudi Arabia, Jeddah)',
    tier: 'not-boycotted-verified',
    source: 'https://www.sunbulah.com/en',
    checkedAt: '2026-12-04',
    note: 'NO. Saudi: Sunbulah\'s own site gives its address in the Industrial City, Jeddah, Saudi Arabia, and the group presents itself as a pastry maker since 1980. Saudi ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Sunbulah Gollash Pastry 400g EGP 41.99 at Carrefour. This closes the BX279 hold, which was waiting for a page stating the company\'s country. Other sources: https://www.sunbulahgroup.com/, https://www.carrefouregypt.com/mafegy/en/c/FEGY6000000.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gardino',
    company: 'UEFCON - Upper Egypt for Concentrates and Juices (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://uefcon.com/giardino/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Gardino (also written Giardino) is the sauce brand of UEFCON, Upper Egypt for Concentrates and Juices, founded 2013 with its plant in Upper Egypt; its chairman Gamal Erief is quoted in Egyptian press as head of the Gardino company. Egyptian ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Egyptian shelves: Gardino Ketchup 320g EGP 46.99 at Carrefour. Other sources: https://commoditymarkts.com/giardino-to-launch-new-sauce-varieties-80-designated-for-export/, https://www.carrefouregypt.com/mafegy/en/ketchup/gardino-ketchup-320g/p/406301.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'El Rashidi El Mizan',
    company: 'El Rashidi El Mizan (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://www.rashidielmizan.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. El Rashidi El Mizan is an Egyptian food company selling jam, tahini and halva under its own name; no Israeli operation or boycotted stake found. Egyptian shelves: El Rashidi El Mizan Strawberry Jam 340g EGP 34.25 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/strawberry-jam/el-mizan-jam-strawbery-340g/p/278884.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Menz & Gasser',
    company: 'Menz & Gasser (family-owned, Trentino-Alto Adige, Italy)',
    tier: 'not-boycotted-verified',
    source: 'https://www.menz-gasser.it/en/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Italian. Menz & Gasser\'s own site describes a family-owned, family-run company founded in 1935 in Trentino-Alto Adige. Italian family ownership is not a boycott condition; no Israeli operation or boycotted stake found. Cherry and strawberry jam 340g are on the Carrefour jam shelf; neither product page printed a price, so no price is claimed. Other sources: https://www.carrefouregypt.com/mafegy/en/fruity-jam/menz-gasser-jam-cherry-340g/p/456519.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Don Lopez',
    company: 'Don Lopez (brand whose own site names an Egyptian mother company)',
    tier: 'egypt-local-verified',
    source: 'https://don-lopez.com/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian-linked. Don Lopez\'s own site says its mother company supplies the Egyptian and Middle Eastern market with its oats, flour, rice, pickles and spreads. The site does not print a legal company name, so this rests on the company describing an Egyptian parent; no Israeli operation or boycotted stake found. Egyptian shelves: Don Lopez Chocolate Spread with Hazelnut 350g EGP 149.99 at Carrefour. Other sources: https://www.carrefouregypt.com/mafegy/en/chocolate-spread/don-lopez-chocolate-spread350g/p/626983.',
    tierSource: 'inferred-from-note'
  },
  {
    brand: 'Katilo',
    company: 'Abd El-Moneim Katilo & Sons (Egypt, family business since 1910)',
    tier: 'egypt-local-verified',
    source: 'https://madeinegypt.imc-egypt.org/company/25',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Katilo is Abd El-Moneim Katilo & Sons, an Egyptian family dairy that has made Domiaty cheese since 1910 in Damietta, and it appears on the Egyptian government\'s Made in Egypt company register. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Katilo Low Salt White Cheese - 500 gram" at EGP 249.50, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Harvest',
    company: 'Harvest Foods (Egypt, private shareholding company founded 1998)',
    tier: 'egypt-local-verified',
    source: 'https://buymassry.com/harvest-foods-en/tomato-paste-by-harvest-foods/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Harvest Foods is an Egyptian private shareholding company founded in 1998 and based in Cairo, making tomato paste and other foods for the Egyptian market. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Harvest Tomato Paste - 800 gram" at EGP 63.99 (was EGP 78.99), read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pinar',
    company: 'Pinar Sut, Yasar Holding (Turkey, Izmir)',
    tier: 'not-boycotted-verified',
    source: 'https://www.yasar.com.tr/en/companies-and-sector-activities/detail/Pinar-Sut/115/187/0',
    checkedAt: '2026-12-04',
    note: 'NO. Turkish. Pinar Sut was founded in Izmir in 1973 and is part of Yasar Holding, both stated on their own sites. Turkish ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Its cheddar spread 500g is on the Carrefour soft-cheese shelf; the product page printed no price, so no price is claimed.',
    tierSource: 'transcript'
  },
  {
    brand: 'Orouba',
    company: 'Orouba Coffee (Egypt, since 1945)',
    tier: 'egypt-local-verified',
    source: 'https://oroubacoffee.com/ar/about/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Orouba\'s own site says the business started in 1945 with its main branch in Dokki, Cairo, and it is an Egyptian coffee roaster and retailer. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Orouba Light Plain Coffee - 200gm" at EGP 187.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shaheen',
    company: 'Shaheen Coffee (Egypt, founded 1937)',
    tier: 'egypt-local-verified',
    source: 'https://shaheencoffee.com/ar/pages/about',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Shaheen Coffee was founded in 1937 and its own site lists branches in Giza (Dokki, Agriculture Ministry Street) with an Egyptian hotline. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Shaheen Special Medium Plain Turkish Coffee - 200 gram" at EGP 221.50, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Cofftea',
    company: 'Cofftea Trading Co. Ltd (Khartoum, Sudan)',
    tier: 'not-boycotted-verified',
    source: 'https://cofftea.net/en/contact-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Sudanese. Cofftea Trading Co. Ltd gives its head office as Khartoum Bahri, Sudan, with a separate agency in Mombasa, Kenya, on its own contact page. Sudanese ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Cofftea Kharaz Black Tea - 250 gm" at EGP 72.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Mario',
    company: 'Mansour Manufacturing & Distribution Group (Egypt)',
    tier: 'egypt-local-verified',
    source: 'https://mmd.mansourgroup.com/our-brands/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Mario canned tuna appears on the brand list of the Mansour Manufacturing & Distribution Group, an Egyptian industrial and distribution group. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Mario Easy Open Tuna Chunks - 140 Gram" at EGP 49.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Green House',
    company: 'UEFFI, Upper Egypt for Food Industries (Egypt, founded 2009 by the National Bank of Egypt and Banque Misr)',
    tier: 'egypt-local-verified',
    source: 'https://ueffi.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Green House is the own brand of UEFFI, Upper Egypt for Food Industries, an Egyptian shareholding company founded in 2009 by the National Bank of Egypt and Banque Misr with its plant in Beni Sweif. Egyptian ownership is not a boycott condition; no Israeli operation or boycotted stake found. Carrefour Egypt lists "Green House Frozen Mixed Vegetables - 400 gram" at EGP 29.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Zaza',
    company: 'Alporsaideya for Food Industries (البورسعيدية للصناعات الغذائية), South Port Said industrial zone, Egypt; part of Suleiman Group',
    tier: 'not-boycotted-verified',
    source: 'https://portsfi.com/zaza-edible-sunflower-oil/',
    checkedAt: '2026-12-05',
    note: 'NO. Corrects BX303-001, which called Zaza a Carrefour house label. That was wrong: Alporsaideya for Food Industries makes Zaza as its own brand, with corn, sunflower and mixed oils on its site, and the company\'s about page says it is an Egyptian joint-stock company in Suleiman Group, established in Port Said with a packing plant and then a refinery. An Egyptian factory directory also lists Zaza among the company\'s brands alongside Marcello, Al Narjis and Al Ezza. The confusion came from Zaza appearing inside Carrefour Egypt\'s own \'Carrefour Products\' category: Alporsaideya does private-label and contract packing for retailers, so a store\'s own category page is not proof of who owns the brand. Verdict unchanged at NO, owner now right. Price re-read on the Carrefour page just before writing: Zaza corn oil 2.2 litres EGP 229.99. Other sources: https://portsfi.com/ar/about/, https://egyptfactories.com/factories/fac-0058694/, https://www.carrefouregypt.com/mafegy/en/corn-oil/zaza-corn-oil-2-2l/p/660419.',
    tierSource: 'transcript'
  },
  {
    brand: 'Pfanner',
    company: 'Hermann Pfanner Getranke (Austria, family-owned since 1856)',
    tier: 'not-boycotted-verified',
    source: 'https://www.pfanner.com/en/about-us/',
    checkedAt: '2026-12-04',
    note: 'NO. Austrian. Pfanner\'s own site says the company is 100% family-owned since 1856 and makes its juices and iced teas in Austria. Austrian ownership is not a boycott condition and no Israeli operation or boycotted stake was found. Carrefour Egypt lists "Pfanner Red Grape Nectar - 330 ml" at EGP 45.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Rehana',
    company: 'Haboba Family Company (Egypt, 1997), trading as Rehana - 100% Egyptian capital per its own about page',
    tier: 'egypt-local-verified',
    source: 'https://www.rehanaproducts.com/en/home',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Rehana\'s own about page says the company was established in 1997 with 100 percent Egyptian funding under the name Haboba Family Company; it sells rice, sugar, flour, pulses, spices, oils and vinegar for the Egyptian market. No Israeli operation or boycotted stake found. New brand, no earlier row in the file. Carrefour Egypt lists "Rehana Egyptian White Rice - 1 Kg" at EGP 44.99, read live 04/12/2026.',
    tierSource: 'transcript'
  },
  {
    brand: 'Feba',
    company: 'ADCO, Alexandria Detergents and Chemicals Company (Egypt), part of ABCO Group',
    tier: 'egypt-local-verified',
    source: 'https://www.adcoegypt.com/brand.php?id=3',
    checkedAt: '2026-12-04',
    note: 'NO. Egyptian. Feba is one of the brands on the ADCO site, alongside Velveta, Glassy, Clorel and Diva. ADCO calls itself Alexandria Detergents and Chemicals Company, established 2002 from the ABCO United plastics and chemicals business, and its own policy document is an Egyptian one. I did not find ABCO Group\'s own ownership page, so Egyptian ownership rests on the company name, location and its own site. No Israeli operation or boycotted stake found. No price claimed: the Carrefour page (Feba 730ml) printed none.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ludwik',
    company: 'Grupa INCO (Poland)',
    tier: 'not-boycotted-verified',
    source: 'https://inco.pl/en/',
    checkedAt: '2026-12-04',
    note: 'NO. Polish. Grupa INCO\'s own site presents Ludwik as Poland\'s first dishwashing liquid, on the Polish market since 1964, and lists Ludwik, Ludwik Maxx Power and Ludwik Ekologiczny as its brands. Polish ownership is not a boycott condition; no Israeli operation or boycotted stake found. No price claimed: the Carrefour page (Ludwik all-in-one dishwasher gel 750ml) printed none.',
    tierSource: 'transcript'
  },
  {
    brand: 'Tolido',
    company: 'Talas Group (Syria), which owns the Tolido brand; Egyptian branch in Qalubiya',
    tier: 'not-boycotted-verified',
    source: 'https://tolido-group.com/',
    checkedAt: '2026-12-04',
    note: 'NO. Tolido is the brand of Talas Group, founded 1993, with branches in Syria, Egypt, Jordan, Iraq and the UAE; the company\'s own catalogue and site say the Tolido brand launched in 2002. No Israeli company, plant or stake turned up in the search, so it is not boycotted on the owner\'s criteria. One thing the owner may want to know: the EU sanctioned Talas Group\'s chairman Anas Talas in January 2019 over support for the Syrian regime, which is a separate matter from the boycott and is not a reason to mark it. The Egyptian shelf lists the foul as \'Holido\' on Carrefour, which is the same Tolido can. Price read on the Carrefour page just before writing: plain foul medames 400g, EGP 19.99. Other sources: https://docplayer.ae/138910762-Tolido-products-catalogue.html, https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=OJ%3AL%3A2019%3A018I%3AFULL, https://www.carrefouregypt.com/mafegy/en/foul-medamas-broad-beans/holido-foul-plain-400g/p/445206.',
    tierSource: 'transcript'
  },
  {
    brand: 'Agwad',
    company: 'Carrefour own-label brand of Majid Al Futtaim (UAE retailer); made in Egypt by Gulf Canning Company',
    tier: 'not-boycotted-verified',
    source: 'https://www.linkedin.com/posts/yahya-abobakr-618288116_agwad-carrefour-agwad-activity-7292602715858243584-8HAr',
    checkedAt: '2026-12-04',
    note: 'NO. Agwad is Carrefour\'s own canned range, not an independent Egyptian company: a Majid Al Futtaim private-label manager posted the launch of the 11-item Agwad canned range made exclusively for Carrefour, and the items match the Egyptian shelf (plain foul, foul with tahina, with chili, with sunflower oil, chickpeas, white beans, red kidney beans, baked beans, sweet corn, mushrooms, mixed vegetables, peas, potato in tomato sauce). Carrefour UAE\'s listings for the same cans say they are produced in Egypt by Gulf Canning Company, a co-manufacturer rather than the owner. Majid Al Futtaim is a UAE retailer with no Israeli ownership found. Price read on the Carrefour Egypt page just before writing: fava beans with chickpeas 400g, EGP 22.99. A separate meat and poultry brand also called Agwad (agwadfood.com) is a different business and is not covered by this row. Other sources: https://www.carrefouruae.com/mafuae/en/foul-medamas-broad-beans/lp-agwad-beans-w-chili-400-gm/p/2264642, https://www.carrefouregypt.com/mafegy/en/foul-medamas-broad-beans/agwad-fava-beans-w-chick-peas-400g/p/659320.',
    tierSource: 'transcript'
  },
  {
    brand: 'Ranvito',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-04',
    note: 'NO. Ranvito is one of Carrefour\'s own labels in Egypt, not an independent company. The brand appears in the store\'s own \'Carrefour Products\' category alongside Carrefour\'s other house labels, and Majid Al Futtaim\'s help centre defines Carrefour Brands as exclusive private-label products operated by Majid Al Futtaim Retail, which the Egyptian help page says is the full owner of its grocery business. No Israeli owner, plant or stake turned up. Egyptian shelf: Ranvito tomato paste 300g EGP 19.99 and mixed jam 340g EGP 28.99, both read on the Carrefour product pages just before writing. Other sources: https://www.carrefouregypt.com/mafegy/en/helpcenter/topics/233?articleId=4563, https://www.carrefouruae.com/mafuae/en/helpcenter/topics/211?articleId=4187, https://www.carrefouregypt.com/mafegy/en/tomato-paste/ranvito-tomato-paste-300g/p/664962, https://www.carrefouregypt.com/mafegy/en/fruity-jam/ranvito-mixed-jam-340g/p/677882.',
    tierSource: 'transcript'
  },
  {
    brand: 'Shiny',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-04',
    note: 'NO. Shiny is Carrefour\'s house cleaning label in Egypt: dishwashing liquid, automatic laundry powder and gel, and multi-purpose cleaner, all listed in the store\'s own \'Carrefour Products\' category and sold and shipped by Carrefour. Majid Al Futtaim\'s help centre defines Carrefour Brands as exclusive private-label products operated by its retail business. No Israeli owner, plant or stake turned up. Egyptian shelf: Shiny dishwashing liquid with lemon, 4 litres, EGP 99.99 on promotion from EGP 114.99, read on the Carrefour product page just before writing. Other sources: https://www.carrefouregypt.com/mafegy/en/helpcenter/topics/233?articleId=4563, https://www.carrefouruae.com/mafuae/en/helpcenter/topics/211?articleId=4187, https://www.carrefouregypt.com/mafegy/en/auto-dishwash-gel/shiny-dish-wash-yellow-lemon-4l/p/616957.',
    tierSource: 'transcript'
  },
  {
    brand: 'Darahem',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-04',
    note: 'NO. Darahem is another Carrefour house label in Egypt (tomato paste, lupins, rice), listed in the store\'s own \'Carrefour Products\' category rather than as an independent producer. Majid Al Futtaim\'s help centre defines Carrefour Brands as exclusive private-label products operated by its retail business, and the Egyptian help page says the group is the full owner of its grocery business. No Israeli owner, plant or stake turned up. Egyptian shelf: Darahem tomato paste 300g EGP 19.99, read on the Carrefour product page just before writing. Other sources: https://www.carrefouregypt.com/mafegy/en/helpcenter/topics/233?articleId=4563, https://www.carrefouruae.com/mafuae/en/helpcenter/topics/211?articleId=4187, https://www.carrefouregypt.com/mafegy/en/tomato-paste/darahem-tomato-paste-300g/p/662799.',
    tierSource: 'transcript'
  },
  {
    brand: 'Terra',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-04',
    note: 'NO. Terra is one of Carrefour\'s house labels on the Egyptian shelf, listed in the store\'s own \'Carrefour Products\' category with pitted green olives and other jarred goods. Majid Al Futtaim\'s help centre defines Carrefour Brands as exclusive private-label products operated by its retail business. No Israeli owner, plant or stake turned up. Egyptian shelf: Terra pitted green olives 650g EGP 119.99, read on the Carrefour product page just before writing. Other sources: https://www.carrefouregypt.com/mafegy/en/helpcenter/topics/233?articleId=4563, https://www.carrefouruae.com/mafuae/en/helpcenter/topics/211?articleId=4187, https://www.carrefouregypt.com/mafegy/en/green-olives/terra-green-olives-pitted-650g/p/665246.',
    tierSource: 'transcript'
  },
  {
    brand: 'Gold Sesame',
    company: 'Carrefour own-label brand of Majid Al Futtaim Retail (UAE retailer), sold in its Egyptian stores',
    tier: 'not-boycotted-verified',
    source: 'https://www.carrefouregypt.com/mafegy/en/c/carrefour-products-offer',
    checkedAt: '2026-12-04',
    note: 'NO. Gold Sesame tahina is listed in Carrefour Egypt\'s own \'Carrefour Products\' category, which is where the store groups its house labels, and it is sold and shipped by Carrefour. Majid Al Futtaim\'s help centre defines Carrefour Brands as exclusive private-label products operated by its retail business. No Israeli owner, plant or stake turned up. Egyptian shelf: Gold Sesame tahina 700g EGP 142.99, read on the Carrefour product page just before writing. Other sources: https://www.carrefouregypt.com/mafegy/en/helpcenter/topics/233?articleId=4563, https://www.carrefouruae.com/mafuae/en/helpcenter/topics/211?articleId=4187, https://www.carrefouregypt.com/mafegy/en/tahini/gold-sesame-tahina-700g/p/606688.',
    tierSource: 'transcript'
  },
  {
    brand: 'Kellogg\'s Noodles',
    company: 'Kellanova (Kellogg), through the Kellogg Tolaram joint venture with Tolaram Group',
    tier: 'owner-ruling',
    source: 'https://newsroom.kellanova.com/2025-6-3A-Decade-of-Impact-How-Our-Partnership-with-Tolaram-Fuels-Strategic-Growth-in-Africa',
    checkedAt: '2026-12-04',
    note: 'YES. This is Kellogg\'s own brand, so it follows the owner\'s ruling on Kellogg/Kellanova. Kellanova\'s own newsroom says the Kellogg Tolaram joint venture launched Kellogg\'s Noodles in Egypt, South Africa and Saudi Arabia and runs a factory in Egypt, and Tolaram\'s site says the same. The Egyptian press names the company Kellogg\'s Tolaram Egypt. A joint-venture partner (Tolaram) does not change the brand owner. I did not find the venture\'s exact ownership split, so the row rests on the brand being Kellogg\'s, not on a percentage. Price read on the Carrefour page just before writing: Kellogg\'s Noodles vegetable, 5 packs of 70g, EGP 32.99. Other sources: https://www.tolaram.com/our-businesses/, https://en.amwalalghad.com/kellogg-noodles-investments-exceed-40-mln-in-egypt/, https://www.carrefouregypt.com/mafegy/en/packet-noodles/kelloggs-noodles-vegetable65gm-5/p/595186. Owner ruling 04/12/2026 (Ahmed): boycotted through its owner; tier set to owner-ruling and it renders as boycott like any evidence-based row.',
    tierSource: 'transcript'
  }
]
