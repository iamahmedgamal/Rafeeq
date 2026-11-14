export const ABROAD_META = {
  prayerApi: 'https://api.aladhan.com/v1/timingsByCity',
  source: 'وزارة الخارجية والهجرة وشؤون المصريين بالخارج · القنصليات الرسمية · AlAdhan API · منصة أبناؤنا في الخارج',
  verifiedAt: '2026-11-14',
  note: 'مواعيد العمل الرسمية قد تتغير في العطلات الرسمية للدولة المضيفة أو الأعياد المصرية. تأكد عبر موقع البعثة قبل التوجه.'
}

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
  {
    country: 'السعودية — الرياض',
    cityEn: 'Riyadh',
    countryEn: 'Saudi Arabia',
    method: 4,
    name: 'سفارة وقنصلية جمهورية مصر العربية بالرياض',
    address: '6511 شارع عبدالله السهمي، حي السفارات، الرياض 12511',
    phone: '+966114810159',
    hours: 'الأحد – الخميس',
    lat: 24.67219,
    lng: 46.62281,
    url: 'https://riyadh.egyptconsulates.org/'
  },
  {
    country: 'السعودية — جدة',
    cityEn: 'Jeddah',
    countryEn: 'Saudi Arabia',
    method: 4,
    name: 'القنصلية العامة لجمهورية مصر العربية بجدة',
    address: 'حي الروضة، شارع ابن أبي حفصة، جدة',
    phone: '+966126605205',
    hours: 'الأحد – الخميس: 9 ص – 3 م',
    lat: 21.56756,
    lng: 39.16831,
    url: 'https://jeddah.egyptconsulates.org/'
  },
  {
    country: 'الإمارات — أبوظبي',
    cityEn: 'Abu Dhabi',
    countryEn: 'United Arab Emirates',
    method: 8,
    name: 'سفارة جمهورية مصر العربية بأبوظبي',
    address: '77 شارع السفارات، الروضة، أبوظبي',
    phone: '+97128137000',
    hours: 'الإثنين – الخميس: 9 ص – 2 م · الجمعة: 9 – 11:30 ص',
    lat: 24.42498,
    lng: 54.43662,
    url: 'https://www.facebook.com/profile.php?id=100068796596741'
  },
  {
    country: 'الكويت',
    cityEn: 'Kuwait City',
    countryEn: 'Kuwait',
    method: 9,
    name: 'القنصلية العامة لجمهورية مصر العربية بالكويت',
    address: 'جنوب السرة، منطقة السلام، قطعة 5، شارع 403، فيلا 21',
    phone: '+96525234491',
    hours: 'الأحد – الخميس: 8:30 ص – 1:45 م',
    lat: 29.28919,
    lng: 48.01881,
    url: 'https://egyconskwt.com/'
  },
  {
    country: 'قطر — الدوحة',
    cityEn: 'Doha',
    countryEn: 'Qatar',
    method: 10,
    name: 'سفارة جمهورية مصر العربية بالدوحة',
    address: 'منطقة عنيزة الجديدة (New Onzia)، الدوحة',
    phone: '+97444832424',
    hours: 'الأحد – الخميس',
    lat: 25.34694,
    lng: 51.51731,
    url: ''
  },
  {
    country: 'المملكة المتحدة — لندن',
    cityEn: 'London',
    countryEn: 'United Kingdom',
    method: 3,
    name: 'سفارة جمهورية مصر العربية بلندن',
    address: '26 South Street, Mayfair, London W1K 1DW (القنصلية: 2 Lowndes St)',
    phone: '+442072359777',
    hours: 'الإثنين – الجمعة: 9:30 ص – 3 م',
    lat: 51.50810,
    lng: -0.15200,
    url: 'https://egyptconsulate.co.uk/contact-info/'
  },
  {
    country: 'الولايات المتحدة — واشنطن',
    cityEn: 'Washington',
    countryEn: 'United States',
    method: 2,
    name: 'سفارة جمهورية مصر العربية بواشنطن',
    address: '3521 International Court NW, Washington, DC 20008',
    phone: '+12029666342',
    hours: 'الإثنين – الجمعة: 9:30 ص – 12:30 م (القنصلية)',
    lat: 38.94500,
    lng: -77.06810,
    url: 'https://egyptembassy.net/'
  },
  {
    country: 'ألمانيا — برلين',
    cityEn: 'Berlin',
    countryEn: 'Germany',
    method: 3,
    name: 'سفارة جمهورية مصر العربية ببرلين',
    address: 'Stauffenbergstraße 6-7, 10785 Berlin',
    phone: '+49304775470',
    hours: 'الإثنين – الجمعة: 9:30 ص – 12 م',
    lat: 52.50869,
    lng: 13.36332,
    url: 'https://www.egyptian-embassy.de/'
  },
  {
    country: 'فرنسا — باريس',
    cityEn: 'Paris',
    countryEn: 'France',
    method: 12,
    name: 'سفارة جمهورية مصر العربية بباريس',
    address: "56 Avenue d'Iéna, 75116 Paris",
    phone: '+33153678830',
    hours: 'الإثنين – الجمعة: 9:30 ص – 3:30 م',
    lat: 48.86781,
    lng: 2.29619,
    url: ''
  },
  {
    country: 'إيطاليا — روما',
    cityEn: 'Rome',
    countryEn: 'Italy',
    method: 3,
    name: 'سفارة جمهورية مصر العربية بروما',
    address: 'Via Salaria 267, 00199 Roma',
    phone: '+39068440191',
    hours: 'الإثنين – الجمعة: 9:30 ص – 1:30 م',
    lat: 41.92619,
    lng: 12.50239,
    url: ''
  }
]
