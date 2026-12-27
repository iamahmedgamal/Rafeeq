export const PRAYER_CITIES = [['Cairo','القاهرة'],['Giza','الجيزة'],['Alexandria','الإسكندرية'],['Dakahlia','الدقهلية (المنصورة)'],['Sharqia','الشرقية'],['Gharbia','الغربية'],['Menoufia','المنوفية'],['Beheira','البحيرة'],['Kafr El Sheikh','كفر الشيخ'],['Qalyubia','القليوبية'],['Damietta','دمياط'],['Port Said','بورسعيد'],['Ismailia','الإسماعيلية'],['Suez','السويس'],['Faiyum','الفيوم'],['Beni Suef','بني سويف'],['Minya','المنيا'],['Asyut','أسيوط'],['Sohag','سوهاج'],['Qena','قنا'],['Luxor','الأقصر'],['Aswan','أسوان'],['Red Sea','البحر الأحمر'],['New Valley','الوادي الجديد'],['Matrouh','مطروح'],['North Sinai','شمال سيناء'],['South Sinai','جنوب سيناء']]

// Dar al-Ifta's own town list, read 05/12/2026 from the site's prayer endpoint
// (dar-alifta.org/ar/Prayer/GetPrayer?town=<label>). Each town hangs under its governorate
// key so the picker opens on the 27 governorates and only grows when a town is picked.
// Every row carries the coordinates actually used, from Wikidata P625 or OpenStreetMap; a town
// with no published coordinate is left out rather than estimated. Left out for that reason:
// البويطي, غرب النوبارية, بورسعيد الجديدة سلام, توشكي, and the four new-city entries whose only
// published point is the older town beside them (بني مزار الجديدة, رشيد الجديدة, رفح الجديدة,
// بئر العبد الجديدة).
export const PRAYER_TOWNS = [
  ['Matrouh:Alslwm','السلوم','Matrouh',31.5516,25.1542],
  ['South Sinai:Nwyba','نويبع','South Sinai',29.035,34.6617],
  ['Red Sea:Hlayb','حلايب','Red Sea',22.2238,36.6476],
  ['Red Sea:Sfaja','سفاجا','Red Sea',26.7633,33.9384],
  ['Red Sea:Mrsyalm','مرسي علم','Red Sea',25.07,34.8938],
  ['Matrouh:Sydybrany','سيدي براني','Matrouh',31.6113,25.9258],
  ['Matrouh:Aldbah','الضبعه','Matrouh',31.0289,28.4444],
  ['New Valley:Mwtaldakhla','موط (الداخلة)','New Valley',25.4895,28.9866],
  ['Gharbia:Almhlaalkbry','المحلة الكبري','Gharbia',30.9724,31.1683],
  ['Qena:Njahmady','نجع حمادي','Qena',26.049,32.2416],
  ['South Sinai:Shrmalshykh','شرم الشيخ','South Sinai',27.8644,34.2954],
  ['Giza:6aktwbr','6أكتـوبر','Giza',29.9723,30.9409],
  ['Kafr El Sheikh:Alhamwl','الحامول','Kafr El Sheikh',31.3305,31.1749],
  ['Kafr El Sheikh:Bltym','بلطيم','Kafr El Sheikh',31.5544,31.0903],
  ['South Sinai:Taba','طابا','South Sinai',29.4928,34.8924],
  ['South Sinai:Rassdr','راس سدر','South Sinai',29.5935,32.7185],
  ['South Sinai:Dhb','دهب','South Sinai',28.4964,34.5146],
  ['South Sinai:Abwznyma','ابوزنيمة','South Sinai',29.0512,33.1041],
  ['Red Sea:Rasgharb','راس غارب','Red Sea',28.3594,33.0778],
  ['Red Sea:Alqsyr','القصير','Red Sea',26.1048,34.2798],
  ['Red Sea:Brnys','برنيس','Red Sea',23.911,35.4759],
  ['Red Sea:Shlatyn','شلاتين','Red Sea',23.1062,35.5639],
  ['Matrouh:Alalmyn','العلمين','Matrouh',30.8339,28.9493],
  ['Matrouh:Wahasywa','واحة سيوة','Matrouh',29.2035,25.5192],
  ['New Valley:Alfrafra','الفرافرة','New Valley',27.0588,27.9684],
  ['New Valley:Barys','باريس','New Valley',24.6737,30.6051],
  ['Matrouh:Alhmam','الحمام','Matrouh',30.8515,29.389],
  ['Aswan:Adfw','ادفو','Aswan',24.9803,32.8747],
  ['Luxor:Asna','اسنا','Luxor',25.2937,32.5532],
  ['Cairo:Alqahraaljdyda','القاهرة الجديدة','Cairo',30.0278,31.4757],
  ['Beheira:Aldlnjat','الدلنجات','Beheira',30.8281,30.5342],
  ['South Sinai:Katryn','كاترين','South Sinai',28.5675,33.9536],
  ['Menoufia:Alsadat','السادات','Menoufia',30.3653,30.5076],
  ['Sharqia:Alsalhyaaljdyda','الصالحية الجديدة','Sharqia',30.6317,31.9393],
  ['Sharqia:Alaashrmnrmdan','العاشر من رمضان','Sharqia',30.29,31.7493],
  ['Cairo:Alaasmaaladaryaaljdyda','العاصمة الادارية الجديدة','Cairo',30.0337,31.7551],
  ['Qalyubia:Alabwr','العبور','Qalyubia',30.1914,31.4505],
  ['Beni Suef:Alfshnaljdyda','الفشن الجديدة','Beni Suef',28.8021,30.6844],
  ['Dakahlia:Almnswraaljdyda','المنصورة الجديدة','Dakahlia',31.4797,31.4327],
  ['Beheira:Alnwbaryaaljdyda','النوبارية الجديدة','Beheira',30.6664,30.0766],
  ['Cairo:Bdr','بدر','Cairo',30.1428,31.7428],
  ['Aswan:Twshkaaljdyda','توشكى الجديدة','Aswan',22.815,31.4784],
  ['Cairo:Hdaeqalaasma','حدائق العاصمة','Cairo',30.1301,31.8776],
  ['Giza:Sfnksaljdyda','سفنكس الجديدة','Giza',30.1448,30.8051],
  ['New Valley:Shrqalawynat','شرق العوينات','New Valley',22.5732,28.5232],
]

