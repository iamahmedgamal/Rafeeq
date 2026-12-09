// Cairo's printed bus terminals, and the one survey count that can sit on a row.
//
// Two sources, kept apart on purpose:
//   1. The terminal list is the governorate document «المحطات النهائية بنطاق محافظة القاهرة» (ma7tat.pdf,
//      printed update 20 October 2025). It already lives in src/data/cairoTerminalStations.js as 67 numbered
//      stations, and that file owns the list. This file keeps no second copy of it.
//   2. The line count comes from the Transport for Cairo GTFS feed "gtfs_gcr_bronze"
//      (https://static.transport-data.org/@tfc/tfc-cairo-gtfs-for-public-road-transport), CC BY 4.0,
//      feed validity 1 يناير 2025 to 31 ديسمبر 2025, fieldwork between 2019 and 2023, downloaded 8 ديسمبر 2026.
//      The feed covers 40 terminals that lines end at, with the number of distinct lines ending there.
//
// The join is exact or nothing. A survey terminal reaches a printed station only when the feed's own Arabic
// name for it is the station's printed name once whitespace, tatweel, harakat, the alef forms, ya, ta marbuta
// and brackets are normalised. 6 of the 40 reach exactly one station, 0 are ambiguous, and 34 match no printed
// station at all and stay out. Nothing is transliterated by hand and nothing is guessed. A station without a
// count has no count, which is not the same as zero lines.
//
// What the count means: distinct lines whose trips end at that surveyed terminal. It is a survey figure with
// the years above, not a live figure, and it says nothing about seats, times or whether a place is free.
import { CAIRO_TERMINAL_STATIONS } from './cairoTerminalStations.js'
import { CAIRO_TERMINAL_COVERAGE, CAIRO_TERMINAL_COVERAGE_SOURCE, CAIRO_TERMINAL_COVERAGE_STATS } from './cairoTerminalCoverage.js'

export const TFC_TERMINALS_SOURCE = 'https://static.transport-data.org/@tfc/tfc-cairo-gtfs-for-public-road-transport'
export const TFC_ATTRIBUTION = 'Transport for Cairo'
export const TFC_LICENCE = 'CC BY 4.0'
export const TFC_FEED_PERIOD = '1 يناير 2025 إلى 31 ديسمبر 2025'
export const TFC_FIELDWORK = '2019 إلى 2023'
export const TFC_FEED_UPDATED = '2026-09-15'
export const CTA_TERMINALS_SOURCE = 'https://www.cairo.gov.eg/media/t1xb0ku3/ma7tat.pdf'
export const CTA_TERMINALS_PRINTED = '2025-10-20'

// How many survey terminals the feed has, so the card can say how few of them reached a printed station.
export const TFC_SURVEY_TERMINALS = 40

// One row per printed station that a surveyed terminal reaches exactly.
// surveyNameAr is the feed's own Arabic name for that terminal, kept so the exactness can be checked against
// the station's printed name without the feed at hand.
export const CAIRO_TERMINAL_SURVEY_LINES = [
  { stationId: 'cta_term_41', surveyName: "Ahmed Helmy", surveyNameAr: "أحمد حلمي", lines: 28, stops: 5 },
  { stationId: 'cta_term_06', surveyName: "Abbaseya", surveyNameAr: "العباسية", lines: 27, stops: 4 },
  { stationId: 'cta_term_22', surveyName: "Cairo Airport", surveyNameAr: "مطار القاهرة", lines: 17, stops: 2 },
  { stationId: 'cta_term_17', surveyName: "Saqr Quraish", surveyNameAr: "صقر قريش", lines: 16, stops: 7 },
  { stationId: 'cta_term_48', surveyName: "Al Zawya Al Hamra", surveyNameAr: "الزاوية الحمراء", lines: 13, stops: 3 },
  { stationId: 'cta_term_34', surveyName: "Masaken Ain Shams", surveyNameAr: "مساكن عين شمس", lines: 13, stops: 2 },
]

const byStation = new Map(CAIRO_TERMINAL_SURVEY_LINES.map(row => [row.stationId, row]))

// Every printed station, in printed order, with its survey count when one survived the join.
export function cairoTerminalsWithLines() {
  return CAIRO_TERMINAL_STATIONS.map(station => {
    const survey = byStation.get(station.id) || null
    return { id: station.id, seq: station.seq, name: station.name, survey }
  })
}

// The join as numbers, so the card can say how much of the list carries a count without typing it.
export function cairoSurveyJoin() {
  return {
    stations: CAIRO_TERMINAL_STATIONS.length,
    counted: CAIRO_TERMINAL_SURVEY_LINES.length,
    uncounted: CAIRO_TERMINAL_STATIONS.length - CAIRO_TERMINAL_SURVEY_LINES.length,
    surveyed: TFC_SURVEY_TERMINALS,
  }
}

// How far the Cairo route read reaches the printed terminals. Counted from the coverage file, never typed.
export function cairoPrintedCoverage() {
  const statuses = CAIRO_TERMINAL_COVERAGE.reduce((acc, entry) => {
    acc[entry.status] = (acc[entry.status] || 0) + 1
    return acc
  }, { matched: 0, candidate: 0, unmatched: 0 })
  return {
    terminals: CAIRO_TERMINAL_COVERAGE.length,
    matched: statuses.matched,
    candidate: statuses.candidate,
    unmatched: statuses.unmatched,
    // The other side of the same gap: printed route ends that no terminal record names. Kept separate so
    // "53 of 67" is never read as "the rest do not exist".
    printedEndsWithNoTerminal: CAIRO_TERMINAL_COVERAGE_STATS.printedEndsWithNoTerminal,
    builtAt: CAIRO_TERMINAL_COVERAGE_SOURCE.builtAt,
    documentUrl: CAIRO_TERMINAL_COVERAGE_SOURCE.terminalsDocumentUrl,
    live: CAIRO_TERMINAL_COVERAGE_SOURCE.currentOperationConfirmed === true,
  }
}
