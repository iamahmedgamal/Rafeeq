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
  },
  {
    "name": "نظام التقديم لرياض الأطفال والصف الأول الابتدائي (وزارة التربية والتعليم)",
    "url": "https://tansikgprim.emis.gov.eg/"
  },
  {
    "name": "المدارس الرسمية الدولية (IPS) - التقديم لـ KG1",
    "url": "https://www.ips-schools.com"
  }
]

// الحضانات (من دليل حضانتي) بتتجمع مع المدارس في نفس الدليل، وبتظهر بفلتر المرحلة «الحضانة».
import { NURSERIES_GIZA_RAW } from './nurseriesGiza.js'

const SCHOOLS_BASE_ROWS = [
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
    "generalMinistryHotline": "19126",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-48ea93f69796d1a4",
    "name": "المدرسة المصرية اليابانية بالشيخ زايد (EJS Sheikh Zayed)",
    "type": "المدارس اليابانية",
    "area": "الجيزة · الشيخ زايد",
    "address": "الحي الحادي عشر، الشيخ زايد، الجيزة",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0382,
    "lng": 30.9615,
    "url": "https://egyptschools.info/",
    "generalMinistryHotline": "19126",
    "phone": "+201221342732",
    "unconfirmed": ["phone"],
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-c982c296dcc419e3",
    "name": "مدرسة فيوتشرز للغات بمدينة نصر (Futures Language Schools)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "69 شارع أحمد الزمر، المنطقة الثامنة، مدينة نصر",
    "phone": "0222874391",
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 25,000 جنيه، للعام الدراسي 2025/2026، آخر تحديث للصفحة 2 أكتوبر 2025). غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0491,
    "lng": 31.3564,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d9%81%d9%8a%d9%88%d8%aa%d8%b4%d8%b1%d8%b2-%d9%84%d9%84%d8%ba%d8%a7%d8%aa-%d9%85%d8%af%d9%8a%d9%86%d8%a9-%d9%86%d8%b5%d8%b1-futures-language-schools-nasr-city/",
    "sourceUrl": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d9%81%d9%8a%d9%88%d8%aa%d8%b4%d8%b1%d8%b2-%d9%84%d9%84%d8%ba%d8%a7%d8%aa-%d9%85%d8%af%d9%8a%d9%86%d8%a9-%d9%86%d8%b5%d8%b1-futures-language-schools-nasr-city/",
    "checkedAt": "2026-12-10",
    "phones": ["0222874391","01285775847","01285800857"],
    "stages": ["الإعدادي","الابتدائي","التمهيدي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["ثانوية عامة مصرية"],
    "accreditation": ["وزارة التربية والتعليم"],
    "siteTypes": ["ناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-10-02",
    "feeInfo": {"from":25000,"currency":"EGP","schoolYear":"2025/2026","byGrade":["KG 1 - 2: 25,000","Grade 1 - 12: 30,000"],"pageLastUpdated":"2025-10-02","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي 2025 / 2026 م","تشمل المصروفات الكتب الوزارية","رسوم تقديم 2,500 جنيه مصري","رسوم ابليكشن 1500 جنيه مصري","رسوم الباص 25,000 جنيه مصري","سن القبول لمرحلة التمهيدي 3 سنوات (Pre-KG)","سن القبول للحضانة 3 سنوات و 6 أشهر  (KG)","كثافة الفصل 27 طالب كحد أقصي"]}
  },
  {
    "id": "rfq-school-2a4ee1da250d32ae",
    "name": "مدارس حورس للغات بمدينة نصر (Horus Language School)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "مكرم عبيد، خلف السراج مول، مدينة نصر",
    "phone": "0222716974",
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 49,000 جنيه، العام الدراسي مش منشور على المصدر، آخر تحديث للصفحة 16 نوفمبر 2025). غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0561,
    "lng": 31.3452,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%ad%d9%88%d8%b1%d8%b3-%d9%84%d9%84%d8%ba%d8%a7%d8%aa-horus-language-school/",
    "sourceUrl": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%ad%d9%88%d8%b1%d8%b3-%d9%84%d9%84%d8%ba%d8%a7%d8%aa-horus-language-school/",
    "checkedAt": "2026-12-10",
    "phones": ["0222716974","01094908807","0222725768","0222716984"],
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["ثانوية عامة مصرية"],
    "accreditation": ["وزارة التربية والتعليم"],
    "siteTypes": ["ناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-11-16",
    "feeInfo": {"from":49000,"currency":"EGP","schoolYear":null,"byGrade":["KG 1 - 2: 2027","2027: 49,000","Grade 1 - 6: 41,500","Grade 7 - 9: 41,800"],"pageLastUpdated":"2025-11-16","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي  2025-2026 م","نشمل المصروفات الكتب والبوكلت والانشطه","رسوم تقديم 3,000 جنيه مصري(2027)","رسوم الابلكيشن 25,000 جنيه مصري(2027)","سن القبول لمرحلة الحضانة 3 سنوات و 8 أشهر في 1 أكتوبر","كثافة الفصل 28 طالب كحد أقصي","يفتح باب التقديم في شهر نوفمبر ويستمر حتي اكتمال الاعداد"]}
  },
  {
    "id": "rfq-school-f5b9dfb96983759a",
    "name": "مدرسة الألسن الحديثة بمدينة نصر (Alsun Modern School)",
    "type": "مدارس خاصة لغات",
    "area": "القاهرة · مدينة نصر",
    "address": "41 شارع المستشار حافظ بدوي، الحي السابع، مدينة نصر",
    "phone": "0222708479",
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 25,000 جنيه، العام الدراسي مش منشور على المصدر، آخر تحديث للصفحة 29 أبريل 2026). غير مؤكدة؛ راجع المدرسة",
    "lat": 30.0468,
    "lng": 31.3341,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%a7%d9%84%d8%a3%d9%84%d8%b3%d9%86-%d8%a7%d9%84%d8%ad%d8%af%d9%8a%d8%ab%d8%a9-alsun-modern-school/",
    "sourceUrl": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%a7%d9%84%d8%a3%d9%84%d8%b3%d9%86-%d8%a7%d9%84%d8%ad%d8%af%d9%8a%d8%ab%d8%a9-alsun-modern-school/",
    "checkedAt": "2026-12-10",
    "phones": ["0222708479","01000835819"],
    "stages": ["الإعدادي","الابتدائي","التمهيدي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية","العربية"],
    "gender": "مختلط",
    "certificates": ["ثانوية عامة مصرية"],
    "accreditation": ["وزارة التربية والتعليم"],
    "siteTypes": ["ناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2026-04-29",
    "feeInfo": {"from":25000,"currency":"EGP","schoolYear":null,"byGrade":["KG 1 - 2: 25,000","Grade 1 - 6: 25,000"],"pageLastUpdated":"2026-04-29","status":"last known, confirm with school","notes":["المصروفات المدرسية  للعام الدراسي 2025-2026 م","المصروفات شاملة الكتب الدراسية","رسوم الابلكيشن 1500 جنيه مصري","رسوم الباص 15,000 جنيه مصري","كثافة الفصول 30 طالب كحد أقصى","يفتح باب التقديم في يناير","سن القبول للتمهيدي 3 سنوات و 6 اشهر في 1 اكتوبر","سن القبول لمرحلة الحضانة 4 سنوات و 6 اشهر في 1 اكتوبر"]}
  },
  {
    "id": "rfq-school-d01a62bf4b5519ac",
    "name": "مدرسة WE للتكنولوجيا التطبيقية — القاهرة (حي الزهور)",
    "type": "مدارس التكنولوجيا التطبيقية",
    "area": "القاهرة · حي الزهور",
    "address": "٧٥ شارع ابن المهدي، أمام السجلات العسكرية، حي الزهور، القاهرة",
    "phone": "",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "url": "https://we-ats.com/school-locations/",
    "coordinatesNote": "الإحداثيات القديمة كانت بتشاور على العنوان الغلط (مدينة نصر) فاتشالت 6 ديسمبر 2026؛ عنوان فرع القاهرة الرسمي (٧٥ شارع ابن المهدي، حي الزهور) لسه محتاج تحديد على الخريطة.",
    "sourceUrl": "https://we-ats.com/school-locations/",
    "checkedAt": "2026-12-06",
    "source": "صفحة فروع مدارس WE الرسمية (we-ats.com/school-locations) بتحدد فرع القاهرة على ٧٥ شارع ابن المهدي أمام السجلات العسكرية - حي الزهور؛ وقائمة الوزارة لمدارس التكنولوجيا التطبيقية مفيهاش مدرسة WE بمدينة نصر. العنوان القديم (مدينة نصر) جه من دليل مش رسمي.",
    "coordinatesUnavailable": true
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفرع الرسمية (nes.moe.gov.eg/Branches/BranchProfile?branch=1010) بتسمّي الفرع «6th of October Branch» ومحافظة GIZA وتليفون 01007402675 / 01151406211 — الاسم مطابق.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-12-09"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-12-09"
      }
    },
    "phones": [
      "+201007402675"
    ],
    "email": "info.october@nes.moe.edu.eg"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Zayed» في محافظة Giza، وبيانات الفروع على الموقع بتدي تليفون 01026399446 / 01554204721 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-12-09"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-12-09"
      }
    },
    "phones": [
      "+201026399446"
    ],
    "email": "info.zayed@nes.moe.edu.eg",
    "gov": "الجيزة",
    "fees": "تحددها وحدة مدارس النيل سنوياً",
    "source": "الموقع الرسمي موجود لكن مالوش صفحة للفرع، فمفيش صفحة رسمية تتقرأ منها بيانات الفرع (اتأكدنا 2026-12-06)."
  },
  {
    "id": "rfq-school-c1418700919203c3",
    "name": "مدرسة النيل المصرية الدولية — فرع الشروق",
    "type": "مدارس النيل",
    "area": "القاهرة · الشروق",
    "address": "الشروق 1، الحي الثامن، الحي الثاني، مدينة الشروق",
    "phone": "+201115726764",
    "lat": null,
    "lng": null,
    "coordinatesUnavailable": true,
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Al Shorouk» في محافظة Cairo، وبيانات الفروع على الموقع بتدي تليفون 01115726764 / 0220307244 / 0220307883 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201115726764"
    ],
    "email": "info.alshorouk@nes.moe.edu.eg"
  },
  {
    "id": "rfq-school-00e22efdb8908517",
    "name": "المدرسة المصرية اليابانية — حدائق أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · حدائق أكتوبر",
    "address": "شارع بابا عز، حدائق أكتوبر، الجيزة",
    "phone": "+201155233731",
    "unconfirmed": ["phone"],
    "lat": 29.88581,
    "lng": 31.06744,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },

  {
    "id": "rfq-school-ff41f325247883ad",
    "name": "المدرسة المصرية اليابانية — زهراء مدينة نصر",
    "type": "المدارس اليابانية",
    "area": "القاهرة · مدينة نصر",
    "address": "الحي العاشر، زهراء مدينة نصر، القاهرة",
    "phone": "+201150946125",
    "lat": 30.04244,
    "lng": 31.39331,
    "url": "https://ejs4students.moe.gov.eg/",
    "unconfirmed": ["area"],
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-bb184151aee93b91",
    "name": "المدرسة المصرية اليابانية — المنطقة الصناعية 6 أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي 11، الشماليات، المنطقة الصناعية، 6 أكتوبر، الجيزة",
    "phone": "+201145623295",
    "lat": 29.981961,
    "lng": 30.8825492,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceNote": "الصفحة (ejs4students.moe.gov.eg) اتفتحت في المتصفح 10 ديسمبر 2026، لكنها صفحة تعريف بالنظام (الرئيسية وصفحة «عن المدارس») ومفيش عليها أسماء فروع ولا عناوين، فالاسم مش مطابق ومفيش قراءة للصف.",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: العنوان من بوابة المدارس المصرية اليابانية الرسمية (الحي 11 - الشماليات - المنطقة الصناعية). الإحداثيات من دبوس خرائط جوجل للمدرسة (OPERATIONAL) وكانت القديمة أبعد جنوبًا بحوالي 5.5 كم.",
    "fieldSources": {
      "phone": {
        "url": "https://egyptschools.info/school/%d8%a7%d9%84%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%a7%d9%84%d9%85%d8%b5%d8%b1%d9%8a%d8%a9-%d8%a7%d9%84%d9%8a%d8%a7%d8%a8%d8%a7%d9%86%d9%8a%d8%a9-%d8%a7%d9%83%d8%aa%d9%88%d8%a8%d8%b1-jes-october/",
        "checkedAt": "2026-12-09"
      }
    },
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/"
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
    "url": "https://moe.gov.eg/stem/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-6871223336088ce0",
    "name": "مدرسة المتفوقين في العلوم والتكنولوجيا (STEM) — 6 أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي الحادي عشر بجوار سنتر الوجيه، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9619276,
    "lng": 30.9021212,
    "url": "https://www.stemegypt.net/",
    "source": "الموقع الرسمي للمدرسة (stemegypt.net)",
    "checkedAt": "2026-12-10",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: عنوان الصف (الحي الحادي عشر بجوار سنتر الوجيه) يطابق دبوس خرائط جوجل 'STEM 11th district 6th of October' (مركز الوجيه، OPERATIONAL). كانت الإحداثيات القديمة أبعد بحوالي 3.4 كم. المدرسة مدرجة في قائمة وزارة التربية والتعليم: 6 أكتوبر الحي 11 المشتركة.",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf"
  },
  {
    "id": "rfq-school-3e38844810a42bc0",
    "name": "المدرسة المصرية اليابانية ببنها",
    "type": "المدارس اليابانية",
    "area": "القليوبية · بنها (الرملة)",
    "address": "قرية الرملة، بنها، القليوبية",
    "lat": 30.44151,
    "lng": 31.16758,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-690d644fd92a6420",
    "name": "مدرسة المتفوقين STEM الغربية (طنطا)",
    "type": "مدارس المتفوقين STEM",
    "area": "الغربية · طنطا",
    "address": "كفر أبو داود، طنطا، الغربية",
    "lat": 30.77171,
    "lng": 31.01689,
    "url": "https://stemgharbiya.app/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-f98c3a65258d98ab",
    "name": "مدرسة المتفوقين STEM قنا الجديدة",
    "type": "مدارس المتفوقين STEM",
    "area": "قنا · قنا الجديدة",
    "address": "مدينة قنا الجديدة",
    "lat": 26.24469,
    "lng": 32.7407,
    "url": "https://moe.gov.eg/stem/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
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
    "url": "https://storageaccount4upload.blob.core.windows.net/uploadfiles/2024-2025/ATS_6-7-2024.pdf",
    "sourceUrl": "https://storageaccount4upload.blob.core.windows.net/uploadfiles/2024-2025/ATS_6-7-2024.pdf",
    "checkedAt": "2026-12-06",
    "source": "قائمة وزارة التربية والتعليم لمدارس التكنولوجيا التطبيقية 2024-2025 (ATS_6-7-2024.pdf) — محافظة الجيزة: «السويدي الدولية للتكنولوجيا التطبيقية للبرمجيات»."
  },


  {
    "id": "rfq-school-c0dcd5952dbb5783",
    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالسادس من أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي السابع، القرية الكونية، 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9355,
    "lng": 30.9228,
    "url": "https://moe.gov.eg/",
    "unconfirmed": ["area"],
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-4fda7573090f2d70",
    "name": "كلية سان مارك بالإسكندرية",
    "type": "لغات / فرنسي",
    "area": "الإسكندرية · الشاطبي",
    "address": "شارع بورسعيد، الشاطبي، الإسكندرية",
    "phone": "",
    "lat": 31.2098,
    "lng": 29.9147,
    "url": "https://saint-marc.org/",
    "sourceUrl": "https://www.saint-marc.ws/",
    "checkedAt": "2026-12-06"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Obour» في محافظة Qalyubia، وبيانات الفروع على الموقع بتدي تليفون 01007189791 / 01147216988 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201007189791",
      "+201147216988"
    ],
    "email": "info.obour@nes.moe.edu.eg"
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
    "url": "https://www.atsnee.org/ar",
    "sourceUrl": "https://storageaccount4upload.blob.core.windows.net/uploadfiles/2024-2025/ATS_6-7-2024.pdf",
    "checkedAt": "2026-12-06",
    "source": "قائمة وزارة التربية والتعليم لمدارس التكنولوجيا التطبيقية 2024-2025 (ATS_6-7-2024.pdf): «الفنية المتقدمة للتكنولوجيا التطبيقية للطاقة النووية بالضبعة» + الموقع الرسمي للمدرسة atsnee.org."
  },
  {
    "id": "rfq-school-220ac69d9c897a15",
    "name": "مدرسة القاهرة الدولية بالجيزة (Cairo International School)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · الهرم",
    "address": "منطقة خدمات (ك) قطعة 16/3، البوابة الثانية، حدائق الأهرام، الجيزة (الموقع غير مؤكد)",
    "phone": "01127962299",
    "phones": ["01127962299", "01025810808", "01010355401"],
    "fieldSources": {
      "phone": {
        "url": "https://cis-giza.com/",
        "checkedAt": "2026-12-09"
      }
    },
    "lat": null,
    "lng": null,
    "url": "https://egyptschools.info/",
    "coordinatesUnavailable": true,
    "sourceUrl": "https://cis-giza.com/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-1cef4b0579a91d4c",
    "name": "مدرسة القاهرة الدولية الحديثة (CMIS)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · القاهرة الجديدة",
    "address": "الكمباوند الأول، طريق مدينة الرحاب الرئيسي، التجمع الأول، القاهرة الجديدة",
    "phone": "0223442588",
    "lat": 30.0573598,
    "lng": 31.4611801,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%a7%d9%84%d9%82%d8%a7%d9%87%d8%b1%d8%a9-%d8%a7%d9%84%d8%af%d9%88%d9%84%d9%8a%d8%a9-%d8%a7%d9%84%d8%ad%d8%af%d9%8a%d8%ab%d8%a9-cmis-cairo-modern-school/",
    "checkedAt": "2026-12-10",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع المدرسة يذكر العنوان: المجاورة الأولى، طريق مدينة الرحاب الرئيسي، التجمع الأول. كانت الإحداثيات القديمة أبعد بحوالي 5.3 كم. يوجد على خرائط جوجل فرع آخر بنفس الاسم في قصر الدوبارة، لا علاقة له بالصف. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL)، تقريبية على مستوى المبنى.",
    "sourceUrl": "https://cmsamerican.com/contact/",
    "phones": ["0223442588","01001781924","01143834000","01118200288"],
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["إنجليزي أمريكي"],
    "gender": "بنات",
    "certificates": ["الدبلومة الأمريكية"],
    "accreditation": ["Advancing Excellence In Education Worldwide - ADVANC ED","وزارة التربية والتعليم"],
    "siteTypes": ["إنترناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2026-03-11",
    "feeInfo": {"from":91000,"currency":"EGP","schoolYear":null,"byGrade":["KG 1 - 2: 91,000","Grade 1 - 6: 95,000","Grade 7 -9: 104,000"],"pageLastUpdated":"2026-03-11","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي 2026-2027 م","تشمل المصروفات رسوم تعليم والكتب","رسوم ابليكشن 2,000 جنيه مصري","رسوم تسجيل 5,000 جنيه مصري","رسوم الباص 30,000 جنيه مصري","سن القبول لمرحلة الحضانة 4 سنوات","يفتح باب التقديم في شهر","نوفمبر"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 91,000 جنيه، العام الدراسي مش منشور على المصدر، آخر تحديث للصفحة 11 مارس 2026). غير مؤكدة؛ راجع المدرسة"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الاتصال الرسمية (cesegypt.com/about/contact-information) بتسمّي «Cairo English School» والعنوان «Mirage City, New Cairo» وتليفون +(202) 2249 0200 — الاسم مطابق.",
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
    "address": "153 زاوية أبو مسلم، أبو الهول، الهرم، الجيزة",
    "phone": "01210588867",
    "lat": 29.9508862,
    "lng": 31.1638329,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d8%a7%d9%8a%d8%ac%d9%84%d8%b2-%d9%84%d9%84%d8%ba%d8%a7%d8%aa-%d8%a7%d9%84%d8%ac%d9%8a%d8%b2%d8%a9-eagles-language-school-giza/",
    "checkedAt": "2026-12-10",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: العنوان من دليل IECF: 153 زاوية أبو مسلم، أبو الهول، الهرم، الجيزة (مصدر غير رسمي مؤرخ؛ دبوس خرائط جوجل في زاوية أبو مسلم يتفق معه). كانت الإحداثيات القديمة أبعد بحوالي 6 كم. يوجد فرع آخر باسم Eagles في العبور، منفصل. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL)، تقريبية على مستوى المبنى.",
    "sourceUrl": "https://www.iecf-edu.com/ar/education/schools?page=136",
    "phones": ["01210588867","01288803957","0233626633"],
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["إنجليزي أمريكي","الإنجليزية","العربية"],
    "gender": "مختلط",
    "certificates": ["ثانوية عامة مصرية"],
    "accreditation": ["American International Accreditation Association-AIAA"],
    "siteTypes": ["ناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2023-09-19",
    "feeInfo": {"from":9000,"currency":"EGP","schoolYear":null,"byGrade":["KG1: 9,000"],"pageLastUpdated":"2023-09-19","status":"last known, confirm with school","notes":["مصروفات العام الدراسى 2023-2024 م"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 9,000 جنيه، العام الدراسي مش منشور على المصدر، آخر تحديث للصفحة 19 سبتمبر 2023). غير مؤكدة؛ راجع المدرسة"
  },
  {
    "id": "rfq-school-e8d395dee962dd0e",
    "name": "مدرسة بيفرلي هيلز الأمريكية (Beverly Hills)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "الجيزة · الشيخ زايد",
    "address": "بيفرلي هيلز، الشيخ زايد، الجيزة",
    "phone": "+201000050431",
    "lat": 30.0568,
    "lng": 30.9465,
    "url": "https://asbhc.edupage.org/",
    "source": "الموقع الرسمي للمدرسة (asbhc.edupage.org)",
    "sourceUrl": "https://asbhc.edupage.org/",
    "checkedAt": "2026-12-10",
    "fieldSources": {
      "phone": {
        "url": "https://asbhc.edupage.org/",
        "checkedAt": "2026-12-09"
      },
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
    "sourceUrl": "https://mhischool.net/",
    "checkedAt": "2026-12-10",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: الصفحة الرسمية (mhischool.net) بتكتب «Manaret Heliopolis International School» وعنوان «Hazem Salah Street, Ext. Mostafa El Nahas, Nasr City, 11351 Cairo» وتليفونات (+2) 224 71 33 32 / (+2) 224 70 04 07 — الاسم والعنوان والأرقام مطابقة للصف.",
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
    },
    "phones": ["+20224713332","0224700407"],
    "stages": ["الإعدادي","الابتدائي","التمهيدي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["الدبلومة الأمريكية","شهادة البكالوريا الدولية - (IB)"],
    "accreditation": ["Cognia","the IB World Organization"],
    "siteTypes": ["إنترناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-10-19",
    "feeInfo": {"from":109000,"currency":"EGP","schoolYear":"2025/2026","byGrade":["Pre-KG: 80,000","KG 1 -2: 109,000","Grade1-6: 126,500","9 - Grade 7: 132,000","American: 150,000"],"pageLastUpdated":"2025-10-19","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي 2026/2025 م","تشمل المصروفات رسوم تعليم فقط","رسوم تقديم 1,000 جنيه مصري","رسوم تسجيل 8,000 جنيه مصري","للمزيد من المعلومات عن المصروفات اضغط هنا..","مصروفات الباص لأقل مسافة 24,000جنيه مصري","مصروفات الكتب 3,000 - 20,000 جنيه مصري","سن القبول لمرحلة التمهيدي (Pre-KG) سنتين و 6 أشهر في شهر أكتوبر"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 109,000 جنيه، للعام الدراسي 2025/2026، آخر تحديث للصفحة 19 أكتوبر 2025). غير مؤكدة؛ راجع المدرسة"
  },
  {
    "id": "rfq-school-0056a10bb6e8197b",
    "name": "مدرسة منارة الفاروق الإسلامية للغات",
    "type": "لغات / خاص",
    "area": "القاهرة · القاهرة الجديدة",
    "address": "قطعة 4، قرية النخيل بجوار أكاديمية الشرطة، التجمع الأول، القاهرة الجديدة",
    "phone": "+20223899107",
    "lat": 30.057741,
    "lng": 31.4173199,
    "url": "https://egyptschools.info/",
    "sourceNote": "رابط الصف على دليل إيجيبت سكولز بيرجع صفحة الدليل الرئيسية مش صفحة المدرسة، فمفيش صفحة تخص الصف تتقرأ 10 ديسمبر 2026",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: العنوان من دليل المدارس: قطعة 4، قرية النخيل بجوار أكاديمية الشرطة، التجمع الأول، القاهرة الجديدة (easyschools وelmasareef، محدثة أكتوبر 2026). كانت الإحداثيات القديمة أبعد شرقًا بحوالي 4.8 كم. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL)، تقريبية على مستوى المبنى.",
    "sourceUrl": "https://elmasareef.com/schools/manaret-al-farouk-new-cairo",
    "gov": "القاهرة",
    "fees": "تحددها المدرسة سنوياً"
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
    "url": "https://egyptschools.info/",
    "sourceNote": "رابط الصف على دليل إيجيبت سكولز بيرجع صفحة الدليل الرئيسية مش صفحة المدرسة، فمفيش صفحة تخص الصف تتقرأ 10 ديسمبر 2026",
    "source": "مفيش مصدر رسمي متاح للمدرسة؛ البيانات جايه من دليل غير رسمي (اتأكدنا 2026-12-06)."
  },
  {
    "id": "rfq-school-d1ec4bc069e98ee3",
    "name": "مدرسة الشويفات الدولية (ISC) — القاهرة الجديدة",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · التجمع الخامس",
    "address": "اللوتس، التجمع الخامس، القاهرة الجديدة",
    "phone": "+20225428777",
    "lat": 30.0019185,
    "lng": 31.4072483,
    "url": "https://isccairo.sabis.net/",
    "checkedAt": "2026-12-10",
    "fieldSources": {
      "phone": {
        "url": "https://isccairo.sabis.net/contact-us",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://isccairo.sabis.net/contact-us",
        "checkedAt": "2026-11-22"
      }
    },
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع المدرسة الرسمي (SABIS) يذكر الحرم في الحي الخامس بالقاهرة الجديدة (Fifth Urban Community). الإحداثيات من دبوس خرائط جوجل (OPERATIONAL) بنفس العنوان، وكانت القديمة أبعد بحوالي 8.4 كم. عنوان الشارع القديم 'اللوتس' غير مؤكد من مصدر رسمي فتُرك كما هو.",
    "sourceUrl": "https://isccairo.sabis.net/",
    "phones": ["+20225428777","01006069008","01006069004","01006069005"],
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["SABIS Diploma","الدبلومة الأمريكية","الشهادة البريطانية - (IG)"],
    "accreditation": ["the SABIS® Educational System™"],
    "siteTypes": ["إنترناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-10-12",
    "feeInfo": {"from":138000,"currency":"EGP","schoolYear":null,"byGrade":["KG 1 - 2: 138,000","Grade 1: 167,700","Grade 6: 185,000","Grade 7: 187,000"],"pageLastUpdated":"2025-10-12","status":"last known, confirm with school","notes":["المصروفات","المدرسية للعام الدراسي 2025-2026 م","تشمل المصروفات رسوم التعليم","كثافة كل فصل حوالي 29 طالب","رسوم الباص 34,000 جنيه مصري حسب المسافة.","سن القبول لمرحلة الحضانة (KG) 3 سنوات و 6 أشهر في 1 أكتوبر","يفتح باب التقديم في شهر نوفمبر","يتم تدريس اللغة الثانية من الصف السادس (Grade 6)"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 138,000 جنيه، العام الدراسي مش منشور على المصدر، آخر تحديث للصفحة 12 أكتوبر 2025). غير مؤكدة؛ راجع المدرسة"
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
    "source": "الموقع الرسمي للمدرسة (bisc.edu.eg)",
    "sourceUrl": "https://www.bisc.edu.eg/",
    "checkedAt": "2026-12-10",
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
    "address": "شارع 9، المعادي، القاهرة",
    "phone": "+20223581200",
    "lat": 29.9612,
    "lng": 31.2584,
    "url": "https://egyptschools.info/",
    "sourceUrl": "https://gani.edu.eg/schools/1774536469754",
    "checkedAt": "2026-12-06"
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
    "sourceUrl": "https://www.stfatima.edu.eg/",
    "checkedAt": "2026-12-10",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: الصفحة الرسمية (stfatima.edu.eg) عنوانها «St Fatima Schools – Nasr City» وبتكتب «66 Ismail El Kabbany St. First District, Nasr City» وتليفون +20 2 22600961 / 22600963 / 22600965 — الاسم والعنوان والأرقام مطابقة للصف.",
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
    },
    "phones": ["+20222600961","0222600963","0222600965"],
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["إنجليزي أمريكي","إنجليزي بريطاني","الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["الدبلومة الأمريكية","الشهادة البريطانية - (IG)","ثانوية عامة مصرية"],
    "accreditation": ["Advancing Excellence In Education Worldwide - ADVANC ED","Britsh Council","Cambridge Assessment International Education","Pearson - Edexcel","وزارة التربية والتعليم"],
    "siteTypes": ["إنترناشونال","ناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2026-02-17",
    "feeInfo": {"from":35100,"currency":"EGP","schoolYear":"2025/2026","byGrade":["Grade 1 - 12: 35,100","بداية مصروفات قسم الانترناشونال: 110,000"],"pageLastUpdated":"2026-02-17","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي 2025 / 2026 م","تشمل المصروفات المدرسية الكتب الدراسية","كثافة الفصل 25 طالب كحد أقصي","رسوم الباص 19,000 جنيه مصري","سن القبول لمرحلة الحضانة 5 سنوات لقسم الناشونال","اجازة المدرسة الأسبوعية يومي الجمعة و الأحد","بداية مصروفات قسم الناشونال"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 35,100 جنيه، للعام الدراسي 2025/2026، آخر تحديث للصفحة 17 فبراير 2026). غير مؤكدة؛ راجع المدرسة"
  },
  {
    "id": "rfq-school-4449211eab9d966b",
    "name": "مدرسة مصر الجديدة النموذجية الرسمية للغات",
    "type": "رسمية لغات (تجريبي)",
    "area": "القاهرة · مصر الجديدة",
    "address": "مصر الجديدة، القاهرة",
    "phone": "0222914553",
    "lat": 30.0912,
    "lng": 31.3245,
    "url": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d9%85%d8%b5%d8%b1-%d8%a7%d9%84%d8%ac%d8%af%d9%8a%d8%af%d8%a9-%d8%a7%d9%84%d8%b1%d8%b3%d9%85%d9%8a%d8%a9-%d9%84%d8%ba%d8%a7%d8%aa/",
    "sourceUrl": "https://egyptschools.info/school/%d9%85%d8%af%d8%b1%d8%b3%d8%a9-%d9%85%d8%b5%d8%b1-%d8%a7%d9%84%d8%ac%d8%af%d9%8a%d8%af%d8%a9-%d8%a7%d9%84%d8%b1%d8%b3%d9%85%d9%8a%d8%a9-%d9%84%d8%ba%d8%a7%d8%aa/",
    "checkedAt": "2026-12-10",
    "stages": ["الإعدادي","الابتدائي","الثانوي","الحضانة"],
    "languages": ["الإنجليزية"],
    "gender": "مختلط",
    "certificates": ["ثانوية عامة مصرية"],
    "accreditation": ["وزارة التربية والتعليم"],
    "siteTypes": ["تجريبية"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-10-14",
    "feeInfo": {"from":2428,"currency":"EGP","schoolYear":"2025/2026","byGrade":["KG 1: 2,428","KG 2: 1,875","الصف الاول الابتدائي حتى السادس الابتدائي: 2,125","الصف الاول والثاني الاعدادي: 2,645","الصف الثالث الاعدادي: 2,445"],"pageLastUpdated":"2025-10-14","status":"last known, confirm with school","notes":["المصروفات المدرسية للعام الدراسي 2026/2025 م","المصروفات من وزارة التربية والتعليم قد تختلف بوجود رسوم اخري بالمدرسة","كثافة الفصول في المدارس الرسمية تصل الي 50 طالب","يفتح التقديم في شهر يونيو","سن القبول من سن 5 سنوات و الأولوية لكبار السن","يشترط في المدارس الرسمية المربع السكني","يتم تدريس اللغة الثانية من الصف الأول الاعدادي"]},
    "fees": "آخر مصروفات معروفة (من موقع egyptschools.info، تبدأ من 2,428 جنيه، للعام الدراسي 2025/2026، آخر تحديث للصفحة 14 أكتوبر 2025). غير مؤكدة؛ راجع المدرسة"
  },
  {
    "id": "rfq-school-0fb40c132cace0c0",
    "name": "مدرسة نيو جينيريشن الدولية (NGIS)",
    "type": "إنترناشونال (أمريكي/بريطاني)",
    "area": "القاهرة · طريق القاهرة الإسماعيلية",
    "address": "الكيلو 27، طريق القاهرة الإسماعيلية الصحراوي، القاهرة",
    "phone": "01006069977",
    "url": "https://ngegypt.net/contact-us/",
    "coordinatesUnavailable": true,
    "sourceUrl": "https://www.ngischools.com/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-fe405e90d7bcd8d9",
    "name": "المدرسة المصرية اليابانية بالحي الثالث — 6 أكتوبر",
    "type": "المدارس اليابانية",
    "area": "الجيزة · 6 أكتوبر",
    "address": "الحي الثالث، مدينة 6 أكتوبر، الجيزة",
    "phone": "",
    "lat": 29.9675,
    "lng": 30.9412,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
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
    "coordinatesUnavailable": true,
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },

  {
    "id": "rfq-school-49beda2777ff47be",
    "name": "مدرسة طيبة الدولية بالمعادي",
    "type": "لغات / خاص",
    "area": "القاهرة · المعادي",
    "address": "طريق المعادي الدائري، القاهرة",
    "phone": "",
    "lat": 29.9766385,
    "lng": 31.3308915,
    "url": "https://www.tiba.school/",
    "sourceNote": "الصفحة (tiba.school) اتفتحت في المتصفح 10 ديسمبر 2026: العنوان «TIBA International School» بس مفيش عليها عنوان ولا تليفون ولا ذكر للمعادي، وصفحة /contact بترجع 404، فالصف لسه من غير قراءة مؤكدة.",
    "fieldSources": {
      "url": {
        "url": "https://www.tiba.school/",
        "checkedAt": "2026-11-22"
      }
    },
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع المدرسة الرسمي يذكر العنوان: شارع السعادة، منطقة المدارس، زهراء المعادي. كانت الإحداثيات القديمة أبعد بحوالي 3.5 كم. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL)، تقريبية على مستوى المبنى.",
    "sourceUrl": "https://www.thebes-school.com/contact.html"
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
    "url": "https://egyptschools.info/",
    "sourceNote": "رابط الصف على دليل إيجيبت سكولز بيرجع صفحة الدليل الرئيسية مش صفحة المدرسة، فمفيش صفحة تخص الصف تتقرأ 10 ديسمبر 2026",
    "source": "مفيش صفحة رسمية بتأكد بيانات المدرسة؛ الأرقام المتداولة غير مؤكدة (اتأكدنا 2026-12-06)."
  },
  {
    "id": "rfq-school-8c97d229312c280e",
    "name": "مدرسة فيكتوريا كوليدج بالإسكندرية",
    "type": "لغات / خاص",
    "area": "الإسكندرية · فيكتوريا",
    "address": "فيكتوريا، الرمل، الإسكندرية",
    "phone": "",
    "lat": 31.2465,
    "lng": 29.9788,
    "url": "https://egyptschools.info/",
    "sourceUrl": "https://gani.edu.eg/schools/1774532549019",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "ejs-sheikh-zayed",

    "name": "المدرسة المصرية اليابانية (الشيخ زايد)",
    "area": "الجيزة · الشيخ زايد - الجيزة",
    "gov": "الجيزة",
    "type": "المدارس اليابانية",
    "fees": "مصروفات الصف والمسار والسنة غير مؤكدة؛ راجع المدرسة",
    "lang": "عربي / إنجليزي + توكاتسو",
    "lat": 30.0365,
    "lng": 30.9852,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "stem-maadi",

    "name": "مدرسة المتفوقين للعلوم والتكنولوجيا (STEM المعادي للبنات)",
    "area": "القاهرة · زهراء المعادي - القاهرة",
    "gov": "القاهرة",
    "type": "مدارس المتفوقين STEM",
    "fees": "1,000 - 5,000 ج/سنة (داخلية)",
    "lang": "إنجليزي (STEM)",
    "lat": 29.9614,
    "lng": 31.3185,
    "url": "https://moe.gov.eg/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "nile-shorouk",

    "name": "مدرسة النيل المصرية الدولية (الشروق)",
    "area": "القاهرة · مدينة الشروق - القاهرة",
    "gov": "القاهرة",
    "type": "مدارس النيل",
    "fees": "42,000 - 55,000 ج/سنة",
    "lang": "شهادة النيل الدولية (CNISE)",
    "lat": 30.1324,
    "lng": 31.6152,
    "url": "https://nes.moe.gov.eg/",
    "source": "الموقع الرسمي موجود لكن مالوش صفحة للفرع، فمفيش صفحة رسمية تتقرأ منها بيانات الفرع (اتأكدنا 2026-12-06)."
  },
  {
    "id": "we-suez",

    "name": "مدرسة WE للتكنولوجيا التطبيقية (السويس)",
    "area": "السويس · عتاقة - السويس",
    "gov": "السويس",
    "type": "مدارس التكنولوجيا التطبيقية",
    "fees": "حكومية مجانية / مصروفات رمزية",
    "lang": "اتصالات وتكنولوجيا معلومات",
    "lat": 29.9674355,
    "lng": 32.4872839,
    "url": "https://moe.gov.eg/",
    "sourceNote": "الصفحة (moe.gov.eg) اتفتحت في المتصفح 10 ديسمبر 2026، بس مفيش عليها ذكر لمدرسة WE السويس، فالاسم مش مطابق ومفيش قراءة للصف.",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع مدارس WE للتكنولوجيا التطبيقية يذكر عنوان فرع السويس: مدينة الشهداء - عتاقة. الإحداثيات من دبوس خرائط جوجل لمدرسة WE بالسويس (OPERATIONAL، السمد - عتاقة) بدل 'حي فيصل'. تقريبية.",
    "sourceUrl": "https://we-ats.com/school-locations/"
  },
  {
    "id": "rfq-school-4b44e22d09c81b9a",
    "name": "المدرسة الأمريكية الدولية (AIS) — أبتاون كايرو، المقطم",
    "gov": "القاهرة",
    "area": "القاهرة · المقطم (أبتاون كايرو)",
    "type": "دولي أمريكي / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0181612,
    "lng": 31.3175203,
    "address": "أبتاون كايرو (إعمار مصر)، المقطم، القاهرة",
    "phone": "+20226174002",
    "url": "https://www.aisegypt.com/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الاتصال الرسمية (aisegypt.com/about/contact-us) بتكتب «The American International School in Egypt, Uptown Cairo, Al Mokattam, Cairo» — الاسم مطابق.",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع المدرسة الرسمي يذكر أن الحرم الرئيسي انتقل من القاهرة الجديدة إلى حرم أبتاون كايرو (إعمار مصر) وافتُتح في سبتمبر 2025، والعنوان البريدي: أبتاون كايرو، المقطم. الإحداثيات من دبوس خرائط جوجل للمدرسة (OPERATIONAL، محور العروبة بالمقطم)، وكانت القديمة في التجمع الخامس. الهاتف في الصف لم يُراجع.",
    "sourceUrl": "https://www.aisegypt.com/admissions/uptown"
  },
  {
    "id": "rfq-school-378383ea7b6b310b",
    "name": "كلية القاهرة الأمريكية (CAC) — المعادي",
    "gov": "القاهرة",
    "area": "القاهرة · المعادي / دجلة",
    "type": "دولي أمريكي / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 29.9617,
    "lng": 31.272,
    "address": "ميدان دجلة، 1 شارع 253، المعادي",
    "phone": "+20227555555",
    "url": "https://www.cacegypt.org/",
    "source": "الموقع الرسمي للمدرسة (cacegypt.org)",
    "sourceUrl": "https://www.cacegypt.org/",
    "checkedAt": "2026-12-10",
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
    "area": "القاهرة · التجمع الخامس",
    "type": "دولي بريطاني / IB",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0085,
    "lng": 31.4302,
    "address": "طريق 17، الحي الأول، المنطقة الثالثة، التجمع الخامس",
    "phone": "+20225657115",
    "url": "https://ncbis.co.uk/",
    "sourceUrl": "https://ncbis.co.uk/",
    "checkedAt": "2026-12-10",
    "fieldSources": {
      "url": {
        "url": "https://ncbis.co.uk/contact/",
        "checkedAt": "2026-11-22"
      }
    },
    "phones": ["+20225657115","0225657120","0225657121"],
    "stages": ["الإعدادي","الابتدائي","التمهيدي","الثانوي","الحضانة"],
    "languages": ["إنجليزي بريطاني"],
    "gender": "مختلط",
    "certificates": ["الشهادة البريطانية - (IG)","شهادة البكالوريا الدولية - (IB)"],
    "accreditation": ["British Schools in the Middle East (BSME)","British Schools Overseas - BSO","Cambridge Assessment International Education","Council of British International Schools (COBIS)","Council of International Schools-CIS","Pearson - Edexcel","the IB World Organization"],
    "siteTypes": ["إنترناشونال"],
    "source": "egyptschools.info",
    "sourceUpdatedAt": "2025-12-04"
  },
  {
    "id": "rfq-school-6bd68ae3401b1a2d",
    "name": "المدرسة الأوروبية بالقاهرة (Europäische Schule)",
    "gov": "القاهرة",
    "area": "القاهرة · التجمع الخامس",
    "type": "دولي ألماني",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0251,
    "lng": 31.4468,
    "address": "شارع الشهيد عاطف السادات، القاهرة الجديدة",
    "phone": "+20225373301",
    "url": "https://www.nawy.com/blog/ar/22251-%D9%85%D8%AF%D8%A7%D8%B1%D8%B3-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D8%B9-%D8%A7%D9%84%D8%AE%D8%A7%D9%85%D8%B3",
    "sourceUrl": "https://europaschulekairo.com/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-8a24c99933187a86",
    "name": "مدرسة كونكورديا الفرنسية الدولية (LIFE)",
    "gov": "القاهرة",
    "area": "القاهرة · التجمع الأول / البنفسج",
    "type": "دولي فرنسي",
    "fees": "تحددها المدرسة سنوياً (الموقع الرسمي)",
    "lat": 30.0452,
    "lng": 31.4615,
    "address": "منطقة البنفسج، التجمع الأول، القاهرة الجديدة",
    "phone": "+20229200101",
    "url": "https://www.nawy.com/blog/ar/22251-%D9%85%D8%AF%D8%A7%D8%B1%D8%B3-%D8%A7%D9%84%D8%AA%D8%AC%D9%85%D8%B9-%D8%A7%D9%84%D8%AE%D8%A7%D9%85%D8%B3",
    "sourceUrl": "https://www.isc.edu.eg/concordia/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-128f34b334392b95",
    "name": "مدرسة أورمان سمارت للغات (Orman Smart School)",
    "gov": "القاهرة",
    "area": "القاهرة · المعادي",
    "type": "لغات / خاص",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.9742,
    "lng": 31.2695,
    "address": "9 شارع النزهة، تقسيم المساحة، المعادي",
    "phone": "+201155509690",
    "url": "https://www.kindaria.com/ar/schools",
    "sourceUrl": "https://www.ormanschools.com/en/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-e565f13a3df410bd",
    "name": "مدرسة ويست كليف الدولية (Westcliff International)",
    "gov": "الجيزة",
    "area": "الجيزة · المريوطية / الهرم",
    "type": "دولي بريطاني / أمريكي",
    "fees": "تحددها المدرسة سنوياً",
    "lat": 29.947588,
    "lng": 31.184687,
    "address": "طريق سقارة المريوطية، الجيزة",
    "phone": "+20233625364",
    "url": "https://www.westcliffschool.com/",
    "source": "الموقع الرسمي للمدرسة (westcliffschool.com)",
    "checkedAt": "2026-12-10",
    "fieldSources": {
      "phone": {
        "url": "https://www.westcliffschool.com/",
        "checkedAt": "2026-11-22"
      },
      "url": {
        "url": "https://www.westcliffschool.com/",
        "checkedAt": "2026-11-22"
      }
    },
    "coordinatesNote": "صُححت 27 نوفمبر 2026: موقع المدرسة يذكر موقعها بالقرب من مخرج سقارة على الطريق الدائري (طريق سقارة، المريوطية). كانت الإحداثيات القديمة أبعد بحوالي 4.2 كم. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL)، تقريبية على مستوى المبنى.",
    "sourceUrl": "https://www.westcliffschool.com/about/faq"
  },
  {
    "id": "rfq-school-3cfd27315ab3f39a",
    "name": "مدرسة الأهرامات للغات — المريوطية الهرم",
    "gov": "الجيزة",
    "area": "الجيزة · المريوطية / الهرم",
    "type": "لغات / خاص",
    "fees": "تحددها المدرسة سنوياً (EgyptSchools.info)",
    "lat": 29.9924,
    "lng": 31.1476,
    "address": "79 شارع محمد متولي الشعراوي، خلف سياج، المريوطية، الهرم",
    "url": "https://egyptschools.info/region/giza/",
    "sourceNote": "رابط الصف على دليل إيجيبت سكولز بيرجع صفحة الدليل الرئيسية مش صفحة المدرسة، فمفيش صفحة تخص الصف تتقرأ 10 ديسمبر 2026",
    "source": "مفيش مصدر رسمي متاح للمدرسة؛ البيانات جايه من دليل غير رسمي (اتأكدنا 2026-12-06)."
  },



  {
    "id": "rfq-school-8d5645efa8ade13b",
    "name": "مدرسة مصر للغات (MLS) — 6 أكتوبر",
    "gov": "الجيزة",
    "area": "الجيزة · 6 أكتوبر / طريق الواحات",
    "type": "لغات / دولي (فرنسي/أمريكي/بريطاني)",
    "fees": "تحددها المدرسة سنوياً (EgyptSchools.info)",
    "lat": 29.9785,
    "lng": 31.031,
    "address": "طريق الواحات، مدينة 6 أكتوبر، الجيزة",
    "url": "https://egyptschools.info/",
    "sourceUrl": "https://mls-egypt.org/",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-6a4b1eb379d33627",
    "name": "المدرسة المصرية اليابانية — التجمع الخامس (القاهرة الجديدة)",
    "gov": "القاهرة",
    "area": "القاهرة · القاهرة الجديدة / التجمع الخامس",
    "type": "المدارس اليابانية",
    "fees": "تحددها الوزارة سنوياً",
    "lat": 29.9899167,
    "lng": 31.4798889,
    "address": "القاهرة الجديدة، جاردينيا هايتس (أبو الهول سابقًا)، جنينة المستثمرين الجنوبية، التجمع الخامس، خلف سور الغابة المتحجرة",
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceNote": "الصفحة (ejs4students.moe.gov.eg) اتفتحت في المتصفح 10 ديسمبر 2026، لكنها صفحة تعريف بالنظام (الرئيسية وصفحة «عن المدارس») ومفيش عليها أسماء فروع ولا عناوين، فالاسم مش مطابق ومفيش قراءة للصف.",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: العنوان من بوابة المدارس المصرية اليابانية الرسمية (جاردينيا هايتس، خلف سور الغابة المتحجرة) بدل 'حي النرجس'. الإحداثيات من دبوس خرائط جوجل (OPERATIONAL) وكانت القديمة أبعد بحوالي 4 كم. تقريبية على مستوى المبنى.",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/"
  },
  {
    "id": "rfq-school-413325b9199fd290",
    "name": "مدرسة المتفوقين STEM — القاهرة الجديدة (التجمع الثالث)",
    "gov": "القاهرة",
    "area": "القاهرة · القاهرة الجديدة / التجمع الثالث",
    "type": "مدارس المتفوقين STEM",
    "fees": "رسوم حكومية رمزية + تأمين اللاب توب",
    "lat": 29.9921,
    "lng": 31.4258,
    "address": "التجمع الثالث، أمام الجامعة الألمانية، القاهرة الجديدة",
    "url": "https://moe.gov.eg/stem/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-6853e04332f2bd88",
    "name": "المدرسة الرسمية الدولية (IPS) — المعادي الجديدة",
    "gov": "القاهرة",
    "area": "القاهرة · المعادي الجديدة / زهراء المعادي",
    "type": "رسمية دولية (IG)",
    "fees": "مصروفات رسمية دولية معتمدة من الوزارة",
    "lat": 29.9685,
    "lng": 31.3042,
    "address": "زهراء المعادي، المعادي الجديدة، القاهرة",
    "url": "https://ips-edu.com/",
    "sourceNote": "الرابط (ips-edu.com) مش بيرد من 10 ديسمبر 2026؛ مفيش صفحة تتقرأ، والصف واقف على آخر نسخة معروفة",
    "source": "مفيش صفحة رسمية بتأكد بيانات المدرسة؛ الأرقام المتداولة غير مؤكدة (اتأكدنا 2026-12-06)."
  },

  {
    "id": "rfq-school-b3c819da476acfbb",
    "name": "مدرسة المتفوقين STEM — 6 أكتوبر (القرية الكونية)",
    "gov": "الجيزة",
    "area": "الجيزة · حدائق أكتوبر / 6 أكتوبر",
    "type": "مدارس المتفوقين STEM",
    "fees": "رسوم حكومية رمزية + تأمين اللاب توب",
    "lat": 29.9330165,
    "lng": 31.0728064,
    "address": "القرية الكونية، حدائق أكتوبر، الجيزة",
    "url": "https://moe.gov.eg/stem/",
    "sourceNote": "الصفحة (moe.gov.eg/stem/) اتفتحت في المتصفح 10 ديسمبر 2026، وهي صفحة الإدارة العامة لمدارس المتفوقين من غير أسماء مدارس ولا عناوين، فالاسم مش مطابق.",
    "coordinatesNote": "صُححت 27 نوفمبر 2026: المدرسة مدرجة في قائمة وزارة التربية والتعليم باسم 6 أكتوبر بنين، وعنوانها المنشور القرية الكونية أمام جامعة زويل (حدائق أكتوبر). الإحداثيات من دبوس خرائط جوجل 'STEM High School for Boys - 6th of October' (OPERATIONAL، حدائق أكتوبر) على بعد حوالي 1.5 كم من مدينة زويل. كانت القديمة أبعد غربًا بحوالي 4 كم. تقريبية.",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf"
  },
  {
    "id": "rfq-school-56d0efd8d0bb7f29",
    "name": "المدرسة الرسمية الدولية (IPS) — حدائق أكتوبر",
    "gov": "الجيزة",
    "area": "الجيزة · حدائق أكتوبر / 6 أكتوبر",
    "type": "رسمية دولية (IG)",
    "fees": "مصروفات رسمية دولية معتمدة من الوزارة",
    "lat": 29.9278,
    "lng": 30.9812,
    "address": "حدائق أكتوبر، الجيزة",
    "url": "https://ips-edu.com/",
    "sourceNote": "الرابط (ips-edu.com) مش بيرد من 10 ديسمبر 2026؛ مفيش صفحة تتقرأ، والصف واقف على آخر نسخة معروفة",
    "source": "مفيش صفحة رسمية بتأكد بيانات المدرسة؛ الأرقام المتداولة غير مؤكدة (اتأكدنا 2026-12-06)."
  },
  {
    "id": "rfq-school-61a2ef02917a8900",
    "name": "المدرسة المصرية اليابانية بأسيوط الجديدة",
    "type": "المدارس اليابانية",
    "area": "أسيوط · أسيوط الجديدة",
    "address": "مدينة أسيوط الجديدة",
    "phone": "+201006984061",
    "lat": 27.28819,
    "lng": 31.27295,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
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
    "url": "https://stemassiut.tech/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-09435fd248e29fc3",
    "name": "مدرسة المتفوقين STEM الإسماعيلية",
    "type": "مدارس المتفوقين STEM",
    "area": "الإسماعيلية",
    "address": "المجمع التعليمي، الإسماعيلية",
    "phone": "+201206869017",
    "lat": 30.62016,
    "lng": 32.23155,
    "url": "https://www.ismailiastemhighschool.org/",
    "sourceUrl": "https://exls.emis.gov.eg/stem.pdf",
    "checkedAt": "2026-12-06"
  },
  {
    "id": "rfq-school-12e6e0af1c89532b",
    "name": "مدرسة النيل المصرية الدولية — فرع المنيا",
    "type": "مدارس النيل",
    "area": "المنيا",
    "address": "أبو فليو، شرق النيل، خلف فندق القوات المسلحة",
    "phone": "+201094920777",
    "lat": 28.08904,
    "lng": 30.77592,
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Minya» في محافظة Minya، وبيانات الفروع على الموقع بتدي تليفون 01094920777 / 0862322300 / 0862332277 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201094920777"
    ],
    "email": "info.mimia@nes.moe.edu.eg"
  },
  {
    "id": "rfq-school-c33fc8188e5415a2",
    "name": "المدرسة المصرية اليابانية بالسلام 2",
    "type": "المدارس اليابانية",
    "area": "السويس · عتاقة",
    "address": "امتداد شارع جمال عبد الناصر بجوار مسجد الرحمة، السلام 2، حي عتاقة، السويس",
    "phone": "",
    "lat": null,
    "lng": null,
    "coordinatesUnavailable": true,
    "url": "https://ejs4students.moe.gov.eg/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-12-06"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «El Sadat» في محافظة Monufia، وبيانات الفروع على الموقع بتدي تليفون 01275931480 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201275931480"
    ],
    "email": "info.sadat@nes.moe.edu.eg"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «New Asyut» في محافظة Asyut، وبيانات الفروع على الموقع بتدي تليفون 01013557229 / 01029533872 / 0882048044 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201029533872",
      "+20882048044"
    ],
    "email": "info.assiut@nes.moe.edu.eg"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Port Saeed» في محافظة Port Said، وبيانات الفروع على الموقع بتدي تليفون 01112684869 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201112684869"
    ],
    "email": "info.portsaid@nes.moe.edu.eg"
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
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Qena» في محافظة Qena، وبيانات الفروع على الموقع بتدي تليفون 01153533455 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "phones": [
      "+201153533455"
    ],
    "email": "info.qena@nes.moe.edu.eg"
  },
  {
    "id": "nes-official-20261122-1",
    "name": "مدرسة النيل المصرية الدولية — فرع الياسمين (القاهرة الجديدة)",
    "type": "مدارس النيل",
    "area": "القاهرة · الياسمين (القاهرة الجديدة)",
    "address": "384 شارع جعفر بن أبي طالب، أول القاهرة الجديدة، الياسمين 4",
    "phone": "+201099549682",
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Jasmine» في محافظة Cairo، وبيانات الفروع على الموقع بتدي تليفون 01099549682 / 01033924458 / 01115726786 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true,
    "phones": [
      "+201099549682",
      "+201115726786"
    ],
    "email": "info.jasmine@nes.moe.edu.eg"
  },
  {
    "id": "nes-official-20261122-2",
    "name": "مدرسة النيل المصرية الدولية — فرع الأندلس (القاهرة الجديدة)",
    "type": "مدارس النيل",
    "area": "القاهرة · الأندلس (القاهرة الجديدة)",
    "address": "حي الأندلس، التجمع الخامس، بجوار كمبوند ميفيدا",
    "phone": "+201144251891",
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «Andalus» في محافظة Cairo، وبيانات الفروع على الموقع بتدي تليفون 01144251891 / 01006345249 / 01144251898 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true,
    "phones": [
      "+201144251891",
      "+201144251898"
    ],
    "email": "info.andalus@nes.moe.edu.eg"
  },
  {
    "id": "nes-official-20261122-3",
    "name": "مدرسة النيل المصرية الدولية — فرع الأقصر (طيبة الجديدة)",
    "type": "مدارس النيل",
    "area": "الأقصر · الأقصر (طيبة الجديدة)",
    "address": "طيبة الجديدة، 620 فدان، الإسكان الاجتماعي، حي الزهور",
    "phone": "+20952210988",
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «New Tiba» في محافظة Luxor، وبيانات الفروع على الموقع بتدي تليفون 01060302980 / 0952210988 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true,
    "phones": [
      "+20952210988",
      "+201149940909"
    ],
    "email": "info.luxor@nes.moe.edu.eg"
  },
  {
    "id": "nes-official-20261122-4",
    "name": "مدرسة النيل المصرية الدولية — فرع أسوان الجديدة",
    "type": "مدارس النيل",
    "area": "أسوان · أسوان الجديدة",
    "address": "أسوان الجديدة، الشارع الخامس بجوار كلية الدراسات الإسلامية للبنات",
    "phone": "+201095910496",
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «New Aswan» في محافظة Aswan، وبيانات الفروع على الموقع بتدي تليفون 01095910496 — الاسم والرقم مطابقين للصف.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true,
    "phones": [
      "+201095910496"
    ],
    "email": "info.aswan@nes.moe.edu.eg"
  },
  {
    "id": "nes-official-20261122-5",
    "name": "مدرسة النيل المصرية الدولية — فرع دمياط الجديدة",
    "type": "مدارس النيل",
    "area": "دمياط · دمياط الجديدة",
    "address": "شارع البحر، حي المتميز، أمام البوابة الجنوبية لدار مصر، دمياط الجديدة",
    "phone": "+201002725062",
    "url": "https://nes.moe.gov.eg/",
    "sourceNote": "قُرئت 10 ديسمبر 2026 في المتصفح: صفحة الفروع الرسمية (nes.moe.gov.eg/Branches) بتسمّي الفرع «NEW Damietta» في محافظة Damietta، وبيانات الفروع على الموقع بتدي تليفون 01002725062. الرقم القديم المسجّل 01001946694 اتغيّر من صفحة الفروع الرسمية في 10 ديسمبر 2026.",
    "fieldSources": {
      "address": {
        "url": "https://nes.moe.gov.eg/NIES/Home/Accredited",
        "checkedAt": "2026-11-28"
      },
      "phone": {
        "url": "https://nes.moe.gov.eg/Branches",
        "checkedAt": "2026-12-10"
      }
    },
    "fees": "مصروفات الصف والسنة غير مؤكدة؛ راجع المدرسة",
    "coordinatesUnavailable": true,
    "phones": [
      "+201002725062"
    ],
    "email": "info.damietta@nes.moe.edu.eg"
  },
  {
    "id": "es-7dd58b6b7857",
    "name": "مدارس فضل الخاصة - Fadl Private School",
    "type": "لغات / خاص",
    "area": "الجيزة · الهرم",
    "address": "4 شارع فضل السيسى متفرع من شارع عثمان محرم، الطالبية، الهرم، الجيزة",
    "phone": "0235637373",
    "phones": [
      "0235637373",
      "01144602424"
    ],
    "fees": "غير مؤكدة. آخر رقم منشور قديم جداً (4,460–4,730 جنيه للعام الدراسي 2016/2017 حسب دليل madaresegypt، غير رسمي)؛ راجع المدرسة",
    "feeInfo": {
      "from": 4460,
      "currency": "EGP",
      "schoolYear": "2016/2017",
      "byGrade": null,
      "pageLastUpdated": null,
      "status": "old (2016/2017), confirm with school",
      "notes": [
        "مدارس خاصة عربي ولغات من رياض الأطفال حتى الثانوية (حسب صفحة المدرسة على فيسبوك)"
      ]
    },
    "lat": 29.9948791,
    "lng": 31.1840056,
    "stages": [
      "الحضانة",
      "الابتدائي",
      "الإعدادي",
      "الثانوي"
    ],
    "languages": [
      "العربية",
      "الإنجليزية"
    ],
    "gender": "غير مؤكد",
    "certificates": null,
    "accreditation": [
      "وزارة التربية والتعليم (معتمدة)",
      "مجموعة إدارة مدارس ٣٠ يونيو"
    ],
    "siteTypes": [
      "خاصة"
    ],
    "url": "https://fadlprivate.com/",
    "source": "الموقع الرسمي fadlprivate.com + خرائط جوجل (Google Maps place ChIJ61AeYGVGWBQREWcqh4xY_No)",
    "sourceUpdatedAt": null,
    "fieldSources": {
      "phone": {
        "url": "https://fadlprivate.com/",
        "checkedAt": "2026-12-09"
      }
    },
    "checkedAt": "2026-12-09",
    "unconfirmed": [
      "المصروفات الحالية",
      "بنين/بنات/مختلط",
      "الشهادات الممنوحة"
    ]
  },
  {
    "id": "ejs-3deb9ceccb95",
    "name": "المدرسة المصرية اليابانية بحلوان - 15 مايو",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "طريق الاوتوستراد - مدينه الابطال - امام مدخل ١٥ مايو",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-8aa486783072",
    "name": "المدرسة المصرية اليابانية بالشروق 4",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "حى النوادى بالقرب من نادى الشروق الرياضى",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-e7f990c2dc9b",
    "name": "المدرسة المصرية اليابانية بالمستقبل",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "مدينة المستقبل المجمع التعليمي",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-62bbaf92e972",
    "name": "المدرسة المصرية اليابانية بالعاصمة الإدارية",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "الحي السكني R2 بالعاصمه الادارية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-fccceb58bc15",
    "name": "المدرسة المصرية اليابانية بزهراء مدينة نصر 2",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "مدينة مساكن الظباط –بجوار مسجد الرحمة المهداه – زهراء مدينة نصر - مدينة نصر – القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-e2a03edb50bd",
    "name": "المدرسة المصرية اليابانية بحدائق الزيتون 1",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "روكسى شارع ترعه الجبل - مقابل قصر القبة - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-faf9d2c2715e",
    "name": "المدرسة المصرية اليابانية ببدر",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "ميدان المدرسة اليابانية بدر متفرع من طريق الفريق سعد الدين الشاذلي - بدر - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-8239f3f69a04",
    "name": "المدرسة المصرية اليابانية بالعباسية",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "العباسية - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true,
    "catchment": "النطاق الجغرافى للمدرسة: العباسية - الويلى - باب الشعرية - باب الفتح - الدراسة - أحمد سعيد - شرق مدينة نصر - صلاح سالم (باتجاه نفق الزهر)"
  },
  {
    "id": "ejs-e667d8393319",
    "name": "المدرسة المصرية اليابانية بالسيدة زينب",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "شارع عبد المجيد اللبان - السيدة زينب - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true,
    "catchment": "النطاق الجغرافى للمدرسة: السيدة زينب - الفسطاط - السيدة عائشة - المنيل - مصر القديمة - البساتين - القلعة - عابدين - الحلمية"
  },
  {
    "id": "ejs-1c0d25bac860",
    "name": "المدرسة المصرية اليابانية بالقصر العيني",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "القصر العيني - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true,
    "catchment": "النطاق الجغرافى للمدرسة: القصر العينى - جاردن سيتى - المنيل بحر - وسط البلد (التحرير) - ماسبيرو - الجزيرة - الاوبرا - البحر الاعظم - ميدان الجيزة - الدقى"
  },
  {
    "id": "ejs-20a87b2f3c35",
    "name": "المدرسة المصرية اليابانية بروض الفرج",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "شارع عبيد - روض الفرج - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true,
    "catchment": "النطاق الجغرافى للمدرسة: روض الفرج - الترعة البولاقية - بولاق أبو العلا - السبتيه - الساحل - المسرة - شبرا - الشربية - الوراق بحر - مساكن امبابة"
  },
  {
    "id": "ejs-390a23d8d35b",
    "name": "المدرسة المصرية اليابانية بغمرة",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "غمرة - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true,
    "catchment": "النطاق الجغرافى للمدرسة: غمرة - السكاكينى - الازبكية - الظاهر بيبرس - رمسيس - امتداد شارع بورسعيد - ترعة الجبل - الخليفة المأمون - مصر الجديدة - الميرالند"
  },
  {
    "id": "ejs-8b2a316c430d",
    "name": "المدرسة المصرية اليابانية بحدائق الزيتون 2",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "الزيتون الغربية - القاهرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-5c690a9bd2b1",
    "name": "المدرسة المصرية اليابانية بكيان سيتي",
    "type": "المدارس اليابانية",
    "area": "القاهرة",
    "address": "كيان سيتي - منطقة كرما 2 - بجوار نادي كرما 2 - بوابة 2",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-90dbd7da2060",
    "name": "المدرسة المصرية اليابانية بكفر طهرمس",
    "type": "المدارس اليابانية",
    "area": "الجيزة",
    "address": "شارع العشرين - فيصل - الجيزة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-c909b5df86a1",
    "name": "المدرسة المصرية اليابانية بالقناطر الخيرية",
    "type": "المدارس اليابانية",
    "area": "القليوبية",
    "address": "طريق القناطر الخيرية - باجور حبيبة - شيرا شهاب",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-f21dc399046e",
    "name": "المدرسة المصرية اليابانية بالمنتزة 1",
    "type": "المدارس اليابانية",
    "area": "الإسكندرية",
    "address": "اخر مدرسة علي اليمين بشارع الجراج ناصية مدرسة الزراعة امام شركة ادفينا ميدان عبد الوهاب الراس السودا",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-0c35911bda01",
    "name": "المدرسة المصرية اليابانية بالمنتزة 2",
    "type": "المدارس اليابانية",
    "area": "الإسكندرية",
    "address": "إدارة المنتزة - أول شارع الجراج متفرع من شارع مصطفى كامل",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-774a5b6eaf0f",
    "name": "المدرسة المصرية اليابانية ببرج العرب 1",
    "type": "المدارس اليابانية",
    "area": "الإسكندرية",
    "address": "الحى السكنى الاول أمام قصر ثقافة برج العرب",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-4953f72027e2",
    "name": "المدرسة المصرية اليابانية ببرج العرب 2",
    "type": "المدارس اليابانية",
    "area": "الإسكندرية",
    "address": "الاسكندرية برج العرب الجديدة الحى الثانى خلف مدرسة الشهيد مهيد الرسمية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-abe50eb3020e",
    "name": "المدرسة المصرية اليابانية بحوش عيسي",
    "type": "المدارس اليابانية",
    "area": "البحيرة",
    "address": "قرية الشعراوي- حوش عيسى- البحيرة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-336d9e729b1d",
    "name": "المدرسة المصرية اليابانية بالدلنجات",
    "type": "المدارس اليابانية",
    "area": "البحيرة",
    "address": "وسط مجمع الإرشاد التعليمى بالدلنجات - مدينة الدلنجات",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-72bf97592bbe",
    "name": "المدرسة المصرية اليابانية بدمياط الجديدة 1",
    "type": "المدارس اليابانية",
    "area": "دمياط",
    "address": "مدينة دمياط الجديدة الحي المتميز بجوار كمبوند دار مصر",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-7e23673f7058",
    "name": "المدرسة المصرية اليابانية بكفر البطيخ",
    "type": "المدارس اليابانية",
    "area": "دمياط",
    "address": "قرية البساتين- مركز كفر البطيخ",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-79c5cfb5a1b2",
    "name": "المدرسة المصرية اليابانية بدمياط الجديدة 2",
    "type": "المدارس اليابانية",
    "area": "دمياط",
    "address": "الحي الرابع - دمياط الجديدة - دمياط",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-9d221e30217c",
    "name": "المدرسة المصرية اليابانية ميت غمر",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "طريق ميت غمر القاهرة – ارض المصانع بجوار المنطقة الاستثمارية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-ba115ddc3c27",
    "name": "المدرسة المصرية اليابانية ببنى عبيد",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "محافظة الدقهلية مركز بني عبيد بجوار استاد بني عبيد الرياضي",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-39bc45d0941b",
    "name": "المدرسة المصرية اليابانية بجمصة",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "جمصة - الدقهلية بجوار مدرسة المتفوقين",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-394a83e1a777",
    "name": "المدرسة المصرية اليابانية بتمي الامديد",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "قرية الربع - تمي الامديد",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-353b52bb885f",
    "name": "المدرسة المصرية اليابانية بطلخا - المنصورة",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "السرايا - دميره - طلخا - الدقهلية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-16fba7ffe384",
    "name": "المدرسة المصرية اليابانية بدكرنس",
    "type": "المدارس اليابانية",
    "area": "الدقهلية",
    "address": "شارع ابو سليمان بجوار التجريبية للغات مدينة دكرنس",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-22ead84fb916",
    "name": "المدرسة المصرية اليابانية بكفر صقر",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "الشرقية - مركز كفر صقر- قرية سنجها (المؤانسة)-الزعاقة",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-733d892445f2",
    "name": "المدرسة المصرية اليابانية بالزقازيق",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "قسم ثاني الزقازيق - حي كفر عبد العزيز - الزقازيق - الشرقية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-3ad18c1e91f1",
    "name": "المدرسة المصرية اليابانية بمدينة العاشر 1",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "المجاورة 37 الحي الخامس - قسم ثان - العاشر من رمضان - الشرقية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-1be7cb77868e",
    "name": "المدرسة المصرية اليابانية بمدينة العاشر 2",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "مجاورة 72 العاشر من رمضان",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-fc6f3b8d3d23",
    "name": "المدرسة المصرية اليابانية بمنيا القمح",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "منيا القمح - الشرقية",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-361f511d655c",
    "name": "المدرسة المصرية اليابانية بطنطا",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "اخر مجمع الجلاء التعليمى",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-7fa5e8f0e72c",
    "name": "المدرسة المصرية اليابانية بسمنود",
    "type": "المدارس اليابانية",
    "area": "الشرقية",
    "address": "محافظة الغربية - سمنود - قرية ميت هاشم - طريق المحلة زفتى",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-a442f1dd92e0",
    "name": "المدرسة المصرية اليابانية ببيلا",
    "type": "المدارس اليابانية",
    "area": "كفر الشيخ",
    "address": "قرية ابشاي- مركز بيلا",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-3af0f42934b0",
    "name": "المدرسة المصرية اليابانية بالحامول",
    "type": "المدارس اليابانية",
    "area": "كفر الشيخ",
    "address": "شارع الشيح - حى حامول العرب - مدينة الحامول",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-a21bc0254aa2",
    "name": "المدرسة المصرية اليابانية بقويسنا",
    "type": "المدارس اليابانية",
    "area": "المنوفية",
    "address": "المنوفية - قويسنا - المنطقة الصناعية - المنطقة الرابعة بجوار مصنع الطوب الرملي",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-f13149aa6125",
    "name": "المدرسة المصرية اليابانية بشبين الكوم 1",
    "type": "المدارس اليابانية",
    "area": "المنوفية",
    "address": "المنوفية - شبين الكوم - نزلة الكوبري العلوي",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-f71d625b5df2",
    "name": "المدرسة المصرية اليابانية بشبين الكوم 2",
    "type": "المدارس اليابانية",
    "area": "المنوفية",
    "address": "خلف كلية التربية الرياضية - شارع حوض النجارة المتفرع من شارع الكليات",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-2c44c166800a",
    "name": "المدرسة المصرية اليابانية بفيصل بالسويس",
    "type": "المدارس اليابانية",
    "area": "السويس",
    "address": "السلام١ بجوار سور الجامعه وخلف المعهد العالي للهندسة - حي فيصل - السويس",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-da385e7a6953",
    "name": "المدرسة المصرية اليابانية بالاسماعيلية",
    "type": "المدارس اليابانية",
    "area": "الإسماعيلية",
    "address": "الاسماعيلية -الكيلو 7- ارض فيديكو",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-1d787c223fa4",
    "name": "المدرسة المصرية اليابانية بالإسماعيلية 2",
    "type": "المدارس اليابانية",
    "area": "الإسماعيلية",
    "address": "الإسماعلية - حى ثانى",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-1de2f3da220c",
    "name": "المدرسة المصرية اليابانية ببورسعيد",
    "type": "المدارس اليابانية",
    "area": "بورسعيد",
    "address": "تقاطع شارع العبور و اسوان امام معمل البرج - حى العرب - بور سعيد",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-48940d3f62eb",
    "name": "المدرسة المصرية اليابانية ببورفؤاد",
    "type": "المدارس اليابانية",
    "area": "بورسعيد",
    "address": "بورسعيد - مدينة بورفؤاد - بجوار مركز شباب سبورتنج",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-9492b831a084",
    "name": "المدرسة المصرية اليابانية بالعريش",
    "type": "المدارس اليابانية",
    "area": "شمال سيناء",
    "address": "مدينة العريش -حي تقسيم ثانى العريش",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-ee3e204a88ee",
    "name": "المدرسة المصرية اليابانية بطور سيناء",
    "type": "المدارس اليابانية",
    "area": "جنوب سيناء",
    "address": "حي النصر - طور سيناء",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-b3e56a090833",
    "name": "المدرسة المصرية اليابانية بشرم الشيخ",
    "type": "المدارس اليابانية",
    "area": "جنوب سيناء",
    "address": "بجوار ارض الجمعية للبناء والاسكان امام جامعة الملك سلمان حى النور - شرم الشيخ",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-e2eca7c0e4f6",
    "name": "المدرسة المصرية اليابانية بمدينة الفيوم",
    "type": "المدارس اليابانية",
    "area": "الفيوم",
    "address": "مدينة الفيوم الجديده طريق اسيوط الغربي",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-420c72abb1f1",
    "name": "المدرسة المصرية اليابانية بمنشأة سنورس",
    "type": "المدارس اليابانية",
    "area": "الفيوم",
    "address": "الفيوم مركز سنورس منشأة طنطاوي مفارق كمال بركات",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-d6e75d78b8aa",
    "name": "المدرسة المصرية اليابانية بمدينة المنيا الجديدة",
    "type": "المدارس اليابانية",
    "area": "المنيا",
    "address": "المنيا الجديدة- الحي الخامس",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-28e5de3fdf05",
    "name": "المدرسة المصرية اليابانية ببنى سويف الجديدة",
    "type": "المدارس اليابانية",
    "area": "بني سويف",
    "address": "بني سويف الجديدة الحي الرابع",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-f3842a19f287",
    "name": "المدرسة المصرية اليابانية بمدينة قنا",
    "type": "المدارس اليابانية",
    "area": "قنا",
    "address": "قنا مساكن عثمان خلف نادى طلائع مينا",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-043ffa064774",
    "name": "المدرسة المصرية اليابانية بطهطا بسوهاج",
    "type": "المدارس اليابانية",
    "area": "سوهاج",
    "address": "ساحل طهطا- طهطا",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-98e3eca5946d",
    "name": "المدرسة المصرية اليابانية بجهينة - سوهاج",
    "type": "المدارس اليابانية",
    "area": "سوهاج",
    "address": "جهينة - سوهاج",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-a79b2761add5",
    "name": "المدرسة المصرية اليابانية بالرديسية",
    "type": "المدارس اليابانية",
    "area": "أسوان",
    "address": "الرديسية قبلي- مركز ادفو",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-11f30e45dd15",
    "name": "المدرسة المصرية اليابانية بحي العقاد",
    "type": "المدارس اليابانية",
    "area": "أسوان",
    "address": "امتداد العقاد بجوار نيابه المرور",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-153af238559c",
    "name": "المدرسة المصرية اليابانية براس غارب",
    "type": "المدارس اليابانية",
    "area": "أسوان",
    "address": "رأس غارب - شارع الحرية خلف بلوكات 48",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-e20d15de1059",
    "name": "المدرسة المصرية اليابانية بالوادي الجديد",
    "type": "المدارس اليابانية",
    "area": "الوادي الجديد",
    "address": "الخارجة - بجوار مركز الاشعاع الحضاري",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-03f68167974a",
    "name": "المدرسة المصرية اليابانية بمرسى مطروح",
    "type": "المدارس اليابانية",
    "area": "مرسى مطروح",
    "address": "حى الكيلو ٧",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  },
  {
    "id": "ejs-3ca10cebabec",
    "name": "المدرسة المصرية اليابانية بالعلمين",
    "type": "المدارس اليابانية",
    "area": "مرسى مطروح",
    "address": "مدينة العلمين الجديدة - حى الاسكان",
    "fees": "غير مؤكد؛ راجع المدرسة أو بوابة المدارس المصرية اليابانية",
    "url": "https://ejs4students.moe.gov.eg/programs/",
    "sourceUrl": "https://ejs4students.moe.gov.eg/programs/",
    "checkedAt": "2026-11-27",
    "coordinatesUnavailable": true
  }
]

