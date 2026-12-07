// Generated research, with conservative provenance corrections from scripts/repair-service-research.mjs.
export const SERVICE_RESEARCH = {
 "travel-movements-cert": [
  {
   "type": "شهادة تحركات",
   "channel": "both",
   "where": "الإدارة العامة للجوازات (المراقبة والتسجيل) أو أقسام الجواز…",
   "warning": "",
   "sourceNote": "الأرقام القديمة المتداولة (17.5 إلى 30 جنيه) لا تطابق صفحة الداخلية الحالية. المعتمد هو الجدول الرسمي. الجدول الرسمي يتوقف عند 31 سنة، والفئات الأكبر غير منشورة.",
   "options": [
    {
     "label": "عادي - من سنة إلى 8 سنوات",
     "feeEgp": 47,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عادي - من 9 إلى 16 سنة",
     "feeEgp": 51,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عادي - من 17 إلى 25 سنة",
     "feeEgp": 55.5,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عادي - من 26 إلى 28 سنة",
     "feeEgp": 57,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عادي - من 29 إلى 31 سنة",
     "feeEgp": 58.5,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مستعجل (إضافة اختيارية على الرسم)",
     "feeEgp": 100,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة فيها الرسوم بس، ومفيش مدة إصدار للشهادة.",
     "channel": "both",
     "source": "https://moi.gov.eg/passports/certificate",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "طلب من صاحب الشأن",
    "صورة طبق الأصل من الجواز أو البطاقة",
    "خطاب الجهة الطالبة",
    "تصريح المحكمة بالفترة المطلوبة",
    "توكيل يذكر التعامل مع الجوازات"
   ],
   "steps": [
    "قدّم الطلب على بوابة تحركات الجوازات وادفع الرسوم",
    "استلم الشهادة من إدارة الجوازات في الموعد المحدد"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://moi.gov.eg/passports/certificate"
    }
   ]
  }
 ],
 "notary": [
  {
   "type": "توكيل عام في القضايا",
   "channel": "office",
   "where": "مكاتب الشهر العقاري والتوثيق (9 صباحا إلى 4 عصرا ماعدا الجم…",
   "warning": "",
   "sourceNote": "المدة: الخدمة تنتهي في نفس الزيارة بعد السداد (الغرفة التجارية للقاهرة)، لم أجد رقما رسميا بالدقائق.",
   "options": [
    {
     "label": "لفرد واحد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لفرد واحد»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    },
    {
     "label": "لفردين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لفردين»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    },
    {
     "label": "لثلاثة أفراد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لثلاثة أفراد»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "اسم الوكيل ووظيفته وعنوانه وجنسيته",
    "كارنيه المحامي"
   ],
   "steps": [
    "احجز دور إلكتروني أو اذهب لمكتب الشهر العقاري",
    "ادفع الرسم ووقّع أمام الموثق وخد التوكيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=132"
    }
   ]
  },
  {
   "type": "توكيل خاص أو تصديق على توقيع",
   "channel": "office",
   "where": "مكاتب الشهر العقاري والتوثيق",
   "warning": "",
   "sourceNote": "توكيل خاص بالمعاش: 5 جنيه لفرد و10 لفردين (نفس جدول الغرفة التجارية).",
   "options": [
    {
     "label": "لفرد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لفرد»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    },
    {
     "label": "لفردين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لفردين»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    },
    {
     "label": "لثلاثة أفراد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "في نفس الوقت",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "«لثلاثة أفراد»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية"
   ],
   "steps": [
    "احجز دور أو اذهب لمكتب التوثيق",
    "وقّع وادفع الرسم واستلم التوكيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=132"
    }
   ]
  },
  {
   "type": "توكيل في الأمور الزوجية",
   "channel": "office",
   "where": "مكاتب الشهر العقاري والتوثيق",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 31,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن التكلفة بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.cairo.gov.eg/ar/news/2026/8b7c4a89318a41ba89dd98bbfa2b97b6",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "الوكيل محامي أو قريب حتى الدرجة 3",
    "اسم الوكيل ووظيفته وعنوانه وجنسيته"
   ],
   "steps": [
    "احجز دور أو اذهب لمكتب التوثيق",
    "ادفع الرسم واستلم التوكيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairo.gov.eg/ar/news/2026/8b7c4a89318a41ba89dd98bbfa2b97b6"
    }
   ]
  },
  {
   "type": "توكيل عام مخصص",
   "channel": "office",
   "where": "مكاتب الشهر العقاري والتوثيق",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة توثيق منشورة.",
     "channel": "office",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83%D9%8A%D9%84-%D8%B9%D8%A7%D9%85-%D8%B1%D8%B3%D9%85%D9%8A-%D8%B9%D9%86-%D9%86%D9%81%D8%B3%D9%87",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: مفيش تعريفة منشورة على صفحة التوثيق في مصر الرقمية؛ الغرفة التجارية للقاهرة عندها جدول بأرقام لمكتب الشهر العقاري المميكن، بس الجدول مش جدول مصلحة الشهر العقاري ومفيش عليه تاريخ تحديث، فمش بنعرضه كرسم الخدمة. الرسم بيتحدد في مكتب التوثيق حسب نوع الورقة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "اسم الوكيل ووظيفته وعنوانه وجنسيته"
   ],
   "steps": [
    "احجز دور أو اذهب لمكتب التوثيق",
    "ادفع الرسم واستلم التوكيل"
   ],
   "sources": []
  },
  {
   "type": "طلب سيارة توثيق متنقلة",
   "channel": "both",
   "where": "سيارات التوثيق المتنقلة (بعض المحافظات)",
   "warning": "",
   "sourceNote": "الفروع المسائية: 13 فرعا من 5 إلى 9 مساء (cairo24.com/2533169 تاريخ 2026-11-21). رسم الفرع المسائي مش منشور على صفحة المصلحة؛ رقم واحد متداول في تقرير (egyptke.com/51923) ومش مثبت من مصدر تاني، فمش بنعرضه.",
   "options": [
    {
     "label": "سيارة توثيق تصلك في مكانك",
     "feeEgp": 500,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة توثيق منشورة.",
     "channel": "both",
     "source": "https://www.cairo.gov.eg/ar/news/2026/8b7c4a89318a41ba89dd98bbfa2b97b6",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية"
   ],
   "steps": [
    "اتصل بالرقم المنشور وحدد الموعد",
    "السيارة تصل وتنجز التوكيل في مكانك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairo.gov.eg/ar/news/2026/8b7c4a89318a41ba89dd98bbfa2b97b6"
    }
   ]
  }
 ],
 "birth-cert": [
  {
   "type": "أول مرة",
   "channel": "both",
   "where": "مكاتب السجل المدني، ماكينات الأحوال المدنية الذكية، مراكز خ…",
   "warning": "",
   "sourceNote": "مركز خدمات مصر يقدم الخدمة بمستند واحد (البطاقة) حسب khadamatmisr.gov.eg/node/7، والسعر هناك لا يظهر في الصفحة. تقارير ناس في جروبات (مش رسمية): 25 جنيه في شباك السجل المدني (حوالي 6 أشخاص)، والمميكن 50.",
   "options": [
    {
     "label": "من مكتب السجل المدني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "فوري نفس اللحظة",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://madamafaf.com/services/birth-certificate-mechanized/",
     "checkedAt": "2026-11-30",
     "verdictText": "«من مكتب السجل المدني»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    },
    {
     "label": "ماكينة السجل الذكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "أقل من 5 دقائق",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://speednews.org/%d8%b7%d8%b1%d9%82-%d8%a7%d8%b3%d8%aa%d8%ae%d8%b1%d8%a7%d8%ac-%d8%b4%d9%87%d8%a7%d8%af%d8%a9-%d8%a7%d9%84%d9%85%d9%8a%d9%84%d8%a7%d8%af-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "«ماكينة السجل الذكي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    },
    {
     "label": "طلب إلكتروني مع توصيل (أول مرة)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مصدرين صحفيين بيقولوا 48 إلى 72 ساعة (مادام عَفَاف) و7 أيام عمل (سبيد نيوز)، ومفيش واحد منهم صفحة الجهة.",
     "channel": "online",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«طلب إلكتروني مع توصيل (أول مرة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "الرقم القومي لصاحب الشهادة",
    "صلة قرابة حتى الدرجة الأولى"
   ],
   "steps": [
    "اطلب من مصر الرقمية أو موقع قطاع الأحوال المدنية وادفع",
    "استلم الشهادة في البيت أو من السجل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://madamafaf.com/services/birth-certificate-mechanized/"
    },
    {
     "label": "مصدر 2",
     "url": "https://speednews.org/%d8%b7%d8%b1%d9%82-%d8%a7%d8%b3%d8%aa%d8%ae%d8%b1%d8%a7%d8%ac-%d8%b4%d9%87%d8%a7%d8%af%d8%a9-%d8%a7%d9%84%d9%85%d9%8a%d9%84%d8%a7%d8%af-2026/"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.vetogate.com/5756380"
    }
   ]
  },
  {
   "type": "نسخة بعد أول مرة",
   "channel": "both",
   "where": "مكاتب السجل المدني، ماكينات الأحوال المدنية الذكية، مراكز خ…",
   "warning": "",
   "sourceNote": "تقارير ناس في جروبات (مش رسمية): 25 جنيه في شباك السجل المدني (حوالي 6 أشخاص)، والمميكن 50.",
   "options": [
    {
     "label": "من مكتب السجل المدني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "فوري نفس اللحظة",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://madamafaf.com/services/birth-certificate-mechanized/",
     "checkedAt": "2026-11-30",
     "verdictText": "«من مكتب السجل المدني»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    },
    {
     "label": "ماكينة السجل الذكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "أقل من 5 دقائق",
     "durationState": "estimate",
     "channel": "office",
     "source": "https://speednews.org/%d8%b7%d8%b1%d9%82-%d8%a7%d8%b3%d8%aa%d8%ae%d8%b1%d8%a7%d8%ac-%d8%b4%d9%87%d8%a7%d8%af%d8%a9-%d8%a7%d9%84%d9%85%d9%8a%d9%84%d8%a7%d8%af-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "«ماكينة السجل الذكي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    },
    {
     "label": "طلب إلكتروني مع توصيل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مصدرين صحفيين بيقولوا 48 إلى 72 ساعة (مادام عَفَاف) و7 أيام عمل (سبيد نيوز)، ومفيش واحد منهم صفحة الجهة.",
     "channel": "online",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«طلب إلكتروني مع توصيل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "الرقم القومي لصاحب الشهادة",
    "صلة قرابة حتى الدرجة الأولى"
   ],
   "steps": [
    "اطلب من مصر الرقمية أو موقع قطاع الأحوال المدنية وادفع",
    "استلم الشهادة في البيت أو من السجل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://madamafaf.com/services/birth-certificate-mechanized/"
    },
    {
     "label": "مصدر 2",
     "url": "https://speednews.org/%d8%b7%d8%b1%d9%82-%d8%a7%d8%b3%d8%aa%d8%ae%d8%b1%d8%a7%d8%ac-%d8%b4%d9%87%d8%a7%d8%af%d8%a9-%d8%a7%d9%84%d9%85%d9%8a%d9%84%d8%a7%d8%af-2026/"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.vetogate.com/5756380"
    }
   ]
  },
  {
   "type": "مطبوعة مسبقا في مركز خدمات مصر",
   "channel": "office",
   "where": "مراكز خدمات مصر (8:30 إلى 3:30 ماعدا الجمعة والسبت)",
   "warning": "",
   "sourceNote": "تقارير ناس في جروبات (مش رسمية): 25 جنيه في شباك السجل المدني (حوالي 6 أشخاص)، والمميكن 50.",
   "options": [
    {
     "label": "مركز خدمات مصر",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة مركز خدمات مصر فيها المستندات والقنوات، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.khadamatmisr.gov.eg/node/29",
     "checkedAt": "2026-11-30",
     "verdictText": "«مركز خدمات مصر»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    }
   ],
   "docs": [
    "بطاقة المواطن"
   ],
   "steps": [
    "اذهب لأقرب مركز خدمات مصر",
    "اطلب الخدمة وادفع الرسم الذي يظهر لك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.khadamatmisr.gov.eg/node/29"
    }
   ]
  },
  {
   "type": "غير حاصل على بطاقة رقم قومي",
   "channel": "office",
   "where": "مكاتب السجل المدني",
   "warning": "",
   "sourceNote": "تقارير ناس في جروبات (مش رسمية): 25 جنيه في شباك السجل المدني (حوالي 6 أشخاص)، والمميكن 50.",
   "options": [
    {
     "label": "من السجل المدني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الأسئلة الشائعة للسجل المدني بتذكر تسليم المستندات في 48 ساعة بالقاهرة الكبرى و72 للمحافظات، ومفيش مدة للحالة دي.",
     "channel": "office",
     "source": "https://cso.moi.gov.eg/questions",
     "checkedAt": "2026-11-30",
     "verdictText": "«من السجل المدني»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر حسب القناة."
    }
   ],
   "docs": [
    "شهادة ميلاد مميكنة سابقة"
   ],
   "steps": [
    "اذهب للسجل المدني التابع لمحل السكن",
    "اطلب نسخة مميكنة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://cso.moi.gov.eg/questions"
    }
   ]
  }
 ],
 "death-cert": [
  {
   "type": "طلب إلكتروني",
   "channel": "online",
   "where": "مصر الرقمية وموقع cso.moi.gov.eg",
   "warning": "",
   "sourceNote": "الأسئلة الشائعة الرسمية تؤكد أن صورة قيد الوفاة المميكن متاحة عبر الإنترنت.",
   "options": [
    {
     "label": "طلب إلكتروني مع توصيل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "online",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«طلب إلكتروني مع توصيل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "قرابة من الدرجة الأولى أو توكيل",
    "الوفاة مسجلة في السجل المدني"
   ],
   "steps": [
    "اطلب من مصر الرقمية أو موقع قطاع الأحوال المدنية وادفع",
    "استلم الشهادة على عنوانك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    }
   ]
  },
  {
   "type": "من السجل أو الماكينة",
   "channel": "office",
   "where": "مكاتب السجل المدني وماكينات الأحوال المدنية الذكية",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من مكتب السجل المدني أو الماكينة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالقناة دي، والرسم والمدة مش متسجلين.",
     "channel": "office",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D8%B5%D8%AF%D8%A7%D8%B1-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%88%D9%81%D8%A7%D8%A9-%D9%85%D9%85%D9%8A%D9%83%D9%86%D8%A9-%D9%85%D8%B7%D8%A8%D9%88%D8%B9%D8%A9-%D9%85%D8%B3%D8%A8%D9%82%D8%A7",
     "checkedAt": "2026-11-30",
     "verdictText": "«من مكتب السجل المدني أو الماكينة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "قرابة من الدرجة الأولى أو توكيل",
    "الوفاة مسجلة في السجل المدني"
   ],
   "steps": [
    "اذهب لمكتب السجل المدني أو الماكينة",
    "اطلب صورة قيد وفاة وادفع الرسم"
   ],
   "sources": []
  }
 ],
 "travel-permit": [
  {
   "type": "تصريح بالإذن للسفر",
   "channel": "both",
   "where": "بوابة إدارة التجنيد والتعبئة، أو مناطق التجنيد وأقسام التجن…",
   "warning": "",
   "sourceNote": "مدة تحميل التصريح 14 يوما من تاريخ الطلب (goegypia.com/17998 نقلا عن البوابة الرسمية). رابط البوابة المتداول tagned.mod.gov.eg رفض الاتصال الآلي ولم أتحقق منه. الخدمة تحتاج 3 أنواع مواقف فقط في المصادر ولم أجد تسمية رسمية لها.",
   "options": [
    {
     "label": "تصريح فردي (الرسم يظهر بعد دراسة الطلب)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر إن التصريح متاح للتحميل 14 يوم من الطلب، ومفيش مدة إصدار.",
     "channel": "online",
     "source": "https://www.goegypia.com/17998",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«تصريح فردي (الرسم يظهر بعد دراسة الطلب)» على صفحة تصريح السفر من إدارة التجنيد؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في إدارة التجنيد."
    }
   ],
   "docs": [
    "الموقف التجنيدي (الرقم القومي)",
    "مدة السفر والغرض منه",
    "ما يثبت القيد"
   ],
   "steps": [
    "قدّم الطلب على بوابة التجنيد وانتظر الرد",
    "ادفع الرسم (فوري أو بطاقة) ونزّل التصريح خلال 14 يوم"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.goegypia.com/17998"
    }
   ]
  }
 ],
 "commercial-reg": [
  {
   "type": "قيد جديد (فردي)",
   "channel": "office",
   "where": "مكاتب السجل التجاري (جهاز تنمية التجارة الداخلية)",
   "warning": "",
   "sourceNote": "بعض الإجراءات متاحة في منافذ البريد بـ20 جنيه للورقة (قرار وزير التموين، almasryalyoum.com/news/details/4320481).",
   "options": [
    {
     "label": "رسم قيد فردي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«رسم قيد فردي»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "عقد الإيجار أو التمليك",
    "عقد التأسيس",
    "البطاقة الضريبية"
   ],
   "steps": [
    "قدّم الطلب في مكتب السجل التجاري المختص",
    "ادفع الرسوم واستلم السجل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=126"
    }
   ]
  },
  {
   "type": "قيد شركة",
   "channel": "office",
   "where": "مكاتب السجل التجاري",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "رأس مال أقل من 10 آلاف",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«رأس مال أقل من 10 آلاف»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    },
    {
     "label": "رأس مال أكثر من 10 آلاف",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«رأس مال أكثر من 10 آلاف»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "عقد الإيجار أو التمليك",
    "عقد التأسيس",
    "البطاقة الضريبية"
   ],
   "steps": [
    "قدّم الطلب في مكتب السجل التجاري المختص",
    "ادفع الرسوم واستلم السجل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=126"
    }
   ]
  },
  {
   "type": "تأشير تعديل أو محو",
   "channel": "office",
   "where": "مكاتب السجل التجاري",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "تعديل فردي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«تعديل فردي»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    },
    {
     "label": "تعديل شركة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«تعديل شركة»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    },
    {
     "label": "محو فردي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«محو فردي»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    },
    {
     "label": "محو شركة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة فيها الرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«محو شركة»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    }
   ],
   "docs": [
    "البطاقة الشخصية",
    "مستندات التعديل"
   ],
   "steps": [
    "قدّم الطلب في مكتب السجل",
    "ادفع الرسم واستلم التأشير"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=126"
    }
   ]
  },
  {
   "type": "مستخرج (نسخة حديثة)",
   "channel": "both",
   "where": "مصر الرقمية، مكاتب السجل، منافذ البريد",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "مستخرج رسمي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الغرفة مش منزّلة مدة للاستخراج.",
     "channel": "online",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=126",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستخرج رسمي»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    }
   ],
   "docs": [
    "رقم السجل أو الرقم الضريبي"
   ],
   "steps": [
    "اطلب من مصر الرقمية وادفع إلكترونيا",
    "نزّل المستخرج أو استلمه حسب الاختيار"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=126"
    }
   ]
  },
  {
   "type": "تجديد القيد",
   "channel": "office",
   "where": "مكاتب السجل التجاري",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "تجديد كل 5 سنوات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن مدة القيد والتجديد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "source": "https://ektesad.com/mag/article/commercial-register-renewal-egypt",
     "checkedAt": "2026-11-30",
     "verdictText": "«تجديد كل 5 سنوات»: مفيش تعريفة منشورة على صفحة السجل التجاري في مصر الرقمية؛ جدول الغرفة التجارية للقاهرة فيه أرقام بس من غير تاريخ تحديث، فمش بنعرضه كتعريفة سارية. الرسم بيتحدد في مكتب السجل التجاري حسب نوع القيد."
    }
   ],
   "docs": [
    "السجل التجاري السابق",
    "البطاقة الضريبية"
   ],
   "steps": [
    "قدّم الطلب في الشهر السابق للانتهاء",
    "ادفع الرسم واستلم السجل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://ektesad.com/mag/article/commercial-register-renewal-egypt"
    }
   ]
  }
 ],
 "traffic-fines": [
  {
   "type": "استعلام",
   "channel": "online",
   "where": "بوابة مرور مصر، مصر الرقمية، مراكز خدمات مصر",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "استعلام عن المخالفات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخدمة متاحة 24 ساعة، ومفيش مدة منشورة للاستعلام.",
     "channel": "online",
     "source": "https://www.algomhor.com/351316",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة للاستعلام عن المخالفات على بوابة المرور، والصفر اللي كان هنا جاي من تقرير مش من الجهة."
    }
   ],
   "docs": [
    "الرقم القومي",
    "رقم اللوحة أو رخصة القيادة"
   ],
   "steps": [
    "ادخل بوابة مرور مصر أو مصر الرقمية",
    "اكتب بيانات المركبة واستعلم"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.algomhor.com/351316"
    }
   ]
  },
  {
   "type": "سداد",
   "channel": "both",
   "where": "بوابة مرور مصر، فوري، وحدات المرور",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "سداد قيمة المخالفة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش مدة منشورة للسداد.",
     "channel": "both",
     "source": "https://www.elbalad.news/6640168",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«سداد قيمة المخالفة» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور."
    }
   ],
   "docs": [
    "الرقم القومي",
    "الجزء الرقمي من اللوحة"
   ],
   "steps": [
    "استعلم عن قيمة المخالفة",
    "ادفع إلكترونيا أو في وحدة المرور"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6640168"
    }
   ]
  },
  {
   "type": "تظلم",
   "channel": "online",
   "where": "مصر الرقمية، موقع النيابة العامة",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "تظلم على مخالفة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "72 ساعة إلى 7 يوم عمل",
     "durationState": "estimate",
     "channel": "online",
     "source": "https://www.algomhor.com/351316",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة للتظلم على مخالفة على بوابة المرور، والصفر اللي كان هنا جاي من تقرير مش من الجهة."
    }
   ],
   "docs": [
    "الرقم القومي",
    "رقم المخالفة أو اللوحة",
    "سبب التظلم"
   ],
   "steps": [
    "ادخل مصر الرقمية أو موقع النيابة وقدّم التظلم",
    "تابع الرد من حسابك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.algomhor.com/351316"
    }
   ]
  }
 ],
 "universal-health": [
  {
   "type": "تسجيل أسرة جديدة",
   "channel": "both",
   "where": "وحدات الصحة ومراكز طب الأسرة ومكاتب الهيئة في محافظات التطب…",
   "warning": "",
   "sourceNote": "النسب من الأسئلة الشائعة الرسمية للهيئة. بعض الفئات لها استثناءات (غير القادرين تتحمل الدولة اشتراكهم).",
   "options": [
    {
     "label": "رسم التسجيل نفسه",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الهيئة مش منزّلة مدة تسجيل، واللي فيها إن البطاقة بتصدر لمدة 12 شهر.",
     "channel": "both",
     "source": "https://uhia.gov.eg/%d8%a7%d9%84%d8%aa%d8%b3%d8%ac%d9%8a%d9%84-%d8%a8%d8%a7%d9%84%d9%86%d8%b8%d8%a7%d9%85/",
     "checkedAt": "2026-11-30",
     "verdictText": "«رسم التسجيل نفسه»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد حسب فئة الاشتراك في الهيئة."
    },
    {
     "label": "اشتراك موظف أعزب",
     "feeEgp": null,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الهيئة مش منزّلة مدة تسجيل، واللي فيها إن البطاقة بتصدر لمدة 12 شهر.",
     "channel": "both",
     "source": "https://uhia.gov.eg/%d8%a7%d9%84%d8%a3%d8%b3%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b4%d8%a7%d8%a6%d8%b9%d8%a9/",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "اشتراك موظف متزوج من غير عاملة",
     "feeEgp": null,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الهيئة مش منزّلة مدة تسجيل، واللي فيها إن البطاقة بتصدر لمدة 12 شهر.",
     "channel": "both",
     "source": "https://uhia.gov.eg/%d8%a7%d9%84%d8%a3%d8%b3%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b4%d8%a7%d8%a6%d8%b9%d8%a9/",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "اشتراك أعمال حرة",
     "feeEgp": null,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الهيئة مش منزّلة مدة تسجيل، واللي فيها إن البطاقة بتصدر لمدة 12 شهر.",
     "channel": "both",
     "source": "https://uhia.gov.eg/%d8%a7%d9%84%d8%a3%d8%b3%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b4%d8%a7%d8%a6%d8%b9%d8%a9/",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "اشتراك صاحب معاش",
     "feeEgp": null,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الهيئة مش منزّلة مدة تسجيل، واللي فيها إن البطاقة بتصدر لمدة 12 شهر.",
     "channel": "both",
     "source": "https://uhia.gov.eg/%d8%a7%d9%84%d8%a3%d8%b3%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b4%d8%a7%d8%a6%d8%b9%d8%a9/",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي للعائل وأسرته",
    "شهادة ميلاد مميكنة للأبناء",
    "وثيقة الزواج مميكنة",
    "مستند الدخل"
   ],
   "steps": [
    "اذهب لأقرب وحدة صحية أو مكتب خدمة للتسجيل والفحص",
    "استلم كارت التأمين بعد استكمال البيانات"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://uhia.gov.eg/%d8%a7%d9%84%d8%aa%d8%b3%d8%ac%d9%8a%d9%84-%d8%a8%d8%a7%d9%84%d9%86%d8%b8%d8%a7%d9%85/"
    },
    {
     "label": "مصدر 2",
     "url": "https://uhia.gov.eg/%d8%a7%d9%84%d8%a3%d8%b3%d8%a6%d9%84%d8%a9-%d8%a7%d9%84%d8%b4%d8%a7%d8%a6%d8%b9%d8%a9/"
    }
   ]
  }
 ],
 "tax-card-extract": [
  {
   "type": "إصدار بطاقة ضريبية جديدة",
   "channel": "both",
   "where": "المنظومة الضريبية الإلكترونية والمكاتب الأمامية بمصلحة الضر…",
   "warning": "",
   "sourceNote": "تسجيل جديد قد تتبعه زيارة ميدانية للمقر. مصلحة الضرائب أعلنت بطاقة مؤقتة لمدة 8 أشهر (خبر على eta.gov.eg ظهر في البحث ولم تفتح الصفحة آليا، فلم أعتمده).",
   "options": [
    {
     "label": "تسجيل بالمنظومة الضريبية",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "5 يوم عمل",
     "durationState": "official",
     "channel": "both",
     "source": "https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي أو جواز السفر",
    "عقد التأسيس أو قرار التأسيس",
    "عقد إيجار أو تمليك المقر",
    "السجل التجاري"
   ],
   "steps": [
    "قدّم الطلب على المنظومة الضريبية الإلكترونية",
    "استلم الرقم الضريبي والبطاقة بعد المراجعة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf"
    }
   ]
  },
  {
   "type": "تجديد أو بدل فاقد أو تالف",
   "channel": "both",
   "where": "المنظومة الضريبية والمكاتب الأمامية",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "تجديد أو بدل",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دليل المصلحة بيقول مفيش رسوم للخدمة، ومفيش مدة إصدار منشورة؛ بس 15 يوم لاستكمال البيانات الناقصة.",
     "channel": "both",
     "source": "https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf",
     "checkedAt": "2026-12-07",
     "verdictText": "دليل خدمات مصلحة الضرائب (الطبعة التانية، منشور على بوابة المصلحة) بيقول في بند التجديد أو بدل الفاقد أو التالف: رسوم الخدمة لا توجد رسوم."
    }
   ],
   "docs": [
    "محضر شرطة بالفقد",
    "أصل البطاقة"
   ],
   "steps": [
    "قدّم طلب التجديد أو البدل على المنظومة",
    "استلم البطاقة من المكتب الأمامي"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf"
    }
   ]
  }
 ],
 "cairo-giza-traffic-units": [
  {
   "type": "ملصق إلكتروني (إصدار أو تركيب)",
   "channel": "both",
   "where": "وحدات المرور المميكنة بالقاهرة والجيزة، بوابة مرور مصر",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "رسم الملصق",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم وخطوات الاستخراج، ومفيش مدة منشورة.",
     "channel": "both",
     "source": "https://www.elbalad.news/7192823",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«رسم الملصق» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور."
    }
   ],
   "docs": [
    "رخصة تسيير سارية",
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "اطلب وادفع من بوابة مرور مصر إن كانت الخدمة متاحة للمركبة",
    "استلم الملصق من وحدة المرور المختصة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/7192823"
    }
   ]
  },
  {
   "type": "بدل فاقد أو تالف ملصق",
   "channel": "office",
   "where": "وحدات المرور، مراكز خدمات مصر",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "بدل ملصق",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة مركز خدمات مصر فيها المستندات والقنوات، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.khadamatmisr.gov.eg/node/48",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«بدل ملصق» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور."
    }
   ],
   "docs": [
    "صورة رخصة التسيير",
    "محضر فقد الملصق",
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "اعمل محضر الفقد إن لزم",
    "قدّم الطلب في وحدة المرور أو مركز خدمات مصر"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.khadamatmisr.gov.eg/node/48"
    }
   ]
  }
 ],
 "divorce-doc-mechanized": [
  {
   "type": "وثيقة طلاق مميكنة",
   "channel": "both",
   "where": "مصر الرقمية، مراكز خدمات مصر، السجل المدني",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "طلب إلكتروني مع توصيل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "online",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«طلب إلكتروني مع توصيل» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مركز الخدمة."
    },
    {
     "label": "مركز خدمات مصر",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة مركز خدمات مصر فيها المستندات والقنوات، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.khadamatmisr.gov.eg/node/30",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«مركز خدمات مصر» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مركز الخدمة."
    }
   ],
   "docs": [
    "بطاقة المواطن"
   ],
   "steps": [
    "اطلب من مصر الرقمية أو مركز خدمات مصر وادفع",
    "استلم الوثيقة في البيت أو المركز"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.khadamatmisr.gov.eg/node/30"
    }
   ]
  }
 ],
 "iscore-bounced-cheques": [
  {
   "type": "استعلام فردي",
   "channel": "online",
   "where": "مصر الرقمية (digital.gov.eg)",
   "warning": "",
   "sourceNote": "النتيجة صالحة 15 يوما ويمكن الرجوع إليها في طلباتي (مصراوي وعدة صحف 2026-11-07). المدة لحظية على صفحة المنصة، ومفيش مدة منشورة بتفصيل.",
   "options": [
    {
     "label": "استعلام بالرقم القومي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صلاحية نتيجة الاستعلام 15 يوم، ومفيش مدة إصدار منشورة.",
     "channel": "online",
     "source": "https://www.masrawy.com/news/news-banking/details/2026/11/7/3075116/%D8%A2%D9%8A%D8%B3%D9%83%D9%88%D8%B1-%D8%AA%D8%B7%D9%84%D9%82-%D8%AE%D8%AF%D9%85%D8%A9-%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A7%D9%84%D8%B4%D9%8A%D9%83%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B1%D8%AA%D8%AF%D8%A9-%D9%84%D9%84%D8%A3%D9%81%D8%B1%D8%A7%D8%AF-%D8%B9%D8%A8%D8%B1-%D9%85%D9%86%D8%B5%D8%A9-%D9%85%D8%B5%D8%B1-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A%D8%A9",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«استعلام بالرقم القومي» على صفحة آيسكور للاستعلام عن الشيكات المرتجعة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد على المنصة حسب نوع الاستعلام."
    }
   ],
   "docs": [
    "حساب مصر الرقمية",
    "الرقم القومي"
   ],
   "steps": [
    "سجّل الدخول في مصر الرقمية واختر الخدمة",
    "أكمل التحقق واطلع على النتيجة في طلباتي"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.masrawy.com/news/news-banking/details/2026/11/7/3075116/%D8%A2%D9%8A%D8%B3%D9%83%D9%88%D8%B1-%D8%AA%D8%B7%D9%84%D9%82-%D8%AE%D8%AF%D9%85%D8%A9-%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A7%D9%84%D8%B4%D9%8A%D9%83%D8%A7%D8%AA-%D8%A7%D9%84%D9%85%D8%B1%D8%AA%D8%AF%D8%A9-%D9%84%D9%84%D8%A3%D9%81%D8%B1%D8%A7%D8%AF-%D8%B9%D8%A8%D8%B1-%D9%85%D9%86%D8%B5%D8%A9-%D9%85%D8%B5%D8%B1-%D8%A7%D9%84%D8%B1%D9%82%D9%85%D9%8A%D8%A9"
    }
   ]
  }
 ],
 "work-stub-verify": [
  {
   "type": "التحقق من شهادة قيد (كعب العمل)",
   "channel": "online",
   "where": "منصة مصر الرقمية ووزارة العمل",
   "warning": "",
   "sourceNote": "الخطوتان مبنيتان على وصف الباركود في الأخبار، وليس على صفحة رسمية للتحقق.",
   "options": [
    {
     "label": "التحقق بالباركود",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "أخبار مصر بتقول الرد خلال 24 ساعة، ومفيش صفحة جهة منشورة.",
     "channel": "online",
     "source": "https://www.npa-ar.com/news/egypt/304325/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«التحقق بالباركود» على صفحة التحقق من شهادة قيد في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد الخدمة تحقق أونلاين، مفيش رسم منشور."
    }
   ],
   "docs": [
    "الشهادة أو رمز الاستجابة السريعة"
   ],
   "steps": [
    "امسح الباركود من الشهادة",
    "اطابق البيانات المعروضة مع الورقة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.npa-ar.com/news/egypt/304325/"
    }
   ]
  }
 ],
 "divorce-doc-copy": [
  {
   "type": "صورة رسمية من وثيقة طلاق",
   "channel": "both",
   "where": "مراكز خدمات مصر",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "مركز خدمات مصر (وثيقة زواج أو طلاق أو تصادق)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة مركز خدمات مصر فيها المستندات والقنوات، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.khadamatmisr.gov.eg/node/176",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«مركز خدمات مصر (وثيقة زواج أو طلاق أو تصادق)» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مركز الخدمة."
    }
   ],
   "docs": [
    "أحد طرفي الوثيقة أو قريب من الدرجة الأولى",
    "بطاقة الرقم القومي",
    "أصل وصورة التوكيل"
   ],
   "steps": [
    "اطلب من مركز خدمات مصر",
    "ادفع الرسم الذي يظهر واستلم الصورة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.khadamatmisr.gov.eg/node/176"
    }
   ]
  }
 ],
 "lost-driving-license": [
  {
   "type": "بدل فاقد",
   "channel": "both",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "بوابة محافظة القاهرة بتقول إن العملية قد تستغرق بعض الأيام حسب إجراءات وحدة المرور، ومفيش مدة محددة منشورة.",
     "channel": "both",
     "verdictText": "الرسم مش منشور كتعريفة رسمية على صفحة جهة، والرسم النهائي بيتحدد في وحدة المرور وقت التقديم."
    }
   ],
   "docs": [],
   "steps": [],
   "sources": []
  },
  {
   "type": "بدل تالف",
   "channel": "both",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "بوابة محافظة القاهرة بتقول إن العملية قد تستغرق بعض الأيام حسب إجراءات وحدة المرور، ومفيش مدة محددة منشورة.",
     "channel": "both",
     "verdictText": "الرسم مش منشور كتعريفة رسمية على صفحة جهة، والرسم النهائي بيتحدد في وحدة المرور وقت التقديم."
    }
   ],
   "docs": [],
   "steps": [],
   "sources": []
  }
 ],
 "id-card": [
  {
   "type": "بدل فاقد",
   "channel": "both",
   "where": "مكتب السجل المدني المختص / المراكز النموذجية / موقع الداخلي…",
   "warning": "",
   "sourceNote": "الأرقام 50/125/175/515/800 تقدير، مش تعريفة رسمية منشورة. اتأكد من السجل المدني. رسوم التوصيل المنزلي في الطلب الإلكتروني غير منشورة | رسم الغرامة (تأخر التجديد) لم يتحقق تقارير ناس في جروبات (مش رسمية): المستعجل اتقال 500 إلى 600 في العباسية أو المول (حوالي 6 أشخاص).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "سيارة نموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (سيارة نموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "بطاقة قديمة أو تالفة|إن وجدت",
    "محضر فقد|فاقد فقط",
    "قسيمة زواج|لمن تغير حالته",
    "إثبات سكن|عند اختلاف العنوان"
   ],
   "steps": [
    "اطلب الخدمة أونلاين أو اشترِ الاستمارة من السجل المدني",
    "سلّم الأوراق وسدّد وحدّد مكان أو عنوان الاستلام"
   ],
   "sources": []
  },
  {
   "type": "بدل تالف",
   "channel": "both",
   "where": "مكتب السجل المدني المختص / المراكز النموذجية / موقع الداخلي…",
   "warning": "",
   "sourceNote": "الأرقام 50/125/175/515/800 تقدير، مش تعريفة رسمية منشورة. اتأكد من السجل المدني. رسوم التوصيل المنزلي في الطلب الإلكتروني غير منشورة | رسم الغرامة (تأخر التجديد) لم يتحقق تقارير ناس في جروبات (مش رسمية): المستعجل اتقال 500 إلى 600 في العباسية أو المول (حوالي 6 أشخاص).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "سيارة نموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (سيارة نموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "بطاقة قديمة أو تالفة|إن وجدت",
    "محضر فقد|فاقد فقط",
    "قسيمة زواج|لمن تغير حالته",
    "إثبات سكن|عند اختلاف العنوان"
   ],
   "steps": [
    "اطلب الخدمة أونلاين أو اشترِ الاستمارة من السجل المدني",
    "سلّم الأوراق وسدّد وحدّد مكان أو عنوان الاستلام"
   ],
   "sources": []
  },
  {
   "type": "تجديد",
   "channel": "both",
   "where": "مكتب السجل المدني المختص / المراكز النموذجية / موقع الداخلي…",
   "warning": "",
   "sourceNote": "الأرقام 50/125/175/515/800 تقدير، مش تعريفة رسمية منشورة. اتأكد من السجل المدني. رسوم التوصيل المنزلي في الطلب الإلكتروني غير منشورة | رسم الغرامة (تأخر التجديد) لم يتحقق تقارير ناس في جروبات (مش رسمية): المستعجل اتقال 500 إلى 600 في العباسية أو المول (حوالي 6 أشخاص).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "سيارة نموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (سيارة نموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "بطاقة قديمة أو تالفة|إن وجدت",
    "محضر فقد|فاقد فقط",
    "قسيمة زواج|لمن تغير حالته",
    "إثبات سكن|عند اختلاف العنوان"
   ],
   "steps": [
    "اطلب الخدمة أونلاين أو اشترِ الاستمارة من السجل المدني",
    "سلّم الأوراق وسدّد وحدّد مكان أو عنوان الاستلام"
   ],
   "sources": []
  },
  {
   "type": "أول مرة",
   "channel": "both",
   "where": "مكتب السجل المدني المختص / المراكز النموذجية",
   "warning": "",
   "sourceNote": "الأرقام 50/125/175/515/800 تقدير، مش تعريفة رسمية منشورة. اتأكد من السجل المدني. لا مصدر منفصل يؤكد أن أسعار الاستمارات نفسها تنطبق على هذا النوع؛ المقالات تذكر نفس الفئات لكن بلا فصل بين الأنواع | أول مرة: الأوراق على مركز خدمات مصر (شهادة ميلاد مختومة من جهة الدراسة وضامن حتى الدرجة الثالثة) تقارير ناس في جروبات (مش رسمية): المستعجل اتقال 500 إلى 600 في العباسية أو المول (حوالي 6 أشخاص).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "سيارة نموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (سيارة نموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "شهادة ميلاد مختومة من جهة الدراسة|طالب",
    "ضامن من الأقارب حتى الدرجة الثالثة|ضامن",
    "صور شخصية",
    "شهادة ميلاد"
   ],
   "steps": [
    "اطلب الخدمة أونلاين أو اشترِ الاستمارة من السجل المدني",
    "سلّم الأوراق وسدّد وحدّد مكان أو عنوان الاستلام"
   ],
   "sources": []
  },
  {
   "type": "تعديل بيانات",
   "channel": "both",
   "where": "مكتب السجل المدني المختص / المراكز النموذجية",
   "warning": "",
   "sourceNote": "الأرقام 50/125/175/515/800 تقدير، مش تعريفة رسمية منشورة. اتأكد من السجل المدني. لا مصدر منفصل يؤكد أن أسعار الاستمارات نفسها تنطبق على هذا النوع؛ المقالات تذكر نفس الفئات لكن بلا فصل بين الأنواع | أول مرة: الأوراق على مركز خدمات مصر (شهادة ميلاد مختومة من جهة الدراسة وضامن حتى الدرجة الثالثة) تقارير ناس في جروبات (مش رسمية): المستعجل اتقال 500 إلى 600 في العباسية أو المول (حوالي 6 أشخاص).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "سيارة نموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل تسليم المستندات المطلوبة أونلاين خلال 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات، ومفيش مدة منشورة لكل درجة من الدرجات دي.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/63",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (سيارة نموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "بطاقة قديمة أو تالفة|إن وجدت",
    "محضر فقد|فاقد فقط",
    "قسيمة زواج|لمن تغير حالته",
    "إثبات سكن|عند اختلاف العنوان"
   ],
   "steps": [
    "اطلب الخدمة أونلاين أو اشترِ الاستمارة من السجل المدني",
    "سلّم الأوراق وسدّد وحدّد مكان أو عنوان الاستلام"
   ],
   "sources": []
  }
 ],
 "criminal-record": [
  {
   "type": "عادي",
   "channel": "both",
   "where": "مكاتب صحيفة الحالة الجنائية (قائمة رسمية بالمواقع) أو موقع…",
   "warning": "",
   "sourceNote": "تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "من مكتب الأدلة الجنائية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (من مكتب الأدلة الجنائية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    }
   ],
   "docs": [
    "صورة البطاقة مع الأصل للاطلاع",
    "تحديد الجهة الموجه لها"
   ],
   "steps": [
    "اطلب من موقع الداخلية (الأدلة الجنائية) أو من مكتب الفيش",
    "ادفع واستلم من المكتب أو بالبريد"
   ],
   "sources": []
  },
  {
   "type": "مستعجل",
   "channel": "both",
   "where": "مكاتب صحيفة الحالة الجنائية (قائمة رسمية بالمواقع) أو موقع…",
   "warning": "",
   "sourceNote": "تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "من مكتب الأدلة الجنائية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (من مكتب الأدلة الجنائية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    }
   ],
   "docs": [
    "صورة البطاقة مع الأصل للاطلاع",
    "تحديد الجهة الموجه لها"
   ],
   "steps": [
    "اطلب من موقع الداخلية (الأدلة الجنائية) أو من مكتب الفيش",
    "ادفع واستلم من المكتب أو بالبريد"
   ],
   "sources": []
  },
  {
   "type": "إلكتروني (توصيل بريد)",
   "channel": "online",
   "where": "مكاتب صحيفة الحالة الجنائية (قائمة رسمية بالمواقع) أو موقع…",
   "warning": "",
   "sourceNote": "تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "من مكتب الأدلة الجنائية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (من مكتب الأدلة الجنائية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    }
   ],
   "docs": [
    "صورة البطاقة مع الأصل للاطلاع",
    "تحديد الجهة الموجه لها"
   ],
   "steps": [
    "اطلب من موقع الداخلية (الأدلة الجنائية) أو من مكتب الفيش",
    "ادفع واستلم من المكتب أو بالبريد"
   ],
   "sources": []
  },
  {
   "type": "لجهة أخرى/تشبيه",
   "channel": "both",
   "where": "مكاتب صحيفة الحالة الجنائية (قائمة رسمية بالمواقع) أو موقع…",
   "warning": "",
   "sourceNote": "تقارير الجروبات مش رسوم رسمية. أرقام السرعة وقنواتها ومددها ما اتثبتتش من مصدر قابل للرجوع له. راجع شروط الطلب الأونلاين ومتطلبات وحدة الإصدار بشكل منفصل.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    },
    {
     "label": "من مكتب الأدلة الجنائية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة وزارة الداخلية بتقول إن الصحيفة المميكنة بتخلص وتتسلم خلال 24 ساعة، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "unknown",
     "verdictSource": "https://www.moi.gov.eg/PublicSecurity/Home/Department1",
     "checkedAt": "2026-11-30",
     "verdictText": "«فوري (من مكتب الأدلة الجنائية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة الإصدار."
    }
   ],
   "docs": [
    "صورة البطاقة مع الأصل للاطلاع",
    "تحديد الجهة الموجه لها"
   ],
   "steps": [
    "اطلب من موقع الداخلية (الأدلة الجنائية) أو من مكتب الفيش",
    "ادفع واستلم من المكتب أو بالبريد"
   ],
   "sources": []
  }
 ],
 "family-record": [
  {
   "type": "عادي / قيد عائلي",
   "channel": "both",
   "where": "السجل المدني / ماكينات السجل الذكي / موقع الداخلية",
   "warning": "",
   "sourceNote": "قيد الزواج 40 ج مذكور في مصدر واحد | رسم التوصيل المنزلي | الجدول الرسمي على موقع الداخلية لم أصل إليه تقرير شخص واحد في جروب (مش رسمي): 80 عادي و210 مستعجل.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات لتسليم المستندات المطلوبة أونلاين، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "office",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/66",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "مميكن / ماكينة السجل الذكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات لتسليم المستندات المطلوبة أونلاين، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/66",
     "checkedAt": "2026-11-30",
     "verdictText": "«مميكن / ماكينة السجل الذكي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "مستعجل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات لتسليم المستندات المطلوبة أونلاين، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/66",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجل»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "بطاقة رقم قومي"
   ],
   "steps": [
    "اطلبه أونلاين أو من ماكينة السجل الذكي أو السجل المدني",
    "ادفع واستلم"
   ],
   "sources": []
  },
  {
   "type": "مطبوع مسبقاً / مميكن",
   "channel": "both",
   "where": "مركز خدمات مصر",
   "warning": "",
   "sourceNote": "الرسم في المركز غير منشور تقرير شخص واحد في جروب (مش رسمي): 80 عادي و210 مستعجل.",
   "options": [
    {
     "label": "مميكن / ماكينة السجل الذكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة قطاع الأحوال المدنية بتنزّل 48 ساعة في القاهرة الكبرى و72 ساعة للمحافظات لتسليم المستندات المطلوبة أونلاين، ومفيش مدة منشورة لكل درجة على حدة.",
     "channel": "both",
     "verdictSource": "https://www.khadamatmisr.gov.eg/node/66",
     "checkedAt": "2026-11-30",
     "verdictText": "«مميكن / ماكينة السجل الذكي»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "صور بطاقات الزوجين",
    "قسيمة زواج أو طلاق",
    "شهادات ميلاد الأطفال"
   ],
   "steps": [
    "قدّم الأوراق في مركز خدمات مصر",
    "استلم القيد"
   ],
   "sources": []
  }
 ],
 "work-stub": [
  {
   "type": "لحاصل على مؤهل",
   "channel": "both",
   "where": "مكتب القوى العاملة التابع لمحل الإقامة",
   "warning": "الخدمة مجانية بلا وسطاء حسب وزارة العمل؛ لا تدفع لأي وسيط",
   "sourceNote": "حد التقديم الإلكتروني: لم أجد رابطاً رسمياً مؤكداً",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش رابط رسمي مؤكد للتقديم الإلكتروني، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%AF",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«عادي» على صفحة شهادة القيد في مصر الرقمية، والرسم بيتحدد في مكتب العمل."
    }
   ],
   "docs": [
    "بطاقة رقم قومي (أصل)",
    "المؤهل الدراسي (أصل)|مؤهل",
    "موقف التجنيد",
    "الرقم التأميني",
    "إثبات سكن|لو العنوان مختلف"
   ],
   "steps": [
    "سجّل شخصياً في مكتب العمل واستوفِ بطاقة التسجيل",
    "تسلّم الشهادة بعد التوقيع والختم"
   ],
   "sources": []
  },
  {
   "type": "لغير حاصل على مؤهل",
   "channel": "both",
   "where": "مكتب القوى العاملة التابع لمحل الإقامة",
   "warning": "الخدمة مجانية بلا وسطاء حسب وزارة العمل؛ لا تدفع لأي وسيط",
   "sourceNote": "حد التقديم الإلكتروني: لم أجد رابطاً رسمياً مؤكداً",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش رابط رسمي مؤكد للتقديم الإلكتروني، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D9%82%D9%8A%D8%AF",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«عادي» على صفحة شهادة القيد في مصر الرقمية، والرسم بيتحدد في مكتب العمل."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "موقف التجنيد",
    "الرقم التأميني",
    "شهادة قياس مهارة|حرف معينة",
    "رخصة قيادة|سائقين"
   ],
   "steps": [
    "سجّل شخصياً في مكتب العمل واستوفِ بطاقة التسجيل",
    "تسلّم الشهادة بعد التوقيع والختم"
   ],
   "sources": []
  }
 ],
 "work-permit": [
  {
   "type": "استخراج أو تجديد",
   "channel": "both",
   "where": "مكتب تصاريح العمل (دون تقيد بالنطاق) أو موقع الداخلية",
   "warning": "",
   "sourceNote": "قيمة المصروفات الإدارية وتكلفة الخدمة | المدة من مصدر رسمي | لو القنصلية: صفحة الخارجية فيها المستندات بلا رسوم",
   "options": [
    {
     "label": "عالي المؤهل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالخدمة، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://www.moi.gov.eg/home/directoryservices",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«عالي المؤهل» على صفحة تصريح العمل، والرسم بيتحدد في مكتب العمل أو القنصلية."
    },
    {
     "label": "متوسط وأقل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالخدمة، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://www.moi.gov.eg/home/directoryservices",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«متوسط وأقل» على صفحة تصريح العمل، والرسم بيتحدد في مكتب العمل أو القنصلية."
    }
   ],
   "docs": [
    "جواز سفر ميكانيكي (صفحة البيانات)",
    "التصريح القديم|تجديد",
    "إذن العمل أو شهادة جهة العمل",
    "تقديم النموذج المجاني"
   ],
   "steps": [
    "قدّم أونلاين على موقع الداخلية أو في مكتب تصاريح العمل",
    "ادفع الرسوم والمصروفات الإدارية"
   ],
   "sources": []
  }
 ],
 "smart-electricity-meter": [
  {
   "type": "تركيب عداد كودي",
   "channel": "online",
   "where": "المنصة الموحدة لخدمات الكهرباء أو شركة التوزيع",
   "warning": "العداد الكودي مؤقت ولا يثبت ملكية ولا يقنن الوضع. وأسعاره المتداولة غير رسمية",
   "sourceNote": "سعر المقايسة ورسم المعاينة الحاليان: صفحة الأسئلة الشائعة الرسمية تعرض السؤال لكن النص لا يظهر في الصفحة التي جلبتها | فرق العداد الذكي عن الكودي | الأسعار المتداولة للعداد الكودي تقديرات غير رسمية، ومش تعريفة منشورة على صفحة جهة؛ الرسم بيتحدد حسب نوع العداد والشركة.",
   "options": [
    {
     "label": "عداد كودي (مسبق الدفع)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش تعريفة منشورة على صفحة جهة، والرسم والمدة مش متسجلين.",
     "channel": "online",
     "verdictSource": "https://eservices.eehc.gov.eg/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«عداد كودي (مسبق الدفع)» على صفحة شركة الكهرباء، والرسم بيتحدد في شركة التوزيع."
    }
   ],
   "docs": [
    "بطاقة رقم قومي أو جواز ساري",
    "سند حيازة",
    "صورة الإيصال/الممارسة|إن وجد",
    "توكيل|لو موكل"
   ],
   "steps": [
    "قدّم الطلب عبر المنصة الموحدة eservices.eehc.gov.eg",
    "ادفع المعاينة ثم المقايسة ثم يُركَّب العداد"
   ],
   "sources": []
  }
 ],
 "power-bill-installment": [
  {
   "type": "جدولة مديونية",
   "channel": "both",
   "where": "المنصة الموحدة لخدمات الكهرباء أو شركة التوزيع",
   "warning": "",
   "sourceNote": "نسبة الفائدة وعدد الأقساط ونسبة الدفعة الأولى (تختلف حسب الضوابط)",
   "options": [
    {
     "label": "جدولة على أقساط",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالتقسيط، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://eehc.gov.eg/cMSeehc/services/all.pdf",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«جدولة على أقساط» على صفحة شركة الكهرباء، والرسم بيتحدد في شركة التوزيع."
    }
   ],
   "docs": [
    "بطاقة رقم قومي أو جواز سارٍ",
    "توكيل|لو موكل",
    "بيانات الحساب"
   ],
   "steps": [
    "قدّم الطلب على المنصة الموحدة أو بمكتب خدمة العملاء",
    "ادفع جزءاً من المديونية وتُضاف الأقساط"
   ],
   "sources": []
  },
  {
   "type": "تظلم / شكوى فاتورة",
   "channel": "both",
   "where": "شركة التوزيع / المنصة الموحدة / 121",
   "warning": "",
   "sourceNote": "الرسم والمدة",
   "options": [
    {
     "label": "شكوى على الفاتورة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالشكوى، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://eehc.gov.eg/cMSeehc/services/all.pdf",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«شكوى على الفاتورة» على صفحة شركة الكهرباء، والرسم بيتحدد في شركة التوزيع."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "رقم الاشتراك"
   ],
   "steps": [
    "قدّم الشكوى لشركة التوزيع أو على المنصة",
    "تابع الرد"
   ],
   "sources": []
  }
 ],
 "social-insurance-print": [
  {
   "type": "برنت تأمينات",
   "channel": "both",
   "where": "مكتب التأمينات التابع لمحل الإقامة",
   "warning": "",
   "sourceNote": "رسم البرنت المختوم الفعلي",
   "options": [
    {
     "label": "استعلام / بيان إلكتروني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالبرنت، والرسم والمدة مش متسجلين.",
     "channel": "online",
     "verdictSource": "https://www.nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«استعلام / بيان إلكتروني» على صفحة التأمينات، والرسم بيتحدد في مكتب التأمينات."
    },
    {
     "label": "برنت مختوم من المكتب",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالبرنت، والرسم والمدة مش متسجلين.",
     "channel": "office",
     "verdictSource": "https://www.nosi.gov.eg/ar/Services/Pages/Info/GetInsuredDetails.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«برنت مختوم من المكتب» على صفحة التأمينات، والرسم بيتحدد في مكتب التأمينات."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "الرقم التأميني"
   ],
   "steps": [
    "استعلم عن الرقم التأميني أونلاين",
    "اطلب البرنت المختوم من مكتب التأمينات"
   ],
   "sources": []
  }
 ],
 "cairo-giza-passport-offices": [
  {
   "type": "اختصاص مكاني",
   "channel": "office",
   "where": "الجوازات: قاهرة (رسمي) / جيزة (غير رسمي)",
   "warning": "",
   "sourceNote": "القاهرة رسمي (13+ قسماً: مثلاً مصر الجديدة تخدم النزهة ومصر الجديدة والعبور وبدر وعين شمس والسلام؛ دار السلام تخدم دار السلام ومصر القديمة والمعادي والبساتين؛ 15 مايو تخدم حلوان والتبين و15 مايو والمعصرة؛ الوايلي للوثائق بالعباسية؛ حدائق القبة للشرابية والزاوية والمرج؛ روض الفرج لشبرا والساحل وبولاق وعابدين والسيدة زينب؛ الأميرية للزيتون والمطرية؛ البعوث للظاهر والجمالية والخليفة والمقطم...) | الجيزة: لم أجد صفحة رسمية؛ مصدر 2022 غير رسمي يذكر الجيزة (الجيزة والهرم وبولاق الدكرور والعمرانية والواحات وكرداسة)، العجوزة، أكتوبر. وأكتوبر مقر جديد (أكتوبر 2024) يستقبل بلا التزام بالاختصاص",
   "options": [
    {
     "label": "لا رسوم (دليل أماكن)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دليل أماكن، مفيش خدمة بتتقدم هنا فمفيش مدة.",
     "channel": "office",
     "verdictText": "السطر ده دليل أماكن مش خدمة مدفوعة: مفيش رسم منشور ليه، والاختصاص المكاني بيتحدد حسب محل الإقامة. اختار أقرب مكتب من القائمة."
    }
   ],
   "docs": [
    "الاختصاص حسب محل الإقامة في البطاقة"
   ],
   "steps": [
    "اعرف قسم الجوازات لقسم شرطتك",
    "اذهب إليه"
   ],
   "sources": []
  }
 ],
 "marital-affairs-poa": [
  {
   "type": "توكيل أمور زوجية",
   "channel": "online",
   "where": "مكتب الشهر العقاري / مركز خدمات مصر",
   "warning": "",
   "sourceNote": "المدة | هل ينجز أونلاين بالكامل: الخدمة مدرجة على خدمات مصر لكن القناة النهائية مش مثبتة",
   "options": [
    {
     "label": "توثيق في الشهر العقاري",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالتوثيق، والرسم والمدة مش متسجلين.",
     "channel": "both",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%AA%D9%88%D9%83%D9%8A%D9%84-%D9%81%D9%8A-%D8%A7%D9%84%D8%A3%D9%85%D9%88%D8%B1-%D8%A7%D9%84%D8%B2%D9%88%D8%AC%D9%8A%D8%A9-%D8%B9%D9%86-%D9%86%D9%81%D8%B3%D9%87",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«توثيق في الشهر العقاري» على صفحة توكيل في الأمور الزوجية في مصر الرقمية، والرسم بيتحدد في مكتب التوثيق أو مركز خدمات مصر."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "بيانات الوكيل (محامٍ أو قريب حتى الدرجة 3)",
    "سند الصفة"
   ],
   "steps": [
    "قدّم على مركز خدمات مصر أو مكتب الشهر العقاري",
    "وقّع وادفع"
   ],
   "sources": []
  }
 ],
 "iscore-credit-report": [
  {
   "type": "تقرير ائتماني",
   "channel": "both",
   "where": "مصر الرقمية أو فرع البنك",
   "warning": "",
   "sourceNote": "رقم رسمي من آي سكور (الموقع الرسمي لا ينشره)",
   "options": [
    {
     "label": "مصر الرقمية (أونلاين)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الرقم من آي سكور نفسها وموقعها مش بينشره، ومفيش مدة متسجلة.",
     "channel": "online",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A7%D9%84%D8%AA%D9%82%D8%B1%D9%8A%D8%B1-%D8%A7%D9%84%D8%A7%D8%A6%D8%AA%D9%85%D8%A7%D9%86%D9%8A",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«مصر الرقمية (أونلاين)» على صفحة آيسكور للتقرير الائتماني، والرسم بيتحدد على المنصة أو من البنك."
    },
    {
     "label": "استعلام ذاتي من البنك",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الرقم من آي سكور نفسها وموقعها مش بينشره، ومفيش مدة متسجلة.",
     "channel": "office",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D9%84%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A7%D9%84%D8%AA%D9%82%D8%B1%D9%8A%D8%B1-%D8%A7%D9%84%D8%A7%D8%A6%D8%AA%D9%85%D8%A7%D9%86%D9%8A",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«استعلام ذاتي من البنك» على صفحة آيسكور للتقرير الائتماني، والرسم بيتحدد على المنصة أو من البنك."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "رقم موبايل باسمك"
   ],
   "steps": [
    "ادخل مصر الرقمية واختر الاستعلام الائتماني",
    "ادفع وحمّل التقرير"
   ],
   "sources": []
  }
 ],
 "case-data-inquiry": [
  {
   "type": "استعلام بيانات دعوى",
   "channel": "online",
   "where": "بوابة وزارة العدل أو مصر الرقمية",
   "warning": "",
   "sourceNote": "أسعار باقي خدمات منصة المحامين | تحذير: لا استعلام بالرقم القومي حسب ليكس برو (مدونة قانونية غير رسمية)",
   "options": [
    {
     "label": "استعلام عن موعد الجلسة / رول",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالاستعلام، والرسم والمدة مش متسجلين.",
     "channel": "online",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%A7%D8%B3%D8%AA%D8%B9%D9%84%D8%A7%D9%85-%D8%B9%D9%86-%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA-%D8%A7%D9%84%D8%AF%D8%B9%D9%88%D9%8A",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«استعلام عن موعد الجلسة / رول» على صفحة الاستعلام عن بيانات دعوى في مصر الرقمية، والرسم بيتحدد في المكتب أو على البوابة وقت الطلب."
    }
   ],
   "docs": [
    "بيانات المحامي",
    "المحكمة ونوع الدعوى ورقمها وسنتها"
   ],
   "steps": [
    "سجّل دخول مصر الرقمية أو بوابة العدل",
    "أدخل بيانات الدعوى"
   ],
   "sources": []
  }
 ],
 "travel-declaration-family": [
  {
   "type": "إقرار رسمي بالسفر",
   "channel": "both",
   "where": "مكتب الشهر العقاري",
   "warning": "",
   "sourceNote": "الرسم والمدة",
   "options": [
    {
     "label": "توثيق إقرار رسمي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "مفيش صفحة جهة رسمية مربوطة بالإقرار، والرسم والمدة مش متسجلين.",
     "channel": "office",
     "verdictSource": "https://digital.gov.eg/categories/terms/%D8%AA%D8%AD%D8%B1%D9%8A%D8%B1-%D8%A7%D9%82%D8%B1%D8%A7%D8%B1-%D8%B1%D8%B3%D9%85%D9%8A-%D8%A8%D8%B3%D9%81%D8%B1-%D8%A7%D9%84%D8%B2%D9%88%D8%AC%D8%A9",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لـ«توثيق إقرار رسمي» على صفحة إقرار بسفر الزوجة أو الابن في مصر الرقمية، والرسم بيتحدد في مكتب التوثيق."
    }
   ],
   "docs": [
    "بطاقة رقم قومي",
    "بطاقة الطرف الآخر",
    "وثيقة الصلة"
   ],
   "steps": [
    "قدّم في الشهر العقاري أو مركز خدمات مصر",
    "وقّع أمام الموثق"
   ],
   "sources": []
  }
 ],
 "passport": [
  {
   "type": "أول مرة / جديد",
   "channel": "office",
   "where": "مكتب الجوازات التابع لمحل الإقامة في البطاقة، أو مجمع التحر…",
   "warning": "أرقام الصحافة الإجمالية (1110 عادي / 1300 مستعجل / 1600 فوري، وتقرير 1000/1850)…",
   "sourceNote": "الأرقام الرسمية من صفحة وزارة الداخلية: 705 أساسي و1155 بدل فاقد أو تالف و+100 يوم العمل التالي و+500 نفس اليوم. أرقام صحفية مختلفة (1110/1300/1600) اتساب. إجمالي ما يُدفع فعليا على الشباك مش منشور رسميا تقارير ناس في جروبات (مش رسمية): العادي اتقال 1150 إلى 1370 (حوالي 9 أشخاص) وده بيشمل مصاريف زيادة، والرسمي 705.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 705,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر تسليم نفس اليوم للمميز واليوم التالي للعاجل، ومفيش مدة للعادي.",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عاجل (يوم العمل التالي)",
     "feeEgp": 805,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "1 يوم عمل",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مميز (نفس اليوم)",
     "feeEgp": 1205,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "نفس اليوم",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "شهادة ميلاد مميكنة (تحت 15 سنة)",
    "صور ملونة خلفية بيضاء 4×6",
    "موقف التجنيد (ذكور)",
    "شهادة قيد دراسي (طلبة)",
    "وثيقة تأمين سفر سارية بمدة الجواز"
   ],
   "steps": [
    "خد نموذج 29 مجانا من الجوازات واملا الصفحة الأولى",
    "قدم الأوراق وادفع الرسم واستلم الإيصال وموعد الاستلام"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moi.gov.eg/passports/home/getpassport"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.almasryalyoum.com/news/details/4394556"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.cairo.gov.eg/ar/news/2025/f036585210d84edbbb06e0acaff98d6c"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.banker.news/162733"
    }
   ]
  },
  {
   "type": "تجديد",
   "channel": "office",
   "where": "مكتب الجوازات التابع لمحل الإقامة في البطاقة، أو مجمع التحر…",
   "warning": "أرقام الصحافة الإجمالية (1110 عادي / 1300 مستعجل / 1600 فوري، وتقرير 1000/1850)…",
   "sourceNote": "الأرقام الرسمية من صفحة وزارة الداخلية: 705 أساسي و1155 بدل فاقد أو تالف و+100 يوم العمل التالي و+500 نفس اليوم. أرقام صحفية مختلفة (1110/1300/1600) اتساب. إجمالي ما يُدفع فعليا على الشباك مش منشور رسميا تقارير ناس في جروبات (مش رسمية): العادي اتقال 1150 إلى 1370 (حوالي 9 أشخاص) وده بيشمل مصاريف زيادة، والرسمي 705.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 705,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر تسليم نفس اليوم للمميز واليوم التالي للعاجل، ومفيش مدة للعادي.",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عاجل (يوم العمل التالي)",
     "feeEgp": 805,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "1 يوم عمل",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مميز (نفس اليوم)",
     "feeEgp": 1205,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "نفس اليوم",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "الجواز القديم",
    "صور ملونة خلفية بيضاء 4×6",
    "موقف التجنيد (ذكور)",
    "وثيقة تأمين سفر سارية بمدة الجواز"
   ],
   "steps": [
    "خد نموذج 29 مجانا من الجوازات واملا الصفحة الأولى",
    "قدم الأوراق وادفع الرسم واستلم الإيصال وموعد الاستلام"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moi.gov.eg/passports/home/getpassport"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.almasryalyoum.com/news/details/4394556"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.cairo.gov.eg/ar/news/2025/f036585210d84edbbb06e0acaff98d6c"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.banker.news/162733"
    }
   ]
  },
  {
   "type": "بدل فاقد أو تالف",
   "channel": "office",
   "where": "مكتب الجوازات التابع لمحل الإقامة في البطاقة، أو مجمع التحر…",
   "warning": "أرقام الصحافة الإجمالية (1110 عادي / 1300 مستعجل / 1600 فوري، وتقرير 1000/1850)…",
   "sourceNote": "الأرقام الرسمية من صفحة وزارة الداخلية: 705 أساسي و1155 بدل فاقد أو تالف و+100 يوم العمل التالي و+500 نفس اليوم. أرقام صحفية مختلفة (1110/1300/1600) اتساب. إجمالي ما يُدفع فعليا على الشباك مش منشور رسميا تقارير ناس في جروبات (مش رسمية): العادي اتقال 1150 إلى 1370 (حوالي 9 أشخاص) وده بيشمل مصاريف زيادة، والرسمي 705.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 1155,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر تسليم نفس اليوم للمميز واليوم التالي للعاجل، ومفيش مدة للعادي.",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عاجل (يوم العمل التالي)",
     "feeEgp": 1255,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "1 يوم عمل",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مميز (نفس اليوم)",
     "feeEgp": 1655,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "نفس اليوم",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "محضر فقد (للفاقد)",
    "الجواز التالف (للتالف)",
    "صور ملونة خلفية بيضاء 4×6",
    "موقف التجنيد (ذكور)"
   ],
   "steps": [
    "خد نموذج 29 مجانا من الجوازات واملا الصفحة الأولى",
    "قدم الأوراق وادفع الرسم واستلم الإيصال وموعد الاستلام"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moi.gov.eg/passports/home/getpassport"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.almasryalyoum.com/news/details/4394556"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.cairo.gov.eg/ar/news/2025/f036585210d84edbbb06e0acaff98d6c"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.banker.news/162733"
    }
   ]
  },
  {
   "type": "طفل أقل من 16 سنة",
   "channel": "office",
   "where": "مكتب الجوازات التابع لمحل الإقامة في البطاقة، أو مجمع التحر…",
   "warning": "أرقام الصحافة الإجمالية (1110 عادي / 1300 مستعجل / 1600 فوري، وتقرير 1000/1850)…",
   "sourceNote": "الأرقام الرسمية من صفحة وزارة الداخلية: 705 أساسي و1155 بدل فاقد أو تالف و+100 يوم العمل التالي و+500 نفس اليوم. أرقام صحفية مختلفة (1110/1300/1600) اتساب. إجمالي ما يُدفع فعليا على الشباك مش منشور رسميا | لم نجد رسما مختلفا للأطفال، الصفحة الرسمية لا تفرق تقارير ناس في جروبات (مش رسمية): العادي اتقال 1150 إلى 1370 (حوالي 9 أشخاص) وده بيشمل مصاريف زيادة، والرسمي 705.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 705,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر تسليم نفس اليوم للمميز واليوم التالي للعاجل، ومفيش مدة للعادي.",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عاجل (يوم العمل التالي)",
     "feeEgp": 805,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "1 يوم عمل",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مميز (نفس اليوم)",
     "feeEgp": 1205,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "نفس اليوم",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "شهادة ميلاد مميكنة للطفل",
    "بطاقة الأب أو الوصي أصل",
    "صور ملونة خلفية بيضاء 4×6",
    "شهادة قيد دراسي (طلبة)"
   ],
   "steps": [
    "خد نموذج 29 مجانا من الجوازات واملا الصفحة الأولى",
    "قدم الأوراق وادفع الرسم واستلم الإيصال وموعد الاستلام"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moi.gov.eg/passports/home/getpassport"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.almasryalyoum.com/news/details/4394556"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.cairo.gov.eg/ar/news/2025/f036585210d84edbbb06e0acaff98d6c"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.banker.news/162733"
    }
   ]
  }
 ],
 "driving-renew": [
  {
   "type": "تجديد",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور اللي بتقدم فيها.",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://varnda.com/eg/egypt-car-license-calculator"
    }
   ]
  },
  {
   "type": "بدل فاقد",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور اللي بتقدم فيها.",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://varnda.com/eg/egypt-car-license-calculator"
    }
   ]
  },
  {
   "type": "بدل تالف",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور اللي بتقدم فيها.",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://varnda.com/eg/egypt-car-license-calculator"
    }
   ]
  }
 ],
 "id-lost": [
  {
   "type": "بدل فاقد",
   "channel": "both",
   "where": "السجل المدني التابع لمحل السكن، المراكز النموذجية بالمولات،…",
   "warning": "أونلاين مش متاح لو عدت 7 سنوات على إصدار البطاقة ولسه تحت 60 سنة، لازم تروح الس…",
   "sourceNote": "رسم الخدمة الأونلاين",
   "options": [
    {
     "label": "عادية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادية»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجلة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجلة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "من السيارة النموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«فورية (من السيارة النموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "أونلاين (توصيل)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "48 إلى 72 ساعة",
     "durationState": "official",
     "channel": "online",
     "source": "https://cso.moi.gov.eg/questions",
     "checkedAt": "2026-11-30",
     "verdictText": "«أونلاين (توصيل)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "محضر فقد (حسب المكتب)",
    "صورة البطاقة القديمة أو بيان قيد",
    "مستند إقامة لو العنوان مختلف",
    "قسيمة زواج للمتزوجة (حسب الحالة)"
   ],
   "steps": [
    "قدم من موقع الداخلية أو مصر الرقمية، أو من السجل المدني",
    "ادفع الرسم واستلم البطاقة من المكتب أو بالتوصيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.banker.news/162192"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.gomhuriaonline.com/5049152"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.elaosboa.com/3036780/"
    },
    {
     "label": "مصدر 5",
     "url": "https://khidmatyai.com/calc.html"
    }
   ]
  },
  {
   "type": "بدل تالف",
   "channel": "both",
   "where": "السجل المدني التابع لمحل السكن، المراكز النموذجية بالمولات،…",
   "warning": "أونلاين مش متاح لو عدت 7 سنوات على إصدار البطاقة ولسه تحت 60 سنة، لازم تروح الس…",
   "sourceNote": "رسم الخدمة الأونلاين",
   "options": [
    {
     "label": "عادية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادية»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجلة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجلة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "من السيارة النموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«فورية (من السيارة النموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "أونلاين (توصيل)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "48 إلى 72 ساعة",
     "durationState": "official",
     "channel": "online",
     "source": "https://cso.moi.gov.eg/questions",
     "checkedAt": "2026-11-30",
     "verdictText": "«أونلاين (توصيل)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "البطاقة التالفة",
    "مستند إقامة لو العنوان مختلف",
    "قسيمة زواج للمتزوجة (حسب الحالة)"
   ],
   "steps": [
    "قدم من موقع الداخلية أو مصر الرقمية، أو من السجل المدني",
    "ادفع الرسم واستلم البطاقة من المكتب أو بالتوصيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.banker.news/162192"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.gomhuriaonline.com/5049152"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.elaosboa.com/3036780/"
    },
    {
     "label": "مصدر 5",
     "url": "https://khidmatyai.com/calc.html"
    }
   ]
  },
  {
   "type": "تجديد بعد الانتهاء",
   "channel": "both",
   "where": "السجل المدني التابع لمحل السكن، المراكز النموذجية بالمولات،…",
   "warning": "تجديد البطاقة نفسها خارج نطاق هذه الخدمة لو الصفحة بدل فاقد فقط. إعادة إنتاج ال…",
   "sourceNote": "رسم الخدمة الأونلاين",
   "options": [
    {
     "label": "عادية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«عادية»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "مستعجلة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«مستعجلة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "خاصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«خاصة (24 ساعة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "VIP إكسبريس",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«VIP إكسبريس»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "من السيارة النموذجية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "«فورية (من السيارة النموذجية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    },
    {
     "label": "أونلاين (توصيل)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "48 إلى 72 ساعة",
     "durationState": "official",
     "channel": "online",
     "source": "https://cso.moi.gov.eg/questions",
     "checkedAt": "2026-11-30",
     "verdictText": "«أونلاين (توصيل)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في السجل المدني أو مركز خدمات مصر وقت التقديم."
    }
   ],
   "docs": [
    "البطاقة القديمة",
    "مستند إقامة لو العنوان مختلف",
    "قسيمة زواج للمتزوجة (حسب الحالة)"
   ],
   "steps": [
    "قدم من موقع الداخلية أو مصر الرقمية، أو من السجل المدني",
    "ادفع الرسم واستلم البطاقة من المكتب أو بالتوصيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.banker.news/162192"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.gomhuriaonline.com/5049152"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.elaosboa.com/3036780/"
    },
    {
     "label": "مصدر 5",
     "url": "https://khidmatyai.com/calc.html"
    }
   ]
  }
 ],
 "ration-card": [
  {
   "type": "بدل فاقد",
   "channel": "both",
   "where": "منصة مصر الرقمية قسم التموين، أو مكتب التموين",
   "warning": "البطاقة التالفة قبل مرور سنة من إصدارها بدل مجاني بحسب التوجيه نفسه.",
   "sourceNote": "تأكيد رسمي لرسوم 2026",
   "options": [
    {
     "label": "أونلاين أو مكتب التموين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "both",
     "source": "https://shbabbek.com/show/217235",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين أو مكتب التموين» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "لا مستندات مطلوبة أونلاين",
    "بطاقتك ورقمك القومي (رب الأسرة فقط)"
   ],
   "steps": [
    "سجل دخول مصر الرقمية واختر التموين ثم بدل تالف أو فاقد",
    "اختر التوصيل أو الاستلام من المكتب وفعل البطاقة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://shbabbek.com/show/217235"
    },
    {
     "label": "مصدر 2",
     "url": "https://akhbarelyom.com/news/newdetails/4020549/1/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%89-%D8%AE%D8%B7%D9%88%D8%A7%D8%AA-%D9%88%D8%B1%D8%B3%D9%88%D9%85-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86%D9%8A%D8%A9"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.masrawy.com/news/masrawytv/details/2026/10/8/3060013/%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%A7%D9%84%D8%AA%D9%85%D9%88%D9%8A%D9%86-%D8%A8%D8%AF%D9%84-%D8%AA%D8%A7%D9%84%D9%81-%D8%A3%D9%88-%D9%81%D8%A7%D9%82%D8%AF-%D9%83%D9%8A%D9%81-%D8%AA%D8%AD%D8%B5%D9%84-%D8%B9%D9%84%D9%89-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-"
    }
   ]
  },
  {
   "type": "بدل تالف",
   "channel": "both",
   "where": "منصة مصر الرقمية قسم التموين، أو مكتب التموين",
   "warning": "الرسوم متداولة من 2023 ومش مثبتة لـ2026.",
   "sourceNote": "تأكيد رسمي لرسوم 2026",
   "options": [
    {
     "label": "أونلاين أو مكتب التموين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم بس، ومفيش مدة إصدار فيه.",
     "channel": "both",
     "source": "https://shbabbek.com/show/217235",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين أو مكتب التموين» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "البطاقة التالفة تسلم للمكتب",
    "رقم قومي لرب الأسرة"
   ],
   "steps": [
    "سجل دخول مصر الرقمية واختر التموين ثم بدل تالف أو فاقد",
    "سلم البطاقة التالفة وفعل الجديدة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://shbabbek.com/show/217235"
    },
    {
     "label": "مصدر 2",
     "url": "https://akhbarelyom.com/news/newdetails/4020549/1/%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%89-%D8%AE%D8%B7%D9%88%D8%A7%D8%AA-%D9%88%D8%B1%D8%B3%D9%88%D9%85-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AA%D9%85%D9%88%D9%8A%D9%86%D9%8A%D8%A9"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.masrawy.com/news/masrawytv/details/2026/10/8/3060013/%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%A7%D9%84%D8%AA%D9%85%D9%88%D9%8A%D9%86-%D8%A8%D8%AF%D9%84-%D8%AA%D8%A7%D9%84%D9%81-%D8%A3%D9%88-%D9%81%D8%A7%D9%82%D8%AF-%D9%83%D9%8A%D9%81-%D8%AA%D8%AD%D8%B5%D9%84-%D8%B9%D9%84%D9%89-%D8%A8%D8%B7%D8%A7%D9%82%D8%A9-%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-"
    }
   ]
  },
  {
   "type": "نقل محافظة",
   "channel": "both",
   "where": "منصة مصر الرقمية قسم التموين، أو مكتب التموين",
   "warning": "النقل يعتمد على مراجعة بيانات الإقامة.",
   "sourceNote": "الرسم | المدة",
   "options": [
    {
     "label": "أونلاين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتقول مفيش مدة ثابتة منشورة، والوقت بيتحدد في شاشة الخدمة.",
     "channel": "online",
     "source": "https://www.horusvalley.com/transfer-ration-card-between-governorates/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "رقم قومي لرب الأسرة",
    "بيانات المحافظة الجديدة"
   ],
   "steps": [
    "سجل دخول مصر الرقمية واختر نقل من محافظة إلى أخرى",
    "اكتب المحافظة الجديدة وراجع البيانات وأرسل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.horusvalley.com/transfer-ration-card-between-governorates/"
    }
   ]
  },
  {
   "type": "ضم أفراد",
   "channel": "both",
   "where": "منصة مصر الرقمية قسم التموين، أو مكتب التموين",
   "warning": "إضافة المواليد الجدد مقفولة حاليا. اتأكد من إعلان الوزارة قبل التقديم.",
   "sourceNote": "الرسم | المدة",
   "options": [
    {
     "label": "أونلاين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن ضم الأفراد، ومفيش مدة منشورة.",
     "channel": "online",
     "source": "https://www.almasryalyoum.com/news/details/4375679",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "رقم قومي لرب الأسرة",
    "مستند الفرد (ميلاد أو بطاقة)"
   ],
   "steps": [
    "سجل دخول مصر الرقمية واختر ضم أفراد الأسرة",
    "اكتب بيانات الفرد وأرسل الطلب"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.almasryalyoum.com/news/details/4375679"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.tadwena.net/ration-card-inquiry-egypt/"
    }
   ]
  }
 ],
 "takaful": [
  {
   "type": "",
   "channel": "office",
   "where": "الوحدة الاجتماعية التابعة لمحل السكن",
   "warning": "التقديم مجاني. لا تدفع لأي شخص. التقديم لا يضمن الاستحقاق.",
   "sourceNote": "مدة الرد على الطلب: لا مصدر | أونلاين: عنوان social.gov.eg ذكرته الصحافة (نوفمبر 2025) لكن الوزارة في نوفمبر 2026 ما زالت تقول الوحدة الاجتماعية",
   "options": [
    {
     "label": "تقديم عادي",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الأسئلة الشائعة فيها الشروط والأوراق، ومفيش مدة منشورة للتقديم.",
     "channel": "office",
     "source": "https://www.moss.gov.eg/%D8%A7%D9%84%D8%A7%D8%B3%D8%A6%D9%84%D8%A9-%D8%A7%D9%84%D8%B4%D8%A7%D8%A6%D8%B9%D8%A9/",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية لمن 18+",
    "شهادة ميلاد مميكنة للأطفال",
    "قسيمة زواج أو طلاق",
    "قيد مدرسي للأطفال 6-18"
   ],
   "steps": [
    "اذهب للوحدة الاجتماعية التابعة لسكنك وقدم الطلب",
    "انتظر البحث الميداني ثم رسالة بالقبول أو الرفض"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moss.gov.eg/%D8%A7%D9%84%D8%A7%D8%B3%D8%A6%D9%84%D8%A9-%D8%A7%D9%84%D8%B4%D8%A7%D8%A6%D8%B9%D8%A9/"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.masrawy.com/news/news_egypt/details/2026/11/8/3075284/%D9%83%D9%8A%D9%81-%D8%AA%D9%82%D8%AF%D9%85-%D8%B9%D9%84%D9%89-%D9%85%D8%B9%D8%A7%D8%B4-%D8%AA%D9%83%D8%A7%D9%81%D9%84-%D9%88%D9%83%D8%B1%D8%A7%D9%85%D8%A9-%D8%A7%D9%84%D9%85%D8%B3%D8%AA%D9%86%D8%AF%D8%A7%D8%AA-%D9%88%D9%85%D9%83%D8%A7%D9%86-%D8%AA%D9%82%D8%AF%D9%8A%D9%85-%D8%A7%D9%84%D8%B7%D9%84%D8%A8"
    }
   ]
  }
 ],
 "marriage-cert": [
  {
   "type": "",
   "channel": "both",
   "where": "السجل المدني، المراكز النموذجية، أو موقع وزارة الداخلية",
   "warning": "",
   "sourceNote": "مدة الاستخراج بالمكتب | مصاريف شحن البريد | رسم الماكينة الذكية",
   "options": [
    {
     "label": "من السجل المدني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن رسوم الوثائق، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من السجل المدني» على صفحة قيد الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "أونلاين (بالبريد)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "7 يوم عمل",
     "durationState": "estimate",
     "channel": "online",
     "source": "https://gate.ahram.org.eg/News/5811893.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين (بالبريد)» على صفحة قيد الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "ماكينة السجل الذكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة السجل المدني الذكي مش منزّلة مدة للماكينة.",
     "channel": "office",
     "source": "https://cso.moi.gov.eg/smartrecords",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«ماكينة السجل الذكي» على صفحة قيد الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "أن تكون طرفا أو قريبا من الدرجة الأولى",
    "توكيل أصل وصورة للوكيل"
   ],
   "steps": [
    "اطلب من السجل المدني أو أونلاين من موقع الداخلية",
    "ادفع واستلم الوثيقة أو انتظر البريد"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://khidmatyai.com/fees-watcher.html"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.tafsela.net/116186"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.mwatan.news/1035131"
    },
    {
     "label": "مصدر 5",
     "url": "https://gate.ahram.org.eg/News/5811893.aspx"
    },
    {
     "label": "مصدر 6",
     "url": "https://gate.ahram.org.eg/News/5679290.aspx"
    },
    {
     "label": "مصدر 7",
     "url": "https://cso.moi.gov.eg/smartrecords"
    }
   ]
  }
 ],
 "car-license-renewal": [
  {
   "type": "",
   "channel": "both",
   "where": "وحدة المرور، مراكز الفحص الفني، أو بوابة المرور الإلكترونية",
   "warning": "لا تدفع أي مبالغ خارج اللوحة الإرشادية عدا الضرائب والتأمين والمخالفات. التطبيق…",
   "sourceNote": "مدة الاستلام | رسم التوصيل",
   "options": [
    {
     "label": "تجديد رخصة التسيير (ملاكي)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "both",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-",
     "checkedAt": "2026-11-30",
     "verdictText": "«تجديد رخصة التسيير (ملاكي)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة المرور حسب فئة الرخصة."
    },
    {
     "label": "الفحص الفني (محطة آلية)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "office",
     "source": "https://www.gomhuriaonline.com/1797620",
     "checkedAt": "2026-11-30",
     "verdictText": "«الفحص الفني (محطة آلية)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة المرور حسب فئة الرخصة."
    },
    {
     "label": "تجديد أونلاين مع توصيل الرخصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم، ومفيش مدة تجديد فيها.",
     "channel": "online",
     "source": "https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "«تجديد أونلاين مع توصيل الرخصة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في وحدة المرور حسب فئة الرخصة."
    }
   ],
   "docs": [
    "رخصة التسيير القديمة",
    "صورة بطاقة الرقم القومي سارية",
    "شهادة براءة ذمة من المخالفات",
    "شهادة الفحص الفني (لو واجب)"
   ],
   "steps": [
    "احجز الفحص لو واجب وطلع شهادة المخالفات",
    "جدد في وحدة المرور أو أونلاين وادفع إلكترونيا"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://varnda.com/eg/egypt-car-license-calculator"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.gomhuriaonline.com/1797620"
    },
    {
     "label": "مصدر 4",
     "url": "https://dalil.7akwy.com/hgz-mwad-fhs-fny-dwry-almrkbat/"
    },
    {
     "label": "مصدر 5",
     "url": "https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx"
    }
   ]
  }
 ],
 "vehicle-inspection-renew": [
  {
   "type": "",
   "channel": "online",
   "where": "وحدة المرور، مراكز الفحص الفني، أو بوابة المرور الإلكترونية",
   "warning": "لا يجوز توصيل الرخصة لو الفحص واجب أو في حظر بيع أو بدون ملصق إلكتروني.",
   "sourceNote": "مدة الاستلام | رسم التوصيل",
   "options": [
    {
     "label": "تجديد رخصة التسيير (ملاكي)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن حجز الموعد أونلاين، ومفيش مدة إصدار للبطاقة فيها.",
     "channel": "both",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«تجديد رخصة التسيير (ملاكي)» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في محطة الفحص ووحدة المرور."
    },
    {
     "label": "الفحص الفني (محطة آلية)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن حجز الموعد أونلاين، ومفيش مدة إصدار للبطاقة فيها.",
     "channel": "office",
     "source": "https://www.gomhuriaonline.com/1797620",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«الفحص الفني (محطة آلية)» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في محطة الفحص ووحدة المرور."
    },
    {
     "label": "تجديد أونلاين مع توصيل الرخصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن حجز الموعد أونلاين، ومفيش مدة إصدار للبطاقة فيها.",
     "channel": "online",
     "source": "https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«تجديد أونلاين مع توصيل الرخصة» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في محطة الفحص ووحدة المرور."
    }
   ],
   "docs": [
    "رخصة التسيير القديمة",
    "صورة بطاقة الرقم القومي سارية",
    "شهادة براءة ذمة من المخالفات",
    "شهادة الفحص الفني (لو واجب)"
   ],
   "steps": [
    "احجز الفحص لو واجب وطلع شهادة المخالفات",
    "جدد في وحدة المرور أو أونلاين وادفع إلكترونيا"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://varnda.com/eg/egypt-car-license-calculator"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.gomhuriaonline.com/1797620"
    },
    {
     "label": "مصدر 4",
     "url": "https://dalil.7akwy.com/hgz-mwad-fhs-fny-dwry-almrkbat/"
    },
    {
     "label": "مصدر 5",
     "url": "https://traffic.moi.gov.eg/Arabic/Pages/terms-vehicleslicense-renewal.aspx"
    }
   ]
  }
 ],
 "e-invoice-receipt": [
  {
   "type": "",
   "channel": "online",
   "where": "بوابة مصلحة الضرائب (فاتورة) وبوابة الإيصال الإلكتروني",
   "warning": "الدعم الفني للإيصال الإلكتروني 16395.",
   "sourceNote": "مدة التسجيل والاعتماد | سعر التوقيع الإلكتروني الرسمي",
   "options": [
    {
     "label": "التسجيل في المنظومة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة المصلحة عن التسجيل في منظومة الفاتورة الإلكترونية، ومفيش مدة منشورة.",
     "channel": "online",
     "source": "https://eta.gov.eg/ar/content/altsjyl-ly-mnzwmt-alfatwrt-alalktrwnyt",
     "checkedAt": "2026-11-30",
     "verdictText": "صفحة المصلحة مش بتنشر رسم للتسجيل في المنظومة، فالصفر اللي كان هنا مش منشور على صفحة رسمية."
    },
    {
     "label": "شهادة التوقيع الإلكتروني (مزود معتمد)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دليل الهيئة فيه مزودي التوقيع الإلكتروني وفروعهم، ومفيش مدة إصدار.",
     "channel": "online",
     "source": "https://itida.gov.eg/Arabic/Documents/Digital-signature-companies-nov2024.pdf",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«شهادة التوقيع الإلكتروني (مزود معتمد)» على صفحة مصلحة الضرائب للتسجيل في المنظومة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد عند مزود خدمة التوقيع الإلكتروني."
    }
   ],
   "docs": [
    "ملف تعريفي للمنشأة",
    "شهادة توقيع أو ختم إلكتروني",
    "أكواد السلع والخدمات"
   ],
   "steps": [
    "سجل المنشأة على بوابة المصلحة واعمل الملف التعريفي",
    "اطلب التوقيع الإلكتروني واربط النظام وكود الأصناف"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://eta.gov.eg/ar/content/altsjyl-ly-mnzwmt-alfatwrt-alalktrwnyt"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.gomhuriaonline.com/1551788"
    },
    {
     "label": "مصدر 3",
     "url": "https://itida.gov.eg/Arabic/Documents/Digital-signature-companies-nov2024.pdf"
    }
   ]
  }
 ],
 "mfa-attestation": [
  {
   "type": "",
   "channel": "both",
   "where": "مكاتب التصديقات: الميريلاند، أحمد عرابي، 6 أكتوبر وغيرها",
   "warning": "قرار رئيس الوزراء (ديسمبر 2025) فرض رسما 20 جنيه على كل تصديق بالداخل. لا نعرف…",
   "sourceNote": "رسم 115 و410 رسمي، وممكن يشمل أو لا يشمل رسم 20 جنيه. اتأكد قبل الدفع. هل الرسم 20 جنيه إضافي أم مشمول | مدة التصديق الرسمية",
   "options": [
    {
     "label": "تصديق عادي",
     "feeEgp": 115,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة للتصديق.",
     "channel": "office",
     "source": "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "تصديق تجاري",
     "feeEgp": 410,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة الوزارة مش منزّلة مدة للتصديق.",
     "channel": "office",
     "source": "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عن طريق مكتب البريد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "خبر الوزارة عن خدمة البريد، ومفيش مدة توثيق منشورة.",
     "channel": "online",
     "source": "https://www.mfa.gov.eg/ar/Ministers/Details/MinistryNews/3928",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لخدمة التصديق عن طريق مكتب البريد: صفحة الوزارة بتنشر رسم التصديق نفسه (115 عادي و410 تجاري) بس مش بتنشر زيادة البريد، فمش بنجمع رقم من عندنا."
    }
   ],
   "docs": [
    "الأصل مختوم من الجهة المصدرة",
    "صورة ضوئية من المستند",
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "صدق على المستند من جهته أولا (جامعة أو سجل مدني)",
    "اذهب لمكتب تصديقات الخارجية وادفع واستلم"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.mfa.gov.eg/ar/RatificationOffices/AuthenticationProcedure"
    },
    {
     "label": "مصدر 2",
     "url": "https://madamafaf.com/services/mfa-legalization/"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.mfa.gov.eg/ar/Ministers/Details/MinistryNews/3928"
    }
   ]
  }
 ],
 "skill-measure-cert": [
  {
   "type": "",
   "channel": "office",
   "where": "مكتب التشغيل أو ديوان مديرية القوى العاملة بمحافظتك",
   "warning": "حاملو مؤهل في نفس التخصص يعفون من الشهادة ويكتفى بترخيص مزاولة الحرفة. معفى: ذو…",
   "sourceNote": "مدة صدور الشهادة بعد الاختبار | إتاحة التقديم الإلكتروني: تجريبي في بعض المحافظات",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتقول إن الاختبار خلال أسبوع من التقديم، ومفيش مدة إصدار للشهادة بعد الاختبار.",
     "channel": "office",
     "source": "https://almalnews.com/2118844/%D9%85%D9%82%D8%A7%D8%A8%D9%84-100-%D8%AC%D9%86%D9%8A%D9%87-%D9%88%D8%B2%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%B9%D9%85%D9%84-%D8%AA%D8%AA%D9%8A%D8%AD-%D8%AE%D8%AF%D9%85%D8%A9/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة شهادة قياس مستوى مهارة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب العمل."
    }
   ],
   "docs": [
    "طلب لمدير مكتب التشغيل",
    "بطاقة الرقم القومي أصل وصورة",
    "صورتان شخصيتان حديثتان",
    "صورة المؤهل أو شهادة محو أمية",
    "مستند إقامة",
    "إثبات دفع الرسم"
   ],
   "steps": [
    "قدم الطلب في مكتب التشغيل أو ديوان مديرية العمل",
    "ادفع الرسم واحضر الاختبار في الموعد واستلم الشهادة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://almalnews.com/2118844/%D9%85%D9%82%D8%A7%D8%A8%D9%84-100-%D8%AC%D9%86%D9%8A%D9%87-%D9%88%D8%B2%D8%A7%D8%B1%D8%A9-%D8%A7%D9%84%D8%B9%D9%85%D9%84-%D8%AA%D8%AA%D9%8A%D8%AD-%D8%AE%D8%AF%D9%85%D8%A9/"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.egyin.com/article/149138/%C2%AB%D9%82%D8%A7%D9%86%D9%88%D9%86-%D8%A7%D9%84%D8%B9%D9%85%D9%84-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%C2%BB-%D8%AA%D8%B9%D8%B1%D9%81-%D8%B9%D9%84%D9%89-%D9%82%D9%88%D8%A7%D8%B9%D8%AF-%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC"
    }
   ]
  }
 ],
 "property-dispositions-cert": [
  {
   "type": "",
   "channel": "both",
   "where": "مكتب الشهر العقاري المختص بدائرة العقار",
   "warning": "الرسم يتضاعف بعدد الأقسام والأشخاص والسنين، فالتقدير النهائي يظهر عند التقديم.",
   "sourceNote": "الإجمالي الفعلي لحالة نموذجية",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "72 ساعة كحد أقصى",
     "durationState": "estimate",
     "channel": "both",
     "source": "https://www.propertyfinder.eg/blog/%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA-%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة شهادة تصرفات عقارية في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في الشهر العقاري. المدونتان المذكورتان كمصدر بتذكرا 2.5 جنيه للاستخراج العادي و5 جنيه للسريع، ودي أرقام مدونات مش تعريفة رسمية."
    },
    {
     "label": "سريع",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحتين بيقولوا 72 ساعة كحد أقصى للاستخراج، ومفيش مدة للاستخراج السريع.",
     "channel": "both",
     "source": "https://www.propertyfinder.eg/blog/%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA-%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«سريع» على صفحة شهادة تصرفات عقارية في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في الشهر العقاري. المدونتان المذكورتان كمصدر بتذكرا 2.5 جنيه للاستخراج العادي و5 جنيه للسريع، ودي أرقام مدونات مش تعريفة رسمية."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية وصورتها",
    "بيانات العقار والأشخاص المطلوب البحث عنهم",
    "جواز وإقامة سارية (للأجنبي)"
   ],
   "steps": [
    "قدم الطلب أونلاين على مصر الرقمية أو لأمين مكتب الشهر العقاري",
    "ادفع الرسم إلكترونيا واستلم الشهادة من المكتب"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.propertyfinder.eg/blog/%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA-%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9/"
    },
    {
     "label": "مصدر 2",
     "url": "https://aldiyaralasrea.com/blog/%D8%A7%D8%B3%D8%AA%D8%AE%D8%B1%D8%A7%D8%AC-%D8%B4%D9%87%D8%A7%D8%AF%D8%A9-%D8%A7%D9%84%D8%AA%D8%B5%D8%B1%D9%81%D8%A7%D8%AA-%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D9%8A%D8%A9/"
    }
   ]
  }
 ],
 "civil-case-filing-lawyer": [
  {
   "type": "",
   "channel": "office",
   "where": "قلم كتاب المحكمة الابتدائية أو الجزئية المختصة",
   "warning": "الرسم الثابت للدعاوى مجهولة القيمة تضاربت فيه مصادر القانون، فتركناه فارغا. دمغ…",
   "sourceNote": "الرسم الثابت لمجهولة القيمة | دمغة المحاماة ومصاريف الإعلان | مدة القيد | إمكانية الإيداع الإلكتروني",
   "options": [
    {
     "label": "دعوى معلومة القيمة (رسم نسبي)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الرسم النسبي مفيش له رقم حالي منشور نقدر نضمنه: النص المتاح للمادة 1 من قانون 90 لسنة 1944 بيقول إن تعديل 2009 مش مطبّق عليه.",
     "channel": "office",
     "source": "https://lawegypt.net/%d8%a7%d9%84%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%b1%d9%82%d9%85-%db%b9%db%b0-%d9%84%d8%b3%d9%86%d8%a9-%db%b1%db%b9%d9%a4%d9%a4-%d8%a8%d8%a7%d9%84%d8%b1%d8%b3%d9%88%d9%85-%d8%a7%d9%84%d9%82%d8%b6%d8%a7/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«دعوى معلومة القيمة (رسم نسبي)» على صفحة إقامة دعوى مدنية في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في المحكمة حسب قيمة الدعوى، لأنه رسم نسبي."
    }
   ],
   "docs": [
    "صحيفة الدعوى بعدد الخصوم",
    "التوكيلات من المدعين",
    "المستندات المؤيدة وحافظتها",
    "إيصال سداد ربع الرسم"
   ],
   "steps": [
    "حرر الصحيفة وقدمها لقلم كتاب المحكمة المختصة",
    "ادفع ربع الرسم والدمغات وتسلم أرقام القيد"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://lawegypt.net/%d8%a7%d9%84%d9%82%d8%a7%d9%86%d9%88%d9%86-%d8%b1%d9%82%d9%85-%db%b9%db%b0-%d9%84%d8%b3%d9%86%d8%a9-%db%b1%db%b9%d9%a4%d9%a4-%d8%a8%d8%a7%d9%84%d8%b1%d8%b3%d9%88%d9%85-%d8%a7%d9%84%d9%82%d8%b6%d8%a7/"
    },
    {
     "label": "مصدر 2",
     "url": "https://mohamidigital.online/calculate-court-fees.html"
    },
    {
     "label": "مصدر 3",
     "url": "https://fahmqanon.com/laws/90-1944/1"
    }
   ]
  }
 ],
 "legal-aid-notary": [
  {
   "type": "",
   "channel": "both",
   "where": "مكتب الشهر العقاري والتوثيق أو مركز خدمات مصر",
   "warning": "",
   "sourceNote": "الرسم الرسمي المحدث 2026 (لا صفحة رسمية) | مدة الاستلام (غالبا في نفس الجلسة بدون مصدر)",
   "options": [
    {
     "label": "توكيل لمحام واحد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الغرفة التجارية بتقول أداء الخدمة في الشهر العقاري في نفس الوقت بعد سداد الرسوم.",
     "channel": "office",
     "source": "https://www.cairochamber.org.eg/Page.aspx?Id=132",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«توكيل لمحام واحد» على صفحة توكيل عام في القضايا في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التوثيق."
    }
   ],
   "docs": [
    "بطاقة الموكل سارية",
    "بطاقة المحامي أو صورة الكارنيه",
    "سند الصفة لو التوكيل عن الغير"
   ],
   "steps": [
    "احجز موعد من مصر الرقمية أو تطبيق الشهر العقاري (حسب المتاح)",
    "توجه للمكتب ووقع وادفع واستلم التوكيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.cairochamber.org.eg/Page.aspx?Id=132"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.qanoony.pro/blogs/lawyer-power-of-attorney-egypt-2026-documents-fees/"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.elwatannews.com/news/details/6676379"
    }
   ]
  }
 ],
 "post-services": [
  {
   "type": "صورة قيد ميلاد مميكن (أول مرة)",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي لمقدم الطلب",
    "استمارة الطلب من مكتب البريد"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "صورة قيد ميلاد (بعد أول مرة)",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "صورة قيد وفاة",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "صورة قيد زواج",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "صورة قيد طلاق",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "صورة قيد عائلي (للمرة الثانية)",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم المستند من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "بطاقة رقم قومي بدل فاقد أو تالف (بنفس البيانات)",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن أسعار خدمات الأحوال المدنية في البريد، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.vetogate.com/5607423",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي أو رقمها"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد واطلب الخدمة",
    "استلم البطاقة من المكتب أو بمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5607423"
    }
   ]
  },
  {
   "type": "تجديد بطاقة الرقم القومي",
   "channel": "office",
   "where": "أي مكتب بريد مصري",
   "warning": "",
   "sourceNote": "مصاريف التوصيل البريدي حوالي 10 جنيهات تُضاف لبعض الخدمات. مدة التسليم غير منشورة رسميًا؛ عمليًا أيام قليلة (مدة مش منشورة).",
   "options": [
    {
     "label": "استلام من مكتب البريد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن تطوير البريد وخدماته، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://gate.ahram.org.eg/News/4958465.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«استلام من مكتب البريد» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    },
    {
     "label": "تسليم بمحل الإقامة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن تطوير البريد وخدماته، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://gate.ahram.org.eg/News/4958465.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«تسليم بمحل الإقامة» على صفحة البريد المصري؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد حسب نوع الخدمة ومكتب البريد."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي المنتهية أو صورتها",
    "استمارة الطلب من مكتب البريد"
   ],
   "steps": [
    "توجه لأقرب مكتب بريد وقدم الطلب",
    "اختر الاستلام من المكتب أو التوصيل لمحل الإقامة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://gate.ahram.org.eg/News/4958465.aspx"
    }
   ]
  }
 ],
 "driving": [
  {
   "type": "استخراج رخصة قيادة خاصة أول مرة",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي (إجمالي تقريبي)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن الأوراق والرسوم، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://gate.ahram.org.eg/News/5849712.aspx"
    },
    {
     "label": "إجمالي متداول 2025",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر إن الإجراءات بتاخد من 10 إلى 14 يوم عمل، ومفيش مدة رسمية منشورة.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6583316"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://gate.ahram.org.eg/News/5849712.aspx"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.elbalad.news/6583316"
    }
   ]
  },
  {
   "type": "تجديد رخصة قيادة خاصة (10 سنوات)",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "عادي (إجمالي تقريبي)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم التجديد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6617654"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6617654"
    }
   ]
  },
  {
   "type": "بدل فاقد أو تالف رخصة قيادة خاصة",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "سارية سنتين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    },
    {
     "label": "سارية 3 سنوات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    },
    {
     "label": "سارية 5 سنوات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6534580"
    }
   ]
  },
  {
   "type": "رخصة قيادة دراجة نارية (بدل فاقد)",
   "channel": "office",
   "where": "",
   "warning": "",
   "sourceNote": "الرسوم الحالية وموعد الاستلام مش متحققين. الأرقام الصحفية القديمة مش تعريفة حالية. راجع شروط القناة الرسمية ووحدة المرور قبل التقديم.",
   "options": [
    {
     "label": "سارية سنتين",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    },
    {
     "label": "سارية 3 سنوات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    },
    {
     "label": "سارية 5 سنوات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن رسوم بدل الفاقد، ومفيش مدة استخراج فيها.",
     "channel": "office",
     "verdictText": "الرسم مش منشور كتعريفة رسمية. الأرقام اللي بتتداول في الأخبار إجماليات تقريبية مش تعريفة، والرسم النهائي بيتحدد في وحدة المرور حسب الحالة.",
     "source": "https://www.elbalad.news/6534580"
    }
   ],
   "docs": [],
   "steps": [],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6534580"
    }
   ]
  }
 ],
 "military-cert": [
  {
   "type": "استخراج شهادة الموقف من التجنيد",
   "channel": "both",
   "where": "موقع وزارة الدفاع mod.gov.eg ثم قسم التجنيد بالمديرية",
   "warning": "",
   "sourceNote": "مدة الإصدار غير منشورة رسميًا؛ الطلب إلكتروني والاستلام حضوري من قسم التجنيد",
   "options": [
    {
     "label": "شهادة ورقية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم والخطوات، ومفيش مدة منشورة.",
     "channel": "both",
     "source": "https://www.elbalad.news/6830584",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«شهادة ورقية» على صفحة شهادة الموقف من التجنيد؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في إدارة السجلات العسكرية."
    },
    {
     "label": "شهادة مصغرة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم والخطوات، ومفيش مدة منشورة.",
     "channel": "both",
     "source": "https://www.elbalad.news/6830584",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«شهادة مصغرة» على صفحة شهادة الموقف من التجنيد؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في إدارة السجلات العسكرية."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "صورة شخصية حديثة",
    "رقم الطلب الإلكتروني عند الاستلام"
   ],
   "steps": [
    "قدم الطلب وادفع إلكترونيًا بموقع وزارة الدفاع",
    "استلم الشهادة من قسم التجنيد بمديرية الأمن التابع لها"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6830584"
    }
   ]
  }
 ],
 "integrated-card": [
  {
   "type": "استخراج كارت الخدمات المتكاملة",
   "channel": "both",
   "where": "موقع وزارة التضامن ثم مركز التأهيل التابع لمحل الإقامة",
   "warning": "",
   "sourceNote": "قبل تيسيرات 2026 كانت التكلفة نحو 350 جنيهًا شاملة كشفًا طبيًا 200 ووظيفيًا 50 وإصدارًا 110 (تصريح رئيس الإدارة المركزية لشؤون ذوي الإعاقة مارس 2025). مدة الإصدار غير منشورة رسميًا",
   "options": [
    {
     "label": "رسوم التقديم",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "وزارة التضامن بتقول البطاقة بتستخرج في خلال 45 إلى 60 يوم من انتهاء الإجراءات بمكتب التأهيل الاجتماعي.",
     "channel": "online",
     "source": "https://www.almasryalyoum.com/news/details/4212892",
     "checkedAt": "2026-11-30",
     "verdictText": "«رسوم التقديم»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في المكتب أو مركز الخدمة."
    },
    {
     "label": "رسوم إصدار وتسليم البطاقة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "وزارة التضامن بتقول البطاقة بتستخرج في خلال 45 إلى 60 يوم من انتهاء الإجراءات بمكتب التأهيل الاجتماعي.",
     "channel": "office",
     "source": "https://www.almasryalyoum.com/news/details/4212892",
     "checkedAt": "2026-11-30",
     "verdictText": "«رسوم إصدار وتسليم البطاقة»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في المكتب أو مركز الخدمة."
    }
   ],
   "docs": [
    "أصل بطاقة الرقم القومي",
    "صورة شخصية حديثة",
    "تقرير طبي معتمد",
    "إيصال سداد 50 جنيهًا"
   ],
   "steps": [
    "سجل إلكترونيًا وارفع المستندات واسدد 50 جنيهًا",
    "اجتز الكشف الطبي والوظيفي ثم استلم البطاقة بإيصال 110 جنيهات"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.almasryalyoum.com/news/details/4212892"
    }
   ]
  }
 ],
 "state-treatment": [
  {
   "type": "استخراج قرار علاج على نفقة الدولة",
   "channel": "office",
   "where": "أقرب مستشفى حكومي أو جامعي، والمتابعة بموقع المجالس الطبية…",
   "warning": "الخدمة لغير المشمولين بالتأمين الصحي ممن يثبت عدم القدرة على تحمل التكاليف",
   "sourceNote": "مدة صدور القرار تختلف حسب الحالة ولا يوجد رقم رسمي منشور",
   "options": [
    {
     "label": "مجانًا",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الأوراق والخطوات، ومفيش مدة إصدار منشورة.",
     "channel": "office",
     "source": "https://gate.ahram.org.eg/News/5643370.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "العلاج على نفقة الدولة من غير رسم على المريض، ومفيش تعريفة منشورة للخدمة دي."
    }
   ],
   "docs": [
    "صورة بطاقة الرقم القومي سارية",
    "تقرير طبي حديث بالتشخيص وخطة العلاج",
    "تقرير اللجنة الثلاثية من المستشفى",
    "الفحوصات والأشعة والتحاليل الداعمة",
    "للأطفال: شهادة الميلاد وعدم القيد الدراسي"
   ],
   "steps": [
    "توجه لمستشفى حكومي أو جامعي للفحص وإعداد تقرير اللجنة الثلاثية",
    "ترفع المستشفى الطلب إلكترونيًا ويصدر القرار وتستلمه من قسم قرارات العلاج"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://gate.ahram.org.eg/News/5643370.aspx"
    }
   ]
  }
 ],
 "car-poa": [
  {
   "type": "تحرير توكيل بيع سيارة",
   "channel": "office",
   "where": "أي مكتب شهر عقاري وتوثيق، من 9 صباحًا حتى 4 عصرًا عدا الجمعة",
   "warning": "حضور البائع بنفسه إلزامي لتحرير التوكيل",
   "sourceNote": "",
   "options": [
    {
     "label": "سعر تقديم الخدمة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم والمواعيد، ومفيش مدة إصدار.",
     "channel": "office",
     "source": "https://gate.ahram.org.eg/News/5262763.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة لسعر تقديم الخدمة على صفحة مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير مش من الجهة، والرسم بيتحدد في مكتب التوثيق."
    },
    {
     "label": "الإجمالي الفعلي المتداول",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم والمواعيد، ومفيش مدة إصدار.",
     "channel": "office",
     "verdictText": "الإجمالي اللي بيتداول بين الناس مش تعريفة منشورة على صفحة جهة، فمش بنعرضه كسعر. الرسم بيتحدد في مكتب الشهر العقاري حسب نوع التوكيل."
    }
   ],
   "docs": [
    "أصل بطاقة الرقم القومي سارية للبائع",
    "رخصة السيارة سارية أو شهادة بيانات حديثة لا تتجاوز شهرًا",
    "اسم المشتري ووظيفته وعنوانه وجنسيته"
   ],
   "steps": [
    "توجه بمفردك لمكتب التوثيق بالمستندات",
    "وقع التوكيل أمام الموظف واستلم نسختك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://gate.ahram.org.eg/News/5262763.aspx"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.dostor.org/5219962"
    }
   ]
  }
 ],
 "ration-card-service": [
  {
   "type": "بدل تالف بطاقة تموين",
   "channel": "both",
   "where": "موقع دعم مصر (tamwin.com.eg) أو مكتب التموين",
   "warning": "",
   "sourceNote": "الرسوم حسب التوجيه الوزاري المنشور نوفمبر 2024 (التالف 20 والفاقد 50)؛ مدة إصدار البطاقة غير منشورة رسميًا. مصادر إضافية: https://digital.gov.eg/categories/terms/إصدار-بدل-تالف-أو-فاقد-لبطاقة-تموين",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات المتاحة عن الرسوم، ومفيش مدة إصدار مقروءة فيها.",
     "channel": "both",
     "source": "https://ahlmasrnews.com/news/services/13353701/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "البطاقة التالفة",
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "قدم الطلب بموقع دعم مصر أو مكتب التموين",
    "سدد الرسوم واستلم البطاقة الجديدة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://ahlmasrnews.com/news/services/13353701/"
    }
   ]
  },
  {
   "type": "بدل فاقد بطاقة تموين",
   "channel": "both",
   "where": "موقع دعم مصر (tamwin.com.eg) أو مكتب التموين",
   "warning": "",
   "sourceNote": "الرسوم حسب التوجيه الوزاري المنشور نوفمبر 2024 (التالف 20 والفاقد 50)؛ مدة إصدار البطاقة غير منشورة رسميًا. مصادر إضافية: https://digital.gov.eg/categories/terms/إصدار-بدل-تالف-أو-فاقد-لبطاقة-تموين",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات المتاحة عن الرسوم، ومفيش مدة إصدار مقروءة فيها.",
     "channel": "both",
     "source": "https://ahlmasrnews.com/news/services/13353701/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي لرب الأسرة"
   ],
   "steps": [
    "قدم الطلب بموقع دعم مصر أو مكتب التموين",
    "سدد الرسوم واستلم البطاقة الجديدة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://ahlmasrnews.com/news/services/13353701/"
    }
   ]
  },
  {
   "type": "فصل اجتماعي أو بطاقة جديدة",
   "channel": "both",
   "where": "موقع دعم مصر (tamwin.com.eg) أو مكتب التموين",
   "warning": "",
   "sourceNote": "الرسوم حسب التوجيه الوزاري المنشور نوفمبر 2024 (التالف 20 والفاقد 50)؛ مدة إصدار البطاقة غير منشورة رسميًا. مصادر إضافية: https://digital.gov.eg/categories/terms/إصدار-بدل-تالف-أو-فاقد-لبطاقة-تموين",
   "options": [
    {
     "label": "عادي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات المتاحة عن الرسوم، ومفيش مدة إصدار مقروءة فيها.",
     "channel": "both",
     "source": "https://www.masrawy.com/news/news_egypt/details/2023/2/17/2371784/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«عادي» على صفحة التموين؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التموين أو أونلاين."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "مستند الحالة الاجتماعية عند الفصل"
   ],
   "steps": [
    "قدم الطلب بموقع دعم مصر أو مكتب التموين",
    "سدد الرسوم واستلم البطاقة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.masrawy.com/news/news_egypt/details/2023/2/17/2371784/"
    }
   ]
  }
 ],
 "water-meter-install": [
  {
   "type": "تركيب عداد مياه منزلي",
   "channel": "office",
   "where": "فرع شركة مياه الشرب والصرف الصحي التابع لمحل إقامتك",
   "warning": "",
   "sourceNote": "لا يوجد سعر موحد منشور رسميًا؛ القيم من تغطية صحفية أكتوبر 2025 وتختلف باختلاف شركة المياه بالمحافظة ونوع العداد، ومدة التركيب مش منشورة (معاينة ثم تركيب خلال أسابيع)",
   "options": [
    {
     "label": "مقايسة عداد منزلي ميكانيكي (شاملة التركيب)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التقديم، ومفيش مدة تركيب منشورة.",
     "channel": "office",
     "source": "https://www.elbalad.news/6730494",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«مقايسة عداد منزلي ميكانيكي (شاملة التركيب)» على صفحة شركة المياه؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في شركة المياه حسب المقايسة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "عقد ملكية أو إيجار المسكن",
    "إيصال مرافق سابق إن وجد",
    "طلب تقديم لشركة المياه"
   ],
   "steps": [
    "قدم طلبك بفرع شركة مياه الشرب التابع لها",
    "بعد المعاينة والمقايسة اسدد القيمة ويتم التركيب"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6730494"
    }
   ]
  },
  {
   "type": "تركيب عداد مياه تجاري",
   "channel": "office",
   "where": "فرع شركة مياه الشرب والصرف الصحي التابع له النشاط",
   "warning": "",
   "sourceNote": "لا يوجد سعر موحد منشور رسميًا؛ القيم من تغطية صحفية أكتوبر 2025 وتختلف باختلاف شركة المياه بالمحافظة ونوع العداد، ومدة التركيب مش منشورة (معاينة ثم تركيب خلال أسابيع)",
   "options": [
    {
     "label": "مقايسة تجاري ميكانيكي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التقديم، ومفيش مدة تركيب منشورة.",
     "channel": "office",
     "source": "https://www.elbalad.news/6730494",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«مقايسة تجاري ميكانيكي» على صفحة شركة المياه؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في شركة المياه حسب المقايسة."
    },
    {
     "label": "مقايسة تجاري بعداد إلكتروني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التقديم، ومفيش مدة تركيب منشورة.",
     "channel": "office",
     "source": "https://www.elbalad.news/6730494",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«مقايسة تجاري بعداد إلكتروني» على صفحة شركة المياه؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في شركة المياه حسب المقايسة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "ترخيص النشاط التجاري",
    "عقد المكان"
   ],
   "steps": [
    "قدم طلبك بفرع شركة المياه التابع لها",
    "بعد المعاينة اسدد المقايسة ويتم التركيب"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elbalad.news/6730494"
    }
   ]
  }
 ],
 "vehicle-ownership-transfer": [
  {
   "type": "نقل ملكية سيارة بإدارة المرور",
   "channel": "office",
   "where": "إدارة المرور التابع لها المشتري",
   "warning": "سوّ المخالفات المرورية قبل النقل حتى لا يتعطل الطلب",
   "sourceNote": "بعد تخفيضات 30-9-2026 أصبح رسم التنمية السنوي: 350 جنيهًا حتى 1330 سي سي، و750 حتى 1630، و3000 حتى 2030، و2.5% من القيمة أعلى من ذلك بحد أدنى 2000 جنيه (https://www.egyin.com/article/150600/)",
   "options": [
    {
     "label": "أقل من 1300 سي سي (رسوم سنوية)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن الأوراق والرسوم، ومفيش مدة نقل ملكية منشورة.",
     "channel": "office",
     "source": "https://sayaratelyoum.com/نقل-ملكية-السيارة-في-مصر-2025/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أقل من 1300 سي سي (رسوم سنوية)» على صفحة نقل ملكية مركبة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "من 1300 إلى 1600 سي سي (رسوم سنوية)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن الأوراق والرسوم، ومفيش مدة نقل ملكية منشورة.",
     "channel": "office",
     "source": "https://sayaratelyoum.com/نقل-ملكية-السيارة-في-مصر-2025/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من 1300 إلى 1600 سي سي (رسوم سنوية)» على صفحة نقل ملكية مركبة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "أعلى من 2000 سي سي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن الأوراق والرسوم، ومفيش مدة نقل ملكية منشورة.",
     "channel": "office",
     "source": "https://sayaratelyoum.com/نقل-ملكية-السيارة-في-مصر-2025/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أعلى من 2000 سي سي» على صفحة نقل ملكية مركبة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    }
   ],
   "docs": [
    "عقد البيع أو التوكيل الموثق بالشهر العقاري",
    "رخصة السيارة الأصلية سارية",
    "بطاقتا الرقم القومي للبائع والمشتري",
    "إيصالات سداد الرسوم والفحص الفني إن طلب"
   ],
   "steps": [
    "وثق عقد البيع أو التوكيل بالشهر العقاري",
    "قدم طلب النقل بإدارة المرور وسدد الرسوم واستلم الرخصة الجديدة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://sayaratelyoum.com/نقل-ملكية-السيارة-في-مصر-2025/"
    }
   ]
  }
 ],
 "vehicle-first-license": [
  {
   "type": "ترخيص سيارة ملاكي جديدة (حسب السعة اللترية، سنويًا)",
   "channel": "office",
   "where": "وحدة المرور التابعة لمحل إقامتك",
   "warning": "الحسبة الرسمية النهائية معلنة على اللوحة الإرشادية داخل وحدة المرور بعد تخفيضات…",
   "sourceNote": "الجدول السابق (225/255/290 جنيهًا حتى 1600 سي سي) كان ساريًا قبل قرارات 30-9-2026 وقد يختلف الرقم الفعلي بالوحدة",
   "options": [
    {
     "label": "حتى 1330 سي سي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن أسعار الترخيص، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.egyin.com/article/150600/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«حتى 1330 سي سي» على صفحة ترخيص سيارة أول مرة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "من 1330 حتى 1630 سي سي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن أسعار الترخيص، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.egyin.com/article/150600/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من 1330 حتى 1630 سي سي» على صفحة ترخيص سيارة أول مرة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "من 1630 حتى 2030 سي سي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن أسعار الترخيص، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.egyin.com/article/150600/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من 1630 حتى 2030 سي سي» على صفحة ترخيص سيارة أول مرة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "أعلى من 2030 سي سي",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن أسعار الترخيص، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.egyin.com/article/150600/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أعلى من 2030 سي سي» على صفحة ترخيص سيارة أول مرة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    },
    {
     "label": "سيارة كهربائية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن أسعار الترخيص، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.egyin.com/article/150600/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«سيارة كهربائية» على صفحة ترخيص سيارة أول مرة؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور حسب سعة المحرك."
    }
   ],
   "docs": [
    "فاتورة شراء السيارة",
    "الإفراج الجمركي للسيارة المستوردة",
    "بطاقة الرقم القومي سارية",
    "وثيقة التأمين الإجباري"
   ],
   "steps": [
    "قدم أوراق السيارة بوحدة المرور واعرضها للفحص",
    "سدد الضريبة والرسوم واستلم اللوحات والرخصة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.egyin.com/article/150600/"
    }
   ]
  }
 ],
 "practice-license": [
  {
   "type": "ترخيص مزاولة حرفة (وزارة العمل)",
   "channel": "office",
   "where": "مديرية القوى العاملة التابع لها محل إقامتك",
   "warning": "",
   "sourceNote": "القيمة الفعلية للترخيص تختلف بقرار الوزير لكل حرفة؛ الحد الأقصى القانوني 500 جنيه. المدة غير منشورة رسميًا",
   "options": [
    {
     "label": "رسم الترخيص بحد أقصى قانوني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم والخطوات، ومفيش مدة إصدار منشورة.",
     "channel": "office",
     "source": "https://www.klyoum.com/egypt-news/ar/40-500-",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«رسم الترخيص بحد أقصى قانوني» على صفحة ترخيص مزاولة مهنة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في المديرية."
    },
    {
     "label": "ترخيص مزاولة الحرفة المتداول",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم والخطوات، ومفيش مدة إصدار منشورة.",
     "channel": "office",
     "source": "https://almalnews.com/2116519/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«ترخيص مزاولة الحرفة المتداول» على صفحة ترخيص مزاولة مهنة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في المديرية."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "شهادة قياس مستوى المهارة",
    "صور شخصية",
    "الموقف من التجنيد للذكور"
   ],
   "steps": [
    "استخرج شهادة قياس المهارة من مديرية القوى العاملة",
    "قدم طلب الترخيص وسدد الرسم واستلم الترخيص"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.klyoum.com/egypt-news/ar/40-500-"
    },
    {
     "label": "مصدر 2",
     "url": "https://almalnews.com/2116519/"
    }
   ]
  },
  {
   "type": "شهادة قياس مستوى المهارة (متطلب سابق)",
   "channel": "office",
   "where": "مديرية القوى العاملة التابع لها محل إقامتك",
   "warning": "",
   "sourceNote": "القيمة الفعلية للترخيص تختلف بقرار الوزير لكل حرفة؛ الحد الأقصى القانوني 500 جنيه. المدة غير منشورة رسميًا",
   "options": [
    {
     "label": "حوالة بريدية + رسوم مديرية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن الرسوم والخطوات، ومفيش مدة إصدار منشورة.",
     "channel": "office",
     "source": "https://www.banker.news/99080",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«حوالة بريدية + رسوم مديرية» على صفحة ترخيص مزاولة مهنة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في المديرية."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "صور شخصية"
   ],
   "steps": [
    "قدم طلب القياس بمديرية العمل واسدد الحوالة",
    "اجتز الاختبار واستلم الشهادة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.banker.news/99080"
    }
   ]
  }
 ],
 "notary-appointment-booking": [
  {
   "type": "حجز موعد مسبق بمكتب توثيق",
   "channel": "online",
   "where": "تطبيق «أرغب في عمل توكيل» أو digital.gov.eg",
   "warning": "",
   "sourceNote": "الحجز مجاني؛ رسوم معاملة التوثيق نفسها تختلف حسب نوعها وتدفع بالمكتب. مصدر إضافي: https://www.banker.news/163306",
   "options": [
    {
     "label": "مجانًا",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة مصر الرقمية فيها وصف الخدمة وشروطها، ومفيش مدة ولا رسم منشور.",
     "channel": "online",
     "source": "https://digital.gov.eg/categories/terms/حجز-ميعاد-توثيق",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "لا مستندات للحجز الإلكتروني",
    "مستندات المعاملة نفسها تقدم بمكتب التوثيق"
   ],
   "steps": [
    "احجز من تطبيق «أرغب في عمل توكيل» أو بوابة مصر الرقمية واختر المكتب والموعد",
    "توجه للمكتب في الموعد بمستندات معاملتك"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://digital.gov.eg/categories/terms/حجز-ميعاد-توثيق"
    }
   ]
  }
 ],
 "case-inquiries-lawyer": [
  {
   "type": "الاستعلام الإلكتروني عن الدعاوى (4 خدمات)",
   "channel": "online",
   "where": "moj.gov.eg — خدمات: رول الجلسات، موقف دعوى، رول دعوى، وجود…",
   "warning": "",
   "sourceNote": "خدمات مجانية من وزارة العدل متاحة للمحامين وأصحاب الدعاوى، بتاريخ التغطية مارس 2023 وما زالت الروابط معلنة",
   "options": [
    {
     "label": "مجانًا",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "المقال عن الخدمات الإلكترونية الأربعة، ومفيش مدة استعلام فيه.",
     "channel": "online",
     "source": "https://egyls.com/4-خدمات-إلكترونية-للاستعلام-عن-رول-الجل/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة للاستعلام عن الرول على صفحة الجهة، والصفر اللي كان هنا مش منشور على صفحة رسمية."
    }
   ],
   "docs": [
    "لا مستندات؛ بيانات الدعوى فقط: درجة التقاضي والمحكمة والنوع…"
   ],
   "steps": [
    "ادخل موقع وزارة العدل moj.gov.eg واختر خدمة الاستعلام",
    "أدخل بيانات الدعوى لتظهر النتيجة فورًا"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://egyls.com/4-خدمات-إلكترونية-للاستعلام-عن-رول-الجل/"
    }
   ]
  }
 ],
 "poison-centers": [
  {
   "type": "طوارئ التسمم والإسعاف",
   "channel": "both",
   "where": "مراكز السموم بمستشفيات وزارة الصحة والمستشفيات الجامعية بال…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "إسعاف هيئة الإسعاف المصرية - اتصل 123",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن أرقام الطوارئ، ومفيش مدة إصدار فيها.",
     "channel": "both",
     "source": "https://www.elwatannews.com/news/details/7610436",
     "checkedAt": "2026-11-30",
     "verdictText": "«إسعاف هيئة الإسعاف المصرية - اتصل 123»: أرقام الطوارئ والخط الساخن مجانية، ومفيش صفحة جهة بتنشر تعريفة ليهم، فمفيش رقم بنعرضه."
    },
    {
     "label": "الخط الساخن لطوارئ وزارة الصحة 137",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن أرقام الطوارئ، ومفيش مدة إصدار فيها.",
     "channel": "online",
     "source": "https://www.elwatannews.com/news/details/8264509",
     "checkedAt": "2026-11-30",
     "verdictText": "«الخط الساخن لطوارئ وزارة الصحة 137»: أرقام الطوارئ والخط الساخن مجانية، ومفيش صفحة جهة بتنشر تعريفة ليهم، فمفيش رقم بنعرضه."
    },
    {
     "label": "خط مراكز السموم والتسمم الغذائي 16474",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن أرقام الطوارئ، ومفيش مدة إصدار فيها.",
     "channel": "online",
     "source": "https://www.elwatannews.com/news/details/8264509",
     "checkedAt": "2026-11-30",
     "verdictText": "«خط مراكز السموم والتسمم الغذائي 16474»: أرقام الطوارئ والخط الساخن مجانية، ومفيش صفحة جهة بتنشر تعريفة ليهم، فمفيش رقم بنعرضه."
    },
    {
     "label": "علاج الطوارئ ومراكز السموم بالمستشفيات الحكومية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحات عن أرقام الطوارئ، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://www.elnabaa.net/1049389",
     "checkedAt": "2026-11-30",
     "verdictText": "«علاج الطوارئ ومراكز السموم بالمستشفيات الحكومية»: أرقام الطوارئ والخط الساخن مجانية، ومفيش صفحة جهة بتنشر تعريفة ليهم، فمفيش رقم بنعرضه."
    }
   ],
   "docs": [
    "لا مستندات في الحالات الطارئة",
    "بطاقة الرقم القومي عند توفرها للتسجيل"
   ],
   "steps": [
    "اتصل فورًا بـ123 أو 137 أو 16474 واذكر الحالة والعنوان",
    "أو توجه لأقرب مستشفى حكومي بها مركز سموم"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.elwatannews.com/news/details/7610436"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.elwatannews.com/news/details/8264509"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.elnabaa.net/1049389"
    }
   ]
  }
 ],
 "insurance": [
  {
   "type": "الاستعلام عن الرقم التأميني",
   "channel": "both",
   "where": "موقع الهيئة القومية للتأمين الاجتماعي nosi.gov.eg",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "استعلام أونلاين من موقع الهيئة",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة التأمينات والخبر عن الخطوات، ومفيش مدة إصدار فيهم.",
     "channel": "online",
     "source": "https://www.nosi.gov.eg/ar/Services/Pages/Querying/GetInsuredDetails.aspx",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "الخط الساخن 16217",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة التأمينات والخبر عن الخطوات، ومفيش مدة إصدار فيهم.",
     "channel": "online",
     "source": "https://www.nosi.gov.eg/ar/Services/Pages/Info/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D8%B1%D9%82%D9%85-%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D9%89.aspx",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "الرقم القومي",
    "اسم الأم الأول بالعربي (للاستعلام أونلاين)"
   ],
   "steps": [
    "ادخل موقع الهيئة القومية للتأمين الاجتماعي واختر الاستعلام",
    "أدخل الرقم القومي واسم الأم واضغط إرسال لتظهر البيانات فورًا"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.nosi.gov.eg/ar/Services/Pages/Querying/GetInsuredDetails.aspx"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.nosi.gov.eg/ar/Services/Pages/Info/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D8%B1%D9%82%D9%85-%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D9%89.aspx"
    }
   ]
  },
  {
   "type": "تسجيل رقم تأميني لأول مرة",
   "channel": "office",
   "where": "مكاتب التأمينات الاجتماعية بالمحافظات",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من أقرب مكتب تأمينات",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة التأمينات والخبر عن الخطوات، ومفيش مدة إصدار فيهم.",
     "channel": "office",
     "source": "https://www.nosi.gov.eg/ar/Services/Pages/Info/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D8%B1%D9%82%D9%85-%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D9%89.aspx",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من أقرب مكتب تأمينات» على صفحة الهيئة القومية للتأمين الاجتماعي؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التأمينات."
    }
   ],
   "docs": [
    "أصل شهادة الميلاد المميكنة للاطلاع",
    "صورة ضوئية من شهادة الميلاد للتسجيل"
   ],
   "steps": [
    "تقدم لأقرب مكتب تأمينات بأصل شهادة الميلاد وصورتها",
    "الموظف يستعلم بالقاعدة ويسجل رقمك التأميني ويبلغك به"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.nosi.gov.eg/ar/Services/Pages/Info/%D8%AA%D8%B3%D8%AC%D9%8A%D9%84-%D8%B1%D9%82%D9%85-%D8%AA%D8%A3%D9%85%D9%8A%D9%86%D9%89.aspx"
    }
   ]
  },
  {
   "type": "برنت التأمينات (بيان مدد الاشتراك)",
   "channel": "both",
   "where": "موقع الهيئة أو مكتب التأمينات التابع لمحل الإقامة",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "أونلاين من موقع الهيئة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة التأمينات والخبر عن الخطوات، ومفيش مدة إصدار فيهم.",
     "channel": "online",
     "source": "https://www.egypttelegraph.com/article/211467/",
     "checkedAt": "2026-11-30",
     "verdictText": "صفحة الهيئة مش بتنشر رسم للاستعلام أونلاين، والصفر اللي كان هنا جاي من تقرير مش من الجهة."
    },
    {
     "label": "نسخة ورقية مختومة من المكتب",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "صفحة التأمينات والخبر عن الخطوات، ومفيش مدة إصدار فيهم.",
     "channel": "office",
     "source": "https://www.egypttelegraph.com/article/211467/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«نسخة ورقية مختومة من المكتب» على صفحة الهيئة القومية للتأمين الاجتماعي؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مكتب التأمينات."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي وصورة منها",
    "نسخة من نتيجة الاستعلام الإلكتروني تسرّع الإجراء"
   ],
   "steps": [
    "استخرج البرنت أونلاين مجانًا من موقع الهيئة",
    "للختم الرسمي توجه لمكتب التأمينات وادفع 10 جنيهات"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.egypttelegraph.com/article/211467/"
    }
   ]
  }
 ],
 "marriage-doc": [
  {
   "type": "استخراج قسيمة زواج مميكنة (أول مرة أو إعادة)",
   "channel": "both",
   "where": "مكاتب السجل المدني، موقع وزارة الداخلية، أو الماكينات الذكية",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من مكتب السجل المدني",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتقول إن مدة التسليم بتختلف، وبتذكر إن بعض الخدمات بتوصل لـ 7 أيام عمل، ومفيش مدة محددة للقسم ده.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من مكتب السجل المدني» على صفحة مستخرج وثيقة الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "أونلاين مع توصيل للمنزل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتقول إن مدة التسليم بتختلف، وبتذكر إن بعض الخدمات بتوصل لـ 7 أيام عمل، ومفيش مدة محددة للقسم ده.",
     "channel": "online",
     "source": "https://www.egypttelegraph.com/article/284981/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين مع توصيل للمنزل» على صفحة مستخرج وثيقة الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    },
    {
     "label": "ماكينات السجل المدني الذكية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتقول إن مدة التسليم بتختلف، وبتذكر إن بعض الخدمات بتوصل لـ 7 أيام عمل، ومفيش مدة محددة للقسم ده.",
     "channel": "office",
     "source": "https://www.egypttelegraph.com/article/284981/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«ماكينات السجل المدني الذكية» على صفحة مستخرج وثيقة الزواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي لأحد الزوجين",
    "رقم الوثيقة وتاريخها إن وُجدت"
   ],
   "steps": [
    "قدم الطلب بالمكتب أو أونلاين وأدخل بيانات الوثيقة",
    "سدد الرسوم واستلم القسيمة أو اختر التوصيل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.egypttelegraph.com/article/284981/"
    }
   ]
  }
 ],
 "address-change": [
  {
   "type": "تغيير محل الإقامة وإصدار بطاقة جديدة",
   "channel": "office",
   "where": "مكاتب الأحوال المدنية أو المراكز النموذجية بالمولات",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "استمارة عادية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة تعديل منشورة.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«استمارة عادية» على صفحة تغيير محل الإقامة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني حسب نوع الاستمارة."
    },
    {
     "label": "استمارة مستعجلة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة تعديل منشورة.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«استمارة مستعجلة» على صفحة تغيير محل الإقامة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني حسب نوع الاستمارة."
    },
    {
     "label": "استمارة خاصة (VIP بالمولات والمراكز النموذجية)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة تعديل منشورة.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«استمارة خاصة (VIP بالمولات والمراكز النموذجية)» على صفحة تغيير محل الإقامة في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في السجل المدني حسب نوع الاستمارة."
    }
   ],
   "docs": [
    "استمارة بطاقة الرقم القومي بالفئة المختارة",
    "البطاقة الحالية",
    "عقد إيجار أو تمليك موثق بالعنوان الجديد",
    "إيصال كهرباء أو مياه أو غاز حديث (بديل لإثبات العنوان)"
   ],
   "steps": [
    "اشتر الاستمارة واملأها بالعنوان الجديد وأرفق إثبات السكن",
    "سلم الطلب وسدد الرسوم واستلم البطاقة حسب الفئة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    }
   ]
  }
 ],
 "tax-card": [
  {
   "type": "تسجيل ممول واستخراج بطاقة ضريبية",
   "channel": "both",
   "where": "بوابة مصلحة الضرائب المصرية eta.gov.eg أو مأمورية الضرائب ا…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "تسجيل إلكتروني أو من المأمورية",
     "feeEgp": 0,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دليل المصلحة بيقول التسجيل المبسط خلال 5 أيام والتسجيل المعتمد خلال 10 أيام عمل من الطلب المستوفي.",
     "channel": "both",
     "source": "https://portal.eta.gov.eg/sites/default/files/2025-08/guide.of_.the_.egyptian.tax_.authority.services.second%20edition.pdf",
     "checkedAt": "2026-12-07",
     "verdictText": "دليل خدمات مصلحة الضرائب (الطبعة التانية) بيقول في بند التسجيل: رسوم الخدمة لا توجد رسوم."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "مستندات التأسيس أو ما يثبت النشاط",
    "ما يثبت مقر النشاط (عقد أو إيصال مرافق)",
    "السجل التجاري إن وجد (حسب الحالة)"
   ],
   "steps": [
    "سجل على بوابة مصلحة الضرائب وأرفق المستندات",
    "استلم البطاقة خلال 5 أيام عمل من اكتمال الطلب"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://almaal.org/the-method-of-extracting-the-tax-card"
    }
   ]
  }
 ],
 "gafi-company": [
  {
   "type": "تأسيس شركة (بنود الرسوم الحكومية الرئيسية)",
   "channel": "both",
   "where": "مركز خدمات المستثمرين بالهيئة العامة للاستثمار أو بوابتها p…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "شهادة عدم الالتباس (اسم الشركة)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التأسيس، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://legalin.law/%d8%aa%d9%83%d9%84%d9%81%d8%a9-%d8%aa%d8%a3%d8%b3%d9%8a%d8%b3-%d8%b4%d8%b1%d9%83%d8%a9-%d9%81%d9%8a-%d9%85%d8%b5%d8%b1-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "«شهادة عدم الالتباس (اسم الشركة)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد حسب بند التأسيس ورأس المال."
    },
    {
     "label": "القيد في السجل التجاري",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التأسيس، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://legalin.law/%d8%aa%d9%83%d9%84%d9%81%d8%a9-%d8%aa%d8%a3%d8%b3%d9%8a%d8%b3-%d8%b4%d8%b1%d9%83%d8%a9-%d9%81%d9%8a-%d9%85%d8%b5%d8%b1-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "«القيد في السجل التجاري»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد حسب بند التأسيس ورأس المال."
    },
    {
     "label": "تصديق نقابة المحامين على العقد",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التأسيس، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://legalin.law/%d8%aa%d9%83%d9%84%d9%81%d8%a9-%d8%aa%d8%a3%d8%b3%d9%8a%d8%b3-%d8%b4%d8%b1%d9%83%d8%a9-%d9%81%d9%8a-%d9%85%d8%b5%d8%b1-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش رقم ثابت منشور للبند ده؛ دليل مركز خدمات المستثمرين بيقول النسبة من رأس المال، مش المبلغ، فمش بنحولها لرقم."
    },
    {
     "label": "رسم إيداع قانون الشركات (مساهمة وتوصية بالأسهم)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة عن تكلفة التأسيس، ومفيش مدة إصدار فيها.",
     "channel": "office",
     "source": "https://legalin.law/%d8%aa%d9%83%d9%84%d9%81%d8%a9-%d8%aa%d8%a3%d8%b3%d9%8a%d8%b3-%d8%b4%d8%b1%d9%83%d8%a9-%d9%81%d9%8a-%d9%85%d8%b5%d8%b1-2026/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش رقم منشور للبند ده في دليل مركز خدمات المستثمرين؛ الرسم بيتحدد حسب بند التأسيس ورأس المال."
    }
   ],
   "docs": [
    "بطاقات الرقم القومي أو جوازات المؤسسين",
    "توكيلات المؤسسين (عند الإنابة)",
    "شهادة بنكية بإيداع رأس المال بالنسبة المقررة",
    "شهادة عدم الالتباس بالاسم التجاري",
    "سند حيازة مقر الشركة"
   ],
   "steps": [
    "استخرج شهادة عدم الالتباس وجهز المستندات",
    "قدم الملف بمركز خدمات المستثمرين أو أونلاين وسدد الرسوم"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://legalin.law/%d8%aa%d9%83%d9%84%d9%81%d8%a9-%d8%aa%d8%a3%d8%b3%d9%8a%d8%b3-%d8%b4%d8%b1%d9%83%d8%a9-%d9%81%d9%8a-%d9%85%d8%b5%d8%b1-2026/"
    }
   ]
  }
 ],
 "real-estate-tax": [
  {
   "type": "الاستعلام عن الضريبة المستحقة",
   "channel": "both",
   "where": "موقع rta.gov.eg أو تطبيق الضرائب العقارية المصرية",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "استعلام أونلاين من موقع المصلحة أو التطبيق",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن خطوات الاستعلام، ومفيش مدة منشورة.",
     "channel": "online",
     "source": "https://www.masrtimes.com/773707",
     "checkedAt": "2026-11-30",
     "verdictText": "«استعلام أونلاين من موقع المصلحة أو التطبيق»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في المأمورية."
    }
   ],
   "docs": [
    "الرقم القومي للمكلف بالضريبة",
    "رقم العقار وبياناته"
   ],
   "steps": [
    "ادخل موقع مصلحة الضرائب العقارية أو التطبيق واختر الاستعلام",
    "أدخل الرقم القومي وبيانات العقار واطلع على المستحق"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.masrtimes.com/773707"
    }
   ]
  },
  {
   "type": "سداد الضريبة المستحقة",
   "channel": "both",
   "where": "موقع وتطبيق المصلحة أو مأمورية الضرائب العقارية المختصة",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "سداد إلكتروني أو بالمأمورية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن خطوات الاستعلام، ومفيش مدة منشورة.",
     "channel": "both",
     "source": "https://www.masrtimes.com/773707",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة منشورة للسداد نفسه؛ المصلحة بتنشر شرائح الضريبة بس، والرسم بيتحدد في المأمورية."
    }
   ],
   "docs": [
    "بيان الاستعلام أو إخطار الضريبة",
    "بطاقة الرقم القومي"
   ],
   "steps": [
    "استعلم عن المستحق أولًا",
    "اسدد إلكترونيًا بالتطبيق/الموقع أو في المأمورية"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.masrtimes.com/773707"
    }
   ]
  }
 ],
 "marriage-health-cert": [
  {
   "type": "الفحص الطبي وإصدار الشهادة",
   "channel": "both",
   "where": "أكثر من 300 مركز ووحدة صحية بالجمهورية؛ الحجز عبر 100millio…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "فحص شامل بمراكز المبادرة (للفرد)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم والمراكز، ومفيش مدة إصدار منشورة.",
     "channel": "office",
     "source": "https://www.egypttelegraph.com/article/236998/",
     "checkedAt": "2026-11-30",
     "verdictText": "«فحص شامل بمراكز المبادرة (للفرد)»: الرقم المنشور للخدمة دي مش تعريفة رسمية مؤرخة، فمش بنعرضه هنا كسعر؛ التعريفة المنشورة ظاهرة في صف التعريفة، والرسم بيتحدد في مركز الفحص."
    }
   ],
   "docs": [
    "أصل بطاقة الرقم القومي وصورة منها",
    "صورة بطاقة الرقم القومي للطرف الآخر",
    "صورة شخصية 4×6",
    "جواز السفر أو وثيقة اللجوء (لغير المصريين)"
   ],
   "steps": [
    "احجز أقرب مركز من موقع 100 مليون صحة أو اتصل 15335",
    "أجرِ التحاليل بالمركز واستلم الشهادة بعد النتائج"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.egypttelegraph.com/article/236998/"
    }
   ]
  }
 ],
 "cairo-giza-civil-malls": [
  {
   "type": "استخراج وثائق الأحوال المدنية من المولات",
   "channel": "office",
   "where": "مولات القاهرة والجيزة: سيتي ستارز، كارفور المعادي، مكسيم مو…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "بطاقة رقم قومي - استمارة خاصة (VIP)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«بطاقة رقم قومي - استمارة خاصة (VIP)» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مركز الخدمة نفسه."
    },
    {
     "label": "وثائق مميكنة (ميلاد/زواج/طلاق/قيد)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن استخراج وثائق الأحوال المدنية المميكنة، ومفيش مدة ولا رسم منشور.",
     "channel": "office",
     "source": "https://www.vetogate.com/5756380",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«وثائق مميكنة (ميلاد/زواج/طلاق/قيد) فورية» على صفحة مركز خدمات مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في مركز الخدمة نفسه."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي أو أرقام القيد الفردي",
    "سحب نموذج الطلب داخل المركز"
   ],
   "steps": [
    "توجه للمركز داخل المول واسحب نموذج الخدمة",
    "قدم البيانات وسدد الرسوم واستلم الوثيقة من المركز"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.vetogate.com/5756380"
    }
   ]
  }
 ],
 "vehicle-license-lost": [
  {
   "type": "استخراج بدل فاقد أو تالف لرخصة التسيير",
   "channel": "both",
   "where": "وحدة المرور التابع لها ترخيص السيارة",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من وحدة المرور (الشباك الواحد)",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من وحدة المرور (الشباك الواحد)» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "الرخصة التالفة أو إقرار بالفقد",
    "محضر فقد من الشرطة (عند فقد اللوحات المعدنية)"
   ],
   "steps": [
    "قدم الطلب على النموذج المخصص بوحدة المرور المختصة",
    "سدد الرسوم إلكترونيًا (لا يُقبل الكاش) واستلم الرخصة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    }
   ]
  }
 ],
 "vehicle-data-certificate": [
  {
   "type": "استخراج شهادة بيانات المركبة",
   "channel": "both",
   "where": "وحدة المرور المختصة أو بوابة مرور مصر",
   "warning": "",
   "sourceNote": "الرسم 260 جنيه منقول من تقرير contactcars بتاريخ 24 أكتوبر 2026، مش من صفحة رسمية. الرقم القديم 26 اتساب.",
   "options": [
    {
     "label": "من وحدة المرور",
     "feeEgp": 260,
     "feeState": "reported",
     "feeRangeEgp": null,
     "sourceDate": "2026-10-24",
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة استخراج فيه.",
     "channel": "office",
     "source": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "أونلاين من بوابة مرور مصر مع توصيل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الرسوم، ومفيش مدة منشورة.",
     "channel": "online",
     "source": "https://akhbarelyom.com/news/newdetails/4691634/1/",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين من بوابة مرور مصر مع توصيل» على بوابة مرور مصر؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في وحدة المرور."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي لمالك السيارة",
    "رخصة السيارة السارية",
    "طلب يوضح الجهة المستفيدة من الشهادة"
   ],
   "steps": [
    "اطلب نموذج شهادة البيانات بالوحدة أو قدم أونلاين",
    "سدد الرسوم واستلم الشهادة أو اختر التوصيل بالبريد"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.contactcars.com/ar/media/articles/1808ab5f7071-%D8%A7%D9%84%D8%B1%D8%B3%D9%88%D9%85-%D8%A7%D9%84%D8%AC%D8%AF%D9%8A%D8%AF%D8%A9-%D9%84%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D9%88%D8%AA%D8%AC%D8%AF%D9%8A%D8%AF-%D8%B1%D8%AE%D8%B5-%D8%A7%D9%84%D9%82%D9%8A%D8%A7%D8%AF%D8%A9-%D9%88%D8%A7%D9%84%D8%B3%D9%8A%D8%A7%D8%B1%D8%A7%D8%AA-%D8%A8%D8%A7%D9%84%D9%85%D8%B1%D9%88%D8%B1-"
    },
    {
     "label": "مصدر 2",
     "url": "https://akhbarelyom.com/news/newdetails/4691634/1/"
    }
   ]
  }
 ],
 "work-stub-profession-change": [
  {
   "type": "تغيير المهنة المسجلة في شهادة القيد",
   "channel": "both",
   "where": "مكاتب التشغيل التابعة لمديريات العمل بالمحافظات؛ طلب إلكترو…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من مكتب التشغيل التابع لمديرية العمل",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الخبر عن الخطوات، ومفيش مدة منشورة.",
     "channel": "office",
     "source": "https://almalnews.com/2147082/",
     "checkedAt": "2026-11-30",
     "verdictText": "صفحة تغيير المهنة مش بتنشر رسم، والصفر اللي كان هنا جاي من تقرير مش من الجهة؛ الرسم بيتحدد في مكتب العمل."
    }
   ],
   "docs": [
    "شهادة القيد (كعب العمل) الأصلية",
    "بطاقة الرقم القومي",
    "المؤهل الدراسي أو مستند المهنة الجديدة (حسب الحالة)"
   ],
   "steps": [
    "توجه لمكتب التشغيل وقدم طلب تغيير المهنة بالمستندات",
    "تُعدل بيانات القيد وتصدر شهادة جديدة وتُلغى القديمة"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://almalnews.com/2147082/"
    }
   ]
  }
 ],
 "marriage-doc-copy": [
  {
   "type": "صورة رسمية من وثيقة الزواج",
   "channel": "both",
   "where": "قلم الحفظ المختص بوثائق المأذونيات أو عبر البوابة الإلكترون…",
   "warning": "",
   "sourceNote": "",
   "options": [
    {
     "label": "من قلم الحفظ/الجهة المختصة",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دستور بيقول نفس اليوم أو أيام قليلة حسب الضغط، ومفيش مدة رسمية منشورة.",
     "channel": "office",
     "source": "https://www.dostor.org/5049661",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«من قلم الحفظ/الجهة المختصة» على صفحة مستخرج صورة وثيقة زواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في قلم الحفظ أو مركز الخدمة."
    },
    {
     "label": "أونلاين عبر البوابة الحكومية",
     "feeEgp": null,
     "feeState": "not_published",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "دستور بيقول نفس اليوم أو أيام قليلة حسب الضغط، ومفيش مدة رسمية منشورة.",
     "channel": "online",
     "source": "https://www.dostor.org/5049661",
     "checkedAt": "2026-11-30",
     "verdictText": "مفيش تعريفة رسمية منشورة لـ«أونلاين عبر البوابة الحكومية» على صفحة مستخرج صورة وثيقة زواج في مصر الرقمية؛ الرقم اللي كان هنا جاي من تقرير منشور مش من الجهة، والرسم بيتحدد في قلم الحفظ أو مركز الخدمة."
    }
   ],
   "docs": [
    "بطاقة الرقم القومي",
    "بيانات الوثيقة (رقمها وتاريخ الزواج)",
    "توكيل خاص من أحد الزوجين (عند الإنابة)"
   ],
   "steps": [
    "قدم طلب الصورة الرسمية ببيانات الوثيقة وسدد الرسوم",
    "استلم الصورة في نفس اليوم أو خلال أيام حسب ضغط العمل"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.dostor.org/5049661"
    }
   ]
  }
 ],
 "passport-renew": [
  {
   "type": "تجديد",
   "channel": "office",
   "where": "مكتب الجوازات التابع لمحل الإقامة في البطاقة، أو مجمع التحر…",
   "warning": "أرقام الصحافة الإجمالية (1110 عادي / 1300 مستعجل / 1600 فوري، وتقرير 1000/1850)…",
   "sourceNote": "الأرقام الرسمية من صفحة وزارة الداخلية للتجديد: 705 أساسي و+100 يوم العمل التالي و+500 نفس اليوم. أرقام صحفية مختلفة (1110/1300/1600) اتساب. إجمالي ما يُدفع فعليا على الشباك مش منشور رسميا تقارير ناس في جروبات (مش رسمية): 1150 إلى 1370 للعادي (حوالي 9 أشخاص) بمصاريف زيادة، والرسمي 705.",
   "options": [
    {
     "label": "عادي",
     "feeEgp": 705,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "",
     "durationState": "unconfirmed",
     "durationNote": "الصفحة بتذكر تسليم نفس اليوم للمميز واليوم التالي للعاجل، ومفيش مدة للعادي.",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "عاجل (يوم العمل التالي)",
     "feeEgp": 805,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "1 يوم عمل",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    },
    {
     "label": "مميز (نفس اليوم)",
     "feeEgp": 1205,
     "feeState": "official",
     "feeRangeEgp": null,
     "duration": "نفس اليوم",
     "durationState": "official",
     "channel": "office",
     "source": "https://www.moi.gov.eg/passports/home/getpassport",
     "checkedAt": "2026-11-30"
    }
   ],
   "docs": [
    "بطاقة الرقم القومي سارية",
    "الجواز القديم",
    "صور ملونة خلفية بيضاء 4×6",
    "موقف التجنيد (ذكور)",
    "وثيقة تأمين سفر سارية بمدة الجواز"
   ],
   "steps": [
    "خد نموذج 29 مجانا من الجوازات واملا الصفحة الأولى",
    "قدم الأوراق وادفع الرسم واستلم الإيصال وموعد الاستلام"
   ],
   "sources": [
    {
     "label": "مصدر 1",
     "url": "https://www.moi.gov.eg/passports/home/getpassport"
    },
    {
     "label": "مصدر 2",
     "url": "https://www.almasryalyoum.com/news/details/4394556"
    },
    {
     "label": "مصدر 3",
     "url": "https://www.cairo.gov.eg/ar/news/2025/f036585210d84edbbb06e0acaff98d6c"
    },
    {
     "label": "مصدر 4",
     "url": "https://www.banker.news/162733"
    }
   ]
  }
 ]
}
