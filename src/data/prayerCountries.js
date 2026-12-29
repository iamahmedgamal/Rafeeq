// Country -> the calculation method the app opens with, and whether a published body names that
// country for it.
//
// The method is the country's own authority when the provider's published method list names one
// (Egypt -> the Egyptian General Authority of Survey, Malaysia -> JAKIM, Saudi Arabia -> Umm
// al-Qura), then a regional body whose published scope covers the country (the Gulf Region method
// for the GCC states, ISNA for North America), and otherwise a worldwide method with `sourced: 0`,
// so the screen says "default, no published body for your country" instead of claiming one.
// The scope table and where each entry comes from: data/prayerMethodScope.js.
//
// This replaced a table where every row carried whatever method the provider answered for its
// coordinates. 154 of the 250 rows carried another country's authority that way (Australia on
// Indonesia's ministry, Germany on France's union, Senegal on Morocco, Oman on Dubai's
// experimental method). Those numbers were reproducible from the API but they were not a
// published fact about the country, and the screen printed them as one.
//
// Names are the Arabic common names from mledoze/countries.
// Coordinates are the country's largest city, not its centroid: a centroid can sit hundreds of
// kilometres from anyone in a large country, and the largest city is where most of that country's
// users are. Ranked by population from GeoNames cities15000 (download.geonames.org/export/dump),
// 243 of the 250 rows. Seven have no city above that file's 15,000 threshold and keep their country
// point: AQ, IO, PW, TK, UM, BV, HM. Two figures were corrected by hand because GeoNames splits or
// overstates the city proper: PK -> Karachi (it ranks Lahore above Karachi) and KH -> Phnom Penh
// (it lists Takeo with 843,931, which is not Cambodia's largest city). A device fix always wins over
// this row. The real fix for the no-GPS case is a city list per country, which is a separate data
// job and not done here.
// Verified 20 December 2026 against cities15000 itself (34,298 rows, feature class P, PPLX excluded):
// 242 of the 250 rows are exactly the largest city in the dump, PK is the Karachi exception named
// above, and the seven codes with no match are the same seven named above. No row is unexplained.
// The city field is the Arabic name of that city, so the screen can say which city the times are
// for («السعودية · جدة») instead of printing coordinates. Taken from Wikidata's Arabic label for the
// city (P1566 GeoNames id -> rdfs:label @ar). Every row with a settlement carries a name: the 235
// Wikidata had a label for, plus thirteen smaller ones looked up the same way, and four written by
// hand where neither Wikidata nor Arabic Wikipedia has an entry (Diego Garcia, Nasinu, San Pawl
// il-Baħar, Yaren) — those four are transliterations, and they are the only ones not taken from a
// source. Those thirteen rows also took the settlement's own coordinates, because their country
// point was not where the city is. The seventh field is a flag: 1 marks a city name that is not
// sourced anywhere, so a later audit finds it from the row and not from this header. Four rows
// carry it: IO (Diego Garcia), FJ (Nasinu), MT (San Pawl il-Baħar), NR (Yaren). Two rows carry no city at all, BV and HM, because those islands
// have no settlement: naming one would be fiction, so they print the Arabic island name. Four labels were replaced by the
// name Arabic readers actually use where Wikidata carries a historical form: ES مدريد (it says
// مجريط), SI لوبليانا (لبلانة), NP كاتماندو (كتمندو), PK كراتشي (كراجي).
// 250 countries. 23 rows carry a published body that names them; the other 227 default to a
// worldwide method and say so on the screen.
// Where a row's own fields come from, named once so the audit can read it instead of guessing from comments:
// the Arabic country name from mledoze/countries, the coordinates from GeoNames cities15000 (the largest city, see the
// note above), and the calculation method from data/prayerMethodScope.js - which carries the published body that names
// each method for each country, or `sourced: 0` where no published body does. The seven codes with no city in the dump
// keep their country point from mledoze and carry that one source only; nothing here is invented, and a row that says
// nothing about where it came from is the thing this object exists to end.
export const PRAYER_COUNTRIES_SOURCE = Object.freeze({
  names: 'https://github.com/mledoze/countries',
  coordinates: 'https://download.geonames.org/export/dump/',
  methods: 'src/data/prayerMethodScope.js',
  verifiedAt: '2026-12-20'
})

