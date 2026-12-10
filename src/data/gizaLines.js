// Giza governorate transport project documents, read page by page from the rendered pages.
// Rows: 497 across 9 documents, 69 of them with ordered stops (763 stop entries), 0 endpoint mismatches.
// 4 rows of the printed document are its own duplicates (page 3 reprints rows 8-11 as 13-16) and are kept
// verbatim under meta.droppedDuplicates so the drop reverses without a re-read. Do not restore them as rows.
// 22 rows carry a printed fare, from tariff_midan_giza (22); both printed columns are kept as printed. No other row has a fare and none are to be added.
const GIZA_LINES = {
 "meta": {
  "name": "gizaLines",
  "purpose": "Giza line and stop data read from the Giza governorate transport project documents. Single clean import target for src/data/gizaLines.js.",
  "builtAt": "2026-12-06",
  "sourceDocuments": [
   {
    "id": "sharekat",
    "title": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
    "md5": "fdf2e646c0a8ffd80944e04570b24e87",
    "pages": 9
   },
   {
    "id": "service_vehicles",
    "title": "خطوط سير سيارات السرفيس الداخلى",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3%20%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D9%84%D8%A9%20%D8%AF%D8%A7%D8%AE%D9%84%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
    "md5": "a37b2f5230b39b53dde2712c65b1936a",
    "pages": 4
   },
   {
    "id": "khotoot_jadida",
    "title": "خطوط سير جديدة للسرفيس",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%AE%D8%B7%D9%88%D8%B7%20%D8%B3%D9%8A%D8%B1%20%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9%20%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3.pdf",
    "pages": 13,
    "md5": "b71578a6542c19c7382a6ced229fdbaa"
   },
   {
    "id": "mawqaf_mahwar",
    "title": "موقف السرفيس الداخلي (موقف اسفل المحور)",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D9%85%D9%88%D9%82%D9%81%20%D8%A7%D8%B3%D9%81%D9%84%20%D8%A7%D9%84%D9%85%D8%AD%D9%88%D8%B1.pdf",
    "pages": 2,
    "md5": "6ca7713899c69c5a1f10c1c23214c593"
   },
   {
    "id": "awkaf_random",
    "title": "المواقف العشوائية للسرفيس الداخلي",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D8%B9%D8%B4%D9%88%D8%A7%D8%A6%D9%8A%D8%A9.pdf",
    "md5": "e67c3e426c490917415a08f2a678ea83",
    "pages": 12
   },
   {
    "id": "awkaf_mutawara",
    "title": "المواقف التى تم تطويرها وانشائها حديثاً",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D9%85%D8%B7%D9%88%D8%B1%D8%A9.pdf",
    "md5": "b12f5595135939cea60f12b9edf800ef",
    "pages": 13
   },
   {
    "id": "official_parking",
    "title": "المواقف الرسمية للسرفيس الداخلى",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9.pdf",
    "md5": "6f4866aa89e6e810e5f6e4d369b7c3db",
    "pages": 7
   },
   {
    "id": "coop_assoc",
    "title": "الجمعيات التعاونية",
    "url": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A7%D8%AA%20%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9.pdf",
    "md5": "fd5fcc018c34204ede444a7eacc1c033",
    "pages": 2
   },
   {
    "id": "tariff_midan_giza",
    "title": "اسعار تعريفة الركوب لوسائل المواصلات الخطوط الداخلية (السرفيس الداخلي)",
    "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (الجدول الرسمي، منشور في المصري اليوم 10 مارس 2026)",
    "url": "https://www.almasryalyoum.com/news/details/4218934",
    "publishedAt": "2026-03-10",
    "checkedAt": "2026-12-06",
    "faresPresent": true
   }
  ],
  "counts": {
   "definitions": {
    "rows": "عدد الصفوف في documents[].tables[].rows.",
    "rowsWithStops": "صفوف تحمل مصفوفة stops (طبقة المواقف المضافة في patch 1-3).",
    "stopEntries": "مجموع عناصر كل مصفوفات stops.",
    "rowsWithACorrection": "صفوف تحمل سجل تصحيح واحدًا على الأقل في الصف نفسه (correctedFrom أو fieldCorrections أو lineCorrections أو nameCorrections). لا يعدّ الإسقاطات ولا التصحيحات المسجلة على مستوى المستند فقط.",
    "endpointMismatches": "صفوف طبقة المواقف التي لا يطابق طرفاها from/to بعد التصحيح.",
    "rowsWithStopsEndpointsAligned": "صفوف طبقة المواقف التي يطابق طرفاها from/to."
   }
  },
  "schema": {
   "id": "stable row id: <document>/<company-or-table>/<printed row number>",
   "route": "the printed route string, kept as printed, including its own punctuation and digit forms",
   "from": "first entry of stops (structural endpoint, ASCII digits)",
   "to": "last entry of stops (structural endpoint, ASCII digits)",
   "fromPrinted": "present only where the printed endpoint text differs cosmetically from from (stray period, Arabic-Indic digits, or a cell naming two terminals); a damaged spelling is recorded in correctedFrom instead",
   "toPrinted": "present only where the printed endpoint text differs cosmetically from from (stray period, Arabic-Indic digits, or a cell naming two terminals); a damaged spelling is recorded in correctedFrom instead",
   "stops": "ordered stop names as printed, first to last, ASCII digits",
   "stopsSource": "page, printed row number, company as printed, read date and read method for the stops array",
   "pages": "page or pages the row was read from",
   "correctedFrom": "the stored strings before correction, keyed by field",
   "nameCorrections": "each name corrected against the page, with the page and the evidence image",
   "values": "printed vehicle counts where the document prints them",
   "sourceCheckedAt": "date the page was read",
   "currentOperationConfirmed": "false on every row: no document is dated, so no row claims a line runs today"
  },
  "readingRule": "Every name is read from the rendered page, never from the text layer. The text layer is corrupted: الداسة for الماسة, كتيبم, ختيم, الشوربجى, زنين.",
  "digitsRule": "Stops are stored in ASCII digits; Arabic-Indic digits only where the place name itself is written that way in the document. Known cosmetic difference, decided 6 ديسمبر 2026.",
  "faresRule": "Only tariff_midan_giza states a fare, and every row that carries one is in that document. No other document in this set states a fare, and no fare is computed or copied across documents.",
  "correctionLog": {
   "total": 42,
   "entries": [
    {
     "row": "sharekat/ahlia/7",
     "change": "زينين -> زنين (reverted)",
     "page": 2
    },
    {
     "row": "sharekat/ahlia/12",
     "change": "زينين -> زنين (reverted)",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/17",
     "change": "زينين -> زنين (reverted)",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/25",
     "change": "زينين -> زنين (reverted)",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/26",
     "change": "زينين -> زنين (reverted)",
     "page": 5
    },
    {
     "row": "sharekat/ahlia/28",
     "change": "زينين -> زنين (reverted)",
     "page": 5
    },
    {
     "row": "sharekat/ahlia/29",
     "change": "زينين -> زنين (reverted)",
     "page": 5
    },
    {
     "row": "sharekat/ahlia/12",
     "change": "ابني -> انبى",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/17",
     "change": "ابني -> انبى",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/25",
     "change": "اول عباس العقاد -> اول عباس",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/25",
     "change": "اول مكرم عبيد -> اول مكرم",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/30",
     "change": "سيق -> سيتى",
     "page": 5
    },
    {
     "row": "sharekat/ahlia/9",
     "change": "route: البيان->البيبان, added الاباجيه, الاوتوستراد->الاتوستراد",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/14",
     "change": "route: البيان->البيبان, added الاباجيه, الاوتوستراد->الاتوستراد",
     "page": 3
    },
    {
     "row": "sharekat/ibrahimia/1",
     "change": "route البهوي -> البوهي",
     "page": 8
    },
    {
     "row": "sharekat/ibrahimia/2",
     "change": "route درب لاند -> دريم لاند",
     "page": 8
    },
    {
     "row": "sharekat/tv/1",
     "change": "route ميسيس -> رمسيس",
     "page": 7
    },
    {
     "row": "sharekat/tv/2",
     "change": "route ميسيس -> رمسيس",
     "page": 7
    },
    {
     "row": "sharekat/tv/3",
     "change": "stops العاز -> الغاز",
     "page": 7
    },
    {
     "row": "sharekat/ahlia/19",
     "change": "زينين -> زنين",
     "page": 4
    },
    {
     "row": "sharekat/ahlia/7",
     "change": "stops الحكمه -> المحكمه",
     "page": 2
    },
    {
     "row": "sharekat/ilarco/2",
     "change": "stops الكت كات -> الكيت كات",
     "page": 8
    },
    {
     "row": "sharekat/ahlia/45",
     "change": "stops: split سفير م. تريامف into two entries سفير and م. تريامف",
     "page": 6
    },
    {
     "row": "sharekat/ahlia/46",
     "change": "stops: خلفاوي -> الخلفاوي",
     "page": 6
    },
    {
     "row": "sharekat/fatimia/1",
     "change": "route: ربع الجيزى -> ربيع الجيزى",
     "page": 8
    },
    {
     "row": "sharekat/fatimia/3",
     "change": "route+stops: ام حنان -> ام خنان",
     "page": 8
    },
    {
     "row": "sharekat/ahlia/13",
     "change": "dropped: duplicate of sharekat/ahlia/8 printed on page 3",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/14",
     "change": "dropped: duplicate of sharekat/ahlia/9 printed on page 3",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/15",
     "change": "dropped: duplicate of sharekat/ahlia/10 printed on page 3",
     "page": 3
    },
    {
     "row": "sharekat/ahlia/16",
     "change": "dropped: duplicate of sharekat/ahlia/11 printed on page 3",
     "page": 3
    },
    {
     "row": "official_parking/park_herm/1",
     "change": "area 26000 م2 -> 6000 م2 (reversal of an earlier five-digit read)",
     "page": 3
    },
    {
     "row": "official_parking/park_herm/2",
     "change": "area 24000 م2 -> 4000 م2 (reversal)",
     "page": 4
    },
    {
     "row": "official_parking/park_regions/5",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 6
    },
    {
     "row": "official_parking/park_regions/6",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 6
    },
    {
     "row": "official_parking/park_regions/7",
     "change": "area 24200 م2 -> 2400 م2 (reversal)",
     "page": 6
    },
    {
     "row": "awkaf_mutawara/mut_haya2/5",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 9
    },
    {
     "row": "awkaf_mutawara/mut_haya2/6",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 9
    },
    {
     "row": "awkaf_mutawara/mut_haya2/7",
     "change": "area 25000 م2 -> 5000 م2 (reversal)",
     "page": 9
    },
    {
     "row": "awkaf_mutawara/mut_haya2/8",
     "change": "area 24200 م2 -> 2400 م2 (reversal)",
     "page": 10
    },
    {
     "row": "awkaf_mutawara/mut_aqalim/7",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 12
    },
    {
     "row": "awkaf_mutawara/mut_aqalim/8",
     "change": "area 21200 م2 -> 1200 م2 (reversal)",
     "page": 12
    },
    {
     "row": "awkaf_mutawara/mut_aqalim/9",
     "change": "area 24200 م2 -> 2400 م2 (reversal)",
     "page": 12
    }
   ],
   "definition": "total = عدد عناصر entries. كل عنصر صف واحد تغيّر أو أُسقط، لا حقل. الصف الذي تغيّر فيه حقلان يظهر مرة واحدة في هذا السجل، وتفصيل الحقول في corrections داخل كل مستند وفي fieldCorrections داخل الصف."
  },
  "droppedDuplicates": {
   "total": 4,
   "entries": [
    {
     "id": "sharekat/ahlia/13",
     "printedRowNo": 13,
     "page": [
      3
     ],
     "duplicateOf": "sharekat/ahlia/8",
     "identicalStopsAndCounts": true,
     "evidence": "z-p3-tbl2.png",
     "reason": "page 3 prints rows 8-11 a second time as rows 13-16, same text and same vehicle count"
    },
    {
     "id": "sharekat/ahlia/14",
     "printedRowNo": 14,
     "page": [
      3
     ],
     "duplicateOf": "sharekat/ahlia/9",
     "identicalStopsAndCounts": true,
     "evidence": "z-p3-tbl2.png",
     "reason": "page 3 prints rows 8-11 a second time as rows 13-16, same text and same vehicle count"
    },
    {
     "id": "sharekat/ahlia/15",
     "printedRowNo": 15,
     "page": [
      3
     ],
     "duplicateOf": "sharekat/ahlia/10",
     "identicalStopsAndCounts": true,
     "evidence": "z-p3-tbl2.png",
     "reason": "page 3 prints rows 8-11 a second time as rows 13-16, same text and same vehicle count"
    },
    {
     "id": "sharekat/ahlia/16",
     "printedRowNo": 16,
     "page": [
      3
     ],
     "duplicateOf": "sharekat/ahlia/11",
     "identicalStopsAndCounts": true,
     "evidence": "z-p3-tbl2.png",
     "reason": "page 3 prints rows 8-11 a second time as rows 13-16, same text and same vehicle count"
    }
   ]
  },
  "sourceDocumentsNote": "لا قيمة في هذا الملف مأخوذة من صفحة الموقع district (areas/El-Haram/Lines.aspx)؛ كانت مرجعًا للمقارنة فقط فحُذفت من القائمة بدل أن تبقى بلا md5 ولا صفحات ولا مستند يقابلها."
 },
 "documents": [
  {
   "id": "khotoot_jadida",
   "title": "خطوط سير جديدة للسرفيس",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%AE%D8%B7%D9%88%D8%B7%20%D8%B3%D9%8A%D8%B1%20%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9%20%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3.pdf",
   "sourceMd5": "b71578a6542c19c7382a6ced229fdbaa",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (سطر المصدر مطبوع في صفحة 13 من المستند)",
   "pages": 13,
   "tables": [
    {
     "id": "menib_dawahi",
     "title": "الخطوط التي تعمل من محطة المنيب ( ضواحي ) كارتة مجمعه",
     "pages": [
      1,
      2
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 1487
     },
     "rowsSum": 20,
     "rows": [
      {
       "no": 1,
       "from": "محطة المنيب",
       "to": "العياط",
       "page": 1,
       "values": {
        "vehicles": 26
       },
       "id": "khotoot_jadida/menib_dawahi/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "محطة المنيب",
       "to": "برنشت",
       "page": 1,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/menib_dawahi/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "محطة المنيب",
       "to": "حزرا/الرقة",
       "page": 1,
       "values": {
        "vehicles": 73
       },
       "id": "khotoot_jadida/menib_dawahi/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "محطة المنيب",
       "to": "مزغونه",
       "page": 1,
       "values": {
        "vehicles": 37
       },
       "id": "khotoot_jadida/menib_dawahi/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "محطة المنيب",
       "to": "الحوامديه",
       "page": 1,
       "values": {
        "vehicles": 85
       },
       "id": "khotoot_jadida/menib_dawahi/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "محطة المنيب",
       "to": "البدرشين",
       "page": 1,
       "values": {
        "vehicles": 124
       },
       "id": "khotoot_jadida/menib_dawahi/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "محطة المنيب",
       "to": "المنوات",
       "page": 1,
       "values": {
        "vehicles": 64
       },
       "id": "khotoot_jadida/menib_dawahi/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "محطة المنيب",
       "to": "ابوالنمرس",
       "page": 1,
       "values": {
        "vehicles": 146
       },
       "id": "khotoot_jadida/menib_dawahi/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "محطة المنيب",
       "to": "6اكتوبر",
       "page": 1,
       "values": {
        "vehicles": 42
       },
       "id": "khotoot_jadida/menib_dawahi/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "from": "محطة المنيب",
       "to": "الفيوم",
       "page": 1,
       "values": {
        "vehicles": 126
       },
       "id": "khotoot_jadida/menib_dawahi/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "from": "محطة المنيب",
       "to": "ابشواي",
       "page": 1,
       "values": {
        "vehicles": 161
       },
       "id": "khotoot_jadida/menib_dawahi/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 12,
       "from": "محطة المنيب",
       "to": "سنهور",
       "page": 1,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/menib_dawahi/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 13,
       "from": "محطة المنيب",
       "to": "طاميه",
       "page": 1,
       "values": {
        "vehicles": 16
       },
       "id": "khotoot_jadida/menib_dawahi/13",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 14,
       "from": "محطة المنيب",
       "to": "السويس",
       "page": 1,
       "values": {
        "vehicles": 173
       },
       "id": "khotoot_jadida/menib_dawahi/14",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 15,
       "from": "محطة المنيب",
       "to": "الواحات البحريه",
       "page": 1,
       "values": {
        "vehicles": 62
       },
       "id": "khotoot_jadida/menib_dawahi/15",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 16,
       "from": "محطة المنيب",
       "to": "اطفيه",
       "page": 2,
       "values": {
        "vehicles": 101
       },
       "id": "khotoot_jadida/menib_dawahi/16",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 17,
       "from": "محطة المنيب",
       "to": "الصف",
       "page": 2,
       "values": {
        "vehicles": 103
       },
       "id": "khotoot_jadida/menib_dawahi/17",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 18,
       "from": "منيب",
       "to": "فيصل",
       "page": 2,
       "values": {
        "vehicles": 54
       },
       "id": "khotoot_jadida/menib_dawahi/18",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "محطة المنيب"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "محطة المنيب",
         "to": "منيب",
         "evidence": "قص خانة «من» عند 600 نقطة/بوصة من صفحة 2: الصفوف 16 و17 تطبع «محطة المنيب»، والصفوف 18 و19 تطبع «منيب»، والصف 20 يطبع «المنيب» (z-kj-p2from.png).",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 19,
       "from": "منيب",
       "to": "تجمع",
       "page": 2,
       "values": {
        "vehicles": 47
       },
       "id": "khotoot_jadida/menib_dawahi/19",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "محطة المنيب"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "محطة المنيب",
         "to": "منيب",
         "evidence": "قص خانة «من» عند 600 نقطة/بوصة من صفحة 2: الصفوف 16 و17 تطبع «محطة المنيب»، والصفوف 18 و19 تطبع «منيب»، والصف 20 يطبع «المنيب» (z-kj-p2from.png).",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 20,
       "from": "المنيب",
       "to": "هاير الشيخ زايد",
       "page": 2,
       "values": {
        "vehicles": 42
       },
       "id": "khotoot_jadida/menib_dawahi/20",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "محطة المنيب",
        "to": "هايز الشيخ زايد"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "محطة المنيب",
         "to": "المنيب",
         "evidence": "قص خانة «من» عند 600 نقطة/بوصة من صفحة 2: الصفوف 16 و17 تطبع «محطة المنيب»، والصفوف 18 و19 تطبع «منيب»، والصف 20 يطبع «المنيب» (z-kj-p2from.png).",
         "readAt": "2026-12-06"
        },
        {
         "field": "to",
         "from": "هايز الشيخ زايد",
         "to": "هاير الشيخ زايد",
         "evidence": "صفحة 2، قص عند 600 نقطة/بوصة: الحرف الأخير ر بلا نقطة، والمطبوعة «هاير الشيخ زايد».",
         "readAt": "2026-12-06"
        }
       ],
       "searchAliases": [
        "هايز الشيخ زايد"
       ],
       "aliasNote": "«هايز الشيخ زايد» اسم بحث مقصود: الصفحة تطبع «هاير» بلا نقطة (مؤكَّد عند 600 نقطة/بوصة)، والقيمة بقيت كما طبعت. الاسم الشائع مضاف كمرادف بحث فقط، لا كقيمة. أُضيف بقرار من main في 6 ديسمبر 2026."
      }
     ]
    },
    {
     "id": "ard_ellwa",
     "title": "الخطوط التي تعمل من موقف ارض اللواء",
     "pages": [
      2,
      3
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 241
     },
     "rowsSum": 12,
     "rows": [
      {
       "no": 1,
       "from": "موقف ارض اللواء",
       "to": "بني سويف",
       "page": 2,
       "values": {
        "vehicles": 24
       },
       "id": "khotoot_jadida/ard_ellwa/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "موقف ارض اللواء",
       "to": "وادي النطرون",
       "page": 2,
       "values": {
        "vehicles": 20
       },
       "id": "khotoot_jadida/ard_ellwa/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "موقف ارض اللواء",
       "to": "سوهاج",
       "page": 2,
       "values": {
        "vehicles": 12
       },
       "id": "khotoot_jadida/ard_ellwa/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "موقف ارض اللواء",
       "to": "المنيا",
       "page": 2,
       "values": {
        "vehicles": 28
       },
       "id": "khotoot_jadida/ard_ellwa/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "موقف ارض اللواء",
       "to": "ابشواي",
       "page": 2,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/ard_ellwa/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "موقف ارض اللواء",
       "to": "الفيوم",
       "page": 3,
       "values": {
        "vehicles": 11
       },
       "id": "khotoot_jadida/ard_ellwa/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "موقف ارض اللواء",
       "to": "الساحل الشمالي/مارينا",
       "page": 3,
       "values": {
        "vehicles": 88
       },
       "id": "khotoot_jadida/ard_ellwa/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "موقف ارض اللواء",
       "to": "المنصوره",
       "page": 3,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/ard_ellwa/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "موقف ارض اللواء",
       "to": "السادات",
       "page": 3,
       "values": {
        "vehicles": 24
       },
       "id": "khotoot_jadida/ard_ellwa/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "from": "موقف ارض اللواء",
       "to": "اسيوط",
       "page": 3,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/ard_ellwa/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 13,
       "from": "موقف ارض اللواء",
       "to": "دمنهور",
       "page": 3,
       "values": {
        "vehicles": 18
       },
       "id": "khotoot_jadida/ard_ellwa/13",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 14,
       "from": "موقف ارض اللواء",
       "to": "بشتيل/العالمين",
       "page": 3,
       "values": {
        "vehicles": 10
       },
       "id": "khotoot_jadida/ard_ellwa/14",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "sabah_mansouriya",
     "title": "الخطوط التي تعمل من ( موقف الصباح ) مشغل سابقا كارتة مجمعه ثم دخولهم موقف المنصورية الجديد كارتة مجمعه",
     "pages": [
      3
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 43
     },
     "rowsSum": 4,
     "rows": [
      {
       "no": 1,
       "from": "موقف مريوطيه",
       "to": "هاير محور/زايد",
       "page": 3,
       "values": {
        "vehicles": 20
       },
       "id": "khotoot_jadida/sabah_mansouriya/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "موقف الصباح",
        "to": "هايز محور/زايد"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "موقف الصباح",
         "to": "موقف مريوطيه",
         "evidence": "قص خانة «من» في جدول موقف الصباح عند 1.8x من صفحة 3: الخانة تطبع «موقف مريوطيه» في الأسطر الأربعة، وعنوان الجدول وحده يقول «موقف الصباح». القراءة السابقة أخذت الاسم من العنوان لا من الخانة.",
         "readAt": "2026-12-06"
        },
        {
         "field": "to",
         "from": "هايز محور/زايد",
         "to": "هاير محور/زايد",
         "evidence": "قص عند 600 نقطة/بوصة من صفحة 3 (z-kj-haiz600.png): الحرف الأخير ر بلا نقطة فوقه، والمطبوعة «هاير محور/زايد». الاسم الشائع للمحور «هايز»، والمحمول هو المطبوع مع هذه الملاحظة.",
         "readAt": "2026-12-06"
        }
       ],
       "searchAliases": [
        "هايز محور/زايد"
       ],
       "aliasNote": "«هايز محور/زايد» اسم بحث مقصود: الصفحة تطبع «هاير» بلا نقطة (مؤكَّد عند 600 نقطة/بوصة)، والقيمة بقيت كما طبعت. الاسم الشائع مضاف كمرادف بحث فقط، لا كقيمة. أُضيف بقرار من main في 6 ديسمبر 2026."
      },
      {
       "no": 2,
       "from": "موقف مريوطيه",
       "to": "فيصل/طنطا",
       "page": 3,
       "values": {
        "vehicles": 20
       },
       "id": "khotoot_jadida/sabah_mansouriya/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "موقف الصباح"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "موقف الصباح",
         "to": "موقف مريوطيه",
         "evidence": "قص خانة «من» في جدول موقف الصباح عند 1.8x من صفحة 3: الخانة تطبع «موقف مريوطيه» في الأسطر الأربعة، وعنوان الجدول وحده يقول «موقف الصباح». القراءة السابقة أخذت الاسم من العنوان لا من الخانة.",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 3,
       "from": "موقف مريوطيه",
       "to": "بنها",
       "page": 3,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/sabah_mansouriya/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "موقف الصباح"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "موقف الصباح",
         "to": "موقف مريوطيه",
         "evidence": "قص خانة «من» في جدول موقف الصباح عند 1.8x من صفحة 3: الخانة تطبع «موقف مريوطيه» في الأسطر الأربعة، وعنوان الجدول وحده يقول «موقف الصباح». القراءة السابقة أخذت الاسم من العنوان لا من الخانة.",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 4,
       "from": "موقف مريوطيه",
       "to": "اسماعيليه",
       "page": 3,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/sabah_mansouriya/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "موقف الصباح"
       },
       "fieldCorrections": [
        {
         "field": "from",
         "from": "موقف الصباح",
         "to": "موقف مريوطيه",
         "evidence": "قص خانة «من» في جدول موقف الصباح عند 1.8x من صفحة 3: الخانة تطبع «موقف مريوطيه» في الأسطر الأربعة، وعنوان الجدول وحده يقول «موقف الصباح». القراءة السابقة أخذت الاسم من العنوان لا من الخانة.",
         "readAt": "2026-12-06"
        }
       ]
      }
     ]
    },
    {
     "id": "mansouriya_1",
     "title": "الخطوط التي تعمل من موقف المنصوريه",
     "pages": [
      4
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 751
     },
     "rowsSum": 6,
     "rows": [
      {
       "no": 1,
       "from": "موقف المنصوريه",
       "to": "اسكندريه",
       "page": 4,
       "values": {
        "vehicles": 278
       },
       "id": "khotoot_jadida/mansouriya_1/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "موقف المنصوريه",
       "to": "مرسى مطروح",
       "page": 4,
       "values": {
        "vehicles": 247
       },
       "id": "khotoot_jadida/mansouriya_1/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "موقف المنصوريه",
       "to": "مدينة السادات",
       "page": 4,
       "values": {
        "vehicles": 67
       },
       "id": "khotoot_jadida/mansouriya_1/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "موقف المنصوريه",
       "to": "وادي النطرون",
       "page": 4,
       "values": {
        "vehicles": 114
       },
       "id": "khotoot_jadida/mansouriya_1/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "موقف المنصوريه",
       "to": "الشيخ زايد",
       "page": 4,
       "values": {
        "vehicles": 40
       },
       "id": "khotoot_jadida/mansouriya_1/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "موقف المنصوريه",
       "to": "الكيلو 100.5",
       "page": 4,
       "values": {
        "vehicles": 5
       },
       "id": "khotoot_jadida/mansouriya_1/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "mansouriya_2",
     "title": "تابع الخطوط التي تعمل من موقف المنصورية",
     "pages": [
      5
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 1456
     },
     "rowsSum": 16,
     "rows": [
      {
       "no": 1,
       "from": "موقف المنصوريه",
       "to": "العاصمة الاداريه",
       "page": 5,
       "values": {
        "vehicles": 16
       },
       "id": "khotoot_jadida/mansouriya_2/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "موقف المنصوريه",
       "to": "مساكن دهشور",
       "page": 5,
       "values": {
        "vehicles": 96
       },
       "id": "khotoot_jadida/mansouriya_2/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "موقف المنصوريه",
       "to": "حزرا",
       "page": 5,
       "values": {
        "vehicles": 13
       },
       "id": "khotoot_jadida/mansouriya_2/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "موقف المنصوريه",
       "to": "السلام",
       "page": 5,
       "values": {
        "vehicles": 11
       },
       "id": "khotoot_jadida/mansouriya_2/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "موقف المنصوريه",
       "to": "بني سويف",
       "page": 5,
       "values": {
        "vehicles": 233
       },
       "id": "khotoot_jadida/mansouriya_2/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "موقف المنصوريه",
       "to": "المنيا",
       "page": 5,
       "values": {
        "vehicles": 82
       },
       "id": "khotoot_jadida/mansouriya_2/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "موقف المنصوريه",
       "to": "الفيوم",
       "page": 5,
       "values": {
        "vehicles": 482
       },
       "id": "khotoot_jadida/mansouriya_2/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "موقف المنصوريه",
       "to": "ابشواي",
       "page": 5,
       "values": {
        "vehicles": 239
       },
       "id": "khotoot_jadida/mansouriya_2/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "موقف المنصوريه",
       "to": "طاميه",
       "page": 5,
       "values": {
        "vehicles": 89
       },
       "id": "khotoot_jadida/mansouriya_2/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "from": "موقف المنصوريه",
       "to": "سنهور",
       "page": 5,
       "values": {
        "vehicles": 84
       },
       "id": "khotoot_jadida/mansouriya_2/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "from": "موقف المنصوريه",
       "to": "حزرا/اللاهون",
       "page": 5,
       "values": {
        "vehicles": 39
       },
       "id": "khotoot_jadida/mansouriya_2/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 12,
       "from": "موقف المنصوريه",
       "to": "المنصوره",
       "page": 5,
       "values": {
        "vehicles": 20
       },
       "id": "khotoot_jadida/mansouriya_2/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 13,
       "from": "موقف المنصوريه",
       "to": "كفر الشيخ",
       "page": 5,
       "values": {
        "vehicles": 22
       },
       "id": "khotoot_jadida/mansouriya_2/13",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 14,
       "from": "موقف المنصوريه",
       "to": "سوهاج",
       "page": 5,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/mansouriya_2/14",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 15,
       "from": "موقف المنصوريه",
       "to": "الزقازيق",
       "page": 5,
       "values": {
        "vehicles": 20
       },
       "id": "khotoot_jadida/mansouriya_2/15",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 16,
       "from": "موقف المنصوريه",
       "to": "بنها",
       "page": 5,
       "values": {
        "vehicles": 9
       },
       "id": "khotoot_jadida/mansouriya_2/16",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "wahat",
     "title": "الخطوط التي تعمل من مركز ومدينة الواحات البحريه كارتة مجمعه",
     "pages": [
      6
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 47
     },
     "rowsSum": 6,
     "rows": [
      {
       "no": 1,
       "from": "موقف الفيوم",
       "to": "الواحات البحريه",
       "page": 6,
       "values": {
        "vehicles": 17
       },
       "id": "khotoot_jadida/wahat/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "correctedFrom": {
        "from": "الواحات البحريه",
        "to": "الفيوم"
       },
       "fieldCorrections": [
        {
         "field": "from,to",
         "from": "الواحات البحريه -> الفيوم",
         "to": "موقف الفيوم -> الواحات البحريه",
         "evidence": "صفحة 6: خانة «من» تطبع «موقف الفيوم» وخانة «الى» تطبع «الواحات البحريه». القراءة السابقة عكست الخانتين في هذا السطر وحده؛ الأسطر 2-6 في الجدول نفسه مطابقة.",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 2,
       "from": "موقف الفيوم",
       "to": "سمالوط",
       "page": 6,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/wahat/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "الواحات البحريه",
       "to": "بني مزار",
       "page": 6,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/wahat/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "الواحات البحريه",
       "to": "المنيا",
       "page": 6,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/wahat/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "الواحات البحريه",
       "to": "ابوقرقاص",
       "page": 6,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/wahat/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "ميدان الجيزه",
       "to": "الفيوم",
       "page": 6,
       "values": {
        "vehicles": 25
       },
       "id": "khotoot_jadida/wahat/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "october",
     "title": "الخطوط التابعة لمحافظة 6 اكتوبر سابقا تم اضافتها بعد ضم مدينة 6 اكتوبر",
     "pages": [
      7
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 291
     },
     "rowsSum": 12,
     "rows": [
      {
       "no": 1,
       "from": "6اكتوبر",
       "to": "طنطا",
       "page": 7,
       "values": {
        "vehicles": 100
       },
       "id": "khotoot_jadida/october/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "6اكتوبر",
       "to": "المنصوره",
       "page": 7,
       "values": {
        "vehicles": 60
       },
       "id": "khotoot_jadida/october/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "6اكتوبر",
       "to": "رمسيس",
       "page": 7,
       "values": {
        "vehicles": 72
       },
       "id": "khotoot_jadida/october/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "6اكتوبر",
       "to": "تحرير",
       "page": 7,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/october/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "6اكتوبر",
       "to": "حلوان",
       "page": 7,
       "values": {
        "vehicles": 4
       },
       "id": "khotoot_jadida/october/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "6اكتوبر",
       "to": "ملوي",
       "page": 7,
       "values": {
        "vehicles": 4
       },
       "id": "khotoot_jadida/october/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "6اكتوبر",
       "to": "سوهاج",
       "page": 7,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/october/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "6اكتوبر",
       "to": "اسيوط",
       "page": 7,
       "values": {
        "vehicles": 40
       },
       "id": "khotoot_jadida/october/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "6اكتوبر",
       "to": "بني سويف",
       "page": 7,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/october/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "from": "6اكتوبر",
       "to": "بني مزار",
       "page": 7,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/october/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "from": "6اكتوبر",
       "to": "سمالوط",
       "page": 7,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/october/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 12,
       "from": "6اكتوبر",
       "to": "ابوقرقاص",
       "page": 7,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/october/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "badrasheen",
     "title": "الخطوط التي تعمل من مركز ومدينة البدرشين كارتة مجمعه",
     "pages": [
      8
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 200
     },
     "rowsSum": 8,
     "rows": [
      {
       "no": 1,
       "from": "المنيب",
       "to": "البدرشين",
       "page": 8,
       "values": {
        "vehicles": 126
       },
       "id": "khotoot_jadida/badrasheen/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "البدرشين",
       "to": "التبين",
       "page": 8,
       "values": {
        "vehicles": 8
       },
       "id": "khotoot_jadida/badrasheen/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "البدرشين",
       "to": "سقاره",
       "page": 8,
       "values": {
        "vehicles": 12
       },
       "id": "khotoot_jadida/badrasheen/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "سقاره",
       "to": "المريوطيه",
       "page": 8,
       "values": {
        "vehicles": 34
       },
       "id": "khotoot_jadida/badrasheen/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "ابوصير",
       "to": "المريوطيه",
       "page": 8,
       "values": {
        "vehicles": 11
       },
       "id": "khotoot_jadida/badrasheen/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "البدرشين",
       "to": "مزغونه",
       "page": 8,
       "values": {
        "vehicles": 4
       },
       "id": "khotoot_jadida/badrasheen/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "البدرشين",
       "to": "دهشور",
       "page": 8,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/badrasheen/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "from": "البدرشين",
       "to": "الشنباب",
       "page": 8,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/badrasheen/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "awsim",
     "title": "الخطوط التي تعمل من مركز ومدينة اوسيم",
     "pages": [
      9
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 58
     },
     "rowsSum": 6,
     "rows": [
      {
       "no": 1,
       "from": "أوسيم",
       "to": "كيت كات",
       "page": 9,
       "values": {
        "vehicles": 10
       },
       "id": "khotoot_jadida/awsim/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "البراجيل",
       "to": "كيت كات",
       "page": 9,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/awsim/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "كفر حكيم",
       "to": "كيت كات",
       "page": 9,
       "values": {
        "vehicles": 15
       },
       "id": "khotoot_jadida/awsim/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "بشتيل",
       "to": "كيت كات",
       "page": 9,
       "values": {
        "vehicles": 24
       },
       "id": "khotoot_jadida/awsim/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "المنصورية",
       "to": "كيت كات",
       "page": 9,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/awsim/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "أوسيم",
       "to": "الوراق",
       "page": 9,
       "values": {
        "vehicles": 5
       },
       "id": "khotoot_jadida/awsim/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "qanater",
     "title": "الخطوط التي تعمل من مركز ومدينة منشأة القناطر",
     "pages": [
      9,
      10
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 14
     },
     "rowsSum": 4,
     "rows": [
      {
       "no": 1,
       "from": "المطبعة",
       "to": "منشأة القناطر",
       "page": 9,
       "values": {
        "vehicles": 7
       },
       "id": "khotoot_jadida/qanater/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "المطبعة",
       "to": "وردان",
       "page": 9,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/qanater/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "منشأة القناطر",
       "to": "القناطر الخيرية",
       "page": 9,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/qanater/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "منشأة القناطر",
       "to": "تكلا",
       "page": 10,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/qanater/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "misc",
     "title": "الخطوط التي تعمل منوعة كارتة مجمعه",
     "pages": [
      10
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 150
     },
     "rowsSum": 6,
     "rows": [
      {
       "no": 1,
       "from": "شبرامنت",
       "to": "مريوطيه",
       "page": 10,
       "values": {
        "vehicles": 51
       },
       "id": "khotoot_jadida/misc/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "كرداسه",
       "to": "مريوطيه",
       "page": 10,
       "values": {
        "vehicles": 32
       },
       "id": "khotoot_jadida/misc/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "زغلول",
       "to": "زاوية ابومسلم",
       "page": 10,
       "values": {
        "vehicles": 17
       },
       "id": "khotoot_jadida/misc/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "ناهيا",
       "to": "بولاق الدكرور",
       "page": 10,
       "values": {
        "vehicles": 17
       },
       "id": "khotoot_jadida/misc/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "كرداسه",
       "to": "مشعل",
       "page": 10,
       "values": {
        "vehicles": 8
       },
       "id": "khotoot_jadida/misc/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "ابورواش",
       "to": "المنطقه الصناعيه",
       "page": 10,
       "values": {
        "vehicles": 25
       },
       "id": "khotoot_jadida/misc/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "ayat",
     "title": "الخطوط التي تعمل من مركز ومدينة العياط كارتة مجمعه",
     "pages": [
      11
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 57
     },
     "rowsSum": 6,
     "rows": [
      {
       "no": 1,
       "from": "المنيب",
       "to": "العياط",
       "page": 11,
       "values": {
        "vehicles": 23
       },
       "id": "khotoot_jadida/ayat/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "العياط",
       "to": "حزرا",
       "page": 11,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/ayat/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "العياط",
       "to": "المتابيا",
       "page": 11,
       "values": {
        "vehicles": 8
       },
       "id": "khotoot_jadida/ayat/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "العياط",
       "to": "التبين",
       "page": 11,
       "values": {
        "vehicles": 14
       },
       "id": "khotoot_jadida/ayat/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "العياط",
       "to": "حلوان",
       "page": 11,
       "values": {
        "vehicles": 7
       },
       "id": "khotoot_jadida/ayat/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "العياط",
       "to": "برنشت",
       "page": 11,
       "values": {
        "vehicles": 2
       },
       "id": "khotoot_jadida/ayat/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "saf",
     "title": "الخطوط التي تعمل من مركز ومدينة الصف",
     "pages": [
      11,
      12
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 113
     },
     "rowsSum": 4,
     "rows": [
      {
       "no": 1,
       "from": "المنيب",
       "to": "الصف",
       "page": 12,
       "values": {
        "vehicles": 101
       },
       "id": "khotoot_jadida/saf/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "الصف",
       "to": "الديسي",
       "page": 12,
       "values": {
        "vehicles": 3
       },
       "id": "khotoot_jadida/saf/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "الصف",
       "to": "حلوان",
       "page": 12,
       "values": {
        "vehicles": 1
       },
       "id": "khotoot_jadida/saf/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "الصف",
       "to": "الصالح",
       "page": 12,
       "values": {
        "vehicles": 8
       },
       "id": "khotoot_jadida/saf/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "fayoum",
     "title": "خطوط محافظة الفيوم ومراكزها",
     "pages": [
      12,
      13
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات المشتركة"
      }
     ],
     "printedTotals": {
      "vehicles": 1247
     },
     "rowsSum": 10,
     "rows": [
      {
       "no": 1,
       "from": "المنيب",
       "to": "الفيوم",
       "page": 12,
       "values": {
        "vehicles": 100
       },
       "id": "khotoot_jadida/fayoum/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "المنيب",
       "to": "طاميه",
       "page": 12,
       "values": {
        "vehicles": 21
       },
       "id": "khotoot_jadida/fayoum/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "المنيب",
       "to": "سنهور",
       "page": 12,
       "values": {
        "vehicles": 5
       },
       "id": "khotoot_jadida/fayoum/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "المنيب",
       "to": "ابشواي",
       "page": 12,
       "values": {
        "vehicles": 187
       },
       "id": "khotoot_jadida/fayoum/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "م الجيزه",
       "to": "الفيوم",
       "page": 12,
       "values": {
        "vehicles": 25
       },
       "id": "khotoot_jadida/fayoum/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "ارض اللواء",
       "to": "الفيوم",
       "page": 12,
       "values": {
        "vehicles": 13
       },
       "id": "khotoot_jadida/fayoum/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "موقف المنصوريه",
       "to": "الفيوم",
       "page": 12,
       "values": {
        "vehicles": 485
       },
       "id": "khotoot_jadida/fayoum/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "from": "موقف المنصوريه",
       "to": "ابشواي",
       "page": 13,
       "values": {
        "vehicles": 239
       },
       "id": "khotoot_jadida/fayoum/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "from": "موقف المنصوريه",
       "to": "طاميه",
       "page": 13,
       "values": {
        "vehicles": 88
       },
       "id": "khotoot_jadida/fayoum/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "from": "موقف المنصوريه",
       "to": "سنهور",
       "page": 13,
       "values": {
        "vehicles": 84
       },
       "id": "khotoot_jadida/fayoum/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    }
   ],
   "corrections": [
    {
     "field": "from",
     "table": "menib_dawahi",
     "rows": [
      18,
      19,
      20
     ],
     "was": "محطة المنيب في الأسطر الثلاثة",
     "printed": "منيب (18، 19) والمنيب (20)",
     "note": "قص خانة «من» عند 600 نقطة/بوصة من صفحة 2: الصفوف 16 و17 تطبع «محطة المنيب»، والصفوف 18 و19 تطبع «منيب»، والصف 20 يطبع «المنيب» (z-kj-p2from.png)."
    },
    {
     "field": "from",
     "table": "sabah_mansouriya",
     "rows": [
      1,
      2,
      3,
      4
     ],
     "was": "موقف الصباح (من عنوان الجدول)",
     "printed": "موقف مريوطيه (من خانة «من» في كل سطر)",
     "note": "قص خانة «من» في جدول موقف الصباح عند 1.8x من صفحة 3: الخانة تطبع «موقف مريوطيه» في الأسطر الأربعة، وعنوان الجدول وحده يقول «موقف الصباح». القراءة السابقة أخذت الاسم من العنوان لا من الخانة."
    },
    {
     "field": "to",
     "table": "sabah_mansouriya",
     "rows": [
      1
     ],
     "was": "هايز محور/زايد",
     "printed": "هاير محور/زايد",
     "note": "قص عند 600 نقطة/بوصة من صفحة 3 (z-kj-haiz600.png): الحرف الأخير ر بلا نقطة فوقه، والمطبوعة «هاير محور/زايد». الاسم الشائع للمحور «هايز»، والمحمول هو المطبوع مع هذه الملاحظة."
    },
    {
     "field": "from,to",
     "table": "wahat",
     "rows": [
      1
     ],
     "was": "الواحات البحريه -> الفيوم",
     "printed": "موقف الفيوم -> الواحات البحريه",
     "note": "الخانتان معكوستان في المحمول لهذا السطر وحده. الأرقام لم تتغير."
    },
    {
     "field": "notes",
     "table": "mansouriya_2",
     "rows": [
      3
     ],
     "was": "—",
     "printed": "خانة «الى» تطبع «حزرا/» بشرطة مائلة زائدة",
     "note": "لم تُنقل الشرطة المائلة إلى القيمة: القيمة «حزرا» وهي الاسم نفسه المطبوع في السطر 11 «حزرا/اللاهون». فرق طباعي لا اسم مختلف."
    },
    {
     "field": "totals",
     "table": "all",
     "rows": [],
     "was": "—",
     "printed": "كل جداول المستند الـ14 تطبع إجماليًا، وكلها مطابقة لمجاميع صفوفها",
     "note": "منيب ضواحي 1487، ارض اللواء 241، موقف الصباح 43، المنصورية 1 751، المنصورية 2 1456، الواحات 47، 6 اكتوبر 291، البدرشين 200، اوسيم 58، منشأة القناطر 14، منوعة 150، العياط 57، الصف 113، الفيوم 1247. هذا هو التحقق من جهة المستند على كل صف في هذا المستند."
    },
    {
     "field": "to",
     "table": "menib_dawahi",
     "rows": [
      20
     ],
     "was": "هايز الشيخ زايد",
     "printed": "هاير الشيخ زايد",
     "note": "الصفحة 2 تطبع «هاير الشيخ زايد» بلا نقطة على الحرف الأخير (قص 600 نقطة/بوصة). القيمة صُححت، وأُضيف «هايز الشيخ زايد» في searchAliases ليجدها من يكتب الرسم الشائع، ومسجل في aliasNote."
    }
   ]
  },
  {
   "id": "mawqaf_mahwar",
   "title": "موقف السرفيس الداخلي (موقف اسفل المحور)",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D9%85%D9%88%D9%82%D9%81%20%D8%A7%D8%B3%D9%81%D9%84%20%D8%A7%D9%84%D9%85%D8%AD%D9%88%D8%B1.pdf",
   "sourceMd5": "6ca7713899c69c5a1f10c1c23214c593",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (سطر المصدر مطبوع في صفحة 2)",
   "pages": 2,
   "tables": [
    {
     "id": "mahwar_inside",
     "title": "الخطوط التي تعمل من موقف اسفل المحور الي طريق اسكندريه",
     "pages": [
      1
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": {
      "vehicles": 259
     },
     "rowsSum": 7,
     "rows": [
      {
       "no": 1,
       "from": "موقف اسفل المحور",
       "to": "النوباريه",
       "page": 1,
       "values": {
        "vehicles": 71
       },
       "id": "mawqaf_mahwar/mahwar_inside/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "موقف اسفل المحور",
       "to": "اسكندريه",
       "page": 1,
       "values": {
        "vehicles": 77
       },
       "id": "mawqaf_mahwar/mahwar_inside/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "from": "موقف اسفل المحور",
       "to": "السادات",
       "page": 1,
       "values": {
        "vehicles": 52
       },
       "id": "mawqaf_mahwar/mahwar_inside/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "موقف اسفل المحور",
       "to": "كيلو 40",
       "page": 1,
       "values": {
        "vehicles": 13
       },
       "id": "mawqaf_mahwar/mahwar_inside/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "موقف الحصري",
       "to": "اسكندريه",
       "page": 1,
       "values": {
        "vehicles": 32
       },
       "id": "mawqaf_mahwar/mahwar_inside/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "from": "اسفل المحور",
       "to": "مشروع مستقبل مصر",
       "page": 1,
       "values": {
        "vehicles": 7
       },
       "id": "mawqaf_mahwar/mahwar_inside/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "from": "اسفل المحور",
       "to": "وادي النطرون",
       "page": 1,
       "values": {
        "vehicles": 7
       },
       "id": "mawqaf_mahwar/mahwar_inside/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "menib_saeed",
     "title": "الخطوط التي تعمل من محطة المنيب",
     "pages": [
      1,
      2
     ],
     "columns": [
      {
       "key": "microbus",
       "label": "ميكروباص"
      },
      {
       "key": "peugeot",
       "label": "بيجو"
      },
      {
       "key": "total",
       "label": "الاجمالي"
      }
     ],
     "printedTotals": {
      "microbus": 1576,
      "peugeot": 913,
      "total": 2489
     },
     "rowsSum": 5,
     "rows": [
      {
       "no": 1,
       "from": "محطة المنيب",
       "to": "قنا",
       "page": 1,
       "values": {
        "microbus": 7,
        "peugeot": 352,
        "total": 359
       },
       "id": "mawqaf_mahwar/menib_saeed/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "from": "محطة المنيب",
       "to": "سوهاج",
       "page": 1,
       "values": {
        "microbus": 846,
        "peugeot": 267,
        "total": 1113
       },
       "id": "mawqaf_mahwar/menib_saeed/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "printedPeugeot": "367",
       "arithmeticNote": "خانة البيجو في هذا السطر تطبع «367»، لكن إجمالي السطر المطبوع «1113» وإجمالي عمود البيجو المطبوع «913» لا يستقيمان إلا بـ«267» (846+267=1113، ومجموع العمود 352+267+205+34+55=913). المحمول 267، والمطبوع في الخانة محفوظ في printedPeugeot. تعارض داخل المستند نفسه، لا خطأ قراءة."
      },
      {
       "no": 3,
       "from": "محطة المنيب",
       "to": "أسيوط",
       "page": 1,
       "values": {
        "microbus": 550,
        "peugeot": 205,
        "total": 755
       },
       "id": "mawqaf_mahwar/menib_saeed/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "from": "محطة المنيب",
       "to": "ديروط",
       "page": 2,
       "values": {
        "microbus": 74,
        "peugeot": 34,
        "total": 108
       },
       "id": "mawqaf_mahwar/menib_saeed/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "from": "محطة المنيب",
       "to": "القوصيه",
       "page": 2,
       "values": {
        "microbus": 99,
        "peugeot": 55,
        "total": 154
       },
       "id": "mawqaf_mahwar/menib_saeed/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "printedTotal": "155",
       "arithmeticNote": "خانتا هذا السطر تطبعان 99 و55، ومجموعهما 154، وخانة الإجمالي في السطر تطبع «155». إجمالي عمود الميكروباص المطبوع 1576 وإجمالي عمود البيجو المطبوع 913 مطابقان لمجاميع الخانات، ومجموعهما 2489 هو الإجمالي العام المطبوع، وهو يستلزم 154 لهذا السطر: مجموع إجماليات الأسطر المطبوعة 359+1113+755+108+155 = 2490، أي واحدًا فوق الإجمالي العام. المحمول 154، والمطبوع في الخانة محفوظ في printedTotal. تعارض داخل المستند، لا خطأ قراءة.",
       "fieldCorrections": [
        {
         "field": "values.total",
         "from": "155",
         "to": "154",
         "evidence": "99+55=154، والإجماليان المطبوعان 1576 و913 ومجموعهما 2489 يستلزمون 154؛ خانة الإجمالي في السطر تطبع 155. المطبوع محفوظ في printedTotal.",
         "readAt": "2026-12-06"
        }
       ]
      }
     ],
     "anomalies": [
      {
       "row": 5,
       "column": "total",
       "printed": 155,
       "columnsSum": 154,
       "note": "المستند يطبع 155 في خانة الإجمالي للصف الخامس (القوصيه: ميكروباص 99 + بيجو 55 = 154)، وإجماليه العام المطبوع 2489 متوافق مع 154 لا مع 155. القيمة محفوظة كما هي مطبوعة، والفرق مسجل هنا ولم يُصحح."
      }
     ]
    }
   ],
   "corrections": [
    {
     "field": "values.peugeot",
     "table": "menib_saeed",
     "rows": [
      2
     ],
     "was": "غير مسجل",
     "printed": "الخانة تطبع 367، والمجاميع المطبوعة تستلزم 267",
     "note": "تعارضان داخل المستند لا خطأ قراءة. (1) سطر سوهاج: خانة البيجو تطبع 367، وإجمالي السطر 1113 وإجمالي عمود البيجو 913 يستقيمان بـ267 فقط. (2) سطر القوصيه: الخانتان 99 و55 مجموعهما 154، وخانة الإجمالي تطبع 155، ومجموع إجماليات الأسطر 2490 مقابل الإجمالي العام المطبوع 2489. المحمول في السطرين هو ما تشهده له المجاميع المطبوعة (267 و154)، والمطبوع في الخانتين محفوظ في printedPeugeot و printedTotal. أرقام المستند الأخرى مطابقة: جدول المحور 7 صفوف وإجماليه 259 = مجموع الصفوف؛ وإجمالي عمود الميكروباص 1576 وإجمالي عمود البيجو 913 مطابقان لمجاميع خاناتهما."
    }
   ]
  },
  {
   "id": "sharekat",
   "title": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
   "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (سطر المصدر مطبوع في آخر صفحة)",
   "pages": 9,
   "totalsPrinted": false,
   "totalsNote": "هذا المستند لا يطبع أي إجمالي: لا إجمالي للجدول ولا للشركة ولا للوثيقة. لذلك لا يوجد تحقق من جهة المستند على نقل هذه الصفوف (بخلاف مستندَي «خطوط سير جديدة للسرفيس» و«موقف اسفل المحور» اللذين يطبعان إجمالياتهما). القراءة الثانية بالعين لكل صفحة هي التحقق الوحيد المتاح لهذه الصفوف.",
   "companyLabelNote": "اسم الشركة يُطبع مرة واحدة فوق أول جدول لها، وأرقام الصفوف تعود إلى 1 عند كل شركة جديدة؛ استمرار الترقيم 1..46 في جداول «الشركة الاهليه» عبر الصفحات 2-6 هو ما يجعلها شركة واحدة لا سبع شركات بلا اسم.",
   "repeats": [
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 13,
     "repeatsNo": 8
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 14,
     "repeatsNo": 9
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 15,
     "repeatsNo": 10
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 16,
     "repeatsNo": 11
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 17,
     "repeatsNo": 12
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 22,
     "repeatsNo": 21
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 23,
     "repeatsNo": 21
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 27,
     "repeatsNo": 24
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 28,
     "repeatsNo": 25
    },
    {
     "company": "الشركة الاهليه للنقل الجماعى",
     "no": 29,
     "repeatsNo": 26
    }
   ],
   "tables": [
    {
     "id": "esraa",
     "title": "شركة الاسراء للنقل الجماعى",
     "pages": [
      1,
      2
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 8,
     "sharedCounts": [],
     "rows": [
      {
       "no": 1,
       "route": "العمرانيه – جامعة القاهره – القصر العينى – لسيده زينب – احمد ماهر – باب الخلق – اول الميلاند-روكسى – الالف مسكن – مساكن عين شمس - زهراء عين شمس",
       "from": "العمرانيه",
       "to": "زهراء عين شمس",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 12
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/1",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "جامعة القاهره",
        "القصر العينى",
        "لسيده زينب",
        "احمد ماهر",
        "باب الخلق",
        "اول الميلاند",
        "روكسى",
        "الالف مسكن",
        "مساكن عين شمس",
        "زهراء عين شمس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 1,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "toPrinted": "مساكن عين شمس - زهراء عين شمس"
      },
      {
       "no": 2,
       "route": "العمرانيه – ساقية مكى – ام المصريين – تحرير – عبدالمنعم رياض – كورنيش – ك.عرايب – ام بيومى",
       "from": "العمرانيه",
       "to": "ام بيومى",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 19
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/2",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "ساقية مكى",
        "ام المصريين",
        "تحرير",
        "عبدالمنعم رياض",
        "كورنيش",
        "ك.عرابى",
        "ام بيومى"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 2,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.85"
       }
      },
      {
       "no": 3,
       "route": "بشتيل – الزمالك – ش. احمد عرابى – الوكاله – كوبرى 15 مايو – كورنيش النيل – الروض الفرج – ش. شبرا – الخلفاوى – المظلات – عبود – السواح – الاميريه – المطريه – ابن حكم – الحلميه – التجنيد – ألف مسكن – العرب – الجراج – مساكن عين شمس",
       "from": "بشتيل",
       "to": "مساكن عين شمس",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "الزمالك",
        "ش. احمد عرابى",
        "الوكاله",
        "كوبرى 15 مايو",
        "كورنيش النيل",
        "لاروض الفرج",
        "ش. شبرا",
        "الخلفاوى",
        "المظلات",
        "عبود",
        "السواح",
        "الاميريه",
        "المطريه",
        "ابن حكم",
        "الحلميه",
        "التجنيد",
        "ألف مسكن",
        "العرب",
        "الجراج",
        "مساكن عين شمس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 3,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.87"
       }
      },
      {
       "no": 4,
       "route": "العمرانيه – ام المصريين – ميدان الجيزه – جامعة القاهره – لبقصر العينى – معهد الاورام – كوبرى الطبى – السيده زينب – احمد ماهر – الحض المرصود – باب الخلق – جامع لبنات – العتبه",
       "from": "العمرانيه",
       "to": "العتبه",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 7
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/4",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "ام المصريين",
        "ميدان الجيزه",
        "جامعة القاهره",
        "لبقصر العينى",
        "معهد الاورام",
        "كوبرى الطيبى",
        "السيده زينب",
        "احمد ماهر",
        "الحض المرصود",
        "باب الخلق",
        "جامع لبنات",
        "العتبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 4,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.91"
       }
      },
      {
       "no": 5,
       "route": "بشتيل – كوبرى احمد عرابى – البطل احمد عبدالعزيز – الدقى – جامعة القاهره – ميدان الجيزه – شارع الهرم – العمرانيه",
       "from": "بشتيل",
       "to": "العمرانيه",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 7
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/5",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "كوبرى احمد عرابى",
        "البطل احمد عبدالعزيز",
        "الدقى",
        "جامعة القاهره",
        "ميدان الجيزه",
        "شارع الهرم",
        "العمرانيه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 5,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 6,
       "route": "ميدان الجيزه – شارع فيصل – اسكان الشباب بالرمايه",
       "from": "ميدان الجيزه",
       "to": "اسكان الشباب بالرمايه",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 4
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/6",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "ميدان الجيزه",
        "شارع فيصل",
        "اسكان الشباب بالرمايه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 6,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 7,
       "route": "زنين – ش. العشرين – كوبرى ثروت – باب تجاره – جامعة القاهره – الدقى – ش. التحرير – الكورنيش – كوبرى اكتوبر – اسعاف – رمسيس – غمره – الدمرداش – العباسيه – صلاح سالم – ش. الطيران – رابعه – طريق النصر – طيبه مول – أول عباس العقاد – أول مكرم عبيد – سيتى ستارز – احمد فخرى – النادى الاهلى – مدينة الامل (عزبة الهجانة) – الكيلو 4.5",
       "from": "زنين",
       "to": "الكيلو 4.5",
       "endpointsDerived": true,
       "pages": [
        1
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/esraa/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "ش. العشرين",
        "كوبرى ثروت",
        "باب تجاره",
        "جامعة القاهره",
        "الدقى",
        "ش. التحرير",
        "الكورنيش",
        "كوبرى اكتوبر",
        "اسعاف",
        "رمسيس",
        "غمره",
        "الدمرداش",
        "العباسيه",
        "صلاح سالم",
        "ش. الطيران",
        "رابعه",
        "طريق النصر",
        "طيبه مول",
        "اول عباس العقاد",
        "أول مكرم عبيد",
        "سيتي ستارز",
        "احمد فخرى",
        "النادى الاهلى",
        "مدينة الامل (عزبة الهجانة)",
        "الكيلو 4.5"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 7,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.86"
       },
       "nameCorrections": [
        {
         "from": "زينين",
         "to": "زنين",
         "page": 1,
         "evidence": "page 1 row 7 prints زنين, not زينين (rendered at 300 dpi, /downloads/giza2/chk-p1-r7-first.png)",
         "readAt": "2026-12-06"
        }
       ],
       "toPrinted": "الكيلو 4.5"
      },
      {
       "no": 8,
       "route": "هضبة الهرم – الرمايه – شارع الهرم – ميدان الجيزه – جامعة القاهره – القصر العينى – ابوالريش – معهد الاورام – معهد السكر – كوبرى الطبى – فم الخليج – السيده زينب – الحوض المرصود – شارع احمد ماهر – جامع البنات – شارع الازهر – العتبه",
       "from": "هضبة الهرم",
       "to": "العتبه",
       "endpointsDerived": true,
       "pages": [
        1,
        2
       ],
       "values": {
        "vehicles": 5
       },
       "vehicleType": "مينى باص",
       "note": "نص الخط يمتد من صفحة 1 إلى صفحة 2؛ الجزء العلوي من صفحة 2 يبدأ بـ«زينب – الحوض المرصود» وهو تكملة لكلمة «السيده» في آخر الصفحة الأولى، فوُصل النص دون فاصل بينهما.",
       "id": "sharekat/esraa/8",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "هضبة الهرم",
        "الرمايه",
        "شارع الهرم",
        "ميدان الجيزه",
        "جامعة القاهره",
        "القصر العينى",
        "ابوالريش",
        "معهد الاورام",
        "معهد السكر",
        "كوبرى الطيبى",
        "فم الخليج",
        "السيده زينب",
        "الحوض المرصود",
        "شارع احمد ماهر",
        "جامع البنات",
        "شارع الازهر",
        "العتبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 1,
        "printedRowNo": 8,
        "companyPrinted": "شركة الاسراء للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.92"
       }
      }
     ]
    },
    {
     "id": "ahlia",
     "title": "الشركة الانجليزية للنقل الجماعى",
     "pages": [
      2,
      3,
      4,
      5,
      6,
      7
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 42,
     "sharedCounts": [
      {
       "fromNo": 31,
       "toNo": 35,
       "printed": "13 مينى باص +",
       "vehicles": 13,
       "vehicleType": "مينى باص"
      },
      {
       "fromNo": 36,
       "toNo": 46,
       "printed": "15 اتوبيس",
       "vehicles": 15,
       "vehicleType": "اتوبيس"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "بشتيل – شارع البطل احمد عبدالعزيز – جامعة القاهره – القصر العينى – شارع بورسعيد – الموسكى – باب الشعريه – الدراسه",
       "from": "بشتيل",
       "to": "الدراسه",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 6
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/1",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع البطل احمد عبدالعزيز",
        "جامعة القاهره",
        "القصر العينى",
        "شارع بورسعيد",
        "الموسكى",
        "باب الشعريه",
        "الدراسه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 1,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 2,
       "route": "الوراق – شارع التحرير – جامعة القاهره – ميدان الجيزه – شارع فيصل – اسكان الشباب بالرمايه",
       "from": "الوراق",
       "to": "اسكان الشباب بالرمايه",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 9
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/2",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الوراق",
        "شارع التحرير",
        "جامعة القاهره",
        "ميدان الجيزه",
        "شارع فيصل",
        "اسكان الشباب بالرمايه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 2,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 3,
       "route": "العمرانيه – الجيزه – التحرير – الكورنيش – دوران شبرا – كتيبم",
       "from": "العمرانيه",
       "to": "كتيبم",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 12
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "الجيزه",
        "التحرير",
        "الكورنيش",
        "دوران شبرا",
        "كتيبم"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 3,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "the stored route ends ختيم where the page prints كتيبم; everything else matches stop for stop",
       "correctedFrom": {
        "route:ختيم": "ختيم",
        "to": "ختيم"
       },
       "routeCorrection2": {
        "readAt": "2026-12-05",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "evidence": "printed page: كتيبم; stored copy had ختيم"
       }
      },
      {
       "no": 4,
       "route": "العمرانيه – ام المصريين – ميدان الجيزه – جامعة القاهره – لبقصر العينى – معهد الاورام – كوبرى الطبى – السيده زينب – احمد ماهر – الحض المرصود – باب الخلق – جامع لبنات – العتبه",
       "from": "العمرانيه",
       "to": "العتبه",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 10
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/4",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "ام المصريين",
        "ميدان الجيزه",
        "جامعة القاهره",
        "لبقصر العينى",
        "معهد الاورام",
        "كوبرى الطيبى",
        "السيده زينب",
        "احمد ماهر",
        "الحض المرصود",
        "باب الخلق",
        "جامع لبنات",
        "العتبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 4,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.91"
       }
      },
      {
       "no": 5,
       "route": "بشتيل – كوبرى احمد عرابى – البطل احمد عبدالعزيز – الدقى – جامعة القاهره – ميدان الجيزه – شارع الهرم – العمرانيه",
       "from": "بشتيل",
       "to": "العمرانيه",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 10
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/5",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "كوبرى احمد عرابى",
        "البطل احمد عبدالعزيز",
        "الدقى",
        "جامعة القاهره",
        "ميدان الجيزه",
        "شارع الهرم",
        "العمرانيه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 5,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 6,
       "route": "هضبة الهرم – الرمايه – شارع الهرم – ميدان الجيزه – جامعة القاهره – القصر العينى – ابوالريش – معهد الاورام – معهد السكر – كوبرى الطبى – فم الخليج – السيده زينب – الحوض المرصود – شارع احمد ماهر – جامع البنات – شارع الازهر – العتبه",
       "from": "هضبة الهرم",
       "to": "العتبه",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 10
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/6",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "هضبة الهرم",
        "الرمايه",
        "شارع الهرم",
        "ميدان الجيزه",
        "جامعة القاهره",
        "القصر العينى",
        "ابوالريش",
        "معهد الاورام",
        "معهد السكر",
        "كوبرى الطيبى",
        "فم الخليج",
        "السيده زينب",
        "الحوض المرصود",
        "شارع احمد ماهر",
        "جامع البنات",
        "شارع الازهر",
        "العتبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 6,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.92"
       }
      },
      {
       "no": 7,
       "route": "زنين – كوبرى ثروت – باب تجاره – ج. القاهره – القصر العينى – كوبرى التبين – ابو الريش – السيده زينب – باب الخلق – م. أحمد ماهر – جامع البنات – الموسكى – باب الشعريه – شارع الجيش – م. عبده باشا – العباسيه – ج. عين شمس – كوبرى القبه – الخليفه المأمون – روكسى المريلاند – هليوبولس – المحكمه – ميدان الحجاز – ألف مسكن – مساكن عين شمس",
       "from": "زنين",
       "to": "مساكن عين شمس",
       "endpointsDerived": true,
       "pages": [
        2
       ],
       "values": {
        "vehicles": 7
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "كوبرى ثروت",
        "باب تجاره",
        "ج. القاهره",
        "القصر العينى",
        "كوبرى التبين",
        "ابو الريش",
        "السيده زينب",
        "باب الخلق",
        "م.أحمد ماهر",
        "جامع البنات",
        "الموسكى",
        "باب الشعريه",
        "شارع الجيش",
        "م. عبده باشا",
        "العباسيه",
        "ج. عين شمس",
        "كوبرى القبه",
        "الخليفه المأمون",
        "روكسى الميلاند",
        "هليوبولس",
        "المحكمه",
        "ميدان الحجاز",
        "ألف مسكن",
        "مساكن عين شمس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 2,
        "printedRowNo": 7,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.85"
       },
       "correctedFrom": {
        "route:زنين": "زنين"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 2,
         "evidence": "page 2 row 7 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p2-2.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 2",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p2-2.png)",
         "readAt": "2026-12-06"
        },
        {
         "field": "stops",
         "from": "الحكمه",
         "to": "المحكمه",
         "page": 2,
         "evidence": "page 2 row 7 prints روكسى المريلاند — هليوبولس — المحكمه — ميدان الحجاز (/downloads/giza2/chk-p2c.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 8,
       "route": "لسيده زينب – احمد ماهر – باب الخلق – اول الميلاند-روكسى – الالف مسكن – مساكن عين شمس - زهراء عين شمس",
       "from": "لسيده زينب",
       "to": "زهراء عين شمس",
       "endpointsDerived": true,
       "pages": [
        3
       ],
       "values": {
        "vehicles": 12
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/8",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "لسيده زينب",
        "احمد ماهر",
        "باب الخلق",
        "اول الميلاند",
        "روكسى",
        "الالف مسكن",
        "مساكن عين شمس",
        "زهراء عين شمس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 3,
        "printedRowNo": 8,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "toPrinted": "مساكن عين شمس - زهراء عين شمس"
      },
      {
       "no": 9,
       "route": "بشتيل – ش. احمد عرابى – ش. البطل احمد عبدالعزيز – جامعة الدول – القصر العينى – ج.القاهره – الدقى – الفلكى – باب اللوق – ش. حسن الاكبر – باب الخلق – البيبان – السيده عائشه – الاباجيه – الاتوستراد – صقر قريش",
       "from": "بشتيل",
       "to": "صقر قريش",
       "endpointsDerived": true,
       "pages": [
        3
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "ش. احمد عرابى",
        "ش. البطل احمد عبدالعزيز",
        "جامعة الدول",
        "القصر العينى",
        "ج.القاهره",
        "الدقى",
        "الفلكى",
        "باب اللوق",
        "ش. حسن الاكبر",
        "باب الخلق",
        "البيبان",
        "السيده عائشه",
        "الاباجيه",
        "الاتوستراد",
        "صقر قريش"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 3,
        "printedRowNo": 9,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.81"
       },
       "nameCorrections": [
        {
         "field": "route",
         "from": "البيان / الاوتوستراد",
         "to": "البيبان / الاباجيه – الاتوستراد",
         "page": "page 3",
         "evidence": "page prints باب الخلق — البيبان — السيده عائشه — الاباجيه — الاتوستراد — صقر قريش",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 10,
       "route": "العمرانيه – الوراق",
       "from": "العمرانيه",
       "to": "الوراق",
       "endpointsDerived": true,
       "pages": [
        3
       ],
       "values": {
        "vehicles": 8
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/10",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "الوراق"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 3,
        "printedRowNo": 10,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 11,
       "route": "الوراق – شارع التحرير – جامعة القاهره – ميدان الجيزه – شارع الهرم – اسكان الشباب بالرمايه",
       "from": "الوراق",
       "to": "اسكان الشباب بالرمايه",
       "endpointsDerived": true,
       "pages": [
        3
       ],
       "values": {
        "vehicles": 4
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/11",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الوراق",
        "شارع التحرير",
        "جامعة القاهره",
        "ميدان الجيزه",
        "شارع الهرم",
        "اسكان الشباب بالرمايه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 3,
        "printedRowNo": 11,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 12,
       "route": "زنين – كوبرى ثروت – باب تجاره – ج. القاهره – القصر العيني – م.عبدالمنعم رياض – اسعاف – رمسيس – غمره – عباسيه – نادى السكه – ج. الازهر – رابعه – التأمين الصحى – الحى السابع – انبى – الحى العاشر – زهراء مدينة نصر – التجمع الاول – الرحاب بوابة 6",
       "from": "زنين",
       "to": "الرحاب بوابه 6",
       "endpointsDerived": true,
       "pages": [
        3
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "كوبرى ثروت",
        "باب تجاره",
        "ج. القاهره",
        "القصر العينى",
        "م.عبدالمنعم رياض",
        "اسعاف",
        "رمسيس",
        "غمره",
        "عباسيه",
        "نادى السكه",
        "ج. الازهر",
        "رابعه",
        "التأمين الصحى",
        "الحى السابع",
        "انبى",
        "الحى العاشر",
        "زهراء مدينة نصر",
        "التجمع الاول",
        "الرحاب بوابه 6"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 3,
        "printedRowNo": 12,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.83"
       },
       "correctedFrom": {
        "route:زنين": "زنين"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 3,
         "evidence": "page 3 row 12 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p3-3.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 3",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p3-3.png)",
         "readAt": "2026-12-06"
        },
        {
         "field": "stops",
         "from": "ابني",
         "to": "انبى",
         "page": "page 3",
         "evidence": "page prints انبى between الحى السابع and الحى العاشر",
         "readAt": "2026-12-06"
        }
       ],
       "toPrinted": "الرحاب بوابة 6"
      },
      {
       "no": 17,
       "route": "زنين – كوبرى ثروت – باب تجاره – ج. القاهره – القصر العيني – م.عبدالمنعم رياض – اسعاف – رمسيس – غمره – عباسيه – نادى السكه – ج. الازهر – رابعه – التأمين الصحى – الحى السابع – انبى – الحى العاشر – زهراء مدينة نصر – التجمع الاول – الرحاب بوابة 6",
       "from": "زنين",
       "to": "الرحاب بوابه 6",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 12 في نفس الجدول.",
       "id": "sharekat/ahlia/17",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "كوبرى ثروت",
        "باب تجاره",
        "ج. القاهره",
        "القصر العينى",
        "م.عبدالمنعم رياض",
        "اسعاف",
        "رمسيس",
        "غمره",
        "عباسيه",
        "نادى السكه",
        "ج. الازهر",
        "رابعه",
        "التأمين الصحى",
        "الحى السابع",
        "انبى",
        "الحى العاشر",
        "زهراء مدينة نصر",
        "التجمع الاول",
        "الرحاب بوابه 6"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 17,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.83"
       },
       "correctedFrom": {
        "route:زنين": "زنين"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 4,
         "evidence": "page 4 row 17 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p4-4.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 4",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p4-4.png)",
         "readAt": "2026-12-06"
        },
        {
         "field": "stops",
         "from": "ابني",
         "to": "انبى",
         "page": "page 4",
         "evidence": "page prints انبى between الحى السابع and الحى العاشر",
         "readAt": "2026-12-06"
        }
       ],
       "toPrinted": "الرحاب بوابة 6"
      },
      {
       "no": 18,
       "route": "صفط اللبن – جامعة الدول – الشوريجى – باب تجاره – ج. القاهره – الدقى – البطل احمد عبدالعزيز – الزمالك – التحرير – اسعاف – رمسيس – القللى – احمد حلمى – سفنكس – ش.شبرا – الخلفاوى – دوران شبرا – المظلات",
       "from": "صفط اللبن",
       "to": "المظلات",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/18",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "جامعة الدول",
        "الشوريجى",
        "باب تجاره",
        "ج. القاهره",
        "الدقى",
        "البطل احمد عبدالعزيز",
        "الزمالك",
        "التحرير",
        "اسعاف",
        "رمسيس",
        "القللى",
        "احمد حلمى",
        "سفنكس",
        "ش.شبرا",
        "الخلفاوى",
        "دوران شبرا",
        "المظلات"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 18,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.92"
       },
       "correctedFrom": {
        "route:الشوربجى": "الشوربجى"
       },
       "nameCorrections": [
        {
         "from": "الشوربجى",
         "to": "الشوريجى",
         "page": 4,
         "evidence": "page 4 row 18 prints الشوريجى (rendered page read at 200 dpi, /downloads/giza2/read-p4-4.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 19,
       "route": "صفط اللبن – زنين – ج. القاهره – القصر العينى – ش. السد – السيده زينب – باب الخلق – م. أحمد ماهر – جامع البنات – الموسكى – باب الشعريه – ش. الجيش – م. عبده باشا – العباسيه – نادى السكه – ج. الازهر – رابعه – أول عباس العقاد – أول مكرم عبيد – مصطفى النحاس – المنهل – التبه",
       "from": "صفط اللبن",
       "to": "التبه",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/19",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "زنين",
        "ج. القاهره",
        "القصر العينى",
        "ش. السد",
        "السيده زينب",
        "باب الخلق",
        "م. أحمد ماهر",
        "جامع البنات",
        "الموسكى",
        "باب الشعريه",
        "ش. الجيش",
        "م. عبده باشا",
        "العباسيه",
        "نادى السكه",
        "ج. الازهر",
        "رابعه",
        "أول عباس العقاد",
        "أول مكرم عبيد",
        "مصطفى النحاس",
        "المنهل",
        "التبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 19,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.89"
       },
       "correctedFrom": {
        "routeFromStops": "صفط اللبن – ... – المنهل – العتبه",
        "to": "العتبه"
       },
       "routeCorrectedFrom": "صفط اللبن – ... – المنهل – العتبه",
       "toCorrectedFrom": "العتبه",
       "routeCorrection": {
        "readAt": "2026-12-05",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "evidence": "sharekat.pdf page 4 row 19, rendered at 300 dpi and read visually (/downloads/giza2/sk-p4-mid.png): the printed route ends المنهل – التبه. العتبه would also be out of order, since the corridor runs عباسيه - رابعه - عباس العقاد - مصطفى النحاس - المنهل, which is مدينة نصر side."
       },
       "nameCorrections": [
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": 4,
         "evidence": "page 4 row 19 prints صفط اللبن — زنين — ج. القاهره (rendered 300 dpi, /downloads/giza2/chk-p4c.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 20,
       "route": "صفط اللبن – القصر العينى – الموسكى – النزهه الجديده",
       "from": "صفط اللبن",
       "to": "النزهه الجديده",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/20",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "القصر العينى",
        "الموسكى",
        "النزهه الجديده"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 20,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 21,
       "route": "صفط اللبن – رمسيس – مساكن أملاطه",
       "from": "صفط اللبن",
       "to": "مساكن أملاطه",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/21",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "رمسيس",
        "مساكن أملاطه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 21,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 22,
       "route": "صفط اللبن – رمسيس – مساكن أملاطه",
       "from": "صفط اللبن",
       "to": "مساكن أملاطه",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 21.",
       "id": "sharekat/ahlia/22",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "رمسيس",
        "مساكن أملاطه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 22,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 23,
       "route": "صفط اللبن – رمسيس – مساكن أملاطه",
       "from": "صفط اللبن",
       "to": "مساكن أملاطه",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 21 و22.",
       "id": "sharekat/ahlia/23",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "صفط اللبن",
        "رمسيس",
        "مساكن أملاطه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 23,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 24,
       "route": "العمرانيه – القصر العينى – رمسيس – العباسيه – رابعه – عباس العقاد – زهراء مدينة نصر – التجمع الاول",
       "from": "العمرانيه",
       "to": "التجمع الاول",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/24",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "القصر العينى",
        "رمسيس",
        "العباسيه",
        "رابعه",
        "عباس العقاد",
        "زهراء مدينة نصر",
        "التجمع الاول"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 24,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 25,
       "route": "زنين – شارع العشرين – كوبرى ثروت – جامعة القاهره – الدقى – شارع التحرير – الكورنيش – كوبرى اكتوبر – مسيس – غمره – الدمرداش – العباسيه – صلاح سالم – شارع الطيران – رابعه – طريق النصر – طيبه مول – أول عباس – اول مكرم – سيتى ستارز – احمد فخرى – النادى الاهلى – مدينة الامل",
       "from": "زنين",
       "to": "مدينة الامل",
       "endpointsDerived": true,
       "pages": [
        4
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/25",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "شارع العشرين",
        "كوبرى ثروت",
        "جامعة القاهره",
        "الدقى",
        "شارع التحرير",
        "كورنيش",
        "كوبرى اكتوبر",
        "مسيس",
        "غمره",
        "الدمرداش",
        "العباسيه",
        "صلاح سالم",
        "شارع الطيران",
        "رابعه",
        "طريق النصر",
        "طيبه مول",
        "اول عباس",
        "اول مكرم",
        "سيتي ستارز",
        "احمد فخرى",
        "النادى الاهلى",
        "مدينة الامل"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 4,
        "printedRowNo": 25,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.88"
       },
       "correctedFrom": {
        "route:زنين": "زنين"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 4,
         "evidence": "page 4 row 25 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p4-4.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 4",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p4-4.png)",
         "readAt": "2026-12-06"
        },
        {
         "field": "stops",
         "from": "اول عباس العقاد",
         "to": "اول عباس",
         "page": "page 4",
         "evidence": "page prints اول عباس and اول مكرم as two short entries; the stops array had expanded them",
         "readAt": "2026-12-06"
        },
        {
         "field": "stops",
         "from": "اول مكرم عبيد",
         "to": "اول مكرم",
         "page": "page 4",
         "evidence": "page prints اول عباس and اول مكرم as two short entries; the stops array had expanded them",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 26,
       "route": "زنين – صفط اللبن – باب تجاره – الشوريجى – البطل احمد عبدالعزيز – مصطفى محمود – جامعة الدول – سفنكس – 15 مايو – التحرير – اسعاف – رمسيس – القللى – شارع النزعه – خلوصى – دوران شبرا – المظلات – كوبرى عرابى – شبرا الخيمه – الوحده العربيه – الملف – جامع ابو الهنا – الفيلا – الشارع الجديد – ابراهيم بك",
       "from": "زنين",
       "to": "ابراهيم بك",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": 5
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/26",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "صفط اللبن",
        "باب تجاره",
        "الشوريجى",
        "البطل احمد عبدالعزيز",
        "مصطفى محمود",
        "جامعة الدول",
        "سفنكس",
        "15 مايو",
        "التحرير",
        "اسعاف",
        "رمسيس",
        "القللى",
        "شارع النزعه",
        "خلوصى",
        "دوران شبرا",
        "المظلات",
        "كوبرى عرابى",
        "شبرا الخيمه",
        "الوحده العربيه",
        "الملف",
        "جامع ابو الهنا",
        "الفيلا",
        "الشارع الجديد",
        "ابراهيم بك"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 26,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "same route, three names damaged in the stored copy; confirmed on page 5",
       "correctedFrom": {
        "route:الشوربجى": "الشوربجى",
        "route:شارع التربعه": "شارع التربعه",
        "route:جامع ابو الحنا": "جامع ابو الحنا",
        "route:زنين": "زنين"
       },
       "routeCorrection2": {
        "readAt": "2026-12-05",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "evidence": "printed page: جامع ابو الهنا; stored copy had جامع ابو الحنا"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 5,
         "evidence": "page 5 row 26 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p5-5.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 5",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p5-5.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 27,
       "route": "العمرانيه – القصر العينى – رمسيس – العباسيه – رابعه – عباس العقاد – زهراء مدينة نصر – التجمع الاول",
       "from": "العمرانيه",
       "to": "التجمع الاول",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 24.",
       "id": "sharekat/ahlia/27",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "العمرانيه",
        "القصر العينى",
        "رمسيس",
        "العباسيه",
        "رابعه",
        "عباس العقاد",
        "زهراء مدينة نصر",
        "التجمع الاول"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 27,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 28,
       "route": "زنين – شارع العشرين – كوبرى ثروت – جامعة القاهره – الدقى – شارع التحرير – الكورنيش – كوبرى اكتوبر – مسيس – غمره – الدمرداش – العباسيه – صلاح سالم – شارع الطيران – رابعه – طريق النصر – طيبه مول – أول عباس – اول مكرم – سيتى ستارز – احمد فخرى – النادى الاهلى – مدينة الامل",
       "from": "زنين",
       "to": "مدينة الامل",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 25.",
       "id": "sharekat/ahlia/28",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "شارع العشرين",
        "كوبرى ثروت",
        "جامعة القاهره",
        "الدقى",
        "شارع التحرير",
        "كورنيش",
        "كوبرى اكتوبر",
        "مسيس",
        "غمره",
        "الدمرداش",
        "العباسيه",
        "صلاح سالم",
        "شارع الطيران",
        "رابعه",
        "طريق النصر",
        "طيبه مول",
        "اول عباس",
        "اول مكرم",
        "سيتي ستارز",
        "احمد فخرى",
        "النادى الاهلى",
        "مدينة الامل"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 28,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.94"
       },
       "correctedFrom": {
        "route:زنين": "زنين"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 5,
         "evidence": "page 5 row 28 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p5-5.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 5",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p5-5.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 29,
       "route": "زنين – صفط اللبن – باب تجاره – الشوريجى – البطل احمد عبدالعزيز – مصطفى محمود – جامعة الدول – سفنكس – 15 مايو – التحرير – اسعاف – رمسيس – القللى – شارع النزعه – خلوصى – دوران شبرا – المظلات – كوبرى عرابى – شبرا الخيمه – الوحده العربيه – الملف – جامع ابو الهنا – الفيلا – الشارع الجديد – ابراهيم بك",
       "from": "زنين",
       "to": "ابراهيم بك",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": 5
       },
       "vehicleType": "مينى باص",
       "note": "مكرر حرفيًا للصف 26.",
       "id": "sharekat/ahlia/29",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "زنين",
        "صفط اللبن",
        "باب تجاره",
        "الشوريجى",
        "البطل احمد عبدالعزيز",
        "مصطفى محمود",
        "جامعة الدول",
        "سفنكس",
        "15 مايو",
        "التحرير",
        "اسعاف",
        "رمسيس",
        "القللى",
        "شارع النزعه",
        "خلوصى",
        "دوران شبرا",
        "المظلات",
        "كوبرى عرابى",
        "شبرا الخيمه",
        "الوحده العربيه",
        "الملف",
        "جامع ابو الهنا",
        "الفيلا",
        "الشارع الجديد",
        "ابراهيم بك"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 29,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "the same route printed again on page 5, with the same three damaged names",
       "correctedFrom": {
        "route:الشوربجى": "الشوربجى",
        "route:شارع التربعه": "شارع التربعه",
        "route:جامع ابو الحنا": "جامع ابو الحنا",
        "route:زنين": "زنين"
       },
       "routeCorrection2": {
        "readAt": "2026-12-05",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "evidence": "printed page: جامع ابو الهنا; stored copy had جامع ابو الحنا"
       },
       "nameCorrections": [
        {
         "from": "زنين",
         "to": "زينين",
         "page": 5,
         "evidence": "page 5 row 29 prints زينين (rendered page read at 200 dpi, /downloads/giza2/read-p5-5.png)",
         "readAt": "2026-12-06",
         "reverted": true
        },
        {
         "field": "stops",
         "from": "زينين",
         "to": "زنين",
         "page": "page 5",
         "evidence": "re-read of the rendered page at 300 dpi: the page prints زنين; the 6 ديسمبر 2026 correction to زينين was wrong and is reverted (/downloads/giza2/chk-p5-5.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 30,
       "route": "امبابه – كوبرى الساحل – دوران شبرا – شارع شبرا – الخلفاوى – المظلات – عبود – السواح – روكسى – الكوربه – صلاح الدين – كوبرى الجلاء – دار الاشاره – مصر للطيران – أملاطه – سيتى سنتر أملاطه – العزبه",
       "from": "امبابه",
       "to": "العزبه",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": 1
       },
       "vehicleType": "مينى باص",
       "id": "sharekat/ahlia/30",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "امبابه",
        "كوبرى الساحل",
        "دوران شبرا",
        "شارع شبرا",
        "الخلفاوى",
        "المظلات",
        "عبود",
        "السواح",
        "روكسى",
        "الكوربه",
        "صلاح الدين",
        "كوبرى الجلاء",
        "دار الاشاره",
        "مصر للطيران",
        "أملاطه",
        "سيتى سنتر أملاطه",
        "العزبه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 30,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.91"
       },
       "nameCorrections": [
        {
         "field": "stops",
         "from": "سيق سنتر أملاطه",
         "to": "سيتى سنتر أملاطه",
         "page": "page 5",
         "evidence": "page prints سيتى سنتر أملاطه",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 31,
       "route": "الشيخ زايد – العباسيه",
       "from": "الشيخ زايد",
       "to": "العباسيه",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "13 مينى باص +",
        "fromNo": 31,
        "toNo": 35,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/31",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الشيخ زايد",
        "العباسيه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 31,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 32,
       "route": "الشيخ زايد – عبدالمنعم رياض",
       "from": "الشيخ زايد",
       "to": "عبدالمنعم رياض",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "13 مينى باص +",
        "fromNo": 31,
        "toNo": 35,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/32",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الشيخ زايد",
        "عبدالمنعم رياض"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 32,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 33,
       "route": "الشيخ زايد – شبرا الخيمه",
       "from": "الشيخ زايد",
       "to": "شبرا الخيمه",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "13 مينى باص +",
        "fromNo": 31,
        "toNo": 35,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/33",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الشيخ زايد",
        "شبرا الخيمه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 33,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 34,
       "route": "الشيخ زايد – جامعة الازهر",
       "from": "الشيخ زايد",
       "to": "جامعة الازهر",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "13 مينى باص +",
        "fromNo": 31,
        "toNo": 35,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/34",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الشيخ زايد",
        "جامعة الازهر"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 34,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 35,
       "route": "الطوابق (كعابيش فيصل) – رمسيس – التجمع الخامس",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "التجمع الخامس",
       "endpointsDerived": true,
       "pages": [
        5
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "13 مينى باص +",
        "fromNo": 31,
        "toNo": 35,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/35",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "رمسيس",
        "التجمع الخامس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 5,
        "printedRowNo": 35,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 36,
       "route": "الطوابق (كعابيش فيصل) – ميدان الجيزه – رمسيس – شبرا الخيمه",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "شبرا الخيمه",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/36",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "ميدان الجيزه",
        "رمسيس",
        "شبرا الخيمه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 36,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 37,
       "route": "الطوابق (كعابيش فيصل) – القصر العينى – طريق النصر – جامعة الازهر – الحى العاشر مدينة نصر",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "الحى العاشر مدينة نصر",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/37",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "القصر العينى",
        "طريق النصر",
        "جامعة الازهر",
        "الحى العاشر مدينة نصر"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 37,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 38,
       "route": "الطوابق (كعابيش فيصل) – القصر العينى – التحرير – رمسيس – شبرا الخيمه",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "شبرا الخيمه",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/38",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "القصر العينى",
        "التحرير",
        "رمسيس",
        "شبرا الخيمه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 38,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 39,
       "route": "الطوابق (كعابيش فيصل) – جامعة عين شمس – مدينة الرحاب",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "مدينة الرحاب",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/39",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "جامعة عين شمس",
        "مدينة الرحاب"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 39,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 40,
       "route": "الطوابق (كعابيش فيصل) – الكيلو 4.5",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "الكيلو 4.5",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/40",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "الكيلو 4.5"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 40,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "same two stops; the stored copy writes الكيلو 4.5 where the page prints الكيلو 4.5, digits only",
       "toPrinted": "الكيلو 4.5"
      },
      {
       "no": 41,
       "route": "هضبة الهرم – ميدان الرمايه – المروطيه – الطالبيه – ميدان الجيزه – جامعة القاهره – الدقى – التحرير – رمسيس – العباسيه – جامعة عين شمس – روكسى – المحكمه – ميدان الحجاز مصر الجديده",
       "from": "هضبة الهرم",
       "to": "ميدان الحجاز مصر الجديده",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/41",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "هضبة الهرم",
        "ميدان الرمايه",
        "المروطيه",
        "الطالبيه",
        "ميدان الجيزه",
        "جامعة القاهره",
        "الدقى",
        "التحرير",
        "رمسيس",
        "العباسيه",
        "جامعة عين شمس",
        "روكسى",
        "المحكمه",
        "ميدان الحجاز مصر الجديده"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 41,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 42,
       "route": "الطوابق (كعابيش فيصل) – ميدان الجيزه – شارع السودان – الكيت كات – كوبرى الساحل – شبرا الخيمه",
       "from": "الطوابق (كعابيش فيصل)",
       "to": "شبرا الخيمه",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/42",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الطوابق (كعابيش فيصل)",
        "ميدان الجيزه",
        "شارع السودان",
        "الكيت كات",
        "كوبرى الساحل",
        "شبرا الخيمه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 42,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 43,
       "route": "بشتيل /مساكن المطار /حسن مهران / احمد عرابي / جراج / كيت كات/ العجوزة / تحرير / الإسعاف/رمسيس/ ش الجمهورية/ عتبة/ باب الشعرية/ميدان الجيش/ العباسية.",
       "from": "بشتيل",
       "to": "العباسيه",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/43",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "مساكن المطار",
        "حسين مهران",
        "احمد عرابى",
        "جراج",
        "كيت كات",
        "العجوزه",
        "تحرير",
        "الإسعاف",
        "رمسيس",
        "ش الجمهورية",
        "عتبة",
        "باب الشعرية",
        "ميدان الجيش",
        "العباسيه"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 43,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.90"
       },
       "toPrinted": "العباسية."
      },
      {
       "no": 44,
       "route": "بشتيل / جامع فلفل / شارع احمد عرابي / مطار امبابة / ميدان.لبنان / ارض اللواء/ بولاق الدكرور / ميدان الدقي / التحرير / الفلكى / احمد ماهر / موسكي / باب الشعرية / الدراسة.",
       "from": "بشتيل",
       "to": "الدراسة",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/44",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "جامع فلفل",
        "شارع احمد عرابى",
        "مطار امبابه",
        "ميدان لبنان",
        "ارض اللواء",
        "بولاق الدكرور",
        "ميدان الدقى",
        "التحرير",
        "الفلكى",
        "احمد ماهر",
        "موسكى",
        "باب الشعرية",
        "الدراسة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 44,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "toPrinted": "الدراسة."
      },
      {
       "no": 45,
       "route": "بشتيل/ شارع احمد عرابي /جامعة الدول / ش البطل احمد عبد العزيز /الدقي / جامعة القاهرة/شارع القصر العيني/ الفلكى/ باب اللوق/التحرير / عبد المنعم رياض /الوكالة/ الكورنيش/ روض الفرج/ دوران شبرا/ الخلفاوي/مظلات/ عبود/ سواح/ الاميرية/ مترو سراي القبة/ روكسى/ الاهرام/ ميدان صلاح الدين /ميدان الإسماعيلية / سفير / م. تريامف / سانت فاتيما / م . الحجار / الكلية الحربية/ النزهة الجديدة.",
       "from": "بشتيل",
       "to": "النزهة الجديدة",
       "endpointsDerived": true,
       "pages": [
        6
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/45",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "جامعة الدول",
        "ش البطل احمد عبد العزيز",
        "الدقى",
        "جامعة القاهرة",
        "شارع القصر العينى",
        "الفلكى",
        "باب اللوق",
        "التحرير",
        "عبد المنعم رياض",
        "الوكالة",
        "الكورنيش",
        "روض الفرج",
        "دوران شبرا",
        "الخلفاوي",
        "مظلات",
        "عبود",
        "سواح",
        "الاميرية",
        "مترو سراي القبة",
        "روكسى",
        "الأهرام",
        "ميدان صلاح الدين",
        "ميدان الإسماعيلية",
        "سفير",
        "م. تريامف",
        "سانت فاتيما",
        "م الحجار",
        "الكلية الحربية",
        "النزهة الجديدة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 45,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "toPrinted": "النزهة الجديدة.",
       "correctedFrom": {
        "stops": [
         "بشتيل",
         "شارع احمد عرابى",
         "جامعة الدول",
         "ش البطل احمد عبد العزيز",
         "الدقى",
         "جامعة القاهرة",
         "شارع القصر العينى",
         "الفلكى",
         "باب اللوق",
         "التحرير",
         "عبد المنعم رياض",
         "الوكالة",
         "الكورنيش",
         "روض الفرج",
         "دوران شبرا",
         "الخلفاوي",
         "مظلات",
         "عبود",
         "سواح",
         "الاميرية",
         "مترو سراي القبة",
         "روكسى",
         "الأهرام",
         "ميدان صلاح الدين",
         "ميدان الإسماعيلية",
         "سفير م. تريامف",
         "سانت فاتيما",
         "م الحجار",
         "الكلية الحربية",
         "النزهة الجديدة"
        ]
       },
       "nameCorrections": [
        {
         "page": 6,
         "printed": "سفير / م. تريامف",
         "stored": "سفير + م. تريامف",
         "evidence": "chk-p6c.png"
        }
       ]
      },
      {
       "no": 46,
       "route": "بشتيل / شارع احمد عرابي / م. سفنكس / المهندسين / الزمالك / كوبري 15 مايو / الوكالة / كورنيش النيل / دوران شبرا / روض الفرج / ش.شبرا / الخلفاوي / مظلات / عبود / سواح / الاميرية / المطرية / ابن الحكم / حلمية / تجنيد / جسر السويس / الف مسكن / عرب جراج / مساكن عين شمس.",
       "from": "بشتيل",
       "to": "مساكن عين شمس",
       "endpointsDerived": true,
       "pages": [
        6,
        7
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "note": "نص الخط يمتد من صفحة 6 إلى صفحة 7؛ الجزء العلوي من صفحة 7 («مسكن / عرب جراج / مساكن عين شمس.») هو تكملة آخر الصفحة السادسة («الف»)، فوُصل النص عليه.",
       "countSpansTable": {
        "printed": "15 اتوبيس",
        "fromNo": 36,
        "toNo": 46,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ahlia/46",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "م. سفنكس",
        "المهندسين",
        "الزمالك",
        "كوبرى 15 مايو",
        "الوكالة",
        "كورنيش النيل",
        "دوران شبرا",
        "روض الفرج",
        "ش.شبرا",
        "الخلفاوي",
        "مظلات",
        "عبود",
        "سواح",
        "الاميرية",
        "المطرية",
        "ابن الحكم",
        "حلمية",
        "تجنيد",
        "جسر السويس",
        "الف مسكن",
        "عرب جراج",
        "مساكن عين شمس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 6,
        "printedRowNo": 46,
        "companyPrinted": "الشركة الانجليزية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.94"
       },
       "toPrinted": "مساكن عين شمس.",
       "correctedFrom": {
        "stops": [
         "بشتيل",
         "شارع احمد عرابى",
         "م. سفنكس",
         "المهندسين",
         "الزمالك",
         "كوبرى 15 مايو",
         "الوكالة",
         "كورنيش النيل",
         "دوران شبرا",
         "روض الفرج",
         "ش.شبرا",
         "خلفاوي",
         "مظلات",
         "عبود",
         "سواح",
         "الاميرية",
         "المطرية",
         "ابن الحكم",
         "حلمية",
         "تجنيد",
         "جسر السويس",
         "الف مسكن",
         "عرب جراج",
         "مساكن عين شمس"
        ]
       },
       "nameCorrections": [
        {
         "page": 6,
         "printed": "خلفاوي",
         "stored": "الخلفاوي",
         "evidence": "chk-p6c.png"
        }
       ]
      }
     ],
     "titleCorrectedFrom": "شركة الاهليه للنقل الجماعى",
     "labelCorrection": {
      "readAt": "2026-12-05",
      "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
      "evidence": "sharekat.pdf page 2, the printed header above the table, rendered at 300 dpi and read visually (/downloads/giza2/sk-p2-label2.png): it reads الشركة الانجليزية للنقل الجماعى. This resolves the label conflict in favour of my read."
     }
    },
    {
     "id": "tv",
     "title": "شركة ال تي في للنقل الجماعي",
     "pages": [
      7
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 3,
     "sharedCounts": [
      {
       "fromNo": 1,
       "toNo": 3,
       "printed": "8 اتوبيس",
       "vehicles": 8,
       "vehicleType": "اتوبيس"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "بشتيل / شارع احمد عرابى/ميدان سفنكس /المهندسين / الزمالك / التحرير / الإسعاف /رمسيس/ غمرة /العباسية/جامعة عين شمس /روكسى/ ش. الاهرام / الكورية / ميدان صلاح الدين / ميدان الإسماعيلية / م . سفير / تريامف /ميدان الحجاز / السيدة خديجة / مساكن شيراتون.",
       "from": "بشتيل",
       "to": "مساكن شيراتون",
       "endpointsDerived": true,
       "pages": [
        7
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "8 اتوبيس",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/tv/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "ميدان سفنكس",
        "المهندسين",
        "الزمالك",
        "التحرير",
        "الإسعاف",
        "رمسيس",
        "غمرة",
        "العباسية",
        "جامعة عين شمس",
        "روكسى",
        "ش. الاهرام",
        "الكورية",
        "ميدان صلاح الدين",
        "ميدان الإسماعيلية",
        "م. سفير",
        "تريامف",
        "ميدان الحجاز",
        "السيدة خديجة",
        "مساكن شيراتون"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 7,
        "printedRowNo": 1,
        "companyPrinted": "شركة ال تي تي للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.93"
       },
       "toPrinted": "مساكن شيراتون.",
       "nameCorrections": [
        {
         "field": "route",
         "from": "ميسيس",
         "to": "رمسيس",
         "page": "page 7",
         "evidence": "page prints الإسعاف/رمسيس/غمرة/العباسية",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 2,
       "route": "بشتيل / شارع احمد عرابي/ميدان سفنكس/المهندسين / الزمالك / التحرير / الإسعاف /رمسيس / غمرة /العباسية/جامعة عين شمس /روكسى/ ش. الاهرام / الكورية / م . صلاح الدين / ميدان الإسماعيلية/ م . سفير / م . تريامف /ميدان الحجاز / الكلية الحربية /موقف السلام العاشر الجديد.",
       "from": "بشتيل",
       "to": "موقف السلام العاشر الجديد",
       "endpointsDerived": true,
       "pages": [
        7
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "8 اتوبيس",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/tv/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "ميدان سفنكس",
        "المهندسين",
        "الزمالك",
        "التحرير",
        "الإسعاف",
        "رمسيس",
        "غمرة",
        "العباسية",
        "جامعة عين شمس",
        "روكسى",
        "ش. الاهرام",
        "الكورية",
        "م. صلاح الدين",
        "ميدان الإسماعيلية",
        "م. سفير",
        "تريامف",
        "ميدان الحجاز",
        "الكلية الحربية",
        "موقف السلام العاشر الجديد"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 7,
        "printedRowNo": 2,
        "companyPrinted": "شركة ال تي تي للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.93"
       },
       "toPrinted": "موقف السلام العاشر الجديد.",
       "nameCorrections": [
        {
         "field": "route",
         "from": "ميسيس",
         "to": "رمسيس",
         "page": "page 7",
         "evidence": "page prints الإسعاف/رمسيس/غمرة/العباسية",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 3,
       "route": "بشتيل/الزمالك/15 مايو/اسعاف/ رمسيس /العباسية/نادى السكة/جامعة الازهر/ رابعة/ أول عباس/ مكرم/مصطفى النحاس/ الحى الثامن /المنهل/جامع السلام/سوق السيارات/ الحى العاشر/ زهراء مدينة نصر / التجمع الاول / اكاديمية الشرطة/الدائري/كايرو فيستيفال/ش التسعين/ الغاز/داون تاون/المستشفى الجوى/الجامعة الامريكية / التجمع الخامس.",
       "from": "بشتيل",
       "to": "التجمع الخامس",
       "endpointsDerived": true,
       "pages": [
        7
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "اتوبيس",
       "countSpansTable": {
        "printed": "8 اتوبيس",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/tv/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "الزمالك",
        "15 مايو",
        "اسعاف",
        "رمسيس",
        "العباسية",
        "نادى السكة",
        "جامعة الازهر",
        "رابعة",
        "أول عباس",
        "مكرم",
        "مصطفى النحاس",
        "الحى الثامن",
        "المنهل",
        "جامع السلام",
        "سوق السيارات",
        "الحى العاشر",
        "زهراء مدينة نصر",
        "التجمع الاول",
        "اكاديمية الشرطة",
        "الدائري",
        "كايرو فيستيفال",
        "ش التسعين",
        "الغاز",
        "داون تاون",
        "المستشفى الجوى",
        "الجامعة الامريكية",
        "التجمع الخامس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 7,
        "printedRowNo": 3,
        "companyPrinted": "شركة ال تي تي للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.91"
       },
       "toPrinted": "التجمع الخامس.",
       "nameCorrections": [
        {
         "field": "stops",
         "from": "العاز",
         "to": "الغاز",
         "page": "page 7",
         "evidence": "page prints الغاز between ش التسعين and داون تاون",
         "readAt": "2026-12-06"
        }
       ]
      }
     ]
    },
    {
     "id": "ilarco",
     "title": "شركة ايلاركو للنقل الجماعي",
     "pages": [
      7,
      8
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 3,
     "sharedCounts": [
      {
       "fromNo": 1,
       "toNo": 3,
       "printed": "4 مينى باص",
       "vehicles": 4,
       "vehicleType": "مينى باص"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "بشتيل/معهد القلب/شارع احمد عرابي/سفنكس/مصطفى محمود/ش.البطل احمد عبد العزيز/المصل واللقاح /شارع الثورة/ الدقي/ مديرية امن الجيزة/ جامعة القاهرة/ميدان الجيزة/ ام المصريين/ العمرانية.",
       "from": "بشتيل",
       "to": "العمرانية",
       "endpointsDerived": true,
       "pages": [
        7
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "4 مينى باص",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ilarco/1",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "معهد القلب",
        "شارع احمد عرابى",
        "سفنكس",
        "مصطفى محمود",
        "ش.البطل احمد عبد العزيز",
        "المصل واللقاح",
        "شارع الثورة",
        "الدقى",
        "مديرية امن الجيزة",
        "جامعة القاهرة",
        "ميدان الجيزة",
        "ام المصريين",
        "العمرانية"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 7,
        "printedRowNo": 1,
        "companyPrinted": "شركة ايلاركو للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "toPrinted": "العمرانية."
      },
      {
       "no": 2,
       "route": "بشتيل / شارع احمد عرابي/ميدان سفنكس /الكيت كات/ مسرح البالون/ العجوزة/ مستشفى الشرطة / جامعة القاهرة / الجيزة.",
       "from": "بشتيل",
       "to": "الجيزة",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "4 مينى باص",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ilarco/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "ميدان سفنكس",
        "الكيت كات",
        "مسرح البالون",
        "العجوزة",
        "مستشفى الشرطة",
        "جامعة القاهرة",
        "الجيزة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 2,
        "companyPrinted": "شركة ايلاركو للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.87"
       },
       "toPrinted": "الجيزة.",
       "nameCorrections": [
        {
         "field": "stops",
         "from": "الكت كات",
         "to": "الكيت كات",
         "page": 8,
         "evidence": "page 8 prints الكيت كات (/downloads/giza2/chk-p8top.png)",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 3,
       "route": "بشتيل / شارع احمد عرابي / ش السودان / أرض اللواء /بولاق الدكتور /الجامعة/ شارع فيصل / هضبة الاهرام.",
       "from": "بشتيل",
       "to": "هضبة الاهرام",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "4 مينى باص",
        "fromNo": 1,
        "toNo": 3,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ilarco/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "ش السودان",
        "أرض اللواء",
        "بولاق الدكرور",
        "الجامعة",
        "شارع فيصل",
        "هضبة الاهرام"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 3,
        "companyPrinted": "شركة ايلاركو للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.85"
       },
       "toPrinted": "هضبة الاهرام."
      }
     ]
    },
    {
     "id": "ibrahimia",
     "title": "شركة الابراهيمية للنقل الجماعي",
     "pages": [
      8
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 4,
     "sharedCounts": [
      {
       "fromNo": 1,
       "toNo": 4,
       "printed": "20 مينى باص",
       "vehicles": 20,
       "vehicleType": "مينى باص"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "بشتيل/ البوهي/ سقيل/ القيراطين / منشأة القناطر",
       "from": "بشتيل",
       "to": "منشأة القناطر",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "20 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ibrahimia/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "البوهي",
        "سقيل",
        "القيراطين",
        "منشأة القناطر"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 1,
        "companyPrinted": "شركة الابراهيمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "same five stops; the stored copy separates them with slashes where the page uses dashes",
       "nameCorrections": [
        {
         "field": "route",
         "from": "البهوي",
         "to": "البوهي",
         "page": "page 8",
         "evidence": "page prints البوهي",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 2,
       "route": "بشتيل / شارع احمد عرابي / شارع فيصل / الطوابق / المروطية / ميدان الرماية / البوابات / دريم لاند / مدينة الإنتاج / مول مصر / الإدارة العامة للمرور/ الحي السابع / جهاز مدينة 6 اكتوبر / الحصري / ميدان النجدة / ليلة القدر / الحي السادس",
       "from": "بشتيل",
       "to": "الحي السادس",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "20 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ibrahimia/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "شارع احمد عرابى",
        "شارع فيصل",
        "الطوابق",
        "المروطية",
        "ميدان الرماية",
        "البوابات",
        "دريم لاند",
        "مدينة الإنتاج",
        "مول مصر",
        "الإدارة العامة للمرور",
        "الحي السابع",
        "جهاز مدينة 6 أكتوبر",
        "الحصري",
        "ميدان النجدة",
        "ليلة القدر",
        "الحي السادس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 2,
        "companyPrinted": "شركة الابراهيمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.86"
       },
       "nameCorrections": [
        {
         "field": "route",
         "from": "درب لاند",
         "to": "دريم لاند",
         "page": "page 8",
         "evidence": "page prints دريم لاند",
         "readAt": "2026-12-06"
        }
       ]
      },
      {
       "no": 3,
       "route": "بشتيل / محور كمال عامر / محطة الأتوبيس الترددي / الطالبية/ أرض اللواء / ترعة الزمر / منشأة القناطر",
       "from": "بشتيل",
       "to": "منشأة القناطر",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "20 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ibrahimia/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "محور كمال عامر",
        "محطة الأتوبيس الترددي",
        "الطالبية",
        "أرض اللواء",
        "ترعة الزمر",
        "منشأة القناطر"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 3,
        "companyPrinted": "شركة الابراهيمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 4,
       "route": "بشتيل / الدائرى / نزلة الوراق/ القيراطين/نكلا/ القطا/ وردان/معهد السكة الحديد",
       "from": "بشتيل",
       "to": "معهد السكة الحديد",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "20 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/ibrahimia/4",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "بشتيل",
        "الدائري",
        "نزلة الوراق",
        "القيراطين",
        "نكلا",
        "القطا",
        "وردان",
        "معهد السكة الحديد"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 4,
        "companyPrinted": "شركة الابراهيمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      }
     ]
    },
    {
     "id": "fatimia",
     "title": "شركة الفاطمية للنقل الجماعي",
     "pages": [
      8,
      9
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 5,
     "sharedCounts": [
      {
       "fromNo": 1,
       "toNo": 5,
       "printed": "9 مينى باص",
       "vehicles": 9,
       "vehicleType": "مينى باص"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "المنوات/طريق الصعيد الزراعى/المنيب/ربيع الجيزى/ كوبرى فيصل / جامعة القاهرة / القصر العينى/ التحرير / رمسيس.",
       "from": "المنوات",
       "to": "رمسيس",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "9 مينى باص",
        "fromNo": 1,
        "toNo": 5,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/fatimia/1",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "المنوات",
        "طريق الصعيد الزراعي",
        "المنيب",
        "ربيع الجيزي",
        "كوبري فيصل",
        "جامعة القاهرة",
        "القصر العيني",
        "التحرير",
        "رمسيس"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 1,
        "companyPrinted": "شركة الفاطمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.86"
       },
       "toPrinted": "رمسيس.",
       "correctedFrom": {
        "route": "المنوات/طريق الصعيد الزراعى/المنيب/ربع الجيزى/ كوبرى فيصل / جامعة القاهرة / القصر العينى/ التحرير / رمسيس."
       },
       "nameCorrections": [
        {
         "page": 8,
         "printed": "ربع الجيزى",
         "stored": "ربيع الجيزى",
         "evidence": "z-p8-f1.png"
        }
       ]
      },
      {
       "no": 2,
       "route": "الحوامدية/طريق الصعيد الزراعى / المنيب/ ام المصريين/ الجيزة/ جامعة القاهرة/الملك الصالح/معهد الاورام/معهد السكر/القصر العينى/ تحرير",
       "from": "الحوامدية",
       "to": "تحرير",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "9 مينى باص",
        "fromNo": 1,
        "toNo": 5,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/fatimia/2",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الحوامدية",
        "طريق الصعيد الزراعي",
        "المنيب",
        "ام المصريين",
        "الجيزة",
        "جامعة القاهرة",
        "الملك الصالح",
        "معهد الاورام",
        "معهد السكر",
        "القصر العيني",
        "تحرير"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 2,
        "companyPrinted": "شركة الفاطمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 3,
       "route": "الشيخ عثمان/ ام خنان/طريق الصعيد الزراعى/ المنيب/جامعة القاهرة/القصر العينى /تحرير",
       "from": "الشيخ عثمان",
       "to": "تحرير",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "9 مينى باص",
        "fromNo": 1,
        "toNo": 5,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/fatimia/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الشيخ عثمان",
        "ام خنان",
        "طريق الصعيد الزراعي",
        "المنيب",
        "جامعة القاهرة",
        "القصر العيني",
        "تحرير"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 3,
        "companyPrinted": "شركة الفاطمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       },
       "correctedFrom": {
        "route": "الشيخ عثمان/ ام حنان/طريق الصعيد الزراعى/ المنيب/جامعة القاهرة/القصر العينى /تحرير",
        "stops": [
         "الشيخ عثمان",
         "ام حنان",
         "طريق الصعيد الزراعي",
         "المنيب",
         "جامعة القاهرة",
         "القصر العيني",
         "تحرير"
        ]
       },
       "nameCorrections": [
        {
         "page": 8,
         "printed": "ام حنان",
         "stored": "ام خنان",
         "evidence": "z-p8-f3.png"
        }
       ]
      },
      {
       "no": 4,
       "route": "ابو النمرس/المنيب/الجيزة/جامعة القاهرة",
       "from": "ابو النمرس",
       "to": "جامعة القاهرة",
       "endpointsDerived": true,
       "pages": [
        8
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "9 مينى باص",
        "fromNo": 1,
        "toNo": 5,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/fatimia/4",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "ابو النمرس",
        "المنيب",
        "الجيزة",
        "جامعة القاهرة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 8,
        "printedRowNo": 4,
        "companyPrinted": "شركة الفاطمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      },
      {
       "no": 5,
       "route": "الحوامدية / طريق الصعيد الزراعى / المنيب / ام المصريين / الجيزة / جامعة القاهرة",
       "from": "الحوامدية",
       "to": "جامعة القاهرة",
       "endpointsDerived": true,
       "pages": [
        9
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "9 مينى باص",
        "fromNo": 1,
        "toNo": 5,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/fatimia/5",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "الحوامدية",
        "طريق الصعيد الزراعي",
        "المنيب",
        "ام المصريين",
        "الجيزة",
        "جامعة القاهرة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 9,
        "printedRowNo": 5,
        "companyPrinted": "شركة الفاطمية للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 1.00"
       }
      }
     ]
    },
    {
     "id": "masa",
     "title": "شركة الماسة للنقل الجماعي",
     "pages": [
      9
     ],
     "companyLabelPrinted": true,
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 4,
     "sharedCounts": [
      {
       "fromNo": 1,
       "toNo": 4,
       "printed": "14 مينى باص",
       "vehicles": 14,
       "vehicleType": "مينى باص"
      }
     ],
     "rows": [
      {
       "no": 1,
       "route": "مدينة 15 مايو/العباسية/ مدينة نصر",
       "from": "مدينة 15 مايو",
       "to": "مدينة نصر",
       "endpointsDerived": true,
       "pages": [
        9
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "14 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/masa/1",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "مدينة 15 مايو",
        "العباسية",
        "مدينة نصر"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 9,
        "printedRowNo": 1,
        "companyPrinted": "شركة الماسة للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "same three stops; stored copy uses 15 مايو, printed page uses 15 مايو, digits only",
       "fromPrinted": "مدينة 15 مايو"
      },
      {
       "no": 2,
       "route": "مدينة 15 مايو/ ميدان الجيزة",
       "from": "مدينة 15 مايو",
       "to": "ميدان الجيزة",
       "endpointsDerived": true,
       "pages": [
        9
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "14 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/masa/2",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "مدينة 15 مايو",
        "ميدان الجيزة"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 9,
        "printedRowNo": 2,
        "companyPrinted": "شركة الماسة للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "same two stops; digits only",
       "fromPrinted": "مدينة 15 مايو"
      },
      {
       "no": 3,
       "route": "مدينة 15 مايو/ محكمة حلوان / الكورنيش / شبرا الخيمة ( الشارع الجديد )",
       "from": "مدينة 15 مايو",
       "to": "شبرا الخيمة ( الشارع الجديد )",
       "endpointsDerived": true,
       "pages": [
        9
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "14 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/masa/3",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "مدينة 15 مايو",
        "محكمة حلوان",
        "الكورنيش",
        "شبرا الخيمة ( الشارع الجديد )"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 9,
        "printedRowNo": 3,
        "companyPrinted": "شركة الماسة للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer",
        "matchedToSetRowBy": "printed route text, token-set overlap 0.80"
       },
       "fromPrinted": "مدينة 15 مايو"
      },
      {
       "no": 4,
       "route": "مدينة 15 مايو داخلي",
       "from": "مدينة 15 مايو داخلي",
       "to": "مدينة 15 مايو داخلي",
       "endpointsDerived": true,
       "pages": [
        9
       ],
       "values": {
        "vehicles": null
       },
       "vehicleType": "مينى باص",
       "countSpansTable": {
        "printed": "14 مينى باص",
        "fromNo": 1,
        "toNo": 4,
        "note": "خانة عدد السيارات في المستند مدمجة على الجدول كله، فلا يوجد عدد مستقل لهذا الصف."
       },
       "id": "sharekat/masa/4",
       "sourceCheckedAt": "2026-12-05",
       "currentOperationConfirmed": false,
       "stops": [
        "مدينة 15 مايو داخلي"
       ],
       "endpointsDerivedFromStops": true,
       "stopsSource": {
        "document": "sharekat",
        "documentTitle": "شركات النقل الجماعي المتعاقدة مع محافظة الجيزة",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B4%D8%B1%D9%83%D8%A7%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D9%84%20%D8%A7%D9%84%D8%AC%D9%85%D8%A7%D8%B9%D9%8A%20%D8%A7%D9%84%D9%85%D8%AA%D8%B9%D8%A7%D9%82%D8%AF%D8%A9%20%D9%85%D8%B9%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "sourceMd5": "fdf2e646c0a8ffd80944e04570b24e87",
        "page": 9,
        "printedRowNo": 4,
        "companyPrinted": "شركة الماسة للنقل الجماعى",
        "readAt": "2026-12-05",
        "readMethod": "visual read of the rendered page, not the text layer"
       },
       "pairingEvidence": "a loop printed as one phrase, so it takes a one-stop array",
       "fromPrinted": "مدينة 15 مايو داخلي",
       "toPrinted": "مدينة 15 مايو داخلي"
      }
     ]
    }
   ],
   "corrections": []
  },
  {
   "id": "awkaf_random",
   "title": "المواقف العشوائية للسرفيس الداخلي / المواقف العشوائية بالاقاليم",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D8%B9%D8%B4%D9%88%D8%A7%D8%A6%D9%8A%D8%A9.pdf",
   "sourceMd5": "e67c3e426c490917415a08f2a678ea83",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (سطر المصدر مطبوع في آخر صفحة)",
   "pages": 12,
   "totalsPrinted": false,
   "totalsNote": "هذا المستند لا يطبع أي إجمالي: لا إجمالي للقطاع ولا للجدول ولا للوثيقة. لا يوجد تحقق من جهة المستند على نقل هذه الصفوف، والقراءة الثانية بالعين لكل صفحة هي التحقق الوحيد المتاح.",
   "sectionsNote": "وثيقة واحدة بترقيم مزدوج: القسم الأول «المواقف العشوائية للسرفيس الداخلي» صفوفه 1-67 (صفحات 1-8)، والقسم الثاني «المواقف العشوائية بالاقاليم» يبدأ ترقيمه من 1 في صفحة 8 وينتهي عند 51 (صفحات 8-12). الرقم وحده لا يعرّف الصف؛ المعرّف هو القسم مع الرقم.",
   "columnsNote": "الأعمدة كما هي مطبوعة: م | الحى/المركز (قطاع، خانة مدمجة) | اسم الموقف | العنوان (أو الموقع في القسم الثاني) | الخطوط | عدد السيارات. عدد السيارات ليس أجرة ولا مواعيد.",
   "corrections": [
    {
     "field": "stop",
     "rows": [
      12,
      13,
      22,
      27,
      28,
      41,
      42,
      43,
      44,
      45,
      46,
      59,
      60,
      61
     ],
     "sections": {
      "random_aqalim": [
       36,
       44,
       45
      ]
     },
     "was": "كونتزول",
     "printed": "كنترول",
     "note": "الكلمة المطبوعة في اسم الموقف هي «كنترول» (control) وليست «كونتزول». القراءة الأولى كتبتها «كونتزول» في 17 صفًّا، والقراءة الثانية خالفتها، فخرجت الصفوف إلى نظر ثالث: تكبير خانة الاسم إلى 300 نقطة/بوصة على الصفحات 2 و3 و5 و7 و11، وفحص تطابق الكلمة في طبقة النص المعطوبة (نفس المقطع «كنر» في المواضع السبعة عشر كلها). المطبوعة «كنترول» في كل موضع، والصفوف هنا تحمل المطبوعة."
    }
   ],
   "tables": [
    {
     "id": "random_dakhel",
     "title": "المواقف العشوائية للسرفيس الداخلي",
     "pages": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 67,
     "sectorBands": [
      {
       "fromNo": 1,
       "toNo": 7,
       "sector": "قطاع غرب",
       "status": "printed"
      },
      {
       "fromNo": 8,
       "toNo": 13,
       "sector": null,
       "status": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف."
      },
      {
       "fromNo": 14,
       "toNo": 17,
       "sector": null,
       "status": "جدول جديد في صفحة 2 بلا اسم قطاع مطبوع فوقه."
      },
      {
       "fromNo": 18,
       "toNo": 28,
       "sector": "قطاع شمال",
       "status": "printed"
      },
      {
       "fromNo": 29,
       "toNo": 36,
       "sector": null,
       "status": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها."
      },
      {
       "fromNo": 37,
       "toNo": 46,
       "sector": "قطاع وسط",
       "status": "printed"
      },
      {
       "fromNo": 47,
       "toNo": 55,
       "sector": "قطاع جنوب",
       "status": "printed"
      },
      {
       "fromNo": 56,
       "toNo": 61,
       "sector": null,
       "status": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة."
      },
      {
       "fromNo": 62,
       "toNo": 64,
       "sector": null,
       "status": "جدول جديد في صفحة 7 بلا اسم قطاع مطبوع فوقه."
      },
      {
       "fromNo": 65,
       "toNo": 67,
       "sector": "قطاع الهرم",
       "status": "printed"
      }
     ],
     "rows": [
      {
       "no": 1,
       "stop": "موقف الكونيسة",
       "address": "عثمان محرم –الكونيسة / امام مصنع البيسى",
       "lines": "الطالبيه",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "stop": "موقف الثلاثينى",
       "address": "عثمان محرم – الثلاثينى",
       "lines": "محطة مترو ام المصريين",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_dakhel/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "stop": "موقف الطالبية (1)",
       "address": "اول عثمان محرم اسفل كوبرى ترسا العلوى",
       "lines": "المنشيه",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "stop": "موقف الزهراء",
       "address": "اخر عثمان محرم اسفل كوبرى ترسا ناصيه عثمان محرم مع عدوى سليم",
       "lines": "مترو ساقيه مكى",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_dakhel/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "stop": "موقف التعمير (1)",
       "address": "ش مستشفى الصدر",
       "lines": "ميدان الجيزة",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_dakhel/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "stop": "موقف امام قسم بولاق",
       "address": "امام قسم بولاق",
       "lines": "صفط اللبن",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "stop": "موقف مدرسه ام الابطال",
       "address": "ش الهرم امام ش نادى الطالبية",
       "lines": "كفر طهرمس",
       "page": 1,
       "sector": "قطاع غرب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "stop": "موقف مترو فيصل",
       "address": "جوار محطة مترو فيصل",
       "lines": "المساكن –الملكه",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": 90
       },
       "id": "awkaf_random/random_dakhel/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "stop": "موقف منيب – شبرامنت",
       "address": "خلف محطة مترو المنيب",
       "lines": "شبرامنت",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_dakhel/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "stop": "موقف مترو ام المصريين",
       "address": "امام محطة مترو ام المصريين",
       "lines": "الثلاثينى – عثمان محرم",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_dakhel/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "stop": "موقف السيدهعائشه",
       "address": "امام اولاد رجب – اول فيصل",
       "lines": "السيدهعائشه",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 12,
       "stop": "كنترولخاتم المرسلين",
       "address": "امام البنك الاهلى جوار اكاديميه الفنون",
       "lines": "الجيزة – مترو الجيزة",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 13,
       "stop": "كنترول جامع محمد",
       "address": "اول كوبرى فيصل – جوار مسجد محمد",
       "lines": "المساكن –الملكه",
       "page": 2,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 1 إلى صفحة 2، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة؛ لم يُطبع اسم القطاع على هذه الصفوف.",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/13",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 14,
       "stop": "- سيارات القوميه",
       "address": "ش محمد حجازى",
       "lines": "امبابه",
       "page": 2,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 2 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/14",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 15,
       "stop": "- سيارات التحرير",
       "address": "ش طلعت حرب امام مسجد طلعت حرب",
       "lines": "التحرير",
       "page": 2,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 2 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/15",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 16,
       "stop": "- سيارات جيزة – دقى",
       "address": "ش محمد حجازى مع الوحدة امام الكنيسة",
       "lines": "جيزة – دقى",
       "page": 2,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 2 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/16",
       "sameStopAs": [
        "awkaf_random/random_dakhel/17"
       ],
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 17,
       "stop": "- سيارات جيزة – دقى",
       "address": "ش طلعت حرب من ش النيل",
       "lines": "جيزة – دقى",
       "page": 2,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 2 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/17",
       "sameStopAs": [
        "awkaf_random/random_dakhel/16"
       ],
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 18,
       "stop": "- سيارات بشتيل",
       "address": "ش المطار مكان سوق الجمعة",
       "lines": "بشتيل",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/18",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 19,
       "stop": "- سيارات المؤسسه",
       "address": "ش النيل بجانب المشتل",
       "lines": "المؤسسه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 55
       },
       "id": "awkaf_random/random_dakhel/19",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 20,
       "stop": "سيارات المنيرة – بولاق",
       "address": "ش محمد حجازى مع ش ذكى مطر",
       "lines": "بولاق الدكرور – المنيره",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/20",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 21,
       "stop": "موقف المحكمة",
       "address": "ش محمد حجازى امام مكتب المحلى",
       "lines": "ميدان الجيزة",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/21",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 22,
       "stop": "كنترول الوحدة",
       "address": "ش الوحدة بجانب مسجد المحافظة",
       "lines": "الجيزة – القوميهامبابه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/22",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 23,
       "stop": "- موقف العمارة",
       "address": "ش بشتيل",
       "lines": "عتبه – الكيتكات",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/23",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 24,
       "stop": "- موقف البصراوى",
       "address": "ش الاقصر",
       "lines": "المنيره – امبابه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/24",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 25,
       "stop": "- موقف الشجرة",
       "address": "ش ميدان الشجرة",
       "lines": "امبابه – العتبه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_dakhel/25",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 26,
       "stop": "- موقف عزبة المطار",
       "address": "اسفل كوبرى البراجيل",
       "lines": "المطار – عتبه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/26",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 27,
       "stop": "- كنترول جامع فلفل",
       "address": "امام جامع فلفل ش بشتيل",
       "lines": "العتبه",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 26
       },
       "id": "awkaf_random/random_dakhel/27",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 28,
       "stop": "- كنترول ملف السينما",
       "address": "ملف السينما جوار سور الصرف الصحى",
       "lines": "رمسيس – الساحل",
       "page": 3,
       "sector": "قطاع شمال",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/28",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 29,
       "stop": "موقف التحرير",
       "address": "ش الوحدة خلف الكنيسه",
       "lines": "اسعاف –عتبة – تحرير",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/29",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 30,
       "stop": "موقف سيارات وردان (المطبعة)",
       "address": "امتداد ش نصوص خلف المطابع",
       "lines": "وردان",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/30",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 31,
       "stop": "موقف نادى الصيد",
       "address": "نادى الصيد بجوار وزارة الزراعة",
       "lines": "شارع السودان – ناهيا من الخارج",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 7
       },
       "id": "awkaf_random/random_dakhel/31",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 32,
       "stop": "موقف خط الاسعاف",
       "address": "ش المروة مع ش السودان",
       "lines": "بولاق الدكرور",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/32",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 33,
       "stop": "ش التحرير بجوار مترو البحوث",
       "address": "ش التحرير بجوار مترو البحوث",
       "lines": "امبابة –جامعة الدول – عرابى",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_dakhel/33",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 34,
       "stop": "موقف ميدان لبنان ( اكتوبر )",
       "address": "طلعه محور 26 يوليو من ميدان لبنان",
       "lines": "اكتوبر – الشيخ زايد",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_dakhel/34",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 35,
       "stop": "موقف الكيتكات",
       "address": "ميدان الكيتكات امام وزارة الثقافه",
       "lines": "ميدان الجيزة",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/35",
       "sameStopAs": [
        "awkaf_random/random_dakhel/51"
       ],
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 36,
       "stop": "موقف شارع وادى النيل",
       "address": "شارع وادى النيل امام محلات سلفانا",
       "lines": "رمسيس – اسعاف",
       "page": 4,
       "sector": null,
       "sectorStatus": "جداول صفحة 4 بلا اسم قطاع مطبوع فوقها.",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/36",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 37,
       "stop": "موقف الشبراوى",
       "address": "ش احمد عرابى أسفل كوبرىالمشاه امام الشبراوى",
       "lines": "لعبه – بشتيل –براجيل",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/37",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 38,
       "stop": "موقف اسعاف",
       "address": "ش احمد عرابى امام المسجد قبل ب . ت ك",
       "lines": "رمسيس – اسعاف",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_dakhel/38",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 39,
       "stop": "بشتيل / دقى",
       "address": "ش احمد عرابى – جوار منزل الكوبرى",
       "lines": "جيزة –دقى",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "printedCountText": "( 6 اتوبيسات )",
       "countNote": "خانة العدد تطبع «6» ثم بين قوسين كلمة ملتصقة الحروف غير قابلة للفصل في المستند؛ المقروء منها «اتوبيسات»، والكلمة التالية غير مقروءة لتداخل الحروف. العدد المطبوع في الخانة 6 اتوبيسات، ولم تُسجَّل صفتها لأنها غير مقروءة.",
       "id": "awkaf_random/random_dakhel/39",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 40,
       "stop": "موقف رمسيس",
       "address": "تقاطع ش جامعه الدول العربيه مع ش السودان اسفل منزل محور كمال عامر",
       "lines": "رمسيس – اسعاف",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/40",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 41,
       "stop": "كنترول ارض اللواء جوار السلم ش السودان",
       "address": "ش السودان جوار سلم ارض اللواء",
       "lines": "امبابه–كوبرى الخشب",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/41",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 42,
       "stop": "كنترول ارض اللواء مدخل فوزى رماح",
       "address": "ش السودان مدخل فوزى رماح",
       "lines": "كوبرى الخشب امبابه",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/42",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 43,
       "stop": "كنترول عراى",
       "address": "ش السودان اسفلكوبرىعراى",
       "lines": "كوبرى الخشب –امبابه",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/43",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 44,
       "stop": "كنترول البراجيل",
       "address": "ش العالمين جوار محكمه الاسره",
       "lines": "الكيتكات–البراجيل–اوسيم",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/44",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 45,
       "stop": "كنترول كوبرعراى",
       "address": "مطلع الدائرى من شارع احمد عراى",
       "lines": "البراجيل –لعبه",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/45",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 46,
       "stop": "كنترول المعتمديهالدائرى",
       "address": "اعلى الدائرى امام شركه الكهرباء",
       "lines": "المروطيه– هرم",
       "page": 5,
       "sector": "قطاع وسط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_dakhel/46",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 47,
       "stop": "موقف الهرم امام مطلع الدائرى",
       "address": "امام مطلع الدائرى اتجاه شارع البحر الاعظم",
       "lines": "المنيب دائرى",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/47",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 48,
       "stop": "موقف مستشفى الرمد",
       "address": "امام مستشفى الرمد مدخل شارع البحر الاعظم",
       "lines": "المنيب بحر",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/48",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 49,
       "stop": "موقف حلوان",
       "address": "امام مدرسه الجيزة الثانويه قبل مستشفى الرمد",
       "lines": "حلوان – المعادى",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 45
       },
       "id": "awkaf_random/random_dakhel/49",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 50,
       "stop": "موقف المنيب – الجيزة",
       "address": "اول شارع الصنادبلى",
       "lines": "المنيب",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/50",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 51,
       "stop": "موقف الكيتكات",
       "address": "أسفل كوبرى الجيزة",
       "lines": "الكيتكات",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_dakhel/51",
       "sameStopAs": [
        "awkaf_random/random_dakhel/35"
       ],
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 52,
       "stop": "موقف السيده زينب",
       "address": "امام محطة السوبر حيث بشارع مراد",
       "lines": "السيده زينب",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/52",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 53,
       "stop": "موقف 6 اكتوبر",
       "address": "امام مستشفى الطبيه",
       "lines": "الحصرى– ليله القدر",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/53",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 54,
       "stop": "موقف السلام الدائرى",
       "address": "جوار طلعه الدائرى المنيب",
       "lines": "العاشر – السلام",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_dakhel/54",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 55,
       "stop": "موقف الطالبيه",
       "address": "جوار مدرسه ابو الهول",
       "lines": "الطالبيه من الداخل",
       "page": 6,
       "sector": "قطاع جنوب",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_dakhel/55",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 56,
       "stop": "موقف السكه الحديد",
       "address": "اعلى نفق الهرم",
       "lines": "هضبه الاهرام –الرمايه",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/56",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 57,
       "stop": "موقف الحوامديه",
       "address": "جوار مدرسه ابو الهول",
       "lines": "منيل شيحه – ابو النمرس – الحوامديه",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 27
       },
       "id": "awkaf_random/random_dakhel/57",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 58,
       "stop": "موقف مترو الجامعه",
       "address": "ش السودان امام باب مترو",
       "lines": "فيصل",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/58",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 59,
       "stop": "كنترول السيدهعائشه",
       "address": "اسفلكوبرى الجيزة المعدنى",
       "lines": "السيدهعائشه –المنيل",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 18
       },
       "id": "awkaf_random/random_dakhel/59",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 60,
       "stop": "كنترول الوراق",
       "address": "اسفلكوبرى الجيزة المعدنى بشارع مراد",
       "lines": "الوراق كورنيش – الوراق الدائرى",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/60",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 61,
       "stop": "كنترول امبابه",
       "address": "اسفلكوبرى الجيزة المعدنى بشارع الجامعه",
       "lines": "الدقى–امبابه",
       "page": 7,
       "sector": null,
       "sectorStatus": "الجدول نفسه يمتد من صفحة 6 إلى صفحة 7، وخانة القطاع المدمجة لا تُعاد طباعتها بعد فاصل الصفحة.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/61",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 62,
       "stop": "موقف ش زغلول",
       "address": "بشارع زغلول",
       "lines": "زغلول – كفر الجبل",
       "page": 7,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 7 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/62",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 63,
       "stop": "موقف ابو الهول",
       "address": "مدخل ابوالهولالسياحى ( مشعل )",
       "lines": "بنى يوسف – ابو الهول",
       "page": 7,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 7 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 70
       },
       "id": "awkaf_random/random_dakhel/63",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 64,
       "stop": "موقف الطوابق",
       "address": "الثلاث طوابق",
       "lines": "المنشية",
       "page": 7,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 7 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_dakhel/64",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 65,
       "stop": "موقف التحرير – امبابة",
       "address": "نهاية ش فيصل",
       "lines": "امبابة – التحرير",
       "page": 8,
       "sector": "قطاع الهرم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_dakhel/65",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 66,
       "stop": "موقف نفق اللبين",
       "address": "المروطية فيصل",
       "lines": "المنيب دائرى",
       "page": 8,
       "sector": "قطاع الهرم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_dakhel/66",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 67,
       "stop": "موقف سيارات مدخل حدائق الاهرام",
       "address": "امام مدخل حدائق الاهرام",
       "lines": "ترسا – خاتم المرسلين – الجيزة",
       "page": 8,
       "sector": "قطاع الهرم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_dakhel/67",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ]
    },
    {
     "id": "random_aqalim",
     "title": "المواقف العشوائية بالاقاليم",
     "pages": [
      8,
      9,
      10,
      11,
      12
     ],
     "columns": [
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 51,
     "sectorBands": [
      {
       "fromNo": 1,
       "toNo": 8,
       "sector": "قطاع كرداسه",
       "status": "printed"
      },
      {
       "fromNo": 9,
       "toNo": 17,
       "sector": "قطاع اوسيم",
       "status": "printed"
      },
      {
       "fromNo": 18,
       "toNo": 24,
       "sector": "قطاع العياط",
       "status": "printed"
      },
      {
       "fromNo": 25,
       "toNo": 30,
       "sector": "قطاع البدرشين",
       "status": "printed"
      },
      {
       "fromNo": 31,
       "toNo": 31,
       "sector": "الواحات",
       "status": "printed"
      },
      {
       "fromNo": 32,
       "toNo": 33,
       "sector": "قطاع الحوامديه",
       "status": "printed"
      },
      {
       "fromNo": 34,
       "toNo": 34,
       "sector": "ابو النمرس",
       "status": "printed"
      },
      {
       "fromNo": 35,
       "toNo": 35,
       "sector": null,
       "status": "خانة القطاع فارغة لهذا الصف؛ لم يُطبع اسم قطاع له."
      },
      {
       "fromNo": 36,
       "toNo": 39,
       "sector": "الصف",
       "status": "printed"
      },
      {
       "fromNo": 40,
       "toNo": 41,
       "sector": "اطفيح",
       "status": "printed"
      },
      {
       "fromNo": 42,
       "toNo": 47,
       "sector": null,
       "status": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه."
      },
      {
       "fromNo": 48,
       "toNo": 51,
       "sector": "قطاع منشأة القناطر",
       "status": "printed"
      }
     ],
     "rows": [
      {
       "no": 1,
       "stop": "موقف كرداسه الجديد",
       "address": "جوار قسم كرداسه القديم",
       "lines": "الجامعه – عتبه – القصر العينى",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 75
       },
       "id": "awkaf_random/random_aqalim/1",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 2,
       "stop": "موقف ناهيا – كرداسه",
       "address": "جوار الكوبرى الجديد – ناهيا",
       "lines": "بولاق الدكرور",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/2",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 3,
       "stop": "موقف برك الخيام",
       "address": "كفر ترعه – برك الخيام",
       "lines": "بولاق الدكرور",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 75
       },
       "id": "awkaf_random/random_aqalim/3",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 4,
       "stop": "موقف كفر حكيم – البراجيل",
       "address": "مدخل كفر حكيم",
       "lines": "الدائرى – براجيل",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_aqalim/4",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 5,
       "stop": "موقف اسفل المحور",
       "address": "اسفل المحور – ترعه المنصوريه",
       "lines": "نكلا – المنصوريه – مشعل",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 75
       },
       "id": "awkaf_random/random_aqalim/5",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 6,
       "stop": "موقف كرداسه",
       "address": "امام قسم كرداسه القديم ومجلس المدينه",
       "lines": "الهرم – فيصل",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 70
       },
       "id": "awkaf_random/random_aqalim/6",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 7,
       "stop": "موقف الطريق الابيض",
       "address": "مدخل كفر برك الخيام",
       "lines": "ارض اللواء – بولاق الدكرور",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_aqalim/7",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 8,
       "stop": "موقف ابو رواش",
       "address": "امام الوحدهالمحليه بابو رواش",
       "lines": "اكتوبر",
       "page": 8,
       "sector": "قطاع كرداسه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_aqalim/8",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 9,
       "stop": "موقف اوسيم – برطس",
       "address": "امام مطحن اوسيم",
       "lines": "اوسيم – برطس",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_aqalim/9",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 10,
       "stop": "موقف برطس – اوسيم",
       "address": "جوار سكه الحديد",
       "lines": "برطس – اوسيم",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_aqalim/10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 11,
       "stop": "موقف القيراطين",
       "address": "خلف السكه الحديد",
       "lines": "امبابه",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 80
       },
       "id": "awkaf_random/random_aqalim/11",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 12,
       "stop": "موقف البراجيل – كيت كات",
       "address": "امام مصنع الرخه",
       "lines": "كيت كات",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_aqalim/12",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 13,
       "stop": "موقف البراجيل – كفر حكيم",
       "address": "البراجيل",
       "lines": "كفر حكيم",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_aqalim/13",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 14,
       "stop": "موقف الدائرى",
       "address": "امام مصنع الرخه",
       "lines": "هاير بالشيخ زايد",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/14",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 15,
       "stop": "موقف مترو روض الفرج",
       "address": "اسفلكوبرىالضبعه",
       "lines": "مترو روض الفرج",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_aqalim/15",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 16,
       "stop": "موقف الغاز",
       "address": "اسفلدائرى الوراق",
       "lines": "المناشى",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 65
       },
       "id": "awkaf_random/random_aqalim/16",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 17,
       "stop": "موقف لعبه",
       "address": "جوار السكه الحديد بلعبه",
       "lines": "ارض اللواء",
       "page": 9,
       "sector": "قطاع اوسيم",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/17",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 18,
       "stop": "منفذ المسانده",
       "address": "مدخل مدينه العياط قريهالمسانده",
       "lines": "التبين – مزغونه – المنيب",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_aqalim/18",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 19,
       "stop": "موقف المتانيا",
       "address": "قريهالمتانيا",
       "lines": "المتانيا – العياط",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_aqalim/19",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 20,
       "stop": "موقف جرزا العياط",
       "address": "جرزا – العياط",
       "lines": "كفر عمار – القطورى –الرقه",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 80
       },
       "id": "awkaf_random/random_aqalim/20",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 21,
       "stop": "موقف برنشت العياط",
       "address": "امام مستشفى العياط العام",
       "lines": "طهما –بيدف –برويش",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_aqalim/21",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 22,
       "stop": "موقف برنشتجيزه",
       "address": "طريق المروطيهبرنشت",
       "lines": "مزغونه . جيزة - البدرشين",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 17
       },
       "id": "awkaf_random/random_aqalim/22",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 23,
       "stop": "منفذ الرقه",
       "address": "قريهالرقه حدود بنى سويف بالطريق الزراعى",
       "lines": "بنى سويف",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_aqalim/23",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 24,
       "stop": "موقف التبين",
       "address": "وسط مدينه العياط امام السوق الحضارى",
       "lines": "التبين",
       "page": 9,
       "sector": "قطاع العياط",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/24",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 25,
       "stop": "موقف البدرشين قبلى",
       "address": "تغطية مصرف المطحن",
       "lines": "مزغونه – التبين –المرازيق –كفر زهران –منشأة دهشور",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/25",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 26,
       "stop": "موقف البدرشين غرب",
       "address": "جوار كوبر البلد",
       "lines": "سقاره – الشباب –ابو صير",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/26",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 27,
       "stop": "موقف بحرى البدرشين",
       "address": "اسفلكوبرى البلد",
       "lines": "المنيب – الحوامديه",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_aqalim/27",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 28,
       "stop": "موقف المنيب",
       "address": "طريق المروطية مدخل سقاره",
       "lines": "المنيب",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/28",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 29,
       "stop": "موقف مزغونه البلد",
       "address": "مزغونه",
       "lines": "البدرشين – التبين",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_aqalim/29",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 30,
       "stop": "موقف مركز التنميهالمحليه بسقاره",
       "address": "خلف مركز التنمية المحلية بسقارة",
       "lines": "المروطيه هرم",
       "page": 10,
       "sector": "قطاع البدرشين",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_aqalim/30",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 31,
       "stop": "موقف الواحات",
       "address": "جوار مقابر الباويطى",
       "lines": "المنيب",
       "page": 10,
       "sector": "الواحات",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 39
       },
       "id": "awkaf_random/random_aqalim/31",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 32,
       "stop": "موقف الحوامديه ط 11",
       "address": "اول الطريق 11 مكان النادانالنسائى",
       "lines": "الجيزة – المنيب",
       "page": 10,
       "sector": "قطاع الحوامديه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 20
       },
       "id": "awkaf_random/random_aqalim/32",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 33,
       "stop": "موقف اكتوبر بالحوامديه",
       "address": "اسفلكوبرىالحوامديه امام نادى مصنع السكر",
       "lines": "اكتوبر – جامعه حلوان",
       "page": 10,
       "sector": "قطاع الحوامديه",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 10
       },
       "id": "awkaf_random/random_aqalim/33",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 34,
       "stop": "موقف غرب السكه الحديد",
       "address": "اول مدخل ابو النمرس",
       "lines": "شبرامنت – المنيب",
       "page": 10,
       "sector": "ابو النمرس",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_aqalim/34",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 35,
       "stop": "موقف المنوات",
       "address": "جوار كوبرىبهجات",
       "lines": "المنوات – الجيزة",
       "page": 10,
       "sector": null,
       "sectorStatus": "خانة القطاع فارغة لهذا الصف؛ لم يُطبع اسم قطاع له.",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_aqalim/35",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 36,
       "stop": "كنترول الشرفا",
       "address": "جوار نقطة الاسعاف",
       "lines": "حلوان",
       "page": 11,
       "sector": "الصف",
       "sectorStatus": "printed",
       "values": {
        "vehicles": null
       },
       "countNote": "خانة عدد السيارات في المستند فارغة أو تحمل شرطة (—) ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "id": "awkaf_random/random_aqalim/36",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 37,
       "stop": "موقف شارع المركز",
       "address": "شارع المركز جوار مركز الشرطه",
       "lines": "الجيزة – حلوان – الملك الصالح",
       "page": 11,
       "sector": "الصف",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 60
       },
       "id": "awkaf_random/random_aqalim/37",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 38,
       "stop": "الصف الرئيسى",
       "address": "خلف مركز الشرطه",
       "lines": "الصف – حلوان – المنيب",
       "page": 11,
       "sector": "الصف",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/38",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 39,
       "stop": "موقف قبلى",
       "address": null,
       "lines": "القبايات – اطفيع – صول",
       "page": 11,
       "sector": "الصف",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "addressNote": "خانة العنوان فارغة في المستند لهذا الصف.",
       "id": "awkaf_random/random_aqalim/39",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 40,
       "stop": "موقف اطفيحالرئيسى",
       "address": "اطفيح البحرى",
       "lines": "الصف –حلوان - المنيب",
       "page": 11,
       "sector": "اطفيح",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 65
       },
       "id": "awkaf_random/random_aqalim/40",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 41,
       "stop": "موقف بنزينه التعاون",
       "address": "جوار بنزينه التعاون",
       "lines": "الوسطى – بنى سويف",
       "page": 11,
       "sector": "اطفيح",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_aqalim/41",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 42,
       "stop": "موقف وردان",
       "address": "داخل وردان البلد",
       "lines": "امبابه",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/42",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 43,
       "stop": "موقف نكلا – ابو غالب",
       "address": "جوار كوبرىسلمشاهينبكلا",
       "lines": "ابو غالب",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_aqalim/43",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 44,
       "stop": "كنترول المنصوريه – محور",
       "address": "طريق المنصوريه جوار مسجد النور",
       "lines": "المحور",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 15
       },
       "id": "awkaf_random/random_aqalim/44",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 45,
       "stop": "كنترول الصلبيه",
       "address": "بجانب نقطه المرور طريق المنصوريه",
       "lines": "المنصوريه",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/45",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 46,
       "stop": "موقف ام دينار",
       "address": "شارع الجامع جوار المضيفه",
       "lines": "المناشى – ام دينار",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 25
       },
       "id": "awkaf_random/random_aqalim/46",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 47,
       "stop": "موقف القناطر",
       "address": "شارع الجامع جوار المضيفه",
       "lines": "المناشى – القناطر",
       "page": 11,
       "sector": null,
       "sectorStatus": "جدول جديد في صفحة 11 بلا اسم قطاع مطبوع فوقه.",
       "values": {
        "vehicles": 35
       },
       "id": "awkaf_random/random_aqalim/47",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 48,
       "stop": "موقف نكلا",
       "address": "شارع الجامع جوار المضيفه",
       "lines": "المناشى – نكلا",
       "page": 12,
       "sector": "قطاع منشأة القناطر",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_aqalim/48",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 49,
       "stop": "موقف امبابه",
       "address": "الرياح البحرى",
       "lines": "المناشى – امبابه – وراق",
       "page": 12,
       "sector": "قطاع منشأة القناطر",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 50
       },
       "id": "awkaf_random/random_aqalim/49",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 50,
       "stop": "موقف المحور",
       "address": "جوار مدرسه الصنائع",
       "lines": "نكلا – المحور",
       "page": 12,
       "sector": "قطاع منشأة القناطر",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 40
       },
       "id": "awkaf_random/random_aqalim/50",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      },
      {
       "no": 51,
       "stop": "موقف المناشى",
       "address": "جوار كوبرىالمنشاهبنكلا",
       "lines": "نكلا – المناشى",
       "page": 12,
       "sector": "قطاع منشأة القناطر",
       "sectorStatus": "printed",
       "values": {
        "vehicles": 30
       },
       "id": "awkaf_random/random_aqalim/51",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false
      }
     ],
     "note": "قسم ثانٍ يبدأ في صفحة 8 بعنوان «المواقف العشوائية بالاقاليم» ويبدأ ترقيمه من 1 من جديد؛ عموده الرابع اسمه «الموقع» لا «العنوان»."
    }
   ]
  },
  {
   "id": "awkaf_mutawara",
   "title": "المواقف التى تم تطويرها وانشائها حديثاً / الموقف المطورة",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D9%85%D8%B7%D9%88%D8%B1%D8%A9.pdf",
   "sourceMd5": "b12f5595135939cea60f12b9edf800ef",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (سطر المصدر مطبوع في آخر صفحة)",
   "pages": 13,
   "totalsPrinted": false,
   "totalsNote": "هذا المستند لا يطبع أي إجمالي: لا إجمالي للقسم ولا للجدول ولا للوثيقة. لا يوجد تحقق من جهة المستند على نقل هذه الصفوف، والقراءة الثانية بالعين لكل صفحة هي التحقق الوحيد المتاح.",
   "sectionsNote": "ترقيم مزدوج: أربعة أقسام بعناوين مطبوعة (تطويرها 1-2، تقنين وضعها 1-13، التنسيق مع مديريه الاسكان 1-3، مبادرة حياه كريمه بجدولين)، ثم قسم «المواقف الرسميه للاقاليم» يعيد الترقيم من 1 إلى 10 ويضم صفوفًا لأسماء مواقف ظهرت في الجداول السابقة. الرقم وحده لا يعرّف الصف؛ المعرّف هو الجدول مع الرقم.",
   "columnsNote": "الأعمدة كما هي مطبوعة. جدول «حياه كريمه» الثاني وجدول «الاقاليم» فيهما المساحة م2 وعدد السيارات؛ عدد السيارات ليس أجرة ولا مواعيد. خانات الوقف والخطوط منقولة كما طبعت بلا توحيد للرسم الإملائى.",
   "operationStatusNote": "المستند بلا تاريخ نشر، لذلك currentOperationConfirmed=false في كل صف ومع تاريخ فحص sourceCheckedAt. وحيث طبع المستند ملاحظة عن عدم التشغيل أو عن دراسة أمنية جارية، نقلت الملاحظة نصًّا في note بلا تصرف.",
   "corrections": [
    {
     "field": "lines",
     "table": "mut_dev",
     "rows": [
      1
     ],
     "was": "شركتى الاسراء والاخليزيه للنقل الجماعى (القراءة الأولى) / والاخليزية (القراءة الثانية)",
     "printed": "شركتى الاسراء والانجليزية للنقل الجماعى",
     "note": "القراءتان اختلفتا في اسم الشركة، فخرج الصف إلى نظر ثالث: إعادة تصيير صفحة 1 عند 300 نقطة/بوصة وقص خانة الخطوط (crop-mut-p1lines2.png). المطبوعة «والانجليزية»، وليست أيًّا من القراءتين."
    },
    {
     "field": "stop",
     "table": "mut_eskan",
     "rows": [
      1
     ],
     "was": "موقف بشتيل باوسيم",
     "printed": "موقف بشتيل بأوسيم",
     "note": "القراءة الثانية خالفت الأولى في الهمزة، والقص عند 300 نقطة/بوصة لصفحة 6 أظهر «بأوسيم» بالهمزة، وهي المثبتة."
    },
    {
     "field": "stop",
     "table": "mut_haya1",
     "rows": [
      7
     ],
     "was": "موقف الديسى بالصف",
     "printed": "موقف الديسيمى بالصف",
     "note": "القص عند 300 نقطة/بوصة لصفحة 8 أظهر «الديسيمى». لاحظ أن الصف 9 في جدول «الاقاليم» (صفحة 12) يطبع الاسم نفسه «موقف الديسى بالصف» بلا ميم، فالصفان يحملان ما طبع في صفحته كل منهما ولم يوحَّدا."
    },
    {
     "field": "note",
     "table": "mut_haya1",
     "rows": [
      7
     ],
     "was": "لم يتم تشغيله حنين تسليم ... بمشروع الديسى السكنى",
     "printed": "لم يتم تشغيله لحين تسليم الوحدات السكنيه الخاصه بمشروع الديسيمى السكنى",
     "note": "خطأ نقل في القراءة الأولى («حنين» بدل «لحين»، و«الديسى» بدل «الديسيمى»)، صححه القص عند 300 نقطة/بوصة لصفحة 8."
    },
    {
     "field": "rows",
     "table": "mut_haya2",
     "rows": [
      5,
      6,
      7
     ],
     "was": "غير موجودة في القراءة الأولى",
     "printed": "صفوف 5-7 من الجدول: الشوبك الجديد، الاخصاص، الصف الجديد بأرض الاحراز (صفحة 9)",
     "note": "القراءة الثانية وجدت ثلاثة صفوف سقطت من القراءة الأولى: الجدول يستمر بعد فاصل الصفحة في صفحة 9 برأس جديد وعمود «العنوان» بدل «الموقع»، والترقيم 5-7 هو ما يربطه بالجدول السابق. أضيفت الصفوف الثلاثة بمساحاتها وأعداد سياراتها كما طبعت."
    },
    {
     "field": "lines",
     "table": "mut_haya2",
     "rows": [
      6
     ],
     "was": "كوبرى غمارة الكبرى (قراءة وسيطة عند 300 نقطة/بوصة)",
     "printed": "كوبرى غمازة الكبرى",
     "note": "القراءتان الأولى والثانية اتفقتا على «غمازة». قص أول عند 300 نقطة/بوصة بدا بلا نقطة على الزاى فكُتبت «غمارة»، ثم أعيد القص بتكبير ثلاثة أضعاف (crop-mut-p9-row6word-row7nums.png) فأظهر النقطة بوضوح: المطبوعة «غمازة» في صفحتى 9 و12 معًا. الصفان يحملان الرسم المطبوع ولم يبق فرق بينهما في هذا الحقل."
    },
    {
     "field": "area",
     "table": "mut_haya2",
     "rows": [
      7
     ],
     "was": "25000 م2 (قراءة سابقة)",
     "printed": "5000 م2",
     "note": "تصحيح لعكس قراءة سابقة: خانة المساحة في صفحة 9 تحمل «5000 م2» لا «25000 م2». قياس الكتل في الخانة وحدها (2، م، 5، 0، 0، 0) يحسم العدد، والقراءة الخمسية السابقة جاءت من عدّ حرف 2 و«م» رقمين."
    },
    {
     "field": "numbers",
     "table": "mut_haya2",
     "rows": [
      5,
      6
     ],
     "was": "1200 م2 / 25 كما في القراءتين",
     "printed": "1200 م2 / 25",
     "note": "تأكيد لا تصحيح: قص خانتى المساحة والسيارات عند 300 نقطة/بوصة لصفحة 9 (crop-mut-p9-numbers.png) طابق القراءتين في الصفين 5 و6."
    },
    {
     "field": "works",
     "table": "mut_haya1",
     "rows": [
      1,
      2,
      3,
      4,
      5
     ],
     "was": "مكتب اداره (اقترحته القراءة الثانية)",
     "printed": "مكتب ادارة",
     "note": "قص 300 نقطة/بوصة لصفحة 7 أظهر «مكتب ادارة» بالثاء المربوطة؛ القراءة الثانية عند دقة الصفحة كانت قد شكّت فيها، والصفوف بقيت كما هي بلا تغيير."
    },
    {
     "field": "rows",
     "table": "mut_haya2",
     "rows": [
      8
     ],
     "was": "غير موجود في القراءتين السابقتين",
     "printed": "صف 8 في صفحة 10: موقف الديسيمى بالصف، المساحة 2400 م2، السيارات 10، وملاحظات بنودها 1-5",
     "note": "صفحة 10 تحمل صفًّا واحدًا فقط برقم 8 في الجدول نفسه (الأعمدة نفسها: الحى/المركز، اسم الموقف، العنوان، الخطوط، المساحة، السيارات) بلا عنوان قسم جديد، فهو تكملة جدول «حياه كريمه» الثاني لا جدولًا مستقلًا. القراءتان السابقتان لم تصلا إلى صفحة 10، وسُجل الصف تحت جدول الاقاليم بصف 9 وحده، ففقد الصف المطبوع هنا. أضيف بمساحته وعدد سياراته كما طبعا."
    },
    {
     "field": "area+vehicles+note",
     "table": "mut_aqalim",
     "rows": [
      9
     ],
     "was": "المساحة والسيارات مسجلتان فارغتين، والملاحظة هي بنود 1-5 (المطبوعة في صفحة 10)",
     "printed": "المساحة 2400 م2، السيارات 10، وخانة الخطوط تحمل بنود الملاحظة 6-10 (صفحة 12، وتكملتها أعلى صفحة 13)",
     "note": "صف الاقاليم 9 يطبع الاسم «موقف الديسى بالصف» والملاحظة مرقمة 6-10، أي أن المستند يعدّها تكملة لقائمة بدأت في الصف المطبوع في صفحة 10 (بنود 1-5): صفان في جدولين، لكل واحد صفحته وما طبعه، ولم يُدمجا. خانة المساحة وعدد السيارات مطبوعتان في صفحة 12 («2400 م2» و«10»)، وكانت القراءة الأولى قد أخذت الصف من صفحة 10 حيث الخانتان مقطوعتان على حدّ الصفحة فسجلتهما فارغتين."
    },
    {
     "field": "area",
     "table": "mut_haya2",
     "rows": [
      5,
      6,
      7,
      8
     ],
     "was": "21200 م2 للشوبك الجديد والاخصاص، و25000 م2 للصف الجديد",
     "printed": "1200 م2 للشوبك الجديد والاخصاص، و5000 م2 للصف الجديد",
     "note": "تصحيح لعكس قراءة سابقة في الجدولين معًا: خانة المساحة في هذا المستند تحمل وحدة «م2» مطبوعة، والقراءتان السابقتان عدّتا حرف 2 و«م» رقمين فصارت «1200 م2» تُقرأ 21200 و«2400 م2» تُقرأ 24200. القياس الهندسي لخانة المساحة وحدها في الصفحات 9 و10 و12 يعطي ست كتل منفصلة (2، م، ثم أربعة أرقام) بارتفاع 43 بكسل، وهو توقيع خانة المساحة في كل صفحات هذا المستند ومستند «المواقف الرسمية». الصحيح: الشوبك الجديد والاخصاص 1200 م2، الديسيمى 2400 م2، الصف الجديد بأرض الاحراز 5000 م2، في الجدولين.",
     "verifiedUnchanged": "خانات المساحة الأخرى في الجدولين طابقت المحمول: 2400 / 1150 / 1530 (حياه كريمه 1-3، صفحة 8)، 270 / 600 / 2400 / 1150 / 1530 (الاقاليم 1-5، صفحة 11)، 270 / 600 / 2400 / 1150 (المواقف الرسميه للاقاليم 1-4، صفحتا 4 و5)، و2300 / 14 الف م2 (قطاع الهرم 3 و4)، والمواقف الداخلية 1-11 في «المواقف الرسمية» (700 / 1100 / 1160 / 1050 / 2525 / 1200 / 2700 / 2500 / 2200 / 1500 / 4800)."
    },
    {
     "field": "area",
     "table": "mut_aqalim",
     "rows": [
      7,
      8,
      9
     ],
     "was": "21200 م2 للشوبك الجديد والاخصاص، و24200 م2 للديسى",
     "printed": "1200 م2 للشوبك الجديد والاخصاص، و2400 م2 للديسى",
     "note": "تصحيح لعكس قراءة سابقة في الجدولين معًا: خانة المساحة في هذا المستند تحمل وحدة «م2» مطبوعة، والقراءتان السابقتان عدّتا حرف 2 و«م» رقمين فصارت «1200 م2» تُقرأ 21200 و«2400 م2» تُقرأ 24200. القياس الهندسي لخانة المساحة وحدها في الصفحات 9 و10 و12 يعطي ست كتل منفصلة (2، م، ثم أربعة أرقام) بارتفاع 43 بكسل، وهو توقيع خانة المساحة في كل صفحات هذا المستند ومستند «المواقف الرسمية». الصحيح: الشوبك الجديد والاخصاص 1200 م2، الديسيمى 2400 م2، الصف الجديد بأرض الاحراز 5000 م2، في الجدولين.",
     "verifiedUnchanged": "خانات المساحة الأخرى في الجدولين طابقت المحمول: 2400 / 1150 / 1530 (حياه كريمه 1-3، صفحة 8)، 270 / 600 / 2400 / 1150 / 1530 (الاقاليم 1-5، صفحة 11)، 270 / 600 / 2400 / 1150 (المواقف الرسميه للاقاليم 1-4، صفحتا 4 و5)، و2300 / 14 الف م2 (قطاع الهرم 3 و4)، والمواقف الداخلية 1-11 في «المواقف الرسمية» (700 / 1100 / 1160 / 1050 / 2525 / 1200 / 2700 / 2500 / 2200 / 1500 / 4800)."
    }
   ],
   "tables": [
    {
     "id": "mut_dev",
     "title": "المواقف التى تم تطويرها وانشائها حديثاً",
     "pages": [
      1,
      2
     ],
     "columns": [
      {
       "key": "date",
       "label": "تاريخ التطوير"
      },
      {
       "key": "lines",
       "label": "الخطوط العامله بالموقف"
      },
      {
       "key": "works",
       "label": "بيان الاعمال"
      }
     ],
     "printedTotals": null,
     "rowsSum": 2,
     "rows": [
      {
       "no": 1,
       "stop": "ميدان الجيزة الرئيسى",
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2020/8",
       "lines": "الهرم – فيصل – العمرانيه – صفط اللبن – الفيوم – شركتى الاسراء والانجليزية للنقل الجماعى شركة ستار لاين ( اتوبيس العاصمه )",
       "works": "1-تركيب بوابات الكترونيه دخول وخروج 2- تركيب كاميرات مراقبه 3- انشاء عدد (3) اكشاك داخل الموقف 4- تطوير الكافتيريا الموجوده داخل الموقف وتقسيمها الى 3 كافتيريات 5-تركيب مقاعد انتظار للمواطنين . 6- تطوير عدد (2) دوره مياه حريمى – رجالى 7- تركيب لافتات مضيئه .",
       "id": "awkaf_mutawara/mut_dev/1"
      },
      {
       "no": 2,
       "stop": "موقف العامل الاول",
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/7/24",
       "lines": "اكتوبر – السلام – الساحل – الزاويه الحمراء – الموسسه – برطس",
       "works": "1- تركيب بوابات الكترونيه دخول وخروج 2-تركيب كاميرات مراقبه 3- تطوير الكافتيريا الموجوده داخل الموقف وتقسيمها الى 3 كافتيريات 4--تركيب مقاعد انتظار للمواطنين . 5-تطوير عدد (2) دوره مياه حريمى – رجالى 6- تطوير الندات واللافتات .",
       "id": "awkaf_mutawara/mut_dev/2",
       "sameStopAs": [
        "official_parking/park_internal/3"
       ]
      }
     ]
    },
    {
     "id": "mut_taqneen",
     "title": "المواقف التى تم تقنين وضعها واصبحت رسميه بعد استحداثها",
     "pages": [
      2,
      3,
      4,
      5
     ],
     "columns": [
      {
       "key": "date",
       "label": "تاريخ الاستلام"
      },
      {
       "key": "lines",
       "label": "الخطوط العامله بالموقف"
      },
      {
       "key": "works",
       "label": "بيان الاعمال"
      }
     ],
     "printedTotals": null,
     "rowsSum": 13,
     "rows": [
      {
       "no": 1,
       "stop": "مجمع مواقف المروطيه (1) الجديد",
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2020/9/15",
       "lines": "السيده عائشه – شبرامنت – المنيب – دهشور – سقاره – التجمع الخامس – ابو صير",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – غرفة مراقبه – نظام مراقبه – اعمال انارة – غرفة مراقبه + لوحات ارشاديه للخطوط + مظلات",
       "id": "awkaf_mutawara/mut_taqneen/1"
      },
      {
       "no": 2,
       "stop": "موقف المروطيه فيصل اعلى التغطيه بين شارعى فيصل والهرم (2)",
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2023/6/19",
       "lines": "اكتوبر – حلوان – المعادى – المطبعه / دار السلام – كرداسه – المنشيه",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – غرفة مراقبه – نظام مراقبه – اعمال انارة – غرفة مراقبه + لوحات ارشاديه للخطوط + مظلات",
       "id": "awkaf_mutawara/mut_taqneen/2"
      },
      {
       "no": 3,
       "stop": "موقف الشورجبى",
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2021/12/25",
       "lines": "السيده عائشه – الدقى – مترو – الجيزة",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة –نظام مراقبة – اعمال انارة",
       "id": "awkaf_mutawara/mut_taqneen/3",
       "sameStopAs": [
        "official_parking/park_internal/2"
       ]
      },
      {
       "no": 4,
       "stop": "موقف الشيشينى",
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/12/16",
       "lines": "كوبرى الخشب + محافظات وجه قبلى وبحرى",
       "works": "1- تركيب بوابات الكترونيه دخول وخروج 2- تركيب كاميرات مراقبه 3-انشاء عدد (2) كشك داخل الموقف 4- تطوير الكافتيريا الموجوده داخل الموقف 5-تركيب مقاعد انتظار للمواطنين 6-انشاء عدد (2) دوره مياه حريمى /رجالى 7-تركيب لافتات للخطوط مضيئه",
       "id": "awkaf_mutawara/mut_taqneen/4",
       "sameStopAs": [
        "official_parking/park_herm/3"
       ]
      },
      {
       "no": 5,
       "stop": "موقف ميدان لبنان",
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2022",
       "lines": "اكتوبر / حصرى — اكتوبر / مصانع الشيخ زايد",
       "works": "1-تم انشاء حارات مروريه 2- انشاء عدد ( 2 ) حمام رجالى / حريمى",
       "id": "awkaf_mutawara/mut_taqneen/5",
       "sameStopAs": [
        "official_parking/park_internal/9"
       ]
      },
      {
       "no": 6,
       "stop": "موقف ناهيا من الداخل",
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2020/10/12",
       "lines": "الطريق الابيض – المعتمديه — الهرم – وزارة الزراعه",
       "works": "1-تركيب كاميرات مراقبه . 2-تطوير الكافتيريا الموجوده داخل الموقف 3-تركيب مقاعد انتظار للمواطنين 4-انشاءعدد (2) دوره مياه حريمى /رجالى 5-تركيب لافتات للخطوط مضيئه",
       "id": "awkaf_mutawara/mut_taqneen/6"
      },
      {
       "no": 7,
       "stop": "موقف كوبرى الخشب",
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2023",
       "lines": "فيصل – فيصل دائرى — قوميه دائرى – بشتيل دائرى",
       "works": "1-رفع مستوى الاناره عن طريق تركيب اعمده اناره . 2- تركيب بلاط انترلوك 3-انشاء عدد (2) حمام رجالى /حريمى 4-انشاء مكتب للاداره 5-وجود كاميرات تابعه لقسم الدقى",
       "id": "awkaf_mutawara/mut_taqneen/7",
       "sameStopAs": [
        "official_parking/park_internal/6"
       ]
      },
      {
       "no": 8,
       "stop": "موقف ارض اللواء الداخلى",
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/1/4",
       "lines": "لعبه – الطريق الأبيض – مترو",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – غرفة مراقبه – نظام مراقبه – اعمال انارة – غرفة مراقبه + لوحات ارشاديه للخطوط + مظلات",
       "id": "awkaf_mutawara/mut_taqneen/8"
      },
      {
       "no": 9,
       "stop": "ارض اللواء الاقليمى",
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/5/20",
       "lines": "خطوط محافظات وجه بحرى وقبلى",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – غرفة مراقبه – نظام مراقبه – اعمال انارة + لوحات ارشاديه للخطوط + مظلات",
       "id": "awkaf_mutawara/mut_taqneen/9"
      },
      {
       "no": 10,
       "stop": "موقف نصر الدين",
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2023",
       "lines": "مستشفى الصدر – نصر الدين",
       "works": "اسوار حجر هاشمى – ارصفة – اضاءة – الارضيات خرسانة مسلحة بالفايبر",
       "id": "awkaf_mutawara/mut_taqneen/10"
      },
      {
       "no": 11,
       "stop": "موقف ناهيا – بولاق الرئيسى بشارع السودان",
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/4/2",
       "lines": "السلام – المظلات – عبور – وزارة الزراعه – الهرم",
       "works": "اسوار حجر هاشمى – ارصفة – اضاءة – الارضيات خرسانة مسلحة بالفايبر",
       "id": "awkaf_mutawara/mut_taqneen/11"
      },
      {
       "no": 12,
       "stop": "موقف البوهى الجديد",
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/7/25",
       "lines": "ش البوهى – قبل دخلة القومية",
       "works": "اسوار حجر هاشمى – ارصفة – اضاءة – الارضيات خرسانة مسلحة بالفايبر",
       "id": "awkaf_mutawara/mut_taqneen/12",
       "sameStopAs": [
        "official_parking/park_internal/4"
       ]
      },
      {
       "no": 13,
       "stop": "موقف الصحابه",
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "date": "2024/12/16",
       "lines": "الوراق – المرج –اللبينى – الهرم – شبرامنت – السلام – 6 اكتوبر – سوق الجملة – دريم",
       "works": "اسوار حجر هاشمى – ارصفة – اضاءة – الارضيات خرسانة مسلحة بالفايبر – كافتيريا",
       "id": "awkaf_mutawara/mut_taqneen/13",
       "sameStopAs": [
        "official_parking/park_herm/4"
       ]
      }
     ]
    },
    {
     "id": "mut_eskan",
     "title": "التنسيق مع مديريه الاسكان",
     "pages": [
      6
     ],
     "columns": [
      {
       "key": "lines",
       "label": "الخطوط العامله بالموقف"
      },
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 3,
     "rows": [
      {
       "no": 1,
       "stop": "موقف بشتيل بأوسيم",
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "تحرير – اسعاف – أرض اللواء – كيت كات – السبتيه",
       "printedCountText": "160 سياره",
       "countNote": "خانة عدد السيارات في المستند لا تحمل رقمًا، بل نصًّا مطبوعًا: 160 سياره",
       "id": "awkaf_mutawara/mut_eskan/1"
      },
      {
       "no": 2,
       "stop": "موقف ابو رواش بالمنصوريه",
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "الهرم – نكلا – هاير – المناشى – المنصوريه",
       "printedCountText": "230 سياره",
       "countNote": "خانة عدد السيارات في المستند لا تحمل رقمًا، بل نصًّا مطبوعًا: 230 سياره",
       "id": "awkaf_mutawara/mut_eskan/2"
      },
      {
       "no": 3,
       "stop": "موقف المشابك بجوار محطه مترو فيصل",
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "الملكه – نهايه شارع المساكن",
       "printedCountText": "100 سياره",
       "countNote": "خانة عدد السيارات في المستند لا تحمل رقمًا، بل نصًّا مطبوعًا: 100 سياره",
       "id": "awkaf_mutawara/mut_eskan/3"
      }
     ],
     "note": "خانة عدد السيارات مطبوعة كلمات لا رقمًا («160 سياره» ...)؛ النص المطبوع محفوظ في printedCountText لكل صف، ولم يُحوَّل إلى رقم في values."
    },
    {
     "id": "mut_haya1",
     "title": "مبادرة حياه كريمه (الجدول الأول)",
     "pages": [
      7,
      8
     ],
     "columns": [
      {
       "key": "lines",
       "label": "الخطوط العامله بالموقف"
      },
      {
       "key": "works",
       "label": "بيان التطوير الذى تم"
      },
      {
       "key": "note",
       "label": "ملاحظات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 8,
     "rows": [
      {
       "no": 1,
       "stop": "موقف الرميل اطفيح",
       "page": 7,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "بنى سويف – حلوان",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "id": "awkaf_mutawara/mut_haya1/1"
      },
      {
       "no": 2,
       "stop": "موقف صول باطفيح",
       "page": 7,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "الصف – حلوان",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "id": "awkaf_mutawara/mut_haya1/2"
      },
      {
       "no": 3,
       "stop": "موقف القبايات باطفيح",
       "page": 7,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "حلوان – الصف",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "id": "awkaf_mutawara/mut_haya1/3"
      },
      {
       "no": 4,
       "stop": "موقف الشوبك بالصف",
       "page": 7,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "حلوان – الصف – بنى سويف",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "id": "awkaf_mutawara/mut_haya1/4"
      },
      {
       "no": 5,
       "stop": "موقف الاخصاص الصف",
       "page": 7,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "الصف – حلوان",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "id": "awkaf_mutawara/mut_haya1/5"
      },
      {
       "no": 6,
       "stop": "موقف كفر قنديل اطفيح",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": "الصف – اطفيح الرئيسى",
       "works": "اسوار – بردورات داخليه – غرف تفتيش (صرف – مياه – كهرباء) – دورات مياه – مكتب ادارة – نظام مراقبة – اعمال انارة – كافتيريا – غرفه امن",
       "note": "لم يتم التشغيل الفعلى حتى تاريخه نظراً لان الطريق غير ممهد",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف.",
       "id": "awkaf_mutawara/mut_haya1/6"
      },
      {
       "no": 7,
       "stop": "موقف الديسيمى بالصف",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": null,
       "works": "لم يتم تشغيله لحين تسليم الوحدات السكنيه الخاصه بمشروع الديسيمى السكنى",
       "id": "awkaf_mutawara/mut_haya1/7",
       "sameStopAs": [
        "official_parking/park_regions/7"
       ]
      },
      {
       "no": 8,
       "stop": "موقف الصف الجديد بأرض الاحراز",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "lines": null,
       "works": "جارى اعداد الدراسه الامنيه لتشغيل الموقف ونقل المواقف العشوائيه الى داخل الموقف",
       "id": "awkaf_mutawara/mut_haya1/8",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/10"
       ]
      }
     ]
    },
    {
     "id": "mut_haya2",
     "title": "مبادرة حياه كريمه (الجدول الثانى)",
     "pages": [
      8,
      9,
      10
     ],
     "columns": [
      {
       "key": "district",
       "label": "الحى / المركز"
      },
      {
       "key": "stop",
       "label": "اسم الموقف"
      },
      {
       "key": "address",
       "label": "الموقع"
      },
      {
       "key": "lines",
       "label": "الخطوط"
      },
      {
       "key": "area",
       "label": "المساحة م2"
      },
      {
       "key": "vehicles",
       "label": "السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 8,
     "rows": [
      {
       "no": 1,
       "stop": "موقف القبايات (حياه كريمه)",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 35
       },
       "district": "اطفيح",
       "address": "قريه القبايات جوار المركز التكنولوجى",
       "lines": "حلوان – الصف",
       "area": "2400 م2",
       "id": "awkaf_mutawara/mut_haya2/1",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/3",
        "official_parking/park_regions/3"
       ]
      },
      {
       "no": 2,
       "stop": "موقف صول (حياه كريمه)",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "district": "اطفيح",
       "address": "قريه صول",
       "lines": "الصف – حلوان",
       "area": "1150 م2",
       "id": "awkaf_mutawara/mut_haya2/2",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/4"
       ]
      },
      {
       "no": 3,
       "stop": "موقف الرميل (حياه كريمه)",
       "page": 8,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "district": "اطفيح",
       "address": "قريه الرميل",
       "lines": "بنى سويف – حلوان – الصف",
       "area": "1530 م2",
       "id": "awkaf_mutawara/mut_haya2/3",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/5"
       ]
      },
      {
       "no": 4,
       "stop": "موقف كفر قنديل",
       "page": 9,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "district": "اطفيح",
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "areaNote": "خانة المساحة فارغة في المستند لهذا الصف.",
       "countNote": "خانة عدد السيارات في المستند فارغة ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "note": "عدد السيارات العامله بالموقف داخل القريه قليل جدا مما يصعب معه تحقيق ايرادات خاصاً وان معظم المواقف تعمل من الساعه 6 صباحاً حتى الثامنه مساءاً وبعض المواقف ينتهى العمل بها بعد صلاه العصر . مداخل الموقف غير ممهده لدخول السيارات 3-لا يوجد بالموقف اى مرافق ( كهرباء – مياه – صرف صحى )",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف.",
       "id": "awkaf_mutawara/mut_haya2/4",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/6",
        "official_parking/park_regions/4"
       ]
      },
      {
       "no": 5,
       "stop": "موقف الشوبك الجديد",
       "page": 9,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "district": "قطاع الصف",
       "address": "قريه المليا — الصف",
       "lines": "الصف — حلوان",
       "area": "1200 م2",
       "id": "awkaf_mutawara/mut_haya2/5",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/7",
        "official_parking/park_regions/5"
       ]
      },
      {
       "no": 6,
       "stop": "موقف الاخصاص",
       "page": 9,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "district": "قطاع الصف",
       "address": "الاخصاص ( حياه كريمه )",
       "lines": "كوبرى غمازة الكبرى",
       "area": "1200 م2",
       "id": "awkaf_mutawara/mut_haya2/6",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/8",
        "official_parking/park_regions/6"
       ]
      },
      {
       "no": 7,
       "stop": "موقف الصف الجديد",
       "page": 9,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 280
       },
       "district": "قطاع الصف",
       "address": "ارض الاحراز",
       "lines": "حلوان – المنىب – القبايات – الرميل – الودى – صول – الصف – الاخصاص",
       "area": "5000 م2",
       "id": "awkaf_mutawara/mut_haya2/7"
      },
      {
       "no": 8,
       "stop": "موقف الديسيمى بالصف",
       "page": 10,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 10
       },
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "area": "2400 م2",
       "note": "1- الموقف كائن جوار مشروع الاسكان القومى ولم يتم تسكينه حتى الان . 2- المنطقه خاليه من السكان سوف يؤدى الى عدم تشغيل الموقف لحين تسكين الوحدات ويؤدى ذلك لانعدام الايرادات بالموقف . 3- المكان غير أمن نظراً لخلوه من السكان . 4- مداخل الموقف غير ممهده لدخول السيارات . 5- لا يوجد بالموقف اى مرافق ( كهرباء – مياه – صرف صحى ) .",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف.",
       "id": "awkaf_mutawara/mut_haya2/8"
      }
     ],
     "note": "جدول واحد يبدأ في صفحة 8 بترقيمه 1-4، ويكمل في صفحة 9 بصفوف 5-7 برأس جدول جديد بعمود «العنوان» بدل «الموقع»، وينتهي في صفحة 10 بصف واحد رقمه 8 (موقف الديسيمى بالصف) بلا عنوان قسم جديد: الترقيم المتصل هو ما يربط الصفحات الثلاث. أسماء المواقف نفسها تعود في «المواقف الرسميه للاقاليم» (صفوف 3-9) بمساحات وأعداد سيارات مطابقة، وهي صفوف مستقلة محمولة كما طبعت في جدولها."
    },
    {
     "id": "mut_aqalim",
     "title": "المواقف الرسميه للاقاليم",
     "pages": [
      11,
      12,
      13
     ],
     "columns": [
      {
       "key": "district",
       "label": "الحى / المركز"
      },
      {
       "key": "stop",
       "label": "اسم الموقف"
      },
      {
       "key": "address",
       "label": "العنوان"
      },
      {
       "key": "lines",
       "label": "الخطوط"
      },
      {
       "key": "area",
       "label": "المساحة م²"
      },
      {
       "key": "vehicles",
       "label": "السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 10,
     "rows": [
      {
       "no": 1,
       "stop": "مجمع مواقف اوسيم",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "district": "اوسيم",
       "address": "جوار مستشفى اوسيم",
       "lines": "اوسيم – الوراق – الكوم الاحمر",
       "area": "270 م2",
       "id": "awkaf_mutawara/mut_aqalim/1",
       "sameStopAs": [
        "official_parking/park_regions/1"
       ]
      },
      {
       "no": 2,
       "stop": "موقف العياط الرئيسى",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 40
       },
       "district": "العياط",
       "address": "مدخل مدينه العياط شارع الجيش",
       "lines": "ميدان المنيب –العياط",
       "area": "600 م2",
       "id": "awkaf_mutawara/mut_aqalim/2",
       "sameStopAs": [
        "official_parking/park_regions/2"
       ]
      },
      {
       "no": 3,
       "stop": "موقف القبايات ( حياه كريمه )",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 35
       },
       "district": "اطفيح",
       "address": "قريه القبايات جوار المركز التكنولوجى",
       "lines": "حلوان – الصف",
       "area": "2400 م2",
       "id": "awkaf_mutawara/mut_aqalim/3",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/1",
        "official_parking/park_regions/3"
       ]
      },
      {
       "no": 4,
       "stop": "موقف صول ( حياه كريمه )",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "district": "اطفيح",
       "address": "قريه صول",
       "lines": "الصف – حلوان",
       "area": "1150 م2",
       "id": "awkaf_mutawara/mut_aqalim/4",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/2"
       ]
      },
      {
       "no": 5,
       "stop": "موقف الرميل ( حياه كريمه )",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "district": "اطفيح",
       "address": "قريه الرميل",
       "lines": "بنى سويف – حلوان– الصف",
       "area": "1530 م2",
       "id": "awkaf_mutawara/mut_aqalim/5",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/3"
       ]
      },
      {
       "no": 6,
       "stop": "موقف كفر قنديل",
       "page": 11,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "district": "اطفيح",
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "areaNote": "خانة المساحة فارغة في المستند لهذا الصف.",
       "countNote": "خانة عدد السيارات في المستند فارغة ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "note": "عدد السيارات العامله بالموقف داخل القريه قليل جدا مما يصعب معه تحقيق ايرادات خاصاً وان معظم المواقف تعمل من الساعه 6 صباحاً حتى الثامنه مساءاً وبعض المواقف ينتهى العمل بها بعد صلاه العصر . مداخل الموقف غير ممهده لدخول السيارات 3-لا يوجد بالموقف اى مرافق ( كهرباء – مياه – صرف صحى )",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف.",
       "id": "awkaf_mutawara/mut_aqalim/6",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/4",
        "official_parking/park_regions/4"
       ]
      },
      {
       "no": 7,
       "stop": "موقف الشوبك الجديد",
       "page": 12,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "district": "قطاع الصف",
       "address": "قريه المليا — الصف",
       "lines": "الصف — حلوان",
       "area": "1200 م2",
       "id": "awkaf_mutawara/mut_aqalim/7",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/5",
        "official_parking/park_regions/5"
       ]
      },
      {
       "no": 8,
       "stop": "موقف الاخصاص",
       "page": 12,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "district": "قطاع الصف",
       "address": "الاخصاص ( حياة كريمة )",
       "lines": "كوبرى غمازة الكبرى",
       "area": "1200 م2",
       "id": "awkaf_mutawara/mut_aqalim/8",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/6",
        "official_parking/park_regions/6"
       ]
      },
      {
       "no": 9,
       "stop": "موقف الديسى بالصف",
       "page": 12,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 10
       },
       "district": "قطاع الصف",
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط في المستند لا تحمل خطوطًا: تحمل تكملة الملاحظة المطبوعة (البنود 6-10). لا توجد خطوط مطبوعة لهذا الصف.",
       "note": "6- الموقف كائن جوار مشروع الاسكان القومى ولم يتم تسكينه حتى الان . 7- المنطقه خاليه من السكان سوف يؤدى الى عدم تشغيل الموقف لحين تسكين الوحدات ويؤدى ذلك لانعدام الايرادات بالموقف . 8- المكان غير أمن نظراً لخلوه من السكان . 9- مداخل الموقف غير ممهده لدخول السيارات . 10- لا يوجد بالموقف اى مرافق ( كهرباء – مياه – صرف صحى ) .",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف؛ بنودها 6-10 هنا، وبنود 1-5 مطبوعة في الصف المقابل بالجدول السابق (صفحة 10).",
       "id": "awkaf_mutawara/mut_aqalim/9",
       "area": "2400 م2"
      },
      {
       "no": 10,
       "stop": "موقف الصف الجديد بأرض الاحراز",
       "page": 13,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {},
       "district": "قطاع الصف",
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "areaNote": "خانة المساحة فارغة في المستند لهذا الصف.",
       "countNote": "خانة عدد السيارات في المستند فارغة ولا رقم فيها؛ العدد غير مطبوع لهذا الصف.",
       "note": "جارى اعداد الدراسه الامنيه لتشغيل الموقف ونقل المواقف العشوائيه الى داخل الموقف",
       "noteStatus": "ملاحظة مطبوعة في المستند عن حالة التشغيل، منقولة نصًّا بلا تصرف.",
       "id": "awkaf_mutawara/mut_aqalim/10",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya1/8"
       ]
      }
     ]
    }
   ]
  },
  {
   "id": "official_parking",
   "title": "المواقف الرسمية للسرفيس الداخلى / المواقف الرسميه للاقاليم",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81%20%D8%A7%D9%84%D8%B1%D8%B3%D9%85%D9%8A%D8%A9.pdf",
   "sourceMd5": "6f4866aa89e6e810e5f6e4d369b7c3db",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة",
   "pages": 7,
   "totalsPrinted": false,
   "totalsNote": "هذا المستند لا يطبع أي إجمالي: لا إجمالي للجدول ولا للوثيقة، فلا يوجد تحقق من جهة المستند على نقل هذه الصفوف. القراءة الثانية بالعين لكل الصفحات السبع هي التحقق الوحيد.",
   "sectionsNote": "ثلاث كتل: جدول «المواقف الرسمية للسرفيس الداخلى» (11 صفًا، صفحات 1-3)، وجدول مواقف قطاع الهرم (4 صفوف، صفحات 3-4)، وجدول «المواقف الرسميه للاقاليم» (7 صفوف، صفحات 4-6) الذي يبدأ في صفحة 4 بعنوان قسم مطبوع. الترقيم يعيد نفسه من 1 في كل جدول، فالمعرّف هو الجدول مع الرقم.",
   "columnsNote": "الأعمدة كما هي مطبوعة في كل جدول. في جدول الاقاليم وكتلة قطاع الصف عناوين عمودين لا تطابق محتواهما (الخطوط/الموقع): نُقلت القيم بحسب معناها المطبوع وسُجل التعارض في corrections. عدد السيارات ليس أجرة ولا مواعيد ولا سعة.",
   "operationStatusNote": "المستند بلا تاريخ نشر، لذلك currentOperationConfirmed=false في كل صف ومع تاريخ فحص sourceCheckedAt. عمود «حاله الموقف» المطبوع «منشأ» لا يعني تشغيلًا مؤكدًا اليوم.",
   "corrections": [
    {
     "field": "area",
     "table": "park_regions",
     "rows": [
      5,
      6,
      7
     ],
     "was": "21200 / 21200 / 24200 م2 (قراءة سابقة عند 300 نقطة/بوصة)",
     "printed": "1200 / 1200 / 2400 م2",
     "note": "تصحيح لعكس قراءة سابقة. خانة المساحة في صفحة 6 تطبع «1200 م2» و«1200 م2» و«2400 م2»، والقراءة السابقة عدّت حرف 2 من وحدة «م2» وحرف «م» رقمين فصارت خمسة أرقام (21200 و24200). القياس الهندسي للخانة يحسم الأمر: عدد الكتل المنفصلة في الخانة خمس أو ست كتل فقط (2، م، ثم ثلاثة أو أربعة أرقام)، وارتفاع الخانة 43 بكسل كما في كل خانة مساحة أخرى في المستند. القراءة الصحيحة 1200 / 1200 / 2400."
    },
    {
     "field": "address",
     "table": "park_regions",
     "rows": [
      2
     ],
     "was": "مدخل مدينة العياط (القراءة الأولى)",
     "printed": "مدخل مدينة العياط شارع الجيش",
     "note": "صف العياط مقطوع على فاصل الصفحة 4/5: أعلى صفحة 5 يحمل «شارع الجيش» في خانة الموقع و«العياط» في خانة الخطوط، وهما تكملة الخانتين لا صف جديد. جُمعت الخانتان من الصفحتين (crop-op-p4ayyat-p5frag.png عند 300 نقطة/بوصة)."
    },
    {
     "field": "headers",
     "table": "park_regions",
     "rows": [
      1,
      2,
      3,
      4,
      5,
      6,
      7
     ],
     "was": "قراءة أولى طبّقت العناوين المطبوعة حرفيًا (الخطوط = المكان)",
     "printed": "العمود المطبوع باسم «الخطوط» يحمل مكانًا، والعمود المطبوع باسم «الموقع» يحمل خط سير",
     "note": "في جدول الاقاليم وكتلة قطاع الصف العناوين معكوسة عن محتواها. القيم نُقلت بحسب معناها: الموقع = المكان، الخطوط = خط السير. العناوين لم تُغيَّر، والتعارض مسجل."
    },
    {
     "field": "area+vehicles",
     "table": "park_regions",
     "rows": [
      5,
      6,
      7
     ],
     "was": "المساحة 25 / 25 / 10 والسيارات 21200 / 21200 / 24200 (قراءة سابقة)",
     "printed": "المساحة 25 / 25 / 10 والسيارات 1200 / 1200 / 2400 م2",
     "note": "العكس المطبوع حقيقي ومؤكَّد بصورة تجمع رأس الجدول والصفين في صفحة 6 (z-op6hdr.png): عنوان العمود «عدد السيارات» وتحته «1200 م2»، وعنوان «المساحة م2» وتحته 25. القيم نُقلت بحسب دلالتها المطبوعة (المساحة 1200/1200/2400، السيارات 25/25/10)، والمطبوع محفوظ في printedArea و printedVehicles. التصحيح الوحيد على القراءة السابقة هو عدد أرقام خانة المساحة لا موقعها."
    },
    {
     "field": "rows",
     "table": "park_regions",
     "rows": [
      1
     ],
     "was": "قراءة أولى عدّت صف اوسيم في صفحة 4 فقط",
     "printed": "صفحة 5 تعيد رأس الجدول مع صف اوسيم نفسه (270 م2 / 25) بترتيب خانات معكوس",
     "note": "الصف محمول مرة واحدة ولم يُضاعف؛ التكرار المطبوع مسجل في note الجدول."
    },
    {
     "field": "area",
     "table": "park_herm",
     "rows": [
      1,
      2
     ],
     "was": "26000 م2 / 24000 م2 (قراءة سابقة)",
     "printed": "6000 م2 / 4000 م2",
     "note": "الخطأ نفسه في كتلة قطاع الهرم: «6000 م2» في صفحة 3 و«4000 م2» في صفحة 4 قُرئتا خمسة أرقام لأن حرف 2 وحرف م عُدّا رقمين. قص خانة صفحة 3 (z-op3bot.png) يقرأ «2 م 6 0 0 0» = 6000 م2 مع 250 سيارة، وصفحة 4 تطبع «4000 م2» مع 300 سيارة."
    }
   ],
   "tables": [
    {
     "id": "park_internal",
     "title": "المواقف الرسمية للسرفيس الداخلى",
     "pages": [
      1,
      2,
      3
     ],
     "columns": [
      {
       "key": "sector",
       "label": "القطاع"
      },
      {
       "key": "stop",
       "label": "اسم الموقف"
      },
      {
       "key": "address",
       "label": "العنوان"
      },
      {
       "key": "lines",
       "label": "الخطوط"
      },
      {
       "key": "state",
       "label": "حاله الموقف"
      },
      {
       "key": "area",
       "label": "المساحة م2"
      },
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 11,
     "rows": [
      {
       "no": 1,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 30
       },
       "stop": "موقف- نصر الدين",
       "sector": "غرب",
       "address": "اسفل محور كمال عامر امام مديريه الطب البيطرى",
       "lines": "العمرانيه- البوابات – المروطيه ترسا",
       "state": "منشأ",
       "area": "700 م2",
       "id": "official_parking/park_internal/1"
      },
      {
       "no": 2,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 75
       },
       "stop": "موقف الشورجبى",
       "sector": "غرب",
       "address": "اخر ش العشرين",
       "lines": "السيدهعائشه – الدقى – مترو – الجيزة القصر العينى",
       "state": "منشأ",
       "area": "1100 م2",
       "id": "official_parking/park_internal/2",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/3"
       ]
      },
      {
       "no": 3,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 150
       },
       "stop": "موقف العامل الاول",
       "sector": "قطاع شمال وقطاع وسط",
       "address": "ش العامل الاول",
       "lines": "السلام – رمسيس – الساحل – المناشى- مؤسسه – اكتوبر",
       "state": "منشأ",
       "area": "1160 م2",
       "id": "official_parking/park_internal/3",
       "sameStopAs": [
        "awkaf_mutawara/mut_dev/2"
       ]
      },
      {
       "no": 4,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 150
       },
       "stop": "موقف البوهى الجديد",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "ش البوهى – قبل دخلة",
       "lines": "اسعاف – عتبة- الكيكات",
       "state": "منشأ",
       "area": "1050 م2",
       "id": "official_parking/park_internal/4",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/12"
       ]
      },
      {
       "no": 5,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 50
       },
       "stop": "موقف ناهيا من الخارج",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "ش السودان",
       "lines": "وزاره الزراعه– مدينه نصر – عبود المنـيب – هرم دائرى",
       "state": "منشأ",
       "area": "2525 م2",
       "id": "official_parking/park_internal/5"
      },
      {
       "no": 6,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 85
       },
       "stop": "موقف كوبرى الخشب",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "كوبرى الخشب",
       "lines": "دائرى فيصل مروطية القومية",
       "state": "منشأ",
       "area": "1200 م2",
       "id": "official_parking/park_internal/6",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/7"
       ]
      },
      {
       "no": 7,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 70
       },
       "stop": "موقف ارض اللواء الرئيسى",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "مرلقان ارض اللواء اسفل محور كمال عامر",
       "lines": "البراجيل – الطريق الابيض- بولاق الدكتور – مترو البحوث",
       "state": "منشأ",
       "area": "2700 م2",
       "id": "official_parking/park_internal/7"
      },
      {
       "no": 8,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 64
       },
       "stop": "موقف ارض اللواء الاقليمى",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "ش السودان",
       "lines": "الخطوط",
       "state": "منشأ",
       "area": "2500 م2",
       "id": "official_parking/park_internal/8"
      },
      {
       "no": 9,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 60
       },
       "stop": "موقف ميدان لبنان",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "امام الهوارى",
       "lines": "العمرانيه- البوابات – المروطيه ترسا",
       "state": "منشأ",
       "area": "2200 م2",
       "id": "official_parking/park_internal/9",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/5"
       ]
      },
      {
       "no": 10,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 90
       },
       "stop": "مجمع مواقف ناهيا من الداخل ( أ-ب )",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "اول ش ناهيا من الداخل",
       "lines": "السيدهعائشه – الدقى – مترو – الجيزة",
       "state": "منشأ",
       "area": "1500 م2",
       "id": "official_parking/park_internal/10"
      },
      {
       "no": 11,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 275
       },
       "stop": "موقف ميدان الجيزة",
       "sector": "قطاع جنوب",
       "address": "جوار مسجد الاستقامه بميدان الجيزة",
       "lines": "السلام – رمسيس – الساحل – المناشى- مؤسسه – اكتوبر",
       "state": "منشأ",
       "area": "4800 م2",
       "id": "official_parking/park_internal/11"
      }
     ],
     "note": "عمود «حاله الموقف» مطبوع «منشأ» في كل صفوف هذا الجدول؛ نُقل كما هو ولا يعني تشغيلًا مؤكدًا اليوم. خانة القطاع مدمجة وتُطبع مرة واحدة لكل كتلة."
    },
    {
     "id": "park_herm",
     "title": "مواقف قطاع الهرم",
     "pages": [
      3,
      4
     ],
     "columns": [
      {
       "key": "sector",
       "label": "الحى / المركز"
      },
      {
       "key": "stop",
       "label": "اسم الموقف"
      },
      {
       "key": "address",
       "label": "العنوان"
      },
      {
       "key": "state",
       "label": "حاله الموقف"
      },
      {
       "key": "area",
       "label": "المساحة"
      },
      {
       "key": "vehicles",
       "label": "السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 4,
     "rows": [
      {
       "no": 1,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 250
       },
       "stop": "مجمع موقف المروطية طريق سقارة السياحى إتجاه الهرم",
       "sector": "قطاع الهرم",
       "address": "اسفل محور المروطية",
       "state": "منشأ",
       "area": "6000 م2",
       "id": "official_parking/park_herm/1"
      },
      {
       "no": 2,
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 300
       },
       "stop": "مجمع موقف المروطية إتجاه سنترال المروطية (بنى ش فيصل والهرم)",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "اسفل محور المروطية",
       "state": "منشأ",
       "area": "4000 م2",
       "id": "official_parking/park_herm/2"
      },
      {
       "no": 3,
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "stop": "موقف الشيشينى",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "اعلى تغطيته ترعه المروطيه أمام ش الشيشين",
       "state": "منشأ",
       "area": "2300 م2",
       "id": "official_parking/park_herm/3",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/4"
       ]
      },
      {
       "no": 4,
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 160
       },
       "stop": "موقف الصحابه",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "اعلى تغطيته المروطيه أمام مدخل المنشيه",
       "state": "منشأ",
       "area": "14000 م2",
       "id": "official_parking/park_herm/4",
       "sameStopAs": [
        "awkaf_mutawara/mut_taqneen/13"
       ],
       "printedArea": "14 الف م2",
       "fieldCorrections": [
        {
         "field": "area",
         "from": "14 الف م2 (بالحروف)",
         "to": "14000 م2",
         "evidence": "صفحة 4 تطبع المساحة بالكلمات «14 الف م2»؛ حُوّلت إلى العدد نفسه ليكون للعمود شكل واحد، والمطبوع محفوظ في printedArea.",
         "readAt": "2026-12-06"
        }
       ]
      }
     ],
     "note": "عمود المساحة يطبع «14 الف م2» بالكلمات في الصف الرابع، وهو الدليل الداخلى على أن العدد الكبير في هذا المستند هو المساحة لا عدد السيارات."
    },
    {
     "id": "park_regions",
     "title": "المواقف الرسميه للاقاليم",
     "pages": [
      4,
      5,
      6
     ],
     "columns": [
      {
       "key": "sector",
       "label": "الحى / المركز"
      },
      {
       "key": "stop",
       "label": "اسم الموقف"
      },
      {
       "key": "address",
       "label": "الموقع"
      },
      {
       "key": "lines",
       "label": "الخطوط"
      },
      {
       "key": "area",
       "label": "المساحة م2"
      },
      {
       "key": "vehicles",
       "label": "السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 7,
     "rows": [
      {
       "no": 1,
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "stop": "مجمع مواقف اوسيم",
       "sector": "اوسيم",
       "address": "جوار مستشفى اوسيم",
       "lines": "اوسيم - الوراق – الكوم الاحمر",
       "area": "270 م2",
       "id": "official_parking/park_regions/1",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/1"
       ]
      },
      {
       "no": 2,
       "page": 4,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 40
       },
       "stop": "موقف العياط الرئيسى",
       "sector": "العياط",
       "address": "مدخل مدينة العياط شارع الجيش",
       "lines": "ميدان المنيب – العياط",
       "area": "600 م2",
       "id": "official_parking/park_regions/2",
       "sameStopAs": [
        "awkaf_mutawara/mut_aqalim/2"
       ]
      },
      {
       "no": 3,
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 35
       },
       "stop": "موقف القبايات ( حياه كريمه )",
       "sector": "اطفيح",
       "address": "قريه القبايات جوار المركز التكنولوجى",
       "lines": "حلوان – الصف",
       "area": "2400 م2",
       "id": "official_parking/park_regions/3",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/1",
        "awkaf_mutawara/mut_aqalim/3"
       ]
      },
      {
       "no": 4,
       "page": 5,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 100
       },
       "stop": "موقف كفر قنديل",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "addressNote": "خانة العنوان/الموقع فارغة في المستند لهذا الصف.",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "area": "1150 م2",
       "id": "official_parking/park_regions/4",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/4",
        "awkaf_mutawara/mut_aqalim/6"
       ]
      },
      {
       "no": 5,
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "stop": "موقف الشوبك الجديد",
       "sector": "قطاع الصف",
       "address": "قريه المليا – الصف",
       "lines": "الصف – حلوان",
       "area": "1200 م2",
       "printedArea": "25",
       "printedVehicles": "1200 م2",
       "numbersNote": "المساحة 1200 م2 وعدد السيارات 25. العمودان في هذه الكتلة معكوسان طباعةً: الأرقام التي تحمل وحدة «م2» مطبوعة تحت عنوان «عدد السيارات»، والأعداد 25/25/10 تحت عنوان «المساحة م2». القيم منقولة بحسب دلالتها، والمطبوع في مكانه محفوظ في printedArea و printedVehicles لهذا الصف.",
       "id": "official_parking/park_regions/5",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/5",
        "awkaf_mutawara/mut_aqalim/7"
       ]
      },
      {
       "no": 6,
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "stop": "موقف الاخصاص",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "الاخصاص ( حياة كريمة )",
       "lines": "كوبرى غمازة الكبرى",
       "area": "1200 م2",
       "printedArea": "25",
       "printedVehicles": "1200 م2",
       "numbersNote": "المساحة 1200 م2 وعدد السيارات 25. العمودان في هذه الكتلة معكوسان طباعةً: الأرقام التي تحمل وحدة «م2» مطبوعة تحت عنوان «عدد السيارات»، والأعداد 25/25/10 تحت عنوان «المساحة م2». القيم منقولة بحسب دلالتها، والمطبوع في مكانه محفوظ في printedArea و printedVehicles لهذا الصف.",
       "id": "official_parking/park_regions/6",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya2/6",
        "awkaf_mutawara/mut_aqalim/8"
       ]
      },
      {
       "no": 7,
       "page": 6,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 10
       },
       "stop": "موقف الديسيمى بالصف",
       "sectorNote": "خانة القطاع مدمجة ومطبوعة مرة واحدة لكل كتلة؛ لا تُطبع لهذا الصف ويُسند إلى الكتلة التي تعلوه.",
       "address": "1- الموقف كائن جوار مشروع الاسكان القومى ولم يتم تسكينه حتى الان . 2- المنطقه خاليه من السكان سوف يؤدى الى عدم تشغيل الموقف لحين تسكين الوحدات ويؤدى ذلك لانعدام الايرادات بالموقف . 3- المكان غير أمن نظراً لخلوه من السكان . 4- مداخل الموقف غير ممهده لدخول السيارات . 5- لا يوجد بالموقف اى مرافق ( كهرباء – مياه – صرف صحى ) .",
       "linesNote": "خانة الخطوط فارغة في المستند لهذا الصف.",
       "area": "2400 م2",
       "printedArea": "10",
       "printedVehicles": "2400 م2",
       "numbersNote": "المساحة 2400 م2 وعدد السيارات 10. العمودان في هذه الكتلة معكوسان طباعةً: الأرقام التي تحمل وحدة «م2» مطبوعة تحت عنوان «عدد السيارات»، والأعداد 25/25/10 تحت عنوان «المساحة م2». القيم منقولة بحسب دلالتها، والمطبوع في مكانه محفوظ في printedArea و printedVehicles لهذا الصف.",
       "id": "official_parking/park_regions/7",
       "sameStopAs": [
        "awkaf_mutawara/mut_haya1/7"
       ]
      }
     ],
     "note": "صف موقف العياط مقطوع على فاصل الصفحة 4/5: «مدخل مدينة العياط» تُكمل في أعلى صفحة 5 بـ«شارع الجيش»، و«ميدان المنيب –» تُكمل بـ«العياط». صفحة 5 تعيد في أسفلها رأس الجدول مع صف اوسيم نفسه بترتيب خانات معكوس؛ الصف محمول مرة واحدة. كتلة قطاع الصف (صفحة 6) تطبع الأرقام تحت عنوانين معكوسين عن بقية المستند — انظر numbersNote في صفوفها."
    }
   ]
  },
  {
   "id": "coop_assoc",
   "title": "الجمعيات التعاونية (نقل الركاب / الانتاجية / الاجتماعية)",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%A7%D9%84%D8%AC%D9%85%D8%B9%D9%8A%D8%A7%D8%AA%20%D8%A7%D9%84%D8%AA%D8%B9%D8%A7%D9%88%D9%86%D9%8A%D8%A9.pdf",
   "sourceMd5": "fd5fcc018c34204ede444a7eacc1c033",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة",
   "pages": 2,
   "totalsPrinted": true,
   "totalsNote": "الجدول الأول فقط يطبع إجماليًا (45) وهو مطابق لمجموع صفيه؛ الجدولان الآخران لا يطبعان إجماليًا عامًّا.",
   "sectionsNote": "ثلاثة جداول في صفحتين، كل جدول بعنوانه المطبوع وقانونه: (110) لسنة 1975 للجمعيات الإنتاجية و(109) لسنة 1975 للاجتماعية. الترقيم يعيد نفسه في كل جدول.",
   "columnsNote": "الأعمدة كما هي مطبوعة. هذه صفوف جمعيات لا مواقف: لا تحمل اسم موقف ولا تُدرج في تجميع الأسماء. عدد السيارات إجمالي لكل جمعية كما طبع.",
   "operationStatusNote": "المستند بلا تاريخ نشر، لذلك currentOperationConfirmed=false في كل صف مع تاريخ فحص sourceCheckedAt.",
   "corrections": [
    {
     "field": "lines",
     "table": "coop_passenger",
     "rows": [
      2
     ],
     "was": "الصف/كيتكات /اوراق",
     "printed": "الصف/كيتكات /وراق",
     "note": "قص خانة الخط عند تكبير 2x لصفحة 1 (z-ca-p1r2lines.png) يقرأ «وراق» بلا ألف. بقية المستند مطابق: جدولا الانتاجية والاجتماعية وأرقامهما وإجمالي الجدول الأول 45 = 19+26."
    }
   ],
   "tables": [
    {
     "id": "coop_passenger",
     "title": "الجمعيات التعاونية لنقل الركاب",
     "pages": [
      1
     ],
     "columns": [
      {
       "key": "association",
       "label": "اسم الجمعيه"
      },
      {
       "key": "lines",
       "label": "الخط"
      },
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": {
      "vehicles": "45"
     },
     "rowsSum": 2,
     "rows": [
      {
       "no": 1,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 19
       },
       "association": "جمعيه الحوامديه",
       "lines": "الجيزه/بدرشين /جامعه",
       "id": "coop_assoc/coop_passenger/1"
      },
      {
       "no": 2,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 26
       },
       "association": "الصف",
       "lines": "الصف/كيتكات /وراق",
       "id": "coop_assoc/coop_passenger/2",
       "correctedFrom": {
        "lines": "الصف/كيتكات /اوراق"
       },
       "lineCorrections": [
        {
         "field": "lines",
         "from": "الصف/كيتكات /اوراق",
         "to": "الصف/كيتكات /وراق",
         "page": 1,
         "evidence": "قص خانة الخط عند تكبير 2x من صفحة 1 (z-ca-p1r2lines.png): المطبوعة «وراق» بلا ألف، والقراءة السابقة أضافت ألفًا فصارت «اوراق».",
         "readAt": "2026-12-06"
        }
       ]
      }
     ],
     "note": "الجدول يطبع إجماليًا واحدًا (45) وهو مطابق لمجموع صفيه (19+26)."
    },
    {
     "id": "coop_productive",
     "title": "الجمعيات التعاونيه الانتاجيه",
     "pages": [
      1
     ],
     "columns": [
      {
       "key": "association",
       "label": "اسم الجمعيه"
      },
      {
       "key": "lines",
       "label": "خط السير"
      },
      {
       "key": "vehicles",
       "label": "اجمالى عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 5,
     "rows": [
      {
       "no": 1,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 170
       },
       "association": "جمعية نقل الركاب بالجيزه",
       "lines": [
        "6 اكتوبر – امبايه",
        "الهرم – امبايه",
        "فيصل – امبايه",
        "الجيزه – امبايه"
       ],
       "id": "coop_assoc/coop_productive/1"
      },
      {
       "no": 2,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 26
       },
       "association": "جمعية نقل الركاب 6 اكتوبر",
       "lines": [
        "6 اكتوبر – امبايه",
        "الجيزه – امبايه"
       ],
       "id": "coop_assoc/coop_productive/2"
      },
      {
       "no": 3,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 8
       },
       "association": "جمعية نقل الركاب بإمبابه",
       "lines": [
        "امبايه – الهرم",
        "امبايه – 6 اكتوبر",
        "الجيزه – امبايه"
       ],
       "id": "coop_assoc/coop_productive/3"
      },
      {
       "no": 4,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 65
       },
       "association": "جمعية نقل الركاب بالهرم",
       "lines": [
        "امبايه – الهرم",
        "امبايه – فيصل",
        "الجيزه – امبايه"
       ],
       "id": "coop_assoc/coop_productive/4"
      },
      {
       "no": 5,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 19
       },
       "association": "جمعية الحوامديه",
       "lines": [
        "البدرشين – الجيزه – الجامعه"
       ],
       "id": "coop_assoc/coop_productive/5"
      }
     ],
     "note": "لا يوجد إجمالي عام مطبوع؛ الخانة الأخيرة إجمالي لكل جمعية على حدة، والخطوط نقطية داخل الخانة نفسها كما طبعت."
    },
    {
     "id": "coop_social",
     "title": "الجمعيات التعاونيه للخدمات الاجتماعيه",
     "pages": [
      2
     ],
     "columns": [
      {
       "key": "association",
       "label": "اسم الجمعيه"
      },
      {
       "key": "lines",
       "label": "خط السير"
      },
      {
       "key": "vehicles",
       "label": "اجمالى عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 3,
     "rows": [
      {
       "no": 1,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 130
       },
       "association": "جمعية نقل الركاب بأم خنان",
       "lines": "6 اكتوبر – امبايه",
       "id": "coop_assoc/coop_social/1"
      },
      {
       "no": 1,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 25
       },
       "association": "جمعية نقل الركاب بأم خنان",
       "lines": "المنيب – البدرشين",
       "noNote": "الرقم المطبوع في عمود «م» لهذا السطر هو 1 أيضًا: الجمعية نفسها على سطرين بإجماليين منفصلين، فالمعرّف يحمل -b لتمييز السطر الثاني.",
       "id": "coop_assoc/coop_social/1-b"
      },
      {
       "no": 2,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-06",
       "values": {
        "vehicles": 140
       },
       "association": "جمعية نقل الركاب بالبوهى",
       "lines": "6 اكتوبر – امبايه",
       "id": "coop_assoc/coop_social/2"
      }
     ],
     "note": "جمعية أم خنان تظهر على سطرين بإجماليين منفصلين (130 و25) لأنهما خطان مختلفان؛ لم يُجمعا. لا يوجد إجمالي عام مطبوع."
    }
   ]
  },
  {
   "id": "service_vehicles",
   "title": "خطوط سير سيارات السرفيس الداخلى",
   "source": "http://www.giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3%20%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D9%84%D8%A9%20%D8%AF%D8%A7%D8%AE%D9%84%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
   "sourceMd5": "a37b2f5230b39b53dde2712c65b1936a",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة",
   "pages": 4,
   "totalsPrinted": false,
   "totalsNote": "المستند لا يطبع أي إجمالي: لا إجمالي للصفحة ولا للوثيقة، فلا يوجد تحقق من جهة المستند على نقل هذه الأرقام.",
   "sectionsNote": "جدول واحد متصل بترقيم 1-80 على أربع صفحات، ثم تعيد الصفحتان 3 و4 طباعة الصفوف 61-80 كاملة (61-70 في صفحة 3، 71-80 في صفحة 4).",
   "columnsNote": "الأعمدة كما هي مطبوعة: م | خط السير | عدد السيارات. عدد السيارات ليس أجرة ولا مواعيد ولا سعة، وخط السير منقول كما طبع بلا توحيد للرسم الإملائى.",
   "operationStatusNote": "المستند بلا تاريخ نشر، لذلك currentOperationConfirmed=false في كل صف مع تاريخ فحص sourceCheckedAt.",
   "corrections": [
    {
     "field": "note",
     "table": "srv_routes",
     "rows": [
      61,
      62,
      63,
      64,
      65,
      66,
      67,
      68,
      69,
      70,
      71,
      72,
      73,
      74,
      75,
      76,
      77,
      78,
      79,
      80
     ],
     "was": "ملاحظة القراءة الأولى: الصفحة الثالثة تعيد الصفوف 61-70 فقط",
     "printed": "الصفحة الثالثة تعيد 61-70، والصفحة الرابعة تعيد 71-80، فالكتلة المكررة هي 61-80",
     "note": "القراءة الثانية قرأت الصفحة الرابعة أيضًا: الصفوف 71-80 مطبوعة مرتين بنفس الأرقام والنصوص. القيم متطابقة في النسختين، والكتلة محمولة مرة واحدة."
    }
   ],
   "tables": [
    {
     "id": "srv_routes",
     "title": "خطوط سير سيارات السرفيس الداخلى",
     "pages": [
      1,
      2,
      3,
      4
     ],
     "columns": [
      {
       "key": "route",
       "label": "خط السير"
      },
      {
       "key": "vehicles",
       "label": "عدد السيارات"
      }
     ],
     "printedTotals": null,
     "rowsSum": 80,
     "rows": [
      {
       "no": 1,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 155
       },
       "route": "ميدان الجيزه-الهرم",
       "id": "service_vehicles/srv_routes/1"
      },
      {
       "no": 2,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 391
       },
       "route": "ميدان الجيزه- فيصل",
       "id": "service_vehicles/srv_routes/2"
      },
      {
       "no": 3,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 288
       },
       "route": "ميدان الجيزه- ابو الهول",
       "id": "service_vehicles/srv_routes/3"
      },
      {
       "no": 4,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 61
       },
       "route": "ميدان الجيزه-امبابه",
       "id": "service_vehicles/srv_routes/4",
       "correctedFrom": {
        "route": "ميدان الجيزه-امبايه"
       },
       "routeCorrectedFrom": "ميدان الجيزه-امبايه",
       "routeCorrection": {
        "readAt": "2026-12-05",
        "source": "http://giza.gov.eg/citizens/Transport%20project/DocLib1/%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA%20%D8%A7%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3%20%D8%A7%D9%84%D8%B9%D8%A7%D9%85%D9%84%D8%A9%20%D8%AF%D8%A7%D8%AE%D9%84%20%D9%85%D8%AD%D8%A7%D9%81%D8%B8%D8%A9%20%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9.pdf",
        "evidence": "sierfis.pdf page 1 row 4, rendered at 200 dpi and read visually (/downloads/giza2/sfm-1.png): the page prints امبابه"
       }
      },
      {
       "no": 5,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 410
       },
       "route": "ميدان الجيزه-التجديد",
       "id": "service_vehicles/srv_routes/5"
      },
      {
       "no": 6,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 47
       },
       "route": "ميدان الجيزه-ميت عقبه",
       "id": "service_vehicles/srv_routes/6"
      },
      {
       "no": 7,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 16
       },
       "route": "ميدان الجيزه-بولاق",
       "id": "service_vehicles/srv_routes/7"
      },
      {
       "no": 8,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 74
       },
       "route": "ميدان الجيزه-الكيتكات",
       "id": "service_vehicles/srv_routes/8"
      },
      {
       "no": 9,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 186
       },
       "route": "ميدان الجيزه-الوراق",
       "id": "service_vehicles/srv_routes/9"
      },
      {
       "no": 10,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 42
       },
       "route": "ميدان الجيزه-العمرانيه",
       "id": "service_vehicles/srv_routes/10"
      },
      {
       "no": 11,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 96
       },
       "route": "ميدان الجيزه-السيدهعائشه",
       "id": "service_vehicles/srv_routes/11"
      },
      {
       "no": 12,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 97
       },
       "route": "ميدان الجيزه-صفط اللبن",
       "id": "service_vehicles/srv_routes/12"
      },
      {
       "no": 13,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 57
       },
       "route": "ميدان الجيزه-مدينه نصر",
       "id": "service_vehicles/srv_routes/13"
      },
      {
       "no": 14,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 29
       },
       "route": "ميدان الجيزه-مصر الجديده",
       "id": "service_vehicles/srv_routes/14"
      },
      {
       "no": 15,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 42
       },
       "route": "ميدان الجيزه-حلوان",
       "id": "service_vehicles/srv_routes/15"
      },
      {
       "no": 16,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 20
       },
       "route": "ميدان الجيزه-دار السلام",
       "id": "service_vehicles/srv_routes/16"
      },
      {
       "no": 17,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 32
       },
       "route": "ميدان الجيزه-السيده زينب",
       "id": "service_vehicles/srv_routes/17"
      },
      {
       "no": 18,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 95
       },
       "route": "ميدان الجيزه-المنيب",
       "id": "service_vehicles/srv_routes/18"
      },
      {
       "no": 19,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 92
       },
       "route": "الهرم – دقى – رمسيس",
       "id": "service_vehicles/srv_routes/19"
      },
      {
       "no": 20,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 62
       },
       "route": "الهرم -دائرى- رمسيس",
       "id": "service_vehicles/srv_routes/20"
      },
      {
       "no": 21,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 3
       },
       "route": "الهرم – التحرير",
       "id": "service_vehicles/srv_routes/21"
      },
      {
       "no": 22,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 84
       },
       "route": "الهرم – السيدهعائشه",
       "id": "service_vehicles/srv_routes/22"
      },
      {
       "no": 23,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 21
       },
       "route": "الهرم – دار السلام",
       "id": "service_vehicles/srv_routes/23"
      },
      {
       "no": 24,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 7
       },
       "route": "الهرم – بولاق الدكتور",
       "id": "service_vehicles/srv_routes/24"
      },
      {
       "no": 25,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 22
       },
       "route": "الهرم – حلوان",
       "id": "service_vehicles/srv_routes/25"
      },
      {
       "no": 26,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 5
       },
       "route": "الهرم – المؤسسه",
       "id": "service_vehicles/srv_routes/26"
      },
      {
       "no": 27,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 17
       },
       "route": "الهرم – عرب المعادى",
       "id": "service_vehicles/srv_routes/27"
      },
      {
       "no": 28,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 80
       },
       "route": "الهرم – مدينه نصر",
       "id": "service_vehicles/srv_routes/28"
      },
      {
       "no": 29,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 22
       },
       "route": "فيصل – امبايه",
       "id": "service_vehicles/srv_routes/29"
      },
      {
       "no": 30,
       "page": 1,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 442
       },
       "route": "فيصل – ش التحرير-موقف عبد المنعم رياض",
       "id": "service_vehicles/srv_routes/30"
      },
      {
       "no": 31,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 297
       },
       "route": "فيصل - ط الدائرى – موقف عبد المنعم رياض",
       "id": "service_vehicles/srv_routes/31"
      },
      {
       "no": 32,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 92
       },
       "route": "المنيب – بولاق",
       "id": "service_vehicles/srv_routes/32"
      },
      {
       "no": 33,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 49
       },
       "route": "المنيب – رمسيس",
       "id": "service_vehicles/srv_routes/33"
      },
      {
       "no": 34,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 63
       },
       "route": "المنيب – السيدهعائشه",
       "id": "service_vehicles/srv_routes/34"
      },
      {
       "no": 35,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 47
       },
       "route": "المنيب – زهراء مدينه نصر",
       "id": "service_vehicles/srv_routes/35"
      },
      {
       "no": 36,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 13
       },
       "route": "المنيب – فيصل",
       "id": "service_vehicles/srv_routes/36"
      },
      {
       "no": 37,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 21
       },
       "route": "محطه السكه الحديد – منشاة البكارى",
       "id": "service_vehicles/srv_routes/37"
      },
      {
       "no": 38,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 16
       },
       "route": "محطه السكه الحديد – كرداسه",
       "id": "service_vehicles/srv_routes/38"
      },
      {
       "no": 39,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 40
       },
       "route": "محطه السكه الحديد – المروطيه",
       "id": "service_vehicles/srv_routes/39"
      },
      {
       "no": 40,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 38
       },
       "route": "محطه السكه الحديد – المنيب",
       "id": "service_vehicles/srv_routes/40"
      },
      {
       "no": 41,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 47
       },
       "route": "محطه السكه الحديد – 6 اكتوبر",
       "id": "service_vehicles/srv_routes/41"
      },
      {
       "no": 42,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 102
       },
       "route": "مشعل - كرداسه",
       "id": "service_vehicles/srv_routes/42"
      },
      {
       "no": 43,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 5
       },
       "route": "مشعل - بنى يوسف",
       "id": "service_vehicles/srv_routes/43"
      },
      {
       "no": 44,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 4
       },
       "route": "امبايه – 6 اكتوبر",
       "id": "service_vehicles/srv_routes/44"
      },
      {
       "no": 45,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 226
       },
       "route": "امبايه – العتبه",
       "id": "service_vehicles/srv_routes/45"
      },
      {
       "no": 46,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 29
       },
       "route": "امبايه – بولاق",
       "id": "service_vehicles/srv_routes/46"
      },
      {
       "no": 47,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 19
       },
       "route": "امبايه – المؤسسه",
       "id": "service_vehicles/srv_routes/47"
      },
      {
       "no": 48,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 17
       },
       "route": "امبايه – روض الفرج",
       "id": "service_vehicles/srv_routes/48"
      },
      {
       "no": 49,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 3
       },
       "route": "امبايه – سوق العبور",
       "id": "service_vehicles/srv_routes/49"
      },
      {
       "no": 50,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 29
       },
       "route": "امبايه – التحرير",
       "id": "service_vehicles/srv_routes/50"
      },
      {
       "no": 51,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 3
       },
       "route": "امبايه – المظلات",
       "id": "service_vehicles/srv_routes/51"
      },
      {
       "no": 52,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 289
       },
       "route": "6اكتوبر – ش الهرم -رمسيس",
       "id": "service_vehicles/srv_routes/52"
      },
      {
       "no": 53,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 194
       },
       "route": "6اكتوبر – ط المحور -رمسيس",
       "id": "service_vehicles/srv_routes/53"
      },
      {
       "no": 54,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 5
       },
       "route": "العمرانيه – رمسيس",
       "id": "service_vehicles/srv_routes/54"
      },
      {
       "no": 55,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 6
       },
       "route": "غرب المنيب - شبرامت",
       "id": "service_vehicles/srv_routes/55"
      },
      {
       "no": 56,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 47
       },
       "route": "الوراق – رمسيس",
       "id": "service_vehicles/srv_routes/56"
      },
      {
       "no": 57,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 19
       },
       "route": "الوراق – العتبه",
       "id": "service_vehicles/srv_routes/57"
      },
      {
       "no": 58,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 14
       },
       "route": "الوراق – امبايه",
       "id": "service_vehicles/srv_routes/58"
      },
      {
       "no": 59,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 16
       },
       "route": "الوراق – روض الفرج",
       "id": "service_vehicles/srv_routes/59"
      },
      {
       "no": 60,
       "page": 2,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 79
       },
       "route": "البوهى – العتبه",
       "id": "service_vehicles/srv_routes/60"
      },
      {
       "no": 61,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 45
       },
       "route": "البوهى - التحرير",
       "id": "service_vehicles/srv_routes/61"
      },
      {
       "no": 62,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 55
       },
       "route": "البوهى – رمسيس",
       "id": "service_vehicles/srv_routes/62"
      },
      {
       "no": 63,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 27
       },
       "route": "البصراوى – رمسيس",
       "id": "service_vehicles/srv_routes/63"
      },
      {
       "no": 64,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 12
       },
       "route": "البصراوى – المظلات",
       "id": "service_vehicles/srv_routes/64"
      },
      {
       "no": 65,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 6
       },
       "route": "بولاق – العبور",
       "id": "service_vehicles/srv_routes/65"
      },
      {
       "no": 66,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 37
       },
       "route": "بولاق – الاسعاف",
       "id": "service_vehicles/srv_routes/66"
      },
      {
       "no": 67,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 13
       },
       "route": "بولاق – وزارة الزراعه",
       "id": "service_vehicles/srv_routes/67"
      },
      {
       "no": 68,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 33
       },
       "route": "بولاق – العتبه",
       "id": "service_vehicles/srv_routes/68"
      },
      {
       "no": 69,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 19
       },
       "route": "زغلول – زاويه ابو مسلم",
       "id": "service_vehicles/srv_routes/69"
      },
      {
       "no": 70,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 11
       },
       "route": "الوراق – التحرير",
       "id": "service_vehicles/srv_routes/70"
      },
      {
       "no": 71,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 16
       },
       "route": "6اكتوبر – التحرير",
       "id": "service_vehicles/srv_routes/71"
      },
      {
       "no": 72,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 9
       },
       "route": "صفط اللبن – التحرير",
       "id": "service_vehicles/srv_routes/72"
      },
      {
       "no": 73,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 11
       },
       "route": "كرداسه – السيده زينب",
       "id": "service_vehicles/srv_routes/73"
      },
      {
       "no": 74,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 35
       },
       "route": "لعبه – العتبه",
       "id": "service_vehicles/srv_routes/74"
      },
      {
       "no": 75,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 5
       },
       "route": "اسفل فيصل - كفر طهرمس",
       "id": "service_vehicles/srv_routes/75"
      },
      {
       "no": 76,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 32
       },
       "route": "ارض اللواء – فيصل",
       "id": "service_vehicles/srv_routes/76"
      },
      {
       "no": 77,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 29
       },
       "route": "ارض اللواء – الهرم",
       "id": "service_vehicles/srv_routes/77"
      },
      {
       "no": 78,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 5
       },
       "route": "اسفل المحور - الكيلو 40",
       "id": "service_vehicles/srv_routes/78"
      },
      {
       "no": 79,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 47
       },
       "route": "ميدان الرمايه – المنطقهالصناعيه",
       "id": "service_vehicles/srv_routes/79"
      },
      {
       "no": 80,
       "page": 3,
       "currentOperationConfirmed": false,
       "sourceCheckedAt": "2026-12-05",
       "values": {
        "vehicles": 9
       },
       "route": "فيصل - مدينه السلام",
       "id": "service_vehicles/srv_routes/80"
      }
     ],
     "note": "الصفحة الثالثة تطبع الصفوف 61-80 ثم تعيد 61-70، والصفحة الرابعة تعيد 71-80؛ الكتلة المكررة (61-80) محمولة مرة واحدة ولم تُضاعف. الصفوف هنا خطوط سير لا مواقف، فلا تحمل اسم موقف ولا تدخل في sameStopAs."
    }
   ]
  },
  {
   "id": "tariff_midan_giza",
   "title": "اسعار تعريفة الركوب لوسائل المواصلات الخطوط الداخلية (السرفيس الداخلي)",
   "source": "https://www.almasryalyoum.com/news/details/4218934",
   "sourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
   "sourceMd5": "206d362765cfe4035b80590c5ae58d47",
   "publisher": "الجهاز التنفيذي لمشروع النقل الجماعي – محافظة الجيزة (الجدول الرسمي، منشور في المصري اليوم 10 مارس 2026)",
   "sourcePublishedAt": "2026-03-10",
   "sourceCheckedAt": "2026-12-06",
   "pages": 1,
   "tables": [
    {
     "id": "sarfis_dakhili",
     "title": "اولاً: السرفيس الداخلي",
     "pages": [
      1
     ],
     "columns": [
      {
       "key": "fareCurrentEGP",
       "label": "التعريفة المقررة حالياً (ج.م)"
      },
      {
       "key": "fareAfterIncreaseEGP",
       "label": "التعريفة بعد زيادة 17٪ (ج.م)"
      }
     ],
     "rowsSum": 22,
     "rows": [
      {
       "id": "tariff_midan_giza/sarfis_dakhili/1",
       "no": 1,
       "from": "ميدان الجيزة",
       "to": "نهاية الهرم",
       "page": 1,
       "values": {
        "fareCurrentEGP": 8.0,
        "fareAfterIncreaseEGP": 9.5
       },
       "printed": {
        "fareCurrent": "8٫00",
        "fareAfterIncrease": "9٫50"
       },
       "fare": "9.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 8.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/2",
       "no": 2,
       "from": "ميدان الجيزة",
       "to": "نهاية فيصل",
       "page": 1,
       "values": {
        "fareCurrentEGP": 8.0,
        "fareAfterIncreaseEGP": 9.5
       },
       "printed": {
        "fareCurrent": "8٫00",
        "fareAfterIncrease": "9٫50"
       },
       "fare": "9.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 8.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/3",
       "no": 3,
       "from": "ميدان الجيزة",
       "to": "ابو الهول",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/4",
       "no": 4,
       "from": "ميدان الجيزة",
       "to": "التجنيد",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/5",
       "no": 5,
       "from": "ميدان الجيزة",
       "to": "العمرانيه",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/6",
       "no": 6,
       "from": "ميدان الجيزة",
       "to": "الكيت كات",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/7",
       "no": 7,
       "from": "ميدان الجيزة",
       "to": "صفط اللبن",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/8",
       "no": 8,
       "from": "ميدان الجيزة",
       "to": "الوراق كورنيش",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/9",
       "no": 9,
       "from": "ميدان الجيزة",
       "to": "الوراق دائرى",
       "page": 1,
       "values": {
        "fareCurrentEGP": 11.0,
        "fareAfterIncreaseEGP": 13.0
       },
       "printed": {
        "fareCurrent": "11٫00",
        "fareAfterIncrease": "13٫00"
       },
       "fare": "13.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 11.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/10",
       "no": 10,
       "from": "ميدان الجيزة",
       "to": "السيده عائشه",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.5,
        "fareAfterIncreaseEGP": 8.5
       },
       "printed": {
        "fareCurrent": "7٫50",
        "fareAfterIncrease": "8٫50"
       },
       "fare": "8.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.50)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/11",
       "no": 11,
       "from": "ميدان الجيزة",
       "to": "دار السلام",
       "page": 1,
       "values": {
        "fareCurrentEGP": 8.0,
        "fareAfterIncreaseEGP": 9.5
       },
       "printed": {
        "fareCurrent": "8٫00",
        "fareAfterIncrease": "9٫50"
       },
       "fare": "9.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 8.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/12",
       "no": 12,
       "from": "ميدان الجيزة",
       "to": "المعادى",
       "page": 1,
       "values": {
        "fareCurrentEGP": 13.5,
        "fareAfterIncreaseEGP": 15.5
       },
       "printed": {
        "fareCurrent": "13٫50",
        "fareAfterIncrease": "15٫50"
       },
       "fare": "15.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 13.50)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/13",
       "no": 13,
       "from": "ميدان الجيزة",
       "to": "حلوان",
       "page": 1,
       "values": {
        "fareCurrentEGP": 16.0,
        "fareAfterIncreaseEGP": 19.0
       },
       "printed": {
        "fareCurrent": "16٫00",
        "fareAfterIncrease": "19٫00"
       },
       "fare": "19.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 16.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/14",
       "no": 14,
       "from": "ميدان الجيزة",
       "to": "السيده زينب",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/15",
       "no": 15,
       "from": "ميدان الجيزة",
       "to": "كفر طهرمس",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/16",
       "no": 16,
       "from": "ميدان الجيزة",
       "to": "مساكن فيصل",
       "page": 1,
       "values": {
        "fareCurrentEGP": 7.0,
        "fareAfterIncreaseEGP": 8.0
       },
       "printed": {
        "fareCurrent": "7٫00",
        "fareAfterIncrease": "8٫00"
       },
       "fare": "8.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 7.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/17",
       "no": 17,
       "from": "ميدان الجيزة",
       "to": "كرداسه",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/18",
       "no": 18,
       "from": "ميدان الجيزة",
       "to": "منشأة البكارى",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/19",
       "no": 19,
       "from": "ميدان الجيزة",
       "to": "خاتم المرسلين – ترسا",
       "page": 1,
       "values": {
        "fareCurrentEGP": 9.0,
        "fareAfterIncreaseEGP": 10.5
       },
       "printed": {
        "fareCurrent": "9٫00",
        "fareAfterIncrease": "10٫50"
       },
       "fare": "10.50 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 9.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/20",
       "no": 20,
       "from": "ميدان الجيزة",
       "to": "خاتم المرسلين – بوابات حدائق الاهرام",
       "page": 1,
       "values": {
        "fareCurrentEGP": 16.0,
        "fareAfterIncreaseEGP": 19.0
       },
       "printed": {
        "fareCurrent": "16٫00",
        "fareAfterIncrease": "19٫00"
       },
       "fare": "19.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 16.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/21",
       "no": 21,
       "from": "ميدان الجيزة",
       "to": "دارى بوابات حدائق الاهرام",
       "page": 1,
       "values": {
        "fareCurrentEGP": 16.0,
        "fareAfterIncreaseEGP": 19.0
       },
       "printed": {
        "fareCurrent": "16٫00",
        "fareAfterIncrease": "19٫00"
       },
       "fare": "19.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 16.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      },
      {
       "id": "tariff_midan_giza/sarfis_dakhili/22",
       "no": 22,
       "from": "ميدان الجيزة",
       "to": "6 اكتوبر",
       "page": 1,
       "values": {
        "fareCurrentEGP": 16.0,
        "fareAfterIncreaseEGP": 19.0
       },
       "printed": {
        "fareCurrent": "16٫00",
        "fareAfterIncrease": "19٫00"
       },
       "fare": "19.00 ج (التعريفة بعد زيادة 17٪ المعلنة 10 مارس 2026؛ كانت 16.00)",
       "fareSource": "https://www.almasryalyoum.com/news/details/4218934",
       "fareSourceLabel": "المصري اليوم · 10 مارس 2026 (صورة جدول التعريفة الرسمي)",
       "fareSourceKind": "صحافة — صورة الجدول الرسمي لمشروع النقل الجماعي بمحافظة الجيزة",
       "fareSourceCorroboration": "https://www.youm7.com/story/2026/3/10/%D8%AA%D8%B9%D8%B1%D9%8A%D9%81%D8%A9-%D8%A7%D9%84%D8%B1%D9%83%D9%88%D8%A8-%D9%84%D9%84%D8%B3%D8%B1%D9%81%D9%8A%D8%B3-%D8%A7%D9%84%D8%AF%D8%A7%D8%AE%D9%84%D9%89-%D9%85%D9%86-%D9%85%D9%8A%D8%AF%D8%A7%D9%86-%D8%A7%D9%84%D8%AC%D9%8A%D8%B2%D8%A9/7335360",
       "sourceDocumentDate": "2026-03-10",
       "sourceCheckedAt": "2026-12-06",
       "currentOperationConfirmed": false,
       "note": "الصف مطبوع في جدول «اولاً: السرفيس الداخلي» الصادر عن مشروع النقل الجماعي – محافظة الجيزة، منشور في المصري اليوم 10 مارس 2026. العمودان المطبوعان محفوظان كما هما: التعريفة المقررة حالياً والتعريفة بعد زيادة 17٪. لم يُتحقق من سريان التعريفة أو الخط في 6 ديسمبر 2026."
      }
     ]
    }
   ],
   "faresPresent": true,
   "faresNote": "أول مستند في هذه المجموعة يحمل تعريفة. العمودان المطبوعان محفوظان، والقيمة المعروضة هي عمود ما بعد الزيادة لأن عنوان اليوم السابع في اليوم نفسه يذكر 9.5 جنيه حتى نهاية فيصل، وهو رقم العمود الثاني في الصف 2. لا تعريفة مخترعة ولا محسوبة في البيانات."
  }
 ]
}

