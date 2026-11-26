import { IDENTITY_BRAND_REFERENCE } from './companyIdentityReference.js'

// Brand-level reference, kept apart from product identity rows. Each row: who names the brand, their link and the date we checked it.
// A brand missing here means we do not have enough information, not that it is safe. Ethical Consumer carry-over is excluded (not re-verified).
export const BOYCOTT_TIERS = {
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
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Krispy Kreme",
    "company": "Americana (Egypt operator)",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
  },
  {
    "brand": "Hardee's",
    "company": "Americana (Egypt operator)",
    "tier": "egypt-press-documented",
    "source": "https://www.aljazeera.net/ebusiness/2025/9/7/boycott-egypt-dominance-companies-israel",
    "checkedAt": "2026-11-21"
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
    "brand": "Americana",
    "company": "Americana",
    "tier": "egypt-press-reported-list",
    "source": "https://www.cairo24.com/1896213",
    "checkedAt": "2026-11-21"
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
  ...IDENTITY_BRAND_REFERENCE
]
