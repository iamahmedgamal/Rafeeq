// Production reference content preserved; stable internal center IDs added for existing-record editing.
import { NEW_VISA_RECORDS, VISA_SUPPLEMENTS } from './visaGuidesNov30.js'
import { ABROAD_META } from './abroad.js'
const BASE_VISA_GUIDES = [
  {
    "id": "sa",
    "country": "السعودية",
    "countryEn": "Saudi Arabia",
    "readAt": "2026-11-22",
    "intro": "الشروط بتختلف حسب الغرض والجنسية ومكان التقديم. كل بند مربوط بمصدره، و'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. مش استشارة قانونية.",
    "sources": [
      {
        "id": "mofa-tourist",
        "name": "بوابة الخدمات الوطنية: التأشيرة السياحية (وزارة الخارجية السعودية)",
        "url": "https://my.gov.sa/en/services/319510",
        "kind": "official"
      },
      {
        "id": "mofa-family",
        "name": "بوابة الخدمات الوطنية: تأشيرة زيارة عائلية (وزارة الخارجية السعودية)",
        "url": "https://my.gov.sa/ar/services/18563",
        "kind": "official"
      },
      {
        "id": "visitsaudi",
        "name": "بوابة التأشيرة السياحية الإلكترونية (visa.visitsaudi.com)",
        "url": "https://visa.visitsaudi.com/",
        "kind": "official"
      },
      {
        "id": "umrah-guide",
        "name": "دليل العمرة (وزارة الحج والعمرة السعودية)",
        "url": "https://haj.gov.sa/-/media/Project/HAJJ/PDF-and-FILES/Awareness-Guides/UMRAH-VISIT-GUIDE/English/EN-Umrah-visit-Guide.pdf",
        "kind": "official"
      },
      {
        "id": "wafid-faq",
        "name": "الأسئلة الشائعة لمنصة وافد (الفحص الطبي)",
        "url": "https://wafid.com/en/faq/",
        "kind": "official"
      },
      {
        "id": "wafid-list",
        "name": "دليل وافد الرسمي: المراكز المسجلة في مصر",
        "url": "https://wafid.com/en/medical-center/search/?country=EGY&city=&name=&per_page=50",
        "kind": "official-listing"
      },
      {
        "id": "embassy-eg",
        "name": "سفارة المملكة العربية السعودية في مصر: الخدمات الإلكترونية",
        "url": "https://eg.saudiembassy.sa/en/eServices/Pages/default.aspx",
        "kind": "official"
      },
      {
        "id": "tasheer",
        "name": "فروع تساهيل في مصر (الوكيل المعتمد، موقع الشركة)",
        "url": "https://www.vfctasheel.com/branches",
        "kind": "authorized-agent"
      },
      {
        "id": "mt-reg",
        "name": "لائحة التأشيرة السياحية (وزارة السياحة السعودية، PDF)",
        "url": "https://cdn.mt.gov.sa/mtportal/mt-fe-production/content/policies-regulations/documents/tourism-regulations/Tourist-Visa-Regulations-En-V012.pdf",
        "kind": "official"
      },
      {
        "id": "ksavisa-tourism",
        "name": "منصة KSA Visa (وزارة الخارجية): تفاصيل التأشيرة السياحية",
        "url": "https://ksavisa.sa/visa/tourism/details",
        "kind": "official"
      },
      {
        "id": "ksavisa-umrah",
        "name": "منصة KSA Visa (وزارة الخارجية): تفاصيل تأشيرة العمرة",
        "url": "https://ksavisa.sa/visa/umrah/details",
        "kind": "official"
      },
      {
        "id": "evisa-tc",
        "name": "شروط وأحكام التأشيرة الإلكترونية (visa.visitsaudi.com)",
        "url": "https://visa.visitsaudi.com/Home/TermsConditions",
        "kind": "official"
      },
      {
        "id": "chi",
        "name": "مجلس الضمان الصحي التعاوني: وثيقة تأمين الزوار",
        "url": "https://www.chi.gov.sa/en/Rules/Pages/healthInsurance.aspx",
        "kind": "official"
      },
      {
        "id": "ghc",
        "name": "المجلس الصحي الخليجي: برنامج وافد لفحص الوافدين",
        "url": "https://www.ghc.sa/en/expatriates/",
        "kind": "official"
      },
      {
        "id": "wafid-reg",
        "name": "لائحة الفحص الطبي للوافدين للعمل أو الإقامة في دول الخليج (وافد)",
        "url": "https://wafid.com/static/pdf/Regulations%20of%20Medical%20Examination%20of%20Expatriates%20Coming%20to%20GCC%20States%20for%20Work%20or%20Residence.pdf",
        "kind": "official"
      },
      {
        "id": "wafid-booking",
        "name": "وافد: خيارات حجز الموعد",
        "url": "https://wafid.com/en/book-appointment/",
        "kind": "official"
      },
      {
        "id": "mofa-family-conditions",
        "name": "الخارجية السعودية: شروط طلب الزيارة عند الداعي",
        "url": "https://www.mofa.gov.sa/ar/eservices/Pages/svc13.aspx",
        "kind": "official",
        "checkedAt": "2026-11-22",
        "sourceUpdatedAt": "2024-01-17"
      },
      {
        "id": "hrsd-visa",
        "name": "الموارد البشرية السعودية: طلب المنشأة لإصدار التأشيرات",
        "url": "https://www.hrsd.gov.sa/en/ministry-services/services/%D8%B7%D9%84%D8%A8-%D8%A5%D8%B5%D8%AF%D8%A7%D8%B1-%D8%A7%D9%84%D8%AA%D8%A3%D8%B4%D9%8A%D8%B1%D8%A7%D8%AA",
        "kind": "official",
        "checkedAt": "2026-11-22",
        "sourceUpdatedAt": "2026-09-08"
      },
      {
        "id": "zatca-vat",
        "name": "هيئة الزكاة والضريبة: المعدل العام للقيمة المضافة",
        "url": "https://zatca.gov.sa/en/RulesRegulations/VAT/Pages/About-Vat.aspx",
        "kind": "official",
        "checkedAt": "2026-11-22"
      },
      {
        "id": "nusuk-agent-query",
        "name": "نسك مسار: الاستعلام عن الوكلاء الخارجيين المؤهلين",
        "url": "https://masar.nusuk.sa/landing/services/details/2",
        "kind": "official",
        "checkedAt": "2026-11-22"
      },
      {
        "id": "egypt-umrah-companies",
        "name": "بوابة العمرة المصرية: البحث عن الشركات",
        "url": "https://umrah.eg/companies/list",
        "kind": "official",
        "checkedAt": "2026-11-22"
      },
      {
        "id": "moh-umrah-index",
        "name": "الصحة السعودية: صفحة متطلبات الحج والعمرة",
        "url": "https://www.moh.gov.sa/en/healthawareness/pilgrims-health/pages/default.aspx",
        "kind": "official",
        "checkedAt": "2026-11-22"
      },
      {
        "id": "moh-umrah-1447",
        "name": "مرجع متطلبات العمرة الموسوم 1447هـ (2026)، وليس تأكيدًا لموسم آخر",
        "url": "https://www.moh.gov.sa/en/HealthAwareness/Pilgrims-Health/Documents/Health-Regulations-Umrah-EN.pdf",
        "kind": "official",
        "checkedAt": "2026-11-22",
        "season": "1447H (2026)",
        "currentSeasonVerified": false
      }
    ],
    "types": [
      {
        "id": "tourist",
        "name": "زيارة سياحية (إلكترونية)",
        "eligibility": {
          "text": "قائمة الدول المسموحة للتأشيرة الإلكترونية السياحية المنشورة في شروط وأحكام visa.visitsaudi.com (حوالي 68 دولة) ما فيهاش مصر، فالمصري مش بيطلع له تأشيرة إلكترونية بالجنسية لوحدها. صفحة KSA Visa بتقول إن التأشيرة الإلكترونية أو التأشيرة عند الوصول متاحة كمان لحاملي تأشيرة زيارة شنجن أو أمريكا أو بريطانيا، ولحاملي إقامة دائمة في أمريكا أو الاتحاد الأوروبي أو بريطانيا (والإلكترونية كمان لمقيمي دول الخليج). غير كده: مركز تأشيرات لو موجود، أو التقديم على KSA Visa ثم السفارة السعودية في بلد إقامتك. المصدر قُرئ يوم 2026-11-22 وبيتغير، فاتأكد قبل ما تقدّم",
          "src": [
            "mt-reg",
            "visitsaudi",
            "evisa-tc",
            "ksavisa-tourism"
          ]
        },
        "documents": [
          {
            "text": "جواز سفر ساري 6 شهور على الأقل",
            "src": [
              "mt-reg"
            ]
          },
          {
            "text": "تأمين طبي معتمد في المملكة",
            "src": [
              "mt-reg",
              "chi"
            ]
          },
          {
            "text": "تسجيل عنوان الإقامة داخل المملكة",
            "src": [
              "mt-reg"
            ]
          },
          {
            "text": "البصمة أثناء الطلب أو عند الوصول",
            "src": [
              "mt-reg"
            ]
          },
          {
            "text": "السن 18 سنة أو أكتر، إلا لو معاك وصي أو مرافق آمن",
            "src": [
              "mt-reg"
            ]
          }
        ],
        "steps": [
          {
            "text": "جهّز المستندات قبل الطلب.",
            "src": [
              "mofa-tourist"
            ]
          },
          {
            "text": "املأ طلب التأشيرة بدقة (الأخطاء بتأخر المعالجة) وادفع الرسوم.",
            "src": [
              "mofa-tourist"
            ]
          },
          {
            "text": "تابع حالة الطلب برقم الدعوة أو الطلب.",
            "src": [
              "mofa-tourist"
            ]
          },
          {
            "text": "النتيجة بتوصل على الإيميل، وممكن يتطلب مستندات إضافية أو زيارة السفارة. لو اتخضّ الطلب تقدر تقدّم تاني.",
            "src": [
              "mofa-tourist"
            ]
          }
        ],
        "where": [
          {
            "text": "أونلاين عبر بوابة التأشيرة. الصفحة الرسمية بتذكر مواعيد الفروع 8 ص إلى 5 م من الأحد للخميس.",
            "src": [
              "mofa-tourist"
            ]
          }
        ],
        "costs": [
          {
            "label": "الرسم الأساسي للتأشيرة",
            "amount": "300 ريال سعودي",
            "kind": "base",
            "src": [
              "mt-reg",
              "mofa-tourist"
            ],
            "note": "ده الرسم المحدد بمرسوم ملكي حسب اللائحة."
          },
          {
            "label": "ضريبة القيمة المضافة",
            "unknown": true,
            "kind": "extra",
            "src": [
              "evisa-tc",
              "zatca-vat"
            ],
            "note": "المعدل العام المنشور للضريبة هو 15%، لكن مصدر المعدل مش بيحدد ضريبة منتج التأشيرة أو البنود الخاضعة أو لو السعر شاملها بالفعل. عشان كده مبلغ ضريبة طلبك وإجماليه لسه غير مؤكدين، ويتراجعوا في الطلب النهائي."
          },
          {
            "label": "رسم التأشيرة حسب منصة KSA Visa (رقم تاني من مصدر تاني)",
            "kind": "base",
            "src": [
              "ksavisa-tourism"
            ],
            "note": "صفحة KSA Visa للسياحة (اتقرت 2026-11-26) ما عرضتش أرقام الرسوم، والأرقام اللي اتسجلت قبل كده (80 دولار) ما اتأكدتش منها دلوقتي. صفحة العمرة بتعرض 80 دولار + 10.5 + 10.5 لنوعها هي بس. اتأكد من المنصة قبل الدفع.",
            "unknown": true
          },
          {
            "label": "رسوم خدمات رقمية للتأشيرة (KSA Visa)",
            "kind": "extra",
            "src": [
              "ksavisa-tourism"
            ],
            "note": "صفحة KSA Visa للسياحة (اتقرت 2026-11-26) ما عرضتش أرقام الرسوم، والأرقام اللي اتسجلت قبل كده (10.5 دولار) ما اتأكدتش منها دلوقتي. صفحة العمرة بتعرض 80 دولار + 10.5 + 10.5 لنوعها هي بس. اتأكد من المنصة قبل الدفع.",
            "unknown": true
          },
          {
            "label": "رسوم خدمات رقمية للتأمين (KSA Visa)",
            "kind": "extra",
            "src": [
              "ksavisa-tourism"
            ],
            "note": "صفحة KSA Visa للسياحة (اتقرت 2026-11-26) ما عرضتش أرقام الرسوم، والأرقام اللي اتسجلت قبل كده (10.5 دولار) ما اتأكدتش منها دلوقتي. صفحة العمرة بتعرض 80 دولار + 10.5 + 10.5 لنوعها هي بس. اتأكد من المنصة قبل الدفع.",
            "unknown": true
          },
          {
            "label": "التأمين الطبي الإلزامي",
            "unknown": true,
            "kind": "extra",
            "src": [
              "mt-reg",
              "chi"
            ],
            "note": "إلزامي، ومبلغه ما لقيناهوش في مصدر رسمي."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "الإجمالي غير معروف. الرسم الأساسي لوحده مش كل اللي هتدفعه."
          }
        ],
        "medical": {
          "text": "الفحص الطبي مش مذكور في اللائحة اللي قرأناها (ده مش معناه إنه مش مطلوب). التأمين الطبي إلزامي (فوق).",
          "src": [
            "mt-reg"
          ]
        },
        "caveats": [
          "التأشيرة الإلكترونية صالحة سنة، وأقصى إقامة 3 شهور، ومش بتتمدد.",
          "لو انتهت قبل الدخول لازم تقدّم تاني وتدفع الرسم تاني."
        ],
        "caveatSrc": [
          "evisa-tc"
        ]
      },
      {
        "id": "family",
        "name": "زيارة عائلية (لأقارب مقيم في السعودية)",
        "eligibility": {
          "text": "الشروط التالية تخص طلب الداعي عند الخارجية السعودية، مش كل مستندات إصدار التأشيرة في مصر: للمقيم لازم إقامة سارية من نوع إقامة عمل، مش مرافق. الخدمة تشترط أقارب الدرجة الأولى، ووصفها يذكر الوالدين والزوجة والأبناء. صلاحية الطلب ومستندات الزائر تتأكد بحسب الحالة.",
          "src": [
            "mofa-family-conditions"
          ]
        },
        "documents": [
          {
            "text": "جواز سفر ساري",
            "src": [
              "mofa-family"
            ]
          },
          {
            "text": "صورة شخصية بخلفية بيضاء",
            "src": [
              "mofa-family"
            ]
          },
          {
            "text": "تأمين طبي",
            "src": [
              "mofa-family"
            ]
          },
          {
            "text": "إثبات صلة القرابة",
            "src": [
              "mofa-family"
            ]
          },
          {
            "text": "مستند الدعوة أو الطلب",
            "src": [
              "mofa-family"
            ]
          }
        ],
        "steps": [
          {
            "text": "الداعي يدخل منصة التأشيرات السعودية ويختار خدمات المواطنين والمقيمين ثم طلب زيارة عائلية.",
            "src": [
              "mofa-family"
            ]
          },
          {
            "text": "بيانات النموذج تكون بالعربي، باستثناء أسماء الزائرين غير العرب فتتكتب زي الجواز. التعليمات دي لطلب الداعي الإلكتروني؛ قائمة أوراق الزائر في مصر مسار مختلف.",
            "src": [
              "mofa-family-conditions"
            ]
          },
          {
            "text": "يتعمل التصديق الإلكتروني للنموذج من جهة العمل أو الغرفة التجارية وفق تعليمات الخدمة، مع الاحتفاظ برقم الطلب.",
            "src": [
              "mofa-family-conditions"
            ]
          },
          {
            "text": "بعد موافقة الخارجية يصدر رقم التأشيرة، والزائر يكمل إجراءات السفارة أو القنصلية ويطبع التأشيرة.",
            "src": [
              "mofa-family"
            ]
          }
        ],
        "where": [
          {
            "text": "استكمال إجراءات القنصلية في مصر بيتم عبر فروع تساهيل (الوكيل المعتمد) حسب موقعهم. الفروع المقروءة موجودة تحت.",
            "src": [
              "tasheer",
              "embassy-eg"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم الخدمة المنشور",
            "amount": "300 ريال سعودي",
            "kind": "base",
            "src": [
              "mofa-family"
            ],
            "note": "ده المنشور على صفحة الخدمة العربية (my.gov.sa/ar/services/18563) يوم القراءة. فيه صفحة إنجليزية باسم Family Visit Visa برقم خدمة مختلف (319316) بتكتب التكلفة «متغيرة»، وما اتأكدناش إنها نفس الخدمة، فمش بنقارن بينهم."
          },
          {
            "label": "الإجمالي (مع التأمين وأي رسوم تساهيل أو ضرائب)",
            "unknown": true,
            "kind": "total",
            "note": "غير متاح."
          }
        ],
        "medical": {
          "text": "غير مذكور في الصفحة الرسمية.",
          "src": [
            "mofa-family"
          ]
        },
        "caveats": [
          "مدة الخدمة المنشورة 5 أيام عمل، وده مش ضمان."
        ]
      },
      {
        "id": "umrah",
        "name": "عمرة",
        "eligibility": {
          "text": "دليل وزارة الحج والعمرة بيقول إن كل زائر مسلم محتاج تصريح لأداء العمرة والزيارة بغض النظر عن نوع التأشيرة، ويتاخد حصريًا عبر تطبيق نسك. إصدار التأشيرة بيتم عبر منصة نسك أو منصة التأشيرات أو وكيل خارجي معتمد للدول المؤهلة. طريقة التقديم للمصريين بالتحديد ما اتأكدناش منها من صفحة رسمية.",
          "src": [
            "umrah-guide"
          ]
        },
        "documents": [
          {
            "text": "جواز سفر ساري ووثيقة تأمين وشهادات التطعيم المطلوبة (حسب الدليل الرسمي، من غير تفاصيل الأنواع هنا).",
            "src": [
              "umrah-guide"
            ]
          }
        ],
        "steps": [
          {
            "text": "احجز باقة أو قدّم عبر قناة معتمدة لإصدار التأشيرة، وبعدين استخرج تصريح العمرة من تطبيق نسك قبل التوجه للحرم.",
            "src": [
              "umrah-guide"
            ]
          }
        ],
        "where": [
          {
            "text": "للبحث بنفسك عن وكيل خارجي مؤهل: خدمة الاستعلام الرسمية في نسك مسار، ثم خدمات العمرة واختيار البلد والمدينة والبحث. الاستعلام نفسه بدون رسوم أو مستندات، مش خدمات العمرة أو الباقة. وجود جهة في الدليل مش توصية من رفيق ولا تحقق مستقل من كل برامجها.",
            "src": [
              "nusuk-agent-query"
            ]
          },
          {
            "text": "بوابة العمرة المصرية فيها بحث عن أسماء الشركات وبيانات التواصل. راجع الشركة وبرنامجك قبل التعاقد. الرابط ده مش إثبات إننا راجعنا كل شركة أو حسمنا قواعد الباركود واستثناءاته لموسمك.",
            "src": [
              "egypt-umrah-companies"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم التأشيرة والباقات",
            "unknown": true,
            "note": "غير متاحة من مصدر رسمي مقروء، وبتختلف حسب الباقة."
          },
          {
            "label": "رسم التأشيرة حسب صفحة العمرة في KSA Visa",
            "amount": "80 دولار (قابل للاسترداد حسب الصفحة) + 10.5 + 10.5 دولار رسوم خدمات رقمية غير قابلة للاسترداد",
            "kind": "base",
            "src": [
              "ksavisa-umrah"
            ],
            "note": "قُرئت يوم 2026-11-22. سعر التأمين بيتحدد حسب الشركة وما فيش رقم ثابت. صفحة my.gov.sa/en/services/2691010 لخدمة العمرة كتبت 300 ريال و3 أيام عمل، ودي خدمة منفصلة عن الرقم ده، فمش بنجمعهم. الباقات عبر وكيل معتمد ليها أسعار تانية."
          }
        ],
        "medical": {
          "text": "ملف الصحة السعودية اللي اتقرأ موسوم 1447هـ (2026). يُستخدم كمرجع لموسمه فقط، مش تأكيد لشروط السفر الحالية في نوفمبر 2026 أو شروط 1448هـ. راجع صفحة الوزارة واسأل عن متطلبات موسم رحلتك قبل الحجز؛ أحدث اشتراطات الموسم ورسوم ومراكز التطعيم في مصر لسه غير متحققة هنا.",
          "src": [
            "moh-umrah-index",
            "moh-umrah-1447"
          ]
        },
        "caveats": [
          "صفحة العمرة في KSA Visa (قُرئت 2026-11-22) بتقول إنها متاحة للمسلمين من كل الجنسيات من غير استثناء مذكور لمصر، وإن العمرة متاحة طول السنة ما عدا موسم الحج (من 15 ذو القعدة لحد 15 ذو الحجة). التقديم العادي بيتم عبر نسك ووكيل معتمد، ومسار «العمرة المجاملة» المباشر لمن معاه موافقة سفارة سابقة. تأكد من المصدر قبل ما تقدّم.",
          "الحج له قنوات تانية (البوابة المصرية الموحدة للحج hij.moi.gov.eg) وما اتغطاش هنا."
        ]
      },
      {
        "id": "work",
        "name": "عمل",
        "eligibility": {
          "text": "شروط الأهلية والمستندات التفصيلية لتأشيرة العمل: غير متاحة من مصدر رسمي مقروء عندنا، فمش هنسردها هنا. اسأل صاحب العمل أو فرع تساهيل.",
          "src": []
        },
        "documents": [
          {
            "text": "المستندات التفصيلية: غير متاحة من مصدر رسمي مقروء. اسأل صاحب العمل أو فرع تساهيل.",
            "src": [
              "tasheer"
            ]
          }
        ],
        "steps": [
          {
            "text": "جزء صاحب العمل في السعودية: يدخل حساب المنشأة على قوى للأعمال، ثم خدمات وتأشيرات العمل الفورية، ويحدد نوع التأشيرة. أهلية المنشأة لها شروط مستقلة. الخطوة دي مش بديل عن أوراق المتقدم في مصر، ومش معناها إن التأشيرة أو الكشف أو الإقامة مجانًا.",
            "src": [
              "hrsd-visa"
            ]
          },
          {
            "text": "الفحص الطبي لازم قبل التأشيرة للعمل أو الإقامة. برنامج وافد (المجلس الصحي الخليجي) هو المسؤول، وسفارات وقنصليات دول الخليج بتتحقق من نتيجته قبل إصدار التأشيرة.",
            "src": [
              "ghc",
              "wafid-reg"
            ]
          },
          {
            "text": "احجز من موقع وافد وحدد البلد والمدينة والدولة المسافر لها. إدخال الرقم القومي للمصريين مذكور في الأسئلة الشائعة. تخصيص المركز والموعد بيتوقف على خيار الحجز؛ المميز بيعرض اختيار المركز والتاريخ، فالتوزيع التلقائي مش قاعدة لكل الخيارات.",
            "src": [
              "wafid-faq",
              "wafid-booking"
            ]
          },
          {
            "text": "اطبع القسيمة وروح المركز فورًا، وتابع النتيجة برقم الجواز أو رقم القسيمة.",
            "src": [
              "wafid-faq"
            ]
          },
          {
            "text": "تقديم التأشيرة والبصمة: عبر فروع تساهيل.",
            "src": [
              "tasheer"
            ]
          }
        ],
        "where": [
          {
            "text": "الفحص: مراكز وافد المعتمدة (القائمة تحت). التقديم والبصمة: فروع تساهيل (تحت).",
            "src": [
              "wafid-list",
              "tasheer"
            ]
          }
        ],
        "costs": [
          {
            "label": "حجز وافد العادي",
            "amount": "10 دولارات أمريكية",
            "kind": "appointment",
            "src": [
              "wafid-booking"
            ],
            "note": "موعد أساسي حسب المتاح، بدون تخصيص إضافي. دي رسوم الحجز فقط، مش سعر الفحص أو التأشيرة. الضرائب ورسوم الدفع الإضافية غير موضحة."
          },
          {
            "label": "حجز وافد المميز",
            "amount": "25 دولارًا أمريكيًا",
            "kind": "appointment",
            "src": [
              "wafid-booking"
            ],
            "note": "صفحة الحجز بتعرض اختيار المركز المفضل وتاريخ الموعد. ده خيار بديل للحجز العادي، مش مبلغ يتجمع معاه، ومش سعر الكشف أو إجمالي التأشيرة."
          },
          {
            "label": "سعر الفحص عند المركز",
            "unknown": true,
            "kind": "extra",
            "note": "غير متاح من مصدر رسمي."
          },
          {
            "label": "رسوم التأشيرة والخدمات والإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "غير متاحة."
          }
        ],
        "medical": {
          "text": "اللائحة الخليجية بتغطي الوافدين للعمل أو الإقامة في دول الخليج ومنها السعودية. بعد الفحص، الشهادة بتتقدم للجهة اللي بتصدر التأشيرة. إعادة الحجز بعد شهرين من تاريخ تقرير صالح (الأسئلة الشائعة).",
          "src": [
            "wafid-reg",
            "wafid-faq"
          ]
        },
        "caveats": [
          "صفحة متطلبات تأشيرة العمل الرسمية اللي قرأناها كانت لسفارة السعودية في واشنطن مش القاهرة، فما نقلناهاش."
        ],
        "caveatSrc": [
          "embassy-eg"
        ]
      }
    ],
    "medicalCenters": [
      {
        "name": "AL IKBAL CLINICS",
        "city": "Alexandria",
        "address": "266 ABDELSALAM AREF ST. SIDI BISHR BAHARY.ALEXANDRIA",
        "id": "sa-medical-001"
      },
      {
        "name": "AlEyada check up center",
        "city": "Alexandria",
        "address": "111 ElHorreya Street, Abo Keer Infront of Sporting Club",
        "id": "sa-medical-002"
      },
      {
        "name": "El Shefa Specialized Clinics",
        "city": "Alexandria",
        "address": "25 Victor Amanweel Smouha",
        "id": "sa-medical-003"
      },
      {
        "name": "Ibn Rushed Specialized Clinics",
        "city": "Alexandria",
        "address": "16 Street, 30 Cairo, Sidi Beshar Qebll, Alexandria, Egypt",
        "id": "sa-medical-004"
      },
      {
        "name": "AL EKHWA CLINICS",
        "city": "Cairo",
        "address": "7 KORNICHE EL NILE ST. MAADI",
        "id": "sa-medical-005"
      },
      {
        "name": "AL FATMIA CLINICS",
        "city": "Cairo",
        "address": "8 MOHAMED EL GHAZALY ST. FROM MOSADDAK ST. DOKKI",
        "id": "sa-medical-006"
      },
      {
        "name": "ALHORREYA CLINICS",
        "city": "Cairo",
        "address": "9 Ahmed Khallaf street.Dokki off Alahrar st.",
        "id": "sa-medical-007"
      },
      {
        "name": "ALbaraa Clinic",
        "city": "Cairo",
        "address": "25, Oman Street, CallZ Telecom, Dokki, Giza, 12615, Egypt 25, Oman street , Mohy el din abu el ezz , dokki , giza",
        "id": "sa-medical-008"
      },
      {
        "name": "Ahl El Teb Center",
        "city": "Cairo",
        "address": "25 Bayoumy Nassar Srreet. Heliopolis",
        "id": "sa-medical-009"
      },
      {
        "name": "Al Ensan Check Up Center",
        "city": "Cairo",
        "address": "74 Elnozha Street Heliopolis",
        "id": "sa-medical-010"
      },
      {
        "name": "Al Hussin Check Up Clinics",
        "city": "Cairo",
        "address": "7 Ibn Hany Al Andalosi st.",
        "id": "sa-medical-011"
      },
      {
        "name": "Al Maamoun Checkup Center",
        "city": "Cairo",
        "address": "68 EL KHALIFA EL MAAMOUN STREET , HELIOPOLIS , CAIRO ,EGYPT",
        "id": "sa-medical-012"
      },
      {
        "name": "Al Mubasher Specialized Clinics",
        "city": "Cairo",
        "address": "12 mostafa ElNahaas, St. Sixth region, Nasr City, Cairo. Egypt",
        "id": "sa-medical-013"
      },
      {
        "name": "AlAmal Hospital",
        "city": "Cairo",
        "address": "Building # 98, Gameit Eldewal Alarabeia Street, Giza AlMohanddesin, Cairo.",
        "id": "sa-medical-014"
      },
      {
        "name": "AlGazera Clinic",
        "city": "Cairo",
        "address": "5 Qasim Street, Dokki, Cairo Egypt.",
        "id": "sa-medical-015"
      },
      {
        "name": "AlNasr Hospital (Medical Center for Employment Screening)",
        "city": "Cairo",
        "address": "6 IBN HANY EL ANDALUSY STREET , FROM TAYARAN STREET BEHIND RABAA EL ADAWEYA MOSQUE ,NASR CITY ,CAIRO ,EGYPT",
        "id": "sa-medical-016"
      },
      {
        "name": "AlSafa Hospital",
        "city": "Cairo",
        "address": "5 Al-Koroum Street, Mohandessine,Cairo,Egypt",
        "addressSource": "wafid-list",
        "addressCheckedAt": "2026-11-22",
        "id": "sa-medical-017"
      },
      {
        "name": "AlSalam International Hospital",
        "city": "Cairo",
        "address": "43",
        "id": "sa-medical-018"
      },
      {
        "name": "Alfa Scan",
        "city": "Cairo",
        "address": "Heliopolis, 73 Merghany Street, Cairo Egypt",
        "id": "sa-medical-019"
      },
      {
        "name": "Almadina Algadida Center",
        "city": "Cairo",
        "address": "11 Alsaad Elali St, DokiGiza, Cairo Egypt",
        "id": "sa-medical-020"
      },
      {
        "name": "Almasar Specialized Clinics",
        "city": "Cairo",
        "address": "108 Makram Obeid, st. Nasr City, Cairo, Egypt",
        "id": "sa-medical-021"
      },
      {
        "name": "Almokhtabar Diagnostic Center & Poly Clinics",
        "city": "Cairo",
        "address": "64,Gameat ElDowal Al Arabia St. Mohandessin, Aljizah.",
        "id": "sa-medical-022"
      },
      {
        "name": "Almokhtabar Diagnostic Center & Poly Clinics",
        "city": "Cairo",
        "address": "64, Hassan El Maamoun Street, Nasr City, Cairo, , Egypt",
        "id": "sa-medical-023"
      },
      {
        "name": "Almokhtabar Diagnostic Center & Poly Clinics",
        "city": "Cairo",
        "address": "5 king Fisal Street Giza",
        "id": "sa-medical-024"
      },
      {
        "name": "Alula Specialized Clinics",
        "city": "Cairo",
        "address": "47 FARID STREET OFF ELOROUBA ST HELIOPOLIS BEHIND MERIDIAN HOTEL HELIOPOLIS",
        "id": "sa-medical-025"
      },
      {
        "name": "Diagnostic Star Centre",
        "city": "Cairo",
        "address": "11 Abdullah Alkateb st. Dokki , AlGeza , Cairo . Egypt",
        "id": "sa-medical-026"
      },
      {
        "name": "El Galala Specialized Clinics",
        "city": "Cairo",
        "address": "54",
        "id": "sa-medical-027"
      },
      {
        "name": "Elaj Hospital",
        "city": "Cairo",
        "address": "6/8 Elgesh Street from Altaqa Street Nasr city opposite to Nissan Auto Egypt",
        "id": "sa-medical-028"
      },
      {
        "name": "Enaya Diagnostic Clinics",
        "city": "Cairo",
        "address": "13 26th of July st. Lebanon Sq. Mohandessien, Cairo Egypt",
        "id": "sa-medical-029"
      },
      {
        "name": "Gold Specialized Center",
        "city": "Cairo",
        "address": "59 sairy St. Mohandesin",
        "id": "sa-medical-030"
      },
      {
        "name": "Hayatt clinic",
        "city": "Cairo",
        "address": "6 nabil el waked, Dokki , giza",
        "id": "sa-medical-031"
      },
      {
        "name": "Icon Clinic",
        "city": "Cairo",
        "address": "52, Al Thawra Street, Dokki, Giza, 12615, Egypt",
        "id": "sa-medical-032"
      },
      {
        "name": "MISR ELOROUBA SPECIALIZED CLINICS",
        "city": "Cairo",
        "address": "13 BOULES HANNA STREET_DOKKI",
        "id": "sa-medical-033"
      },
      {
        "name": "Makkah Medical Center",
        "city": "Cairo",
        "address": "8 Abdelqawi Shams El Din St. OFF EL SADD EL AALY STREET Dokki, Cairo Egypt.",
        "id": "sa-medical-034"
      },
      {
        "name": "Middle East Clinic",
        "city": "Cairo",
        "address": "34, Ali Al Hademi Street, Awlad Alam, Dokki, Giza, 12615, Egypt 52A Al Thawraa Street, Dokki , Giza , Egypt",
        "id": "sa-medical-035"
      },
      {
        "name": "Nour Al Sadeek Check Up Center",
        "city": "Cairo",
        "address": "94, Al Nozha Street, Heliopolis, Cairo, 11736, Egypt ALNOZHA",
        "id": "sa-medical-036"
      },
      {
        "name": "SEHA SPECIALIZED CLINICS",
        "city": "Cairo",
        "address": "6 EL NOZHA ST. ARD EL GULF. HELIOPLIS",
        "id": "sa-medical-037"
      },
      {
        "name": "SUN SPECIALIZED CLINICS",
        "city": "Cairo",
        "address": "SUN MALL ALTAWFIK, IN FRONT OF THE ARMED FORCES CLUBS AND HOTELS, NASR CITY, CAIRO, EGYPT",
        "id": "sa-medical-038"
      },
      {
        "name": "The Clinic Checkup Center",
        "city": "Cairo",
        "address": "7 IBNHANI EL ANDALUSY STREET , OFF TAYRAN STREET ,NASR CITY ,CAIRO ,EGYPT",
        "id": "sa-medical-039"
      },
      {
        "name": "platinum specialized clinics",
        "city": "Cairo",
        "address": "8, Medhat Abd Al Hamid Street, Meet Oqba, Giza, 12657, Egypt",
        "id": "sa-medical-040"
      },
      {
        "name": "ALTHEKA ALHADISA CLINICS",
        "city": "Cairo",
        "address": "10, Ibn Yaacoub Street, Heliopolis, Al-Zaitoun, Cairo, 11774, Egypt",
        "addressSource": "wafid-list",
        "addressCheckedAt": "2026-11-22",
        "sourceAddressLine2": "1 FAHMY BEK FROM AL KHALIFA AL MAAMOUN STREET, MASR ELGDEDA, CAIRO, EGYPT",
        "addressNote": "الدليل بيعرض سطر عنوان إضافي. أكد عنوان الزيارة من المركز قبل الذهاب.",
        "id": "sa-medical-041"
      },
      {
        "name": "Medic center",
        "city": "Cairo",
        "address": "9, Ahmed Al Dardiri Street, El Golf, Nasr City, Cairo, 11765, Egypt",
        "addressSource": "wafid-list",
        "addressCheckedAt": "2026-11-22",
        "sourceAddressLine2": "gulf area",
        "addressNote": "الدليل بيعرض سطر عنوان إضافي. أكد عنوان الزيارة من المركز قبل الذهاب.",
        "id": "sa-medical-042"
      }
    ],
    "visaCenters": [
      {
        "name": "تساهيل الشيخ زايد",
        "address": "الشيخ زايد هايبر وان - شارع الغول - رقم المبني 624 - امام بوابه 3 كمبوند رويال ستي",
        "id": "sa-visa-001"
      },
      {
        "name": "تساهيل القطاميه",
        "address": "الطابق الأرضي، مول كريستال بلازا، الطريق الدائري، القطامية - القاهرة بعد كارفور المعادي",
        "id": "sa-visa-002"
      },
      {
        "name": "تساهيل المهندسين",
        "address": "347 شارع السودان نهايه شارع احمد عرابي - قريبه من مكتب توثيقات الخارجيه المصريه",
        "id": "sa-visa-003"
      },
      {
        "name": "تساهيل الاسكندريه",
        "address": "سموحة، كوبري 14 مايو، بجواز نادي النصر، برج سموحة جراند، الإسكندرية",
        "id": "sa-visa-004"
      },
      {
        "name": "تساهيل طنطا",
        "address": "شارع أبو بكر الصديق وشارع المأمون البحري، على التقاطع مع شارع النحاس والفتح، طنطا",
        "id": "sa-visa-005"
      },
      {
        "name": "تساهيل سوهاج",
        "address": "33 شارع الجمهورية، سوهاج",
        "id": "sa-visa-006"
      }
    ],
    "visaCentersNote": "الصفحة بتسمّي فروعًا تانية (مثل المنيا) ما قرأناش عناوينها. مواعيد التقديم المنشورة: من الأحد للخميس، 9 ص إلى 5 م."
  },
  {
    "id": "ae",
    "country": "الإمارات",
    "countryEn": "United Arab Emirates",
    "readAt": "2026-11-22",
    "intro": "الجواز المصري العادي: مصر مش مذكورة بالاسم في الصفحات اللي قرأناها، فاسأل شركة الطيران أو الجهة الراعية أو سفارة الإمارات هل محتاج تأشيرة مسبقة قبل ما تحجز. طريقة التقديم بتختلف حسب الغرض: الجهة الراعية (طيران، فندق، مكتب سياحة)، أو قريب مقيم، أو صاحب العمل، أو الجامعة. الحالات الفردية والاستثناءات مش متغطية.",
    "sources": [
      {
        "id": "mohre-work",
        "name": "وزارة الموارد البشرية والتوطين: إصدار تصريح عمل جديد من الخارج (خدمة للمنشآت)",
        "url": "https://www.mohre.gov.ae/en/services/recruiting-a-worker-from-overseas-2022",
        "kind": "official"
      },
      {
        "id": "gdrfa-student",
        "name": "إقامة وشؤون الأجانب دبي: إصدار إقامة لطالب",
        "url": "https://www.gdrfad.gov.ae/en/services/f52024e0-b812-11ed-5210-4cd98f768936",
        "kind": "official"
      },
      {
        "id": "gdrfa-5y",
        "name": "إقامة وشؤون الأجانب دبي: إصدار تأشيرة سياحة متعددة الدخول (5 سنين)",
        "url": "https://gdrfad.gov.ae/en/services/7fe37963-b7f8-11ed-5210-4cd98f768936",
        "kind": "official"
      },
      {
        "id": "uae-tourist",
        "name": "بوابة حكومة الإمارات: التأشيرة السياحية",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/types-of-visas/tourist-visa",
        "kind": "official"
      },
      {
        "id": "uae-need-visa",
        "name": "بوابة حكومة الإمارات: هل محتاج تأشيرة",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/do-you-need-an-entry-permit-or-a-visa-to-enter-the-UAE",
        "kind": "official"
      },
      {
        "id": "gdrfa-tourist",
        "name": "الإقامة وشؤون الأجانب دبي: تأشيرة سياحة دخول واحد",
        "url": "https://gdrfad.gov.ae/en/services/f9e586fe-0642-11ec-0320-0050569629e8",
        "kind": "official"
      },
      {
        "id": "mofa-cairo",
        "name": "سفارة الإمارات في القاهرة (وزارة الخارجية الإماراتية)",
        "url": "https://www.mofa.gov.ae/en/missions/cairo",
        "kind": "official"
      },
      {
        "id": "uae-work",
        "name": "بوابة حكومة الإمارات: تأشيرة العمل",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/residence-visas/residence-visa-for-working-in-the-uae",
        "kind": "official"
      },
      {
        "id": "uae-transit",
        "name": "بوابة حكومة الإمارات: تأشيرة الترانزيت",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/types-of-visas/transit-visa",
        "kind": "official"
      },
      {
        "id": "uae-where",
        "name": "بوابة حكومة الإمارات: قنوات التقديم على التأشيرة",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/Apply-and-track-visa/where-to-apply-for-entry-permits-or-visas",
        "kind": "official"
      },
      {
        "id": "gdrfa-jobcontract",
        "name": "الإقامة وشؤون الأجانب دبي: تأشيرة دخول بعقد عمل",
        "url": "https://www.gdrfad.gov.ae/en/services/d551ce6f-52e8-11ea-0320-0050569629e8",
        "kind": "official"
      },
      {
        "id": "uae-joboffer",
        "name": "بوابة حكومة الإمارات: عرض العمل وإجراءات التوظيف",
        "url": "https://u.ae/en/information-and-services/jobs/sector-of-employment/employment-in-the-private-sector/job-offers-and-the-employment-process",
        "kind": "official"
      },
      {
        "id": "dubaiae-visa",
        "name": "بوابة دبي الرسمية: هل محتاج تأشيرة لدخول دبي",
        "url": "https://www.dubai.ae/visit/planning/do-you-need-a-visa",
        "kind": "official"
      },
      {
        "id": "gdrfa-visit",
        "name": "الإقامة وشؤون الأجانب دبي: تأشيرة زيارة قريب أو صديق",
        "url": "https://www.gdrfad.gov.ae/en/services/d551ce89-52e8-11ea-0320-0050569629e8",
        "kind": "official"
      },
      {
        "id": "dubaiae-medical",
        "name": "بوابة دبي الرسمية: فحص اللياقة الطبية للإقامة",
        "url": "https://www.dubai.ae/living/healthcare/medical-fitness-for-residence-visa",
        "kind": "official"
      },
      {
        "id": "uae-family",
        "name": "بوابة حكومة الإمارات: إقامة أفراد الأسرة",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/types-of-visas/residence-visa/residence-visa-for-family-members",
        "kind": "official"
      },
      {
        "id": "dubaihealth-centers",
        "name": "Dubai Health: قائمة مراكز اللياقة الطبية في دبي",
        "url": "https://dubaihealth.ae/medical-fitness-centers",
        "kind": "official-listing"
      },
      {
        "id": "emirates-visa",
        "name": "طيران الإمارات: معلومات تأشيرة الإمارات (خدمة طيران معتمدة)",
        "url": "https://www.emirates.com/ae/english/before-you-fly/visa-passport-information/uae-visa-information/",
        "kind": "authorized-agent"
      },
      {
        "id": "adro-visas",
        "name": "مكتب أبوظبي للمقيمين: التأشيرات",
        "url": "https://adro.gov.ae/en/Visas",
        "kind": "official"
      },
      {
        "id": "uae-provisions",
        "name": "بوابة حكومة الإمارات: الأحكام العامة للإقامة (المصدر ICP)",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/Visa-information/general-provisions-for-the-residence-visa",
        "kind": "official"
      },
      {
        "id": "gdrfa-transit",
        "name": "الإقامة وشؤون الأجانب دبي: تأشيرة ترانزيت 48/96 ساعة",
        "url": "https://www.gdrfad.gov.ae/en/services/ee043e3c-5c61-11ea-0320-0050569629e8",
        "kind": "official"
      },
      {
        "id": "gdrfa-visit-how",
        "name": "الإقامة وشؤون الأجانب دبي: إزاي تقدم على تأشيرة زيارة",
        "url": "https://gdrfad.gov.ae/en/node/2091",
        "kind": "official"
      },
      {
        "id": "uae-student",
        "name": "بوابة حكومة الإمارات: إقامة الدراسة",
        "url": "https://u.ae/en/information-and-services/visa-and-emirates-id/types-of-visas/residence-visa-for-studying-in-the-uae",
        "kind": "official"
      },
      {
        "id": "egypt-consulate-dubai",
        "name": "القنصلية المصرية في دبي: الأسئلة الشائعة (وزارة الخارجية المصرية)",
        "url": "https://cs.mfa.gov.eg/en/DUB/faq",
        "kind": "official"
      },
      {
        "id": "dubaihealth-exam",
        "name": "دبي الصحية: فحص اللياقة للإقامة",
        "url": "https://dubaihealth.ae/service/medical-fitness-exam",
        "kind": "official",
        "checkedAt": "2026-11-22"
      },
      {
        "id": "dubaihealth-packages",
        "name": "دبي الصحية: باقات فحص اللياقة",
        "url": "https://dubaihealth.ae/documents/d/dubai-health/medical-fitness-packages",
        "kind": "official",
        "checkedAt": "2026-11-22"
      }
    ],
    "types": [
      {
        "id": "tourist",
        "name": "سياحة (30 أو 60 يوم)",
        "eligibility": {
          "text": "التأشيرة السياحية بتتقدم عن طريق جهة راعية (طيران إماراتي أو فندق أو مكتب سياحة مرخص). الصفحات الرسمية اللي قرأناها ما ذكرتش مصر بالاسم لا في قوائم التأشيرة عند الوصول ولا غيرها، وما نقدرش نحسم شرط المصري منها. اتأكد من شركة الطيران أو الجهة الراعية أو سفارة الإمارات قبل الحجز.",
          "src": [
            "uae-tourist",
            "gdrfa-tourist",
            "emirates-visa",
            "dubaiae-visa"
          ]
        },
        "documents": [
          {
            "text": "صورة شخصية.",
            "src": [
              "gdrfa-tourist"
            ]
          },
          {
            "text": "صورة الجواز، ساري 6 شهور على الأقل.",
            "src": [
              "gdrfa-tourist"
            ]
          },
          {
            "text": "تذكرة طيران للخروج من الإمارات أو متابعة الرحلة.",
            "src": [
              "gdrfa-tourist"
            ]
          },
          {
            "text": "تأمين طبي ساري داخل الإمارات.",
            "src": [
              "gdrfa-tourist"
            ]
          },
          {
            "text": "لو بتقدم عن طريق طيران الإمارات: حجز فندق مؤكد لكل مدة الإقامة أو عقد إيجار باسم قريب (أب، أم، أخ، أخت) لو هتقيم عنده، وتذكرة إمارات أو رحلة مشتركة كودها EK.",
            "src": [
              "emirates-visa"
            ]
          }
        ],
        "steps": [
          {
            "text": "التقديم بيكون عن طريق جهة سياحية: شركة طيران إماراتية، أو فندق هتقيم فيه، أو مكتب سياحة مرخص. المكاتب السياحية المعتمدة في الإمارة هي الوحيدة اللي تقدر تصدر النوع ده من التأشيرة.",
            "src": [
              "uae-tourist",
              "gdrfa-tourist",
              "dubaiae-visa"
            ]
          },
          {
            "text": "سفارات الإمارات مش بتطلع تأشيرات سياحة. متبعتش فلوس أو صور مستندات لأي مكتب غير لما تتأكد إنه مرخص، وممكن تسأل سفارة الإمارات في بلدك للتحقق.",
            "src": [
              "uae-tourist"
            ]
          },
          {
            "text": "لو مسافر إمارات، ممكن تقدم أونلاين من Manage your booking بعد ما تحجز التذكرة، وبتدفع رسوم معالجة VFS. قدّم قبل الوصول بـ 4 أيام عمل دولية على الأقل.",
            "src": [
              "emirates-visa"
            ]
          }
        ],
        "where": [
          {
            "text": "شركات الطيران الإماراتية (الإمارات، الاتحاد، فلاي دبي)، أو الفنادق، أو مكاتب السياحة المرخصة، أو القنوات الرقمية للإقامة وشؤون الأجانب دبي (GDRFA) والهيئة الاتحادية للهوية والجنسية (ICP) عن طريق الجهة الراعية.",
            "src": [
              "uae-tourist",
              "uae-where"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم تأشيرة سياحة 30 يوم (GDRFA دبي)",
            "amount": "AED 200",
            "src": [
              "gdrfa-tourist"
            ],
            "note": "يضاف ضريبة قيمة مضافة 5%. مفيش ضمان مالي على النوع ده.",
            "kind": "base"
          },
          {
            "label": "رسوم تأشيرة سياحة 60 يوم (GDRFA دبي)",
            "amount": "AED 300",
            "src": [
              "gdrfa-tourist"
            ],
            "note": "يضاف ضريبة قيمة مضافة 5%. لو الشخص جوه الإمارات بتضاف رسوم: درهم المعرفة 10 + درهم الابتكار 10 + رسوم داخل الدولة 500.",
            "kind": "base"
          },
          {
            "label": "سعر طيران الإمارات: سياحة دخول واحد 30 يوم",
            "amount": "US$90",
            "src": [
              "emirates-visa"
            ],
            "note": "شامل الضريبة حسب صفحة الطيران، وبيضاف رسوم معالجة VFS للتقديم الأونلاين. التمديد US$230.",
            "kind": "base"
          },
          {
            "label": "سعر طيران الإمارات: سياحة دخول واحد 60 يوم",
            "amount": "US$177",
            "src": [
              "emirates-visa"
            ],
            "note": "شامل الضريبة حسب صفحة الطيران. دخول متعدد 60 يوم US$231.",
            "kind": "base"
          }
        ],
        "medical": {
          "text": "الصفحات اللي اتقريت عن التأشيرة السياحية ما ذكرتش أي فحص طبي؛ ده معناه إن المصادر ما قالتش، مش تأكيد إن مفيش شرط. اللي مؤكد من المصادر إن فحص اللياقة الطبية مطلوب للإقامة (شغل، أسرة، دراسة) لمن سن 18 فأكتر.",
          "src": [
            "gdrfa-tourist",
            "dubaiae-medical",
            "uae-family"
          ]
        },
        "caveats": [
          "أرقام GDRFA وأرقام شركات الطيران لمنتجات ومصادر مختلفة. الإجمالي النهائي غير معروف.",
          "GDRFA بتوضح إن إجمالي المبلغ ممكن يزيد أو يقل حسب ظروف الحالة.",
          "إصدار التأشيرة مش ضمان للدخول؛ الدخول بيرجع لموافقة سلطات الهجرة.",
          "غرامة تجاوز المدة: الهيئة الاتحادية للهوية والجنسية (ICP) وحّدت الغرامة على 50 درهم عن كل يوم لكل أنواع تأشيرات الزيارة والسياحة والإقامة. صفحة مكتب أبوظبي للمقيمين لسه بتعرض رقم مختلف (100 درهم يوميًا بعد 10 أيام) ويبدو إنه أقدم من التوحيد؛ الجهة المالكة للقرار هي ICP، فالرقم المعتمد 50 درهم يوميًا مع مراجعة ICP أو GDRFA عند الحالة الفعلية."
        ]
      },
      {
        "id": "tourist-multi-5y",
        "name": "سياحة متعددة الدخول 5 سنين",
        "eligibility": {
          "text": "تأشيرة سياحة متعددة الدخول لمدة 5 سنين بكفالة ذاتية، متاحة لكل الجنسيات. كل زيارة 90 يوم وبتتمدد 90 يوم تانيين.",
          "src": [
            "uae-tourist"
          ]
        },
        "documents": [
          {
            "text": "صورة شخصية، وصورة جواز ساري 6 شهور على الأقل (صفحة GDRFA دبي).",
            "src": [
              "gdrfa-5y"
            ]
          },
          {
            "text": "كشف حساب بنكي لـ 6 شهور حسب صفحة GDRFA دبي، والشرط إن الرصيد 4,000 دولار أو ما يعادله خلال الـ 6 شهور قبل التقديم.",
            "src": [
              "gdrfa-5y"
            ]
          },
          {
            "text": "رصيد بنكي 4,000 دولار أمريكي أو ما يعادلها بعملات أجنبية خلال آخر 6 شهور.",
            "src": [
              "uae-tourist"
            ]
          },
          {
            "text": "تأمين صحي ساري ومعمول به في الإمارات، صالح 180 يوم.",
            "src": [
              "uae-tourist"
            ]
          },
          {
            "text": "تذكرة توضح استكمال الرحلة أو العودة من الإمارات.",
            "src": [
              "uae-tourist"
            ]
          }
        ],
        "steps": [
          {
            "text": "التقديم عن طريق الهيئة الاتحادية للهوية والجنسية (ICP) أو الإقامة وشؤون الأجانب دبي (GDRFA) أونلاين.",
            "src": [
              "uae-tourist"
            ]
          },
          {
            "text": "صفحة GDRFA دبي بتقول المدة المتوقعة 48 ساعة، والتأشيرة صالحة للدخول خلال شهرين من الإصدار وتتمدد شهرين، وأقصى إقامة 90 يوم في السنة (تتمدد لحد 180 يوم في السنة). السنة بتتحسب من أول دخول.",
            "src": [
              "gdrfa-5y"
            ]
          }
        ],
        "where": [
          {
            "text": "موقع ICP الإلكتروني أو تطبيق UAEICP، أو موقع GDRFA دبي.",
            "src": [
              "uae-tourist",
              "uae-where"
            ]
          }
        ],
        "costs": [
          {
            "label": "إجمالي تأشيرة 5 سنين كما تذكره صفحة GDRFA دبي",
            "amount": "AED 3,713",
            "src": [
              "gdrfa-5y"
            ],
            "note": "• الإجمالي المطبوع: AED 3,713 (صفحة دبي).\n• فرق في الصفحة: بنودها (100 + 500 + 3,000 + 21 + 20 + 10 + 10 + 52.5) مجموعها 3,713.5، يعني نص درهم فرق. معملناش تسوية.\n• الضمان: مبلغ ضمان 3,000. الصفحة بتذكر رسم تحصيل وإرجاع الضمان 20، وما بتقولش هل بيترد كله ولا إمتى. اسأل الجهة.\n• باقي البنود: تقديم 100، إصدار 500، رسم خدمة الضمان 21، درهم معرفة 10، درهم ابتكار 10، رسم خدمة 52.5.\n• النطاق: الصفحة بتقول إن الإجمالي ممكن يتغير حسب الحالة. دي صفحة دبي بس، وصفحات ICP ما ذكرتش رقم.",
            "kind": "total"
          }
        ],
        "medical": {
          "text": "غير متاحة",
          "src": []
        },
        "caveats": [
          "الشروط دي من بوابة حكومة الإمارات وتنطبق على كل الجنسيات، لكن الصفحة ما أكدتش صراحة حالة الجواز المصري."
        ]
      },
      {
        "id": "visit-relative-friend",
        "name": "زيارة قريب أو صديق مقيم",
        "eligibility": {
          "text": "تأشيرة دخول واحد 30 أو 60 أو 90 يوم لزيارة قريب أو صديق. الشرط إن الزائر يكون قريب أو صديق لمواطن إماراتي أو مقيم أجنبي في الإمارات، مع إثبات صلة القرابة وسبب الزيارة.",
          "src": [
            "gdrfa-visit",
            "dubaiae-visa"
          ]
        },
        "documents": [
          {
            "text": "صورتان شخصيتان.",
            "src": [
              "gdrfa-visit"
            ]
          },
          {
            "text": "صورة الجواز سارية 6 شهور على الأقل.",
            "src": [
              "gdrfa-visit"
            ]
          },
          {
            "text": "عقد زواج وشهادة ميلاد لإثبات العلاقة.",
            "src": [
              "gdrfa-visit"
            ]
          },
          {
            "text": "للمقيم الراعي: شهادة راتب للحكومي وشبه الحكومي والمناطق الحرة، أو عقد عمل للقطاع الخاص، أو عقد شراكة للشريك.",
            "src": [
              "gdrfa-visit"
            ]
          },
          {
            "text": "عن طريق طيران الإمارات كمان: تذكرة إمارات للزائر، وعقد إيجار (إيجاري) باسم الراعي أو حجز فندق باسم الزائر، وإثبات العلاقة.",
            "src": [
              "emirates-visa"
            ]
          }
        ],
        "steps": [
          {
            "text": "المقيم في دبي بيقدم الطلب من القنوات الرقمية لـ GDRFA (الموقع أو التطبيق) أو مراكز سعادة المتعاملين أو مراكز آمر.",
            "src": [
              "gdrfa-visit"
            ]
          },
          {
            "text": "طيران الإمارات بيقبل رعاية زائر من مقيم، لكن الخدمة دي متاحة بس لمقيمي الإمارات، وبشرط السفر على طيران الإمارات من وإلى دبي.",
            "src": [
              "emirates-visa"
            ]
          }
        ],
        "where": [
          {
            "text": "GDRFA دبي أونلاين أو مراكز آمر، أو مكاتب طيران الإمارات للرعاة المقيمين.",
            "src": [
              "gdrfa-visit",
              "emirates-visa"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم زيارة 30 يوم",
            "amount": "AED 200",
            "src": [
              "gdrfa-visit"
            ],
            "note": "يضاف 5% ضريبة قيمة مضافة.",
            "kind": "base"
          },
          {
            "label": "رسوم زيارة 60 يوم",
            "amount": "AED 300",
            "src": [
              "gdrfa-visit"
            ],
            "note": "يضاف 5% ضريبة.",
            "kind": "base"
          },
          {
            "label": "رسوم زيارة 90 يوم",
            "amount": "AED 400",
            "src": [
              "gdrfa-visit"
            ],
            "note": "يضاف 5% ضريبة.",
            "kind": "base"
          },
          {
            "label": "ضمان مالي مسترد",
            "amount": "AED 1000",
            "src": [
              "gdrfa-visit"
            ],
            "note": "بالإضافة لرسوم خدمة الضمان 20 درهم ورسوم تحصيل ورد الضمان 40 درهم. طيران الإمارات تذكر نفس الضمان (AED 1,000) للزيارة بدون إثبات علاقة، ويُطلب رده خلال سنتين.",
            "kind": "base"
          },
          {
            "label": "تأمين طبي للزيارة",
            "amount": "AED 40 / AED 60 / AED 90",
            "src": [
              "gdrfa-visit"
            ],
            "note": "حسب المدة: 40 درهم لـ 30 يوم، 60 لـ 60 يوم، 90 لـ 90 يوم.",
            "kind": "base"
          },
          {
            "label": "حد أدنى لراتب الراعي (شروط خدمة طيران الإمارات فقط)",
            "amount": "AED 4,000 إلى AED 10,000",
            "src": [
              "emirates-visa"
            ],
            "note": "دي شروط خدمة الرعاية عند طيران الإمارات تحديدًا: 4,000 للزوجة والأولاد والوالدين، 5,500 للإخوة والأخوات والمعالين، 7,000 لأشقاء الزوج أو الزوجة، 10,000 للأصدقاء وباقي الأقارب. صفحة GDRFA لتأشيرة الزيارة ما ذكرتش حد أدنى للراتب، فمش مؤكد إذا كان نفس الشرط بيتطبق على طريق GDRFA المباشر.",
            "kind": "base"
          }
        ],
        "medical": {
          "text": "الصفحات اللي اتقريت عن تأشيرة الزيارة ما ذكرتش فحص طبي؛ ده معناه إن المصادر ما قالتش، مش تأكيد إن مفيش شرط.",
          "src": [
            "gdrfa-visit"
          ]
        },
        "caveats": [
          "الراعي مسؤول قانونيًا عن غرامات تجاوز الزائر لمدته.",
          "لو الزائر جوه الإمارات بالفعل بتضاف رسوم داخل الدولة 500 درهم مع درهم المعرفة والابتكار.",
          "الأفراد المقيمين (أقارب أو أصدقاء) يقدروا يقدموا على تأشيرة الزيارة حسب إرشادات GDRFA، وتفاصيل أهلية الراعي الكاملة في طريق GDRFA المباشر محتاجة تأكيد من GDRFA نفسها."
        ]
      },
      {
        "id": "work",
        "name": "عمل (تصريح عمل وإقامة)",
        "eligibility": {
          "text": "التأشيرة العادية للعمل مدتها سنتان وقابلة للتجديد، وصاحب العمل هو اللي بيقدم عليها. مفيش تأشيرة عمل بتتقدم من غير عرض عمل وصاحب عمل داخل الإمارات.",
          "src": [
            "uae-work",
            "uae-joboffer"
          ]
        },
        "documents": [
          {
            "text": "صورة شخصية.",
            "src": [
              "gdrfa-jobcontract"
            ]
          },
          {
            "text": "صورة الجواز سارية 6 شهور على الأقل.",
            "src": [
              "gdrfa-jobcontract"
            ]
          },
          {
            "text": "عرض عمل موقع إلكترونيًا من صاحب العمل، بالعربي والإنجليزي ولغة تالتة يفهمها العامل، مع ملحق مواد قانون العمل من موقع وزارة الموارد البشرية.",
            "src": [
              "uae-joboffer"
            ]
          }
        ],
        "steps": [
          {
            "text": "التسلسل: عرض عمل رسمي، بعده توقيع عقد العمل، بعده تصريح العمل، وبعدين تأشيرة العمل. صاحب العمل بيقدم طلب الموافقة المبدئية على تصريح العمل لوزارة الموارد البشرية (MoHRE) مع عرض العمل الموقع، والموافقة دي بتسمح للعامل يدخل الإمارات.",
            "src": [
              "uae-joboffer"
            ]
          },
          {
            "text": "تأشيرة دخول العمل بتديك 60 يوم من الدخول لحد ما تكمل إجراءات الإقامة.",
            "src": [
              "gdrfa-jobcontract"
            ]
          },
          {
            "text": "بعد الوصول، العقد بيتسجل رسميًا في MoHRE خلال 14 يوم من وصول العامل.",
            "src": [
              "uae-joboffer"
            ]
          },
          {
            "text": "من الجهة المصرية: القنصلية المصرية في دبي بتجدد تصاريح العمل للمصريين، وفي موافقة مسبقة مطلوبة لمن هم أقل من 40 سنة ولبعض المهن المحددة من الجهات المصرية المختصة.",
            "src": [
              "egypt-consulate-dubai"
            ]
          }
        ],
        "where": [
          {
            "text": "صاحب العمل بيقدم عن طريق MoHRE لتصريح العمل، وعن طريق GDRFA أو مراكز آمر لتأشيرة الدخول في دبي، أو ICP لباقي الإمارات.",
            "src": [
              "gdrfa-jobcontract",
              "uae-where",
              "uae-joboffer"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم تأشيرة دخول العمل (GDRFA دبي)",
            "amount": "AED 200",
            "src": [
              "gdrfa-jobcontract"
            ],
            "note": "يضاف 5% ضريبة. دي رسوم تأشيرة الدخول بس، مش تكلفة الإقامة كلها. لو الشخص جوه الدولة بتضاف 10 + 10 + 500 درهم.",
            "kind": "base"
          },
          {
            "label": "رسوم تصريح العمل من وزارة الموارد البشرية والتوطين (الخدمة مقدمة للمنشآت)",
            "amount": "طلب التصريح 50 (الفئات 1 إلى 3). إصدار لسنتين: فئة 1 = 250، فئة 2 = 1,200، فئة 3 = 3,450 (AED)",
            "src": [
              "mohre-work"
            ],
            "note": "• الأرقام من غير ضريبة ورسوم تحصيل. الخدمة مجانية على موقع الوزارة وتطبيقها ما عدا الرسوم الاتحادية.\n• فئة المنشأة (1 و2 و3) هي اللي بتحدد الرقم، وما نعرفش فئة أي منشأة.\n• عمولة مراكز الأعمال حد أقصى 72 درهم.\n• النطاق: ده تصريح العمل من الخارج، مش تكلفة الإقامة كلها.",
            "kind": "extra"
          },
          {
            "label": "مثال باقة الفحص العادي في دبي",
            "amount": "270 درهمًا إماراتيًا",
            "kind": "extra",
            "src": [
              "dubaihealth-packages"
            ],
            "note": "نتيجة الباقة المنشورة خلال 24 ساعة عمل، مش 24 ساعة عادية. ده فحص الإقامة وحده، مش إجمالي التأشيرة أو الإقامة. الفئة والمركز والخدمة الأسرع ممكن يغيّروا السعر. المصدر مش بيوضح شمول الضريبة وبيحتفظ بحق تغيير الأسعار؛ اتأكد قبل الدفع."
          }
        ],
        "medical": {
          "text": "الفحص هنا لإصدار أو تجديد الإقامة، مش زيارة سياحية. شرط سن 18 فأكثر من المصادر الإماراتية المرتبطة. صفحة دبي الصحية توضح التسجيل في سالم ثم زيارة المركز، وسحب عينة دم وأشعة للصدر، وتطعيمات لفئات مهنية معينة فقط. الأوراق المنشورة: استمارة التسجيل، وأصل هوية إماراتية أو جواز ساري، وصورة حديثة بخلفية بيضاء، ونسخة التأشيرة الإلكترونية.",
          "src": [
            "dubaiae-medical",
            "uae-family",
            "dubaihealth-exam"
          ]
        },
        "caveats": [
          "مفيش حاجة اسمها تأشيرة عمل بتتشتري من مكتب؛ أي حد بيبيع تأشيرة عمل من غير عقد وصاحب عمل حقيقي ده احتيال محتمل.",
          "تقديم معلومات غلط في عرض العمل ممكن يوصل لغرامة لحد AED 20,000 على صاحب العمل.",
          "القنصلية المصرية في دبي: صفحة الأسئلة الشائعة تخص خدمات المصريين هناك، ومتغطيش إصدار التأشيرة الإماراتية نفسها.",
          "تأشيرة العمل الخضراء والذهبية اتجاوزناها في الدفعة دي؛ تفاصيلها محتاجة مراجعة منفصلة."
        ]
      },
      {
        "id": "student",
        "name": "دراسة (إقامة طالب)",
        "eligibility": {
          "text": "الطالب يقدر يقيم للدراسة إما بكفالة والده المقيم في الإمارات، أو بكفالة الجامعة أو الكلية المعتمدة اللي بيدرس فيها. المقيم يقدر يكفل أبناءه الذكور لحد سن 25، والبنات لحد الجواز مهما كان السن.",
          "src": [
            "uae-student"
          ]
        },
        "documents": [
          {
            "text": "شهادة من الجامعة أو المعهد بتحديد مدة الدراسة.",
            "src": [
              "uae-student"
            ]
          }
        ],
        "steps": [
          {
            "text": "الجامعات بتسهل إجراءات استخراج التأشيرة للطلاب.",
            "src": [
              "uae-student"
            ]
          }
        ],
        "where": [
          {
            "text": "عن طريق الجامعة المعتمدة أو ولي الأمر المقيم عبر GDRFA أو ICP.",
            "src": [
              "uae-student",
              "uae-where"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم إقامة طالب (GDRFA دبي)",
            "amount": "AED 200",
            "src": [
              "gdrfa-student"
            ],
            "note": "• إضافات: درهم المعرفة 10 ودرهم الابتكار 10.\n• لو المتقدم جوه الدولة: AED 500، والتوصيل AED 20.\n• لو الإقامة أكتر من سنتين: رسم الإصدار بيزيد AED 100 سنويًا.\n• النطاق: صفحة دبي بس. الضريبة ما اتذكرتش. المؤسسة التعليمية هي الكفيل.",
            "kind": "base"
          },
          {
            "label": "مثال باقة الفحص العادي في دبي",
            "amount": "270 درهمًا إماراتيًا",
            "kind": "extra",
            "src": [
              "dubaihealth-packages"
            ],
            "note": "نتيجة الباقة المنشورة خلال 24 ساعة عمل، مش 24 ساعة عادية. ده فحص الإقامة وحده، مش إجمالي التأشيرة أو الإقامة. الفئة والمركز والخدمة الأسرع ممكن يغيّروا السعر. المصدر مش بيوضح شمول الضريبة وبيحتفظ بحق تغيير الأسعار؛ اتأكد قبل الدفع."
          }
        ],
        "medical": {
          "text": "الفحص هنا لإصدار أو تجديد الإقامة، مش زيارة سياحية. شرط سن 18 فأكثر من المصادر الإماراتية المرتبطة. صفحة دبي الصحية توضح التسجيل في سالم ثم زيارة المركز، وسحب عينة دم وأشعة للصدر، وتطعيمات لفئات مهنية معينة فقط. الأوراق المنشورة: استمارة التسجيل، وأصل هوية إماراتية أو جواز ساري، وصورة حديثة بخلفية بيضاء، ونسخة التأشيرة الإلكترونية.",
          "src": [
            "dubaiae-medical",
            "uae-family",
            "dubaihealth-exam"
          ]
        },
        "caveats": [
          "الصفحة الرسمية مختصرة جدًا؛ تفاصيل المستندات والرسوم الكاملة محتاجة مصدر أدق (صفحة الجامعة أو GDRFA).",
          "أفراد أسرة الطالب الأجنبي يقدروا يقيموا معاه لو قادرين على توفير سكن مناسب."
        ]
      },
      {
        "id": "transit",
        "name": "ترانزيت (48 أو 96 ساعة)",
        "eligibility": {
          "text": "التأشيرة بترعاها شركة الطيران الإماراتية اللي مسافر عليها. الصفحات اللي قرأناها ما حددتش وضع الجواز المصري، فاسأل شركة الطيران قبل الحجز لو عايز تخرج من المطار.",
          "src": [
            "uae-transit",
            "emirates-visa"
          ]
        },
        "documents": [
          {
            "text": "صورة شخصية حديثة بخلفية بيضاء مقاس جواز.",
            "src": [
              "gdrfa-transit"
            ]
          },
          {
            "text": "صورة الجواز مع الغلاف، ساري 6 شهور على الأقل.",
            "src": [
              "gdrfa-transit"
            ]
          },
          {
            "text": "تذكرة طيران بتأكد استكمال الرحلة.",
            "src": [
              "gdrfa-transit"
            ]
          }
        ],
        "steps": [
          {
            "text": "الطلبات بتتقدم عن طريق شركات الطيران المعتمدة (وسائل الوسيط زي الإمارات وفلاي دبي ودناتا وفندق المطار). مع طيران الإمارات ممكن أونلاين من Manage your booking أو مكتب التأشيرات بمطار دبي مبنى 3.",
            "src": [
              "uae-transit",
              "gdrfa-transit",
              "emirates-visa"
            ]
          }
        ],
        "where": [
          {
            "text": "شركة الطيران الناقلة أو وكالة سفر أو فندق المطار؛ مفيش تقديم مباشر للفرد عند GDRFA للنوع ده.",
            "src": [
              "uae-transit",
              "gdrfa-transit"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم تأشيرة الترانزيت الرسمية (GDRFA دبي)",
            "amount": "AED 50",
            "src": [
              "gdrfa-transit"
            ],
            "note": "رسم رسمي من GDRFA دبي لمنتج معين. الجهات الوسيطة بتحدد أسعارها هي. الإجمالي غير معروف.",
            "kind": "base"
          },
          {
            "label": "ترانزيت 48 ساعة، سعر طيران الإمارات",
            "amount": "US$10",
            "src": [
              "emirates-visa"
            ],
            "note": "شامل الضريبة حسب صفحة الطيران. غير قابلة للتمديد ولا الاسترداد.",
            "kind": "base"
          },
          {
            "label": "ترانزيت 96 ساعة، سعر طيران الإمارات",
            "amount": "US$49",
            "src": [
              "emirates-visa"
            ],
            "note": "شامل الضريبة حسب صفحة الطيران. غير قابلة للتمديد ولا الاسترداد.",
            "kind": "base"
          }
        ],
        "medical": {
          "text": "الصفحات اللي اتقريت عن الترانزيت ما ذكرتش فحص طبي (ده مش معناه إنه مش مطلوب).",
          "src": [
            "gdrfa-transit",
            "uae-transit"
          ]
        },
        "caveats": [
          "دخول واحد بس ومش بتتمدد.",
          "ترانزيت الإمارات صالح للسفر على تذاكر طيران الإمارات المغادرة من دبي.",
          "الأرقام دي أسعار لمنتجات ومدد ومصادر مختلفة. ما قدرناش نثبت إن الفرق بينها رسم خدمة فقط، فاتعامل مع كل رقم لوحده واسأل الجهة اللي هتقدم عن طريقها."
        ]
      }
    ]
  },
  {
    "id": "tr",
    "country": "تركيا",
    "countryEn": "Türkiye",
    "readAt": "2026-11-22",
    "intro": "المصدر الرئيسي صفحة وزارة الخارجية التركية للأجانب. صفحات evisa.gov.tr نفسها ما اتحمّلتش عندنا، فتفاصيل شروط الوثيقة الداعمة ورسوم المصريين ما اتأكدناش منها. الحالات الفردية والاستثناءات مش متغطية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "mfa-visa",
        "name": "وزارة الخارجية التركية: معلومات التأشيرة للأجانب",
        "url": "https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa",
        "kind": "official"
      },
      {
        "id": "evisa",
        "name": "نظام التأشيرة الإلكترونية التركي (evisa.gov.tr)",
        "url": "https://www.evisa.gov.tr/en/",
        "kind": "official"
      },
      {
        "id": "evisa-eligibility",
        "name": "نتيجة فحص الأهلية داخل evisa.gov.tr (جنسية مصر، جواز عادي)",
        "url": "https://www.evisa.gov.tr/en/",
        "kind": "official"
      },
      {
        "id": "mfa-fees",
        "name": "وزارة الخارجية التركية: جدول رسوم التأشيرة (PDF قديم، مصر مش مذكورة)",
        "url": "https://www.mfa.gov.tr/data/KONSOLOSLUK/vize-harc-miktarlari-en.pdf",
        "kind": "official"
      },
      {
        "id": "cairo-mission",
        "name": "الخارجية التركية: تواصل سفارة القاهرة",
        "url": "https://kahire-be.mfa.gov.tr/Mission/Contact",
        "kind": "official",
        "checkedAt": "2026-11-22"
      }
    ],
    "types": [
      {
        "id": "evisa",
        "name": "تأشيرة إلكترونية (سياحة أو تجارة)",
        "eligibility": {
          "text": "الجواز المصري العادي محتاج تأشيرة. الصفحة الرسمية بتقول إن المصريين تحت 15 سنة أو فوق 45 سنة يقدروا ياخدوا e-Visa من غير شرط إضافي. اللي بين 15 و45 سنة يقدروا ياخدوا e-Visa لمدة 30 يوم ودخول واحد بشرط تأشيرة أو إقامة سارية من شنجن أو أمريكا أو بريطانيا أو أيرلندا، وإنهم يسافروا بالخطوط التركية أو AJet أو بيجاسوس أو مصر للطيران أو إير كايرو. التأشيرة الإلكترونية صالحة للسياحة أو التجارة بس.",
          "src": [
            "mfa-visa"
          ]
        },
        "documents": [
          {
            "text": "صفحة الوزارة بتقول إنك بتملا بيانات الهوية والجواز وتواريخ السفر وتدفع الرسوم أونلاين. الصفحة دي ما بتعرضش قائمة مستندات مرفقة، لكن ده مش معناه إن مفيش مستندات. صفحات evisa.gov.tr ما اتقرتش، فأي شروط إضافية للطريق ده غير معروفة.",
            "src": [
              "mfa-visa"
            ]
          },
          {
            "text": "يُنصح بجواز ساري 6 شهور على الأقل من تاريخ الوصول. والقانون بيطلب جواز ينتهي بعد مدة الإقامة في التأشيرة بـ 60 يوم على الأقل (مثال: تأشيرة 30 يوم تحتاج جواز ساري 90 يوم عند الدخول).",
            "src": [
              "mfa-visa"
            ]
          },
          {
            "text": "شروط صلاحية الوثيقة الداعمة (شنجن أو أمريكا أو بريطانيا أو أيرلندا): غير متاح، صفحة evisa.gov.tr ما اتحمّلتش.",
            "src": []
          }
        ],
        "steps": [
          {
            "text": "التقديم أونلاين على evisa.gov.tr، بتملا البيانات وتدفع الرسوم.",
            "src": [
              "mfa-visa",
              "evisa"
            ]
          },
          {
            "text": "الصفحة بتقول إن رسوم الموقع الرسمي أقل من رسوم التأشيرة عند الوصول للمطار.",
            "src": [
              "mfa-visa"
            ]
          }
        ],
        "where": [
          {
            "text": "evisa.gov.tr (على الإنترنت).",
            "src": [
              "mfa-visa",
              "evisa"
            ]
          }
        ],
        "costs": [
          {
            "label": "مكونات رسوم التأشيرة الإلكترونية (فئة 15 إلى 45 سنة، دخول واحد، 30 يوم)",
            "amount": "تأشيرة 18 + دخول 6 + خدمة 1.05 + تأمين 12 (بالدولار)",
            "kind": "base",
            "src": [
              "evisa-eligibility"
            ],
            "note": "الأرقام من رد نظام evisa.gov.tr نفسه يوم 2026-11-22. ما اتأكدناش إزاي صفحة الدفع بتجمعها ولا إن بند التأمين إلزامي عند الدفع، فمش بنكتب إجمالي. رسوم الفئات تحت 15 وفوق 45 غير متاحة."
          },
          {
            "label": "رسوم التأشيرة الإلكترونية للمصريين (جدول الوزارة)",
            "unknown": true,
            "src": [
              "mfa-fees"
            ],
            "note": "مصر مش مذكورة في جدول الرسوم المنشور (وهو نسخة قديمة)، فالرقم غير متاح. اتأكد من evisa.gov.tr قبل الدفع."
          }
        ],
        "medical": {
          "text": "الصفحة ما ذكرتش فحص طبي لـ e-Visa (ده مش معناه إنه مش مطلوب).",
          "src": [
            "mfa-visa"
          ]
        },
        "caveats": [
          "الشرط اللي بين 15 و45 سنة وشركات الطيران المذكورة جاي من صفحة الوزارة يوم القراءة، وبيتغير. اتأكد من evisa.gov.tr وشركة الطيران قبل الحجز.",
          "ما اتأكدناش من أن التأشيرة الإلكترونية للمصريين متاحة للجميع، ولا من دخولات أكتر من واحد.",
          "يوم 2026-11-22 موقع evisa.gov.tr اتفتح ثم حوّل المتصفح لموقع تاني (dtvgroup.com.tr)، والتحويل جاي من إعدادات الموقع الرسمي نفسه. ادعاء الموقع التاني إنه معتمد من الوزارة ما اتحققناش منه. اتأكد من رابط التقديم الحقيقي قبل ما تدفع."
        ]
      },
      {
        "id": "work",
        "name": "تأشيرة عمل",
        "eligibility": {
          "text": "الصفحة بتقول إن للشغل في تركيا لازم تتقدم لأقرب بعثة تركية للحصول على تصريح العمل والتأشيرة. التأشيرة الإلكترونية مش صالحة للشغل أو الدراسة.",
          "src": [
            "mfa-visa"
          ]
        },
        "documents": [
          {
            "text": "المطلوب للتقديم حسب الصفحة: جواز السفر، واستمارة طلب التأشيرة، وخطاب من صاحب العمل. باقي المستندات بيقدمها صاحب العمل لوزارة العمل والضمان الاجتماعي خلال 10 أيام عمل من التقديم.",
            "src": [
              "mfa-visa"
            ]
          }
        ],
        "steps": [
          {
            "text": "قدّم لأقرب بعثة تركية (سفارة أو قنصلية) بالمستندات الأساسية.",
            "src": [
              "mfa-visa"
            ]
          },
          {
            "text": "صاحب العمل يقدّم باقي المستندات لوزارة العمل والضمان الاجتماعي خلال 10 أيام عمل من تقديمك. الوزارة بتنهي الطلب خلال 30 يوم على الأكتر حسب الصفحة.",
            "src": [
              "mfa-visa"
            ]
          },
          {
            "text": "بعد الوصول وقبل ما تبدأ شغل، سجّل نفسك في أقرب قسم شرطة محلي خلال شهر لاستخراج الإقامة.",
            "src": [
              "mfa-visa"
            ]
          }
        ],
        "where": [
          {
            "text": "تواصل مع البعثة الرسمية في القاهرة بالبيانات أدناه. طريقة حجز تأشيرة العمل، والمركز المفوض ورسومه الحالية، لسه غير مؤكدة. بيانات البعثة مش بديل عن تأكيد مسار تقديمك.",
            "src": [
              "cairo-mission"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسوم تأشيرة العمل",
            "unknown": true,
            "src": [],
            "note": "غير متاحة."
          }
        ],
        "medical": {
          "text": "غير متاحة",
          "src": []
        },
        "caveats": [
          "صفحة الوزارة بتغطي الخطوط العامة بس، ومش بتحل كل الحالات. اتأكد من البعثة التركية ومن وزارة العمل التركية."
        ],
        "contact": {
          "address": "10 شارع العزيز عثمان، الزمالك، القاهرة",
          "phone": "+20227978400",
          "email": "embassy.cairo@mfa.gov.tr",
          "days": "الأحد إلى الخميس",
          "appointmentHours": [
            "09:00-12:00",
            "13:00-16:00"
          ],
          "note": "دي فترات مواعيد قنصلية منشورة، مش حجز أو سماح بالدخول من غير موعد. اتأكد من موعد وطريقة تقديم نوع تأشيرتك.",
          "src": [
            "cairo-mission"
          ]
        }
      }
    ]
  },
  {
    "id": "jo",
    "country": "الأردن",
    "countryEn": "Jordan",
    "readAt": "2026-11-26",
    "intro": "المصدر وزارة الداخلية ووزارة الخارجية ووزارة السياحة الأردنية. الأردن بقى بيصدر التأشيرة إلكترونيًا بس. أي بند مكتوب 'غير متاح' معناه إننا ما لقيناش مصدر رسمي مقروء. القواعد بتتغير بدون إخطار والحالات الفردية مش متغطية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "moi-list",
        "name": "وزارة الداخلية الأردنية: قائمة الدول المقيدة وغير المقيدة",
        "url": "https://www.moi.gov.jo/En/Pages/Restricted_and_Non_Restricted_Countries_Nationalities",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "mfa-nonrestricted",
        "name": "الخارجية الأردنية: التأشيرة للدول غير المقيدة (PDF)",
        "url": "https://mfa.gov.jo/embassy/en/pdf/visa-for-non-restricted1-english.pdf",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "mota-visa",
        "name": "وزارة السياحة والآثار الأردنية: معلومات التأشيرة",
        "url": "https://mota.gov.jo/En/Pages/Visa_information",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "moi-eservices",
        "name": "بوابة الخدمات الإلكترونية لوزارة الداخلية الأردنية (طلب التأشيرة)",
        "url": "https://eservices.moi.gov.jo",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "mfa-cairo",
        "name": "السفارة الأردنية في القاهرة: الحصول على تأشيرة دخول",
        "url": "https://mfa.gov.jo/ar/embassy/Cairo/service/4377/%D8%A7%D9%84%D8%AD%D8%B5%D9%88%D9%84-%D8%B9%D9%84%D9%89-%D8%AA%D8%A3%D8%B4%D9%8A%D8%B1%D8%A9-%D8%AF%D8%AE%D9%88%D9%84-%D8%A7%D9%84%D9%89-%D8%A7%D9%84%D8%A3%D8%B1%D8%A7%D8%B6%D9%8A-%D8%A7%D9%84%D8%A3%D8%B1%D8%AF%D9%86%D9%8A%D8%A9",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "visit",
        "name": "زيارة أو سياحة (تأشيرة دخول)",
        "eligibility": {
          "text": "مصر مش في قائمة الدول المقيدة اللي بتحتاج موافقة مسبقة عند وزارة الداخلية الأردنية (قرأنا جداول آسيا وأفريقيا وأمريكا الجنوبية، ومصر مش فيها). والخارجية بتقول إن مواطني الدول غير المقيدة ممكن ياخدوا التأشيرة عند الوصول. الصفحة بتحذّر إن القائمة بتتغير. معاملة الجواز العادي بس.",
          "src": [
            "moi-list",
            "mfa-nonrestricted"
          ]
        },
        "documents": [
          {
            "text": "وثيقة السفر المستخدمة للتأشيرة لازم تكون سارية 6 شهور على الأقل.",
            "src": [
              "mfa-nonrestricted"
            ]
          },
          {
            "text": "باقي المستندات المطلوبة للتقديم الإلكتروني أو عند الوصول: غير متاحة، الصفحات الرسمية اللي قرأناها ما بتعرضش قائمة.",
            "src": [],
            "note": "غير متاحة."
          }
        ],
        "steps": [
          {
            "text": "لو هتاخد التأشيرة عند الوصول: الصفحة الرسمية بتقول إن مواطني الدول غير المقيدة يقدروا ياخدوها عند الوصول. اتأكد من شركة الطيران ومن السفارة قبل الحجز.",
            "src": [
              "mfa-nonrestricted"
            ]
          },
          {
            "text": "لو عايز تقدم قبل السفر: قدّم أونلاين على بوابة وزارة الداخلية الأردنية أو تطبيقها. السفارة بطلت تصدر التأشيرة مباشرة.",
            "src": [
              "mfa-nonrestricted",
              "mfa-cairo",
              "moi-eservices"
            ]
          },
          {
            "text": "لو التأشيرة اتصدرت، الخارجية بتنصح بطباعة إشعار الموافقة. وزارة الداخلية ممكن تطلب معلومات إضافية أثناء المعالجة.",
            "src": [
              "mfa-nonrestricted"
            ]
          },
          {
            "text": "التأشيرة الإلكترونية: فوري عند دفع الرسم. طلب الزيارة الإلكتروني (الموافقة المسبقة): 5 أيام عمل. الطلب الورقي: 14 يوم عمل.",
            "src": [
              "mfa-nonrestricted"
            ]
          }
        ],
        "where": [
          {
            "text": "أونلاين: eservices.moi.gov.jo أو تطبيق وزارة الداخلية الأردنية (iOS وAndroid). السفارة في القاهرة مش بتصدر التأشيرة مباشرة.",
            "src": [
              "mfa-nonrestricted",
              "mfa-cairo"
            ]
          },
          {
            "text": "عند الوصول: الصفحة الرسمية لوزارة السياحة بتذكر رسم الوصول في المطار. المعابر البرية غير مغطية في مصادرنا.",
            "src": [
              "mota-visa"
            ]
          }
        ],
        "costs": [
          {
            "label": "تأشيرة إلكترونية — 3 شهور / سفرة واحدة",
            "amount": "40 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "تأشيرة إلكترونية — 3 شهور / سفرتين",
            "amount": "60 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "تأشيرة إلكترونية — 6 شهور / عدة سفرات",
            "amount": "120 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "تأشيرة إلكترونية — سنة / عدة سفرات",
            "amount": "200 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "تأشيرة إلكترونية — 5 سنين / عدة سفرات",
            "amount": "350 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "تأشيرة إلكترونية — 5 سنين / عدة سفرات (الجنسية الأمريكية فقط)",
            "amount": "110 دينار أردني",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          },
          {
            "label": "رسوم بدل الخدمة للتأشيرة الإلكترونية",
            "amount": "لا يوجد",
            "readAt": "2026-12-06",
            "src": [
              "moi-eservices"
            ]
          }
        ],
        "medical": {
          "text": "الصفحات الرسمية اللي قرأناها ما ذكرتش فحص طبي للزيارة (ده مش معناه إنه مش مطلوب).",
          "src": [
            "mfa-nonrestricted",
            "mota-visa"
          ]
        },
        "caveats": [
          "قائمة الدول المقيدة بتتغير، وصفحة وزارة السياحة بتقول إن المعلومات قابلة للتغيير بدون إخطار. اتأكد من السفارة الأردنية في القاهرة قبل السفر.",
          "الدخول من معبر الملك حسين أو معبر جنوب وادي عربة وحالات العمل والإقامة والدراسة غير مغطية هنا.",
          "إقامة أو دخول مرتبط بالمنطقة الاقتصادية بالعقبة غير مغطى."
        ]
      }
    ]
  },
  {
    "id": "qa",
    "country": "قطر",
    "countryEn": "Qatar",
    "readAt": "2026-11-26",
    "intro": "المصدر الرئيسي صفحة قطر السياحية الرسمية (Visit Qatar) وموقع وزارة الداخلية القطرية وموقع حياك. 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. الحالات الفردية مش متغطية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "vq-visas",
        "name": "Visit Qatar: فحص التأشيرة (الدول اللي محتاجة تأشيرة حياك أو رسم عند الوصول)",
        "url": "https://visitqatar.com/intl-en/plan-your-trip/visas",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "hayya-guide",
        "name": "Visit Qatar: دليل التسجيل في حياك (PDF)",
        "url": "https://visitqatar.com/content/dam/guides/hayya-registration.pdf",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "mofa-qa-visas",
        "name": "وزارة الخارجية القطرية: أنواع التأشيرات ورسومها",
        "url": "https://mofa.gov.qa/en/consular-services/visas/visas",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "moi-qa",
        "name": "وزارة الداخلية القطرية: تأشيرات الزيارة",
        "url": "https://portal.moi.gov.qa/qatarvisas/",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "hayya",
        "name": "منصة حياك",
        "url": "https://hayya.qa/en",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "tourist-a1",
        "name": "تأشيرة سياحة إلكترونية (حياك A1)",
        "eligibility": {
          "text": "صفحة Visit Qatar الرسمية بتدرج مصر ضمن الجنسيات اللي بتحتاج تأشيرة سياحة أو بتدفع رسم، وبتقول إن التأشيرة بتتقدم عليها من منصة حياك. معاملة الجواز العادي بس.",
          "src": [
            "vq-visas"
          ]
        },
        "documents": [
          {
            "text": "جواز سفر ساري 3 شهور على الأقل من تاريخ الوصول، وبتحمّل نسخة منه على المنصة.",
            "src": [
              "hayya-guide"
            ]
          },
          {
            "text": "إثبات إقامة (حجز إقامة) بيتحمّل على المنصة. الدليل الرسمي بيقول إنه مش مطلوب لمرافقي مواطني الخليج.",
            "src": [
              "hayya-guide"
            ]
          },
          {
            "text": "تفاصيل شروط حجز الفندق (هل لازم من موقع Discover Qatar) وتذكرة الرجوع للمصريين: غير متاحة، قائمة الدول المطلوب منها ده ما ظهرتش في الصفحة اللي قرأناها.",
            "src": [],
            "note": "غير متاحة."
          }
        ],
        "steps": [
          {
            "text": "سجّل على منصة حياك (الموقع أو التطبيق).",
            "src": [
              "hayya-guide"
            ]
          },
          {
            "text": "حمّل نسخة الجواز وإثبات الإقامة.",
            "src": [
              "hayya-guide"
            ]
          },
          {
            "text": "ادفع الرسوم وقدّم الطلب.",
            "src": [
              "hayya-guide",
              "vq-visas"
            ]
          },
          {
            "text": "استلم موافقة حياك: اطبع الـ PDF أو استخدم تطبيق حياك.",
            "src": [
              "hayya-guide"
            ]
          },
          {
            "text": "مدة الموافقة وفترة الإقامة المسموحة ومدة صلاحية التأشيرة: غير متاحة في المصادر الرسمية اللي قرأناها.",
            "src": [],
            "note": "غير متاحة."
          }
        ],
        "where": [
          {
            "text": "أونلاين على hayya.qa أو تطبيق حياك.",
            "src": [
              "hayya-guide",
              "hayya"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم التأشيرة السياحية على حياك",
            "amount": "100 ريال قطري",
            "kind": "base",
            "src": [
              "vq-visas",
              "mofa-qa-visas"
            ],
            "note": "الرقم من صفحة Visit Qatar وجدول وزارة الخارجية القطرية."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "غير معروف. تكلفة حجز الإقامة والتأمين خارج الرسم ومش متحددة في مصادرنا."
          }
        ],
        "medical": {
          "text": "الصفحات الرسمية اللي قرأناها ما ذكرتش فحص طبي. الصفحة بتوصي بتأمين صحي ساري يغطي مستشفيات قطر، ومش مذكور إنه شرط لتأشيرة المصريين.",
          "src": [
            "vq-visas"
          ]
        },
        "caveats": [
          "مصادرنا ما أكدتش مدة الإقامة أو عدد الدخولات. اتأكد من حياك قبل الدفع.",
          "الدخول بالبر أو برنامج الترانزيت أو التأشيرة المشتركة قطر وعُمان (مصر مش في قائمتها) مش متغطي."
        ]
      }
    ]
  },
  {
    "id": "om",
    "country": "سلطنة عُمان",
    "countryEn": "Oman",
    "readAt": "2026-11-27",
    "intro": "المصدر وزارة الخارجية العُمانية وشرطة عُمان السلطانية (ROP). 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. الحالات الفردية مش متغطية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "fm-om",
        "name": "وزارة الخارجية العُمانية: تأشيرات الدخول (ضوابط الدخول بدون تأشيرة)",
        "url": "https://www.fm.gov.om/en/visitors/entry-visas/",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "rop-exempt",
        "name": "شرطة عُمان السلطانية: قوائم الدول المعفاة (القائمة 2 فيها مصر)",
        "url": "https://www.rop.gov.om/english/VisaExempt.aspx",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "rop-evisa",
        "name": "منصة التأشيرة الإلكترونية لشرطة عُمان: الأسئلة الشائعة",
        "url": "https://evisa.rop.gov.om/en/frequently-asked-questions",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "rop-wizard",
        "name": "منصة التأشيرة الإلكترونية: معالج الأهلية",
        "url": "https://evisa.rop.gov.om/visa-eligibility",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "rop-tourist-fee",
        "name": "شرطة عُمان السلطانية: تأشيرة الزيارة السياحية (الرسوم)",
        "url": "https://www.rop.gov.om/newmobilesite/arabic/dg_pr_visas_tourist.html",
        "kind": "official",
        "checkedAt": "2026-11-27"
      }
    ],
    "types": [
      {
        "id": "visa-free",
        "name": "دخول بدون تأشيرة 14 يوم (بشروط)",
        "eligibility": {
          "text": "مصر في القائمة 2 لشرطة عُمان: مواطنوها يستفيدوا من الدخول بدون تأشيرة بس لو معاهم تأشيرة سارية أو إقامة في أمريكا أو كندا أو أستراليا أو بريطانيا أو دول شنجن أو اليابان، أو كانوا مقيمين في دولة خليجية بمهنة مقبولة. الزوج أو الزوجة والأولاد بيستفيدوا كمان.",
          "src": [
            "fm-om",
            "rop-exempt"
          ]
        },
        "documents": [
          {
            "text": "جواز ساري 6 شهور على الأقل.",
            "src": [
              "fm-om"
            ]
          },
          {
            "text": "تذكرة رجوع، وحجز فندق مؤكد، وتأمين صحي، ومبلغ يكفي المعيشة أثناء الإقامة. المبلغ المطلوب: غير متاح.",
            "src": [
              "fm-om"
            ]
          },
          {
            "text": "إثبات التأشيرة أو الإقامة المؤهلة (مذكورة فوق).",
            "src": [
              "fm-om"
            ]
          }
        ],
        "steps": [
          {
            "text": "اتأكد إنك مستوفي الشرط الخاص بالقائمة 2، وجهّز المستندات فوق للسفر.",
            "src": [
              "fm-om"
            ]
          },
          {
            "text": "لو مش مستوفي، قدّم على التأشيرة الإلكترونية (النوع التاني).",
            "src": [
              "fm-om",
              "rop-evisa"
            ]
          }
        ],
        "where": [
          {
            "text": "بدون تقديم مسبق حسب الضوابط المنشورة. اتأكد من شركة الطيران قبل الحجز.",
            "src": [
              "fm-om"
            ]
          }
        ],
        "costs": [
          {
            "label": "الرسوم",
            "unknown": true,
            "kind": "base",
            "src": [
              "fm-om"
            ],
            "note": "الصفحة ما ذكرتش رسم لهذا الدخول."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "غير معروف."
          }
        ],
        "medical": {
          "text": "ما ذكرتش فحص طبي. التأمين الصحي شرط.",
          "src": [
            "fm-om"
          ]
        },
        "caveats": [
          "الإقامة 14 يوم ومش بتتمدد ومش بتتحول لإقامة حسب الضوابط."
        ]
      },
      {
        "id": "evisa",
        "name": "تأشيرة سياحة إلكترونية (غير مكفولة)",
        "eligibility": {
          "text": "اللي مش مستوفي شروط القائمة 2 بيقدّم على التأشيرة الإلكترونية لشرطة عُمان. نوع التأشيرة المتاح لجنسيتك بيظهر في معالج الأهلية على المنصة.",
          "src": [
            "fm-om",
            "rop-wizard"
          ]
        },
        "documents": [
          {
            "text": "جواز ساري 6 شهور على الأقل قبل الدخول.",
            "src": [
              "rop-evisa"
            ]
          },
          {
            "text": "باقي المستندات المطلوبة على المنصة: غير متاحة.",
            "src": [],
            "note": "غير متاحة."
          }
        ],
        "steps": [
          {
            "text": "اعمل حساب على evisa.rop.gov.om وافحص الأهلية، وقدّم على تأشيرة سياحة غير مكفولة.",
            "src": [
              "rop-evisa",
              "rop-wizard"
            ]
          },
          {
            "text": "قدّم قبل السفر بـ4 أيام على الأقل لأن مدة المعالجة بتختلف.",
            "src": [
              "rop-evisa"
            ]
          },
          {
            "text": "للدخول بالبر لازم تقدّم على المنصة قبل ما توصل.",
            "src": [
              "rop-evisa"
            ]
          }
        ],
        "where": [
          {
            "text": "أونلاين على evisa.rop.gov.om.",
            "src": [
              "rop-evisa"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم التأشيرة",
            "kind": "base",
            "src": [
              "rop-tourist-fee"
            ],
            "note": "صفحة شرطة عُمان السلطانية عن تأشيرة الزيارة السياحية بتنشر 20 ريالًا (غير مؤرخة، قُرئت 27 نوفمبر 2026). الصفحة بتوصف مسار الكفيل المحلي؛ منصة eVisa بتعرض رسم التأشيرة غير المكفولة عند الدفع، فاتأكد منها قبل السداد.",
            "amount": "20 ريال عماني"
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "غير معروف."
          }
        ],
        "medical": {
          "text": "المصادر ما ذكرتش فحص طبي (ده مش معناه إنه مش مطلوب).",
          "src": [
            "rop-evisa"
          ]
        },
        "caveats": [
          "التأشيرة غير المكفولة صالحة قبل الاستخدام شهر واحد حسب المنصة. مدة الإقامة بعد الدخول غير متاحة."
        ]
      }
    ]
  },
  {
    "id": "bh",
    "country": "البحرين",
    "countryEn": "Bahrain",
    "readAt": "2026-11-26",
    "intro": "المصدر الهيئة الوطنية للجنسية والجوازات والإقامة (NPRA) وبوابة التأشيرة الإلكترونية للبحرين. 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. الحالات الفردية مش متغطية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "evisa-list",
        "name": "بوابة التأشيرة الإلكترونية للبحرين: الدول المؤهلة للتأشيرة أونلاين (مصر فيها)",
        "url": "https://www.evisa.gov.bh/list-of-online-visa-country.html",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "npra-2w",
        "name": "NPRA: تأشيرة زيارة إلكترونية أسبوعين دخول واحد",
        "url": "https://www.npra.gov.bh/en/services/visas-residence-permit/visa-services/e-visa/evisa1/visit-visa-two-weeks-single-entry/",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "evisa-home",
        "name": "بوابة التأشيرة الإلكترونية للبحرين",
        "url": "https://www.evisa.gov.bh/",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "visit-2w",
        "name": "تأشيرة زيارة إلكترونية أسبوعين (دخول واحد)",
        "eligibility": {
          "text": "مصر في قائمة الدول المؤهلة للتأشيرة أونلاين على البوابة الرسمية. القائمة بتقول إن لكل جنسية شروطها، وصفحة الخدمة ما بتحددش هل المصريين ياخدوا نوع الأسبوعين بالذات. اتأكد من صفحة الجنسية في البوابة.",
          "src": [
            "evisa-list",
            "npra-2w"
          ]
        },
        "documents": [
          {
            "text": "صورة جواز ساري أكتر من 6 شهور.",
            "src": [
              "npra-2w"
            ]
          },
          {
            "text": "صورة واضحة من حجز الفندق أو إثبات عنوان إقامة في البحرين.",
            "src": [
              "npra-2w"
            ]
          },
          {
            "text": "إثبات تذكرة طيران رجوع.",
            "src": [
              "npra-2w"
            ]
          },
          {
            "text": "كشف حساب بنكي لآخر 3 شهور يبين دخل منتظم 1000 دولار على الأقل.",
            "src": [
              "npra-2w"
            ]
          }
        ],
        "steps": [
          {
            "text": "لازم تكون خارج البحرين وقت التقديم.",
            "src": [
              "npra-2w"
            ]
          },
          {
            "text": "قدّم عبر بوابة التأشيرة الإلكترونية، وارفع المستندات وسبب الزيارة.",
            "src": [
              "npra-2w",
              "evisa-home"
            ]
          },
          {
            "text": "ادفع الرسوم واستلم الإيصال. مدة إصدار التأشيرة يوم عمل واحد حسب الصفحة.",
            "src": [
              "npra-2w"
            ]
          }
        ],
        "where": [
          {
            "text": "أونلاين على evisa.gov.bh.",
            "src": [
              "npra-2w",
              "evisa-home"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم الطلب (غير مسترد)",
            "amount": "5 دينار بحريني",
            "kind": "base",
            "src": [
              "npra-2w"
            ]
          },
          {
            "label": "رسم إصدار التأشيرة",
            "amount": "5 دينار بحريني",
            "kind": "base",
            "src": [
              "npra-2w"
            ]
          },
          {
            "label": "رسم التمديد 14 يوم",
            "amount": "25 دينار بحريني",
            "kind": "extra",
            "src": [
              "npra-2w"
            ],
            "note": "التمديد بيتقدم في مركز الخدمة بس."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "src": [
              "npra-2w"
            ],
            "note": "الصفحة ما بتجمعش الأرقام ولا بتذكر أي رسوم بوابة إضافية. اتأكد قبل الدفع."
          }
        ],
        "medical": {
          "text": "الصفحة ما ذكرتش فحص طبي (ده مش معناه إنه مش مطلوب).",
          "src": [
            "npra-2w"
          ]
        },
        "caveats": [
          "التأشيرة بتبطل لو ما اتستخدمتش خلال 3 شهور من الإصدار.",
          "شرط الدخل ومبلغه حسب الصفحة بتاعة النوع ده بس، وأنواع التأشيرات التانية ليها شروط تانية."
        ]
      }
    ]
  },
  {
    "id": "schengen",
    "country": "منطقة شنجن",
    "countryEn": "Schengen Area",
    "readAt": "2026-11-26",
    "intro": "المصدر صفحة المفوضية الأوروبية العامة. التقديم بيتم لقنصلية الدولة اللي هتقضي فيها أطول فترة، وكل دولة ليها تفاصيل وإجراءات ومراكز تقديم. 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. مش استشارة قانونية.",
    "sources": [
      {
        "id": "eu-apply",
        "name": "المفوضية الأوروبية: التقديم على تأشيرة شنجن",
        "url": "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy/applying-schengen-visa_en",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "ro-annex",
        "name": "وزارة الخارجية الرومانية: القائمة المبنية على اللائحة الأوروبية 2018/1806 (مصر مدرجة)",
        "url": "https://mae.gov.ro/sites/default/files/file/2025_files/pdf/2025.08.27_anexa_1_eng.pdf",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "short-stay",
        "name": "تأشيرة شنجن قصيرة الإقامة (سياحة أو زيارة)",
        "eligibility": {
          "text": "مصر في قائمة الدول اللي مواطنيها محتاجين تأشيرة لدخول شنجن حسب اللائحة الأوروبية 2018/1806 (القائمة اللي قرأناها صادرة عن الخارجية الرومانية 2025). التأشيرة بتسمح بإقامة لحد 90 يوم في أي 180 يوم. الصفحة بتقول إن الخطوط العامة بس وإن التفاصيل عند قنصلية الدولة.",
          "src": [
            "eu-apply",
            "ro-annex"
          ]
        },
        "documents": [
          {
            "text": "جواز ساري لحد 3 شهور على الأقل بعد تاريخ مغادرة منطقة شنجن.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "استمارة طلب التأشيرة.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "صورة مطابقة لمواصفات ICAO.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "تأمين طبي يغطي الطوارئ والعلاج بالمستشفى والإعادة للوطن (بما فيها الوفاة). الحد الأدنى للتغطية: غير متاح هنا.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "مستندات تثبت غرض الزيارة والقدرة المالية والإقامة ونيتك الرجوع لمصر.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "البصمة بتتاخد وقت التقديم (فيه استثناءات). القنصليات ممكن تطلب مستندات إضافية.",
            "src": [
              "eu-apply"
            ]
          }
        ],
        "steps": [
          {
            "text": "حدد الدولة اللي هتقضي فيها أطول فترة وقدّم لقنصليتها. لو المدد متساوية قدّم لأول دولة هتدخلها.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "قدّم قبل السفر بـ15 يوم على الأقل، وما تقدمش قبل 6 شهور من السفر. ممكن تحتاج حجز موعد.",
            "src": [
              "eu-apply"
            ]
          },
          {
            "text": "ادفع الرسوم وسلّم المستندات والبصمة.",
            "src": [
              "eu-apply"
            ]
          }
        ],
        "where": [
          {
            "text": "قنصلية الدولة الأساسية للرحلة. في بعض الحالات التقديم بيتم عبر مركز خدمة تأشيرات. مراكز كل دولة في مصر: غير متاحة هنا.",
            "src": [
              "eu-apply"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم التأشيرة للكبار",
            "amount": "90 يورو",
            "kind": "base",
            "src": [
              "eu-apply"
            ]
          },
          {
            "label": "رسم الأطفال من 6 لـ12 سنة",
            "amount": "45 يورو",
            "kind": "base",
            "src": [
              "eu-apply"
            ],
            "note": "الصفحة بتذكر الفئة دي. رسم الأصغر من 6 سنين غير متاح هنا."
          },
          {
            "label": "رسم مركز خدمة التأشيرات",
            "unknown": true,
            "kind": "extra",
            "src": [
              "eu-apply"
            ],
            "note": "الصفحة بتقول ممكن يتضاف رسم إضافي لو التقديم عبر مركز خدمة، والمبلغ غير متاح."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "note": "غير معروف لأنه بيتغير حسب الدولة والتأمين ومركز الخدمة."
          }
        ],
        "medical": {
          "text": "مفيش فحص طبي مذكور. التأمين الطبي إلزامي (فوق).",
          "src": [
            "eu-apply"
          ]
        },
        "caveats": [
          "مدة المعالجة العادية 15 يوم، وممكن توصل 45 يوم لو الطلب محتاج فحص أعمق.",
          "لو الطلب اتقابل بالرفض، بيتبلغ بالأسباب وإزاي تستأنف.",
          "الشروط التفصيلية بتتغير من دولة لأخرى: اتأكد من موقع قنصلية الدولة."
        ]
      }
    ]
  },
  {
    "id": "uk",
    "country": "المملكة المتحدة",
    "countryEn": "United Kingdom",
    "readAt": "2026-11-26",
    "intro": "المصدر موقع الحكومة البريطانية (GOV.UK). 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. القرارات فردية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "uk-overview",
        "name": "GOV.UK: زائر قياسي (Standard Visitor) نظرة عامة",
        "url": "https://www.gov.uk/standard-visitor",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "uk-apply",
        "name": "GOV.UK: التقديم على تأشيرة الزائر القياسي",
        "url": "https://www.gov.uk/standard-visitor/apply-standard-visitor-visa",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "uk-vnl",
        "name": "GOV.UK: قائمة جنسيات تأشيرة الزائر (مصر مدرجة)",
        "url": "https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-visitor-visa-national-list",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "standard-visitor",
        "name": "زائر قياسي (سياحة أو زيارة أو أعمال)",
        "eligibility": {
          "text": "مصر في قائمة الجنسيات اللي لازم تتقدم على تأشيرة زائر قبل السفر. مسموح بالسياحة وزيارة الأهل ونشاطات أعمال محددة ودراسة لحد 6 شهور. ممنوع الشغل والإقامة الطويلة. لازم تثبت إنك هتغادر وإنك قادر تصرف على رحلتك وتدفع تذكرة الرجوع.",
          "src": [
            "uk-overview",
            "uk-vnl"
          ]
        },
        "documents": [
          {
            "text": "جواز سفر ساري طول فترة الإقامة.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "بيانات الطلب أونلاين: تواريخ السفر، مكان الإقامة، تكلفة الرحلة المتوقعة، عنوانك الحالي، أسماء الوالدين وتواريخ ميلادهم، دخلك السنوي، وأي مخالفات.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "حسب حالتك: سجل سفرك لآخر 10 سنين، بيانات جهة العمل، بيانات الشريك، اسم وعنوان اللي بيدفع تكاليف الرحلة، بيانات أقاربك في بريطانيا.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "شهادة تحليل السل (TB) لو الزيارة أكتر من 6 شهور.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "ترجمة معتمدة لأي مستند مش بالإنجليزي أو الويلزي.",
            "src": [
              "uk-apply"
            ]
          }
        ],
        "steps": [
          {
            "text": "قدّم أونلاين على GOV.UK قبل السفر. أبكر وقت للتقديم 3 شهور قبل السفر.",
            "src": [
              "uk-overview",
              "uk-apply"
            ]
          },
          {
            "text": "احجز موعد في مركز تقديم التأشيرات، واحضر بجوازك والمستندات.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "في الموعد: إثبات الهوية، والبصمة والصورة، وتسليم المستندات. الجواز بيرجعلك نفس اليوم.",
            "src": [
              "uk-apply"
            ]
          },
          {
            "text": "القرار بيجيلك بإيميل، وعادةً خلال 3 أسابيع.",
            "src": [
              "uk-apply"
            ]
          }
        ],
        "where": [
          {
            "text": "أونلاين ثم مركز تقديم تأشيرات. المركز المتاح في مصر وعنوانه: غير متاح هنا.",
            "src": [
              "uk-apply"
            ]
          }
        ],
        "costs": [
          {
            "label": "زائر قياسي — 6 شهور",
            "amount": "135 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          },
          {
            "label": "زائر قياسي لأسباب طبية — 11 شهر",
            "amount": "234 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          },
          {
            "label": "زائر قياسي لأكاديميين — 12 شهر",
            "amount": "234 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          },
          {
            "label": "زائر قياسي طويل المدى — سنتين",
            "amount": "506 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          },
          {
            "label": "زائر قياسي طويل المدى — 5 سنين",
            "amount": "903 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          },
          {
            "label": "زائر قياسي طويل المدى — 10 سنين",
            "amount": "1,128 جنيه إسترليني",
            "readAt": "2026-12-06",
            "src": [
              "uk-apply"
            ]
          }
        ],
        "medical": {
          "text": "مفيش فحص طبي لزيارة أقل من 6 شهور. شهادة السل مطلوبة لو أكتر من 6 شهور (حسب الصفحة).",
          "src": [
            "uk-apply"
          ]
        },
        "caveats": [
          "الرسوم بتتغير. الرقم من الصفحة يوم القراءة.",
          "التأشيرة ما بتضمنش الدخول، والقرار النهائي عند الحدود.",
          "الأنواع الستة مسجلة بأرقامها وتاريخ قراءتها في بند الرسوم."
        ]
      }
    ]
  },
  {
    "id": "us",
    "country": "الولايات المتحدة",
    "countryEn": "United States",
    "readAt": "2026-11-26",
    "intro": "المصدر موقع وزارة الخارجية الأمريكية. التعليمات الدقيقة للقاهرة (مواعيد الدفع والمقابلة) بتتحدد على موقع السفارة. 'غير متاح' معناها ما لقيناش مصدر رسمي مقروء. القرارات فردية. مش استشارة قانونية.",
    "sources": [
      {
        "id": "us-visitor",
        "name": "وزارة الخارجية الأمريكية: تأشيرة الزائر (B-1/B-2)",
        "url": "https://travel.state.gov/content/travel/en/us-visas/tourism-visit/visitor.html",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "us-fees",
        "name": "وزارة الخارجية الأمريكية: رسوم خدمات التأشيرة",
        "url": "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/fees/fees-visa-services.html",
        "kind": "official",
        "checkedAt": "2026-11-26"
      },
      {
        "id": "us-eg-recip",
        "name": "وزارة الخارجية الأمريكية: جدول المعاملة بالمثل لمصر",
        "url": "https://travel.state.gov/content/travel/en/us-visas/Visa-Reciprocity-and-Civil-Documents-by-Country/Egypt.html",
        "kind": "official",
        "checkedAt": "2026-11-26"
      }
    ],
    "types": [
      {
        "id": "b1-b2",
        "name": "زيارة (سياحة B-2 أو أعمال B-1)",
        "eligibility": {
          "text": "الصفحة بتقول إن المواطن الأجنبي لازم يحصل على تأشيرة قبل السفر للولايات المتحدة، والزائر بتأشيرة B-1 للأعمال أو B-2 للسياحة. المقابلة مطلوبة غالبًا. لازم تثبت ارتباطك ببلدك ونيتك المغادرة والقدرة على تحمل التكاليف. خطاب الدعوة أو إقرار الدعم مش شرط ومش بيدخل في القرار.",
          "src": [
            "us-visitor"
          ]
        },
        "documents": [
          {
            "text": "جواز ساري 6 شهور على الأقل بعد فترة الإقامة المتوقعة (إلا لو فيه اتفاق لبلدك، ومفيش ما يبين ده لمصر في مصادرنا).",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "صفحة تأكيد استمارة DS-160.",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "إيصال دفع رسم الطلب لو مطلوب قبل المقابلة.",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "صورة ترفعها مع DS-160، وصورة مطبوعة لو الرفع فشل.",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "أدلة محتملة: غرض الرحلة، والارتباط ببلدك (شغل أو أسرة)، والقدرة المالية. القنصلية بتحدد.",
            "src": [
              "us-visitor"
            ]
          }
        ],
        "steps": [
          {
            "text": "املأ DS-160 أونلاين واطبع صفحة التأكيد.",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "ادفع رسم الطلب.",
            "src": [
              "us-visitor",
              "us-fees"
            ]
          },
          {
            "text": "احجز مقابلة في سفارة أو قنصلية بلد إقامتك وراجع مواعيد الانتظار.",
            "src": [
              "us-visitor"
            ]
          },
          {
            "text": "احضر المقابلة، البصمة بتتاخد عادةً هناك. ممكن الطلب يتحول لفحص إداري إضافي.",
            "src": [
              "us-visitor"
            ]
          }
        ],
        "where": [
          {
            "text": "الصفحة بتنصح بالحجز في سفارة أو قنصلية بلد إقامتك (ممكن في بلد تاني بس إثبات الأهلية ممكن يبقى أصعب). تفاصيل الدفع والحجز الخاصة بالقاهرة: غير متاحة هنا.",
            "src": [
              "us-visitor"
            ]
          }
        ],
        "costs": [
          {
            "label": "رسم طلب التأشيرة (B-1/B-2)",
            "amount": "185 دولار",
            "kind": "base",
            "src": [
              "us-visitor",
              "us-fees"
            ],
            "note": "غير قابل للاسترداد."
          },
          {
            "label": "رسم الإصدار لمصر (B-1/B-2)",
            "amount": "لا يوجد",
            "kind": "extra",
            "src": [
              "us-eg-recip"
            ],
            "note": "جدول المعاملة بالمثل لمصر بيقول إن رسم الإصدار لـB-1/B-2 مفيش."
          },
          {
            "label": "الإجمالي",
            "unknown": true,
            "kind": "total",
            "src": [
              "us-fees"
            ],
            "note": "الرسم الأساسي 185 دولار حسب الصفحتين. ما ظهرتش رسوم تانية في الصفحات اللي قرأناها، بس اتأكد من موقع السفارة قبل الدفع لأن الرسوم بتتغير."
          }
        ],
        "medical": {
          "text": "مفيش فحص طبي مذكور في صفحة الزائر (ده مش معناه إنه مش مطلوب).",
          "src": [
            "us-visitor"
          ]
        },
        "caveats": [
          "جدول المعاملة بالمثل لمصر بيقول B-1/B-2 دخول متعدد بصلاحية 60 شهر، لكن المدة الفعلية بيحددها القنصل، فاعتبرها حد أقصى مش وعد.",
          "التأشيرة ما بتضمنش الدخول، والقرار النهائي لضابط الجمارك وحماية الحدود عند الوصول.",
          "ممنوع بالتأشيرة دي: الدراسة والعمل."
        ]
      }
    ]
  }
];
export const VISA_GUIDES = [...BASE_VISA_GUIDES.map(g => (VISA_SUPPLEMENTS[g.id] ? { ...g, supplement: VISA_SUPPLEMENTS[g.id] } : g)), ...NEW_VISA_RECORDS]

// Dataset-level provenance for the visa guides: the source line and the checked date come from
// ABROAD_META and apply to the whole set, not to each country row separately.
export const VISA_GUIDES_SOURCED = VISA_GUIDES.map(g => ({ ...g, datasetSource: ABROAD_META.source, datasetCheckedAt: ABROAD_META.verifiedAt }))