// ---- Counts, derived --------------------------------------------------------
// Every count below is computed from documents[].tables[].rows when this module loads, so a row added,
// removed or re-read cannot leave a stale number behind. No count here is typed by hand.
function deriveGizaCounts(lines) {
  const counts = {
    documents: 0, rows: 0, rowsWithStops: 0, stopEntries: 0,
    rowsWithACorrection: 0, endpointMismatches: 0, rowsWithStopsEndpointsAligned: 0,
    rowsByDocument: {},
  }
  for (const doc of lines.documents || []) {
    counts.documents += 1
    counts.rowsByDocument[doc.id] = 0
    for (const table of doc.tables || []) {
      for (const row of table.rows || []) {
        counts.rows += 1
        counts.rowsByDocument[doc.id] += 1
        const stops = Array.isArray(row.stops) ? row.stops.filter(Boolean) : []
        if (stops.length) { counts.rowsWithStops += 1; counts.stopEntries += stops.length }
        if (row.correctedFrom || row.fieldCorrections || row.lineCorrections || row.nameCorrections) counts.rowsWithACorrection += 1
        if (stops.length) {
          const aligned = String(row.from || '') === String(stops[0] || '')
            && String(row.to || '') === String(stops[stops.length - 1] || '')
          if (aligned) counts.rowsWithStopsEndpointsAligned += 1
          else counts.endpointMismatches += 1
        }
      }
    }
  }
  return counts
}