export const PRAYER_TOWNS_BY_GOV = PRAYER_TOWNS.reduce((byGov, [key, ar, gov]) => {
  ;(byGov[gov] = byGov[gov] || []).push([key, ar])
  return byGov
}, {})

export function prayerTownsFor(city) {
  return PRAYER_TOWNS_BY_GOV[city] || []
}

export function prayerTownGov(city) {
  return PRAYER_TOWNS.find(([key])=>key===city)?.[2] || ''
}

export function prayerCityLabel(city, lang = 'ar') {
  const gov = PRAYER_CITIES.find(([name])=>name===city)
  // The English shell gets the governorate's own English name, which sits in the first column of the same row; a town
  // takes its governorate's English name, and nothing is invented when neither is known (28 Dec 2026).
  if (gov) return lang === 'en' ? gov[0] : gov[1]
  const town = PRAYER_TOWNS.find(([key])=>key===city)
  if (!town) return city || ''
  if (lang === 'en') {
    const parent = PRAYER_CITIES.find(([name])=>name===town[2])
    return parent ? parent[0] : town[1]
  }
  return town[1]
}

// Governorate capital coordinates. Aladhan's name lookup returned a non-Egypt timezone for
// Faiyum and New Valley (checked 21 Nov 2026), so Egyptian governorates are queried by
// coordinates and the answer is rejected unless it is in Cairo time. Approximate city centres;
// prayer times differ by under a minute within a governorate city. Towns follow, so a saved
// town key resolves the same way a saved governorate key does.
export const PRAYER_CITY_COORDS = {
  'Cairo':[30.0444,31.2357],'Giza':[30.0131,31.2089],'Alexandria':[31.2001,29.9187],
  'Dakahlia':[31.0409,31.3785],'Sharqia':[30.5877,31.5020],'Gharbia':[30.7865,31.0004],
  'Menoufia':[30.5524,31.0124],'Beheira':[31.0341,30.4682],'Kafr El Sheikh':[31.1107,30.9388],
  'Qalyubia':[30.4660,31.1848],'Damietta':[31.4165,31.8133],'Port Said':[31.2653,32.3019],
  'Ismailia':[30.5965,32.2715],'Suez':[29.9668,32.5498],'Faiyum':[29.3084,30.8428],
  'Beni Suef':[29.0661,31.0994],'Minya':[28.1099,30.7503],'Asyut':[27.1783,31.1859],
  'Sohag':[26.5591,31.6948],'Qena':[26.1551,32.7160],'Luxor':[25.6872,32.6396],
  'Aswan':[24.0889,32.8998],'Red Sea':[27.2579,33.8116],'New Valley':[25.4390,30.5586],
  'Matrouh':[31.3543,27.2373],'North Sinai':[31.1316,33.7984],'South Sinai':[28.2418,33.6226],
  ...Object.fromEntries(PRAYER_TOWNS.map(([key,,,lat,lon])=>[key,[lat,lon]])),
}
