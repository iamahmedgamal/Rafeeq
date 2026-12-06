// خطوط ومسارات أتوبيسات النقل العام بالقاهرة (bus.pdf) — 69 صفًا.
// المصدر: https://www.cairo.gov.eg/media/lezbftso/bus.pdf — المستند لا يطبع تعريفة ولا تاريخ تحديث.
// الإملاء: route بالإملاء القياسي المطبوع في ma7tat.pdf، وroutePrinted يحفظ نص المستند،
//   وstationSpellingFixes يسرد كل لفظ غُيّر. لا تعريفة في أي صف من هذه الصفوف.

export const CAIRO_CTA_ROUTES = [
  {
    "no": "هيئة النقل العام 59",
    "from": "الحي الثامن",
    "to": "أحمد حلمى",
    "route": "الحي الثامن – شارع مكرم عبيد – طريق النصر – شارع امتداد رمسيس – العباسية – أحمد حلمى",
    "id": "cta_59",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 2,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "الحى الثامن – شارع مكرم عبيد – طريق النصر – شارع امتداد رمسيس – عباسية – احمد حلمى",
    "stationSpellingFixes": [
      {
        "printed": "الحى الثامن",
        "canonical": "الحي الثامن",
        "terminalId": "cta_term_26"
      },
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      },
      {
        "printed": "احمد حلمى",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 73",
    "from": "منشية ناصر",
    "to": "قسم الحدائق",
    "route": "منشية ناصر – الاتوستراد – شارع امتداد رمسيس – ميدان العباسية – مصر والسودان – قسم الحدائق",
    "id": "cta_73",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 2,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 118",
    "from": "التجمع الثالث",
    "to": "روض الفرج",
    "route": "التجمع الثالث – شارع التسعين – محور المشير – شارع امتداد رمسيس – العباسية – رمسيس – شارع شبرا – روض الفرج",
    "id": "cta_118",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 3,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "التجمع الثالث – شارع التسعين – محور المشير – شارع امتداد رمسيس – عباسية – رمسيس – شارع شبرا – روض الفرج",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 122",
    "from": "المنوات",
    "to": "عبد المنعم رياض (1)",
    "route": "المنوات – طريق القاهرة / الصعيد – ميدان المنيب – ربيع الجيزى – كوبرى فيصل – جامعة القاهرة – عبد المنعم رياض (1)",
    "id": "cta_122",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 3,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "المنوات – طريق القاهرة / الصعيد – ميدان المنيب – ربيع الجيزى – كوبرى فيصل – جامعة القاهرة – عبد المنعم رياض( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 166",
    "from": "بولاق الدكرور",
    "to": "العتبة (الجراج)",
    "route": "بولاق الدكرور – شارع السودان – الدقي – ميدان التحرير – عابدين – بور سعيد – شارع الأزهر – العتبة (الجراج)",
    "id": "cta_166",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 4,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "بولاق الدكرور – شارع السودان – الدقي – ميدان التحرير – عابدين – بور سعيد – شارع الأزهر – عتبة ( الجراج )",
    "stationSpellingFixes": [
      {
        "printed": "عتبة ( الجراج )",
        "canonical": "العتبة (الجراج)",
        "terminalId": "cta_term_05"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 170",
    "from": "ابو وافية",
    "to": "المماليك",
    "route": "ابو وافية – شارع شبرا – نفق التعاون – شارع الجلاء – تحرير – شارع كورنيش النيل – المنيل – المماليك",
    "id": "cta_170",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 4,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "أبو وافية – شارع شبرا – نفق التعاون – شارع الجلاء – تحرير – شارع كورنيش النيل – المنيل – المماليك",
    "stationSpellingFixes": [
      {
        "printed": "أبو وافية",
        "canonical": "ابو وافية",
        "terminalId": "cta_term_43"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 200",
    "from": "اوسيم",
    "to": "العتبة (الجنينة)",
    "route": "اوسيم – بشتيل – شارع السودان – كوبرى 6 أكتوبر – الإسعاف – شارع رمسيس – العتبة (الجنينة)",
    "id": "cta_200",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 4,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "اوسيم – بشتيل – شارع السودان – كوبرى 6 أكتوبر – الإسعاف – شارع رمسيس – عتبة ( الجنينة )",
    "stationSpellingFixes": [
      {
        "printed": "عتبة ( الجنينة )",
        "canonical": "العتبة (الجنينة)",
        "terminalId": "cta_term_03"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 215",
    "from": "شبين القناطر",
    "to": "عبد المنعم رياض (1)",
    "route": "شبين القناطر – قليوب – القاهرة / اسكندرية الزراعي – ميدان المؤسسة بشبرا الخيمة – كورنيش النيل – عبد المنعم رياض (1)",
    "id": "cta_215",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 5,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 5، ورُوجع بصريًا في 2026-12-05.",
    "routePrinted": "شبين القناطر – قليوب – القاهرة / اسكندرية الزراعي – ميدان المؤسسة بشبرا الخيمة – كورنيش النيل – عبد المنعم رياض 1",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض 1",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 321",
    "from": "الخانكة (كلية الدراسات الاسلامية)",
    "to": "المرج الغربية",
    "route": "الخانكة (كلية الدراسات الاسلامية) – الجبل الأصفر – طريق المرج / أبو زعبل – القلج – المرج الغربية",
    "id": "cta_321",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 5,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 323",
    "from": "موقف السلام النموذجي",
    "to": "عبد المنعم رياض (2)",
    "route": "موقف السلام النموذجي – طريق القاهرة/الإسماعيلية – العباسية – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_323",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 5,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 5، ورُوجع بصريًا في 2026-12-05.",
    "routePrinted": "موقف السلام النموذجي – طريق القاهرة/الإسماعيلية – العباسية – رمسيس – عبد المنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 351",
    "from": "كرداسة",
    "to": "عبد المنعم رياض (1)",
    "route": "كرداسة – شارع الهرم – كوبري الملك فيصل – شارع الجامعة – كوبري الجامعة – شارع قصر العيني – التحرير – عبد المنعم رياض (1)",
    "id": "cta_351",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 6,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 6، ورُوجع بصريًا في 2026-12-05.",
    "routePrinted": "كرداسة – شارع الهرم – كوبري الملك فيصل – شارع الجامعة – كوبري الجامعة – شارع قصر العيني – التحرير – عبد المنعم رياض ( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 353",
    "from": "التجمع الأول",
    "to": "القلعة",
    "route": "التجمع الأول – زهراء مدينة نصر – عباس العقاد – جامعة الازهر – الأتوستراد – منشية ناصر – صلاح سالم – القلعة",
    "id": "cta_353",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 6,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 6، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 401",
    "from": "المقطم",
    "to": "ميدان الجيزة",
    "route": "المقطم – مساكن الـ 70 فدان – الاتوستراد – شارع صلاح سالم – السيدة عائشة – ميدان الجيزة",
    "id": "cta_401",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 6,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 6، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 411",
    "from": "حلوان",
    "to": "الصف",
    "route": "حلوان – شارع عمر بن عبد العزيز – شارع كورنيش النيل – الاخصاص – الصف",
    "id": "cta_411",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 7,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 568",
    "from": "منشاة القناطر",
    "to": "العتبة (الجنينة)",
    "route": "منشاة القناطر – الوراق – شارع النيل – الكيت كات – كوبرى 6 اكتوبر – الإسعاف – شارع سليمان الحلبى – العتبة (الجنينة)",
    "id": "cta_568",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 7,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 828",
    "from": "مساكن عين شمس",
    "to": "عبد المنعم رياض (2)",
    "route": "مساكن عين شمس – جسر السويس – روكسى – شارع 23 يوليو – العباسية – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_828",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 8,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مساكن عين شمس – جسر السويس – روكسى – شارع 23 يوليو – عباسية – رمسيس – عبد المنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      },
      {
        "printed": "عبد المنعم رياض ( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 910",
    "from": "ميدان الجيزة",
    "to": "التجمع الأول",
    "route": "ميدان الجيزة – كورنيش النيل – فم الخليج – السيدة عائشة – الأتوستراد – الحى السادس – الحى العاشر – التجمع الأول",
    "id": "cta_910",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 8,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 930",
    "from": "القناطر الخيرية",
    "to": "العتبة (الجنينة)",
    "route": "القناطر الخيرية – أبو الغيط – المظلات – شارع شبرا – القللي – شارع عرابي – العتبة (الجنينة)",
    "id": "cta_930",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 9,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "القناطر الخيرية – أبو الغيط – المظلات – شارع شبرا – القللي – شارع عرابي – عتبة (الجنينة)",
    "stationSpellingFixes": [
      {
        "printed": "عتبة (الجنينة)",
        "canonical": "العتبة (الجنينة)",
        "terminalId": "cta_term_03"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1003",
    "from": "مطار القاهرة",
    "to": "بولاق الدكرور",
    "route": "مطار القاهرة – الالف مسكن – الحلفاوي – كوبرى روض الفرج – شارع جامعه الدول العربية – بولاق الدكرور",
    "id": "cta_1003",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 10,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 10، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1004",
    "from": "مدينة السلام (سبيكو)",
    "to": "العتبة (الجراج)",
    "route": "مدينة السلام (سبيكو) – جسر السويس – طريق المطار – صلاح سالم – ميدان البعوث – شارع بورسعيد – العتبة (الجراج)",
    "id": "cta_1004",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 10,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة السلام سبيكو – جسر السويس – طريق المطار – صلاح سالم – ميدان البعوث – شارع بورسعيد – العتبة ( الجراج )",
    "stationSpellingFixes": [
      {
        "printed": "مدينة السلام سبيكو",
        "canonical": "مدينة السلام (سبيكو)",
        "terminalId": "cta_term_38"
      },
      {
        "printed": "العتبة ( الجراج )",
        "canonical": "العتبة (الجراج)",
        "terminalId": "cta_term_05"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1005",
    "from": "سوق العبور",
    "to": "روض الفرج",
    "route": "سوق العبور – جسر السويس – ميدان الحلمية – المطرية – الكابلات – شارع ترعه الإسماعيلية – شارع شبرا – روض الفرج",
    "id": "cta_1005",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 10,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 10، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1006",
    "from": "المظلات",
    "to": "المقطم",
    "route": "المظلات – شارع شبرا – العباسية – شارع جامعه الازهر – الحي السابع – محور الشهيد – المقطم",
    "id": "cta_1006",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 10,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "المظلات – شارع شبرا – العباسية – شارع جامعه الازهر – الحى السابع – محور الشهيد – المقطم",
    "stationSpellingFixes": [
      {
        "printed": "الحى السابع",
        "canonical": "الحي السابع",
        "terminalId": "cta_term_32"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1007",
    "from": "مساكن الماظة",
    "to": "عبد المنعم رياض (2)",
    "route": "مساكن الماظة – شارع النزهة – المقريزي – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_1007",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 10,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مساكن الماظة – شارع النزهة – المقريزي – رمسيس – عبد المنعم رياض( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1013",
    "from": "مدينة 6 أكتوبر(الحى السادس)",
    "to": "عبد المنعم رياض (1)",
    "route": "مدينة 6 أكتوبر(الحى السادس) – المحور – ميدان لبنان – شارع 26 يوليو – شارع الجلاء – عبد المنعم رياض (1)",
    "id": "cta_1013",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 11,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة 6 أكتوبر(الحى السادس) – المحور – ميدان لبنان – شارع 26 يوليو – شارع الجلاء – عبد المنعم رياض( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1020",
    "from": "مدينة الشيخ زايد",
    "to": "أحمد حلمى",
    "route": "مدينة الشيخ زايد – محور 26 يوليو – ميدان لبنان – شارع النيل – كوبرى 6 اكتوبر – شارع رمسيس – أحمد حلمى",
    "id": "cta_1020",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 11,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة الشيخ زايد – محور 26 يوليو – ميدان لبنان – شارع النيل – كوبرى 6 اكتوبر – شارع رمسيس – احمد حلمى",
    "stationSpellingFixes": [
      {
        "printed": "احمد حلمى",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1023",
    "from": "مدينة بدر",
    "to": "أحمد حلمى",
    "route": "مدينة بدر – طريق مصر/السويس – شارع الطيران – شارع امتداد رمسيس – ميدان عباسية – أحمد حلمى",
    "id": "cta_1023",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 11,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1025",
    "from": "15 مايو(المرحلة الثالثة)",
    "to": "عبد المنعم رياض (1)",
    "route": "15 مايو(المرحلة الثالثة) – حلوان – كورنيش النيل – الملك الصالح – شارع القصر العيني – ميدان التحرير – عبد المنعم رياض (1)",
    "id": "cta_1025",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 11,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "15 مايو(المرحلة الثالثة) – حلوان – كورنيش النيل – الملك الصالح – شارع القصر العيني – ميدان التحرير – عبد المنعم رياض ( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1029",
    "from": "امبابة",
    "to": "التجمع الأول",
    "route": "امبابة – الحلفاوي – شارع منشية الجمل – حدائق القبة – كوبرى الفنجرى – الاتوستراد – زهراء مدينة نصر – التجمع الأول",
    "id": "cta_1029",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1030",
    "from": "شرق شبرا الخيمة",
    "to": "مدينة السلام (سبيكو)",
    "route": "شرق شبرا الخيمة – كوبري المظلات – سعد سليم – الكابلات – المطرية – التجنيد – ميدان الحجاز – جوزيف تيتو – مدينة السلام (سبيكو)",
    "id": "cta_1030",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 12، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1032",
    "from": "غرب شبرا الخيمة",
    "to": "اسكان المستقبل بمدينة العبور",
    "route": "غرب شبرا الخيمة – طريق مصر/اسكندرية الزراعي – الدائري – طريق الاسماعيلية – الحى الأول – اسكان المستقبل بمدينة العبور",
    "id": "cta_1032",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 12، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1034",
    "from": "القطامية",
    "to": "المطبعة",
    "route": "القطامية – السيدة عائشة – شارع صلاح سالم – مجرى العيون – فم الخليج – شارع كورنيش النيل – المطبعة",
    "id": "cta_1034",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1036",
    "from": "مطار القاهرة",
    "to": "ميدان الجيزة",
    "route": "مطار القاهرة – ميدان الحجاز – شارع النزهة – المحكمة – ميدان روكسى – العباسية – رمسيس – التحرير – ميدان الجيزة",
    "id": "cta_1036",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 12، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1047",
    "from": "الشيخ زايد",
    "to": "عبد المنعم رياض (1)",
    "route": "الشيخ زايد – محور 26 يوليو – ميت عقبة – كوبري 15 مايو – كورنيش النيل – عبد المنعم رياض (1)",
    "id": "cta_1047",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 13، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1050",
    "from": "الحي السابع",
    "to": "امبابة",
    "route": "الحي السابع – شارع عبد الله العربي – الخيم الدائم – الاتوستراد – العباسية – ميدان الجيش – العتبة – كوبرى 15 مايو – امبابة",
    "id": "cta_1050",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "الحى السابع – شارع عبد الله العربي – الخيم الدائم – الاتوستراد – العباسية – ميدان الجيش – العتبة – كوبرى 15 مايو – امبابة",
    "stationSpellingFixes": [
      {
        "printed": "الحى السابع",
        "canonical": "الحي السابع",
        "terminalId": "cta_term_32"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1053",
    "from": "إبراهيم بك",
    "to": "الحي السابع",
    "route": "إبراهيم بك – شارع شبرا – رمسيس – غمرة – العباسية – صلاح سالم – شارع يوسف عباس – طريق النصر – الحي السابع",
    "id": "cta_1053",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "إبراهيم بك – شارع شبرا – رمسيس – غمرة – العباسية – صلاح سالم – شارع يوسف عباس – طريق النصر – الحى السابع",
    "stationSpellingFixes": [
      {
        "printed": "الحى السابع",
        "canonical": "الحي السابع",
        "terminalId": "cta_term_32"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1054",
    "from": "مطار القاهرة",
    "to": "أحمد حلمى",
    "route": "مطار القاهرة – ميدان الحجاز – ميدان التجنيد – المطرية – السواح – شارع ترعة الإسماعيلية – عبود – أحمد حلمى",
    "id": "cta_1054",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مطار القاهرة – ميدان الحجاز – ميدان التجنيد – المطرية – السواح – شارع ترعة الإسماعيلية – عبود – احمد حلمى",
    "stationSpellingFixes": [
      {
        "printed": "احمد حلمى",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1056",
    "from": "مدينة الشروق",
    "to": "عبد المنعم رياض (2)",
    "route": "مدينة الشروق – طريق القاهرة الاسماعيلية – موقف العاشر – جسر السويس – العباسية – عبد المنعم رياض (2)",
    "id": "cta_1056",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة الشروق – طريق القاهرة الاسماعيلية – موقف العاشر – جسر السويس – عباسية – عبد المنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      },
      {
        "printed": "عبد المنعم رياض ( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1057",
    "from": "مدينة بدر",
    "to": "حدائق القبة",
    "route": "مدينة بدر – مدينة الشروق – طريق القاهرة الاسماعيلية – موقف العاشر – شارع جسر السويس – حدائق القبة",
    "id": "cta_1057",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 13، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1060",
    "from": "ابو وافية",
    "to": "السيدة نفيسة",
    "route": "ابو وافية – شارع شبرا – شارع كورنيش النيل – عبد المنعم رياض – ميدان السيدة زينب – السيدة نفيسة",
    "id": "cta_1060",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 13,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 13، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1073",
    "from": "شرق شبرا الخيمة",
    "to": "جامع عمرو",
    "route": "شرق شبرا الخيمة – طريق بيجام – شارع 15 مايو – كوبري عرابي – شارع شبرا – العتبة – بورسعيد – السيدة زينب – جامع عمرو",
    "id": "cta_1073",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 14,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 14، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام 1082",
    "from": "مساكن عين شمس",
    "to": "جامع عمرو",
    "route": "مساكن عين شمس – الالف مسكن – العباسية – باب الشعرية – السيدة زينب – ابو الريش – جامع عمرو",
    "id": "cta_1082",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 14,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1083",
    "from": "مدينة العبور",
    "to": "عبد المنعم رياض (2)",
    "route": "مدينة العبور – سوق العبور – جسر السويس – ميدان الحجاز – ميدان روكسى – جامعة عين شمس – العباسية – عبد المنعم رياض (2)",
    "id": "cta_1083",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 14,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة العبور – سوق العبور – جسر السويس – ميدان الحجاز – ميدان روكسى – جامعة عين شمس – عباسية – عبد المنعم رياض( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      },
      {
        "printed": "عبد المنعم رياض( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1089",
    "from": "التبين",
    "to": "أحمد حلمى",
    "route": "التبين – حلوان – كورنيش النيل – فم الخليج – قصر العيني – تحرير – شارع رمسيس – القللى – أحمد حلمى",
    "id": "cta_1089",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 15، ورُوجع بصريًا في 2026-12-05.",
    "routePrinted": "التبين – حلوان – كورنيش النيل – فم الخليج – قصر العيني – تحرير – شارع رمسيس – القللى – أحمد حلمي",
    "stationSpellingFixes": [
      {
        "printed": "أحمد حلمي",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1092",
    "from": "بنها",
    "to": "أحمد حلمى",
    "route": "بنها – طريق القاهرة /الإسكندرية الزراعي – المؤسسة – عبود – شارع احمد حلمى – أحمد حلمى",
    "id": "cta_1092",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "بنها – طريق القاهرة /الإسكندرية الزراعي – المؤسسة – عبود – شارع احمد حلمى – أحمد حلمي",
    "stationSpellingFixes": [
      {
        "printed": "أحمد حلمي",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1095",
    "from": "العباسية",
    "to": "مينا هاوس",
    "route": "العباسية – رمسيس – ميدان التحرير – شارع قصر العيني – شارع الهرم – مينا هاوس",
    "id": "cta_1095",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1100",
    "from": "مدينة السلام (سبيكو)",
    "to": "جامع عمرو",
    "route": "مدينة السلام (سبيكو) – موقف العاشر – العباسية – ميدان الجيش – شارع بورسعيد – السيدة زينب – جامع عمرو",
    "id": "cta_1100",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة السلام (سبيكو) – موقف العاشر – عباسية – ميدان الجيش – شارع بورسعيد – السيدة زينب – جامع عمرو",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1101",
    "from": "وراق العرب",
    "to": "العباسية",
    "route": "وراق العرب – الكيت كات – شارع النيل – كوبرى 15 مايو – الزمالك – الإسعاف – رمسيس – العباسية",
    "id": "cta_1101",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1102",
    "from": "مدينة السلام (القاهرة)",
    "to": "عبد المنعم رياض (2)",
    "route": "مدينة السلام (القاهرة) – سبيكو – مصر الجديدة – الخليفة المأمون – جامعة عين شمس – العباسية – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_1102",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 15,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "مدينة السلام (القاهرة) – سبيكو – مصر الجديدة – الخليفة المأمون – جامعة عين شمس – عباسية – رمسيس – عبد المنعم رياض( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      },
      {
        "printed": "عبد المنعم رياض( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1106",
    "from": "المقطم",
    "to": "العباسية",
    "route": "المقطم – الونش – الطريق الدائري – الأتوستراد – الأباجية – السيدة عائشة – باب الخلق – باب الشعرية – ميدان الجيش – العباسية",
    "id": "cta_1106",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 16، ورُوجع بصريًا في 2026-12-05.",
    "routePrinted": "المقطم – الونش – الطريق الدائري – الأتوستراد – الأباجية – السيدة عائشة – باب الخلق – باب الشعرية – ميدان الجيش – عباسية",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1108",
    "from": "المقطم",
    "to": "ميدان الجيزة",
    "route": "المقطم – السيدة عائشة – مجرى العيون – فم الخليج – قصر العيني – كوبرى الجامعة – ميدان الجيزة",
    "id": "cta_1108",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1109",
    "from": "القلعة",
    "to": "جزيرة محمد",
    "route": "القلعة – ميدان السيدة زينب – التحرير – كوبرى الجلاء – شارع النيل – الكيت كات – جزيرة محمد",
    "id": "cta_1109",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1117",
    "from": "امبابه",
    "to": "الدراسة",
    "route": "امبابه – شارع طلعت حرب – شارع رمسيس – العتبة – باب الشعرية – محور شمال الجمالية – الدراسة",
    "id": "cta_1117",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1118",
    "from": "الحي السابع",
    "to": "كهرباء الاهرام",
    "route": "الحي السابع – رابعة العدوية – شارع امتداد رمسيس – العباسية – القصر العيني – الجيزة – كهرباء الاهرام",
    "id": "cta_1118",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "الحي السابع – رابعة العدوية – شارع امتداد رمسيس – عباسية – القصر العيني – الجيزة – كهرباء الاهرام",
    "stationSpellingFixes": [
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1124",
    "from": "الجامعة الأمريكية ( القاهرة الجديدة )",
    "to": "المرج الشرقية",
    "route": "الجامعة الأمريكية ( القاهرة الجديدة ) – التسعين – الطريق الدائري – موقف العاشر – المرج الشرقية",
    "id": "cta_1124",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 16,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1134",
    "from": "المنيب",
    "to": "العباسية",
    "route": "المنيب – شارع ربيع الجيزى – الجيزة – الروضة – مجرى العيون – شارع صلاح سالم – السيدة عائشة – احمد سعيد – العباسية",
    "id": "cta_1134",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 17,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1137",
    "from": "التجمع الثالث",
    "to": "عبد المنعم رياض (1)",
    "route": "التجمع الثالث – شارع التسعين – الطريق الدائري – الأتوستراد – السيدة عائشة – عبد المنعم رياض (1)",
    "id": "cta_1137",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 17,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط.",
    "routePrinted": "التجمع الثالث – شارع التسعين – الطريق الدائري – الأتوستراد – السيدة عائشة – عبد المنعم رياض ( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام 1150",
    "from": "مدينة 15 مايو ( المرحلة الثالثة )",
    "to": "ميدان الجيزة",
    "route": "مدينة 15 مايو ( المرحلة الثالثة ) – الأتوستراد – السيدة عائشة – مجرى العيون – كوبرى الجامعة – ميدان الجيزة",
    "id": "cta_1150",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 18,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 1160",
    "from": "غرب شبرا الخيمة",
    "to": "ميدان الجيزة",
    "route": "غرب شبرا الخيمة – كوبرى روض الفرج – الكيت كات – ميدان لبنان – بولاق الدكرور – جامعة القاهرة – ميدان الجيزة",
    "id": "cta_1160",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 18,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام 17ط",
    "from": "البساتين",
    "to": "المنيب",
    "route": "البساتين – السيدة عائشة – السيدة زينب – قصر العيني – جامعة القاهرة – ميدان الجيزة – المنيب",
    "id": "cta_17_t",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 1,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط."
  },
  {
    "no": "هيئة النقل العام /31",
    "from": "الزاوية الحمراء",
    "to": "ميدان الجيزة",
    "route": "الزاوية الحمراء – شارع بورسعيد – كوبرى غمرة – ميدان رمسيس – شارع الجلاء – عبد المنعم رياض – ميدان الجيزة",
    "id": "cta_31_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 2,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/31» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له)."
  },
  {
    "no": "هيئة النقل العام /104",
    "from": "بشتيل",
    "to": "العتبة (الجنينة)",
    "route": "بشتيل – مساكن المطار – كوبرى احمد عرابي – العجوزة – شارع رمسيس – الاسعاف – العتبة (الجنينة)",
    "id": "cta_104_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 3,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/104» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "بشتيل – مساكن المطار – كوبرى احمد عرابي – العجوزة – شارع رمسيس – الاسعاف – عتبة (الجنينة)",
    "stationSpellingFixes": [
      {
        "printed": "عتبة (الجنينة)",
        "canonical": "العتبة (الجنينة)",
        "terminalId": "cta_term_03"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /105",
    "from": "مدينة السلام (القاهرة)",
    "to": "عبد المنعم رياض (2)",
    "route": "مدينة السلام (القاهرة) – جوزيف تيتو – الاتوستراد – هشام بركات – نادى السكة – العباسية – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_105_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 3,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/105» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "مدينة السلام (القاهرة) – جوزيف تيتو – الاتوستراد – هشام بركات – نادى السكة – العباسية – رمسيس – عبد المنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /109",
    "from": "شبرامنت",
    "to": "عبد المنعم رياض (1)",
    "route": "شبرامنت – المنيب – ميدان الجيزة – جامعة القاهرة – الدقي – ميدان التحرير – عبد المنعم رياض (1)",
    "id": "cta_109_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 3,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/109» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "شبرامنت – المنيب – ميدان الجيزة – جامعة القاهرة – الدقي – ميدان التحرير – عبد المنعم رياض ( 1 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 1 )",
        "canonical": "عبد المنعم رياض (1)",
        "terminalId": "cta_term_01"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /134",
    "from": "جامع عمرو",
    "to": "المظلات",
    "route": "جامع عمرو – فم الخليج – السيدة زينب – عماد الدين – شارع رمسيس – أحمد حلمى – المظلات",
    "id": "cta_134_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 4,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/134» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "جامع عمرو – فم الخليج – السيدة زينب – عماد الدين – شارع رمسيس – احمد حلمى – المظلات",
    "stationSpellingFixes": [
      {
        "printed": "احمد حلمى",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /500",
    "from": "مساكن شيراتون",
    "to": "عبدالمنعم رياض ( 2 )",
    "route": "مساكن شيراتون – ميدان الحجاز – شارع الحجاز – روكسى – العباسية – رمسيس – عبدالمنعم رياض ( 2 )",
    "id": "cta_500_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 7,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/500» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "مساكن الشيراتون – ميدان الحجاز – شارع الحجاز – روكسى – عباسية – رمسيس – عبدالمنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "مساكن الشيراتون",
        "canonical": "مساكن شيراتون",
        "terminalId": "cta_term_24"
      },
      {
        "printed": "عباسية",
        "canonical": "العباسية",
        "terminalId": "cta_term_06"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /943",
    "from": "النهضة",
    "to": "عبد المنعم رياض (2)",
    "route": "النهضة – جوزيف تيتو – طريق النصر – رابعة العدوية – العباسية – رمسيس – عبد المنعم رياض (2)",
    "id": "cta_943_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 9,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/943» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "النهضة – جوزيف تيتو – طريق النصر – رابعة العدوية – العباسية – رمسيس – عبد المنعم رياض ( 2 )",
    "stationSpellingFixes": [
      {
        "printed": "عبد المنعم رياض ( 2 )",
        "canonical": "عبد المنعم رياض (2)",
        "terminalId": "cta_term_02"
      }
    ]
  },
  {
    "no": "هيئة النقل العام /1032",
    "from": "غرب شبرا الخيمة",
    "to": "اسكان المستقبل بمدينة العبور",
    "route": "غرب شبرا الخيمة – طريق مصر/اسكندرية الزراعي – طريق الاسماعيلية – محور الشباب – اسكان المستقبل بمدينة العبور",
    "id": "cta_1032_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/1032» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "reconstructed": true,
    "reconstructionNote": "النص أعيد بناؤه من طبقة نص المستند (كلمات مقطوعة/اختصارات) أو استُكمل بقراءة صورة الصفحة رقم 12، ورُوجع بصريًا في 2026-12-05."
  },
  {
    "no": "هيئة النقل العام /1043",
    "from": "الحى الثاني عشر بمدينة 6 اكتوبر",
    "to": "أحمد حلمى",
    "route": "الحى الثاني عشر بمدينة 6 اكتوبر – طريق المستقبل – محور 26 يوليو – شارع رمسيس – نفق التعاون – أحمد حلمى",
    "id": "cta_1043_slash",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 12,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «/1043» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له)."
  },
  {
    "no": "هيئة النقل العام //173",
    "from": "ميدان لبنان",
    "to": "أحمد حلمى",
    "route": "ميدان لبنان – الكيت كات – كوبرى 6 اكتوبر – شارع رمسيس – الاسعاف – القللي – أحمد حلمى",
    "id": "cta_173_slash2",
    "type": "هيئة النقل العام (CTA)",
    "source": "https://www.cairo.gov.eg/media/lezbftso/bus.pdf",
    "sourceDocumentDate": null,
    "documentPage": 4,
    "reviewedAt": "2026-12-05",
    "currentOperationConfirmed": true,
    "note": "المسار من مستند «خطوط ومسارات أتوبيسات النقل العام» الصادر عن محافظة القاهرة؛ المستند لا يذكر أجرة الخط. رقم الخط مطبوع في المستند بصيغة «//173» (خط فرعي/نسخة معدلة من الخط الأساسي، وليس تكرارًا له).",
    "routePrinted": "ميدان لبنان – الكيت كات – كوبرى 6 اكتوبر – شارع رمسيس – الاسعاف – القللي – احمد حلمى",
    "stationSpellingFixes": [
      {
        "printed": "احمد حلمى",
        "canonical": "أحمد حلمى",
        "terminalId": "cta_term_41"
      }
    ]
  }
]