GIZA_LINES.meta.counts = { ...GIZA_LINES.meta.counts, ...deriveGizaCounts(GIZA_LINES) }
GIZA_LINES.meta.counts.derivedFrom = 'documents[].tables[].rows at module load; no count here is typed by hand. rowsByDocument shows where every row in the total comes from, so the total can be reconciled with the documents instead of taken on trust.'

// ---- Parking terminals ------------------------------------------------------
// The three parking documents (official, developed, random) print 184 rows in a column headed اسم الموقف.
// Most name a موقف a rider stands and waits at. Some rows are control points (كنترول) or vehicle rows
// (سيارات) that the same table prints between the مواقف; they stay document rows and do not become hubs.
// Nothing here is geocoded: the documents print addresses and never coordinates, and a coordinate would be
// invented. No document is dated, so every hub carries currentOperationConfirmed:false with the date its
// page was read. One record per printed name; every row that prints that name is kept in refs, so nothing
// printed is merged away.
// These records are deliberately not in MICROBUS_HUBS: the picker sorts hubs by distance, and a coordinate
// these papers never print would have to be invented to fit. Do not geocode them to make them fit.
const GIZA_PARKING_TABLES = [
  { document: 'official_parking', tables: ['park_internal', 'park_herm', 'park_regions'] },
  { document: 'awkaf_random', tables: ['random_dakhel', 'random_aqalim'] },
  { document: 'awkaf_mutawara', tables: ['mut_dev', 'mut_taqneen', 'mut_eskan', 'mut_haya1', 'mut_haya2', 'mut_aqalim'] },
]

