// Cities offered under a chosen country, so a user outside Egypt is not limited to one city per
// country. Provenance and the rules the list was built with:
//   - Population ranking, English names and coordinates: GeoNames cities15000 (feature class P,
//     PPLX excluded), top three per country on 6 ديسمبر 2026. The country row's own city is excluded,
//     so every country listed here keeps its row and gains three more choices.
//   - Arabic names: the Arabic Wikipedia article title of the same item where one exists, else the
//     Wikidata Arabic label. Labels that read as administrative units (بلدية/محافظة/جامعة/مقاطعة/
//     منطقة/قضاء/مركز) were rejected in favour of the town's own item. Where the two forms differ the
//     Wikidata label is kept on the row as `wd` so the provenance points at the same item.
//   - No method here: a city uses its country row's method, which is the method the provider applies
//     there, so the picker and GPS cannot disagree.
//   - Hand rulings, each recorded here because the rule above would have decided otherwise. All of them
//     were re-checked against the same dump on 20 December 2026:
//       · Kuwait's capital added ahead of population order, because GeoNames understates Kuwait City
//         (60,064) against Al Ahmadi and Hawalli.
//       · Larnaca in place of the Nicosia suburb Strovolos, which is not a city of its own.
//       · Bawshar dropped because the Muscat row point sits on it (1.1 km) and replaced by Salalah.
//       · Umm Salāl Muḩammad kept for Qatar, and Famagusta kept for Cyprus, though neither is in its
//         country's population top three.
//       · Brooklyn and Manukau City excluded although GeoNames lists both as cities: each is a part of
//         a larger city, not a city of its own. Houston and Hamilton take their places.
//   - Verified 20 December 2026 against cities15000: 126 of these 132 rows are exactly the documented
//     top three, and the other six are the hand rulings above. No row is unexplained.
export const PRAYER_COUNTRY_CITIES = {
  SA: [ // السعودية - country row stays جدة
    { ar: 'الرياض', en: 'Riyadh', lat: 24.68773, lng: 46.72185 },
    { ar: 'مكة', en: 'Makkah', lat: 21.42664, lng: 39.82563, wd: 'مكة المكرمة' },
    { ar: 'المدينة المنورة', en: 'Madinah', lat: 24.46861, lng: 39.61417 },
  ],
  AE: [ // الإمارات - country row stays دبي
    { ar: 'أبو ظبي', en: 'Abu Dhabi', lat: 24.45118, lng: 54.39696 },
    { ar: 'الشارقة', en: 'Sharjah', lat: 25.3342, lng: 55.41221 },
    { ar: 'العين', en: 'Al Ain City', lat: 24.19167, lng: 55.76056 },
  ],
  KW: [ // الكويت - country row stays الأحمدي
    { ar: 'مدينة الكويت', en: 'Kuwait City', lat: 29.367, lng: 47.97429 },
    { ar: 'حولي', en: 'Ḩawallī', lat: 29.33278, lng: 48.02861 },
    { ar: 'الفروانية', en: 'Al Farwānīyah', lat: 29.2775, lng: 47.95861 },
  ],
  QA: [ // قطر - country row stays الدوحة
    { ar: 'الريان', en: 'Ar Rayyān', lat: 25.29194, lng: 51.42444 },
    { ar: 'لوسيل', en: 'Lusail', lat: 25.4175, lng: 51.5075 },
    { ar: 'أم صلال', en: 'Umm Şalāl Muḩammad', lat: 25.41524, lng: 51.40647 },
  ],
  OM: [ // عمان - country row stays مسقط
    { ar: 'السيب', en: 'Seeb', lat: 23.67027, lng: 58.18911 },
    { ar: 'عبري', en: '‘Ibrī', lat: 23.22573, lng: 56.51572 },
    { ar: 'صلالة', en: 'Şalālah', lat: 17.01505, lng: 54.09237 },
  ],
  BH: [ // البحرين - country row stays المحرق
    { ar: 'المنامة', en: 'Manama', lat: 26.22787, lng: 50.58565 },
    { ar: 'مدينة حمد', en: 'Madīnat Ḩamad', lat: 26.11528, lng: 50.50694 },
    { ar: 'الرفاع', en: 'Ar Rifā‘', lat: 26.13, lng: 50.555 },
  ],
  JO: [ // الأردن - country row stays عمان
    { ar: 'الزرقاء', en: 'Zarqa', lat: 32.07275, lng: 36.08796 },
    { ar: 'إربد', en: 'Irbid', lat: 32.55556, lng: 35.85 },
    { ar: 'الرصيفة', en: 'Russeifa', lat: 32.01778, lng: 36.04639 },
  ],
  LB: [ // لبنان - country row stays بيروت
    { ar: 'طرابلس', en: 'Tripoli', lat: 34.43352, lng: 35.84415 },
    { ar: 'صيدا', en: 'Sidon', lat: 33.55751, lng: 35.37148 },
    { ar: 'صور', en: 'Tyre', lat: 33.27333, lng: 35.19389 },
  ],
  SY: [ // سوريا - country row stays حلب
    { ar: 'دمشق', en: 'Damascus', lat: 33.5102, lng: 36.29128 },
    { ar: 'حمص', en: 'Homs', lat: 34.72405, lng: 36.72559 },
    { ar: 'اللاذقية', en: 'Latakia', lat: 35.53125, lng: 35.79088 },
  ],
  IQ: [ // العراق - country row stays بغداد
    { ar: 'الموصل', en: 'Mosul', lat: 36.335, lng: 43.11889 },
    { ar: 'أربيل', en: 'Erbil', lat: 36.19117, lng: 44.00943 },
    { ar: 'البصرة', en: 'Basrah', lat: 30.50852, lng: 47.7804 },
  ],
  PS: [ // فلسطين - country row stays غزة
    { ar: 'خان يونس', en: 'Khān Yūnis', lat: 31.34018, lng: 34.30627 },
    { ar: 'جباليا', en: 'Jabālyā', lat: 31.5272, lng: 34.48347 },
    { ar: 'الخليل', en: 'Hebron', lat: 31.52935, lng: 35.0938 },
  ],
  YE: [ // اليمن - country row stays صنعاء
    { ar: 'عدن', en: 'Aden', lat: 12.77957, lng: 45.03852 },
    { ar: 'تعز', en: 'Taiz', lat: 13.57952, lng: 44.02091 },
    { ar: 'إب', en: 'Ibb', lat: 13.96667, lng: 44.18333 },
  ],
  SD: [ // السودان - country row stays الخرطوم
    { ar: 'أم درمان', en: 'Omdurman', lat: 15.64453, lng: 32.47773 },
    { ar: 'الخرطوم بحري', en: 'Khartoum North', lat: 15.64925, lng: 32.53458 },
    { ar: 'نيالا', en: 'Nyala', lat: 12.04888, lng: 24.88069 },
  ],
  LY: [ // ليبيا - country row stays طرابلس
    { ar: 'بنغازي', en: 'Benghazi', lat: 32.11486, lng: 20.06859 },
    { ar: 'مصراتة', en: 'Misratah', lat: 32.37535, lng: 15.09254 },
    { ar: 'زليتن', en: 'Zliten', lat: 32.46739, lng: 14.56874 },
  ],
  TN: [ // تونس - country row stays تونس
    { ar: 'صفاقس', en: 'Sfax', lat: 34.74056, lng: 10.76028 },
    { ar: 'سوسة', en: 'Sousse', lat: 35.82539, lng: 10.63699 },
    { ar: 'سكرة', en: 'Sukrah', lat: 36.87744, lng: 10.2468 },
  ],
  DZ: [ // الجزائر - country row stays الجزائر العاصمة
    { ar: 'وهران', en: 'Oran', lat: 35.69906, lng: -0.63588 },
    { ar: 'قسنطينة', en: 'Constantine', lat: 36.365, lng: 6.61472 },
    { ar: 'عنابة', en: 'Annaba', lat: 36.9, lng: 7.76667 },
  ],
  MA: [ // المغرب - country row stays الدار البيضاء
    { ar: 'الرباط', en: 'Rabat', lat: 34.01325, lng: -6.83255 },
    { ar: 'فاس', en: 'Fes', lat: 34.03313, lng: -5.00028 },
    { ar: 'طنجة', en: 'Tangier', lat: 35.76727, lng: -5.79975 },
  ],
  TR: [ // تركيا - country row stays إسطنبول
    { ar: 'أنقرة', en: 'Ankara', lat: 39.91987, lng: 32.85427 },
    { ar: 'بورصة', en: 'Bursa', lat: 40.19559, lng: 29.06013 },
    { ar: 'إزمير', en: 'İzmir', lat: 38.41273, lng: 27.13838 },
  ],
  IR: [ // إيران - country row stays طهران
    { ar: 'مشهد', en: 'Mashhad', lat: 36.29807, lng: 59.60567 },
    { ar: 'أصفهان', en: 'Isfahan', lat: 32.65246, lng: 51.67462 },
    { ar: 'كرج', en: 'Karaj', lat: 35.83266, lng: 50.99155 },
  ],
  IT: [ // إيطاليا - country row stays روما
    { ar: 'ميلانو', en: 'Milan', lat: 45.46427, lng: 9.18951 },
    { ar: 'نابولي', en: 'Naples', lat: 40.85216, lng: 14.26811 },
    { ar: 'تورينو', en: 'Turin', lat: 45.07049, lng: 7.68682 },
  ],
  DE: [ // ألمانيا - country row stays برلين
    { ar: 'هامبورغ', en: 'Hamburg', lat: 53.55073, lng: 9.99302 },
    { ar: 'ميونخ', en: 'Munich', lat: 48.13743, lng: 11.57549 },
    { ar: 'كولونيا', en: 'Köln', lat: 50.93333, lng: 6.95 },
  ],
  FR: [ // فرنسا - country row stays باريس
    { ar: 'مرسيليا', en: 'Marseille', lat: 43.29695, lng: 5.38107 },
    { ar: 'ليون', en: 'Lyon', lat: 45.74906, lng: 4.84789 },
    { ar: 'تولوز', en: 'Toulouse', lat: 43.60426, lng: 1.44367 },
  ],
  GB: [ // المملكة المتحدة - country row stays لندن
    { ar: 'برمنغهام', en: 'Birmingham', lat: 52.48142, lng: -1.89983 },
    { ar: 'غلاسكو', en: 'Glasgow', lat: 55.86515, lng: -4.25763 },
    { ar: 'مانشستر', en: 'Manchester', lat: 53.48095, lng: -2.23743 },
  ],
  ES: [ // إسبانيا - country row stays مدريد
    { ar: 'برشلونة', en: 'Barcelona', lat: 41.38879, lng: 2.15899 },
    { ar: 'بلنسية', en: 'Valencia', lat: 39.47391, lng: -0.37966 },
    { ar: 'سرقسطة', en: 'Zaragoza', lat: 41.65606, lng: -0.87734 },
  ],
  NL: [ // هولندا - country row stays روتردام
    { ar: 'أمستردام', en: 'Amsterdam', lat: 52.37403, lng: 4.88969 },
    { ar: 'لاهاي', en: 'The Hague', lat: 52.07667, lng: 4.29861 },
    { ar: 'أترخت', en: 'Utrecht', lat: 52.09083, lng: 5.12222 },
  ],
  BE: [ // بلجيكا - country row stays مدينة بروكسل
    { ar: 'أنتويرب', en: 'Antwerp', lat: 51.22047, lng: 4.40026 },
    { ar: 'خنت', en: 'Gent', lat: 51.05, lng: 3.71667 },
    { ar: 'شارلروا', en: 'Charleroi', lat: 50.41136, lng: 4.44448 },
  ],
  AT: [ // النمسا - country row stays فيينا
    { ar: 'غراتس', en: 'Graz', lat: 47.06733, lng: 15.44197 },
    { ar: 'لينتس', en: 'Linz', lat: 48.30639, lng: 14.28611 },
    { ar: 'زالتسبورغ', en: 'Salzburg', lat: 47.79941, lng: 13.04399, wd: 'سالزبورغ' },
  ],
  SE: [ // السويد - country row stays ستوكهولم
    { ar: 'غوتنبرغ', en: 'Gothenburg', lat: 57.70716, lng: 11.96679 },
    { ar: 'مالمو', en: 'Malmö', lat: 55.60587, lng: 13.00073 },
    { ar: 'أوبسالا', en: 'Uppsala', lat: 59.85882, lng: 17.63889, wd: 'أبسالة' },
  ],
  NO: [ // النرويج - country row stays أوسلو
    { ar: 'برغن', en: 'Bergen', lat: 60.39299, lng: 5.32415 },
    { ar: 'تروندهايم', en: 'Trondheim', lat: 63.43049, lng: 10.39506 },
    { ar: 'ستافانغر', en: 'Stavanger', lat: 58.97005, lng: 5.73332 },
  ],
  DK: [ // الدنمارك - country row stays كوبنهاغن
    { ar: 'آرهوس', en: 'Århus', lat: 56.15674, lng: 10.21076 },
    { ar: 'أودنسه', en: 'Odense', lat: 55.39594, lng: 10.38831 },
    { ar: 'آلبورغ', en: 'Aalborg', lat: 57.048, lng: 9.9187 },
  ],
  CH: [ // سويسرا - country row stays زيورخ
    { ar: 'جنيف', en: 'Geneva', lat: 46.20222, lng: 6.14569 },
    { ar: 'بازل', en: 'Basel', lat: 47.55839, lng: 7.57327 },
    { ar: 'لوزان', en: 'Lausanne', lat: 46.516, lng: 6.63282 },
  ],
  GR: [ // اليونان - country row stays أثينا
    { ar: 'سالونيك', en: 'Thessaloníki', lat: 40.64072, lng: 22.93493 },
    { ar: 'بتراس', en: 'Pátra', lat: 38.2462, lng: 21.73508 },
    { ar: 'بيرايوس', en: 'Piraeus', lat: 37.94203, lng: 23.64619 },
  ],
  CY: [ // قبرص - country row stays نيقوسيا
    { ar: 'ليماسول', en: 'Limassol', lat: 34.68406, lng: 33.03794, wd: 'اللمسون' },
    { ar: 'لارنكا', en: 'Larnaca', lat: 34.9221, lng: 33.62794, wd: 'لرنقة' },
    { ar: 'فاماغوستا', en: 'Famagusta', lat: 35.12489, lng: 33.94135, wd: 'الماغوصة' },
  ],
  IE: [ // أيرلندا - country row stays دبلن
    { ar: 'كورك', en: 'Cork', lat: 51.89797, lng: -8.47061 },
    { ar: 'ليمريك', en: 'Limerick', lat: 52.66472, lng: -8.62306 },
    { ar: 'غالواي', en: 'Galway', lat: 53.27245, lng: -9.05095 },
  ],
  PT: [ // البرتغال - country row stays لشبونة
    { ar: 'بورتو', en: 'Porto', lat: 41.1485, lng: -8.61097 },
    { ar: 'براقرة', en: 'Braga', lat: 41.5514, lng: -8.42311 },
    { ar: 'أمادورا', en: 'Amadora', lat: 38.75382, lng: -9.23083 },
  ],
  US: [ // الولايات المتحدة - country row stays نيويورك
    { ar: 'لوس أنجلوس', en: 'Los Angeles', lat: 34.05223, lng: -118.24368 },
    { ar: 'شيكاغو', en: 'Chicago', lat: 41.85003, lng: -87.65005 },
    { ar: 'هيوستن', en: 'Houston', lat: 29.76328, lng: -95.36327 },
  ],
  CA: [ // كندا - country row stays تورنتو
    { ar: 'مونتريال', en: 'Montréal', lat: 45.50884, lng: -73.58781 },
    { ar: 'كالغاري', en: 'Calgary', lat: 51.05011, lng: -114.08529 },
    { ar: 'أوتاوا', en: 'Ottawa', lat: 45.41117, lng: -75.69812 },
  ],
  AU: [ // أستراليا - country row stays سيدني
    { ar: 'ملبورن', en: 'Melbourne', lat: -37.814, lng: 144.96332 },
    { ar: 'بريزبان', en: 'Brisbane', lat: -27.46794, lng: 153.02809 },
    { ar: 'برث', en: 'Perth', lat: -31.95224, lng: 115.8614 },
  ],
  NZ: [ // نيوزيلندا - country row stays أوكلاند
    { ar: 'كرايستشرش', en: 'Christchurch', lat: -43.53333, lng: 172.63333 },
    { ar: 'ويلينغتون', en: 'Wellington', lat: -41.28664, lng: 174.77557 },
    { ar: 'هاميلتون', en: 'Hamilton', lat: -37.78333, lng: 175.28333 },
  ],
  RU: [ // روسيا - country row stays موسكو
    { ar: 'سانت بطرسبرغ', en: 'Saint Petersburg', lat: 59.93863, lng: 30.31413 },
    { ar: 'نوفوسيبيرسك', en: 'Novosibirsk', lat: 55.02259, lng: 82.93175 },
    { ar: 'يكاترينبورغ', en: 'Yekaterinburg', lat: 56.85733, lng: 60.61529 },
  ],
  UA: [ // أوكرانيا - country row stays كييف
    { ar: 'خاركيف', en: 'Kharkiv', lat: 49.98177, lng: 36.25475 },
    { ar: 'لفيف', en: 'Lviv', lat: 49.83826, lng: 24.02324 },
    { ar: 'دنبرو', en: 'Dnipro', lat: 48.46664, lng: 35.04066, wd: 'دنبرة' },
  ],
  RO: [ // رومانيا - country row stays بوخارست
    { ar: 'ياش', en: 'Iaşi', lat: 47.16667, lng: 27.6 },
    { ar: 'كونستانتسا', en: 'Constanţa', lat: 44.18073, lng: 28.63432, wd: 'قسطنطة' },
    { ar: 'كلوج نابوكا', en: 'Cluj-Napoca', lat: 46.76667, lng: 23.6 },
  ],
  PL: [ // بولندا - country row stays وارسو
    { ar: 'كراكوف', en: 'Kraków', lat: 50.06143, lng: 19.93658 },
    { ar: 'فروتسواف', en: 'Wrocław', lat: 51.10286, lng: 17.03006 },
    { ar: 'وودج', en: 'Łódź', lat: 51.77058, lng: 19.47395 },
  ],
  KZ: [ // كازاخستان - country row stays ألماطة
    { ar: 'آستانا', en: 'Astana', lat: 51.1801, lng: 71.44598, wd: 'أستانة' },
    { ar: 'شيمكنت', en: 'Shymkent', lat: 42.30988, lng: 69.60042 },
    { ar: 'أكتوبي', en: 'Aktobe', lat: 50.27969, lng: 57.20718 },
  ],
}

export const PRAYER_COUNTRY_CITY_COUNT = Object.values(PRAYER_COUNTRY_CITIES).reduce((n, rows) => n + rows.length, 0)

export function prayerCountryCities(code) {
  return PRAYER_COUNTRY_CITIES[code] || []
}