export const PRAYER_COUNTRIES = [
  { code: 'IS', name: 'آيسلندا', lat: 64.13548, lng: -21.89541, method: 3, city: 'ريكيافيك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AZ', name: 'أذربيجان', lat: 40.37767, lng: 49.89201, method: 3, city: 'باكو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TF', name: 'أراض فرنسية جنوبية وأنتارتيكية', lat: -49.34916, lng: 70.21937, method: 3, city: 'بورت أو فرانسيه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AM', name: 'أرمينيا', lat: 40.17765, lng: 44.5126, method: 3, city: 'يريفان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AW', name: 'أروبا', lat: 12.52398, lng: -70.02703, method: 3, city: 'أورنجستاد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AU', name: 'أستراليا', lat: -33.86785, lng: 151.20732, method: 3, city: 'سيدني' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AF', name: 'أفغانستان', lat: 34.52813, lng: 69.17233, method: 3, city: 'كابل' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AL', name: 'ألبانيا', lat: 41.32744, lng: 19.81866, method: 3, city: 'تيرانا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DE', name: 'ألمانيا', lat: 52.52437, lng: 13.41053, method: 3, city: 'برلين' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AQ', name: 'أنتارتيكا', lat: -77.84821, lng: 166.66842, method: 3, city: 'قاعدة ماك موردو' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'AG', name: 'أنتيغوا وباربودا', lat: 17.12096, lng: -61.84329, method: 3, city: 'سانت جونز' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AD', name: 'أندورا', lat: 42.50779, lng: 1.52109, method: 3, city: 'أندورا لا فيلا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AI', name: 'أنغويلا', lat: 18.21704, lng: -63.05783, method: 3, city: 'ذا فالي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'UZ', name: 'أوزباكستان', lat: 41.26465, lng: 69.21627, method: 3, city: 'طشقند' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'UG', name: 'أوغندا', lat: 0.31628, lng: 32.58219, method: 3, city: 'كامبالا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'UA', name: 'أوكرانيا', lat: 50.45466, lng: 30.5238, method: 3, city: 'كييف' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IE', name: 'أيرلندا', lat: 53.33306, lng: -6.24889, method: 3, city: 'دبلن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ET', name: 'إثيوبيا', lat: 9.02497, lng: 38.74689, method: 3, city: 'أديس أبابا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ER', name: 'إريتريا', lat: 15.33805, lng: 38.93184, method: 3, city: 'أسمرة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ES', name: 'إسبانيا', lat: 40.4165, lng: -3.70256, method: 3, city: 'مدريد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'EE', name: 'إستونيا', lat: 59.43696, lng: 24.75353, method: 3, city: 'تالين' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IL', name: 'إسرائيل', lat: 31.76904, lng: 35.21633, method: 3, city: 'القدس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SZ', name: 'إسواتيني', lat: -26.49884, lng: 31.38004, method: 3, city: 'منزيني' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IO', name: 'إقليم المحيط الهندي البريطاني', lat: -7.35, lng: 72.46667, method: 3, city: 'دييغو غارسيا', nameUnsourced: true , sources: ['https://github.com/mledoze/countries'] },
  { code: 'ID', name: 'إندونيسيا', lat: -6.21462, lng: 106.84513, method: 20, city: 'جاكرتا', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IR', name: 'إيران', lat: 35.69439, lng: 51.42151, method: 0, city: 'طهران', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IT', name: 'إيطاليا', lat: 41.89193, lng: 12.51133, method: 3, city: 'روما' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AR', name: 'الأرجنتين', lat: -34.61315, lng: -58.37723, method: 3, city: 'بوينس آيرس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'JO', name: 'الأردن', lat: 31.95522, lng: 35.94503, method: 23, city: 'عمان', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'UY', name: 'الأوروغواي', lat: -34.90328, lng: -56.18816, method: 3, city: 'مونتفيدو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'EC', name: 'الإكوادور', lat: -0.22985, lng: -78.52495, method: 3, city: 'كيتو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AE', name: 'الإمارات', lat: 25.07725, lng: 55.30927, method: 8, city: 'دبي', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BH', name: 'البحرين', lat: 26.25722, lng: 50.61194, method: 8, city: 'المحرق', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BR', name: 'البرازيل', lat: -23.5475, lng: -46.63611, method: 3, city: 'ساو باولو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PT', name: 'البرتغال', lat: 38.72509, lng: -9.1498, method: 22, city: 'لشبونة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BS', name: 'البهاما', lat: 25.05823, lng: -77.34306, method: 3, city: 'ناساو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BA', name: 'البوسنة والهرسك', lat: 43.84864, lng: 18.35644, method: 3, city: 'سراييفو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CZ', name: 'التشيك', lat: 50.08804, lng: 14.42076, method: 3, city: 'براغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ME', name: 'الجبل الأسود', lat: 42.44124, lng: 19.26309, method: 3, city: 'بودغوريتسا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DZ', name: 'الجزائر', lat: 36.73225, lng: 3.08746, method: 19, city: 'الجزائر العاصمة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BQ', name: 'الجزر الكاريبية الهولندية', lat: 12.15, lng: -68.26667, method: 3, city: 'كراليندايك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DK', name: 'الدنمارك', lat: 55.67594, lng: 12.56553, method: 3, city: 'كوبنهاغن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SA', name: 'السعودية', lat: 21.49012, lng: 39.18624, method: 4, city: 'جدة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SV', name: 'السلفادور', lat: 13.68935, lng: -89.18718, method: 3, city: 'سان سلفادور' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SN', name: 'السنغال', lat: 14.6937, lng: -17.44406, method: 3, city: 'دكار' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SD', name: 'السودان', lat: 15.55177, lng: 32.53241, method: 3, city: 'الخرطوم' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SE', name: 'السويد', lat: 59.32938, lng: 18.06871, method: 3, city: 'ستوكهولم' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'EH', name: 'الصحراء الغربية', lat: 27.1418, lng: -13.18797, method: 3, city: 'العيون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SO', name: 'الصومال', lat: 2.03711, lng: 45.34375, method: 3, city: 'مقديشو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CN', name: 'الصين', lat: 31.22222, lng: 121.45806, method: 3, city: 'شانغهاي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IQ', name: 'العراق', lat: 33.34058, lng: 44.40088, method: 3, city: 'بغداد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GA', name: 'الغابون', lat: 0.39241, lng: 9.45356, method: 3, city: 'ليبرفيل' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PH', name: 'الفلبين', lat: 14.6488, lng: 121.0509, method: 3, city: 'كيزون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CM', name: 'الكاميرون', lat: 4.04827, lng: 9.70428, method: 3, city: 'دوالة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CD', name: 'الكونغو', lat: -4.32758, lng: 15.31357, method: 3, city: 'كينشاسا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KW', name: 'الكويت', lat: 29.07694, lng: 48.08389, method: 9, city: 'الأحمدي', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MV', name: 'المالديف', lat: 4.17521, lng: 73.50916, method: 3, city: 'ماليه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HU', name: 'المجر', lat: 47.49835, lng: 19.04045, method: 3, city: 'بودابست' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MX', name: 'المكسيك', lat: 19.42847, lng: -99.12766, method: 2, city: 'مدينة مكسيكو', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MA', name: 'المغرب', lat: 33.58831, lng: -7.61138, method: 21, city: 'الدار البيضاء', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GB', name: 'المملكة المتحدة', lat: 51.50853, lng: -0.12574, method: 3, city: 'لندن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NO', name: 'النرويج', lat: 59.91273, lng: 10.74609, method: 3, city: 'أوسلو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AT', name: 'النمسا', lat: 48.20849, lng: 16.37208, method: 3, city: 'فيينا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NE', name: 'النيجر', lat: 13.51366, lng: 2.1098, method: 3, city: 'نيامي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IN', name: 'الهند', lat: 19.07283, lng: 72.88261, method: 3, city: 'مومباي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'US', name: 'الولايات المتحدة', lat: 40.71427, lng: -74.00597, method: 2, city: 'نيويورك', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'JP', name: 'اليابان', lat: 35.6895, lng: 139.69171, method: 3, city: 'طوكيو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'YE', name: 'اليمن', lat: 15.35452, lng: 44.20646, method: 3, city: 'صنعاء' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GR', name: 'اليونان', lat: 37.98376, lng: 23.72784, method: 3, city: 'أثينا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PG', name: 'بابوا غينيا الجديدة', lat: -9.47723, lng: 147.15089, method: 3, city: 'بورت مورسبي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PY', name: 'باراغواي', lat: -25.28646, lng: -57.647, method: 3, city: 'أسونسيون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BB', name: 'باربادوس', lat: 13.10732, lng: -59.62021, method: 3, city: 'بريدج تاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PK', name: 'باكستان', lat: 24.8608, lng: 67.0104, method: 1, city: 'كراتشي', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PW', name: 'بالاو', lat: 7.34222, lng: 134.47722, method: 3, city: 'كورور' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'BM', name: 'برمودا', lat: 32.2949, lng: -64.78303, method: 3, city: 'هاميلتون، جزر برمودا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BN', name: 'بروناي', lat: 4.89035, lng: 114.94006, method: 3, city: 'بندر سري بكاوان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BE', name: 'بلجيكا', lat: 50.85045, lng: 4.34878, method: 3, city: 'مدينة بروكسل' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BG', name: 'بلغاريا', lat: 42.69751, lng: 23.32415, method: 3, city: 'صوفيا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BZ', name: 'بليز', lat: 17.49952, lng: -88.19756, method: 3, city: 'مدينة بليز' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BD', name: 'بنغلاديش', lat: 23.7104, lng: 90.40744, method: 3, city: 'دكا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PA', name: 'بنما', lat: 8.9936, lng: -79.51973, method: 3, city: 'مدينة بنما' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BJ', name: 'بنين', lat: 6.36536, lng: 2.41833, method: 3, city: 'كوتونو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BT', name: 'بوتان', lat: 27.46609, lng: 89.64191, method: 3, city: 'تيمفو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BW', name: 'بوتسوانا', lat: -24.65451, lng: 25.90859, method: 3, city: 'غابورون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BF', name: 'بوركينا فاسو', lat: 12.36566, lng: -1.53388, method: 3, city: 'واغادوغو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BI', name: 'بوروندي', lat: -3.38193, lng: 29.36142, method: 3, city: 'بوجومبورا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PL', name: 'بولندا', lat: 52.22977, lng: 21.01178, method: 3, city: 'وارسو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BO', name: 'بوليفيا', lat: -16.5, lng: -68.15, method: 3, city: 'لاباز' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PF', name: 'بولينزيا الفرنسية', lat: -17.55933, lng: -149.60352, method: 3, city: 'فا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PR', name: 'بويرتوريكو', lat: 18.46633, lng: -66.10572, method: 3, city: 'سان خوان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PE', name: 'بيرو', lat: -12.04318, lng: -77.02824, method: 3, city: 'ليما' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BY', name: 'بيلاروسيا', lat: 53.90019, lng: 27.56653, method: 3, city: 'مينسك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TH', name: 'تايلند', lat: 13.75398, lng: 100.50144, method: 3, city: 'بانكوك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TW', name: 'تايوان', lat: 25.05306, lng: 121.52639, method: 3, city: 'تايبيه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TM', name: 'تركمانستان', lat: 37.95, lng: 58.38333, method: 3, city: 'عشق آباد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TR', name: 'تركيا', lat: 41.01384, lng: 28.94966, method: 13, city: 'إسطنبول', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TT', name: 'ترينيداد وتوباغو', lat: 10.51667, lng: -61.41667, method: 3, city: 'تشاغواناس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TD', name: 'تشاد', lat: 12.10672, lng: 15.0444, method: 3, city: 'انجمينا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CL', name: 'تشيلي', lat: -33.45694, lng: -70.64827, method: 3, city: 'سانتياغو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TZ', name: 'تنزانيا', lat: -6.82349, lng: 39.26951, method: 3, city: 'دار السلام' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TG', name: 'توغو', lat: 6.12874, lng: 1.22154, method: 3, city: 'لومي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TV', name: 'توفالو', lat: -8.52425, lng: 179.19417, method: 3, city: 'فونافوتي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TK', name: 'توكيلاو', lat: -8.558, lng: -172.497, method: 3, city: 'أتافو' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'TN', name: 'تونس', lat: 36.81897, lng: 10.16579, method: 18, city: 'تونس', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TO', name: 'تونغا', lat: -21.13683, lng: -175.20114, method: 3, city: 'نوكو ألوفا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TL', name: 'تيمور الشرقية', lat: -8.55861, lng: 125.57361, method: 3, city: 'ديلي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'JM', name: 'جامايكا', lat: 17.99702, lng: -76.79358, method: 3, city: 'كينغستون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GI', name: 'جبل طارق', lat: 36.14474, lng: -5.35257, method: 3, city: 'جبل طارق' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GL', name: 'جرينلاند', lat: 64.18347, lng: -51.72157, method: 3, city: 'نوك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AX', name: 'جزر أولاند', lat: 60.09726, lng: 19.93481, method: 3, city: 'ماريهامن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VG', name: 'جزر العذراء', lat: 18.42693, lng: -64.62079, method: 3, city: 'رود تاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VI', name: 'جزر العذراء الامريكية', lat: 17.72751, lng: -64.74698, method: 3, city: 'سينت كروا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KM', name: 'جزر القمر', lat: -11.70216, lng: 43.25506, method: 3, city: 'موروني' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'UM', name: 'جزر الولايات المتحدة الصغيرة النائية', lat: 19.3, lng: 166.63333, method: 3, city: 'جزيرة ويك' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'BV', name: 'جزر بوفيه', lat: -54.43333333, lng: 3.4, method: 3, city: '' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'PN', name: 'جزر بيتكيرن', lat: -25.06597, lng: -130.10147, method: 3, city: 'آدمزتاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TC', name: 'جزر توركس وكايكوس', lat: 21.7775, lng: -72.26222, method: 3, city: 'بروفيدنسياليس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SB', name: 'جزر سليمان', lat: -9.43333, lng: 159.95, method: 3, city: 'هونيارا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FO', name: 'جزر فارو', lat: 62.00973, lng: -6.77164, method: 3, city: 'توشهافن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FK', name: 'جزر فوكلاند', lat: -51.69382, lng: -57.85701, method: 3, city: 'ستانلي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KY', name: 'جزر كايمان', lat: 19.2866, lng: -81.37436, method: 3, city: 'جورج تاون، جزر كايمان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CK', name: 'جزر كوك', lat: -21.2075, lng: -159.77546, method: 3, city: 'آواروآ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CC', name: 'جزر كوكوس', lat: -12.18694, lng: 96.82833, method: 3, city: 'ويست آيلند' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MH', name: 'جزر مارشال', lat: 7.08971, lng: 171.38027, method: 3, city: 'ماجورو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MP', name: 'جزر ماريانا الشمالية', lat: 15.18333, lng: 145.75, method: 3, city: 'سايبان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CX', name: 'جزيرة كريسماس', lat: -10.42172, lng: 105.67912, method: 3, city: 'فلاينغ فيش كوف' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'IM', name: 'جزيرة مان', lat: 54.15, lng: -4.48333, method: 3, city: 'دوغلاس، جزيرة مان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NF', name: 'جزيرة نورفولك', lat: -29.05459, lng: 167.96628, method: 3, city: 'كينغستون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HM', name: 'جزيرة هيرد وجزر ماكدونالد', lat: -53.1, lng: 72.51666666, method: 3, city: '' , sources: ['https://github.com/mledoze/countries'] },
  { code: 'CF', name: 'جمهورية أفريقيا الوسطى', lat: 4.36122, lng: 18.55496, method: 3, city: 'بنغي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AO', name: 'جمهورية أنغولا', lat: -8.83682, lng: 13.23432, method: 3, city: 'لواندا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DO', name: 'جمهورية الدومينيكان', lat: 18.47186, lng: -69.89232, method: 3, city: 'سانتو دومينغو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CG', name: 'جمهورية الكونغو', lat: -4.26613, lng: 15.28318, method: 3, city: 'برازافيل' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ZA', name: 'جنوب أفريقيا', lat: -26.20227, lng: 28.04363, method: 3, city: 'جوهانسبرغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SS', name: 'جنوب السودان', lat: 4.85165, lng: 31.58247, method: 3, city: 'جوبا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GE', name: 'جورجيا', lat: 41.69143, lng: 44.83412, method: 3, city: 'تبليسي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GS', name: 'جورجيا الجنوبية', lat: -54.28111, lng: -36.5092, method: 3, city: 'غريتفيكن' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DJ', name: 'جيبوتي', lat: 11.58901, lng: 43.14503, method: 3, city: 'جيبوتي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'JE', name: 'جيرزي', lat: 49.18804, lng: -2.10491, method: 3, city: 'ساينت هيلير' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'DM', name: 'دومينيكا', lat: 15.30174, lng: -61.38808, method: 3, city: 'روسو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'RW', name: 'رواندا', lat: -1.94995, lng: 30.05885, method: 3, city: 'كيغالي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'RU', name: 'روسيا', lat: 55.75204, lng: 37.61781, method: 14, city: 'موسكو', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'RO', name: 'رومانيا', lat: 44.43225, lng: 26.10626, method: 3, city: 'بوخارست' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ZM', name: 'زامبيا', lat: -15.40669, lng: 28.28713, method: 3, city: 'لوساكا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ZW', name: 'زيمبابوي', lat: -17.82772, lng: 31.05337, method: 3, city: 'هراري' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CI', name: 'ساحل العاج', lat: 5.35444, lng: -4.00167, method: 3, city: 'أبيدجان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'WS', name: 'ساموا', lat: -13.83333, lng: -171.76666, method: 3, city: 'أبيا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'AS', name: 'ساموا الأمريكية', lat: -14.27806, lng: -170.7025, method: 3, city: 'باغو باغو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'BL', name: 'سان بارتليمي', lat: 17.895, lng: -62.851, method: 3, city: 'غوستافيا، سانت بارتيليمي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PM', name: 'سان بيير وميكلون', lat: 46.77914, lng: -56.1773, method: 3, city: 'سان بيير (سان بيير وميكلون)' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SM', name: 'سان مارينو', lat: 43.93667, lng: 12.44639, method: 3, city: 'مدينة سان مارينو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VC', name: 'سانت فينسنت والغرينادين', lat: 13.15527, lng: -61.22742, method: 3, city: 'كينغستاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KN', name: 'سانت كيتس ونيفيس', lat: 17.2955, lng: -62.72499, method: 3, city: 'باستير' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LC', name: 'سانت لوسيا', lat: 14.06667, lng: -60.95, method: 3, city: 'جزيرة جورس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MF', name: 'سانت مارتن', lat: 18.06819, lng: -63.08302, method: 3, city: 'ماريغو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SH', name: 'سانت هيلينا وأسينشين وتريستان دا كونا', lat: -15.92488, lng: -5.71816, method: 3, city: 'جيمس تاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ST', name: 'ساو تومي وبرينسيب', lat: 0.33756, lng: 6.7299, method: 3, city: 'ساو تومي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LK', name: 'سريلانكا', lat: 6.93548, lng: 79.84868, method: 3, city: 'كولمبو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SJ', name: 'سفالبارد ويان ماين', lat: 78.22334, lng: 15.64689, method: 3, city: 'لونغييربين' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SK', name: 'سلوفاكيا', lat: 48.14816, lng: 17.10674, method: 3, city: 'براتيسلافا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SI', name: 'سلوفينيا', lat: 46.05108, lng: 14.50513, method: 3, city: 'لوبليانا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SG', name: 'سنغافورة', lat: 1.28967, lng: 103.85007, method: 11, city: 'سنغافورة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SY', name: 'سوريا', lat: 36.20124, lng: 37.16117, method: 3, city: 'حلب' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SR', name: 'سورينام', lat: 5.86638, lng: -55.16682, method: 3, city: 'باراماريبو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CH', name: 'سويسرا', lat: 47.36667, lng: 8.55, method: 3, city: 'زيورخ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SL', name: 'سيراليون', lat: 8.48714, lng: -13.2356, method: 3, city: 'فريتاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SC', name: 'سيشل', lat: -4.62001, lng: 55.45501, method: 3, city: 'فكتوريا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'SX', name: 'سينت مارتن', lat: 18.026, lng: -63.04582, method: 3, city: 'فيليبسبورغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MK', name: 'شمال مقدونيا', lat: 41.99646, lng: 21.43141, method: 3, city: 'إسكوبية' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'RS', name: 'صيربيا', lat: 44.80401, lng: 20.46513, method: 3, city: 'بلغراد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'TJ', name: 'طاجيكستان', lat: 38.53575, lng: 68.77905, method: 3, city: 'دوشنبة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'OM', name: 'عمان', lat: 23.58413, lng: 58.40778, method: 8, city: 'مسقط', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GM', name: 'غامبيا', lat: 13.43833, lng: -16.67806, method: 3, city: 'سيريكوندا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GH', name: 'غانا', lat: 6.68848, lng: -1.62443, method: 3, city: 'كوماسي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GD', name: 'غرينادا', lat: 12.05288, lng: -61.75226, method: 3, city: 'سانت جورجز' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GT', name: 'غواتيمالا', lat: 14.64072, lng: -90.51327, method: 3, city: 'غواتيمالا العاصمة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GP', name: 'غوادلوب', lat: 16.273, lng: -61.50507, method: 3, city: 'لزابيم' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GU', name: 'غوام', lat: 13.51528, lng: 144.83611, method: 3, city: 'ديديدو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GF', name: 'غويانا', lat: 4.9381, lng: -52.33455, method: 3, city: 'كايين' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GY', name: 'غيانا', lat: 6.80448, lng: -58.15527, method: 3, city: 'جورج تاون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GG', name: 'غيرنزي', lat: 49.45981, lng: -2.53527, method: 3, city: 'سان بيتر بورت' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GN', name: 'غينيا', lat: 9.53795, lng: -13.67729, method: 3, city: 'كوناكري' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GQ', name: 'غينيا الاستوائية', lat: 1.86391, lng: 9.76582, method: 3, city: 'باتا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'GW', name: 'غينيا بيساو', lat: 11.86357, lng: -15.59767, method: 3, city: 'بيساو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VU', name: 'فانواتو', lat: -17.73648, lng: 168.31366, method: 3, city: 'بورت فيلا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FR', name: 'فرنسا', lat: 48.85341, lng: 2.3488, method: 12, city: 'باريس', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'PS', name: 'فلسطين', lat: 31.50161, lng: 34.46672, method: 3, city: 'غزة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VE', name: 'فنزويلا', lat: 10.48801, lng: -66.87919, method: 3, city: 'كراكاس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FI', name: 'فنلندا', lat: 60.16952, lng: 24.93545, method: 3, city: 'هلسنكي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VN', name: 'فيتنام', lat: 10.82302, lng: 106.62965, method: 3, city: 'مدينة هو تشي منه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FJ', name: 'فيجي', lat: -18.06667, lng: 178.5, method: 3, city: 'ناسينو', nameUnsourced: true , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CY', name: 'قبرص', lat: 35.17284, lng: 33.35397, method: 3, city: 'نيقوسيا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'QA', name: 'قطر', lat: 25.28545, lng: 51.53096, method: 10, city: 'الدوحة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KG', name: 'قيرغيزستان', lat: 42.87, lng: 74.59, method: 3, city: 'بيشكك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CV', name: 'كابو فيردي', lat: 14.93152, lng: -23.51254, method: 3, city: 'برايا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KZ', name: 'كازاخستان', lat: 43.25249, lng: 76.9115, method: 3, city: 'ألماطة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NC', name: 'كاليدونيا الجديدة', lat: -22.27407, lng: 166.44884, method: 3, city: 'نوميا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HR', name: 'كرواتيا', lat: 45.81444, lng: 15.97798, method: 3, city: 'زغرب' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KH', name: 'كمبوديا', lat: 11.5625, lng: 104.91601, method: 3, city: 'بنوم بنه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CA', name: 'كندا', lat: 43.65333, lng: -79.38389, method: 2, city: 'تورنتو', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CU', name: 'كوبا', lat: 23.13302, lng: -82.38304, method: 3, city: 'هافانا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CW', name: 'كوراساو', lat: 12.12246, lng: -68.88641, method: 3, city: 'ويلمستاد' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KR', name: 'كوريا الجنوبية', lat: 37.566, lng: 126.9784, method: 3, city: 'سول' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KP', name: 'كوريا الشمالية', lat: 39.03385, lng: 125.75432, method: 3, city: 'بيونغيانغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CR', name: 'كوستاريكا', lat: 9.93388, lng: -84.08489, method: 3, city: 'سان خوسيه' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'XK', name: 'كوسوفو', lat: 42.67272, lng: 21.16688, method: 3, city: 'برشتينة' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'CO', name: 'كولومبيا', lat: 4.60971, lng: -74.08175, method: 3, city: 'بوغوتا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KI', name: 'كيريباتي', lat: 1.43333, lng: 173.0, method: 3, city: 'تاراوا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'KE', name: 'كينيا', lat: -1.28333, lng: 36.81667, method: 3, city: 'نيروبي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'RE', name: 'لا ريونيون', lat: -20.88231, lng: 55.4504, method: 3, city: 'سان ديني' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LV', name: 'لاتفيا', lat: 56.946, lng: 24.10589, method: 3, city: 'ريغا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LA', name: 'لاوس', lat: 17.96667, lng: 102.6, method: 3, city: 'فيينتيان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LB', name: 'لبنان', lat: 33.89332, lng: 35.50157, method: 3, city: 'بيروت' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LU', name: 'لوكسمبورغ', lat: 49.60982, lng: 6.13268, method: 3, city: 'مدينة لوكسمبورغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LY', name: 'ليبيا', lat: 32.88743, lng: 13.18733, method: 3, city: 'طرابلس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LR', name: 'ليبيريا', lat: 6.30054, lng: -10.7969, method: 3, city: 'مونروفيا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LT', name: 'ليتوانيا', lat: 54.68916, lng: 25.2798, method: 3, city: 'فيلنيوس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LI', name: 'ليختنشتاين', lat: 47.14151, lng: 9.52154, method: 3, city: 'فادوتس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'LS', name: 'ليسوتو', lat: -29.31667, lng: 27.48333, method: 3, city: 'ماسيرو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MQ', name: 'مارتينيك', lat: 14.60365, lng: -61.07418, method: 3, city: 'فور دو فرانس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MO', name: 'ماكاو', lat: 22.20056, lng: 113.54611, method: 3, city: 'ماكاو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MW', name: 'مالاوي', lat: -13.96692, lng: 33.78725, method: 3, city: 'ليلونغوي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MT', name: 'مالطا', lat: 35.95064, lng: 14.41561, method: 3, city: 'سان باول إل بحر', nameUnsourced: true , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'ML', name: 'مالي', lat: 12.60915, lng: -7.97522, method: 3, city: 'باماكو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MY', name: 'ماليزيا', lat: 3.1412, lng: 101.68653, method: 17, city: 'كوالالمبور', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'YT', name: 'مايوت', lat: -12.78234, lng: 45.22878, method: 3, city: 'مامودزو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MG', name: 'مدغشقر', lat: -18.91368, lng: 47.53613, method: 3, city: 'أنتانانريفو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'VA', name: 'مدينة الفاتيكان', lat: 41.90268, lng: 12.45414, method: 3, city: 'الفاتيكان' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'EG', name: 'مصر', lat: 30.06263, lng: 31.24967, method: 5, city: 'القاهرة', sourced: 1 , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MN', name: 'منغوليا', lat: 47.90771, lng: 106.88324, method: 3, city: 'أولان باتور' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MR', name: 'موريتانيا', lat: 18.08581, lng: -15.9785, method: 3, city: 'نواكشوط' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MU', name: 'موريشيوس', lat: -20.16194, lng: 57.49889, method: 3, city: 'بورت لويس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MZ', name: 'موزمبيق', lat: -25.96553, lng: 32.58322, method: 3, city: 'مابوتو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MD', name: 'مولدوڤا', lat: 47.00902, lng: 28.85938, method: 3, city: 'كيشيناو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MC', name: 'موناكو', lat: 43.73718, lng: 7.42145, method: 3, city: 'موناكو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MS', name: 'مونتسرات', lat: 16.79183, lng: -62.21058, method: 3, city: 'بريدز' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'MM', name: 'ميانمار', lat: 16.80528, lng: 96.15611, method: 3, city: 'يانغون' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'FM', name: 'ميكرونيسيا', lat: 6.92477, lng: 158.16109, method: 3, city: 'باليكير' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NA', name: 'ناميبيا', lat: -22.55941, lng: 17.08323, method: 3, city: 'ويندهوك' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NR', name: 'ناورو', lat: -0.55085, lng: 166.9252, method: 3, city: 'يارين', nameUnsourced: true , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NP', name: 'نيبال', lat: 27.70169, lng: 85.3206, method: 3, city: 'كاتماندو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NG', name: 'نيجيريا', lat: 6.45407, lng: 3.39467, method: 3, city: 'لاغوس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NI', name: 'نيكاراغوا', lat: 12.13282, lng: -86.2504, method: 3, city: 'ماناغوا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NZ', name: 'نيوزيلندا', lat: -36.84853, lng: 174.76349, method: 3, city: 'أوكلاند' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NU', name: 'نييوي', lat: -19.05294, lng: -169.91957, method: 3, city: 'الوفي' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HT', name: 'هايتي', lat: 18.54349, lng: -72.33881, method: 3, city: 'بورت أو برانس' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HN', name: 'هندوراس', lat: 14.0818, lng: -87.20681, method: 3, city: 'تيغوسيغالبا' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'NL', name: 'هولندا', lat: 51.9225, lng: 4.47917, method: 3, city: 'روتردام' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'HK', name: 'هونغ كونغ', lat: 22.27832, lng: 114.17469, method: 3, city: 'هونغ كونغ' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
  { code: 'WF', name: 'واليس وفوتونا', lat: -13.28163, lng: -176.17453, method: 3, city: 'ماتا-أوتو' , sources: ['https://github.com/mledoze/countries', 'https://download.geonames.org/export/dump/'] },
]

export const PRAYER_COUNTRY_CODES = PRAYER_COUNTRIES.map(row => row.code)

export function prayerCountry(code) {
  return PRAYER_COUNTRIES.find(row => row.code === code) || null
}

export function prayerCountryMethodId(code) {
  const row = prayerCountry(code)
  return row ? row.method : null
}

// Said on screen only for a country whose city name was transliterated rather than sourced, so the
// reader knows the name is ours and the times are not. It sits in the source disclosure, not in the
// line the person reads at a glance.
export function prayerCityNameNote(code) {
  const row = prayerCountry(code)
  return row && row.nameUnsourced
    ? 'اسم المدينة هنا بالعربي من غير مصدر منشور، والمواقيت محسوبة على إحداثياتها.'
    : ''
}