// How the document itself wrote the name. terminal, complex, square and gate are places a rider stands at;
// control and vehicles are not.
function gizaParkingPrintedForm(name) {
  const text = String(name || '').replace(/^-\s*/, '').trim()
  if (/^كنترول/.test(text)) return 'control'
  if (/^سيارات/.test(text)) return 'vehicles'
  if (/^مجمع\s*(مواقف|موقف)/.test(text)) return 'complex'
  if (/^موقف/.test(text)) return 'terminal'
  if (/^ميدان/.test(text)) return 'square'
  if (/^منفذ/.test(text)) return 'gate'
  return 'printedLocation'
}

const GIZA_PARKING_NOT_A_HUB = new Set(['control', 'vehicles'])

function gizaParkingRows() {
  const rows = []
  for (const spec of GIZA_PARKING_TABLES) {
    const doc = (GIZA_LINES.documents || []).find((item) => item.id === spec.document)
    if (!doc) continue
    for (const table of doc.tables || []) {
      if (!spec.tables.includes(table.id)) continue
      for (const row of table.rows || []) {
        const name = String(row.stop || '').replace(/\s+/g, ' ').trim()
        if (!name) continue
        rows.push({ doc, table, row, name, printedForm: gizaParkingPrintedForm(name) })
      }
    }
  }
  return rows
}

