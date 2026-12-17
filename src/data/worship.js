export const WORSHIP_META = {
  quranApi: 'https://api.alquran.cloud/v1',
  quranEdition: 'quran-uthmani',
  tafsirEdition: 'ar.muyassar',
  audioCdn: 'https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy',
  everyAyahBase: 'https://everyayah.com/data',
  everyAyahMirror: 'https://mirrors.quranicaudio.com/everyayah',
  prayerApi: 'https://api.aladhan.com/v1/timingsByCity',
  radioStream: 'https://n0a.radiojar.com/8s5u5tpdtwzuv',
  // Alternate hosts for the Cairo station stream.
  radioFallbacks: [
    'https://n12.radiojar.com/8s5u5tpdtwzuv',
    'https://n02.radiojar.com/8s5u5tpdtwzuv',
    'https://stream.radiojar.com/8s5u5tpdtwzuv'
  ],
  // mp3quran.net public API: used to look up the current Cairo station URL
  radioApi: 'https://www.mp3quran.net/api/v3/radios?language=ar',
  source: 'مجمع الملك فهد لطباعة المصحف الشريف (عبر AlQuran Cloud & EveryAyah) · الهيئة المصرية العامة للمساحة (عبر AlAdhan) · حصن المسلم · التاريخ الهجري حسب تقويم مزوّد المواقيت (AlAdhan)',
  verifiedAt: '2026-11-17'
}

export const TAFSIR_EDITIONS = [
  { id: 'ar.muyassar', name: 'التفسير الميسر (مجمع الملك فهد)', source: 'مجمع الملك فهد لطباعة المصحف الشريف' },
  { id: 'ar.jalalayn', name: 'تفسير الجلالين (المحلي والسيوطي)', source: 'تفسير الجلالين — AlQuran Cloud' }
]

