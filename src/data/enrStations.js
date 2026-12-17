// ENR station ids, read from the official booking API on 8 ديسمبر 2026:
// GET https://obs.enr.gov.eg/api/v1/serviceTripPoints/stations?type=0&prefix=enr&project=enr
// The booking engine knows only these stations. A stop outside this list has no id, so the live
// seat check cannot ask about it and the screen offers the official link instead.
// Arabic spellings are ENR's own (unaccented colloquial): match with enrStationId(), never on the raw string.
export const ENR_STATIONS = [
  { ar: "ابوتشت", en: "ABU TISHT", id: "606535391364776023", code: "44311" },
  { ar: "ادفو", en: "IDFU", id: "606535391914229854", code: "45374" },
  { ar: "اسنا", en: "ISNA", id: "606535391914229842", code: "45169" },
  { ar: "اسوان", en: "ASWAN", id: "606535392467877956", code: "45829" },
  { ar: "اسيوط", en: "ASYUT", id: "606535391364775989", code: "42671" },
  { ar: "الاسكندريه", en: "ALEXANDRIA", id: "606535384603557938", code: "5818" },
  { ar: "الاقصر", en: "LUXOR", id: "606535391914229829", code: "44919" },
  { ar: "البلينا", en: "EL-BALYANA", id: "606535391364776019", code: "44259" },
  { ar: "الجيزه", en: "EL-GIZA", id: "606535390282645575", code: "40075" },
  { ar: "الزقازيق", en: "EL-ZQAZYQ", id: "606535386352582723", code: "16253" },
  { ar: "القاهره", en: "CAIRO", id: "606534187276566625", code: "108" },
  { ar: "المراغه", en: "EL-MARAGHA", id: "606535391364776004", code: "43438" },
  { ar: "المنصوره", en: "EL-MNSOURA", id: "606535388638478397", code: "27401" },
  { ar: "المنيا", en: "EL-MINIA", id: "606535390819516493", code: "41912" },
  { ar: "ايتاي البارود", en: "ITAI EL-BARUD", id: "606535383991189587", code: "5470" },
  { ar: "بركه السبع", en: "BIRKAT EL-SABA", id: "606535383991189578", code: "5274" },
  { ar: "بنها", en: "BANHA", id: "606535383991189573", code: "5194" },
  { ar: "بني سويف", en: "BENI SUEF", id: "606535390819516470", code: "41225" },
  { ar: "بني مزار", en: "BANI MAZAR", id: "606535390819516484", code: "41645" },
  { ar: "بورسعيد", en: "PORT SAID", id: "606535386352582751", code: "16879" },
  { ar: "جرجا", en: "GIRGA", id: "606535391364776015", code: "44160" },
  { ar: "دراو", en: "DARAW", id: "606535392467877946", code: "45678" },
  { ar: "دمنهور", en: "DAMNHOUR", id: "606535383991189592", code: "5578" },
  { ar: "دمياط", en: "DAMIETTA", id: "606535388638478418", code: "27858" },
  { ar: "سوهاج", en: "SOHAG", id: "606535391364776008", code: "43554" },
  { ar: "سيدي جابر", en: "SIDI GABER", id: "606535383991189602", code: "5774" },
  { ar: "صعيد مصر", en: "UPPER EGYPT", id: "985257658148595469", code: "40020", also: ["بشتيل", "بشتيل الجديدة"] },
  { ar: "طما", en: "TEMA", id: "606535391364775997", code: "43223" },
  { ar: "طنطا", en: "TANTA", id: "606535383991189582", code: "5354" },
  { ar: "طهطا", en: "TAHTA", id: "606535391364776001", code: "43349" },
  { ar: "قنا", en: "QENA", id: "606535391914229815", code: "44704" },
  { ar: "قوص", en: "QUS", id: "606535391914229822", code: "44848" },
  { ar: "قويسنا", en: "QUESNA", id: "606535383991189575", code: "5238" },
  { ar: "كفر الزيات", en: "KAFR EL-ZAIAT", id: "606535383991189585", code: "5416" },
  { ar: "كلابشه", en: "KLABSHA", id: "606535392467877941", code: "45561" },
  { ar: "كوم امبو", en: "KOM OMBO", id: "606535392467877944", code: "45641" },
  { ar: "ملوي", en: "MALLAWI", id: "606535390819516502", code: "42224" },
  { ar: "منيه القمح", en: "MNYH ALQMH", id: "606535386352582719", code: "16137" },
  { ar: "نجع حمادي", en: "NAG HAMMADI", id: "606535391364776027", code: "44437" },
]

// «صعيد مصر» (UPPER EGYPT, id 985257658148595469) is a boarding station, not a fare zone. It is the
// Upper Egypt station at Bashteel, opened in October 2024 and known as «محطة بشتيل الجديدة» — the
// Egyptian State Information Service, the twelfth of October 2024: «محطة قطارات صعيد مصر الجديدة، التي تُعرف باسم محطة
// بشتيل الجديدة» (https://sis.gov.eg/Story/281388). ENR's own booking engine sells it: on the sixteenth of December 2026 it
// answered 45 trips صعيد مصر → القاهرة and 42 القاهرة → صعيد مصر with fares and seat counts, and its
// station record carries used_in_obs=1 like the other bookable stations.
// Its station code is 40020 and lives in the record's `description`, because ENR leaves
// `params.station_code` empty for this one entry; the other 38 online stations carry both, identical.
// The separate «بشتيل» record (id 606535389733191745, code 31825) is a different stop that ENR does not
// sell online (used_in_obs=0), so the name a passenger uses for Bashteel resolves to this station.