function buildGizaParkingHubs() {
  const hubs = new Map()
  for (const { doc, table, row, name, printedForm } of gizaParkingRows()) {
    if (GIZA_PARKING_NOT_A_HUB.has(printedForm)) continue
    const ref = {
      rowId: row.id,
      document: doc.id,
      documentTitle: doc.title,
      source: doc.source,
      sourceMd5: doc.sourceMd5,
      table: table.id,
      tableTitle: table.title,
      page: row.page ?? null,
      no: row.no ?? null,
      printedName: name,
      address: row.address || '',
      lines: row.lines || '',
      sector: row.sector || '',
      vehicles: row.values?.vehicles ?? null,
      state: row.state || '',
      area: row.area || '',
      works: row.works || '',
      checkedAt: row.sourceCheckedAt || '',
      currentOperationConfirmed: row.currentOperationConfirmed === true,
    }
    if (!hubs.has(name)) hubs.set(name, { id: `giza_parking/${row.id}`, name, printedForm, refs: [] })
    hubs.get(name).refs.push(ref)
  }
  return [...hubs.values()].map((hub) => {
    const first = hub.refs[0]
    const addresses = [...new Set(hub.refs.map((ref) => ref.address).filter(Boolean))]
    return {
      id: hub.id,
      name: hub.name,
      printedForm: hub.printedForm,
      address: first.address || '',
      addressRowId: first.address ? first.rowId : '',
      addressesPrinted: addresses,
      sectorsPrinted: [...new Set(hub.refs.map((ref) => ref.sector).filter(Boolean))],
      documents: [...new Set(hub.refs.map((ref) => ref.document))],
      pages: hub.refs.map((ref) => `${ref.document} p${ref.page} #${ref.no}`),
      checkedAt: hub.refs.map((ref) => ref.checkedAt).filter(Boolean).sort().pop() || '',
      currentOperationConfirmed: false,
      coordinates: null,
      refs: hub.refs,
    }
  })
}