export const EDUCATION_GUIDE = [
  {
    id: "age-rules",
    title: "شروط السن الرسمي للقبول (KG1 والصف الأول الابتدائي)",
    points: [
      "رياض الأطفال (رسمي ورسمي لغات): لا يقل سن التقدم عن 4 سنوات، ويتم التنسيق عبر المديرية التعليمية حسب الكثافات (قرار وزاري 154 لسنة 1989). تاريخ احتساب السن (1 أكتوبر) والحد الأقصى غير مؤكدين من صفحة رسمية للوزارة (مذكور في الصحافة فقط).",
      "الصف الأول الابتدائي (المدارس الرسمية): لا يقل السن عن 6 سنوات ولا يزيد عن 9 سنوات (إعلان الوزارة). تاريخ احتساب السن غير مؤكد رسمياً.",
      "(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) المدارس الخاصة والإنترناشونال: تقبل غالباً من 3.5 إلى 4 سنوات لمرحلة Pre-K / KG1 حسب لائحة كل مدرسة.",
      "راجع المديرية التعليمية أو بوابة التقديم الرسمية قبل التقديم."
    ],
    url: "https://moe.gov.eg/ar/what-s-on/news/regis/",
    sourceUrl: "https://moe.gov.eg/ar/what-s-on/news/regis/",
    checkedAt: "2026-11-26",
    unverified: true
  },
  {
    id: "apply-docs",
    title: "أوراق التقديم والتحويل بين المدارس",
    points: [
      "التقديم إلكترونياً عبر بوابة الوزارة (tansikgprim.emis.gov.eg، الخط الساخن 19368)؛ بعد القبول المبدئي يُسلَّم الملف الورقي للمدرسة للقبول النهائي بعد مراجعته.",
      "لو تعذر التسجيل الإلكتروني: مسؤول وحدة المعلومات بالمدرسة يسجّل الرغبة بعد الاطلاع على شهادة الميلاد المميكنة وبطاقة الرقم القومي لولي الأمر (وحكم الولاية التعليمية إن وجد).",
      "القاهرة: تقديم رياض الأطفال 1 إلى 30 يونيو، تعديل الرغبات 1 إلى 15 يوليو، والنتيجة وبيان النجاح والتحويلات على eduserv.cairo.gov.eg (التحويل بعد نتيجة الدور الثاني).",
      "(غير مؤكد رسمياً) عدد الصور وإثبات السكن وطوابع التحويل: اسأل المدرسة أو المديرية."
    ],
    url: "https://emis.gov.eg/",
    sourceUrl: "https://moe.gov.eg/ar/what-s-on/news/regis/",
    checkedAt: "2026-11-26",
    unverified: true
  },
  {
    id: 'ejs-fees-2026',
    title: 'مصاريف المدارس المصرية اليابانية 2026/2027 (رسمي)',
    points: [
      'المصروفات 20,600 جنيه في السنة، من غير الزي والكتب.',
      'بتتدفع على 3 دفعات: خلال أسبوع من القبول، ونوفمبر، ويناير.',
      'الزي إجباري في KG1 والصف الأول والصف الرابع وأولى إعدادي ولكل المستجدين.',
      'الدفع بماكينة POS في المدرسة أو في فرع بنك مصر بإيصال الأصل. الاسترداد حسب المادة 32 من القرار 420.',
      'مواعيد التقديم لعام 2027/2028 لسه ما اتعلنتش رسميا.'
    ],
    url: 'https://ejs4students.moe.gov.eg/disclaimerstudents/',
    sourceUrl: 'https://ejs4students.moe.gov.eg/disclaimerstudents/',
    checkedAt: '2026-11-30'
  },
  {
    id: 'stem-fees-2026',
    title: 'مصاريف STEM ومدرسة عين شمس المتفوقة، دورة 2026/2027 (رسمي)',
    points: [
      'مدرسة عين شمس المتفوقة: مجانية.',
      'STEM حسب نوع مدرسة الإعدادية: رسمي عربي أو أزهري عام 6,000 | رسمي لغات 7,000 | رسمي لغات متميز 8,000.',
      'رسمي عربي بالخارج أو يابانية أو قومي، وخاص عربي وأزهري خاص: 10,000 | رسمي لغات بالخارج أو يابانية أو قومي: 12,000.',
      'خاص لغات وأزهري خاص لغات: نفس رسوم إيصال الصف التاسع.',
      'رسمي دولي (النيل، القومية، IPS): 35,000 | خاص دولي: 50,000.',
      'رسوم التقديم 400 جنيه. التسجيل كان من 27 يوليو 2026 لـ 6 أغسطس 2026 والاختبارات من 15 أغسطس 2026 لـ 20 أغسطس 2026.',
      'ده نداء 2026/2027. نداء 2027/2028 لسه ما اتنشرش.'
    ],
    url: 'https://exls.emis.gov.eg/stem.pdf',
    sourceUrl: 'https://exls.emis.gov.eg/stem.pdf',
    checkedAt: '2026-11-30'
  },
  {
    id: 'ips-kg1-2026',
    title: 'المدارس الرسمية الدولية IPS، KG1 2026/2027 (رسمي)',
    points: [
      'التقديم كان من 8 يناير 2026 لـ 31 يناير 2026 أونلاين بس، والدورة قفلت.',
      'السن في 1 أكتوبر 2026: من 4 لـ 5 سنين.',
      'مصاريف IPS مفيش رقم منشور رسميا، فمش مكتوبة هنا. اسأل المدرسة.'
    ],
    url: 'https://www.ips-schools.com/',
    sourceUrl: 'https://moe.gov.eg/what-s-on/news/for-admiss/',
    checkedAt: '2026-11-30'
  },
  {
    id: 'gov-fees-2026-estimate',
    title: 'مصاريف المدارس الحكومية 2026/2027 (تقدير من خبر واحد)',
    points: [
      'تقدير من المصري اليوم (24 يونيو 2026) عن قرار وزاري 116 في 10 يونيو 2026، ونص القرار الرسمي ما لقيناهوش.',
      'من KG لحد الإعدادي 320 جنيه (255 + 65). ثانوي عام أولى 545، تانية وتالتة 530. ثانوي فني أولى 245 وباقي الصفوف 230.',
      'القسط الأول من 1 أكتوبر 2026 والتاني من 1 فبراير 2027.',
      'مصاريف المدارس الخاصة والدولية 2026/2027: مفيش قرار منشور، والأرقام المتداولة بتتعارض. اسأل المدرسة.'
    ],
    url: 'https://www.almasryalyoum.com/news/details/4300472',
    sourceUrl: 'https://www.almasryalyoum.com/news/details/4300472',
    checkedAt: '2026-11-30',
    unverified: true
  },
  {
    id: 'stem-tech',
    title: 'التقديم لمدارس المتفوقين (STEM) والتكنولوجيا التطبيقية بعد الإعدادية',
    points: [
      '(غير مؤكد) الرقم 98% / 95% قديم ومش لاقيله مصدر رسمي. صفحة exls.emis.gov.eg بتعرض التقديم غير متاح حالياً، والحد الأدنى للمجموع وشروط الدورة الجاية ما اتأكدتش.',
      '(قاعدة قديمة غير مؤكدة من مصدر رسمي حالياً) التكنولوجيا التطبيقية (WE، السويدي، العربي، الضبعة): قبول من مجموع يتراوح غالباً بين 220 و250 درجة مع مقابلة شخصية وكشف طبي.'
    ],
    url: 'https://moe.gov.eg/'
  }
]

