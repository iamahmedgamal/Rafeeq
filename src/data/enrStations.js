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

// «صعيد مصر» (UPPER EGYPT, id 985257658148595469) is a fare zone in the same list, not a boarding station.
// It is deliberately kept out of ENR_STATIONS so it can never be offered as a from/to point.
// Its station code is 40020 and lives in the record's `description`, because ENR leaves
// `params.station_code` empty for this one entry — the other 38 online stations carry both, identical.
// Keep the code so rows naming this point can be joined and labelled instead of dropped.
export const ENR_ZONE_ONLY = [{ ar: "صعيد مصر", en: 'UPPER EGYPT', id: "985257658148595469", code: "40020" }]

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
const ALIASES = { 'رمسيس': 'القاهره', 'مصر': 'القاهره', 'محطة مصر': 'القاهره', 'سيدى جابر': 'سيدى جابر' }

// ENR leaves `params.station_code` empty on «صعيد مصر» and keeps its code in `description` instead.
// For the other 38 online stations the two fields are identical, so this rule changes nothing there.
// Read every station record through this, so a record shaped like that one still joins by code.
export const enrStationCodeFromRecord = record => {
  // A blank string is the same as a missing one: ENR sends "" for this entry, not null.
  const primary = String(record?.params?.station_code ?? '').trim()
  const text = primary !== '' ? primary : String(record?.description ?? '').trim()
  return text === '' ? null : text
}

const zoneKey = value => normalise(value).toLowerCase()
const ZONE_KEYS = new Set(ENR_ZONE_ONLY.flatMap(zone => [zoneKey(zone.ar), zoneKey(zone.en)]))
// A fare zone is in ENR's station list but is not a boarding station, and its online quota is not
// a seat sale. Callers label those rows «الحجز الأونلاين غير متاح — احجز من الشباك» instead of
// printing a count, so a zero never reads as «التذاكر نفدت».
export const isEnrZoneOnly = value => ZONE_KEYS.has(zoneKey(value))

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