export const GIZA_PARKING_HUBS = buildGizaParkingHubs()

export const GIZA_PARKING_HUB_STATS = (() => {
  const rows = gizaParkingRows()
  const printedForms = {}
  for (const entry of rows) printedForms[entry.printedForm] = (printedForms[entry.printedForm] || 0) + 1
  return {
    rowsRead: rows.length,
    printedForms,
    hubs: GIZA_PARKING_HUBS.length,
    hubsWithMoreThanOneRef: GIZA_PARKING_HUBS.filter((hub) => hub.refs.length > 1).length,
    rowsThatAreNotHubs: rows.filter((entry) => GIZA_PARKING_NOT_A_HUB.has(entry.printedForm)).length,
    coordinates: 0,
    note: 'كل سجل موقف مقروء من عمود «اسم الموقف» في وثيقة المحافظة، ومعرّفه هو الصف الذي طُبع فيه الاسم. لا إحداثيات: الوثائق تطبع عناوين ولا تطبع إحداثيات.',
  }
})()

// ---- Route places -----------------------------------------------------------
// A place record is a printed endpoint of a printed route and nothing else: the name exactly as the
// document prints it, the rows that print it, and no district, no coordinates, no claim about where it is.
// Which printed endpoints are Giza places was settled once, on 6 ديسمبر 2026, and is recorded here as data
// rather than recomputed by a matcher: the 156 names the eight route documents print as from/to partition
// into the five lists below, and a test asserts that partition still holds. A name moves between lists
// only when someone re-reads the page and says so.
const GIZA_ENDPOINT_PLACE_NAMES = [
  'أوسيم',
  'ابراهيم بك',
  'ابو النمرس',
  'ابوالنمرس',
  'ابورواش',
  'ابوصير',
  'ارض اللواء',
  'اسكان الشباب بالرمايه',
  'اطفيه',
  'البدرشين',
  'البراجيل',
  'التبه',
  'الحي السادس',
  'الديسي',
  'الشنباب',
  'الشيخ عثمان',
  'الصالح',
  'الصف',
  'الطوابق (كعابيش فيصل)',
  'العزبه',
  'العمرانية',
  'العمرانيه',
  'العياط',
  'الكيلو 4.5',
  'المتابيا',
  'المريوطيه',
  'المطبعة',
  'المنصورية',
  'المنطقه الصناعيه',
  'الواحات البحريه',
  'ام بيومى',
  'برنشت',
  'بشتيل',
  'بشتيل/العالمين',
  'بولاق الدكرور',
  'تكلا',
  'حزرا',
  'حزرا/الرقة',
  'حزرا/اللاهون',
  'دهشور',
  'زاوية ابومسلم',
  'زغلول',
  'زنين',
  'سقاره',
  'شبرامنت',
  'صفط اللبن',
  'فيصل',
  'كتيبم',
  'كفر حكيم',
  'كيت كات',
  'م الجيزه',
  'مدينة الامل',
  'مريوطيه',
  'مزغونه',
  'مساكن أملاطه',
  'مساكن دهشور',
  'معهد السكة الحديد',
  'منشأة القناطر',
  'موقف ارض اللواء',
  'موقف المنصوريه',
  'موقف مريوطيه',
  'ناهيا',
  'هاير محور/زايد',
  'هضبة الاهرام',
  'هضبة الهرم',
  '6اكتوبر',
]
const GIZA_ENDPOINT_OUTSIDE_GREATER_CAIRO = [
  'ابشواي',
  'ابوقرقاص',
  'اسكندريه',
  'الساحل الشمالي/مارينا',
  'السادات',
  'القناطر الخيرية',
  'القوصيه',
  'الكيلو 100.5',
  'النوباريه',
  'بني مزار',
  'ديروط',
  'سمالوط',
  'سنهور',
  'شبرا الخيمة ( الشارع الجديد )',
  'طاميه',
  'فيصل/طنطا',
  'كيلو 40',
  'مدينة السادات',
  'مرسى مطروح',
  'ملوي',
  'وادي النطرون',
]
const GIZA_ENDPOINT_CAIRO_SIDE = [
  'التجمع الاول',
  'الدراسة',
  'الدراسه',
  'الرحاب بوابه 6',
  'المظلات',
  'النزهة الجديدة',
  'النزهه الجديده',
  'جامعة الازهر',
  'زهراء عين شمس',
  'عبدالمنعم رياض',
  'لسيده زينب',
  'مدينة 15 مايو',
  'مدينة 15 مايو داخلي',
  'مدينة الرحاب',
  'مساكن شيراتون',
  'مساكن عين شمس',
  'موقف السلام العاشر الجديد',
]
const GIZA_ENDPOINT_ALREADY_APP_HUB = [
  'أسيوط',
  'اسماعيليه',
  'اسيوط',
  'التجمع الخامس',
  'الجيزة',
  'الحى العاشر مدينة نصر',
  'الزقازيق',
  'السلام',
  'السويس',
  'الشيخ زايد',
  'العاصمة الاداريه',
  'العباسيه',
  'العتبه',
  'الفيوم',
  'المنصوره',
  'المنيا',
  'المنيب',
  'الوراق',
  'امبابه',
  'بنها',
  'بني سويف',
  'تجمع',
  'تحرير',
  'جامعة القاهرة',
  'حلوان',
  'دمنهور',
  'رمسيس',
  'سوهاج',
  'شبرا الخيمه',
  'صقر قريش',
  'طنطا',
  'قنا',
  'كفر الشيخ',
  'محطة المنيب',
  'مدينة نصر',
  'مشروع مستقبل مصر',
  'مشعل',
  'منيب',
  'موقف الحصري',
  'موقف الفيوم',
  'ميدان الجيزة',
  'ميدان الجيزه',
  'ميدان الحجاز مصر الجديده',
  'هاير الشيخ زايد',
]
const GIZA_ENDPOINT_ALREADY_PARKING_HUB = [
  'اسفل المحور',
  'التبين',
  'الحوامدية',
  'الحوامديه',
  'المنوات',
  'كرداسه',
  'موقف اسفل المحور',
  'وردان',
]

