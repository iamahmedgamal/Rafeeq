import { IDENTITY_BRAND_REFERENCE } from './companyIdentityReference.js'

// Brand-level reference, kept apart from product identity rows. Each row: who names the brand, their link and the date we checked it.
// A brand missing here means we do not have enough information, not that it is safe. Ethical Consumer carry-over is excluded (not re-verified).
export const BOYCOTT_TIERS = {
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
    "brand": "EVA",
    "company": "EVA Cosmetics (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://eva-cosmetics.com/ar/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%8A-%D9%85%D8%AC%D9%84%D8%B3-%D8%A7%D9%84%D8%A5%D8%AF%D8%A7%D8%B1%D8%A9/",
    "checkedAt": "2026-12-03",
    "note": "BX60-001: Egyptian cosmetics company (own board page + Egyptian export portal expoegypt.gov.eg listing + Al Borsa factory-expansion coverage). Egyptian-owned, NO."
  },
  {
    "brand": "Fresh",
    "company": "Fresh Electric for Home Appliances (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://fresh.com.eg/en/about",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Kiriazi",
    "company": "Kiriazi Group (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://kiriazi.com/aboutus",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "TORNADO",
    "company": "ELARABY Group (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.forbesmiddleeast.com/lists/top-100-arab-family-businesses-2024/elaraby-group/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Oxi",
    "company": "Arma - HSA Group (Yemen)",
    "tier": "not-boycotted-verified",
    "source": "https://www.armagroupeg.com/about-us/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Dettol",
    "company": "Reckitt Benckiser",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.dettol.com.eg/en/our-products/antisepctic-disinfectant/dettol-antiseptic-liquid-original-2l/index.html"
  },
  {
    "brand": "Harpic",
    "company": "Reckitt Benckiser",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.reckitt.com/brands/harpic/"
  },
  {
    "brand": "Vanish",
    "company": "Reckitt Benckiser",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.reckitt.com/brands/vanish/"
  },
  {
    "brand": "Finish",
    "company": "Reckitt Benckiser",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.contact-us-reckitt.com/finish/finish.eg/en/"
  },
  {
    "brand": "Molfix",
    "company": "Hayat Kimya (Turkey)",
    "tier": "not-boycotted-verified",
    "source": "https://www.hayat.com/en-tr/our-brands/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Molped",
    "company": "Hayat Kimya (Turkey)",
    "tier": "not-boycotted-verified",
    "source": "https://www.hayat.com/en-tr/our-brands/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Papia",
    "company": "Hayat Kimya (Turkey)",
    "tier": "not-boycotted-verified",
    "source": "https://www.hayat.com/en-tr/our-brands/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Olympic Electric",
    "company": "Electrolux (Sweden)",
    "tier": "not-boycotted-verified",
    "source": "https://www.electroluxgroup.com/en/electrolux-has-completed-the-acquisition-of-olympic-group-11655/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Downy",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Chevron",
    "company": "Chevron (Caltex/Texaco)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Intel",
    "company": "Intel",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Dell",
    "company": "Dell Technologies",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Siemens",
    "company": "Siemens",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "HP",
    "company": "HP Inc / HPE",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Microsoft",
    "company": "Microsoft",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Carrefour",
    "company": "Carrefour",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "AXA",
    "company": "AXA",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Reebok",
    "company": "Reebok",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Disney+",
    "company": "Disney",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Teva",
    "company": "Teva Pharmaceutical",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "SodaStream",
    "company": "SodaStream (PepsiCo)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "RE/MAX",
    "company": "RE/MAX",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "McDonald's",
    "company": "McDonald's",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Coca-Cola",
    "company": "The Coca-Cola Company (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%88%d9%83%d8%a7%d9%83%d9%88%d9%84%d8%a7-coca-cola/",
    "checkedAt": "2026-12-01",
    "note": "Applied on the American-company rule. Coca-Cola HBC Egypt (Nasr City, Cairo) bottles it locally (https://eg.coca-colahellenic.com/en/about-us ). The Coca-Cola Company is based in Atlanta (https://www.coca-colacompany.com/ )."
  },
  {
    "brand": "Burger King",
    "company": "Burger King",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Papa John's",
    "company": "Papa John's",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Pizza Hut",
    "company": "Yum! Brands",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Domino's",
    "company": "Domino's Pizza",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Wix",
    "company": "Wix",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Google",
    "company": "Alphabet",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Amazon",
    "company": "Amazon",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Booking",
    "company": "Booking Holdings",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Airbnb",
    "company": "Airbnb",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Expedia",
    "company": "Expedia Group",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "KFC",
    "company": "Yum! Brands / Americana (Egypt operator)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Krispy Kreme",
    "company": "Americana (Egypt operator)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Hardee's",
    "company": "Americana (Egypt operator)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Chipsy",
    "prefixes": ["622103100"],
    "company": "PepsiCo (Chipsy Egypt)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%8a%d8%a8%d8%b3%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Pepsi",
    "prefixes": ["622300136"],
    "company": "PepsiCo",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/",
    "checkedAt": "2026-12-01",
    "note": "PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies."
  },
  {
    "brand": "Starbucks",
    "company": "Starbucks",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d8%aa%d8%a7%d8%b1%d8%a8%d9%83%d8%b3-starbucks/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Ariel",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Tide",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Omo",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Sunlight",
    "company": "Unilever (Unilever Mashreq in Egypt)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d9%88%d9%81-dove/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Adidas",
    "company": "Adidas",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nike",
    "company": "Nike Inc., Beaverton OR (US)",
    "tier": "us-parent-rule",
    "source": "https://about.nike.com/en/company",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Zara",
    "company": "Inditex (Spain)",
    "tier": "bds-pressure",
    "source": "https://www.bdsmovement.net/news/boycott-zara-dressing-apartheid-and-genocide",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "H&M",
    "company": "H&M Hennes & Mauritz (Sweden); Egypt franchise Alshaya (Kuwait)",
    "tier": "community-boycott-list",
    "source": "https://boykotmu.com/h-m-boykot-mu?lang=ar",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "PepsiCo",
    "company": "PepsiCo",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%8a%d9%85-teem/",
    "checkedAt": "2026-12-01",
    "note": "PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies."
  },
  {
    "brand": "La Roche-Posay",
    "company": "L'Oréal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Johnson & Johnson",
    "company": "Kenvue Inc. (US consumer health, separated from Johnson & Johnson Aug 2023)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "Kenvue Israel site. BX57: legacy Johnson & Johnson pack branding on consumer products maps to the Kenvue parent post-2023."
  },
  {
    "brand": "Unilever",
    "company": "Unilever",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b1%d9%8a%d8%b3%d9%8a%d9%85%d9%8a-tresemme/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Cadbury",
    "prefixes": ["762220173"],
    "company": "Mondelez International (USA)",
    "tier": "us-parent-rule",
    "source": "https://www.mondelezinternational.com/our-brands/cadbury/",
    "checkedAt": "2026-12-01",
    "note": "Cadbury is listed as a Mondelez International brand on its own brand page. Mondelez Egypt, a Mondelez International business, is on https://www.mondelezinternational.com/egypt/ ."
  },
  {
    "brand": "Danone",
    "company": "Danone",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/",
    "checkedAt": "2026-12-01",
    "note": "Danone's own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026."
  },
  {
    "brand": "Netflix",
    "company": "Netflix Inc., Los Gatos CA (US)",
    "tier": "us-parent-rule",
    "source": "https://jobs.netflix.com/locations/los-gatos",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nescafe",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%86%d8%b3%d9%83%d8%a7%d9%81%d9%8a%d9%87-nescafe/",
    "checkedAt": "2026-12-01",
    "note": "Ruled boycotted by the owner on 29 Nov 2026. Nescafe is a Nestle brand (https://www.nestle.com/brands/coffee )."
  },
  {
    "brand": "Schweppes",
    "company": "Schweppes",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%8a%d8%a8%d8%b3-schweppes/",
    "checkedAt": "2026-12-01",
    "note": "Schweppes is a Coca-Cola Company brand (US), same basis as Coca-Cola. Coca-Cola HBC Egypt (Nasr City, Cairo) bottles it locally (https://eg.coca-colahellenic.com/en/about-us ). The Coca-Cola Company is based in Atlanta (https://www.coca-colacompany.com/ )."
  },
  {
    "brand": "L'Oréal",
    "company": "L'Oréal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com); albadeel page lists the brand with no reason text"
  },
  {
    "brand": "Marlboro",
    "company": "Philip Morris International / Altria (US)",
    "tier": "us-parent-rule",
    "source": "https://en.wikipedia.org/wiki/Marlboro",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Glad",
    "company": "Glad Products Company (Clorox/P&G joint venture; Clorox Company majority), Oakland CA (US)",
    "tier": "us-parent-rule",
    "source": "https://investors.thecloroxcompany.com/news/news-details/2004/Clorox-and-Procter--Gamble-Announce-Increased-PG-Investment-in-Glad-Products-Joint-Venture/default.aspx",
    "checkedAt": "2026-12-03",
    "note": "BX55: Glad Products is the Clorox/P&G JV (Clorox investor release, Dec 2004; Clorox owns the majority, P&G up to 20%). Clorox is YES under us-parent-rule (BX54-005) and P&G is YES via its registered Israeli subsidiary (BX50-003). Sold at Jumia Egypt (jumia.com.eg/ar/glad). Moved from albadeel-boycott-list to us-parent-rule 03/12/2026."
  },
  {
    "brand": "Zest",
    "company": "Sodalis USA (ex High Ridge Brands) (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d8%aa-%d8%a8%d9%84%d8%a7%d8%b3-pert-plus/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Head & Shoulders",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "V7",
    "company": "Vitality for Industry and Trade (100% Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519",
    "checkedAt": "2026-12-03",
    "note": "BX56: Zawya/Arab Finance (11/05/2026) — Vitality, owner of V7 and V Cola, is 100% Egyptian-owned (founded 2021, Sadat City plant). Brand site v7-benefits.com. Company corrected from 'Benefit (V7 / V Cola)' 03/12/2026."
  },
  {
    "brand": "V Cola",
    "company": "Vitality for Industry and Trade (100% Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519",
    "checkedAt": "2026-12-03",
    "note": "BX56-002: Vitality owns V Cola and V7; 100% Egyptian-owned, Sadat City plant inaugurated by the PM (Al Mal, Zawya). EGP 4bn investment plan to 2030 (Capital News)."
  },
  {
    "brand": "PICO",
    "company": "PICO Modern Agriculture Company (Egyptian family-owned group)",
    "tier": "egypt-local-verified",
    "source": "https://www.picoagriculture.com/about/whoAreWe",
    "checkedAt": "2026-12-03",
    "note": "BX56-005: PICO juice. Own site: family-owned Egyptian shareholding company, founded 1974 by Dr. Kamel Tawfik Diab, Giza. Group profile: egyptianeconomy.com/groups/pico-modern-agriculture. Distinct from Beko (appliances)."
  },
  {
    "brand": "Spiro Spathis",
    "company": "Spiro Spathis Company (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.spirospathis.com/about-spiro-spathis/",
    "checkedAt": "2026-12-01",
    "note": "Egyptian soft drink company, 1920. Second sources: https://en.wikipedia.org/wiki/Spiro_Spathis and https://enterpriseam.com/egypt/2024/09/12/spiro-spathis-plans-for-local-and-international-expansion/ . No sub-brand is linked: the pages do not name other brands. BX56 (03/12/2026): 2024-25 foreign-contracting rumors showed no ownership change; NO stands on Egyptian ownership."
  },
  {
    "brand": "Juhayna",
    "prefixes": ["622201430", "622300035", "622201431", "622201435"],
    "company": "Juhayna Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.juhayna.com/ownership-profile/",
    "checkedAt": "2026-12-01",
    "note": "Holders per the company ownership profile: Pharon Investment 50.1%, RIMCO 10.9%, Baladna 16.3%, free float 22.7%. Second source: https://www.forbesmiddleeast.com/lists/egypts-50-most-valuable-companies-2026/juhayna-food-industries/ . Baladna is Qatari. No American or Israeli holder in the listed structure."
  },
  {
    "brand": "Domty",
    "prefixes": ["622300075", "622301657"],
    "company": "Arabian Food Industries (Domty)",
    "tier": "egypt-local-verified",
    "source": "https://albadeel.org/%d8%af%d9%88%d9%85%d8%aa%d9%89-domty/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Almarai",
    "company": "Almarai Company (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://enterpriseam.com/egypt/2023/02/23/almarai-now-owns-100-of-beyti/",
    "checkedAt": "2026-12-03",
    "note": "Feb 2023: Almarai bought PepsiCo's entire 48% stake in the Beyti parent for SAR 255 mn, so the past PepsiCo link is divested. Other sources: https://annualreport.almarai.com/financial-statements/notes-to-the-consolidated-financial-statements/ (Saudi joint stock company) and https://gulfbusiness.com/en/2023/saudi-arabia/saudis-almarai-completes-acquisition-of-international-dairy-and-juice-for-68m/ . Own Egypt investment release (EGP 1bn cheese line via Beyti, read 03/12/2026): https://www.almarai.com/en/corporate/media-center/almarai-news/almarai-beyti-production-lines . No American or Israeli owner found."
  },
  {
    "brand": "Puck",
    "company": "Arla Foods amba (Danish cooperative)",
    "tier": "not-boycotted-verified",
    "source": "https://mea.arla.com/ar/brands/puck/",
    "checkedAt": "2026-12-03",
    "note": "Arla's own MEA brand page (read 03/12/2026). Arla's Israel presence is distributor-only (Strauss/Gold Frost), ruled not boycotted under the importer-only rule. No American or Israeli owner."
  },
  {
    "brand": "Obour Land",
    "company": "Obour Land for Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://english.mubasher.info/markets/EGX/stocks/OLFI/profile/",
    "checkedAt": "2026-12-01",
    "note": "Second source: https://adalytica.com/news/obour-land-sharif-stake-56-1-a856d8a6 (Sharif family stake 56.1%)."
  },
  {
    "brand": "Edita",
    "company": "Edita Food Industries",
    "tier": "egypt-local-verified",
    "source": "https://ir.edita.com.eg/en/share-corporate-information-overview",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Lamar",
    "company": "Alexandria Agriculture Co. (Lamar Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://lamaregypt.com/en/management",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Dina Farms",
    "prefixes": ["622401143"],
    "company": "Dina Farms (Qalaa Holdings)",
    "tier": "egypt-local-verified",
    "source": "https://www.qalaaholdings.com/en/dina-farms",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Corona (chocolate)",
    "company": "Alexandria Confectionery & Chocolate (Soneed Group)",
    "tier": "egypt-local-verified",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Tiger",
    "company": "Egypt Foods Group",
    "tier": "egypt-local-verified",
    "source": "https://egyptfoodsgroup.com/our-brands/",
    "checkedAt": "2026-12-03",
    "note": "Earlier press source: https://www.cairo24.com/1896213"
  },
  {
    "brand": "Jaguar",
    "company": "Egypt Foods Group",
    "tier": "egypt-local-verified",
    "source": "https://egyptfoodsgroup.com/our-brands/",
    "checkedAt": "2026-12-03"
  },
  {
    "brand": "Kalbaz",
    "company": "Egypt Foods Group",
    "tier": "egypt-local-verified",
    "source": "https://egyptfoodsgroup.com/about-us/",
    "checkedAt": "2026-12-03",
    "note": "Egypt Foods' first product (2000) per its own site."
  },
  {
    "brand": "BabyJoy",
    "company": "Unicharm Corporation (Japan; own Egyptian operations)",
    "tier": "not-boycotted-verified",
    "source": "https://www.unicharm.com.eg/en/company/business-field.html",
    "checkedAt": "2026-12-03"
  },
  {
    "brand": "Sofy",
    "company": "Unicharm Corporation (Japan; own Egyptian operations)",
    "tier": "not-boycotted-verified",
    "source": "https://www.unicharm.com.eg/en/company/business-field.html",
    "checkedAt": "2026-12-03"
  },
  {
    "brand": "Faragalla",
    "company": "Faragalla Group",
    "tier": "egypt-local-verified",
    "source": "https://faragalla.com/ar/about-us/",
    "checkedAt": "2026-11-26",
    "note": "Second source: https://barcodepedia.com/company/faragalla-group (Egyptian manufacturer founded 1973). Family group, no foreign parent found."
  },
  {
    "brand": "Rich Bake",
    "company": "Modern Bakeries Co. (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://richbake.com/ar/%d9%86%d8%a8%d8%b0%d8%a9-%d8%b9%d9%86%d9%80%d9%80%d9%80%d8%a7/",
    "checkedAt": "2026-12-03",
    "note": "BX58-001: first-party about page names Modern Bakeries, the Egyptian industrial bakery; SIAL Paris exhibitor listing corroborates. Egyptian-owned. (Earlier row cited busenq.com, 26/11/2026.)"
  },
  {
    "brand": "Panda",
    "company": "Arab Dairy Company (Panda)",
    "tier": "egypt-local-verified",
    "source": "https://arabdairy.com/ar-investors.html",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Americana",
    "company": "Americana",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%ac%d9%85%d9%88%d8%b9%d8%a9-%d8%a3%d9%85%d8%b1%d9%8a%d9%83%d8%a7%d9%86%d8%a7-americana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Lay's",
    "company": "شركة بيبسيكو",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%84%d9%8a%d8%b2-lays/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Pantene",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Caltex",
    "company": "Chevron (Caltex/Texaco)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Texaco",
    "company": "Chevron (Caltex/Texaco)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Marvel",
    "company": "The Walt Disney Company",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Ring",
    "company": "Amazon",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Hewlett Packard Enterprise",
    "company": "HP Inc / HPE",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Camay",
    "company": "Unilever",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d9%88%d9%81-dove/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Twix",
    "company": "Twix",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%88%d9%8a%d9%83%d8%b3-twix/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Pampers",
    "company": "Pampers",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel operating since 2001 (P&G careers page)"
  },
  {
    "brand": "Union Air",
    "company": "Unionaire Group (Egyptian-owned since 1995; brand has an older American origin, hence the old press lists)",
    "tier": "egypt-local-verified",
    "source": "https://unionaire.com/ar/%d9%86%d8%a8%d8%b0%d8%a9-%d8%b9%d9%86%d8%a7/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Hugo",
    "company": "Hugo",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Kodak",
    "company": "Eastman Kodak Company, Rochester NY (US)",
    "tier": "us-parent-rule",
    "source": "https://investor.kodak.com/shareholder-services/investor-faqs",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Lux",
    "company": "Lux",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Axe",
    "company": "Axe",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Rexona",
    "company": "Rexona",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Sunsilk",
    "prefixes": ["622104821"],
    "company": "Sunsilk",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Dove",
    "company": "Dove",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Lipton",
    "company": "Lipton Teas and Infusions (ex-ekaterra), owned by CVC Capital Partners since 2022-07-01; Egypt: Ekaterra Tea Egypt (formerly Unilever Mashreq)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%84%d9%8a%d8%a8%d8%aa%d9%88%d9%86-lipton/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Volvo",
    "company": "AB Volvo / Volvo Group (Sweden): trucks, buses, construction equipment. Not Volvo Cars",
    "tier": "community-boycott-list",
    "source": "https://investigate.afsc.org/company/volvo",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "Comfort",
    "company": "Comfort",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Spotify",
    "company": "Spotify AB (Sweden)",
    "tier": "bds-priority",
    "source": "https://www.bdsmovement.net/boycott-spotify",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "IKEA",
    "company": "IKEA",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Scania",
    "company": "Scania",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Vaseline",
    "company": "Vaseline",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Lifebuoy",
    "company": "Lifebuoy",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Knorr",
    "company": "Knorr",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%86%d9%88%d8%b1-knorr/",
    "checkedAt": "2026-12-01",
    "note": "Unilever agreed on 31 Mar 2026 to merge its foods business (Knorr, Hellmann's) into McCormick (USA), and the deal has not closed (https://www.unilever.com/news/press-and-media/press-releases/2026/unilever-announces-the-combination-of-unilever-foods-with-mccormick/ ). Expected to close by mid-2027 pending approvals (https://apnews.com/article/unilever-mccormick-merger-spices-d395e09cc4637177bcfb7cf0f8ce6202 )."
  },
  {
    "brand": "Kellogg's",
    "company": "Mars (US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova",
    "checkedAt": "2026-12-01",
    "note": "Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note. Egypt: Kellogg acquired Mass Food Group, Egypt's leading cereal company, in Sep 2015 (https://www.prnewswire.com/news-releases/kellogg-company-acquires-mass-food-group-egypts-leading-cereal-company-300149679.html ; https://www.bakeryandsnacks.com/Article/2015/09/29/Kellogg-looks-to-strengthen-emerging-market-foothold/ )."
  },
  {
    "brand": "Philips",
    "company": "Koninklijke Philips N.V. (Netherlands)",
    "tier": "community-boycott-list",
    "source": "https://openintel.uk/philips/",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "Chiclets",
    "company": "Chiclets",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b4%d9%83%d9%84%d8%aa%d8%b3-chiclets/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Dasani",
    "company": "Dasani",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d8%b3%d8%a7%d9%86%d9%8a-dasani/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Olay",
    "company": "Olay",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel operating since 2001 (P&G careers page)"
  },
  {
    "brand": "Braun",
    "company": "Braun",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Maggi",
    "company": "Maggi",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d8%ac%d9%8a-maggi/",
    "checkedAt": "2026-12-01",
    "note": "Maggi is a Nestle brand (https://www.nestle.com/brands ), so it follows the Nestle ruling."
  },
  {
    "brand": "Doritos",
    "company": "شركة بيبسيكو",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d9%88%d8%b1%d9%8a%d8%aa%d9%88%d8%b3-dorito/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Cheetos",
    "company": "Cheetos",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b4%d9%8a%d8%aa%d9%88%d8%b3-cheetos/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "7Up",
    "company": "شركة بيبسيكو",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d9%81%d9%86-%d8%a2%d8%a8-7up/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Sprite",
    "company": "Sprite",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d8%a8%d8%b1%d8%a7%d9%8a%d8%aa-sprite/",
    "checkedAt": "2026-12-01",
    "note": "Sprite is a Coca-Cola Company brand (US), same basis as Coca-Cola. Coca-Cola HBC Egypt (Nasr City, Cairo) bottles it locally (https://eg.coca-colahellenic.com/en/about-us ). The Coca-Cola Company is based in Atlanta (https://www.coca-colacompany.com/ )."
  },
  {
    "brand": "Pringles",
    "company": "Mars (US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova",
    "checkedAt": "2026-12-01",
    "note": "Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note."
  },
  {
    "brand": "Oreo",
    "company": "Mondelez International (USA)",
    "tier": "us-parent-rule",
    "source": "https://www.mondelezinternational.com/our-brands/oreo/",
    "checkedAt": "2026-12-01",
    "note": "Oreo is listed as a Mondelez International brand on its own brand page. Mondelez Egypt, a Mondelez International business, is on https://www.mondelezinternational.com/egypt/ ."
  },
  {
    "brand": "Nestlé",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d8%a7%d9%86-%d8%a8%d9%8a%d9%84%d9%8a%d8%ac%d8%b1%d9%8a%d9%86%d9%88-s-pellegrino/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Dairy Milk",
    "company": "شركة مونديليز",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d8%a7%d8%af%d8%a8%d9%88%d8%b1%d9%8a-%d8%af%d9%8a%d8%b1%d9%8a-%d9%85%d9%8a%d9%84%d9%83-cadbury-dairy-milk/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Bubbly",
    "company": "Nestlé (Aero Bubbly)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Flake",
    "company": "Cadbury / Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Mars",
    "company": "Mars",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%ac%d8%a7%d9%84%d8%a7%d9%83%d8%b3%d9%8a-%d8%ac%d9%88%d8%a7%d9%87%d8%b1-galaxy-jewels/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Bounty",
    "company": "Bounty",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%a7%d9%88%d9%86%d8%aa%d9%8a-bounty/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Snickers",
    "company": "Snickers",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d9%86%d9%8a%d9%83%d8%b1%d8%b2-snickers/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Signal",
    "company": "Signal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Mirinda",
    "company": "Mirinda",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%b1%d9%86%d8%af%d8%a7-mirinda/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Danette",
    "company": "Danone",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/",
    "checkedAt": "2026-12-01",
    "note": "Danette is a Danone brand. Danone's own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026."
  },
  {
    "brand": "Activia",
    "company": "Danone",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/",
    "checkedAt": "2026-12-01",
    "note": "Activia is a Danone brand. Danone's own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026."
  },
  {
    "brand": "KitKat",
    "company": "KitKat",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%8a%d8%aa-%d9%83%d8%a7%d8%aa-kitkat/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Galaxy",
    "prefixes": ["622113400"],
    "company": "شركة مارس الأمريكية",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%ac%d8%a7%d9%84%d9%83%d8%b3%d9%8a-%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-galaxy-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Fanta",
    "company": "Fanta",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d8%a7%d9%86%d8%aa%d8%a7-fanta/",
    "checkedAt": "2026-12-01",
    "note": "Fanta is a Coca-Cola Company brand (US), same basis as Coca-Cola. Coca-Cola HBC Egypt (Nasr City, Cairo) bottles it locally (https://eg.coca-colahellenic.com/en/about-us ). The Coca-Cola Company is based in Atlanta (https://www.coca-colacompany.com/ )."
  },
  {
    "brand": "Halls",
    "company": "Halls",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%87%d9%88%d9%84%d8%b2-halls/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "TUC",
    "company": "TUC",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%88%d9%83-tuc/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Clear",
    "company": "Clear",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Trident",
    "company": "Trident",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b1%d8%a7%d9%8a%d8%af%d9%86%d8%aa-trident/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Clorets",
    "company": "Mondelez International (USA)",
    "tier": "us-parent-rule",
    "source": "https://www.snackandbakery.com/articles/105586-mondelz-to-divest-developed-market-gum-business",
    "checkedAt": "2026-12-01",
    "note": "Owner per trade press (12/05/2022): Mondelez International (USA) owns Clorets and keeps its emerging-market gum business. Second source: https://en.wikipedia.org/wiki/Clorets . Also listed by albadeel: https://albadeel.org/%d9%83%d9%84%d9%88%d8%b1%d8%aa%d8%b3-clorets/ . Tier set to us-parent-rule to match Oreo and Cadbury."
  },
  {
    "brand": "Pert",
    "company": "شركة هاي ريدج براندز الأمريكية",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d8%aa-%d8%a8%d9%84%d8%a7%d8%b3-pert-plus/",
    "checkedAt": "2026-12-01",
    "note": "US company, no Israeli ops found"
  },
  {
    "brand": "Aquafina",
    "company": "Aquafina",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%83%d9%88%d8%a7-%d9%81%d9%8a%d9%86%d8%a7-aquafina/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Tang",
    "company": "Tang",
    "tier": "us-parent-rule",
    "source": "https://www.mondelezinternational.com/our-brands/tang/",
    "checkedAt": "2026-12-01",
    "note": "Primary source now names Tang. Egypt sale of Tang itself not shown, only 'Middle East'. Mondelez Egypt does make powder drinks."
  },
  {
    "brand": "Kraft",
    "company": "Kraft",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d8%b1%d8%a7%d9%81%d8%aa-kraft/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Persil",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-002: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES."
  },
  {
    "brand": "Johnson's",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-002: Kenvue (J&J consumer-health separation finalized Aug 2023, J&J investor release) is the US parent; Kenvue runs its own Israel site listing Johnson's Baby (johnsonsbaby.co.il). Johnson's Baby SKUs at Carrefour Egypt. Moved from albadeel-boycott-list to us-parent-rule 03/12/2026."
  },
  {
    "brand": "Neutrogena",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-003: Kenvue US parent (J&J spin-off Aug 2023); Kenvue Israel site lists Neutrogena (neutrogena.co.il). Neutrogena store at Noon Egypt."
  },
  {
    "brand": "Clean & Clear",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-004: Kenvue US parent (J&J spin-off Aug 2023); Kenvue Israel site corroborates own operations. Clean & Clear brand page at Carrefour Egypt."
  },
  {
    "brand": "Aveeno",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-005: Kenvue US parent (J&J spin-off Aug 2023; Kenvue's own release names Aveeno a Kenvue brand); Kenvue Israel site corroborates own operations. Sold at Tdawi Egypt pharmacy."
  },
  {
    "brand": "Carefree",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-006: Kenvue US parent (J&J spin-off Aug 2023); Kenvue Israel site lists Carefree. Sold at Bloom Pharmacy Egypt."
  },
  {
    "brand": "Subway",
    "company": "Subway (owned by Roark Capital, US)",
    "tier": "us-parent-rule",
    "source": "https://newsroom.subway.com/2024-04-30-Subway-R-Sale-to-Roark-is-Complete",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Dunkin'",
    "company": "Dunkin' (Inspire Brands, US - Atlanta, GA)",
    "tier": "us-parent-rule",
    "source": "https://inspirebrands.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Chili's",
    "company": "Chili's (Brinker International, US - Dallas, TX)",
    "tier": "us-parent-rule",
    "source": "https://www.brinker.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Applebee's",
    "company": "Applebee's (Dine Brands Global, US)",
    "tier": "us-parent-rule",
    "source": "https://www.dinebrands.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "IHOP",
    "company": "IHOP (Dine Brands Global, US)",
    "tier": "us-parent-rule",
    "source": "https://www.dinebrands.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Cinnabon",
    "company": "Cinnabon (GoTo Foods, US)",
    "tier": "us-parent-rule",
    "source": "https://www.gotofoods.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Auntie Anne's",
    "company": "Auntie Anne's (GoTo Foods, US)",
    "tier": "us-parent-rule",
    "source": "https://www.gotofoods.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Sbarro",
    "company": "Sbarro LLC (US - Brooklyn origin)",
    "tier": "us-parent-rule",
    "source": "https://www.sbarro.com/about/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Costa Coffee",
    "company": "Costa Coffee (The Coca-Cola Company, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%88%d9%83%d8%a7%d9%83%d9%88%d9%84%d8%a7-coca-cola/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Hershey's",
    "company": "The Hershey Company (USA - Hershey, PA)",
    "tier": "us-parent-rule",
    "source": "https://www.sec.gov/Archives/edgar/data/47111/000162828026008586/hsy_20251231exhibit211.htm",
    "checkedAt": "2026-12-01",
    "note": "Hershey 10-K Exhibit 21.1 as of 31 Dec 2025 lists the subsidiaries. Hershey Israel Ltd, Tel Aviv, incorporated 2000, is on the Israeli company registry https://dbi.org.il/company/512943416 . It was not confirmed inside the exhibit text, so the registry is the Israeli source."
  },
  {
    "brand": "M&M's",
    "company": "M&M's (Mars, Incorporated, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d8%b1%d8%b3-mars/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Ritz",
    "company": "Ritz (Mondelēz International, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Gatorade",
    "company": "Gatorade (PepsiCo, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Häagen-Dazs",
    "company": "Häagen-Dazs (General Mills, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a2%d9%8a%d8%b3-%d9%83%d8%b1%d9%8a%d9%85-%d9%87%d8%a7%d8%ac%d9%86-%d8%af%d8%a7%d8%b2-haagen-dazs-ice-cream/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Huggies",
    "company": "Huggies (Kimberly-Clark, US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/kotex-%d9%83%d9%88%d8%aa%d9%83%d8%b3/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Raid",
    "company": "Raid (SC Johnson, US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-03",
    "note": "Registered Israeli subsidiary: S.C. Johnson Israel Ltd, company no. 513650507 (israel.com, checkid.co.il). Sold in Egypt (Jumia Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Mr. Muscle",
    "company": "Mr. Muscle (SC Johnson, US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-03",
    "note": "Registered Israeli subsidiary: S.C. Johnson Israel Ltd, company no. 513650507 (israel.com, checkid.co.il). Sold in Egypt (Carrefour Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Listerine",
    "company": "Kenvue Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-03",
    "note": "BX57-001: Kenvue US parent (J&J spin-off Aug 2023); Kenvue Israel site lists Listerine (listerine.co.il). Sold at Jumia and Carrefour Egypt. Moved from albadeel-boycott-list to us-parent-rule 03/12/2026."
  },
  {
    "brand": "MAC",
    "company": "MAC Cosmetics (The Estée Lauder Companies, US)",
    "tier": "us-parent-rule",
    "source": "https://www.esteelauder.co.il/corp_info",
    "checkedAt": "2026-12-03",
    "note": "Estee Lauder's own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (physical MAC stores, Mall of Egypt directory). Checked 03/12/2026."
  },
  {
    "brand": "Clinique",
    "company": "Clinique (The Estée Lauder Companies, US)",
    "tier": "us-parent-rule",
    "source": "https://www.esteelauder.co.il/corp_info",
    "checkedAt": "2026-12-03",
    "note": "Estee Lauder's own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (Noon Egypt, Faces Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Baygon",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-03",
    "note": "Registered Israeli subsidiary: S.C. Johnson Israel Ltd, company no. 513650507 (israel.com, checkid.co.il). Sold in Egypt (Carrefour Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Estee Lauder",
    "company": "The Estée Lauder Companies (US)",
    "tier": "us-parent-rule",
    "source": "https://www.esteelauder.co.il/corp_info",
    "checkedAt": "2026-12-03",
    "note": "Estee Lauder's own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (Noon Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Bobbi Brown",
    "company": "The Estée Lauder Companies (US)",
    "tier": "us-parent-rule",
    "source": "https://www.esteelauder.co.il/corp_info",
    "checkedAt": "2026-12-03",
    "note": "Estee Lauder's own Israeli site names Estee Lauder Israel in Tel Aviv, so the group has its own Israeli operations (company registry number not retrieved). Sold in Egypt (Noon Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Skechers",
    "company": "Skechers U.S.A., Inc. (US - Manhattan Beach, CA)",
    "tier": "us-parent-rule",
    "source": "https://about.skechers.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Levi's",
    "company": "Levi Strauss & Co. (US - San Francisco)",
    "tier": "us-parent-rule",
    "source": "https://www.levistrauss.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Tommy Hilfiger",
    "company": "Tommy Hilfiger (PVH Corp., US)",
    "tier": "us-parent-rule",
    "source": "https://www.pvh.com/brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "American Eagle",
    "company": "American Eagle Outfitters, Inc. (US - Pittsburgh, PA)",
    "tier": "us-parent-rule",
    "source": "https://www.aeo-inc.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Crocs",
    "company": "Crocs, Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://investors.crocs.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "New Balance",
    "company": "New Balance Athletics, Inc. (US - Brighton/Boston, MA)",
    "tier": "us-parent-rule",
    "source": "https://jobs.newbalance.com/global/en/brighton-hq",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Converse",
    "company": "Converse, Inc. (NIKE, Inc. subsidiary, US)",
    "tier": "us-parent-rule",
    "source": "https://investors.nike.com/news-events/press-releases/detail/113/nike-inc-names-g-scott-uzzell-president-ceo-of-converse-inc",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "El Abd",
    "company": "El Abd Patisserie (Egyptian, founded 1974 Cairo, 111 branches)",
    "tier": "egypt-local-verified",
    "source": "https://elabdfoods.com/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Tseppas",
    "company": "Tseppas (Egyptian patisserie since 1912)",
    "tier": "egypt-local-verified",
    "source": "https://tseppas.com/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Cilantro",
    "company": "Cilantro (Egypt's first homegrown coffee-shop chain, since 2000, 85+ branches)",
    "tier": "egypt-local-verified",
    "source": "https://cilantro.cafe/pages/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "La Poire",
    "company": "La Poire Group (Egyptian homegrown brand since 1975)",
    "tier": "egypt-local-verified",
    "source": "https://lapoire-group.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Etoile",
    "company": "Etoile Patisserie (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://etoileeg.online/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Metro Markets",
    "company": "Metro Markets (Mansour Group, Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://mmd.mansourgroup.com/retail/metro/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Kazyon",
    "company": "Kazyon (Egyptian discount supermarket chain)",
    "tier": "egypt-local-verified",
    "source": "https://www.dpi-llp.com/2023/04/27/kazyon-attracts-165-million-investment-from-dpi-led-consortium/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Seoudi",
    "company": "Seoudi Supermarket (United Grocers, Egyptian family business since 1938)",
    "tier": "egypt-local-verified",
    "source": "https://www.safha1.com/12684",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Hyper One",
    "company": "Hyper One (owned by El Bostan Real Estate, Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.almasryalyoum.com/news/details/1244806",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Puma",
    "company": "Puma SE (Germany)",
    "tier": "bds-pressure",
    "source": "https://www.bdsmovement.net/boycott-puma-timeline",
    "checkedAt": "2026-12-01",
    "note": "Named official BDS boycott target, so YES under main's rule. Also the sponsorship that drove the campaign ended Nov 2024, so the main BDS grievance is partly resolved. Egyptian BDS also named Puma in 2018. A past Israeli subsidiary and an ongoing licensee are the supporting facts."
  },
  {
    "brand": "Decathlon",
    "company": "Decathlon SE (France); not in BDS guide, albadeel list, or the Egyptian press lists we rely on",
    "tier": "not-boycotted-verified",
    "source": "https://www.decathlon.eg/ar/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "LC Waikiki",
    "company": "LC Waikiki (Tema Group, Türkiye); not in BDS guide, albadeel list, or the Egyptian press lists we rely on",
    "tier": "not-boycotted-verified",
    "source": "https://corporate.lcwaikiki.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Uber",
    "company": "Uber Technologies, Inc. (US - San Francisco)",
    "tier": "us-parent-rule",
    "source": "https://investor.uber.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Careem",
    "company": "Careem (owned by Uber Technologies, US, acquisition completed 2020)",
    "tier": "us-parent-rule",
    "source": "https://www.uber.com/eg/en/newsroom/uber-careem-close-eg/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Little Caesars",
    "company": "Little Caesars (Ilitch Holdings, US - Detroit)",
    "tier": "us-parent-rule",
    "source": "https://littlecaesars.com/en-us/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Ülker",
    "company": "Ülker Bisküvi (Yıldız Holding, Türkiye)",
    "tier": "not-boycotted-verified",
    "source": "https://www.yildizholding.com.tr/en/corporate/about-us",
    "checkedAt": "2026-12-03",
    "note": "BX59-003: Turkish Yıldız Holding brand — holding about page + Ülker's own Biskrem brand page (ulker.com.tr/en/brands/biskrem); Biskrem sold at Spinneys Egypt, Ülker at Amazon.eg. Turkish-owned, no US/Israeli link. Upgraded from brand-identity (01/12/2026, evidence then weak)."
  },
  {
    "brand": "Halwani",
    "company": "Halwani Bros (Saudi, founded Jeddah 1950; Egypt factory since 1987)",
    "tier": "not-boycotted-verified",
    "source": "https://www.halwani.com/halwani-egypt/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "talabat",
    "company": "talabat (listed on Dubai Financial Market; Delivery Hero group, Germany)",
    "tier": "not-boycotted-verified",
    "source": "https://www.deliveryhero.com/about/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Energizer",
    "company": "Energizer Holdings, Inc. (US - St. Louis, MO)",
    "tier": "us-parent-rule",
    "source": "https://www.energizerholdings.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Duracell",
    "company": "Duracell (Berkshire Hathaway, US)",
    "tier": "us-parent-rule",
    "source": "https://www.duracell.com/about/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "3M",
    "company": "3M Company (US - St. Paul, MN)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.3misrael.co.il/3M/en_IL/company-v2-il/",
    "checkedAt": "2026-12-03",
    "note": "3M's own Israeli site (read 03/12/2026). Registry: 3M Israel Ltd, active private company no. 512112368, Ra'anana, incorporated 1995 (https://www.israel.com/companies/512112368). Egypt presence: https://www.3megypt.com.eg/3M/en_EG/company-mea/our-brands/ ."
  },
  {
    "brand": "Scotch-Brite",
    "company": "Scotch-Brite (3M brand, US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.3misrael.co.il/3M/en_IL/company-v2-il/",
    "checkedAt": "2026-12-03",
    "note": "Scotch-Brite is a 3M brand (https://www.3megypt.com.eg/3M/en_EG/p/c/b/scotch-brite/). 3M Israel Ltd, active private company no. 512112368, Ra'anana (https://www.israel.com/companies/512112368). Sold in Egypt (Jumia Egypt SKUs)."
  },
  {
    "brand": "Carrier",
    "company": "Carrier Global Corporation (US)",
    "tier": "us-parent-rule",
    "source": "https://www.corporate.carrier.com/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Regina",
    "company": "Regina Company for Pasta and Food Industries (Egyptian, since 1986)",
    "tier": "egypt-local-verified",
    "source": "https://pastaregina.com/corporate/about-us/",
    "checkedAt": "2026-11-27",
    "note": "Second source: https://enterpriseam.com/egypt/2023/03/30/kareem-abou-ghali-co-owner-of-regina-company-for-pasta-and-food-industries/ (Egyptian co-owner)."
  },
  {
    "brand": "Al Doha",
    "company": "Al Doha Foods (Egyptian, HQ Qattamya Cairo, founded 1980)",
    "tier": "egypt-local-verified",
    "source": "https://www.linkedin.com/company/al-doha",
    "checkedAt": "2026-11-27",
    "note": "Second source: https://www.fodlink.com/en/al-doha-foods (Egyptian rice, semolina pasta and beans since 1980)."
  },
  {
    "brand": "Beko",
    "company": "Beko (Arçelik, Türkiye)",
    "tier": "not-boycotted-verified",
    "source": "https://www.beko.com/eg-ar/about-beko/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Samsung",
    "company": "Samsung Electronics (South Korea)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/514797851",
    "checkedAt": "2026-12-01",
    "note": "Documented active Israeli subsidiaries (two registry entries). Not one of BDS's official priority targets; BDS's own page only records the Samsung Next Tel Aviv closure (Apr 2024), a partial pullback. The sales subsidiary and the R&D centre are still active in the registry."
  },
  {
    "brand": "LG",
    "company": "LG Electronics (South Korea)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.boykotmarket.com/en/brand/lg/",
    "checkedAt": "2026-12-01",
    "note": "YES on named community lists plus a documented Israeli operation and Israeli acquisition. Not on BDS's official list (gaza.nu says so). The Cybellum stake figure comes from boykotmarket and openintel, not LG's own filings; the Israeli technology centre is reported closed in May 2026. Weakest of the three YES calls for a documented subsidiary. Israel Companies Registry shows LG Electronics Inc as a foreign company removed from the register (kycisrael.com/companies/560020844)."
  },
  {
    "brand": "Sony",
    "company": "Sony Group (Japan)",
    "tier": "not-boycotted-verified",
    "source": "https://www.sony.com/ar-eg/homepage",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Midea",
    "company": "Midea Group (China)",
    "tier": "not-boycotted-verified",
    "source": "https://www.midea.com/eg-ar/about-midea",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Haier",
    "company": "Haier Smart Home (China)",
    "tier": "not-boycotted-verified",
    "source": "https://www.haier.com/eg-ar/about-haier/haier-eg-ar/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "TCL",
    "company": "TCL Technology (China)",
    "tier": "not-boycotted-verified",
    "source": "https://www.tcl.com/eg/en",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Zanussi",
    "company": "Electrolux (Sweden)",
    "tier": "not-boycotted-verified",
    "source": "https://www.zanussi.com.eg/ar/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Ariston",
    "company": "Ariston Group (Italy)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.aristongroup.com/content/dam/aristoninvestors/documents/press-releases/2022-01-05%20Chromagen_Closing_ENG.pdf",
    "checkedAt": "2026-12-01",
    "note": "Ariston Group owns Chromagen (100%, acquired Jan 2022) with Israeli plants, still expanding 2026"
  },
  {
    "brand": "Hisense",
    "company": "Hisense Group (China)",
    "tier": "not-boycotted-verified",
    "source": "https://enterpriseam.com/egypt/2025/02/18/hisense-fbb-break-ground-on-usd-38-mn-factory/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Bisco Misr",
    "company": "Egyptian Company for Foods - Bisco Misr (owned by Nile Valley Industries / Hayel Saeed Anam Group via Arma Group, Yemen). Ownership moved from Kellanova/Kellogg's (US) to HSA Group via Arma Group: sale agreement signed 10/09/2024, completed and operations started 23/06/2025; Ahmed 29/11/2026: not boycott since the ownership change",
    "tier": "not-boycotted-verified",
    "source": "https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr",
    "checkedAt": "2026-12-03",
    "note": "Corroborated 03/12/2026 (BX53): Arma's own sale-agreement announcement (armagroupeg.com), Daily News Egypt 10/09/2024, Enterprise 11/09/2024, counsel Zaki Hashem. Kellanova's entire stake sold; not just an announced agreement."
  },
  {
    "brand": "Heinz",
    "prefixes": ["622103300", "622103317"],
    "company": "The Kraft Heinz Company (USA)",
    "tier": "us-parent-rule",
    "source": "https://www.sec.gov/Archives/edgar/data/1637459/000163745926000009/exhibit211q42025.htm",
    "checkedAt": "2026-12-01",
    "note": "Heinz Egypt LLC is listed as a subsidiary of The Kraft Heinz Company. Second source: https://barcodepedia.com/company/heinz-egypt-trading ."
  },
  {
    "brand": "Beyti",
    "company": "Beyti (International Dairy and Juice - IDJ; 100% Almarai, Saudi Arabia, since Feb 2023)",
    "tier": "not-boycotted-verified",
    "source": "https://sustainability.almarai.com/en/beyti.html",
    "checkedAt": "2026-12-03",
    "note": "Corroborated 03/12/2026 (BX54): own about page says 'Today, Beyti, an Almarai subsidiary' (https://beyti.eg/corporate/about-beyti/); Almarai bought PepsiCo's entire 48% of IDJ in Feb 2023 for SAR 255 mn (https://enterpriseam.com/egypt/2023/02/23/almarai-now-owns-100-of-beyti/ , https://waya.media/almarai-saudis-dairy-producer-buys-pepsicos-48-stake-in-beyti/ ). Any record showing a PepsiCo stake is stale post-Feb-2023."
  },
  {
    "brand": "The Milkman",
    "company": "Milky's (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://milkys.net/The-milkman",
    "checkedAt": "2026-12-01",
    "note": "The Milkman is the brand of Milky's, an Egyptian family dairy company. Second source: https://www.milkys.net/Our-Story ."
  },
  {
    "brand": "Borio",
    "company": "Mondelez International (USA)",
    "tier": "us-parent-rule",
    "source": "https://en.wikipedia.org/wiki/Borio",
    "checkedAt": "2026-12-01",
    "note": "Kraft Foods bought the Egyptian biscuit maker in 2003 (https://www.bakeryonline.com/doc/kraft-foods-buys-egyptian-biscuit-maker-0001 ). Mondelez International is the former Kraft Foods snacks business. No Mondelez brand page for Borio was found, so the current owner rests on the Wikipedia page."
  },
  {
    "brand": "Italiano",
    "company": "Savola Foods (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://www.gulfood.com/gulfood-2026-products/italiano",
    "checkedAt": "2026-12-01",
    "note": "Gulfood 2026 lists Italiano pasta under Savola Foods (Afia International Company). Second source: https://madeometer.com/p/69871365116ca585f959be64/Italiano-Plus-Shells-Premium-Pasta . No American or Israeli owner found."
  },
  {
    "brand": "Hellmann's",
    "company": "Unilever",
    "tier": "albadeel-boycott-list",
    "source": "https://www.unilever.com/news/press-and-media/press-releases/2026/unilever-announces-the-combination-of-unilever-foods-with-mccormick/",
    "checkedAt": "2026-12-01",
    "note": "Hellmann's follows its Unilever parent, which is on the albadeel list. Unilever agreed on 31 Mar 2026 to merge its foods business (Knorr, Hellmann's) into McCormick (USA), and the deal has not closed (https://www.unilever.com/news/press-and-media/press-releases/2026/unilever-announces-the-combination-of-unilever-foods-with-mccormick/ ). Expected to close by mid-2027 pending approvals (https://apnews.com/article/unilever-mccormick-merger-spices-d395e09cc4637177bcfb7cf0f8ce6202 )."
  },
  {
    "brand": "Nestle Extreme",
    "company": "Nestlé (Switzerland)",
    "tier": "albadeel-boycott-list",
    "source": "https://spinneys-egypt.com/en/nestle-extreme-choco-brownies-cono-ice-cream-110ml",
    "checkedAt": "2026-12-01",
    "note": "Nestle Extreme ice cream is sold in Egyptian retail under the Nestle name and follows the Nestle ruling, same tier as the other Nestle rows."
  },
  {
    "brand": "Goody",
    "company": "Goody Co / Basamh Group (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://goodyco.com/",
    "checkedAt": "2026-12-01",
    "note": "Goody was launched by Sheikh Ahmed Saeed Basamh in 1969 in Saudi Arabia. Second source: https://basamhgroup.com/en/our-company/goody-co (GoodyCo is part of Basamh Group). No American or Israeli owner found."
  },
  {
    "brand": "Al Rabie",
    "company": "Al Rabie Saudi Foods Company (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://www.alrabie.com/en/aboutus",
    "checkedAt": "2026-12-01",
    "note": "Saudi closed joint stock juice maker. Second source: https://www.noon.com/egypt-en/al-rabie-orange-juice-refreshing-orange-drink-125ml-pack-of-3/ZBF3909AAD4FAB5D3AA02Z/p/ (sold in Egypt). No American or Israeli owner found."
  },
  {
    "brand": "Chipsy Forno",
    "company": "PepsiCo (Chipsy Egypt)",
    "tier": "albadeel-boycott-list",
    "source": "https://www.sec.gov/Archives/edgar/data/77476/000007747626000007/pepsico202510-kexhibit21.htm",
    "checkedAt": "2026-12-01",
    "note": "Chipsy Forno is a Chipsy product, and the Chipsy brand is on the albadeel list (kept consistent with it). PepsiCo's subsidiary list names Chipsy for Food Industries S.A.E. Second source: https://madeometer.com/p/69b00bd8ddbbade3e4cd4cea/Chipsy-Forno-Fusion-Mediterranean-Greek-Mix (Chipsy Forno product page)."
  },
  {
    "brand": "Similac",
    "company": "Abbott Laboratories (USA)",
    "tier": "us-parent-rule",
    "source": "https://gardeniapharmacies.com/en/product-brands/abbott-nutrition/",
    "checkedAt": "2026-12-01",
    "note": "Similac is an Abbott Nutrition brand sold in Egypt (Gardenia Pharmacies page names both). Abbott's own page puts its headquarters in Abbott Park, Illinois, USA (https://www.abbott.com/about-abbott.html ). Abbott Egypt: https://www.abbott.com.eg/ . PediaSure and Ensure are not named on these pages and are not added."
  },
  {
    "brand": "Nan",
    "company": "Nestlé",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.nestle.com/media/news/osem-new-bamba-peanut-snack-factory",
    "checkedAt": "2026-12-01",
    "note": "Nan is a Nestle infant formula brand (https://www.nestle.com/media/news/nan-sinergity-hmo-infant-probiotic-formula ). Nestle is the sole shareholder of Osem (Israel) since 2016, same basis as Cerelac."
  },
  {
    "brand": "Afia",
    "company": "Savola Group (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://www.savola.com/en/investments/food-investments/savola-foods/afia",
    "checkedAt": "2026-12-01",
    "note": "Afia is a Savola cooking oil brand. Second source: https://www.ebrd.com/home/news-and-events/news/2023/ebrd-strengthens-egypts-agribusiness-sector.html (EBRD loan to Afia, edible oil manufacturer in Egypt, 2023). No American or Israeli owner found."
  },
  {
    "brand": "El Maleka",
    "company": "Savola Group (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://www.savola.com/en/investments/food-investments/savola-foods/el-maleka",
    "checkedAt": "2026-12-01",
    "note": "Savola lists Al Maleka among its pasta brands in Egypt. Second source: https://dailynewsegypt.com/2018/02/13/el-maleka-food-industries-eyes-30-growth-exports/ (El Maleka for Food Industries, Egyptian pasta producer). No American or Israeli owner found."
  },
  {
    "brand": "El Arosa",
    "company": "Badawy Group for Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.badawygroup.net/",
    "checkedAt": "2026-12-01",
    "note": "Badawy Group presents El Arosa black and green tea. Second source: https://iprop-ua.com/madrid/607051/ (El Arosa Tea international trademark). Separate from Lipton."
  },
  {
    "brand": "Rani",
    "company": "Rani Refreshments / Aujan Coca-Cola Beverages (Saudi-UAE; The Coca-Cola Company holds 50% of the brand entity)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/rani-%d8%b1%d8%a7%d9%86%d9%8a/",
    "checkedAt": "2026-12-01",
    "note": "Albadeel lists Rani as boycotted, citing Aujan and Coca-Cola. 24 Sep 2012: The Coca-Cola Company (USA) acquired 50% of the Aujan entity holding the rights to Aujan-owned brands and 49% of Aujan's bottling and distribution (https://investors.coca-colacompany.com/news-events/press-releases/detail/339/correcting-and-replacing-the-coca-cola-company-completes-transaction-with-aujan-industries ). Brand owner page: https://aujan.com/our-companies/fmgc/rani-refreshments-2/ . This is a 50/50 co-ownership of the brand entity, not a majority parent."
  },
  {
    "brand": "Isispharma",
    "company": "Dewavrin Cosmetics (France, family-owned)",
    "tier": "brand-identity",
    "source": "https://www.dewavrin.com/?lang=en",
    "checkedAt": "2026-12-01",
    "note": "Weak NO, based on absence of evidence: Dewavrin lists Isispharma as its dermo-cosmetics laboratory (ISISPHARMA FRANCE, Lyon). Second source: https://www.isispharma.com/en/hub/ (country hub lists Egypt, Saudi, Gulf, Levant and others; no Israel entity or page). No American or Israeli parent and no Israeli operation found."
  },
  {
    "brand": "Thiriet",
    "company": "Maison Thiriet (France, family-owned)",
    "tier": "brand-identity",
    "source": "https://fr.wikipedia.org/wiki/Maison_Thiriet_(entreprise)",
    "checkedAt": "2026-12-01",
    "note": "Weak NO, based on absence of evidence: French family company created in 1902, shareholder section family-held. Second source: https://www.linkedin.com/company/maisonthiriet . No American or Israeli parent and no Israeli presence found."
  },
  {
    "brand": "Teama",
    "company": "Best Cheese Company (Egypt), a Lactalis (France) subsidiary",
    "tier": "brand-identity",
    "source": "https://tmtdistribution.com/en/dairy-teama.html",
    "checkedAt": "2026-12-01",
    "note": "Weak NO. The distributor page says Teama is produced by Best Cheese Company, a subsidiary of Lactalis. Second source: https://cms.iuf.org/sites/cms.iuf.org/files/The%20Lactalis%20Group.pdf (lists Best Cheese among Lactalis companies in Egypt). A third-party review (https://boykotmarket.com/en/brand/lactalis/ ) states Lactalis has no direct Israeli subsidiary. Open caveat: Lactalis co-owns the Lactalis-Nestle Produits Frais JV with Nestle. If a JV with a boycotted company counts, this flips to boycotted."
  },
  {
    "brand": "California Garden",
    "company": "Americana Foods (Kuwait; brand acquired 2024)",
    "tier": "albadeel-boycott-list",
    "source": "https://solutions.americanafoods.com/",
    "checkedAt": "2026-12-01",
    "note": "Americana's company timeline says it acquired the California Garden brand in 2024. Operating company is Americana Foods (https://akta.pro/company-profiles/0029gns/california-garden ). Americana is boycotted by the owner's 26 Nov ruling, so its brand follows. The albadeel post lists it boycotted but its stated reason (US HQ or factory) is wrong; this verdict rests on the 2024 acquisition."
  },
  {
    "brand": "McVitie's",
    "company": "McVitie's (pladis / Yıldız Holding, Türkiye)",
    "tier": "brand-identity",
    "source": "https://www.pladisglobal.com/our-brands",
    "checkedAt": "2026-12-01",
    "note": "No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak."
  },
  {
    "brand": "Haribo",
    "company": "Haribo GmbH (Germany)",
    "tier": "brand-identity",
    "source": "https://www.haribo.com/en",
    "checkedAt": "2026-12-01",
    "note": "Israel presence appears importer/distribution only (2009 report); unverified whether Haribo owns an Israeli entity."
  },
  {
    "brand": "Président",
    "company": "Groupe Lactalis (France), Lactalis Egypt",
    "tier": "not-boycotted-verified",
    "source": "https://www.carrefouregypt.com/mafegy/en/c/04080",
    "checkedAt": "2026-12-03",
    "note": "BX62-001: Closes the BX54 held item. Egypt retail presence now evidenced (Carrefour Egypt brand category + SKUs); owner is Lactalis (French), whose Egypt footprint includes the Greenland acquisition, and no Israeli subsidiary was found (BX61 flag: only kosher export shipments, import-grade). NO. (Upgrades the 2026-11-27 row, which had only the Lactalis corporate page.)"
  },
  {
    "brand": "Hero",
    "company": "Hero Group (Switzerland)",
    "tier": "not-boycotted-verified",
    "source": "https://hero-group.ch/en/hero-middle-east-africa",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Atyab",
    "company": "Atyab (Ismailia Investments), Egyptian, 100% owned by Agthia (Abu Dhabi)",
    "tier": "egypt-local-verified",
    "source": "https://www.agthia.com/en/media-hub/agthia-group-completes-acquisition-renowned-egyptian-processed-meat-producer",
    "checkedAt": "2026-11-29",
    "note": "Second source: https://www.thenationalnews.com/business/economy/2021/09/15/agthia-completes-acquisition-of-egyptian-meat-processor-atyab/ . No American or Israeli owner found."
  },
  {
    "brand": "Farm Frites",
    "company": "Farm Frites (Netherlands)",
    "tier": "not-boycotted-verified",
    "source": "https://farmfrites.com.eg",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Imtenan",
    "company": "Imtenan (Egyptian health-food company, Cairo)",
    "tier": "egypt-local-verified",
    "source": "https://www.imtenan.com",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Breadfast",
    "company": "Breadfast (Egyptian, Cairo - delivers Cairo/Giza/Alexandria)",
    "tier": "egypt-local-verified",
    "source": "https://breadfast.com/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Always",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Fairy",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Gillette",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Oral-B",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Crest",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel operating since 2001 (P&G careers page)"
  },
  {
    "brand": "Old Spice",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel operating since 2001 (P&G careers page)"
  },
  {
    "brand": "Herbal Essences",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "Venus Gillette",
    "company": "Procter & Gamble (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel operating since 2001 (P&G careers page)"
  },
  {
    "brand": "Perrier",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%b1%d9%8a%d8%b1-perrier/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "S.Pellegrino",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d8%a7%d9%86-%d8%a8%d9%8a%d9%84%d9%8a%d8%ac%d8%b1%d9%8a%d9%86%d9%88-s-pellegrino/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Toffo",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%88%d9%81%d9%88-toffo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "POLO",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%88%d9%84%d9%88-polo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Quality Street",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%88%d8%a7%d9%84%d9%8a%d8%aa%d9%8a-%d8%b3%d8%aa%d8%b1%d9%8a%d8%aa-quality-street/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Lion",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%84%d9%8a%d9%88%d9%86-lion/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Coffee mate",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%88%d9%81%d9%8a-%d9%85%d9%8a%d8%aa-coffee-mate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Bonjorno",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%88%d9%86%d8%ac%d9%88%d8%b1%d9%86%d9%88-bonjorno/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Baraka",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d9%83%d8%a9-baraka/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nestle Water",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Ghadeer Water",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/ghadeer-water-%d9%85%d9%8a%d8%a7%d9%87-%d8%ba%d8%af%d9%8a%d8%b1/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Cerelac",
    "company": "Nestlé",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.nestle.com/media/news/osem-new-bamba-peanut-snack-factory",
    "checkedAt": "2026-12-01",
    "note": "Nestle press release: since 2016 Nestle is the sole shareholder of Osem (Israel); also https://en.wikipedia.org/wiki/Osem_(company)"
  },
  {
    "brand": "Nesquik",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%86%d8%b3%d9%83%d9%88%d9%8a%d9%83-nesquik/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nido",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%86%d9%8a%d8%af%d9%88-nido/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Fitness Toasties",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d9%8a%d8%aa%d9%86%d8%b3-%d8%aa%d9%88%d8%b3%d8%aa%d9%8a%d8%b2-fitness-toasties/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Promise PE Gold",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d9%88%d9%85%d9%8a%d8%b3-pe-%d8%ac%d9%88%d9%84%d8%af-promise-pe-gold/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Progress Kids",
    "company": "Nestlé",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d9%88%d8%ac%d8%b1%d8%b3-%d8%a8%d8%b1%d9%88%d9%83%d9%8a%d8%af%d8%b2-progress-kids/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Mondelez",
    "company": "Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "The Coca-Cola Company",
    "company": "The Coca-Cola Company (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d8%b1%d9%88%d9%89-arwa/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Ferrero",
    "company": "Ferrero (Italy)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Henkel",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-001: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). YES."
  },
  {
    "brand": "Colgate-Palmolive",
    "company": "Colgate-Palmolive (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/speed-stick-%d8%b3%d8%a8%d9%8a%d8%af-%d8%b3%d8%aa%d9%8a%d9%83/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Procter & Gamble",
    "company": "Procter & Gamble (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/venus-gillette-%d8%ac%d9%8a%d9%84%d9%8a%d8%aa-%d9%81%d9%8a%d9%86%d9%88%d8%b3/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Aqua Delta",
    "company": "Water Products Egypt Co. (WAPCO), BPC Holding, Egyptian company, launched 2001",
    "tier": "egypt-local-verified",
    "source": "https://wapcoegypt.com/ar/who-we-are/",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "Indomie",
    "company": "Indomie",
    "tier": "not-boycotted-verified",
    "source": "https://albadeel.org/%d8%a5%d9%86%d8%af%d9%88%d9%85%d9%8a-indomie/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Abu Auf",
    "prefixes": ["622301143", "622300631", "622300169", "622300476"],
    "company": "Agthia Group (UAE) 80%, Auf family",
    "tier": "not-boycotted-verified",
    "source": "https://agthia.com/en/media-hub/agthia-group-consolidates-additional-10-stake-egyptian-healthy-snacks-and-coffee-company-abu-auf-group",
    "checkedAt": "2026-12-02",
    "note": "Agthia (Abu Dhabi) owns 80 percent of Abu Auf since 2025. No American or Israeli owner found. Second source: https://www.agbi.com/leisure-hospitality/2025/02/agthias-stake-in-egyptian-snack-group-abu-auf-rises-to-80/"
  },
  {
    "brand": "Safi",
    "company": "Safi / Wataneya Natural Water Co., owned by the NSPO (Egyptian armed forces)",
    "tier": "egypt-local-verified",
    "source": "https://www.nspo.com.eg/nspo/ar/safi.html",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "Reckitt",
    "company": "Reckitt Benckiser (UK/Netherlands)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d8%a7%d9%86%d9%8a%d8%b4-vanish/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Fine",
    "company": "Fine Hygienic Holding (Nuqul Group, Jordan/UAE)",
    "tier": "brand-identity",
    "source": "https://finehh.com/about/",
    "checkedAt": "2026-12-01",
    "note": "No Israeli subsidiary or American parent found; a 2015 Standard Chartered PE minority stake (sc.com press release) is a financial investor, not ownership. Egypt production confirmed by zawya interview. \"No\" rests on absence of evidence."
  },
  {
    "brand": "Hugo Boss",
    "company": "Hugo Boss AG (Germany)",
    "tier": "community-boycott-list",
    "source": "https://directory.abbottandkeefer.com/parent/hugo-boss-ag",
    "checkedAt": "2026-11-29"
  },
  {
    "brand": "Monster",
    "company": "Monster Beverage Corporation (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/monster-energy-%d9%85%d9%88%d9%86%d8%b3%d8%aa%d8%b1-%d8%a7%d9%86%d8%b1%d8%ac%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nivea",
    "company": "Beiersdorf AG (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html",
    "checkedAt": "2026-12-01",
    "note": "Beiersdorf annual report 2025 names Alpa-BDF Ltd (Israeli JV) as a consolidated subsidiary with non-controlling interests. 60% stake per openintel.uk; the exact % is not stated in the excerpt I read."
  },
  {
    "brand": "Clorox",
    "company": "The Clorox Company (US), Egypt via Clorox-HCPC JV",
    "tier": "us-parent-rule",
    "source": "https://cloroxegypt.com/en/",
    "checkedAt": "2026-12-03",
    "note": "Own Egypt site (read 03/12/2026); global footprint https://www.thecloroxcompany.com/our-global-footprint/ ; Carrefour Egypt SKUs confirm local sale. No Israeli subsidiary found; US-parent rule (same basis as Heinz/Mondelez rows). Also on albadeel: https://albadeel.org/%d9%83%d9%84%d9%88%d8%b1%d9%83%d8%b3-clorox/ ."
  },
  {
    "brand": "Pril",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-003: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES."
  },
  {
    "brand": "Milka",
    "company": "Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d9%84%d9%83%d8%a7-milka/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Cadbury Dairy Milk",
    "company": "Mondelez International (USA)",
    "tier": "us-parent-rule",
    "source": "https://www.mondelezinternational.com/our-brands/cadbury/",
    "checkedAt": "2026-12-01",
    "note": "Cadbury is listed as a Mondelez International brand on its own brand page. Mondelez Egypt, a Mondelez International business, is on https://www.mondelezinternational.com/egypt/ ."
  },
  {
    "brand": "Nestlé Pure Life",
    "company": "Nestlé (Switzerland)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01",
    "note": "Nestle Waters Egypt runs Nestle Pure Life as its own Egyptian water business (https://www.nestlewatersegypt.com/en/about-us )."
  },
  {
    "brand": "Red Bull",
    "company": "Red Bull GmbH (Austria)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://policies.redbull.com/policies/Wings_for_Life_World_Run/202601090844/en/affiliates.html",
    "checkedAt": "2026-12-01",
    "note": "Red Bull Israel Ltd., Rishon Le Zion (registered Israeli subsidiary)"
  },
  {
    "brand": "Spuds",
    "company": "Food Trip for Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.foodtripegypt.com/about-food-trip/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Food Trip",
    "company": "Food Trip for Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.foodtripegypt.com/about-food-trip/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Nutella",
    "company": "Ferrero (Italy)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%86%d9%88%d8%aa%d9%8a%d9%84%d8%a7-nutella/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "AJAX",
    "company": "Colgate-Palmolive (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.sec.gov/Archives/edgar/data/21665/000002166525000008/exhibit2112312024.htm",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Colgate",
    "company": "Colgate-Palmolive (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/514850486",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Colgate Palmolive Israel Ltd, company no. 514850486 (israel.com, taagidim.co.il); also in Colgate-Palmolive's own SEC 10-K subsidiary exhibit. Sold in Egypt (Jumia, Carrefour Egypt, Noon Egypt). Checked 02/12/2026."
  },
  {
    "brand": "Palmolive",
    "company": "Colgate-Palmolive (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/514850486",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Colgate Palmolive Israel Ltd, company no. 514850486 (israel.com, taagidim.co.il); also in Colgate-Palmolive's own SEC 10-K subsidiary exhibit. Sold in Egypt (Jumia, Carrefour Egypt, Noon Egypt). Checked 02/12/2026."
  },
  {
    "brand": "Cheetos crunchy",
    "company": "PepsiCo (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b4%d9%8a%d8%aa%d9%88%d8%b3-cheetos/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Close Up",
    "company": "Unilever (Closeup, Unilever Mashreq in Egypt) (UK)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "7UP, Pepsi",
    "company": "PepsiCo (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d9%81%d9%86-%d8%a2%d8%a8-7up/",
    "checkedAt": "2026-12-01",
    "note": "PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies."
  },
  {
    "brand": "Anastasia Beverly Hills",
    "company": "Anastasia Beverly Hills, Inc. (private) (US)",
    "tier": "us-parent-rule",
    "source": "https://www.happi.com/top-company-profile/anastasia-beverly-hills/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "cadbyry",
    "company": "Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Daim",
    "company": "Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Twinkies",
    "company": "Edita Food Industries S.A.E. (Egypt, regional trademark owner)",
    "tier": "egypt-local-verified",
    "source": "https://edita.com.eg/edita-expands-ownership-of-hohos-twinkies-tiger-tail-brands-across-africa/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Coco pops",
    "company": "Mars (acquired Kellanova/Kellogg's Dec 2025) (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b1%d9%86%d8%ac%d9%84%d8%b2-pringles/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Abu Auf - Coffe & chocolate",
    "company": "Agthia Group (ADQ), about 80% of Auf Group; Auf family founders remain shareholders (UAE / Egypt)",
    "tier": "not-boycotted-verified",
    "source": "https://www.agthia.com/en/media-hub/agthia-group-consolidates-additional-10-stake-egyptian-healthy-snacks-and-coffee-company-abu-auf-group",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Abu Auf Instant Coffee Gold",
    "company": "Agthia Group (ADQ), about 80% of Auf Group; Auf family founders remain shareholders (UAE / Egypt)",
    "tier": "not-boycotted-verified",
    "source": "https://www.agthia.com/en/media-hub/agthia-group-consolidates-additional-10-stake-egyptian-healthy-snacks-and-coffee-company-abu-auf-group",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Crystal",
    "company": "Arma Group, subsidiary of Hayel Saeed Anam (HSA) Group (Yemen (operating in Egypt))",
    "tier": "not-boycotted-verified",
    "source": "https://www.armagroupeg.com/our_brands/crystal/",
    "checkedAt": "2026-12-01",
    "note": "Crystal is ARMA Group's oils and ghee brand. HSA Group's Egypt operations include ARMA (https://www.hsaglobal.com/our-world/our-regions/hsa-egypt ). Yemeni-Saudi family group, no American or Israeli parent found."
  },
  {
    "brand": "Bake rollz",
    "company": "Edita Food Industries, controlled by Quantum Investment B.V. (Dutch holding of the Berzi family) about 49%; Egyptian-based",
    "tier": "not-boycotted-verified",
    "source": "https://disclosures.ifc.org/project-detail/SII/52787/edita-iraq",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Bake Rolz",
    "company": "Edita Food Industries, controlled by Quantum Investment B.V. (Dutch holding of the Berzi family) about 49%; Egyptian-based",
    "tier": "not-boycotted-verified",
    "source": "https://disclosures.ifc.org/project-detail/SII/52787/edita-iraq",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "American Garden",
    "company": "GEMCO Ltd (per Zawya) / US-based brand (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%85%d9%8a%d8%b1%d9%8a%d9%83%d8%a7%d9%86-%d8%ac%d8%a7%d8%b1%d8%af%d9%86-american-garden/",
    "checkedAt": "2026-12-01",
    "note": "Owner is American (GEMCO, https://www.globalxport.com/company/ ; US site https://www.americangarden.us/contact-us ). Most production is in the UAE and Lebanon, so the products are made in the Gulf even though the owner is American."
  },
  {
    "brand": "Maltesers",
    "company": "Mars, Incorporated (United States)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a2%d9%8a%d8%b3-%d9%83%d8%b1%d9%8a%d9%85-%d9%85%d8%a7%d9%84%d8%aa%d9%8a%d8%b2%d8%b1-maltesers-ice-cream/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Jolly Rancher",
    "company": "The Hershey Company (United States)",
    "tier": "us-parent-rule",
    "source": "https://investors.thehersheycompany.com/content/hersheyland/en-us/home/our-brands/jolly-rancher.html",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Hefty",
    "company": "Reynolds Consumer Products (United States)",
    "tier": "us-parent-rule",
    "source": "https://www.hefty.com/about-hefty",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Lenor",
    "company": "Procter & Gamble (United States)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel since 2001"
  },
  {
    "brand": "LU",
    "company": "Mondelēz International (United States)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "LOL Surprise",
    "company": "MGA Entertainment (United States)",
    "tier": "us-parent-rule",
    "source": "https://www.mgae.com/modern-slavery-act-statement/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Kroger",
    "company": "The Kroger Co. (United States)",
    "tier": "us-parent-rule",
    "source": "https://www.thekrogerco.com/about/our-business/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Mega - Nestle",
    "company": "Nestlé (Switzerland)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/آيس-كريم-ميجا-نستله-nestle-mega-ice-cream/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Froneri",
    "company": "Froneri (JV of Nestlé and PAI Partners) (UK/Switzerland)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/آيس-كريم-outshine-ice-cream/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "London Dairy",
    "company": "IFFCO (UAE)",
    "tier": "not-boycotted-verified",
    "source": "https://iffco.com/brands/london-dairy/",
    "checkedAt": "2026-12-02",
    "note": "London Dairy ice cream is a brand of IFFCO, based in the UAE. Second source: https://www.bloomberg.com/news/articles/2025-10-03/london-diary-owner-iffco-taps-rothschild-for-2-billion-debt-rejig"
  },
  {
    "brand": "Mcvitiee",
    "company": "pladis (Yıldız Holding) (Turkey)",
    "tier": "brand-identity",
    "source": "https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%af%d8%a7%d9%8a%d8%ac%d8%b3%d8%aa%d9%81-digestive-biscuit/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Godiva",
    "company": "Yıldız Holding via pladis (Turkey)",
    "tier": "brand-identity",
    "source": "https://www.foodprocessing.com/workforce/people-on-the-move/news/55017401/godiva-integrated-into-pladis-names-steve-lesnard-ceo",
    "checkedAt": "2026-12-01",
    "note": "No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak."
  },
  {
    "brand": "Ganna",
    "company": "Savola Group (Saudi joint stock company) (Saudi Arabia)",
    "tier": "not-boycotted-verified",
    "source": "https://www.savola.com/en/investments/food-investments/savola-foods/ganna",
    "checkedAt": "2026-11-30",
    "note": "Second source: GS1 registrant for Ganna ghee is SAVOLA EGYPT CO (https://www.buycott.com/upc/6223000263020 )."
  },
  {
    "brand": "Masreya",
    "company": "Juhayna Food Industries (Pharon Investment 50.1%, RIMCO 10.9%, Baladna 16.3%, free float 22.7%; Masreya plant acquired 2005) (Egypt)",
    "tier": "not-boycotted-verified",
    "source": "https://www.juhayna.com/ownership-profile/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Jaouda",
    "company": "COPAG (Coopérative Agricole de Taroudant, farmer cooperative) (Morocco)",
    "tier": "not-boycotted-verified",
    "source": "https://madeometer.com/b/69753bf90b663a28bd41e824/Jaouda",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Haday",
    "company": "Foshan Haitian Flavouring & Food Co. (China)",
    "tier": "not-boycotted-verified",
    "source": "https://www.haday.com/en/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "konti",
    "company": "KONTI Group (owner Borys Kolesnikov) (Ukraine)",
    "tier": "not-boycotted-verified",
    "source": "https://en.wikipedia.org/wiki/Konti_Group",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Migros",
    "company": "Federation of Migros Cooperatives (CH)",
    "tier": "not-boycotted-verified",
    "source": "https://corporate.migros.ch/en/about-us",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Milky Way",
    "company": "Mars, Incorporated (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d8%b1%d8%b3-mars/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Mondelez group",
    "company": "Mondelez International (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%88%d8%b1%d9%8a%d9%88-oreo/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Monini",
    "company": "Monini S.p.A. (family-owned) (IT)",
    "tier": "not-boycotted-verified",
    "source": "https://www.monini.com/wp-content/uploads/2025/06/Monini_Brochure-2021_ENG_es_low.pdf",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Morrisons",
    "company": "Clayton, Dubilier & Rice (CD&R) (US (owner) / UK)",
    "tier": "us-parent-rule",
    "source": "https://en.wikipedia.org/wiki/Morrisons",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Mountain dew",
    "company": "PepsiCo, Inc. (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d9%88%d9%86%d8%aa%d9%86-%d8%af%d9%8a%d9%88-mountain-dew/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nesstle",
    "company": "Nestlé S.A. (Nestlé Breakfast Cereals via Cereal Partners Worldwide JV with General Mills) (CH)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Nestle fitness",
    "company": "Nestlé S.A. (Nestlé Breakfast Cereals via Cereal Partners Worldwide JV with General Mills) (CH)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Ogx beauty pure and simple",
    "company": "Kenvue (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/neutrogena-%d9%86%d9%8a%d8%aa%d8%b1%d9%88%da%86%d9%8a%d9%86%d8%a7/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Palette",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-006: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES."
  },
  {
    "brand": "Palmer's",
    "company": "E.T. Browne Drug Co. (US)",
    "tier": "us-parent-rule",
    "source": "https://palmers.com/pages/our-story",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "PepsiCo Inc.",
    "company": "PepsiCo, Inc. (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%a8%d8%b3%d9%8a-pepsi/",
    "checkedAt": "2026-12-01",
    "note": "PepsiCo-Strauss control moved to Strauss Oct 2026 (intellinews); SEC 10-K exhibit 21 still lists a PepsiCo-Strauss entity. US-company rule still applies."
  },
  {
    "brand": "Perdue",
    "company": "Perdue Farms (family-owned) (US)",
    "tier": "us-parent-rule",
    "source": "https://corporate.perduefarms.com/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Pharco",
    "company": "Pharco Corporation (Egyptian, founded by Dr. Hassan Helmy) (EG)",
    "tier": "not-boycotted-verified",
    "source": "https://pharco.com/en/history",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "POWER ADE",
    "company": "The Coca-Cola Company (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d9%88%d9%83%d8%a7%d9%83%d9%88%d9%84%d8%a7-coca-cola/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Prego",
    "company": "Campbell's (US)",
    "tier": "us-parent-rule",
    "source": "https://brandtree.org/brand/prego",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Puritan's Pride",
    "company": "Puritan's Pride (Holbrook NY; listed under Nestlé Health Science) (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%8a%d8%a7%d9%87-%d9%86%d8%b3%d8%aa%d9%84%d8%a9-nestle-water/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Quaker",
    "company": "PepsiCo, Inc. (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%81%d8%a7%d9%86-%d9%83%d9%88%d9%8a%d9%83%d8%b1-quaker-oats/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Rodolfi",
    "company": "Rodolfi Mansueto S.p.A. (completely family-owned) (IT)",
    "tier": "not-boycotted-verified",
    "source": "https://tomatonews.com/interview-aldo-rodolfi/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Sante",
    "company": "Sante, Kowalski family company (PL)",
    "tier": "not-boycotted-verified",
    "source": "https://www.sante.com.pl/about-sante/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Schwarzkopf",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-007: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES."
  },
  {
    "brand": "Sensodyne",
    "company": "Haleon plc (UK)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.haleon.com/who-we-are/where-we-operate",
    "checkedAt": "2026-12-01",
    "note": "Haleon Israel office, Petach Tikva (haleon.com)"
  },
  {
    "brand": "Simple Truth",
    "company": "The Kroger Co. (US)",
    "tier": "us-parent-rule",
    "source": "https://www.thekrogerco.com/about/our-business/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Skittles",
    "company": "Mars, Incorporated (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d9%83%d9%8a%d8%aa%d9%84%d8%b2-skittles/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Staedtler",
    "company": "STAEDTLER Foundation (holds all shares) (DE)",
    "tier": "not-boycotted-verified",
    "source": "https://www.staedtler.com/intl/en/discover/staedtler-company-facts-and-figures/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Strepsils",
    "company": "Reckitt (UK/NL) (UK)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.vezeeta.com/en-eg/pharmacy/strepsils-cool-16-lozenges"
  },
  {
    "brand": "Sunquick",
    "company": "CO-RO A/S (Danish-owned) (DK)",
    "tier": "not-boycotted-verified",
    "source": "https://www.co-ro.com/our-company/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Veet Pure",
    "company": "Reckitt (UK/NL) (UK)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d9%8a%d8%aa%d9%88%d9%84-dettol/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Vitafusion",
    "company": "Church & Dwight, sold to Piping Rock Health Products (both US) (US)",
    "tier": "us-parent-rule",
    "source": "https://www.businesswire.com/news/home/20251209447986/en/Church-Dwight-to-Sell-VitaFusion-and-Lil-Critters-Brands",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "WAITROSE",
    "company": "John Lewis Partnership (employee-owned) (UK)",
    "tier": "not-boycotted-verified",
    "source": "https://en.wikipedia.org/wiki/Waitrose",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Westland Kaasexport B.V.",
    "company": "Westland Holding BV (100% family-owned) (NL)",
    "tier": "not-boycotted-verified",
    "source": "https://westlandkaas.nl/en/about-us/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "White Castle",
    "company": "White Castle System, Inc. (US)",
    "tier": "us-parent-rule",
    "source": "https://en.wikipedia.org/wiki/White_Castle_(restaurant)",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Wilkinson",
    "company": "Edgewell Personal Care (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/carefree-%d9%83%d9%8a%d8%b1%d9%81%d8%b1%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Wilkinson Razors",
    "company": "Edgewell Personal Care (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/carefree-%d9%83%d9%8a%d8%b1%d9%81%d8%b1%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Wilkinson Sword",
    "company": "Edgewell Personal Care (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/carefree-%d9%83%d9%8a%d8%b1%d9%81%d8%b1%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Wonderful",
    "company": "The Wonderful Company (US)",
    "tier": "us-parent-rule",
    "source": "https://www.wonderful.com/press/Wonderful-Fortune-Best-Place-To-Work/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Wrigley",
    "company": "Mars, Incorporated (Wrigley) (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/extra-%d8%a7%d9%83%d8%b3%d8%aa%d8%b1%d8%a7/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Fayroz",
    "company": "Al Ahram Beverages (Heineken group; albadeel cites Pepsi Egypt) (Egypt/Netherlands)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d9%8a%d8%b1%d9%88%d8%b2-fayrouz/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Temmy's",
    "company": "Mass Food SAE, Kellanova, now Mars (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d8%b1%d8%b3-mars/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Temmy",
    "company": "Mass Food SAE, Kellanova, now Mars (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%a7%d8%b1%d8%b3-mars/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Tic Tac",
    "company": "Ferrero Group (Italy). Ownership: ferrero.com/us/en/our-brands/tic-tac",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Power Crunch",
    "company": "Ferrero Group (Italy), acquired Jan 2025. Ownership: ferrero.com news",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Birell",
    "company": "Al Ahram Beverages Company (Heineken Group, Netherlands)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%b1%d9%8a%d9%84-birell/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Evian",
    "company": "Danone (France)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a5%d9%8a%d9%81%d9%8a%d8%a7%d9%86-evian/",
    "checkedAt": "2026-12-01",
    "note": "Evian is a Danone brand. Danone's own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026."
  },
  {
    "brand": "Kiri",
    "company": "Groupe Bel (France), Bel Egypt (own 10th of Ramadan plant)",
    "tier": "not-boycotted-verified",
    "source": "https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/",
    "checkedAt": "2026-12-03",
    "note": "BX63-001: Upgrades the 2026-12-01 albadeel-boycott-list row. Bel's own press release (January 2026) documents Bel Egypt's 10th of Ramadan plant producing Kiri; Bel's international-presence page lists no Israeli entity and none was found (Israeli \"Bel\" hits are Bel Fuse, electronics, unrelated). French parent, NO."
  },
  {
    "brand": "Maybelline",
    "company": "L'Oréal (France)",
    "source": "https://www.loreal.com/en/israel/",
    "tier": "israeli-registered-subsidiary",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Cerave",
    "company": "L'Oréal (France)",
    "source": "https://www.loreal.com/en/israel/",
    "tier": "israeli-registered-subsidiary",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Garnier",
    "company": "L'Oréal (France)",
    "source": "https://www.loreal.com/en/israel/",
    "tier": "israeli-registered-subsidiary",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Danone Oikos",
    "company": "Danone (France)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d8%a7%d9%86%d9%88%d9%86-danone/",
    "checkedAt": "2026-12-01",
    "note": "Oikos is a Danone brand. Danone's own list of subsidiaries and equity holdings as of 31 Dec 2025 (https://www.danone.com/content/dam/corp/global/danonecom/investors/listofsubsidiaries2025.pdf ) shows one Israeli entry: Strauss Health Ltd at 20.00%, an equity holding, not a Danone-owned subsidiary. Ruled boycotted by the owner on 1 Dec 2026."
  },
  {
    "brand": "La Vache qui rit",
    "company": "Groupe Bel (France), Bel Egypt (own 10th of Ramadan plant)",
    "tier": "not-boycotted-verified",
    "source": "https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/",
    "checkedAt": "2026-12-03",
    "note": "BX63-002: Upgrades the 2026-12-01 albadeel-boycott-list row. Same Bel basis as Kiri (BX63-001): the press release names The Laughing Cow among the six brands produced at 10th of Ramadan; no Israeli subsidiary found. French parent, NO."
  },
  {
    "brand": "Bel",
    "company": "Groupe Bel SA (France, family-owned)",
    "tier": "not-boycotted-verified",
    "source": "https://www.groupe-bel.com/en/newsroom/press-releases/bel-reinforces-its-industrial-position-in-egypt/",
    "checkedAt": "2026-12-03",
    "note": "BX64-001: Upgrades the 2026-12-01 albadeel-boycott-list row. The list's stated basis on its Kiri page is French nationality (\"French products; France is among the biggest supporters of the Zionist entity\"), not Israeli operations, a subsidiary, or a stake by Bel. Bel's own disclosures (international-presence page: 51 subsidiaries incl. Egypt production and distribution entities, no Israeli entity; January 2026 Egypt press release) and a wider search found no Israeli subsidiary or boycotted-company stake (Israeli \"Bel\" hits are Bel Fuse, electronics, unrelated). French nationality alone does not flip a company under the standing rules. Corroborating inconsistency: the same page recommends Greenland as an Egyptian alternative, and Greenland is 100% Lactalis (French) since 2019. NO."
  },
  {
    "brand": "Molto",
    "prefixes": ["622301517"],
    "company": "Edita Food Industries S.A.E. (Egypt, listed on EGX)",
    "tier": "egypt-local-verified",
    "source": "https://edita.com.eg/our-brands/molto/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Cocoa Lovers",
    "company": "BiscoMisr, HSA Group (ARMA Group Egypt)",
    "tier": "not-boycotted-verified",
    "source": "https://www.armagroupeg.com/bisco-misr-products/cocoa-lovers/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Datto",
    "company": "BiscoMisr, HSA Group (ARMA Group Egypt)",
    "tier": "not-boycotted-verified",
    "source": "https://www.armagroupeg.com/bisco-masr/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "HoHos",
    "company": "Edita Food Industries S.A.E. (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://edita.com.eg/our-brands/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "Tiger Tail",
    "company": "Edita Food Industries S.A.E. (Egypt, regional trademark owner)",
    "tier": "egypt-local-verified",
    "source": "https://edita.com.eg/edita-expands-ownership-of-hohos-twinkies-tiger-tail-brands-across-africa/",
    "checkedAt": "2026-11-30"
  },
  {
    "brand": "تروبيكانا Tropicana",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b1%d9%88%d8%a8%d9%8a%d9%83%d8%a7%d9%86%d8%a7-tropicana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "توبليرون Toblerone",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%88%d8%a8%d9%84%d9%8a%d8%b1%d9%88%d9%86-toblerone/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "مورو Moro",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d9%88%d8%b1%d9%88-moro/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "فلوتس Flutes",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d9%84%d9%88%d8%aa%d8%b3-flutes/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "كرانشي",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d8%b1%d8%a7%d9%86%d8%b4%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "بونكس Bonux",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513109249",
    "checkedAt": "2026-12-02",
    "note": "Registered Israeli subsidiary: Procter & Gamble Israel M.D.O. Ltd, company no. 513109249 (israel.com, checkid.co.il). Brand listed on P&G Egypt's official brands page (en-eg.pg.com/brands-and-products). Checked 02/12/2026."
  },
  {
    "brand": "اكسترا X.TRA",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/our-businesses/xtra-49516",
    "checkedAt": "2026-12-03",
    "note": "BX65-005: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Henkel's own X-tra brand page plus Egyptian retail presence; boycotted parent flips the brand. YES."
  },
  {
    "brand": "جونسون Johnson",
    "company": "Kenvue / Johnson & Johnson",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-01",
    "note": "Kenvue Israel site"
  },
  {
    "brand": "لوكس Lux",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b5%d8%a7%d8%a8%d9%88%d9%86-%d9%84%d9%88%d9%83%d8%b3-lux/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "إلسيڤ ELSEVE",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "الفيف ELVIVE",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "فير أند لفلي Fair & Lovely",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "فا Fa",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-004: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Boycotted parent flips the brand. YES."
  },
  {
    "brand": "نانا nana",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%86%d8%a7%d9%86%d8%a7-nana/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "ستينج Sting",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b3%d8%aa%d9%8a%d9%86%d8%ac-sting/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "فيوري Fury",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d9%8a%d9%88%d8%b1%d9%8a-fury/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "أهلاوي",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%a3%d9%87%d9%84%d8%a7%d9%88%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "سوبر ماري Marie Super",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%b3%d9%88%d8%a8%d8%b1-%d9%85%d8%a7%d8%b1%d9%8a-marie-super/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "باريلا barilla",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%a7%d8%b1%d9%8a%d9%84%d8%a7-barilla/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "ليجوري Liguori",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%84%d9%8a%d8%ac%d9%88%d8%b1%d9%8a-liguori/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "لورباك lurpak",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%84%d9%88%d8%b1%d8%a8%d8%a7%d9%83-lurpak/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "جف Jif",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "سيف Cif",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "rani راني",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/rani-%d8%b1%d8%a7%d9%86%d9%8a/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "فيمتو Vimto",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d9%8a%d9%85%d8%aa%d9%88-vimto/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "vichy فيتشي",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "شاني shani",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d8%a7%d9%86%d9%8a-shani/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "تسالي Tasali",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d8%b3%d8%a7%d9%84%d9%8a-tasali/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Speed Stick سبيد ستيك",
    "company": "Colgate-Palmolive",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.sec.gov/Archives/edgar/data/21665/000002166525000008/exhibit2112312024.htm",
    "checkedAt": "2026-12-01",
    "note": "Colgate-Palmolive Israel Ltd listed in 10-K subsidiaries"
  },
  {
    "brand": "أروى arwa",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d8%b1%d9%88%d9%89-arwa/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Stayfree ستاي فري",
    "company": "Edgewell (US) / Kenvue ex-US",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il/carefree",
    "checkedAt": "2026-12-01",
    "note": "Ex-US Carefree is sold by Kenvue Israel; Egypt owner unconfirmed, boycotted either way"
  },
  {
    "brand": "كاليفورنيا جاردن California Garden",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d8%a7%d9%84%d9%8a%d9%81%d9%88%d8%b1%d9%86%d9%8a%d8%a7-%d8%ac%d8%a7%d8%b1%d8%af%d9%86-california-garden/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "sport cola سبورت كولا",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/sport-cola-%d8%b3%d8%a8%d9%88%d8%b1%d8%aa-%d9%83%d9%88%d9%84%d8%a7/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "كراش Crush",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%83%d8%b1%d8%a7%d8%b4-crush/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Barbican باربيكان",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/barbican-%d8%a8%d8%a7%d8%b1%d8%a8%d9%8a%d9%83%d8%a7%d9%86/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "أمستل Amstel",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a3%d9%85%d8%b3%d8%aa%d9%84-amstel/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Tropicana Frutz تروبيكانا فروتز",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/tropicana-frutz-%d8%aa%d8%b1%d9%88%d8%a8%d9%8a%d9%83%d8%a7%d9%86%d8%a7-%d9%81%d8%b1%d9%88%d8%aa%d8%b2/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Victoria’s Secret فيكتوريا سيكريت",
    "company": "Victoria's Secret & Co (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/victorias-secret-%d9%81%d9%8a%d9%83%d8%aa%d9%88%d8%b1%d9%8a%d8%a7-%d8%b3%d9%8a%d9%83%d8%b1%d9%8a%d8%aa/",
    "checkedAt": "2026-12-01",
    "note": "US company; no Israeli subsidiary checked"
  },
  {
    "brand": "Bath & Body Works باث اند بادي ووركس",
    "company": "Bath & Body Works Inc (US)",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/bath-body-works-%d8%a8%d8%a7%d8%ab-%d8%a7%d9%86%d8%af-%d8%a8%d8%a7%d8%af%d9%8a-%d9%88%d9%88%d8%b1%d9%83%d8%b3/",
    "checkedAt": "2026-12-01",
    "note": "US company; no Israeli subsidiary checked"
  },
  {
    "brand": "NYX نيكس",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "kerastase Paris كريستاس باريس",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Giorgio Armani چورچيو أرماني",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "lancome paris لانكوم باريس",
    "company": "L'Oreal",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.loreal.com/en/israel/",
    "checkedAt": "2026-12-01",
    "note": "L'Oreal Israel (loreal.com)"
  },
  {
    "brand": "Raffaello رافايلو",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/raffaello-%d8%b1%d8%a7%d9%81%d8%a7%d9%8a%d9%84%d9%88/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Thorntons ثورنتون",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/thorntons-%d8%ab%d9%88%d8%b1%d9%86%d8%aa%d9%88%d9%86/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "كيندر Kinder Chocolate",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d9%83%d9%8a%d9%86%d8%af%d8%b1-kinder-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "سبارتن للصناعات الحديثة Spartan sml",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d8%b1%d9%83%d8%a9-%d8%b3%d8%a8%d8%a7%d8%b1%d8%aa%d9%86-%d9%84%d9%84%d8%b5%d9%86%d8%a7%d8%b9%d8%a7%d8%aa-%d8%a7%d9%84%d8%ad%d8%af%d9%8a%d8%ab%d8%a9-spartan-sml/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "تودي Today Chocolate",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%88%d9%83%d9%88%d9%84%d8%a7%d8%aa%d8%a9-%d8%aa%d9%88%d8%af%d9%8a-today-chocolate/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "هاي جين HiGeen",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%87%d8%a7%d9%8a-%d8%ac%d9%8a%d9%86-higeen/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "دايجستف Digestive biscuit",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d8%b3%d9%83%d9%88%d9%8a%d8%aa-%d8%af%d8%a7%d9%8a%d8%ac%d8%b3%d8%aa%d9%81-digestive-biscuit/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "تيفاني بريك Tiffany Break",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%8a%d9%81%d8%a7%d9%86%d9%8a-%d8%a8%d8%b1%d9%8a%d9%83-tiffany-break/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "بيج كولا Big Cola",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%a8%d9%8a%d8%ac-%d9%83%d9%88%d9%84%d8%a7-big-cola/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "شيبسي فوكس FOX",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%b4%d9%8a%d8%a8%d8%b3%d9%8a-%d9%81%d9%88%d9%83%d8%b3-fox/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "الطاقة فولت Volt",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%85%d8%b4%d8%b1%d9%88%d8%a8-%d8%a7%d9%84%d8%b7%d8%a7%d9%82%d8%a9-%d9%81%d9%88%d9%84%d8%aa-volt/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "تيم Teem",
    "company": "",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%aa%d9%8a%d9%85-teem/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "تريسيمي Tresemme",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01",
    "note": "Unilever Israel is a subsidiary of Unilever (Wikipedia)"
  },
  {
    "brand": "Hayat",
    "company": "Hayat Water — Mansour Manufacturing & Distribution Group / الحياة للتصنيع والتنمية (مصر)",
    "tier": "not-boycotted-verified",
    "source": "https://mmd.mansourgroup.com/manufacturing/hayat-water/",
    "checkedAt": "2026-12-03",
    "note": "BX56-006: Mansour Group's own page confirms Hayat water, founded by the group in 2000 (Siwa spring). Egyptian Mansour Group. Distinct from Hayat Kimya (Turkey)."
  },
  {
    "brand": "كريم نيفيا Nivea cream",
    "company": "Beiersdorf",
    "tier": "israeli-registered-subsidiary",
    "source": "https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html",
    "checkedAt": "2026-12-01",
    "note": "Beiersdorf annual report 2025 names Alpa-BDF Ltd (Israeli JV) as a consolidated subsidiary with non-controlling interests. 60% stake per openintel.uk; the exact % is not stated in the excerpt I read."
  },
  {
    "brand": "Neutrogena نيتروچينا",
    "company": "Kenvue",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-01",
    "note": "Kenvue Israel site"
  },
  {
    "brand": "Clean & Clear كلين اند كلير",
    "company": "Kenvue",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.kenvuebrands.com/il",
    "checkedAt": "2026-12-01",
    "note": "Kenvue Israel site"
  },
  {
    "brand": "Carefree كيرفري",
    "company": "Edgewell (US) / Kenvue ex-US",
    "tier": "us-parent-rule",
    "source": "https://www.kenvuebrands.com/il/carefree",
    "checkedAt": "2026-12-01",
    "note": "Ex-US Carefree is sold by Kenvue Israel; Egypt owner unconfirmed, boycotted either way"
  },
  {
    "brand": "Kotex كوتكس",
    "company": "Kimberly-Clark",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.sec.gov/Archives/edgar/data/55785/000005578525000013/kmb10k2024exhibit21.htm",
    "checkedAt": "2026-12-01",
    "note": "Kimberly-Clark Israel Ltd listed in 10-K subsidiaries"
  },
  {
    "brand": "Windex",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-01",
    "note": "S.C. Johnson Israel Ltd, Kiryat Ono, registered 2005 [sale in Egypt unverified]"
  },
  {
    "brand": "Glade",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-03",
    "note": "Registered Israeli subsidiary: S.C. Johnson Israel Ltd, company no. 513650507 (israel.com, checkid.co.il). Sold in Egypt (Jumia Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Pledge",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-03",
    "note": "Registered Israeli subsidiary: S.C. Johnson Israel Ltd, company no. 513650507 (israel.com, checkid.co.il). Sold in Egypt (Jumia Egypt). Checked 03/12/2026."
  },
  {
    "brand": "Scrubbing Bubbles",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-01",
    "note": "S.C. Johnson Israel Ltd, Kiryat Ono, registered 2005 [sale in Egypt unverified]"
  },
  {
    "brand": "Ziploc",
    "company": "SC Johnson & Son (US)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.israel.com/companies/513650507",
    "checkedAt": "2026-12-01",
    "note": "S.C. Johnson Israel Ltd, Kiryat Ono, registered 2005 [sale in Egypt unverified]"
  },
  {
    "brand": "Veet",
    "company": "Reckitt",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-01",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon [sale in Egypt unverified]"
  },
  {
    "brand": "Flash",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "Flash owner in Egypt not stated on the retail page I read"
  },
  {
    "brand": "Mr Proper",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "P&G Israel since 2001"
  },
  {
    "brand": "Ace",
    "company": "Procter & Gamble",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.pgcareers.com/global/en/locations/israel",
    "checkedAt": "2026-12-01",
    "note": "Ace is a P&G brand in some markets; confirm Egypt SKU before showing"
  },
  {
    "brand": "Domestos",
    "company": "Unilever",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Lysol",
    "company": "Reckitt",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-01"
  },
  {
    "brand": "Air Wick",
    "company": "Reckitt",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.elghazawy.com/en/product/168935/Air-Wick-Air-Freshener-Freshmatic-Gadget-and-Paradise-Retreat-250ml"
  },
  {
    "brand": "Yopolis",
    "company": "Yopolis (GREKO)",
    "tier": "brand-identity",
    "source": "https://yopolis.co/pages/about",
    "checkedAt": "2026-11-26",
    "identityNoteAr": "موقع العلامة يصفها بأنها علامة ألبان مصرية من إنشاء GREKO.",
    "identityNoteEn": "The brand site describes Yopolis as an Egyptian dairy brand created by GREKO."
  },
  {
    "brand": "Chipita",
    "company": "Mondelez International (US)",
    "tier": "us-parent-rule",
    "source": "https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/",
    "checkedAt": "2026-12-01",
    "note": "Mondelez (US) completed the Chipita acquisition 3 Jan 2022; Israeli presence is a Mondelez Europe Services Israel branch (Mondelez privacy entities PDF); Mondelez International Israel Ltd is wilfully dissolved, so branch only."
  },
  {
    "brand": "7Days",
    "company": "Mondelez International (US)",
    "tier": "us-parent-rule",
    "source": "https://ir.mondelezinternational.com/news-releases/news-release-details/mondelez-international-completes-acquisition-chipita-global-sa/",
    "checkedAt": "2026-12-01",
    "note": "Mondelez (US) completed the Chipita acquisition 3 Jan 2022; Israeli presence is a Mondelez Europe Services Israel branch (Mondelez privacy entities PDF); Mondelez International Israel Ltd is wilfully dissolved, so branch only. 7Days is a Chipita brand."
  },
  {
    "brand": "Cheez-It",
    "company": "Mars (US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova",
    "checkedAt": "2026-12-01",
    "note": "Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note."
  },
  {
    "brand": "Special K",
    "company": "Mars (US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova",
    "checkedAt": "2026-12-01",
    "note": "Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note."
  },
  {
    "brand": "Pop-Tarts",
    "company": "Mars (US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/news-and-stories/press-releases-statements/mars-completes-acquisition-of-kellanova",
    "checkedAt": "2026-12-01",
    "note": "Kellanova brand; Mars (US) completed the Kellanova acquisition 11 Dec 2025; Mars Wrigley Israel Ltd, Ra'anana, active, incorporated 1997. Replaces any earlier Kellanova owner note."
  },
  {
    "brand": "Jacob's",
    "company": "pladis / Yildiz Holding (Turkey)",
    "tier": "brand-identity",
    "source": "https://www.pladisglobal.com/about-us",
    "checkedAt": "2026-12-01",
    "note": "No Israeli subsidiary or US owner found on pladis pages; absence of evidence, basis weak."
  },
  {
    "brand": "Kleenex",
    "company": "Kimberly-Clark (US); brand licensed to the Arbex JV since Jul 2026",
    "tier": "us-parent-rule",
    "source": "https://www.investor.kimberly-clark.com/news-releases/news-release-details/introducing-arbex-new-global-leader-tissue-and-hygiene",
    "checkedAt": "2026-12-01",
    "note": "American brand owner. Note the structure: the operating business is now a Suzano-led JV, but the Kleenex trademark is still Kimberly-Clark's and only licensed to Arbex, so it stays a US brand."
  },
  {
    "brand": "Tupperware",
    "company": "Party Products LLC (US)",
    "tier": "us-parent-rule",
    "source": "https://www.prnewswire.com/news-releases/party-products-llc-completes-acquisition-of-global-rights-to-tupperware-brand-name-and-operations-in-core-geographies-302317822.html",
    "checkedAt": "2026-12-01",
    "note": "American brand owner. Caveat: sales in Egypt run through Uniro, a Fattal (Lebanon) direct-sales company, so the retail layer is Lebanese even though the brand is American."
  },
  {
    "brand": "Zeina",
    "company": "Zeina Group (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://zeinagroup.com/",
    "checkedAt": "2026-12-03",
    "note": "BX60-002: Egyptian tissue manufacturer; own site plus Tissue World Magazine operations interview. NO."
  },
  {
    "brand": "Sharp",
    "company": "Sharp Corporation (Japan) / Elaraby JV",
    "tier": "brand-identity",
    "source": "https://global.sharp/corporate/news/240725-a.html",
    "checkedAt": "2026-12-01",
    "note": "Japanese brand with Egyptian JV. Absence-of-evidence on Israel."
  },
  {
    "brand": "Fresh Electric",
    "company": "Fresh Electric for Home Appliances (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://sis.gov.eg/en/media-center/news/labor-minister-inspects-fresh-electric-production-lines-oversees-youth-training-agreement-signing/",
    "checkedAt": "2026-12-01",
    "note": "Egyptian."
  },
  {
    "brand": "DeFacto",
    "company": "DeFacto (Turkey)",
    "tier": "brand-identity",
    "source": "https://www.defacto.com.eg/en-eg/stores",
    "checkedAt": "2026-12-01",
    "note": "Turkish. Absence-of-evidence on Israel."
  },
  {
    "brand": "Spinneys",
    "company": "RMBV North Africa Fund III (private equity), reported buyer Nov 2025",
    "tier": "brand-identity",
    "source": "https://enterpriseam.com/egypt/2025/11/19/mid-market-investment-firm-rmbv-said-to-buy-spinneys-egypt-for-egp-2-5-bn/",
    "checkedAt": "2026-12-01",
    "note": "deal reported, not verified closed. Weak."
  },
  {
    "brand": "Enjoy",
    "company": "Nile Company for Food Industries; bought 2009 by Gozour (Citadel Capital, Egypt)",
    "tier": "brand-identity",
    "source": "https://www.meed.com/citadel-capital-subsidiary-buys-enjoy/",
    "checkedAt": "2026-12-01",
    "note": "Egyptian owners as of 2009;"
  },
  {
    "brand": "Rashidi El-Mizan",
    "company": "Gozour / Qalaa Holdings (Egypt)",
    "tier": "brand-identity",
    "source": "https://dailynewsegypt.com/2015/11/10/qalaa-seals-sale-and-purchase-of-rashidi-el-mizan/",
    "checkedAt": "2026-12-01",
    "note": "Egyptian owner as of 2015. Current owner not rechecked."
  },
  {
    "brand": "Lacnor",
    "company": "National Food Products Company (UAE)",
    "tier": "brand-identity",
    "source": "https://madegooddesigns.com/lacnor-brand-guidelines/",
    "checkedAt": "2026-12-01",
    "note": "Emirati. check before publishing. [sale in Egypt unverified]"
  },
  {
    "brand": "Durex",
    "company": "Reckitt Benckiser",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.reckitt.com/offices/israel/",
    "checkedAt": "2026-12-02",
    "note": "Reckitt Benckiser (Near East) Ltd, Hod Hasharon, active Israeli-registered company (israel.com/companies/512790908). Sold in Egypt: https://www.reckitt.com/brands/durex/"
  },
  {
    "brand": "Volt",
    "company": "AJE Group (Peru)",
    "tier": "not-boycotted-verified",
    "source": "https://www.ajegroup.com/en/marca/volt/",
    "checkedAt": "2026-12-02",
    "note": "Volt is an energy drink of AJE Group from Peru. No American or Israeli owner found. Second source: https://albadeel.org/%d9%85%d8%b4%d8%b1%d9%88%d8%a8-%d8%a7%d9%84%d8%b7%d8%a7%d9%82%d8%a9-%d9%81%d9%88%d9%84%d8%aa-volt/"
  },
  {
    "brand": "Tiffany",
    "company": "IFFCO (UAE)",
    "tier": "not-boycotted-verified",
    "source": "https://iffco.com/brands/tiffany/",
    "checkedAt": "2026-12-02",
    "note": "Tiffany biscuits are a brand of IFFCO, based in the UAE. Second source: https://www.bloomberg.com/news/articles/2025-10-03/london-diary-owner-iffco-taps-rothschild-for-2-billion-debt-rejig"
  },
  {
    "brand": "Fox",
    "company": "Fox for Food Industries (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://www.youm7.com/story/2020/5/11/36-%D9%85%D9%84%D9%8A%D9%88%D9%86-%D8%AC%D9%86%D9%8A%D9%87-%D8%AE%D8%B3%D8%A7%D8%A6%D8%B1-%D8%B4%D8%B1%D9%83%D8%A9-%D9%81%D9%88%D9%83%D8%B3-%D9%84%D9%84%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%A7%D9%84%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9-%D8%A8%D8%B3%D8%A8%D8%A8-%D8%AD%D8%B1%D9%8A%D9%82/4768561",
    "checkedAt": "2026-12-02",
    "note": "Fox is an Egyptian company owned by Egyptian businessman Kamal Hagag. Second source: https://albadeel.org/%d8%b4%d9%8a%d8%a8%d8%b3%d9%8a-%d9%81%d9%88%d9%83%d8%b3-fox/"
  },
  {
    "brand": "Aseel",
    "company": "IFFCO (UAE, Allana family group), IFFCO Egypt operations",
    "tier": "not-boycotted-verified",
    "source": "https://iffco.com/international-operations/egypt/",
    "checkedAt": "2026-12-03",
    "note": "BX58-002: IFFCO's own site documents its Egypt operations and its brand portfolio (Aseel ghee/oils among them, iffco.com/ar/brands/). UAE family-owned group, not American/Israeli, no Israeli operations found. (aseeleg.com is an unrelated honey brand.)"
  },
  {
    "brand": "Sunbula Pasta",
    "company": "El Sonbola for Trade / Ihab Mostafa Abdel Aaty & Partners (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.madeinegyptgate.com/factories/%D9%85%D9%83%D8%B1%D9%88%D9%86%D8%A9-%D8%A7%D9%84%D8%B3%D9%86%D8%A8%D9%84%D8%A9/",
    "checkedAt": "2026-12-03",
    "note": "BX58-003: Made in Egypt platform lists the Sunbula pasta factory; the Egyptian export portal (expoegypt.gov.eg) names the owning partnership. Egyptian-owned. Distinct from the Saudi Sunbulah Group — separate reference, not merged."
  },
  {
    "brand": "Dabur",
    "company": "Dabur India Ltd (Indian, Burman family)",
    "tier": "not-boycotted-verified",
    "source": "https://www.zawya.com/en/projects/industry/dabur-egypt-plans-to-open-first-phase-of-new-50000-sqm-factory-in-q1-2023-436159",
    "checkedAt": "2026-12-03",
    "note": "BX59-001: Indian FMCG with its own Egyptian factory (Zawya project report; Daily News Egypt 29/08/2016; Al Mal). Vatika is Dabur's hair-care brand. Not American/Israeli, no Israeli operations found."
  },
  {
    "brand": "Himalaya",
    "company": "Himalaya Wellness Company (Indian, privately held)",
    "tier": "not-boycotted-verified",
    "source": "https://himalayawellness.in/pages/our-story",
    "checkedAt": "2026-12-03",
    "note": "BX59-002: Indian herbal-care company (own story page); widely sold in Egypt (Noon Egypt, Chefaa pharmacy). Not American/Israeli, no Israeli operations found."
  },
  {
    "brand": "Sanita",
    "company": "Sanita for Consumer Products (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://sanita-egypt.com/ar/",
    "checkedAt": "2026-12-03",
    "note": "BX60-003: Own Egyptian site plus Made in Egypt platform factory listing. Egyptian-owned, NO."
  },
  {
    "brand": "St. Ives",
    "company": "Unilever (MEA) / Elida Beauty, Yellow Wood Partners (US, NA+EU since Jun 2024)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://en.wikipedia.org/wiki/Unilever_Israel",
    "checkedAt": "2026-12-03",
    "note": "BX60-004: YES under either ownership reading: the Egyptian market is served under Unilever (Unilever Israel subsidiary), and where St. Ives moved with Elida Beauty (NA/EU, sale completed June 2024 per unilever.com + yellowwoodpartners.com releases) the new owner is Yellow Wood Partners, a US firm (us-parent rule). Sold at Noon and Jumia Egypt."
  },
  {
    "brand": "Wadi Food",
    "company": "Wadi Food Industries (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.wadi-food.com/ar/about",
    "checkedAt": "2026-12-03",
    "note": "BX61-001: Egyptian olive-oil producer; own about and product pages (wadi-food.com/ar/products/olive-oil). Egyptian-owned, NO."
  },
  {
    "brand": "Isis Organic",
    "company": "Isis Company, SEKEM Group (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://sekem.com/en/economy/sekem-companies/",
    "checkedAt": "2026-12-03",
    "note": "BX61-002: SEKEM lists Isis among its companies (sekem.com economy page, Arabic company page too); isisorganic.com confirms the Egyptian organic brand. NO."
  },
  {
    "brand": "Covertina",
    "company": "Covertina Company (Egyptian, since 1963)",
    "tier": "egypt-local-verified",
    "source": "https://www.covertina.com/aboutus",
    "checkedAt": "2026-12-03",
    "note": "BX61-003: Egyptian chocolate maker since 1963; own about page plus Wikipedia (كوفر تينا) and Rosa El Youssef profile. NO."
  },
  {
    "brand": "Greenland",
    "company": "Greenland (100% Lactalis-Halawa since 2019; Groupe Lactalis, France)",
    "tier": "not-boycotted-verified",
    "source": "https://enterpriseam.com/egypt/2019/01/23/lactalis-halawa-acquires-100-of-egyptian-cheesemaker-greenland/",
    "checkedAt": "2026-12-03",
    "note": "BX61-004: Lactalis (French) owns Greenland outright (Enterprise + just-food, 2019). Lactalis has no Israeli subsidiary; its only Israel link found is kosher export shipments (import-grade, ruled not boycotted). NO."
  },
  {
    "brand": "Montana",
    "company": "Maamoun Group (Egyptian family group)",
    "tier": "egypt-local-verified",
    "source": "https://www.montanaeg.com/ar/about",
    "checkedAt": "2026-12-03",
    "note": "BX62-002: Montana frozen foods; own about page (family frozen-food maker since 1985) and the Maamoun Group brand page (maamoungrp.com/montana.html). Egyptian-owned, NO."
  },
  {
    "brand": "El Gawhara",
    "company": "El Gawhara for Food Industries (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.foodtodayeg.com/Section-163/%D8%B5%D9%86%D8%A7%D8%B9%D8%A7%D8%AA-%D8%BA%D8%B0%D8%A7%D8%A6%D9%8A%D8%A9/%D8%B9%D8%A7%D8%AF%D9%84-%D8%B3%D9%84%D8%A7%D9%85%D8%A9-%D8%AE%D9%84%D8%A7%D9%84-%D9%86%D8%AF%D9%88%D8%A9-food-today-%D8%A7%D9%84%D8%AC%D9%88%D9%87%D8%B1%D8%A9-%D8%AA%D9%86%D8%AA%D8%AC-6-%D8%A3%D8%B7%D9%86%D8%A7%D9%86-%D8%B4%D9%8A%D8%A8%D8%B3-%D9%81%D9%8A-%D8%A7%D9%84%D8%B3%D8%A7%D8%B9%D8%A9-20573",
    "checkedAt": "2026-12-03",
    "note": "BX62-003: Oils and snacks; Food Today coverage of El Gawhara chips production plus Egyptian export-portal company listing (expoegypt.gov.eg, http only). Egyptian-owned, NO."
  },
  {
    "brand": "Shaheen Coffee",
    "company": "Shaheen Coffee (Egyptian family, est. 1937)",
    "tier": "egypt-local-verified",
    "source": "https://shaheencoffee.com/ar/pages/about",
    "checkedAt": "2026-12-03",
    "note": "BX63-003: Egyptian coffee roaster/retailer; own about page (founded 1937, third-generation family) and branch pages. Egyptian-owned, NO."
  },
  {
    "brand": "Abdel Maboud",
    "company": "Abdelmaboud Elmalek Elsaleh Coffee (Egyptian)",
    "tier": "egypt-local-verified",
    "source": "https://www.abdelmaboud.com/",
    "checkedAt": "2026-12-03",
    "note": "BX63-004: Historic Cairo coffee brand (80+ years) with its own store (abdelmaboud.com; Al-Yemeni Cafe Abdelmaboud). Egyptian-owned, NO."
  },
  {
    "brand": "Gliss",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-008: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Gliss (Schwarzkopf) has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES."
  },
  {
    "brand": "Pattex",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-009: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Pattex has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES."
  },
  {
    "brand": "Loctite",
    "company": "Henkel AG & Co. KGaA (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://www.henkel.com/resource/blob/2129454/38f49d631ea746157f71ce0cc50c0bee/data/2025-information-on-shares.pdf",
    "checkedAt": "2026-12-03",
    "note": "BX65-010: Verdict unchanged (YES); evidence upgraded from albadeel's German-nationality rationale to official grade: Henkel's own 2025 information-on-shares lists Henkel Soad Ltd., Natanya, Israel, 100.00% — a wholly-owned registered Israeli subsidiary (verified against the PDF), plus the israel.com registry page (510494321). Loctite has Egyptian retail presence (amazon.eg listings); boycotted parent flips the brand. YES."
  },
  {
    "brand": "Labello",
    "company": "Beiersdorf AG (Germany)",
    "tier": "israeli-registered-subsidiary",
    "source": "https://reports.beiersdorf.com/annual-report/2025/consolidated-financial-statements/notes-to-the-consolidated-financial-statements/notes-to-the-balance-sheet/non-controlling-interests.html",
    "checkedAt": "2026-12-03",
    "note": "BX65-011: Beiersdorf brand sold in Egypt (amazon.eg listings); in Israel via the Alpa-BDF joint venture — Beiersdorf Annual Report 2025 note 25 names Alpa-BDF Ltd as a consolidated subsidiary with non-controlling interests, Beiersdorf's global-presence page lists Israel/Alpa-BDF Ltd (Herzliya), and JV partner Alpa's own page lists NIVEA and Labello as its JV brands. YES."
  }
]