// The reciter table, curated by hand on 9 Dec 2026 from the two places the reference app plays from:
// `mirrors.quranicaudio.com/everyayah/<folder>/` for one ayah and `download.quranicaudio.com/quran/<gapless>/` for
// a whole surah. Every `folder` below answered a real ranged request for 001001.mp3 that day, and every `gapless`
// answered for 001.mp3. Names were decided one by one from the folder's own spelling and the reciter catalogue, not
// by matching strings: a fuzzy match put المنشاوي on عبد الباسط's folder, which is why this table is written out.
// `folder` is the per-ayah set, `gapless` the surah set, and a reciter may have one without the other.
export const RECITERS = [
  { id: 'ar.muaiqly', name: 'ماهر المعيقلي', folder: 'MaherAlMuaiqly128kbps', gapless: 'maher_256' },
  { id: 'ar.sudais', name: 'عبدالرحمن السديس', folder: 'Abdurrahmaan_As-Sudais_192kbps', gapless: 'abdurrahmaan_as-sudays' },
  { id: 'ar.dussary', name: 'ياسر الدوسري', folder: 'Yasser_Ad-Dussary_128kbps', gapless: 'yasser_ad-dussary' },
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', folder: 'Alafasy_128kbps', gapless: 'mishaari_raashid_al_3afaasee' },
  { id: 'ar.shaatree', name: 'أبو بكر الشاطري', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', gapless: 'abu_bakr_ash-shaatree' },
  { id: 'ar.ghamadi-40kbps', name: 'سعد الغامدي', folder: 'Ghamadi_40kbps', gapless: 'sa3d_al-ghaamidi/complete' },
  { id: 'ar.ahmed-ibn-ali-al-ajamy-128kbps-ketaballah-net', name: 'أحمد بن علي العجمي', folder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net', gapless: 'ahmed_ibn_3ali_al-3ajamy' },
  { id: 'ar.abdullaah-3awwaad-al-juhaynee-128kbps', name: 'عبدالله عواد الجهني', folder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', gapless: 'abdullaah_3awwaad_al-juhaynee' },
  { id: 'ar.khaalid-abdullaah-al-qahtaanee-192kbps', name: 'خالد القحطاني', folder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps', gapless: 'khaalid_al-qahtaanee' },
  { id: 'ar.salah-al-budair-128kbps', name: 'صلاح البدير', folder: 'Salah_Al_Budair_128kbps', gapless: 'salahbudair' },
  { id: 'ar.shuraym', name: 'سعود الشريم', folder: 'Saood_ash-Shuraym_128kbps', gapless: 'sa3ood_al-shuraym' },
  { id: 'ar.fares-abbad-64kbps', name: 'فارس عباد', folder: 'Fares_Abbad_64kbps', gapless: 'fares' },
  { id: 'ar.hani-rifai-192kbps', name: 'هاني الرفاعي', folder: 'Hani_Rifai_192kbps', gapless: 'rifai' },
  { id: 'ar.abdullah-basfar-192kbps', name: 'عبدالله بصفر', folder: 'Abdullah_Basfar_192kbps', gapless: 'abdullaah_basfar' },
  { id: 'ar.hudhaify-128kbps', name: 'علي عبدالرحمن الحذيفي', folder: 'Hudhaify_128kbps', gapless: 'huthayfi' },
  { id: 'ar.muhsin-al-qasim-192kbps', name: 'عبد المحسن القاسم', folder: 'Muhsin_Al_Qasim_192kbps', gapless: 'abdul_muhsin_alqasim' },
  { id: 'ar.sahl-yassin-128kbps', name: 'سهل ياسين', folder: 'Sahl_Yassin_128kbps', gapless: 'sahl_yaaseen' },
  { id: 'ar.salaah-abdulrahman-bukhatir-128kbps', name: 'صلاح بوخاطر', folder: 'Salaah_AbdulRahman_Bukhatir_128kbps', gapless: 'salaah_bukhaatir' },
  { id: 'ar.ali-jaber-64kbps', name: 'عبدالله علي جابر - ستديو', folder: 'Ali_Jaber_64kbps', gapless: 'abdullaah_alee_jaabir_studio' },
  { id: 'ar.muhammad-ayyoub-128kbps', name: 'محمد أيوب', folder: 'Muhammad_Ayyoub_128kbps', gapless: 'muhammad_ayyoob' },
  { id: 'ar.muhammad-jibreel-128kbps', name: 'محمد جبريل', folder: 'Muhammad_Jibreel_128kbps', gapless: 'muhammad_jibreel/complete' },
  { id: 'ar.mohammad-al-tablaway-128kbps', name: 'محمد الطبلاوي', folder: 'Mohammad_al_Tablaway_128kbps', gapless: 'mohammad_altablawi' },
  { id: 'ar.muhammad-abdulkareem-128kbps', name: 'محمد عبدالكريم', folder: 'Muhammad_AbdulKareem_128kbps', gapless: 'muhammad_abdulkareem' },
  { id: 'ar.aziz-alili-128kbps', name: 'عزيز عليلي', folder: 'aziz_alili_128kbps', gapless: 'aziz_alili' },
  { id: 'ar.khalefa-al-tunaiji-64kbps', name: 'خليفة الطنيجي', folder: 'khalefa_al_tunaiji_64kbps' },
  { id: 'ar.ayman-sowaid-64kbps', name: 'أيمن سويد', folder: 'Ayman_Sowaid_64kbps' },
  { id: 'ar.yaser-salamah-128kbps', name: 'ياسر سلامة', folder: 'Yaser_Salamah_128kbps' },
  { id: 'ar.nabil-rifa3i-48kbps', name: 'نبيل الرفاعي', folder: 'Nabil_Rifa3i_48kbps', gapless: 'nabil_rifa3i' },
  { id: 'ar.husary', name: 'محمود خليل الحصري', folder: 'Husary_128kbps', gapless: 'mahmood_khaleel_al-husaree' },
  { id: 'ar.husary-128kbps-mujawwad', name: 'محمود خليل الحصري (مجوّد)', folder: 'Husary_128kbps_Mujawwad' },
  { id: 'ar.husary-muallim-128kbps', name: 'محمود خليل الحصري (معلم)', folder: 'Husary_Muallim_128kbps', gapless: 'husary_muallim' },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي', folder: 'Minshawy_Murattal_128kbps', gapless: 'muhammad_siddeeq_al-minshaawee' },
  { id: 'ar.minshawy-mujawwad-192kbps', name: 'محمد صديق المنشاوي - مجود', folder: 'Minshawy_Mujawwad_192kbps', gapless: 'minshawi_mujawwad' },
  { id: 'ar.minshawy-teacher-128kbps', name: 'محمد صديق المنشاوي (معلم)', folder: 'Minshawy_Teacher_128kbps' },
  { id: 'ar.abdulbasit', name: 'عبد الباسط عبد الصمد - مرتل', folder: 'Abdul_Basit_Murattal_192kbps', gapless: 'abdul_basit_murattal' },
  { id: 'ar.abdul-basit-mujawwad-128kbps', name: 'عبد الباسط عبد الصمد - مجود', folder: 'Abdul_Basit_Mujawwad_128kbps', gapless: 'abdulbaset_mujawwad' },
  { id: 'ar.mustafa-ismail-48kbps', name: 'مصطفى إسماعيل', folder: 'Mustafa_Ismail_48kbps', gapless: 'mostafa_ismaeel' },
  { id: 'ar.parhizgar-48kbps', name: 'شهريار پرهيزكار', folder: 'Parhizgar_48kbps' },
  { id: 'ar.karim-mansoori-40kbps', name: 'كريم منصوري', folder: 'Karim_Mansoori_40kbps' },
]

export const RECITER_BY_ID = Object.fromEntries(RECITERS.map(r => [r.id, r]))

// A missing entry is a real answer, not a gap to fill with somebody else's voice: the screens say so instead of
// playing the wrong qari.
export const RECITER_URLS = Object.fromEntries(
  RECITERS.filter(r => r.gapless).map(r => [r.id, `https://download.quranicaudio.com/quran/${r.gapless}`])
)

// A second host for the same surah, for the reciters mp3quran carries under its own CDN. Checked 8 Dec 2026.
export const RECITER_MIRRORS = {
  'ar.husary': 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1',
  'ar.minshawi': 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1',
  'ar.abdulbasit': 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3',
  'ar.alafasy': 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1',
  'ar.muaiqly': 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1',
  'ar.sudais': 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1',
  'ar.dussary': 'https://cdn.mp3quran.net/audio/yasser-dosari/r1',
  'ar.shaatree': 'https://cdn.mp3quran.net/audio/abubakr-shatri/r1'
}

// [primary, ...mirrors] for one surah. Empty when this reciter has no whole-surah file.
export function surahAudioUrls(reciterId, surahNum) {
  const n = String(Math.max(1, Math.min(114, Number(surahNum) || 1))).padStart(3, '0')
  const base = RECITER_URLS[reciterId]
  if (!base) return []
  const mirror = RECITER_MIRRORS[reciterId]
  // mp3quran first: the native app plays this same pair in this order (Ahmed, 14 Dec), so the same voice and
  // the same host reach a listener on either surface. quranicaudio stays as the fallback.
  return [...(mirror ? [`${mirror}/${n}.mp3`] : []), `${base}/${n}.mp3`]
}

export const EVERYAYAH_FOLDERS = Object.fromEntries(RECITERS.filter(r => r.folder).map(r => [r.id, r.folder]))

export const reciterHasAyahs = reciterId => !!EVERYAYAH_FOLDERS[reciterId]
export const reciterHasSurah = reciterId => !!RECITER_URLS[reciterId]

// Empty when this reciter has no per-ayah set: an ayah in the wrong voice is worse than a sentence saying this one
// is not available ayah by ayah.
export function buildEveryAyahUrls(reciterId, surahNum, ayahNum) {
  const folder = EVERYAYAH_FOLDERS[reciterId]
  if (!folder) return []
  const s = String(Math.max(1, Math.min(114, Number(surahNum) || 1))).padStart(3, '0')
  const a = String(Math.max(1, Number(ayahNum) || 1)).padStart(3, '0')
  const code = `${s}${a}.mp3`
  return [`${WORSHIP_META.everyAyahBase}/${folder}/${code}`, `${WORSHIP_META.everyAyahMirror}/${folder}/${code}`]
}

// One surah as an ayah queue, for the case where its whole-surah file cannot be played at all. Empty when this
// reciter has no per-ayah set either, which is the only case where there is nothing left to try.
export function surahAyahQueue(surahNum, reciterId) {
  const n = Math.max(1, Math.min(114, Number(surahNum) || 1))
  const row = SURAHS.find(s => s[0] === n) || [n, 'سورة', 0]
  const count = Number(row[2]) || 0
  const items = []
  for (let a = 1; a <= count; a += 1) {
    const [url, ...alternatives] = buildEveryAyahUrls(reciterId, n, a)
    if (!url) return []
    items.push({ url, title: `${row[1]} — آية ${a}`, alternatives })
  }
  return items
}

export const DAILY_PRAYERS = [
  { id: 'fajr', name: 'الفجر' },
  { id: 'dhuhr', name: 'الظهر' },
  { id: 'asr', name: 'العصر' },
  { id: 'maghrib', name: 'المغرب' },
  { id: 'isha', name: 'العشاء' }
]

export const SURAHS = [
  [1, 'الفاتحة', 7, 'مكية'], [2, 'البقرة', 286, 'مدنية'], [3, 'آل عمران', 200, 'مدنية'],
  [4, 'النساء', 176, 'مدنية'], [5, 'المائدة', 120, 'مدنية'], [6, 'الأنعام', 165, 'مكية'],
  [7, 'الأعراف', 206, 'مكية'], [8, 'الأنفال', 75, 'مدنية'], [9, 'التوبة', 129, 'مدنية'],
  [10, 'يونس', 109, 'مكية'], [11, 'هود', 123, 'مكية'], [12, 'يوسف', 111, 'مكية'],
  [13, 'الرعد', 43, 'مدنية'], [14, 'إبراهيم', 52, 'مكية'], [15, 'الحجر', 99, 'مكية'],
  [16, 'النحل', 128, 'مكية'], [17, 'الإسراء', 111, 'مكية'], [18, 'الكهف', 110, 'مكية'],
  [19, 'مريم', 98, 'مكية'], [20, 'طه', 135, 'مكية'], [21, 'الأنبياء', 112, 'مكية'],
  [22, 'الحج', 78, 'مدنية'], [23, 'المؤمنون', 118, 'مكية'], [24, 'النور', 64, 'مدنية'],
  [25, 'الفرقان', 77, 'مكية'], [26, 'الشعراء', 227, 'مكية'], [27, 'النمل', 93, 'مكية'],
  [28, 'القصص', 88, 'مكية'], [29, 'العنكبوت', 69, 'مكية'], [30, 'الروم', 60, 'مكية'],
  [31, 'لقمان', 34, 'مكية'], [32, 'السجدة', 30, 'مكية'], [33, 'الأحزاب', 73, 'مدنية'],
  [34, 'سبأ', 54, 'مكية'], [35, 'فاطر', 45, 'مكية'], [36, 'يس', 83, 'مكية'],
  [37, 'الصافات', 182, 'مكية'], [38, 'ص', 88, 'مكية'], [39, 'الزمر', 75, 'مكية'],
  [40, 'غافر', 85, 'مكية'], [41, 'فصلت', 54, 'مكية'], [42, 'الشورى', 53, 'مكية'],
  [43, 'الزخرف', 89, 'مكية'], [44, 'الدخان', 59, 'مكية'], [45, 'الجاثية', 37, 'مكية'],
  [46, 'الأحقاف', 35, 'مكية'], [47, 'محمد', 38, 'مدنية'], [48, 'الفتح', 29, 'مدنية'],
  [49, 'الحجرات', 18, 'مدنية'], [50, 'ق', 45, 'مكية'], [51, 'الذاريات', 60, 'مكية'],
  [52, 'الطور', 49, 'مكية'], [53, 'النجم', 62, 'مكية'], [54, 'القمر', 55, 'مكية'],
  [55, 'الرحمن', 78, 'مدنية'], [56, 'الواقعة', 96, 'مكية'], [57, 'الحديد', 29, 'مدنية'],
  [58, 'المجادلة', 22, 'مدنية'], [59, 'الحشر', 24, 'مدنية'], [60, 'الممتحنة', 13, 'مدنية'],
  [61, 'الصف', 14, 'مدنية'], [62, 'الجمعة', 11, 'مدنية'], [63, 'المنافقون', 11, 'مدنية'],
  [64, 'التغابن', 18, 'مدنية'], [65, 'الطلاق', 12, 'مدنية'], [66, 'التحريم', 12, 'مدنية'],
  [67, 'الملك', 30, 'مكية'], [68, 'القلم', 52, 'مكية'], [69, 'الحاقة', 52, 'مكية'],
  [70, 'المعارج', 44, 'مكية'], [71, 'نوح', 28, 'مكية'], [72, 'الجن', 28, 'مكية'],
  [73, 'المزمل', 20, 'مكية'], [74, 'المدثر', 56, 'مكية'], [75, 'القيامة', 40, 'مكية'],
  [76, 'الإنسان', 31, 'مدنية'], [77, 'المرسلات', 50, 'مكية'], [78, 'النبأ', 40, 'مكية'],
  [79, 'النازعات', 46, 'مكية'], [80, 'عبس', 42, 'مكية'], [81, 'التكوير', 29, 'مكية'],
  [82, 'الانفطار', 19, 'مكية'], [83, 'المطففين', 36, 'مكية'], [84, 'الانشقاق', 25, 'مكية'],
  [85, 'البروج', 22, 'مكية'], [86, 'الطارق', 17, 'مكية'], [87, 'الأعلى', 19, 'مكية'],
  [88, 'الغاشية', 26, 'مكية'], [89, 'الفجر', 30, 'مكية'], [90, 'البلد', 20, 'مكية'],
  [91, 'الشمس', 15, 'مكية'], [92, 'الليل', 21, 'مكية'], [93, 'الضحى', 11, 'مكية'],
  [94, 'الشرح', 8, 'مكية'], [95, 'التين', 8, 'مكية'], [96, 'العلق', 19, 'مكية'],
  [97, 'القدر', 5, 'مكية'], [98, 'البينة', 8, 'مدنية'], [99, 'الزلزلة', 8, 'مدنية'],
  [100, 'العاديات', 11, 'مكية'], [101, 'القارعة', 11, 'مكية'], [102, 'التكاثر', 8, 'مكية'],
  [103, 'العصر', 3, 'مكية'], [104, 'الهمزة', 9, 'مكية'], [105, 'الفيل', 5, 'مكية'],
  [106, 'قريش', 4, 'مكية'], [107, 'الماعون', 7, 'مكية'], [108, 'الكوثر', 3, 'مكية'],
  [109, 'الكافرون', 6, 'مكية'], [110, 'النصر', 3, 'مدنية'], [111, 'المسد', 5, 'مكية'],
  [112, 'الإخلاص', 4, 'مكية'], [113, 'الفلق', 5, 'مكية'], [114, 'الناس', 6, 'مكية']
]

// The order here is the order of the day, and the tab lists them in it (adhkarOrder.js). A set that is
// due right now is lifted to the front at render time; it is not moved in this list.
export const ADHKAR_CATS = [
  'أذكار الصباح',
  'أذكار المساء',
  'أذكار بعد الصلاة',
  'أذكار النوم والاستيقاظ',
  'أذكار اليوم والليلة',
  'الاستخارة وأدعية الحاجة والفرج',
  'أذكار السفر والمنزل والطعام',
  'الرقية والأدعية النبوية'
]

// Adhkar policy (decided 5 ديسمبر 2026, settled by the user): a dhikr stays in the set if it is sahih or
// hasan, and it does not go in if it is da'if or mawdu'. The line is "accepted narration", not the
// single word "sahih": read strictly, "sahih only" would throw out the three-times mu'awwidhat, which
// is hasan per al-Albani and which every morning and evening collection carries. Grading is never shown
// to the reader; an item that does not pass is simply left out, so nobody has to weigh a chain while
// using the app as worship.
// Worked examples, all checked live on sunnah.com / dorar.net on 5 ديسمبر 2026:
// - «اللهم إني أصبحت أشهدك» (Abu Dawud 5069) is da'if per al-Albani, so it is not in the set.
// - The seven-times «حسبي الله لا إله إلا هو عليه توكلت» (Abu Dawud 5081) is mawdu' per al-Albani, so
//   it is out of both sets. The verse it quotes is Qur'an 9:129; what was fabricated is the
//   seven-times virtue attached to it, and the app does not present a virtue it cannot source.
// - «اللهم ما أصبح بي من نعمة» (Abu Dawud 5073) is da'if per al-Albani, so it is out.
// - The tenfold salawat «من صلى علي حين يصبح عشرا» is da'if: al-Albani graded it hasan once and then
//   retracted that in Silsilah Da'ifa 5788. Out.
// - The three-times mu'awwidhat (Abu Dawud 5082) and «اللهم عافني في بدني» (Abu Dawud 5090) are hasan,
//   so they stay.
// - Where the scholars disagree, the row says so and names who said what instead of the app quietly
//   choosing one: «آية الكرسي دبر كل صلاة» is hasan to al-Wadi'i and Ibn Kathir and da'if to al-Albani,
//   and the market du'a is da'if to al-Albani and Darussalam while others graded it sahih. Picking a
//   side in the app would be making a religious claim on the reader's behalf.
// - «اللهم قني عذابك» is sahih, but al-Albani grades it «صحيح دون قوله ثلاث مرار», so it is shown once.
export const ADHKAR = [
  // أذكار الصباح
  { id: 'm_kursi', cat: 'أذكار الصباح', count: 1, ref: 'آية الكرسي — البقرة: 255', text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ.' },
  { id: 'm_muawwidhat', cat: 'أذكار الصباح', count: 3, ref: 'رواه أبو داود والترمذي', text: 'قراءة سورة الإخلاص، وسورة الفلق، وسورة الناس.' },
  { id: 'm_asbahna', cat: 'أذكار الصباح', count: 1, ref: 'رواه مسلم', text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ.' },
  { id: 'm_bika_asbahna', cat: 'أذكار الصباح', count: 1, ref: 'رواه الترمذي', text: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ.' },
  { id: 'm_sayyid', cat: 'أذكار الصباح', count: 1, ref: 'سيد الاستغفار — رواه البخاري', text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.' },
  { id: 'm_afiya', cat: 'أذكار الصباح', count: 3, ref: 'رواه أبو داود', text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.' },
  { id: 'm_bismillah', cat: 'أذكار الصباح', count: 3, ref: 'رواه أبو داود والترمذي', text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.' },
  { id: 'm_hayyu', cat: 'أذكار الصباح', count: 1, ref: 'حسن — رواه الترمذي (3524)', text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ.' },
  { id: 'm_subhan', cat: 'أذكار الصباح', count: 100, ref: 'رواه مسلم', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.' },
  { id: 'm_kalimat', cat: 'أذكار الصباح', count: 3, ref: 'رواه مسلم (2708)، وابن ماجه (3547) — ولفظ الثلاث عند أحمد وابن حبان', text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.' },
  { id: 'm_jawairiya', cat: 'أذكار الصباح', count: 3, ref: 'رواه مسلم (2726)', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ.' },

  // أذكار المساء
  { id: 'e_kursi', cat: 'أذكار المساء', count: 1, ref: 'آية الكرسي — البقرة: 255', text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ.' },
  { id: 'e_muawwidhat', cat: 'أذكار المساء', count: 3, ref: 'رواه أبو داود والترمذي', text: 'قراءة سورة الإخلاص، وسورة الفلق، وسورة الناس.' },
  { id: 'e_amsayna', cat: 'أذكار المساء', count: 1, ref: 'رواه مسلم', text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا.' },
  { id: 'e_bika_amsayna', cat: 'أذكار المساء', count: 1, ref: 'رواه الترمذي', text: 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ.' },
  { id: 'e_sayyid', cat: 'أذكار المساء', count: 1, ref: 'سيد الاستغفار — رواه البخاري', text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.' },
  { id: 'e_kalimat', cat: 'أذكار المساء', count: 3, ref: 'رواه مسلم (2708)، وابن ماجه (3547) — ولفظ الثلاث عند أحمد وابن حبان', text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.' },
  { id: 'e_bismillah', cat: 'أذكار المساء', count: 3, ref: 'رواه أبو داود والترمذي', text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ.' },
  { id: 'e_tahlil', cat: 'أذكار المساء', count: 100, ref: 'متفق عليه — مائة مرة في اليوم', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ.' },

  // أذكار بعد الصلاة
  { id: 'p_istighfar', cat: 'أذكار بعد الصلاة', count: 3, ref: 'رواه مسلم', text: 'أَسْتَغْفِرُ اللَّهَ، اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ.' },
  { id: 'p_tahlil', cat: 'أذكار بعد الصلاة', count: 1, ref: 'متفق عليه', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ وَلَا مُعْطِيَ لِمَا مَنَعْتَ وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ.', note: 'تمام المائة' },
  { id: 'p_subhan', cat: 'أذكار بعد الصلاة', count: 33, ref: 'رواه مسلم', text: 'سُبْحَانَ اللَّهِ.' },
  { id: 'p_hamd', cat: 'أذكار بعد الصلاة', count: 33, ref: 'رواه مسلم', text: 'الْحَمْدُ لِلَّهِ.' },
  { id: 'p_akbar', cat: 'أذكار بعد الصلاة', count: 33, ref: 'رواه مسلم', text: 'اللَّهُ أَكْبَرُ.' },
  { id: 'p_kursi', cat: 'أذكار بعد الصلاة', count: 1, ref: 'آية الكرسي — البقرة: 255 — وقراءتها دبر كل صلاة: رواه النسائي، حسّنه بعض أهل العلم وضعّفه الألباني', text: 'قراءة آية الكرسي دبر كل صلاة مكتوبة.' },
  { id: 'p_janna', cat: 'أذكار بعد الصلاة', count: 1, ref: 'رواه أبو داود (792) وصححه الألباني', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْجَنَّةَ، وَأَعُوذُ بِكَ مِنَ النَّارِ.' },

  // أذكار النوم والاستيقاظ
  { id: 's_bismika', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'متفق عليه', text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ.' },
  { id: 's_qini', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'رواه أبو داود والترمذي — صححه الألباني دون ذكر الثلاث', text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ.' },
  { id: 's_aslamtu', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'متفق عليه', text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ.' },
  { id: 's_baqarah', cat: 'أذكار النوم والاستيقاظ', count: 1, text: 'قراءة آخر آيتين من سورة البقرة.', ref: 'متفق عليه — البقرة: 285-286' },
  { id: 's_wake', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'عند الاستيقاظ — رواه البخاري', text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ.' },
  { id: 's_kursi', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'آية الكرسي (البقرة: 255) — رواه البخاري (2311)', text: 'قراءة آية الكرسي عند النوم.' },

  // أذكار اليوم والليلة
  { id: 'd_exit_home', cat: 'أذكار اليوم والليلة', count: 1, ref: 'الخروج من المنزل — أبو داود والترمذي', text: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ.' },
  { id: 'd_travel', cat: 'أذكار اليوم والليلة', count: 1, ref: 'دعاء السفر والركوب — رواه مسلم', text: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ.' },
  { id: 'd_masjid_in', cat: 'أذكار اليوم والليلة', count: 1, ref: 'دخول المسجد — رواه مسلم', text: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ.' },
  { id: 'd_masjid_out', cat: 'أذكار اليوم والليلة', count: 1, ref: 'الخروج من المسجد — رواه مسلم', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ.' },
  { id: 'd_khala_in', cat: 'أذكار اليوم والليلة', count: 1, ref: 'دخول الخلاء — رواه البخاري (142)', text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ.' },
  { id: 'd_khala_out', cat: 'أذكار اليوم والليلة', count: 1, ref: 'الخروج من الخلاء — رواه أبو داود (30) وصححه الألباني', text: 'غُفْرَانَكَ.' },

  // الرقية والأدعية النبوية
  { id: 'r_hamm', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'تفريج الهم — رواه البخاري', text: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ.' },
  { id: 'r_karb', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'دعاء الكرب — متفق عليه', text: 'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ.' },
  { id: 'r_hasana', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'البقرة: 201', text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.' },
  { id: 'r_dini', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'رواه مسلم', text: 'اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي، وَأَصْلِحْ لِي آخِرَتِي الَّتِي فِيهَا مَعَادِي، وَاجْعَلِ الْحَيَاةَ زِيَادَةً لِي فِي كُلِّ خَيْرٍ، وَاجْعَلِ الْمَوْتَ رَاحَةً لِي مِنْ كُلِّ شَرٍّ.' },
  { id: 'm_fitra', cat: 'أذكار الصباح', count: 1, ref: 'رواه أحمد', text: 'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ.' },
  { id: 'm_alim_ghayb', cat: 'أذكار الصباح', count: 1, ref: 'رواه الترمذي وأبو داود', text: 'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ.' },
  { id: 'm_afwa', cat: 'أذكار الصباح', count: 1, ref: 'رواه أبو داود وابن ماجه', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي.' },
  { id: 'e_afwa', cat: 'أذكار المساء', count: 1, ref: 'رواه أبو داود وابن ماجه', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي.' },
  { id: 'e_afiya', cat: 'أذكار المساء', count: 3, ref: 'رواه أبو داود', text: 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ.' },
  { id: 'e_subhan', cat: 'أذكار المساء', count: 100, ref: 'رواه مسلم', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ.' },
  // Narrated for the morning and the evening both, so an evening reader gets them too: the fitra
  // narration is graded sahih by al-Albani and its wording is «كان يقول إذا أصبح وإذا أمسى»;
  // «عالم الغيب والشهادة» is said «إذا أصبحت وإذا أمسيت» (حسن صحيح per dorar.net); and يا حي يا قيوم
  // sits in the morning-and-evening chapter of Hisn al-Muslim. Two of the three keep the same Arabic as
  // the morning rows; the fitra row does not, because the narration switches its opening with the time
  // («أصبحنا على فطرة الإسلام» in the morning, «أمسينا على فطرة الإسلام» in the evening), and a person
  // repeating a dhikr must not be given the morning words at night.
    { id: 'e_alim_ghayb', cat: 'أذكار المساء', count: 1, ref: 'رواه الترمذي وأبو داود', text: 'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ.' },
    { id: 'e_hayyu', cat: 'أذكار المساء', count: 1, ref: 'حسن — رواه الترمذي (3524)', text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ.' },
    { id: 'e_jawairiya', cat: 'أذكار المساء', count: 3, ref: 'رواه مسلم (2726)', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ.' },
  { id: 'p_muawwidhat', cat: 'أذكار بعد الصلاة', count: 1, ref: 'رواه أبو داود والترمذي', text: 'قراءة سورة الإخلاص، وسورة الفلق، وسورة الناس بعد كل صلاة.', note: 'وثلاثاً بعد الفجر والمغرب' },
  { id: 'p_ainni', cat: 'أذكار بعد الصلاة', count: 1, ref: 'رواه أبو داود', text: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ.' },
  { id: 's_tasbih', cat: 'أذكار النوم والاستيقاظ', count: 33, ref: 'متفق عليه', text: 'سُبْحَانَ اللَّهِ.' },
  { id: 's_hamd', cat: 'أذكار النوم والاستيقاظ', count: 33, ref: 'متفق عليه', text: 'الْحَمْدُ لِلَّهِ.' },
  { id: 's_takbir', cat: 'أذكار النوم والاستيقاظ', count: 34, ref: 'متفق عليه', text: 'اللَّهُ أَكْبَرُ.' },
  { id: 's_kafana', cat: 'أذكار النوم والاستيقاظ', count: 1, ref: 'رواه مسلم', text: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا وَآوَانَا، فَكَمْ مِمَّنْ لَا كَافِيَ لَهُ وَلَا مُؤْوِيَ.' },
  { id: 'd_rain', cat: 'أذكار اليوم والليلة', count: 1, ref: 'عند نزول المطر — البخاري', text: 'اللَّهُمَّ صَيِّبًا نَافِعًا.' },
  { id: 'r_shifa', cat: 'الرقية والأدعية النبوية', count: 3, ref: 'دعاء الشفاء — البخاري ومسلم', text: 'أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا.' },
    { id: 'r_rizq', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'سداد الدين والرزق — الترمذي', text: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ.' },
    { id: 'r_jibril', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'رقية جبريل للنبي صلى الله عليه وسلم — رواه مسلم (2186)', text: 'بِاسْمِ اللَّهِ أَرْقِيكَ، مِنْ كُلِّ شَيْءٍ يُؤْذِيكَ، مِنْ شَرِّ كُلِّ نَفْسٍ أَوْ عَيْنِ حَاسِدٍ، اللَّهُ يَشْفِيكَ، بِاسْمِ اللَّهِ أَرْقِيكَ.' },
  // الاستخارة وأدعية الحاجة والفرج
  { id: 'ist_main', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'دعاء الاستخارة — صحيح البخاري', note: 'تُصلى ركعتان من غير الفريضة، ثم يُقال الدعاء ويُسمّى الأمر', text: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ.' },
  { id: 'ist_sahl', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'تيسير الأمور الصعبة — رواه ابن حبان وصححه الألباني', text: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا.' },
  { id: 'ist_yunus', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 3, ref: 'دعوة ذي النون لتفريج الكرب — رواه الترمذي', text: 'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ.' },
  { id: 'ist_rahma', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'دعاء المكروب — رواه أبو داود', text: 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ.' },
  { id: 'ist_khawf', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'عند الخوف من قوم أو أمر — رواه أبو داود', text: 'اللَّهُمَّ إِنَّا نَجْعَلُكَ فِي نُحُورِهِمْ، وَنَعُوذُ بِكَ مِنْ شُرُورِهِمْ.' },
  { id: 'ist_ghadab', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'عند الغضب — متفق عليه', text: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ.' },
  { id: 'ist_musiba', cat: 'الاستخارة وأدعية الحاجة والفرج', count: 1, ref: 'عند المصيبة — رواه مسلم', text: 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي، وَأَخْلِفْ لِي خَيْرًا مِنْهَا.' },
  // أذكار السفر والمنزل والطعام
  { id: 'tr_ride', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء الركوب — رواه أبو داود (2602)، صححه الألباني', text: 'بِسْمِ اللَّهِ، الْحَمْدُ لِلَّهِ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ. الْحَمْدُ لِلَّهِ. الْحَمْدُ لِلَّهِ. الْحَمْدُ لِلَّهِ. اللَّهُ أَكْبَرُ. اللَّهُ أَكْبَرُ. اللَّهُ أَكْبَرُ. سُبْحَانَكَ اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.' },
  { id: 'tr_ride_ibn_umar', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء الركوب — رواه مسلم (1342)', text: 'اللَّهُ أَكْبَرُ. اللَّهُ أَكْبَرُ. اللَّهُ أَكْبَرُ. سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ.' },
  { id: 'tr_return', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء الرجوع من السفر — متفق عليه', text: 'آيِبُونَ، تَائِبُونَ، عَابِدُونَ، لِرَبِّنَا حَامِدُونَ.' },
  { id: 'tr_nuzul', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء نزول المكان أو السكن — رواه مسلم (2708) وابن ماجه (3547)', text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ.' },
  { id: 'tr_dress', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء لبس الثوب — أبو داود (4023) والترمذي، حسّنه الألباني', text: 'الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا الثَّوْبَ وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ.' },
  { id: 'tr_food_before', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'قبل الطعام — أبو داود والترمذي', text: 'بِسْمِ اللَّهِ.', note: 'فإن نسي في أوله فليقل: بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ' },
  { id: 'tr_food_after', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'بعد الطعام — رواه ابن ماجه (3285)، حسن عند دار السلام', text: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ.' },
  { id: 'tr_guest', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء الضيف لأهل الطعام — رواه مسلم', text: 'اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ.' },
  { id: 'tr_iftar', cat: 'أذكار السفر والمنزل والطعام', count: 1, ref: 'دعاء الصائم عند أهل الطعام — رواه أبو داود (3854) وصححه الألباني', text: 'أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ، وَأَكَلَ طَعَامَكُمُ الْأَبْرَارُ، وَصَلَّتْ عَلَيْكُمُ الْمَلَائِكَةُ.' },
  // أذكار اليوم والليلة والرقية الإضافية
  { id: 'd_wudu_after', cat: 'أذكار اليوم والليلة', count: 1, ref: 'الشهادة بعد الوضوء — رواه مسلم (234)', text: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ.' },
  { id: 'd_adhan_after', cat: 'أذكار اليوم والليلة', count: 1, ref: 'الدعاء بعد الأذان — رواه البخاري', text: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ.' },
  { id: 'd_kaffara', cat: 'أذكار اليوم والليلة', count: 1, ref: 'كفارة المجلس — رواه الترمذي', text: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ.' },
  { id: 'd_wind', cat: 'أذكار اليوم والليلة', count: 1, ref: 'دعاء الريح — رواه مسلم', text: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا، وَشَرِّ مَا فِيهَا، وَشَرِّ مَا أُرْسِلَتْ بِهِ.' },
  { id: 'r_children', cat: 'الرقية والأدعية النبوية', count: 3, ref: 'تحصين الأبناء والأطفال — رواه البخاري', text: 'أُعِيذُكُمَا بِكَلِمَاتِ اللَّهِ التَّامَّةِ، مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ.' },
  { id: 'r_pain', cat: 'الرقية والأدعية النبوية', count: 7, ref: 'رقية موضع الألم من الجسد — رواه مسلم', note: 'تضع يدك على الذي تألّم من جسدك وتقول: بسم الله ثلاثاً، ثم سبع مرات', text: 'أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ.' },
  { id: 'r_patient', cat: 'الرقية والأدعية النبوية', count: 7, ref: 'الدعاء للمريض عند عيادته — أبو داود والترمذي', text: 'أَسْأَلُ اللَّهَ الْعَظِيمَ، رَبَّ الْعَرْشِ الْعَظِيمِ، أَنْ يَشْفِيَكَ.' },
  { id: 'r_qunoot', cat: 'الرقية والأدعية النبوية', count: 1, ref: 'دعاء قنوت الوتر — أبو داود والترمذي والنسائي', text: 'اللَّهُمَّ اهْدِنِي فِيمَنْ هَدَيْتَ، وَعَافِنِي فِيمَنْ عَافَيْتَ، وَتَوَلَّنِي فِيمَنْ تَوَلَّيْتَ، وَبَارِكْ لِي فِيمَا أَعْطَيْتَ، وَقِنِي شَرَّ مَا قَضَيْتَ، فَإِنَّكَ تَقْضِي وَلَا يُقْضَى عَلَيْكَ، إِنَّهُ لَا يَذِلُّ مَنْ وَالَيْتَ، وَلَا يَعِزُّ مَنْ عَادَيْتَ، تَبَارَكْتَ رَبَّنَا وَتَعَالَيْتَ.' }
]

export const SURAH_START_PAGES = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208,
  221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404,
  411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
  477, 483, 489, 496, 499, 502, 507, 511, 515, 518,
  520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
  551, 553, 554, 556, 558, 560, 562, 564, 566, 568,
  570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
  586, 587, 587, 589, 590, 591, 591, 592, 593, 594,
  595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
  600, 600, 601, 601, 601, 602, 602, 602, 603, 603,
  603, 604, 604, 604
]