// Neither Cairo's own places nor another governorate's cities become place records here.

// Every name the eight route documents print as a from or a to, with the row and side it was printed on.
// The fare table is excluded: it repeats endpoints and is not a route document.
function gizaPrintedEndpoints() {
  const printed = new Map()
  for (const doc of GIZA_LINES.documents || []) {
    if (doc.id === 'tariff_midan_giza') continue
    for (const table of doc.tables || []) {
      for (const row of table.rows || []) {
        for (const side of ['from', 'to']) {
          const name = String(row[side] || '').trim()
          if (!name) continue
          if (!printed.has(name)) printed.set(name, { name, refs: [] })
          printed.get(name).refs.push({
            rowId: row.id,
            document: doc.id,
            documentTitle: doc.title,
            source: doc.source,
            sourceMd5: doc.sourceMd5,
            table: table.id,
            tableTitle: table.title,
            page: Array.isArray(row.pages) && row.pages.length ? row.pages[0] : (row.page ?? null),
            no: row.no ?? null,
            side,
            route: row.route || '',
            checkedAt: row.sourceCheckedAt || '',
          })
        }
      }
    }
  }
  return printed
}

function buildGizaRoutePlaces() {
  const printed = gizaPrintedEndpoints()
  const places = []
  for (const name of GIZA_ENDPOINT_PLACE_NAMES) {
    const entry = printed.get(name)
    // A name that no longer appears in the documents is not invented back: it is reported by
    // GIZA_ROUTE_PLACE_STATS.missingFromDocuments instead.
    if (!entry) continue
    const first = entry.refs[0]
    places.push({
      id: `giza_place/${first.rowId}/${first.side}`,
      name,
      kind: 'place',
      printedAs: [...new Set(entry.refs.map((ref) => ref.side))],
      district: null,
      coordinates: null,
      documents: [...new Set(entry.refs.map((ref) => ref.document))],
      pages: entry.refs.map((ref) => `${ref.document} p${ref.page} #${ref.no} (${ref.side})`),
      checkedAt: entry.refs.map((ref) => ref.checkedAt).filter(Boolean).sort().pop() || '',
      currentOperationConfirmed: false,
      note: 'الاسم كما طبعته الوثيقة، بلا حي وبلا إحداثيات وبلا ادعاء بموقع: الوثائق تطبع أسماء نقاط ولا تطبع مواقع.',
      refs: entry.refs,
    })
  }
  return places
}