const PARENTHETICAL = /\s*[\(\[].*?[\)\]]\s*/g
const normalise = value => String(value ?? '')
  .normalize('NFKC')
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا')
  .replace(/ى/g, 'ي')
  .replace(/ة/g, 'ه')
  .replace(/[٠-٩۰-۹]/g, char => String(char.codePointAt(0) & 15))
  .replace(/\s+/g, ' ')
  .trim()

// Station names the app writes differently from ENR.
const ALIASES = {
  'رمسيس': 'القاهره', 'مصر': 'القاهره', 'محطة مصر': 'القاهره', 'سيدى جابر': 'سيدى جابر',
  // Bashteel is the Upper Egypt station (see the note above). The stop ENR files as «بشتيل» is not sold
  // online at all, so a person asking for Bashteel is asking about the station that can be booked.
  'بشتيل': 'صعيد مصر', 'بشتيل الجديده': 'صعيد مصر',
}

// ENR leaves `params.station_code` empty on «صعيد مصر» and keeps its code in `description` instead.
// For the other online stations the two fields are identical, so this rule changes nothing there.
// Read every station record through this, so a record shaped like that one still joins by code.
export const enrStationCodeFromRecord = record => {
  // A blank string is the same as a missing one: ENR sends "" for this entry, not null.
  const primary = String(record?.params?.station_code ?? '').trim()
  const text = primary !== '' ? primary : String(record?.description ?? '').trim()
  return text === '' ? null : text
}

const BY_KEY = new Map(ENR_STATIONS.flatMap(station => [
  [normalise(station.ar), station],
  [normalise(station.en), station], // the sample rows and the route keys carry ENR's English names
]))

// Whole-word runs only: a name carries a station when the station's own words appear side by side in it.
const wordsOf = value => String(value ?? '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const carriesWords = (words, key) => {
  const wanted = wordsOf(key)
  if (!wanted.length) return false
  for (let start = 0; start + wanted.length <= words.length; start += 1) {
    if (wanted.every((word, index) => words[start + index] === word)) return true
  }
  return false
}

// The official station list the booking site and the timetable feed both use carries 667 stations; the 39 above are
// the ones this app can name with no network. A name the picker offers must also be a name the board can ask about,
// so once the official list is in memory its stations join the same resolver - otherwise the picker would offer a
// station that resolves to nothing and the board would silently refuse to ask.
export function rememberOfficialStations(names) {
  if (!names || typeof names.forEach !== 'function') return 0
  let added = 0
  names.forEach((row, id) => {
    const ar = String(row?.ar || '').trim()
    const en = String(row?.en || '').trim()
    const key = String(id ?? '').trim()
    if (!key || (!ar && !en)) return
    const station = { ar: ar || en, en, id: key, code: String(row?.code || '').trim() }
    for (const name of [ar, en]) {
      const cleaned = normalise(name)
      if (!cleaned || BY_KEY.has(cleaned)) continue
      BY_KEY.set(cleaned, station)
      added += 1
    }
  })
  return added
}

// The official list is a service-point list, not a station list: of its 4,058 named entries, 456 are
// ticket offices, subscription offices and collecting offices (441 caught by the office markers plus 15
// rows that say only «تذاكر» / TOM; measured on the live list, and none of the 456 appears as a trip stop
// in the feed's 796 trips and 667 stops, 16–17 Dec 2026). A rider searching «شبرا» wants a train, not an
// office, so the picker never offers them. They stay in BY_KEY: a name the timetable prints must still
// resolve, and the data is official — it is classified, not deleted.
// «صرف» alone is not a marker (it can be part of a place name); «مكتب صرف» is caught by «مكتب».
// «تذاكر» and TOM are the ticket-selling points that carry no office word at all: «تذاكر شبرا 2» and
// «تذاكر شبرا الخيمة» reached a «شبرا» search before this marker, and neither is a station.
const SERVICE_POINT_AR = /مكتب|مكاتب|اشتراكات|متحصلات|تذاكر/
const SERVICE_POINT_EN = /\b(offices?\d*|subscription|tom)\b/i
export function isEnrServicePoint(station) {
  return SERVICE_POINT_AR.test(String(station?.ar || '')) || SERVICE_POINT_EN.test(String(station?.en || ''))
}

// Every station the picker may offer right now, one row per id: the 39 it ships with first, then whatever
// the official list added, minus its service points. The picker searches this; it never renders all of it.
export function allEnrStations() {
  const byId = new Map()
  for (const station of BY_KEY.values()) {
    if (!byId.has(station.id) && !isEnrServicePoint(station)) byId.set(station.id, station)
  }
  return [...byId.values()]
}

export function enrStationId(name) {
  const cleaned = normalise(String(name ?? '').replace(PARENTHETICAL, ' '))
  if (!cleaned) return null
  const direct = BY_KEY.get(cleaned) || BY_KEY.get(ALIASES[cleaned] || '')
  if (direct) return direct
  // «القاهره رمسيس» or «الاسكندريه سيدى جابر»: fall back to the longest known station the name carries as a run
  // of whole words. «شبين القناطر» is not «قنا», so a key that only shows up inside a longer word is no match.
  const words = wordsOf(cleaned)
  let best = null
  for (const [key, station] of BY_KEY) {
    if (carriesWords(words, key) && (!best || key.length > best.key.length)) best = { key, station }
  }
  return best ? best.station : null
}
