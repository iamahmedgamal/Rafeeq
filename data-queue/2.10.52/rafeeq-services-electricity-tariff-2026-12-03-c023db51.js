// Rafeeq services patch - NEW ROW: household electricity tariff (EgyptERA, April 2026 tariff)
// Date: 2026-12-03, 09:20 (Africa/Cairo)
// NEW ROW PROPOSAL. The baseline services list has no electricity price row (only
// smart-electricity-meter and power-bill-installment). If merged data already has an
// electricity tariff or bill-calculator row under another id, tell me and I re-issue
// against it instead of adding a duplicate.
// Sources, all official (EgyptERA, the electricity regulator):
// 1. Tariff table "Electricity Tariff Starting From April 2026" (residential blocks,
//    customer service fees, stamps):
//    https://egyptera.org/en/TarrifApril2026.aspx
//    The Arabic version of the same page (/ar/TarrifApril2026.aspx) returns 404 today;
//    the English version on the same official site loads and carries the full table.
// 2. Arabic tariff archive labels April 2026 as the tariff in force ("التعريفة السارية
//    بدءاً من استهلاك ابريل 2026"), and lists no newer tariff page:
//    https://egyptera.org/ar/TarrifArchive.aspx
// 3. Official bill calculator (used to verify how the blocks add up, not to set prices):
//    https://egyptera.org/ar/BillCalcApp1/billcalc1.aspx
//    Residential results checked today: 50 kWh = 34 + 1 = 35 EGP; 100 = 73 + 2 = 75;
//    150 = 142.5 + 6 = 148.5; 200 = 190 + 6 = 196; 350 = 422.5 + 11 = 433.5;
//    400 = 520 + 15 = 535; 650 = 1007.5 + 15 = 1022.5; 1000 = 2100 + 25 = 2125;
//    1200 = 3096 + 40 = 3136.
// Not included: commercial and industrial blocks (table read, not verified against the
// calculator), and any governorate or distribution-company surcharge.
[
  {
    "id": "electricity-tariff",
    "source": "جهاز تنظيم مرفق الكهرباء وحماية المستهلك: تعريفة الكهرباء السارية من استهلاك أبريل 2026",
    "name": "أسعار الكهرباء للمنازل: شرائح الاستهلاك الشهرية ورسم خدمة العملاء",
    "online": "الأسعار منشورة على موقع الجهاز الرسمي، والجهاز عنده حاسبة فاتورة رسمية على نفس الموقع.",
    "docs": [
      "الفاتورة المنزلية بتتحسب على شرائح الاستهلاك الشهرية، ومعاها رسم خدمة عملاء شهري حسب الشريحة.",
      "حتى 100 ك.و.س: كل شريحة بسعرها على الجزء بتاعها (أول 50 بسعر، والتانية بسعر).",
      "من 101 ك.و.س وطالع: الاستهلاك بيتحسب بسعر الشريحة اللي وقع فيها، وفوق 200 ك.و.س الجزء الزيادة بيتحسب بسعر الشريحة الأعلى، ولما تعدي 650 ك.و.س بيتحسب كله بسعر واحد."
    ],
    "steps": [
      "خد قراءة العداد أو الاستهلاك المكتوب على الفاتورة بالكيلوواط/ساعة.",
      "حدد الشريحة اللي استهلاكك وقع فيها واضرب الاستهلاك في سعر الكيلوواط بتاعها، مع مراعاة إن فوق 200 ك.و.س الزيادة بتتحسب بسعر الشريحة الأعلى.",
      "زود رسم خدمة العملاء الشهري بتاع الشريحة. حاسبة الجهاز الرسمية بتطلع نفس الإجمالي."
    ],
    "fees": [
      {
        "label": "الشريحة الأولى: من 0 إلى 50 ك.و.س في الشهر",
        "price": "68 قرشًا للك.و.س (50 ك.و.س = 34 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "الشريحة الثانية: من 51 إلى 100 ك.و.س في الشهر",
        "price": "78 قرشًا للك.و.س للجزء من 51 إلى 100 (100 ك.و.س = 73 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "استهلاك من 101 إلى 200 ك.و.س في الشهر",
        "price": "95 قرشًا للك.و.س على كامل الاستهلاك (150 ك.و.س = 142.5 جنيهًا، 200 ك.و.س = 190 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "استهلاك من 201 إلى 350 ك.و.س في الشهر",
        "price": "155 قرشًا للك.و.س للجزء اللي فوق 200 (350 ك.و.س = 422.5 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "استهلاك من 351 إلى 650 ك.و.س في الشهر",
        "price": "195 قرشًا للك.و.س للجزء اللي فوق 350 (650 ك.و.س = 1007.5 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "استهلاك أكثر من 650 وحتى 1000 ك.و.س في الشهر",
        "price": "210 قروش للك.و.س على كامل الاستهلاك (1000 ك.و.س = 2100 جنيه قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "استهلاك أكثر من 1000 ك.و.س في الشهر",
        "price": "258 قرشًا للك.و.س على كامل الاستهلاك (1200 ك.و.س = 3096 جنيهًا قبل الرسوم)",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 0 إلى 50 ك.و.س",
        "price": "1 جنيه في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 51 إلى 100 ك.و.س",
        "price": "2 جنيه في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 101 إلى 200 ك.و.س",
        "price": "6 جنيهات في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 201 إلى 350 ك.و.س",
        "price": "11 جنيهًا في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 351 إلى 650 ك.و.س",
        "price": "15 جنيهًا في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك من 651 إلى 1000 ك.و.س",
        "price": "25 جنيهًا في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لاستهلاك أكثر من 1000 ك.و.س",
        "price": "40 جنيهًا في الشهر",
        "state": "current"
      },
      {
        "label": "رسم خدمة العملاء الشهري لعداد صفر أو مقفول",
        "price": "9 جنيهات في الشهر",
        "state": "current"
      }
    ],
    "link": "https://egyptera.org/en/TarrifApril2026.aspx",
    "note": "التعريفة دي سارية من استهلاك أبريل 2026 وهي آخر تعريفة منشورة على موقع جهاز تنظيم مرفق الكهرباء؛ أرشيف الجهاز على نفس الموقع بيسميها «التعريفة السارية بدءاً من استهلاك ابريل 2026» ومفيش تعريفة أحدث منها في الأرشيف. الأسعار اتقريت من النسخة الإنجليزية للصفحة الرسمية لأن النسخة العربية راجعة 404 وقت المراجعة (3 ديسمبر 2026)، وطريقة تجميع الشرائح اتأكدت من حاسبة الفاتورة الرسمية على نفس الموقع بأمثلة: 50 ك.و.س = 35 جنيه، 100 = 75، 200 = 196، 650 = 1022.5، 1000 = 2125، 1200 = 3136 جنيه بالإجمالي مع الرسم. المستهلك المنزلي معفي من دمغة الاستهلاك (3 قروش للك.و.س بتاعة الأغراض التجارية والإنارة) وعليه دمغة وارد 3 جنيهات سنويًا؛ الحاسبة الرسمية بتطلع الاستهلاك + رسم الخدمة بس. أسعار التجاري والصناعي موجودة في نفس الجدول بس مش متحقق منها هنا فمش مدخلة.",
    "sourceUrl": "https://egyptera.org/en/TarrifApril2026.aspx",
    "sourceTitle": "EgyptERA: Electricity Tariff Starting From April 2026",
    "checkedAt": "2026-12-03",
    "checkedFields": [
      "residential-block-rates-april-2026",
      "residential-customer-service-fees",
      "official-calculator-band-arithmetic-2026-12-03",
      "no-newer-tariff-in-era-archive-2026-12-03"
    ],
    "unresolvedFields": [
      "commercial-industrial-block-rates",
      "consumption-stamp-in-monthly-bill",
      "arabic-tariff-page-404"
    ],
    "extraSources": [
      "https://egyptera.org/ar/TarrifArchive.aspx",
      "https://egyptera.org/ar/BillCalcApp1/billcalc1.aspx"
    ]
  }
]
