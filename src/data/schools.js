import { STEM_2026_GUIDE } from './stemAdmissions.js'
export const SCHOOLS_META = {
  source: 'بوابة وزارة التربية والتعليم (emis.gov.eg) · وحدة مدارس النيل · المدارس المصرية اليابانية · إدارة مدارس STEM · خرائط جوجل',
  legacyVerifiedAt: '2026-11-14', // old guide date, not a check of the official pages
  note: 'مواعيد التقديم والرسوم تُعلن سنوياً عبر المنصات الرسمية لوزارة التربية والتعليم. راجع الموقع الرسمي قبل التقديم.'
}

export const SCHOOL_PORTALS = [
  {
    "name": "التقديم الإلكتروني للمدارس الرسمية ورياض الأطفال",
    "url": "https://emis.gov.eg/"
  },
  {
    "name": "بوابة الخدمات التعليمية — محافظة القاهرة",
    "url": "https://eduserv.cairo.gov.eg/Auth/Register"
  },
  {
    "name": "منصة التقديم للمدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "name": "بوابة مدارس النيل المصرية الدولية",
    "url": "https://nes.moe.gov.eg/"
  },
  {
    "name": "الإدارة العامة لمدارس المتفوقين STEM",
    "url": "https://moe.gov.eg/stem/"
  },
  {
    "name": "بوابة التقدم لمدارس المتفوقين واستمارات الشروط",
    "url": "https://exls.emis.gov.eg/"
  }
]

