// Rafeeq services patch - NEW ROW: fuel prices and butane cylinder price
// Date: 2026-12-03, 09:31 (Africa/Cairo)
// NEW ROW PROPOSAL. My baseline (27 Nov) has no fuel or butane row. If merged data already
// has one under another id, tell me the id and I re-issue against it instead of adding a
// duplicate.
// Sources, both official Ministry of Petroleum and Mineral Resources:
// 1. Price table on the ministry homepage, read today 3 Dec 2026 (gasoline 80/92/95, diesel,
//    kerosene, butane cylinder):
//    https://www.petroleum.gov.eg/ar-eg/Pages/HomePage.aspx
// 2. Ministry statement of 10 Mar 2026, effective 3 am that day (the same figures, plus the
//    25 kg cylinder and vehicle CNG, which the homepage table does not list):
//    https://www.petroleum.gov.eg/ar-eg/media-center/news/news-pages/Pages/mop_10032026_02.aspx
// Cross-check on drift: the ministry's press-release list shows no price statement newer than
// 10 Mar 2026 (latest items are late Nov 2026). Press reports the automatic pricing committee
// kept prices unchanged at its 15 Oct 2026 review, and today's homepage table still carries the
// March figures.
[
  {
    "id": "fuel-prices",
    "source": "وزارة البترول والثروة المعدنية: جدول أسعار المنتجات البترولية على الصفحة الرئيسية، وبيان 10 مارس 2026",
    "name": "أسعار البنزين والسولار والكيروسين وأنبوبة البوتاجاز",
    "online": "الأسعار معلنة على موقع الوزارة؛ مفيش خدمة إلكترونية هنا.",
    "docs": [
      "الأسعار معلنة بالجنيه للتر للمنتجات السائلة، وبالجنيه للأسطوانة للبوتاجاز.",
      "سعر الأسطوانة القياسية 12.5 كجم، وفي أسطوانة 25 كجم بسعر أعلى."
    ],
    "steps": [
      "الأسعار دي هي الأسعار الرسمية المعلنة من الوزارة، وبتتطبق على محطات الوقود ومستودعات البوتاجاز.",
      "لو حصل تحريك في الأسعار، الوزارة بتنشر بيان بتاريخ التطبيق وتحدّث الجدول على صفحتها الرئيسية."
    ],
    "fees": [
      {
        "label": "بنزين 95 (لتر)",
        "price": "24 جنيهًا",
        "state": "current"
      },
      {
        "label": "بنزين 92 (لتر)",
        "price": "22.25 جنيه",
        "state": "current"
      },
      {
        "label": "بنزين 80 (لتر)",
        "price": "20.75 جنيه",
        "state": "current"
      },
      {
        "label": "السولار (لتر)",
        "price": "20.5 جنيه",
        "state": "current"
      },
      {
        "label": "الكيروسين (لتر)",
        "price": "20.5 جنيه",
        "state": "current"
      },
      {
        "label": "أنبوبة البوتاجاز 12.5 كجم",
        "price": "275 جنيهًا للأسطوانة",
        "state": "current"
      },
      {
        "label": "أنبوبة البوتاجاز 25 كجم",
        "price": "550 جنيهًا للأسطوانة",
        "state": "current"
      },
      {
        "label": "غاز تموين السيارات (المتر المكعب)",
        "price": "13 جنيهًا",
        "state": "current"
      }
    ],
    "link": "https://www.petroleum.gov.eg/ar-eg/Pages/HomePage.aspx",
    "note": "الأسعار دي من جدول الأسعار الرسمي على الصفحة الرئيسية لموقع وزارة البترول، اتقرأ النهارده 3 ديسمبر 2026: بنزين 95 بـ24 جنيه، و92 بـ22.25، و80 بـ20.75، والسولار والكيروسين 20.5 جنيه للتر، وأنبوبة البوتاجاز 275 جنيه. نفس الأرقام اللي في بيان الوزارة الصادر 10 مارس 2026 (ساري من 3 صباح يومها)، والبيان ده كمان فيه أسطوانة 25 كجم بـ550 جنيه وغاز تموين السيارات بـ13 جنيه للمتر المكعب، وهما مش ظاهرين في جدول الصفحة الرئيسية فمعتمدين على البيان. قائمة البيانات الصحفية على موقع الوزارة مفيهاش أي بيان أسعار أحدث من 10 مارس 2026، والصحافة نقلت إن لجنة التسعير التلقائي ثبتت الأسعار في مراجعة 15 أكتوبر 2026، والجدول النهارده لسه بنفس أرقام مارس. أسعار الغاز الطبيعي للمنازل (الشرائح) مش في الرو في دي؛ لسه من غير نص رسمي.",
    "sourceUrl": "https://www.petroleum.gov.eg/ar-eg/Pages/HomePage.aspx",
    "sourceTitle": "وزارة البترول والثروة المعدنية: جدول أسعار المنتجات البترولية",
    "checkedAt": "2026-12-03",
    "checkedFields": [
      "homepage-price-table-2026-12-03",
      "gasoline-95-92-80-prices",
      "diesel-and-kerosene-price",
      "butane-12-5kg-275",
      "butane-25kg-550",
      "cng-13-per-m3"
    ],
    "unresolvedFields": [
      "household-natural-gas-tiers-official-text",
      "price-review-schedule"
    ],
    "extraSources": [
      "https://www.petroleum.gov.eg/ar-eg/media-center/news/news-pages/Pages/mop_10032026_02.aspx"
    ]
  }
]