export const GIZA_ROUTE_PLACES = buildGizaRoutePlaces()

export const GIZA_ROUTE_PLACE_STATS = (() => {
  const printed = gizaPrintedEndpoints()
  return {
    printedEndpoints: printed.size,
    places: GIZA_ROUTE_PLACES.length,
    alreadyAppHub: GIZA_ENDPOINT_ALREADY_APP_HUB.length,
    alreadyParkingHub: GIZA_ENDPOINT_ALREADY_PARKING_HUB.length,
    cairoSide: GIZA_ENDPOINT_CAIRO_SIDE.length,
    outsideGreaterCairo: GIZA_ENDPOINT_OUTSIDE_GREATER_CAIRO.length,
    missingFromDocuments: GIZA_ENDPOINT_PLACE_NAMES.filter((name) => !printed.has(name)),
    coordinates: 0,
    note: 'سجل النقطة هو الاسم المطبوع كما هو ومع الصفوف التي طبعته. لا يُنشأ سجل لنقطة لم تعد مطبوعة، بل يظهر اسمها في missingFromDocuments.',
  }
})()

// ---- Printed route segments -------------------------------------------------
// The service-vehicles document prints its 80 lines as one route string each, «ميدان الجيزه-الهرم», with no
// from, no to and no stop column. This splits each printed string on the document's own dash characters and
// keeps the pieces verbatim and in order. A piece is NOT a stop and is not stored as one: the paper prints a
// line of text, and a segment is a piece of that text, nothing more. The first and last pieces are the two
// ends the paper itself prints; they are offered as from/to through this export only, so the stored row
// still says exactly what it said before. No coordinate, no district, no claim about today's operation.
const GIZA_PRINTED_ROUTE_SEPARATOR = /\s*[-\u2013\u2014]\s*/

function buildGizaPrintedRouteSegments() {
  const records = []
  for (const doc of GIZA_LINES.documents || []) {
    for (const table of doc.tables || []) {
      for (const row of table.rows || []) {
        const route = String(row.route || '').trim()
        if (!route) continue
        // A row that already carries the two ends it was read with is not re-derived here.
        if (row.from && row.to) continue
        const segments = route.split(GIZA_PRINTED_ROUTE_SEPARATOR).map((piece) => piece.trim()).filter(Boolean)
        if (segments.length < 2) continue
        records.push({
          rowId: row.id,
          document: doc.id,
          documentTitle: doc.title,
          source: doc.source,
          sourceMd5: doc.sourceMd5,
          table: table.id,
          tableTitle: table.title,
          page: Array.isArray(row.pages) && row.pages.length ? row.pages[0] : (row.page ?? null),
          no: row.no ?? null,
          printedRoute: route,
          segments,
          from: segments[0],
          to: segments[segments.length - 1],
          endpointsDerivedFromPrintedRoute: true,
          stopsReadFromPage: false,
          checkedAt: row.sourceCheckedAt || '',
          currentOperationConfirmed: false,
          coordinates: null,
          note: 'أجزاء النص المطبوع كما هي، مفصولة بشرطات الوثيقة نفسها. ليست مواقف: الوثيقة تطبع سطر خط ولا تطبع أعمدة مواقف.',
        })
      }
    }
  }
  return records
}

export const GIZA_PRINTED_ROUTE_SEGMENTS = buildGizaPrintedRouteSegments()

export const GIZA_PRINTED_ROUTE_SEGMENT_STATS = (() => {
  const records = GIZA_PRINTED_ROUTE_SEGMENTS
  const byDocument = {}
  const bySegmentCount = {}
  for (const record of records) {
    byDocument[record.document] = (byDocument[record.document] || 0) + 1
    bySegmentCount[record.segments.length] = (bySegmentCount[record.segments.length] || 0) + 1
  }
  return {
    rows: records.length,
    byDocument,
    bySegmentCount,
    rowsWithTwoEnds: records.filter((record) => record.from && record.to).length,
    storedRowsChanged: 0,
    note: 'لا صف مخزّن تغيّر: الأطراف تُعرض من هذا التصدير وحده، والصف يبقى كما قرئ من الصفحة.',
  }
})()

// The classification itself, exported so a reader can audit it and so nobody re-derives it by matcher.
export const GIZA_ENDPOINT_CLASSIFICATION = {
  places: GIZA_ENDPOINT_PLACE_NAMES,
  alreadyAppHub: GIZA_ENDPOINT_ALREADY_APP_HUB,
  alreadyParkingHub: GIZA_ENDPOINT_ALREADY_PARKING_HUB,
  cairoSide: GIZA_ENDPOINT_CAIRO_SIDE,
  outsideGreaterCairo: GIZA_ENDPOINT_OUTSIDE_GREATER_CAIRO,
  settledAt: '2026-12-06',
  rule: 'كل اسم يطبعه المستند كطرف خط يُصنَّف مرة واحدة: إما نقطة جيزة (سجل نقطة)، أو موقف مطبوع (سجل موقف)، أو نقطة قائمة بالفعل في التطبيق، أو نقطة في القاهرة، أو وجهة خارج الجيزة. التصنيف مسجّل هنا ولا يُحسب بمطابق نصي.',
}

export default GIZA_LINES