const SCHOOLS_RAW = [
  {
    "id": "rfq-school-76e2c91d18e685bd",
    "name": "المدرسة المصرية اليابانية بزهراء مدينة نصر (EJS Nasr City)",
    "type": "المدارس اليابانية",
    "area": "القاهرة · مدينة نصر",
    "address": "زهراء مدينة نصر، القاهرة",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0485,
    "lng": 31.3852,
    "url": "https://egyptschools.info/",
    "generalMinistryHotline": "19126"
  },
  {
    "id": "rfq-school-48ea93f69796d1a4",
    "name": "المدرسة المصرية اليابانية بالشيخ زايد (EJS Sheikh Zayed)",
    "type": "المدارس اليابانية",
    "area": "الجيزة · الشيخ زايد",
    "address": "الحي 11، مدينة الشيخ زايد، الجيزة",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0382,
    "lng": 30.9615,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "generalMinistryHotline": "19126",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-c982c296dcc419e3",
    "name": "مدرسة فيوتشرز للغات بمدينة نصر (Futures Language Schools)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "69 شارع أحمد الزمر، المنطقة الثامنة، مدينة نصر",
    "phone": "0222874391",
    "fees": "التقدير التجميعي القديم غير مؤكد؛ اطلب مصروفات السنة والصف من المدرسة",
    "lat": 30.0491,
    "lng": 31.3564,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-2a4ee1da250d32ae",
    "name": "مدارس حورس للغات بمدينة نصر (Horus Language School)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "4 شارع عبد الحميد لطفي، امتداد مكرم عبيد، مدينة نصر، القاهرة",
    "phone": "+20222725768",
    "fees": "التقدير التجميعي القديم غير مؤكد؛ اطلب مصروفات السنة والصف من المدرسة",
    "lat": 30.0561,
    "lng": 31.3452,
    "url": "https://horusschools.com/",
    "fieldSources": {
      "address": {
        "url": "https://horusschools.com/",
        "checkedAt": "2026-11-23"
      },
      "phone": {
        "url": "https://horusschools.com/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://horusschools.com/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-f5b9dfb96983759a",
    "name": "مدرسة الألسن الحديثة بمدينة نصر (Alsun Modern School)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "41 شارع المستشار حافظ بدوي، الحي السابع، مدينة نصر",
    "phone": "0222708479",
    "fees": "التقدير التجميعي القديم غير مؤكد؛ اطلب مصروفات السنة والصف من المدرسة",
    "lat": 30.0468,
    "lng": 31.3341,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-d01a62bf4b5519ac",
    "name": "مدرسة WE للتكنولوجيا التطبيقية بمدينة نصر",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "القاهرة · مدينة نصر",
    "address": "75 شارع ابن المهدي، أمام السجلات العسكرية، حي الزهور، مدينة نصر، القاهرة",
    "phone": "111",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0685,
    "lng": 31.3389,
    "url": "https://we-ats.com/school-locations/",
    "fieldSources": {
      "address": {
        "url": "https://we-ats.com/school-locations/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://we-ats.com/school-locations/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-b9fa1eb14ab68731",
    "name": "مدرسة النيل المصرية الدولية — فرع 6 أكتوبر",
    "type": "مدارس النيل",
    "area": "الجيزة · 6 أكتوبر",
    "address": "شارع مجلس الدولة، البلوك الأول، الحي الرابع، 6 أكتوبر",
    "phone": "+201007402675",
    "lat": 29.95619,
    "lng": 30.92769,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-7d692217c9183f40",
    "name": "مدارس النيل المصرية الدولية — فرع الشيخ زايد",
    "type": "مدارس النيل",
    "area": "الجيزة · الشيخ زايد",
    "address": "الشيخ زايد مدخل 2، الحي الثامن، أمام لازوردي مول",
    "phone": "+201026399446",
    "lat": 30.04506,
    "lng": 30.96606,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-c1418700919203c3",
    "name": "مدرسة النيل المصرية الدولية — فرع الشروق",
    "type": "مدارس النيل",
    "area": "القاهرة · الشروق",
    "address": "الشروق 1، الحي الثامن، الحي الثاني",
    "phone": "+201115726764",
    "lat": 30.15481,
    "lng": 31.60181,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-00e22efdb8908517",
    "name": "المدرسة المصرية اليابانية — حدائق أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · حدائق أكتوبر",
    "address": "مساكن دهشور، أمام المركز الطبي، حدائق أكتوبر، الجيزة",
    "phone": "+201155233731",
    "lat": 29.88581,
    "lng": 31.06744,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "name": "المدرسة المصرية اليابانية — الشيخ زايد",
    "type": "المدارس اليابانية",
    "area": "الجيزة · الشيخ زايد",
    "address": "مدينة الشيخ زايد، الجيزة",
    "phone": "+201221342732",
    "lat": 30.04506,
    "lng": 30.96606,
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "name": "المدرسة المصرية اليابانية — زهراء مدينة نصر",
    "type": "المدارس اليابانية",
    "area": "القاهرة · مدينة نصر",
    "address": "الحي العاشر، زهراء مدينة نصر، القاهرة",
    "phone": "+201150946125",
    "lat": 30.04244,
    "lng": 31.39331,
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "id": "rfq-school-bb184151aee93b91",
    "name": "المدرسة المصرية اليابانية — المنطقة الصناعية 6 أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي 11 الشماليات، المنطقة الصناعية، 6 أكتوبر، الجيزة",
    "phone": "+201145623295",
    "lat": 29.93194,
    "lng": 30.88256,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-148d449a2317216f",
    "name": "مدرسة المتفوقات في العلوم والتكنولوجيا (STEM) — المعادي",
    "type": "مدارس المتفوقين STEM",
    "area": "القاهرة · المعادي",
    "address": "زهراء المعادي، شارع الخمسين خلف مدرسة المستقبل، المعادي",
    "phone": "+201099444645",
    "lat": 29.96369,
    "lng": 31.31144,
    "url": "https://moe.gov.eg/stem/"
  },
  {
    "id": "rfq-school-6871223336088ce0",
    "name": "مدرسة المتفوقين في العلوم والتكنولوجيا (STEM) — 6 أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي الحادي عشر بجوار سنتر الوجيه، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9722,
    "lng": 30.9355,
    "url": "https://www.stemegypt.net/"
  },
  {
    "id": "rfq-school-3e38844810a42bc0",
    "name": "المدرسة المصرية اليابانية ببنها",
    "type": "المدارس اليابانية",
    "area": "القليوبية · بنها",
    "areaAliases": ["القليوبية · بنها (الرملة)"],
    "address": "قسم أول، الجزء الجنوبي، بنها، القليوبية",
    "lat": 30.44151,
    "lng": 31.16758,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "area": {"url": "https://ejs4students.moe.gov.eg/programs/", "checkedAt": "2026-11-23"},
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-690d644fd92a6420",
    "name": "مدرسة المتفوقين STEM الغربية (طنطا)",
    "type": "مدارس المتفوقين STEM",
    "area": "الغربية · طنطا",
    "address": "كفر أبو داود، طنطا، الغربية",
    "lat": 30.77171,
    "lng": 31.01689,
    "url": "https://stemgharbiya.app/"
  },
  {
    "id": "rfq-school-f98c3a65258d98ab",
    "name": "مدرسة المتفوقين STEM قنا الجديدة",
    "type": "مدارس المتفوقين STEM",
    "area": "قنا · قنا الجديدة",
    "address": "مدينة قنا الجديدة",
    "lat": 26.24469,
    "lng": 32.7407,
    "url": "https://moe.gov.eg/stem/"
  },
  {
    "name": "مدرسة WE للتكنولوجيا التطبيقية (مدينة نصر)",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "القاهرة · مدينة نصر",
    "address": "الحديقة الدولية، مدينة نصر، القاهرة",
    "lat": 30.04589,
    "lng": 31.33867,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "rfq-school-e9dbb7ff4b44f065",
    "name": "مدرسة السويدي الدولية للتكنولوجيا التطبيقية والبرمجيات",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "الجيزة · حدائق أكتوبر",
    "address": "حدائق أكتوبر، الجيزة",
    "phone": "+201068647219",
    "lat": 29.88281,
    "lng": 30.90692,
    "url": "https://moe.gov.eg/"
  },
  {
    "name": "المدرسة المصرية اليابانية بالشيخ زايد",
    "type": "المدارس اليابانية",
    "area": "الجيزة · الشيخ زايد",
    "address": "الحي الحادي عشر، الشيخ زايد، الجيزة",
    "phone": "",
    "lat": 30.0432,
    "lng": 30.9854,
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالمعادي",
    "type": "مدارس المتفوقين STEM",
    "area": "القاهرة · المعادي",
    "address": "زهراء المعادي، القاهرة",
    "phone": "",
    "lat": 29.9688,
    "lng": 31.3095,
    "url": "https://moe.gov.eg/"
  },
  {
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالسادس من أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي السابع، القرية الكونية، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9355,
    "lng": 30.9228,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "rfq-school-4fda7573090f2d70",
    "name": "كلية سان مارك بالإسكندرية",
    "type": "لغات / فرنسي",
    "area": "الإسكندرية · الشاطبي",
    "address": "شارع بورسعيد، الأزاريطة والشاطبي، باب شرق، الإسكندرية",
    "phone": "+2035974322",
    "lat": 31.2098,
    "lng": 29.9147,
    "url": "https://www.saint-marc.ws/",
    "fieldSources": {
      "phone": {
        "url": "https://aefe.gouv.fr/fr/etablissements/college-saint-marc",
        "checkedAt": "2026-11-23"
      },
      "address": {
        "url": "https://aefe.gouv.fr/fr/etablissements/college-saint-marc",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://aefe.gouv.fr/fr/etablissements/college-saint-marc",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-d325a922d9255d28",
    "name": "مدرسة النيل الدولية بالعبور",
    "type": "مدارس النيل",
    "area": "القليوبية · العبور",
    "address": "13 شارع مبارك مهران، الحي السابع، مدينة العبور",
    "phone": "+201007189791",
    "lat": 30.2321,
    "lng": 31.4712,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-fe039f3189aef4f0",
    "name": "مدرسة الضبعة النووية للتكنولوجيا التطبيقية",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "مطروح · الضبعة",
    "address": "مدينة الضبعة، محافظة مطروح",
    "phone": "",
    "lat": 31.0285,
    "lng": 28.4422,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "rfq-school-220ac69d9c897a15",
    "name": "مدرسة القاهرة الدولية بالجيزة (Cairo International School)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · الهرم",
    "address": "منطقة خدمات (ك) قطعة 16/3، البوابة الثانية، حدائق الأهرام، الجيزة",
    "phone": "+201085549687",
    "lat": 29.9742,
    "lng": 31.1018,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-1cef4b0579a91d4c",
    "name": "مدرسة القاهرة الدولية الحديثة (CMIS)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · القاهرة الجديدة",
    "address": "التجمع الأول، طريق مدينة الرحاب الرئيسي، القاهرة الجديدة",
    "phone": "+201001781924",
    "lat": 30.0154,
    "lng": 31.4342,
    "url": "https://cmsamerican.com/contact/",
    "fieldSources": {
      "address": {
        "url": "https://cmsamerican.com/contact/",
        "checkedAt": "2026-11-23"
      },
      "phone": {
        "url": "https://cmsamerican.com/contact/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://cmsamerican.com/contact/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-35cd6b47d0401a2b",
    "name": "مدرسة القاهرة الإنجليزية (CES - Cairo English School)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · القاهرة الجديدة",
    "address": "ميراج سيتي، الطريق الدائري، القاهرة الجديدة",
    "phone": "+20222490200",
    "lat": 30.0681,
    "lng": 31.4256,
    "url": "https://www.cesegypt.com/",
    "fieldSources": {
      "phone": {
        "url": "https://www.cesegypt.com/about/contact-information",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://www.cesegypt.com/about/contact-information",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-559edae460d60382",
    "name": "مدرسة إيجلز للغات بالجيزة (Eagles Language School)",
    "type": "لغات / خاص",
    "area": "الجيزة · فيصل والهرم",
    "address": "الجيزة، مصر",
    "phone": "",
    "lat": 30.0045,
    "lng": 31.1682,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-e8d395dee962dd0e",
    "name": "مدرسة بيفرلي هيلز الأمريكية (Beverly Hills)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · الشيخ زايد",
    "address": "بيفرلي هيلز، الشيخ زايد، الجيزة",
    "phone": "",
    "lat": 30.0568,
    "lng": 30.9465,
    "url": "https://asbhc.edupage.org/",
    "fieldSources": {
      "url": {
        "url": "https://asbhc.edupage.org/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-9cf0e58eedcdebf9",
    "name": "مدرسة منارة هليوبليس الدولية",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · مدينة نصر",
    "address": "شارع حازم صلاح، امتداد مصطفى النحاس، مدينة نصر 11351",
    "phone": "+20224713332",
    "lat": 30.0561,
    "lng": 31.3392,
    "url": "https://mhischool.net/",
    "fieldSources": {
      "address": {
        "url": "https://mhischool.net/contact/",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://mhischool.net/contact/",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://mhischool.net/contact/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-0056a10bb6e8197b",
    "name": "مدرسة منارة الفاروق الإسلامية للغات",
    "type": "لغات / خاص",
    "area": "القاهرة · القاهرة الجديدة",
    "address": "قرية النخيل، القاهرة الجديدة، القاهرة",
    "phone": "+20223899107",
    "lat": 30.0578,
    "lng": 31.4671,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-161ea46f0ae12d52",
    "name": "مدرسة القاهرة الرسمية للغات",
    "type": "رسمية لغات (تجريبي)",
    "area": "القاهرة · وسط القاهرة",
    "address": "القاهرة، مصر",
    "phone": "",
    "lat": 30.0444,
    "lng": 31.2357,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-d1ec4bc069e98ee3",
    "name": "مدرسة الشويفات الدولية (ISC) — القاهرة الجديدة",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · التجمع الخامس",
    "address": "اللوتس، التجمع الخامس، القاهرة الجديدة",
    "phone": "+20225428777",
    "lat": 30.0235,
    "lng": 31.4912,
    "url": "https://isccairo.sabis.net/",
    "fieldSources": {
      "phone": {
        "url": "https://isccairo.sabis.net/contact-us",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://isccairo.sabis.net/contact-us",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-2edf7bbaf9ec3935",
    "name": "المدرسة البريطانية الدولية بالقاهرة (BISC) — الشيخ زايد",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · الشيخ زايد",
    "address": "بيفرلي هيلز، الشيخ زايد، الجيزة",
    "phone": "+20238270444",
    "lat": 30.0551,
    "lng": 30.9498,
    "url": "https://www.bisc.edu.eg/",
    "fieldSources": {
      "phone": {
        "url": "https://www.bisc.edu.eg/home-test.html",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://www.bisc.edu.eg/home-test.html",
        "checkedAt": "2026-11-22"
      },
      "name": {
        "url": "https://www.bisc.edu.eg/home-test.html",
        "checkedAt": "2026-11-22"
      }
    },
    "aliases": [
      "المدرسة البريطانية الدولية بالمعادي (BISC)"
    ]
  },
  {
    "id": "rfq-school-1b599ff8a10d68e2",
    "name": "مدرسة ليسيه الحرية بالمعادي",
    "type": "لغات / فرنسي",
    "area": "القاهرة · المعادي",
    "address": "13 شارع 87، ثكنات المعادي، القاهرة",
    "phone": "+20223581200",
    "lat": 29.9612,
    "lng": 31.2584,
    "url": "https://lycee-maadi.skooture.ai/school/contact-us",
    "fieldSources": {
      "address": {
        "url": "https://gani.edu.eg/schools/1774536469754",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://gani.edu.eg/schools/1774536469754",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-a02a3cc32e21ca67",
    "name": "مدرسة سانت فاتيما للغات — مدينة نصر",
    "type": "لغات / خاص",
    "area": "القاهرة · مدينة نصر",
    "address": "66 شارع إسماعيل القباني، الحي الأول، مدينة نصر",
    "phone": "+20222600961",
    "lat": 30.0589,
    "lng": 31.3371,
    "url": "https://www.stfatima.edu.eg/",
    "fieldSources": {
      "address": {
        "url": "https://www.stfatima.edu.eg/british/contact/",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://www.stfatima.edu.eg/british/contact/",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://www.stfatima.edu.eg/british/contact/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-4449211eab9d966b",
    "name": "مدرسة مصر الجديدة النموذجية الرسمية للغات",
    "type": "رسمية لغات (تجريبي)",
    "area": "القاهرة · مصر الجديدة",
    "address": "مصر الجديدة، القاهرة",
    "phone": "",
    "lat": 30.0912,
    "lng": 31.3245,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-0fb40c132cace0c0",
    "name": "مدرسة نيو جينيريشن الدولية (NGIS) — 6 أكتوبر",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · 6 أكتوبر",
    "address": "التوسعات الشمالية، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 30.0085,
    "lng": 30.9588,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-fe405e90d7bcd8d9",
    "name": "المدرسة المصرية اليابانية بالحي الثالث — 6 أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · 6 أكتوبر",
    "address": "قسم أول أكتوبر، شياخة الحي الثالث، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9675,
    "lng": 30.9412,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-43a3241f643fb1ee",
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالإسكندرية",
    "type": "مدارس المتفوقين STEM",
    "area": "الإسكندرية · برج العرب",
    "address": "مدينة برج العرب الجديدة، الإسكندرية",
    "phone": "+201271931429",
    "url": "https://moe.gov.eg/",
    "aliases": [
      "مدرسة المتفوقين STEM الإسكندرية (برج العرب)"
    ],
    "coordinateConflict": true,
    "legacyCoordinateCandidates": [
      {
        "lat": 30.8712,
        "lng": 29.5784
      },
      {
        "lat": 30.86896,
        "lng": 29.58667
      }
    ],
    "coordinatesUnavailable": true
  },
  {
    "name": "مدرسة وي (WE) للتكنولوجيا التطبيقية — مدينة نصر",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "القاهرة · مدينة نصر",
    "address": "الحي السادس، مدينة نصر، القاهرة",
    "phone": "",
    "lat": 30.0512,
    "lng": 31.3215,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "rfq-school-49beda2777ff47be",
    "name": "مدرسة طيبة الدولية بالمعادي",
    "type": "لغات / خاص",
    "area": "القاهرة · المعادي",
    "address": "طريق المعادي الدائري، القاهرة",
    "phone": "",
    "lat": 29.9745,
    "lng": 31.2945,
    "url": "https://www.tiba.school/",
    "fieldSources": {
      "url": {
        "url": "https://www.tiba.school/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-0c22312d0d5ec2e7",
    "name": "مدرسة الأورمان الرسمية للغات — الدقي",
    "type": "رسمية لغات (تجريبي)",
    "area": "الجيزة · الدقي",
    "address": "شارع التحرير، الدقي، الجيزة",
    "phone": "",
    "lat": 30.0365,
    "lng": 31.2095,
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-8c97d229312c280e",
    "name": "مدرسة فيكتوريا كوليدج بالإسكندرية",
    "type": "لغات / خاص",
    "area": "الإسكندرية · فيكتوريا",
    "address": "8 شارع الميثاق، السيوف بحري، قسم أول المنتزه، الإسكندرية",
    "phone": "+201220624563",
    "lat": 31.2465,
    "lng": 29.9788,
    "url": "https://gani.edu.eg/schools/1774532549019",
    "fieldSources": {
      "phone": {
        "url": "https://gani.edu.eg/schools/1774532549019",
        "checkedAt": "2026-11-23"
      },
      "address": {
        "url": "https://gani.edu.eg/schools/1774532549019",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://gani.edu.eg/schools/1774532549019",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "ejs-sheikh-zayed",
    
    "name": "المدرسة المصرية اليابانية (الشيخ زايد)",
    "area": "الشيخ زايد - الجيزة",
    "gov": "الجيزة",
    "type": "المدارس اليابانية",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lang": "عربي / إنجليزي + توكاتسو",
    "lat": 30.0365,
    "lng": 30.9852,
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "id": "stem-october",
    
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM 6 أكتوبر)",
    "area": "6 أكتوبر - الجيزة",
    "gov": "الجيزة",
    "type": "مدارس المتفوقين STEM",
    "fees": "1,000 - 5,000 ج/سنة (داخلية)",
    "lang": "إنجليزي (STEM)",
    "lat": 29.9482,
    "lng": 30.9024,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "stem-maadi",
    
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM المعادي للبنات)",
    "area": "زهراء المعادي - القاهرة",
    "gov": "القاهرة",
    "type": "مدارس المتفوقين STEM",
    "fees": "1,000 - 5,000 ج/سنة (داخلية)",
    "lang": "إنجليزي (STEM)",
    "lat": 29.9614,
    "lng": 31.3185,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "nile-shorouk",
    
    "name": "مدرسة النيل المصرية الدولية (الشروق)",
    "area": "مدينة الشروق - القاهرة",
    "gov": "القاهرة",
    "type": "مدارس النيل",
    "fees": "42,000 - 55,000 ج/سنة",
    "lang": "شهادة النيل الدولية (CNISE)",
    "lat": 30.1324,
    "lng": 31.6152,
    "url": "https://nes.moe.gov.eg/"
  },
  {
    "id": "we-suez",
    
    "name": "مدرسة WE للتكنولوجيا التطبيقية (السويس)",
    "area": "حي فيصل - السويس",
    "gov": "السويس",
    "type": "مدارس التكنولوجيا التطبيقية",
    "fees": "حكومية مجانية / مصروفات رمزية",
    "lang": "اتصالات وتكنولوجيا معلومات",
    "lat": 29.9668,
    "lng": 32.5498,
    "url": "https://moe.gov.eg/"
  },
  {
    "id": "rfq-school-4b44e22d09c81b9a",
    "name": "المدرسة الأمريكية الدولية (AIS) — التجمع الخامس",
    "gov": "القاهرة",
    "area": "القاهرة الجديدة / التجمع الخامس",
    "type": "دولي أمريكي / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0212,
    "lng": 31.421,
    "address": "محور العروبة، القاهرة الجديدة",
    "phone": "+20226174002",
    "url": "https://www.aisegypt.com/"
  },
  {
    "id": "rfq-school-378383ea7b6b310b",
    "name": "كلية القاهرة الأمريكية (CAC) — المعادي",
    "gov": "القاهرة",
    "area": "المعادي / دجلة",
    "type": "دولي أمريكي / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 29.9617,
    "lng": 31.272,
    "address": "ميدان دجلة، 1 شارع 253، المعادي",
    "phone": "+20227555555",
    "url": "https://www.cacegypt.org/",
    "fieldSources": {
      "phone": {
        "url": "https://www.cacegypt.org/index.php/contact-us",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-1e0ed1ebc97eed27",
    "name": "مدرسة القاهرة الجديدة البريطانية الدولية (NCBIS)",
    "gov": "القاهرة",
    "area": "التجمع الخامس",
    "type": "دولي بريطاني / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0085,
    "lng": 31.4302,
    "address": "طريق 17، الحي الأول، المنطقة الثالثة، التجمع الخامس",
    "phone": "+20225657115",
    "url": "https://ncbis.co.uk/",
    "fieldSources": {
      "url": {
        "url": "https://ncbis.co.uk/contact/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-6bd68ae3401b1a2d",
    "name": "المدرسة الأوروبية بالقاهرة (Europäische Schule)",
    "gov": "القاهرة",
    "area": "التجمع الخامس",
    "type": "دولي ألماني",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0251,
    "lng": 31.4468,
    "address": "شارع الشهيد عاطف السادات، القاهرة الجديدة",
    "phone": "+20225373301",
    "url": "https://www.nawy.com/blog/ar/22251-%D9%85%D8%AF%D8%A7%D8%B1%D8%B3-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D8%B9-%D8%A7%D9%84%D8%AE%D8%A7%D9%85%D8%B3"
  },
  {
    "id": "rfq-school-8a24c99933187a86",
    "name": "مدرسة كونكورديا الفرنسية الدولية (LIFE)",
    "gov": "القاهرة",
    "area": "التجمع الأول / البنفسج",
    "type": "دولي فرنسي",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0452,
    "lng": 31.4615,
    "address": "منطقة البنفسج، التجمع الأول، القاهرة الجديدة",
    "phone": "+20229200101",
    "url": "https://www.nawy.com/blog/ar/22251-%D9%85%D8%AF%D8%A7%D8%B1%D8%B3-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D8%B9-%D8%A7%D9%84%D8%AE%D8%A7%D9%85%D8%B3"
  },
  {
    "id": "rfq-school-128f34b334392b95",
    "name": "مدرسة أورمان سمارت للغات (Orman Smart School)",
    "gov": "القاهرة",
    "area": "المعادي",
    "type": "لغات / خاص",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.9742,
    "lng": 31.2695,
    "address": "9 شارع النزهة، تقسيم المساحة، المعادي",
    "phone": "+201155509690",
    "url": "https://www.kindaria.com/ar/schools"
  },
  {
    "id": "rfq-school-e565f13a3df410bd",
    "name": "مدرسة ويست كليف الدولية (Westcliff International)",
    "gov": "الجيزة",
    "area": "المريوطية / الهرم",
    "type": "دولي بريطاني / أمريكي",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.969,
    "lng": 31.1485,
    "address": "طريق سقارة المريوطية، الجيزة",
    "phone": "+20233625364",
    "url": "https://www.westcliffschool.com/",
    "fieldSources": {
      "phone": {
        "url": "https://www.westcliffschool.com/",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://www.westcliffschool.com/",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-3cfd27315ab3f39a",
    "name": "مدرسة الأهرامات للغات — المريوطية الهرم",
    "gov": "الجيزة",
    "area": "المريوطية / الهرم",
    "type": "لغات / خاص",
    "fees": "تحددها المدرسة سنوياً (EgyptSchools.info)",
    "lat": 29.9924,
    "lng": 31.1476,
    "address": "79 شارع محمد متولي الشعراوي، خلف سياج، المريوطية، الهرم",
    "url": "https://egyptschools.info/region/giza/"
  },
  {
    "name": "مدرسة منارة الفاروق الإسلامية للغات — القاهرة الجديدة",
    "gov": "القاهرة",
    "area": "القاهرة الجديدة / النخيل",
    "type": "لغات إسلامي",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 30.0577,
    "lng": 31.4173,
    "address": "قرية النخيل، القاهرة الجديدة، القاهرة",
    "phone": "+20223899107",
    "url": "https://egyptschools.info/"
  },
  {
    "name": "مدرسة أورمان سمارت للغات — المعادي",
    "gov": "القاهرة",
    "area": "المعادي / البساتين",
    "type": "لغات / خاص",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.9742,
    "lng": 31.2695,
    "address": "9 شارع النزهة، تقسيم المساحة، المعادي، القاهرة",
    "phone": "+201155509690",
    "url": "https://www.kindaria.com/ar/schools"
  },
  {
    "name": "مدرسة ويست كليف الدولية — المريوطية الهرم",
    "gov": "الجيزة",
    "area": "المريوطية / الهرم",
    "type": "دولي بريطاني / أمريكي",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.969,
    "lng": 31.1485,
    "address": "طريق سقارة المريوطية، الجيزة",
    "phone": "+201271112724",
    "url": "https://www.kindaria.com/ar/schools"
  },
  {
    "id": "rfq-school-8d5645efa8ade13b",
    "name": "مدرسة مصر للغات (MLS) — 6 أكتوبر",
    "gov": "الجيزة",
    "area": "6 أكتوبر / طريق الواحات",
    "type": "لغات / دولي (فرنسي/أمريكي/بريطاني)",
    "fees": "تحددها المدرسة سنوياً (EgyptSchools.info)",
    "lat": 29.9785,
    "lng": 31.031,
    "address": "طريق الواحات، مدينة 6 أكتوبر، الجيزة",
    "url": "https://egyptschools.info/"
  },
  {
    "id": "rfq-school-6a4b1eb379d33627",
    "name": "المدرسة المصرية اليابانية — التجمع الخامس (القاهرة الجديدة)",
    "gov": "القاهرة",
    "area": "القاهرة الجديدة / التجمع الخامس",
    "type": "المدارس اليابانية",
    "fees": "تحددها الوزارة سنوياً",
    "lat": 30.0154,
    "lng": 31.4512,
    "address": "جاردينيا هايتس (أبو الهول سابقًا)، جنينة المستثمرين الجنوبية، التجمع الخامس، خلف سور الغابة المتحجرة، القاهرة الجديدة",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-413325b9199fd290",
    "name": "مدرسة المتفوقين STEM — القاهرة الجديدة (التجمع الثالث)",
    "gov": "القاهرة",
    "area": "القاهرة الجديدة / التجمع الثالث",
    "type": "مدارس المتفوقين STEM",
    "fees": "رسوم حكومية رمزية + تأمين اللاب توب",
    "lat": 29.9921,
    "lng": 31.4258,
    "address": "التجمع الثالث، أمام الجامعة الألمانية، القاهرة الجديدة",
    "url": "https://moe.gov.eg/stem/"
  },
  {
    "id": "rfq-school-6853e04332f2bd88",
    "name": "المدرسة الرسمية الدولية (IPS) — المعادي الجديدة",
    "gov": "القاهرة",
    "area": "المعادي الجديدة / زهراء المعادي",
    "type": "رسمية دولية (IG)",
    "fees": "مصروفات رسمية دولية معتمدة من الوزارة",
    "lat": 29.9685,
    "lng": 31.3042,
    "address": "زهراء المعادي، المعادي الجديدة، القاهرة",
    "url": "https://ips-edu.com/"
  },
  {
    "name": "مدرسة النيل المصرية الدولية — فرع الشيخ زايد",
    "gov": "الجيزة",
    "area": "الشيخ زايد",
    "type": "مدارس النيل",
    "fees": "تحددها وحدة مدارس النيل سنوياً",
    "lat": 30.0315,
    "lng": 30.9731,
    "address": "مدينة الشيخ زايد، الجيزة",
    "url": "https://nes.moe.gov.eg/"
  },
  {
    "id": "rfq-school-b3c819da476acfbb",
    "name": "مدرسة المتفوقين STEM — 6 أكتوبر (القرية الكونية)",
    "gov": "الجيزة",
    "area": "حدائق أكتوبر / 6 أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "fees": "رسوم حكومية رمزية + تأمين اللاب توب",
    "lat": 29.9341,
    "lng": 31.0285,
    "address": "القرية الكونية، حدائق أكتوبر، الجيزة",
    "url": "https://moe.gov.eg/stem/"
  },
  {
    "id": "rfq-school-56d0efd8d0bb7f29",
    "name": "المدرسة الرسمية الدولية (IPS) — حدائق أكتوبر",
    "gov": "الجيزة",
    "area": "حدائق أكتوبر / 6 أكتوبر",
    "type": "رسمية دولية (IG)",
    "fees": "مصروفات رسمية دولية معتمدة من الوزارة",
    "lat": 29.9278,
    "lng": 30.9812,
    "address": "حدائق أكتوبر، الجيزة",
    "url": "https://ips-edu.com/"
  },
  {
    "id": "rfq-school-61a2ef02917a8900",
    "name": "المدرسة المصرية اليابانية بأسيوط الجديدة",
    "type": "المدارس اليابانية",
    "area": "أسيوط · أسيوط الجديدة",
    "address": "أسيوط الجديدة، ابني بيتك، المرحلة الثانية، بجوار عمارات محلب",
    "phone": "+201006984061",
    "lat": 27.28819,
    "lng": 31.27295,
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "fieldSources": {
      "address": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://ejs4students.moe.gov.eg/programs/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-eb9f53b588fa8cad",
    "name": "مدرسة المتفوقين STEM أسيوط",
    "type": "مدارس المتفوقين STEM",
    "area": "أسيوط · منقباد",
    "address": "طريق أسيوط الوادي الجديد، منقباد",
    "phone": "+201554195111",
    "lat": 27.18534,
    "lng": 31.07495,
    "url": "https://stemassiut.tech/"
  },
  {
    "id": "rfq-school-09435fd248e29fc3",
    "name": "مدرسة المتفوقين STEM الإسماعيلية",
    "type": "مدارس المتفوقين STEM",
    "area": "الإسماعيلية",
    "address": "بجوار قوات الأمن، المجمع التعليمي، طريق مصر الإسماعيلية",
    "phone": "+20643119610",
    "lat": 30.62016,
    "lng": 32.23155,
    "url": "https://www.ismailiastemhighschool.org/contact/",
    "fieldSources": {
      "phone": {
        "url": "https://www.ismailiastemhighschool.org/contact/",
        "checkedAt": "2026-11-23"
      },
      "address": {
        "url": "https://www.ismailiastemhighschool.org/contact/",
        "checkedAt": "2026-11-23"
      },
      "url": {
        "url": "https://www.ismailiastemhighschool.org/contact/",
        "checkedAt": "2026-11-23"
      }
    }
  },
  {
    "id": "rfq-school-12e6e0af1c89532b",
    "name": "مدرسة النيل المصرية الدولية — فرع المنيا",
    "type": "مدارس النيل",
    "area": "المنيا",
    "address": "أبو فليو، خلف فندق القوات المسلحة",
    "phone": "+201094920777",
    "lat": 28.08904,
    "lng": 30.77592,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-c33fc8188e5415a2",
    "name": "المدرسة المصرية اليابانية بالسويس (عتاقة)",
    "type": "المدارس اليابانية",
    "area": "السويس · عتاقة",
    "address": "السماد، عتاقة، السويس",
    "phone": "",
    "lat": 29.00389,
    "lng": 32.49827,
    "url": "https://ejs4students.moe.gov.eg/"
  },
  {
    "id": "rfq-school-72376ead691cdb37",
    "name": "مدرسة النيل المصرية الدولية — فرع السادات",
    "type": "مدارس النيل",
    "area": "المنوفية · السادات",
    "address": "المنطقة السكنية السابعة، بجوار السوق التجاري السابع، مدينة السادات",
    "phone": "+201275931480",
    "lat": 30.37431,
    "lng": 30.51686,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-6e70e4c7b8f32aa0",
    "name": "مدرسة النيل المصرية الدولية — فرع أسيوط الجديدة",
    "type": "مدارس النيل",
    "area": "أسيوط · أسيوط الجديدة",
    "address": "حي مركز خدمات رجال الأعمال، الجادة الثانية، أسيوط الجديدة",
    "phone": "+201029533872",
    "lat": 27.27236,
    "lng": 31.27898,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-860baebe4f1c2bfb",
    "name": "مدرسة النيل المصرية الدولية — فرع بورسعيد",
    "type": "مدارس النيل",
    "area": "بورسعيد · العرب",
    "address": "شارع المشاط، حي الضواحي، بورسعيد",
    "phone": "+201112684869",
    "lat": 31.25249,
    "lng": 32.27108,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "rfq-school-26c549d3000f2dfa",
    "name": "مدرسة النيل المصرية الدولية — فرع قنا",
    "type": "مدارس النيل",
    "area": "قنا",
    "address": "مساكن عثمان، خلف معهد الخدمة الاجتماعية، قنا",
    "phone": "+201153533455",
    "lat": 26.18684,
    "lng": 32.75236,
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    }
  },
  {
    "id": "nes-official-20261122-1",
    
    "name": "مدرسة النيل المصرية الدولية — فرع الياسمين (القاهرة الجديدة)",
    "type": "مدارس النيل",
    "area": "الياسمين (القاهرة الجديدة)",
    "address": "384 شارع جعفر بن أبي طالب، أول القاهرة الجديدة، الياسمين 4",
    "phone": "+201099549682",
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true
  },
  {
    "id": "nes-official-20261122-2",
    
    "name": "مدرسة النيل المصرية الدولية — فرع الأندلس (القاهرة الجديدة)",
    "type": "مدارس النيل",
    "area": "الأندلس (القاهرة الجديدة)",
    "address": "حي الأندلس، التجمع الخامس، بجوار كمبوند ميفيدا",
    "phone": "+201144251891",
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true
  },
  {
    "id": "nes-official-20261122-3",
    
    "name": "مدرسة النيل المصرية الدولية — فرع الأقصر (طيبة الجديدة)",
    "type": "مدارس النيل",
    "area": "الأقصر (طيبة الجديدة)",
    "address": "620 فدان، الإسكان الاجتماعي، حي الزهور، طيبة الجديدة",
    "phone": "+20952210988",
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true
  },
  {
    "id": "nes-official-20261122-4",
    
    "name": "مدرسة النيل المصرية الدولية — فرع أسوان الجديدة",
    "type": "مدارس النيل",
    "area": "أسوان الجديدة",
    "address": "الشارع الخامس بجوار كلية الدراسات الإسلامية للبنات، أسوان الجديدة",
    "phone": "+201095910496",
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true
  },
  {
    "id": "nes-official-20261122-5",
    
    "name": "مدرسة النيل المصرية الدولية — فرع دمياط الجديدة",
    "type": "مدارس النيل",
    "area": "دمياط الجديدة",
    "address": "شارع البحر، حي المتميز، أمام البوابة الجنوبية لدار مصر، دمياط الجديدة",
    "phone": "+201001946694",
    "url": "https://nes.moe.gov.eg/",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-22"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true
  }
]

export const EDUCATION_GUIDE = [
  {
    id: 'age-rules',
    title: 'شروط السن الرسمي للقبول (KG1 والصف الأول الابتدائي)',
    points: [
      '(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) KG1 (رياض الأطفال رسمي لغات/حكومي): الحد الأدنى 4 سنوات في 1 أكتوبر من عام التقديم، والأولوية للأكبر سناً.',
      '(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) الصف الأول الابتدائي: من 6 سنوات حتى أقل من 9 سنوات في 1 أكتوبر.',
      '(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) المدارس الخاصة والإنترناشونال: تقبل غالباً من 3.5 إلى 4 سنوات لمرحلة Pre-K / KG1 حسب لائحة كل مدرسة.'
    ],
    url: 'https://moe.gov.eg/'
  },
  {
    id: 'apply-docs',
    title: 'أوراق التقديم والتحويل بين المدارس',
    points: [
      'شهادة ميلاد كمبيوتر حديثة للطفل + 4 صور شخصية حديثة.',
      'صورة بطاقة الرقم القومي لولي الأمر + إثبات السكن (إيصال كهرباء/غاز/مياه أو عقد إيجار موثق) للمدارس الرسمية.',
      'للتحويل: طلب تحويل إلكتروني من مديرية التعليم + بيان نجاح معتمد من المدرسة السابقة + طوابع تعليمية.'
    ],
    url: 'https://emis.gov.eg/'
  },
  {
    id: 'stem-tech',
    title: 'التقديم لمدارس المتفوقين (STEM) والتكنولوجيا التطبيقية بعد الإعدادية',
    points: [
      STEM_2026_GUIDE.summary,
      ...STEM_2026_GUIDE.points,
      '(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) التكنولوجيا التطبيقية (WE، السويدي، العربي، الضبعة): قبول من مجموع يتراوح غالباً بين 220 و250 درجة مع مقابلة شخصية وكشف طبي.'
    ],
    url: STEM_2026_GUIDE.sourceUrl
  }
]

// Duplicate entries of the same school were removed (v2.8.2). Remaining records still need field verification.
const DUPLICATE_SCHOOL_NAMES = new Set(['المدرسة المصرية اليابانية — الشيخ زايد', 'المدرسة المصرية اليابانية بالشيخ زايد', 'المدرسة المصرية اليابانية (الشيخ زايد)', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالمعادي', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM المعادي للبنات)', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالسادس من أكتوبر', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM 6 أكتوبر)', 'مدرسة WE للتكنولوجيا التطبيقية (مدينة نصر)', 'مدرسة وي (WE) للتكنولوجيا التطبيقية — مدينة نصر', 'المدرسة المصرية اليابانية — زهراء مدينة نصر', 'مدرسة النيل المصرية الدولية (الشروق)', 'مدرسة النيل المصرية الدولية — فرع الشيخ زايد', 'مدرسة أورمان سمارت للغات — المعادي', 'مدرسة ويست كليف الدولية — المريوطية الهرم', 'مدرسة منارة الفاروق الإسلامية للغات — القاهرة الجديدة'])
export const SCHOOLS = SCHOOLS_RAW.filter(school => !DUPLICATE_SCHOOL_NAMES.has(school.name))
