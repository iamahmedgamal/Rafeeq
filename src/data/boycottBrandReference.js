import { IDENTITY_BRAND_REFERENCE } from './companyIdentityReference.js'

// Brand-level reference, kept apart from product identity rows. Each row: who names the brand, their link and the date we checked it.
// A brand missing here means we do not have enough information, not that it is safe. Ethical Consumer carry-over is excluded (not re-verified).
export const BOYCOTT_TIERS = {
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
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Intel",
    "company": "Intel",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Dell",
    "company": "Dell Technologies",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Siemens",
    "company": "Siemens",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "HP",
    "company": "HP Inc / HPE",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Microsoft",
    "company": "Microsoft",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Carrefour",
    "company": "Carrefour",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "AXA",
    "company": "AXA",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Reebok",
    "company": "Reebok",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Disney+",
    "company": "Disney",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Teva",
    "company": "Teva Pharmaceutical",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "SodaStream",
    "company": "SodaStream (PepsiCo)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "RE/MAX",
    "company": "RE/MAX",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "McDonald's",
    "company": "McDonald's",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Coca-Cola",
    "company": "The Coca-Cola Company",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Burger King",
    "company": "Burger King",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Papa John's",
    "company": "Papa John's",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Pizza Hut",
    "company": "Yum! Brands",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Domino's",
    "company": "Domino's Pizza",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Wix",
    "company": "Wix",
    "tier": "bds-grassroots",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Google",
    "company": "Alphabet",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Amazon",
    "company": "Amazon",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Booking",
    "company": "Booking Holdings",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Airbnb",
    "company": "Airbnb",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Expedia",
    "company": "Expedia Group",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-21"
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
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Texaco",
    "company": "Chevron (Caltex/Texaco)",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Marvel",
    "company": "The Walt Disney Company",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Ring",
    "company": "Amazon",
    "tier": "bds-pressure",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-26"
  },
  {
    "brand": "Hewlett Packard Enterprise",
    "company": "HP Inc / HPE",
    "tier": "bds-priority",
    "source": "https://bdsmovement.net/Guide-to-BDS-Boycott",
    "checkedAt": "2026-11-26"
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
    "company": "Union Air",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-26"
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
  ...IDENTITY_BRAND_REFERENCE
]