export const SCHOOLS_RAW = [...SCHOOLS_BASE_ROWS, ...NURSERIES_GIZA_RAW]

// Duplicate entries of the same school were removed (v2.8.2). Remaining records still need field verification.
const DUPLICATE_SCHOOL_NAMES = new Set(['المدرسة المصرية اليابانية — الشيخ زايد', 'المدرسة المصرية اليابانية بالشيخ زايد', 'المدرسة المصرية اليابانية (الشيخ زايد)', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالمعادي', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM المعادي للبنات)', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM) بالسادس من أكتوبر', 'مدرسة المتفوقين للعلوم والتكنولوجيا (STEM 6 أكتوبر)', 'مدرسة WE للتكنولوجيا التطبيقية (مدينة نصر)', 'مدرسة وي (WE) للتكنولوجيا التطبيقية — مدينة نصر', 'المدرسة المصرية اليابانية — زهراء مدينة نصر', 'مدرسة النيل المصرية الدولية (الشروق)', 'مدرسة النيل المصرية الدولية — فرع الشيخ زايد', 'مدرسة أورمان سمارت للغات — المعادي', 'مدرسة ويست كليف الدولية — المريوطية الهرم', 'مدرسة منارة الفاروق الإسلامية للغات — القاهرة الجديدة'])
export const SCHOOLS = SCHOOLS_RAW.filter(school => !DUPLICATE_SCHOOL_NAMES.has(school.name))

// egyptschools.info rows (831) live in their own file and are bundled as a separate lazy chunk, so the
// ~2MB list is not part of the main bundle. Load it with loadEgyptSchoolsInfo() when the directory opens.
export const SCHOOLS_BASE = SCHOOLS
export const loadEgyptSchoolsInfo = () => import('./schoolsEgyptSchoolsInfo.js').then(m => m.EGYPTSCHOOLS_INFO_RAW)
