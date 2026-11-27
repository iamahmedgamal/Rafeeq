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
  }
}
export const BOYCOTT_BRAND_REFERENCE = [
  {
    "brand": "EVA",
    "company": "EVA Cosmetics (Egypt)",
    "tier": "egypt-local-verified",
    "source": "https://eva-cosmetics.com/",
    "checkedAt": "2026-11-26"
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
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d8%af%d9%8a%d8%aa%d9%88%d9%84-dettol/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Harpic",
    "company": "Reckitt (UK)",
    "tier": "not-boycotted-verified",
    "source": "https://www.reckitt.com/brands/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Vanish",
    "company": "Reckitt Benckiser",
    "tier": "albadeel-boycott-list",
    "source": "https://albadeel.org/%d9%81%d8%a7%d9%86%d9%8a%d8%b4-vanish/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Finish",
    "company": "Reckitt (UK)",
    "tier": "not-boycotted-verified",
    "source": "https://www.reckitt.com/brands/",
    "checkedAt": "2026-11-26"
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
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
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
    "checkedAt": "2026-11-27"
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
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Coca-Cola",
    "company": "The Coca-Cola Company",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-27"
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
    "tier": "egypt-boycott-americana",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Krispy Kreme",
    "company": "Americana (Egypt operator)",
    "tier": "egypt-boycott-americana",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Hardee's",
    "company": "Americana (Egypt operator)",
    "tier": "egypt-boycott-americana",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Chipsy",
    "company": "PepsiCo",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Pepsi",
    "company": "PepsiCo",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Starbucks",
    "company": "Starbucks",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Ariel",
    "company": "Procter & Gamble",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Tide",
    "company": "Procter & Gamble",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Omo",
    "company": "Unilever",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Sunlight",
    "company": "Unilever",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Adidas",
    "company": "Adidas",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Nike",
    "company": "Nike",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Zara",
    "company": "Inditex",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "H&M",
    "company": "H&M",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "PepsiCo",
    "company": "PepsiCo",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "La Roche-Posay",
    "company": "L'Oréal",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Johnson & Johnson",
    "company": "Johnson & Johnson",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Unilever",
    "company": "Unilever",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Cadbury",
    "company": "Mondelez",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Danone",
    "company": "Danone",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Netflix",
    "company": "Netflix",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Nescafe",
    "company": "Nestlé",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Schweppes",
    "company": "Schweppes",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "L'Oréal",
    "company": "L'Oréal",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Marlboro",
    "company": "Philip Morris International",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Glad",
    "company": "Glad",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Zest",
    "company": "Zest",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Head & Shoulders",
    "company": "Procter & Gamble",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "V7",
    "company": "Benefit (V7 / V Cola)",
    "tier": "egypt-local-verified",
    "source": "https://www.zawya.com/en/economy/north-africa/egypt-madbouly-inaugurates-factory-of-v7-owners-vitality-in-sadat-city-341519",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Spiro Spathis",
    "company": "MYMCO Spiro Spathis",
    "tier": "egypt-local-verified",
    "source": "https://www.cairo24.com/1893135",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Juhayna",
    "company": "Juhayna Food Industries",
    "tier": "egypt-local-verified",
    "source": "https://english.mubasher.info/markets/EGX/stocks/JUFO/profile/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Domty",
    "company": "Arabian Food Industries (Domty)",
    "tier": "egypt-local-verified",
    "source": "https://albadeel.org/%d8%af%d9%88%d9%85%d8%aa%d9%89-domty/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Almarai",
    "company": "Almarai Company",
    "tier": "not-boycotted-verified",
    "source": "https://albadeel.org/%d8%a7%d9%84%d9%85%d8%b1%d8%a7%d8%b9%d9%8a-almarai/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Obour Land",
    "company": "Obour Land for Food Industries",
    "tier": "egypt-local-verified",
    "source": "https://english.mubasher.info/markets/EGX/stocks/OLFI/profile/",
    "checkedAt": "2026-11-26"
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
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Faragalla",
    "company": "Faragalla Group",
    "tier": "egypt-local-verified",
    "source": "https://faragalla.com/ar/about-us/",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Rich Bake",
    "company": "Modern Bakeries (Rich Bake)",
    "tier": "egypt-local-verified",
    "source": "https://busenq.com/bread-beyond-borders/",
    "checkedAt": "2026-11-26"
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
    "tier": "egypt-boycott-americana",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Lay's",
    "company": "PepsiCo",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Pantene",
    "company": "Procter & Gamble",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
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
    "company": "Camay",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Twix",
    "company": "Twix",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Pampers",
    "company": "Pampers",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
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
    "company": "Kodak",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Lux",
    "company": "Lux",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Axe",
    "company": "Axe",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Rexona",
    "company": "Rexona",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Sunsilk",
    "company": "Sunsilk",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Dove",
    "company": "Dove",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Lipton",
    "company": "Lipton Teas and Infusions",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Volvo",
    "company": "Volvo",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Comfort",
    "company": "Comfort",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Spotify",
    "company": "Spotify",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "IKEA",
    "company": "IKEA",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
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
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Lifebuoy",
    "company": "Lifebuoy",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Knorr",
    "company": "Knorr",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Kellogg's",
    "company": "Kellogg's",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Philips",
    "company": "Philips",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Chiclets",
    "company": "Chiclets",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Dasani",
    "company": "Dasani",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Olay",
    "company": "Olay",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Braun",
    "company": "Braun",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Maggi",
    "company": "Maggi",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Doritos",
    "company": "Doritos",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Cheetos",
    "company": "Cheetos",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "7Up",
    "company": "7Up",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Sprite",
    "company": "Sprite",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Pringles",
    "company": "Pringles",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Oreo",
    "company": "Oreo",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Nestlé",
    "company": "Nestlé",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Dairy Milk",
    "company": "Dairy Milk",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Bubbly",
    "company": "Bubbly",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Flake",
    "company": "Flake",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Mars",
    "company": "Mars",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Bounty",
    "company": "Bounty",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Snickers",
    "company": "Snickers",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Signal",
    "company": "Signal",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Mirinda",
    "company": "Mirinda",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Danette",
    "company": "Danette",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Activia",
    "company": "Activia",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "KitKat",
    "company": "KitKat",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Galaxy",
    "company": "Galaxy",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Fanta",
    "company": "Fanta",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Halls",
    "company": "Halls",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "TUC",
    "company": "TUC",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Clear",
    "company": "Clear",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Trident",
    "company": "Trident",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Clorets",
    "company": "Clorets",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Pert",
    "company": "Pert",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Aquafina",
    "company": "Aquafina",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Tang",
    "company": "Tang",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Kraft",
    "company": "Kraft",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Persil",
    "company": "Persil",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Johnson's",
    "company": "Johnson's",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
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
    "tier": "us-parent-rule",
    "source": "https://www.coca-colacompany.com/brands/coffee-tea/costa-coffee",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Hershey's",
    "company": "The Hershey Company (US - Hershey, PA)",
    "tier": "us-parent-rule",
    "source": "https://www.thehersheycompany.com/en_us/investors.html",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "M&M's",
    "company": "M&M's (Mars, Incorporated, US)",
    "tier": "us-parent-rule",
    "source": "https://www.mars.com/our-brands/all-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Ritz",
    "company": "Ritz (Mondelēz International, US)",
    "tier": "us-parent-rule",
    "source": "https://www.mondelezinternational.com/about-us",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Gatorade",
    "company": "Gatorade (PepsiCo, US)",
    "tier": "us-parent-rule",
    "source": "https://www.pepsico.com/brands/gatorade",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Häagen-Dazs",
    "company": "Häagen-Dazs (General Mills, US)",
    "tier": "us-parent-rule",
    "source": "https://www.generalmills.com/our-food/brands/haagen-dazs",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Huggies",
    "company": "Huggies (Kimberly-Clark, US)",
    "tier": "us-parent-rule",
    "source": "https://www.kimberly-clark.com/en-us/brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Raid",
    "company": "Raid (SC Johnson, US)",
    "tier": "us-parent-rule",
    "source": "https://scjohnson.com/en/our-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Mr. Muscle",
    "company": "Mr. Muscle (SC Johnson, US)",
    "tier": "us-parent-rule",
    "source": "https://scjohnson.com/en/our-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Listerine",
    "company": "Listerine (Kenvue, US)",
    "tier": "us-parent-rule",
    "source": "https://www.kenvue.com/our-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "MAC",
    "company": "MAC Cosmetics (The Estée Lauder Companies, US)",
    "tier": "us-parent-rule",
    "source": "https://www.elcompanies.com/en/our-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Clinique",
    "company": "Clinique (The Estée Lauder Companies, US)",
    "tier": "us-parent-rule",
    "source": "https://www.elcompanies.com/en/our-brands",
    "checkedAt": "2026-11-27"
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
    "company": "PUMA SE (Germany); BDS announced Puma no longer sponsors the Israel Football Association",
    "tier": "not-boycotted-verified",
    "source": "https://bdsmovement.net/news/puma-no-longer-sponsors-israel-football-association-new-sponsor-errea-notice",
    "checkedAt": "2026-11-27"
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
    "source": "https://ulkerbiskuviyatirimciiliskileri.com/ulker-hakkinda/istirakler/",
    "checkedAt": "2026-11-27"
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
    "tier": "us-parent-rule",
    "source": "https://www.3megypt.com.eg/3M/en_EG/company-mea/our-brands/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Scotch-Brite",
    "company": "Scotch-Brite (3M brand, US)",
    "tier": "us-parent-rule",
    "source": "https://www.3megypt.com.eg/3M/en_EG/p/c/b/scotch-brite/",
    "checkedAt": "2026-11-27"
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
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Al Doha",
    "company": "Al Doha Foods (Egyptian, HQ Qattamya Cairo, founded 1980)",
    "tier": "egypt-local-verified",
    "source": "https://www.linkedin.com/company/al-doha",
    "checkedAt": "2026-11-27"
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
    "tier": "not-boycotted-verified",
    "source": "https://www.samsung.com/eg/",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "LG",
    "company": "LG Electronics (South Korea)",
    "tier": "not-boycotted-verified",
    "source": "https://www.lg.com/eg_ar/about-lg/",
    "checkedAt": "2026-11-27"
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
    "tier": "not-boycotted-verified",
    "source": "https://www.ariston.com/en-eg/",
    "checkedAt": "2026-11-27"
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
    "company": "Egyptian Company for Foods - Bisco Misr (owned by Nile Valley Industries / Hayel Saeed Anam Group via Arma Group, Yemen)",
    "tier": "not-boycotted-verified",
    "source": "https://www.hsaglobal.com/news/arma-group-announces-promising-investments-in-the-egyptian-economy-and-starts-operations-at-bisco-misr",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Heinz",
    "company": "Heinz (The Kraft Heinz Company, US)",
    "tier": "us-parent-rule",
    "source": "https://www.thekraftheinzcompany.com/brands.html",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Beyti",
    "company": "Beyti (International Dairy and Juice - IDJ; 100% Almarai, Saudi Arabia, since 2023-02-17)",
    "tier": "not-boycotted-verified",
    "source": "https://www.saudiexchange.sa/wps/portal/saudiexchange/newsandreports/issuer-news/issuer-announcements/issuer-announcements-details?anCat=67&anId=72054&cs=2280&locale=en",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "McVitie's",
    "company": "McVitie's (pladis / Yıldız Holding, Türkiye)",
    "tier": "not-boycotted-verified",
    "source": "https://www.pladisglobal.com/our-brands",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Haribo",
    "company": "Haribo GmbH (Germany)",
    "tier": "not-boycotted-verified",
    "source": "https://www.haribo.com/en",
    "checkedAt": "2026-11-27"
  },
  {
    "brand": "Président",
    "company": "Président (Lactalis, France)",
    "tier": "not-boycotted-verified",
    "source": "https://www.lactalis.com/en",
    "checkedAt": "2026-11-27"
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
    "company": "Atyab - Ismailia Investments (Agthia Group, UAE)",
    "tier": "not-boycotted-verified",
    "source": "https://www.agthia.com/en/media-hub/agthia-group-completes-acquisition-renowned-egyptian-processed-meat-producer",
    "checkedAt": "2026-11-27"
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
  ...IDENTITY_BRAND_REFERENCE
]

