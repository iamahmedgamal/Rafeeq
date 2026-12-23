export const ABROAD_META = {
  prayerApi: 'https://api.aladhan.com/v1/timingsByCity',
  source: 'وزارة الخارجية والهجرة وشؤون المصريين بالخارج (mfa.gov.eg) · القنصليات الرسمية · AlAdhan API (api.aladhan.com) · منصة أبنائنا في الخارج',
  verifiedAt: '2026-11-15',
  note: 'مواعيد العمل الرسمية قد تتغير في العطلات الرسمية للدولة المضيفة أو الأعياد المصرية. تأكد عبر موقع البعثة قبل التوجه.',
  noteEn: 'Official working hours can change on the host country’s public holidays or Egyptian holidays. Confirm on the mission’s website before you go.',
}

export const CURRENCY_NAMES_AR = {
  USD: 'دولار أمريكي',
  EUR: 'يورو أوروبي',
  SAR: 'ريال سعودي',
  AED: 'درهم إماراتي',
  KWD: 'دينار كويتي',
  GBP: 'جنيه إسترليني'
}

export const CONSULAR_SERVICES_GUIDE = [
  {
    id: 'passport',
    title: 'تجديد أو استخراج جواز السفر بالخارج',
    docs: 'جواز السفر الحالي + أصل بطاقة الرقم القومي السارية (أو شهادة الميلاد المميكنة لمن هم دون 16 عاماً) + 4 صور شخصية خلفية بيضاء + إثبات الإقامة بالدولة + موقف التجنيد للذكور.',
    note: 'يتم حجز موعد عبر موقع القنصلية وتستغرق الطباعة عادةً من 4 إلى 8 أسابيع.',
    sources: [{title: 'استخراج أو تجديد جواز السفر', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/73', checkedAt: '2026-12-09'}]
  },
  {
    id: 'poa',
    title: 'التوكيلات الرسمية والتصديقات',
    docs: 'أصل بطاقة الرقم القومي أو جواز السفر الساري للموكِّل + بيانات الموكَّل إليه كاملة (الاسم والرقم القومي) + أصل المستند المراد التصديق عليه بعد توثيقه من خارجية الدولة المضيفة.',
    note: 'التوكيل العام أو البنكي أو العقاري يتطلب حضور الموكِّل شخصياً أمام القنصل.',
    sources: [{title: 'التوكيلات والإقرارات', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/75', checkedAt: '2026-12-09'}]
  },
  {
    id: 'civil',
    title: 'شهادة الميلاد المميكنة والفيش الجنائي',
    docs: 'أصل جواز السفر + بطاقة الرقم القومي أو صورة شهادة الميلاد السابقة؛ والفيش الجنائي يتطلب أخذ البصمات بالقنصلية مع صورة الإقامة.',
    note: 'الفيش الجنائي الموجه للخارج يحتاج تصديق وزارة الخارجية.',
    sources: [{title: 'استخراج صحيفة الحالة الجنائية', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/86', checkedAt: '2026-12-09'}, {title: 'طلب استخراج شهادة ميلاد مصرية', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/65', checkedAt: '2026-12-09'}]
  },
  {
    id: 'birth_reg',
    title: 'تسجيل المواليد بالخارج وتأجيل التجنيد',
    docs: 'شهادة الميلاد المحلية مصدقة من خارجية الدولة المضيفة + عقد الزواج المصري المصدق + جوازات سفر الأب والأم.',
    note: 'يُفضل تسجيل المولود خلال 3 أشهر من الولادة لتفادي غرامات التأخير.',
    sources: [{title: 'طلب استخراج شهادة ميلاد مصرية', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/65', checkedAt: '2026-12-09'}, {title: 'استخراج وثيقة سفر مؤقتة لحديثي الولادة', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/2', checkedAt: '2026-12-09'}]
  }
,
  {
    id: 'passport_steps',
    title: 'تجديد جواز السفر من القنصلية بالخارج',
    steps: ['حجز موعد عبر موقع السفارة/القنصلية المصرية في بلد الإقامة', 'تقديم جواز السفر الحالي + بطاقة رقم قومي سارية + 4 صور خلفية بيضاء + مستند الإقامة والتجنيد', 'سداد الرسوم القنصلية واستلام الجواز المميكن بعد وصوله من مصلحة الجوازات بالقاهرة'],
    sources: [{title: 'استخراج أو تجديد جواز السفر', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/73', checkedAt: '2026-12-09'}]
  },
  {
    id: 'military_steps',
    title: 'تأجيل أو تسوية الموقف التجنيدي للمصريين بالخارج',
    steps: ['التسجيل عبر بوابة إدارة التجنيد والتعبئة المصرية (tagneed.mod.gov.eg) أو مبادرة تسوية الموقف', 'رفع صورة جواز السفر والبطاقة ومستند الإقامة/القيد الدراسي بالخارج', 'متابعة حالة الطلب إلكترونياً واستلام الشهادة عبر القنصلية أو البريد'],
    sources: [{title: 'مبادرة تسوية الموقف التجنيدي للمصريين بالخارج', url: 'https://www.tagneedinit.gov.eg/TagneedInitSteps.aspx', checkedAt: '2026-12-09'}]
  },
  {
    id: 'attestation_steps',
    title: 'تصديق وزارة الخارجية والمستندات الرسمية',
    steps: ['تصديق المستند أولاً من الجهة الأجنبية المختصة (الخارجية أو كاتب العدل بالبلد المضيف)', 'حجز موعد تصديقات في القنصلية المصرية وسداد الرسم القنصلي لكل ختم', 'استلام المستند المصدق لاستخدامه رسمياً داخل مصر'],
    sources: [{title: 'التصديق على المحررات', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/77', checkedAt: '2026-12-09'}]
  },
  {
    id: 'birth_steps',
    title: 'تسجيل المواليد واستخراج شهادة الميلاد بالخارج',
    steps: ['توثيق شهادة الميلاد الأجنبية من خارجية بلد الإقامة وترجمتها للعربية إن لزم', 'تقديم قسيمة الزواج المصرية وبطاقات الأبوين وجوازات السفر للقنصلية', 'طلب استخراج شهادة ميلاد مصرية مميكنة وإضافة المولود لجواز السفر أو استخراج جواز مستقل'],
    sources: [{title: 'طلب استخراج شهادة ميلاد مصرية', url: 'https://www.mfa.gov.eg/ar/ConsularServicesAndTransactions/Details/65', checkedAt: '2026-12-09'}]
  }
]

export const ABROAD_SERVICES = [
  { name: 'المنصة الإلكترونية لأبناؤنا في الخارج (وزارة التربية والتعليم)', url: 'https://sabroad.emis.gov.eg/' },
  { name: 'حجز مواعيد القنصلية المصرية بالرياض', url: 'https://riyadh.egyptconsulates.org/booking.html' },
  { name: 'القنصلية المصرية بجدة', url: 'https://jeddah.egyptconsulates.org/contact.html' },
  { name: 'القنصلية المصرية بدبي', url: 'https://dubai.egyptconsulates.org/' },
  { name: 'القنصلية المصرية بالكويت', url: 'https://egyconskwt.com/' },
  { name: 'القنصلية المصرية في لندن', url: 'https://egyptconsulate.co.uk/contact-info/' },
  { name: 'سفارة مصر في واشنطن', url: 'https://egyptembassy.net/' }
]

export const EMBASSIES = [
  { country: 'السعودية — الرياض', cityEn: 'Riyadh', countryEn: 'Saudi Arabia', method: 4, name: 'القنصلية العامة بالرياض', address: '6511 شارع عبدالله السهمي، حي السفارات، الرياض', phone: '+966114807304', hours: 'الأحد – الخميس', lat: 24.67219, lng: 46.62281, url: 'https://riyadh.egyptconsulates.org/', services: ['جوازات السفر', 'التوكيلات والتصديقات', 'المواليد والأحوال المدنية'] },
  { country: 'السعودية — جدة', cityEn: 'Jeddah', countryEn: 'Saudi Arabia', method: 4, name: 'القنصلية العامة بجدة', address: 'حي الروضة، شارع ابن أبي حفصة، جدة', phone: '+966126605205', hours: 'الأحد – الخميس: 9 ص – 3 م', lat: 21.56756, lng: 39.16831, url: 'https://jeddah.egyptconsulates.org/', services: ['جوازات السفر', 'الفيش الجنائي', 'التصديقات والعمالة'] },
  { country: 'الإمارات — أبوظبي', cityEn: 'Abu Dhabi', countryEn: 'United Arab Emirates', method: 8, name: 'سفارة مصر بأبوظبي', address: 'طريق المطار القديم، الحي الدبلوماسي، أبوظبي', phone: '+97128137000', hours: 'الاثنين – الخميس: 9 ص – 2 م', lat: 24.42498, lng: 54.43662, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات', 'شؤون الطلبة'] },
  { country: 'الإمارات — دبي', cityEn: 'Dubai', countryEn: 'United Arab Emirates', method: 8, name: 'القنصلية العامة بدبي', address: 'منطقة أم هرير الأولى، القنصليات، دبي', phone: '+97143971122', hours: 'من 8:30 ص إلى 3 م (الأيام غير مؤكدة)', lat: 25.2389, lng: 55.3137, url: 'https://dubai.egyptconsulates.org/', services: ['جوازات السفر', 'التصديقات', 'الأحوال المدنية'] },
  { country: 'الكويت', cityEn: 'Kuwait City', countryEn: 'Kuwait', method: 9, name: 'القنصلية العامة بالكويت', address: 'جنوب السرة، منطقة السلام، قطعة 5، شارع 403', phone: '+96525234491', hours: 'الأحد – الخميس: 8:30 ص – 2 م', lat: 29.2775, lng: 47.9912, url: 'https://egyconskwt.com/', services: ['جوازات السفر', 'التوكيلات', 'الفيش الجنائي'] },
  { country: 'قطر — الدوحة', cityEn: 'Doha', countryEn: 'Qatar', method: 10, name: 'سفارة مصر بالدوحة', address: 'منطقة الدفنة، الحي الدبلوماسي، الدوحة', phone: '+97444832424', hours: 'الأحد – الخميس: 9 ص – 2 م', lat: 25.3338, lng: 51.5245, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات والتصديقات', 'المواليد'] },
  { country: 'عُمان — مسقط', cityEn: 'Muscat', countryEn: 'Oman', method: 8, name: 'سفارة مصر بمسقط', address: 'المنطقة الدبلوماسية، شارع جامعة الدول العربية، مبنى 46، الخوير، مسقط', phone: '+96824600411', hours: 'الأحد – الخميس: 9 ص – 2 م', lat: 23.6002, lng: 58.4418, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التصديقات', 'الأحوال المدنية'] },
  {
  "country": "البحرين — المنامة",
  "cityEn": "Manama",
  "countryEn": "Bahrain",
  "method": 8,
  "name": "سفارة مصر بالمنامة",
  "address": "فيلا 18، طريق 33، مجمع 332، الماحوز، المنامة",
  "phone": "+97317720005",
  "hours": "الأحد – الخميس: 9 ص – 2 م",
  "lat": 26.2124,
  "lng": 50.5882,
  "url": "https://www.mfa.gov.eg/",
  "services": [
    "جوازات السفر",
    "التوكيلات",
    "التصديقات"
  ]
},
  { country: 'الأردن — عمّان', cityEn: 'Amman', countryEn: 'Jordan', method: 5, name: 'سفارة مصر بعمّان', address: 'عبدون، شارع محمد علي بدير، مبنى 7، عمّان', phone: '+96265605175', hours: 'الأحد – الخميس: 9 ص – 2 م', lat: 31.9419, lng: 35.8935, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'العمالة والتصديقات', 'الأحوال المدنية'] },
  { country: 'المملكة المتحدة — لندن', cityEn: 'London', countryEn: 'United Kingdom', method: 3, name: 'القنصلية العامة بلندن', address: '2 Lowndes Street, London SW1X 9ET', phone: '+442072359777', hours: 'الاثنين – الجمعة: 9:30 ص – 1 م', lat: 51.4988, lng: -0.1566, url: 'https://egyptconsulate.co.uk/', services: ['جوازات السفر', 'التوكيلات والتصديقات', 'المواليد'] },
  { country: 'ألمانيا — برلين', cityEn: 'Berlin', countryEn: 'Germany', method: 3, name: 'سفارة مصر ببرلين', address: 'Stauffenbergstraße 6-7, 10785 Berlin', phone: '+49304775470', hours: 'الاثنين – الجمعة: 9:30 ص – 12 ظهرًا (القسم القنصلي)', lat: 52.5072, lng: 13.3647, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التصديقات', 'شؤون الطلبة'] },
  { country: 'فرنسا — باريس', cityEn: 'Paris', countryEn: 'France', method: 12, name: 'قنصلية مصر في نويي سور سين (باريس)', address: '53 Boulevard Bineau, 92200 Neuilly-sur-Seine', phone: '+33155214370', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 48.8895, lng: 2.2756, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات', 'المواليد'] },
  { country: 'إيطاليا — روما', cityEn: 'Rome', countryEn: 'Italy', method: 3, name: 'سفارة مصر بروما', address: 'Via Salaria 267, 00199 Roma', phone: '+39068440191', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 41.9192, lng: 12.5021, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التصديقات', 'الأحوال المدنية'] },
  { country: 'إيطاليا — ميلانو', cityEn: 'Milan', countryEn: 'Italy', method: 3, name: 'القنصلية العامة بميلانو', address: 'Via Timavo 17, 20124 Milano', phone: '+390229516360', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 45.4893, lng: 9.1932, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات', 'التصديقات'] },
  { country: 'الولايات المتحدة — واشنطن', cityEn: 'Washington', countryEn: 'United States', method: 2, name: 'سفارة مصر بواشنطن', address: '3521 International Ct NW, Washington DC', phone: '+12028955400', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 38.9438, lng: -77.0681, url: 'https://egyptembassy.net/', services: ['جوازات السفر', 'التوكيلات', 'التصديقات'] },
  { country: 'الولايات المتحدة — نيويورك', cityEn: 'New York', countryEn: 'United States', method: 2, name: 'القنصلية العامة بنيويورك', address: '1110 Second Avenue, New York, NY 10022', phone: '+12127597120', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 40.7604, lng: -73.9647, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التصديقات', 'الأحوال المدنية'] },
  { country: 'كندا — أوتاوا', cityEn: 'Ottawa', countryEn: 'Canada', method: 2, name: 'سفارة مصر بأوتاوا', address: '454 Laurier Ave E, Ottawa, ON', phone: '+16132344931', hours: 'الاثنين – الجمعة: 9 ص – 1 م', lat: 45.4272, lng: -75.6761, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات', 'المواليد'] },
  { country: 'أستراليا — كانبرا', cityEn: 'Canberra', countryEn: 'Australia', method: 3, name: 'سفارة مصر بكانبرا', address: '1 Darwin Ave, Yarralumla ACT 2600', phone: '+61262734437', hours: 'الاثنين – الجمعة: 9 ص – 2 م', lat: -35.3082, lng: 149.1066, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التوكيلات', 'التصديقات'] },
  { country: 'تركيا — أنقرة', cityEn: 'Ankara', countryEn: 'Turkey', method: 13, name: 'سفارة مصر بأنقرة', address: 'Atatürk Bulvarı No: 126, Kavaklıdere, Ankara', phone: '+903124261026', hours: 'الاثنين – الجمعة: 9 ص – 2 م', lat: 39.9082, lng: 32.8559, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'التصديقات', 'شؤون الطلبة'] },
  { country: 'ماليزيا — كوالالمبور', cityEn: 'Kuala Lumpur', countryEn: 'Malaysia', method: 3, name: 'سفارة مصر بكوالالمبور', address: '12 Jalan Ru, Off Jalan Ampang Hilir, KL', phone: '+60342568184', hours: 'الاثنين – الجمعة: 9 ص – 5 م (القسم القنصلي: التقديم 9 – 12، الاستلام 4 – 5)', lat: 3.1602, lng: 101.7372, url: 'https://www.mfa.gov.eg/', services: ['جوازات السفر', 'شؤون الطلبة والأزهر', 'التصديقات'] }
]
