// Cairo terminals (المواقف) and the lines that serve them, generated from the Transport for Cairo GTFS feed
// "gtfs_gcr_bronze" for Greater Cairo, downloaded 2026-12-08 from
// https://static.transport-data.org/@tfc/tfc-cairo-gtfs-for-public-road-transport
// Publisher: Transport for Cairo. Licence: CC BY 4.0. Feed validity in the file: 2025-01-01 to 2025-12-31.
// The feed was built from fieldwork between 2019 and 2023; it is a survey, not a live feed.
//
// What this file can answer: which lines and which modes end at each terminal, and how many lines that is.
// What it cannot answer, and the screen must not imply: whether a place is free now, or when the next
// microbus leaves. Nothing here is a departure time or an availability count, so none is stored.
// A name can cover more than one surveyed stop (both sides of a road, two platforms); "stops" says how many.
import { CAIRO_TERMINAL_COVERAGE, CAIRO_TERMINAL_COVERAGE_SOURCE, CAIRO_TERMINAL_COVERAGE_STATS } from './cairoTerminalCoverage.js'

export const TFC_TERMINALS_SOURCE = 'https://static.transport-data.org/@tfc/tfc-cairo-gtfs-for-public-road-transport'
export const TFC_ATTRIBUTION = 'Transport for Cairo'
export const TFC_LICENCE = 'CC BY 4.0'
export const TFC_FEED_PERIOD = '2025-01-01 إلى 2025-12-31'
export const TFC_FIELDWORK = '2019 إلى 2023'
export const TFC_FEED_UPDATED = '2026-09-15'

export const CAIRO_TERMINALS = [
  {
    "name": "Abd Al Moneim Riad",
    "lines": 54,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1001",
      "CTA 1007",
      "CTA 1013",
      "CTA 1025",
      "CTA 1026"
    ],
    "stops": 7
  },
  {
    "name": "Moneeb",
    "lines": 43,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "ميكروباص 8 راكب"
    ],
    "sample": [
      "CTA 1045",
      "CTA 1046",
      "CTA 1048",
      "CTA 1069",
      "CTA 1070"
    ],
    "stops": 13
  },
  {
    "name": "Salam Station (10th of Ramadan Station)",
    "lines": 39,
    "modes": [
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 317",
      "CTA 323",
      "Minibus 106",
      "Minibus 211",
      "Minibus 219"
    ],
    "stops": 6
  },
  {
    "name": "Ataba",
    "lines": 37,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1004",
      "CTA 1009",
      "CTA 104",
      "CTA 1063",
      "CTA 1064"
    ],
    "stops": 6
  },
  {
    "name": "Imbaba",
    "lines": 34,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1021",
      "CTA 1029",
      "CTA 1031",
      "CTA 1043",
      "CTA 1050"
    ],
    "stops": 7
  },
  {
    "name": "Al Sayeda Aisha",
    "lines": 31,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1090",
      "CTA 1109",
      "CTA 20",
      "CTA 235",
      "CTA 86"
    ],
    "stops": 6
  },
  {
    "name": "Higher Institute Of Marketing Commerce & Information Systems",
    "lines": 29,
    "modes": [
      "ميني باص مرخّص من الهيئة",
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب"
    ],
    "sample": [
      "CTA 1001",
      "CTA 1010",
      "CTA 1012",
      "CTA 1019",
      "CTA 1029"
    ],
    "stops": 2
  },
  {
    "name": "Giza Square",
    "lines": 29,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 1028",
      "CTA 1108",
      "CTA 1150",
      "CTA 1160",
      "CTA 306"
    ],
    "stops": 8
  },
  {
    "name": "Ahmed Helmy",
    "lines": 28,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1018",
      "CTA 1020",
      "CTA 1023",
      "CTA 1024",
      "CTA 1043s"
    ],
    "stops": 5
  },
  {
    "name": "New Marg",
    "lines": 28,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 1",
      "CTA 1055",
      "CTA 321",
      "Minibus 151",
      "Minibus 155"
    ],
    "stops": 4
  },
  {
    "name": "Abbaseya",
    "lines": 27,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "مواصلات مصر"
    ],
    "sample": [
      "CTA 1037",
      "CTA 1045",
      "CTA 1068",
      "CTA 1088",
      "CTA 1101"
    ],
    "stops": 4
  },
  {
    "name": "Ramses",
    "lines": 27,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 1055",
      "CTA 1089",
      "Minibus Ms4"
    ],
    "stops": 6
  },
  {
    "name": "Kobry Orabi",
    "lines": 22,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 1030",
      "CTA 1051",
      "CTA 1053",
      "CTA 1072",
      "CTA 1073"
    ],
    "stops": 3
  },
  {
    "name": "Bulaq Dakrur",
    "lines": 22,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1003",
      "CTA 1085",
      "CTA 1123",
      "CTA 1126",
      "CTA 1133"
    ],
    "stops": 5
  },
  {
    "name": "Alf Maskan",
    "lines": 22,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب"
    ],
    "sample": [
      "Tomnaya"
    ],
    "stops": 6
  },
  {
    "name": "Hossary Station",
    "lines": 21,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب",
      "بوكس"
    ],
    "sample": [
      "Box",
      "Tomnaya"
    ],
    "stops": 7
  },
  {
    "name": "Giza Square Station",
    "lines": 20,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 1028",
      "CTA 1108",
      "CTA 1150",
      "CTA 306",
      "CTA 31s"
    ],
    "stops": 2
  },
  {
    "name": "10th District (Nasr City)",
    "lines": 20,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 80",
      "CTA 80s",
      "Tomnaya"
    ],
    "stops": 6
  },
  {
    "name": "Haram & Marioteya",
    "lines": 19,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 1071",
      "CTA 8s",
      "Minibus 54",
      "Tomnaya"
    ],
    "stops": 3
  },
  {
    "name": "Cairo Airport",
    "lines": 17,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة",
      "مواصلات مصر"
    ],
    "sample": [
      "CTA 1003",
      "CTA 1036",
      "CTA 1051",
      "CTA 1054",
      "CTA 1138"
    ],
    "stops": 2
  },
  {
    "name": "Saqr Quraish",
    "lines": 16,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1008",
      "CTA 1084",
      "CTA 160",
      "CTA 72",
      "CTA 824"
    ],
    "stops": 7
  },
  {
    "name": "Abboud",
    "lines": 16,
    "modes": [
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 8T",
      "Minibus 225",
      "Minibus 72"
    ],
    "stops": 6
  },
  {
    "name": "Hyper One (Sheikh Zayed)",
    "lines": 16,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "Tomnaya"
    ],
    "stops": 4
  },
  {
    "name": "Laylat Al Qadr Station",
    "lines": 16,
    "modes": [
      "ميكروباص 14 راكب",
      "ميكروباص 8 راكب",
      "بوكس"
    ],
    "sample": [
      "Box",
      "CTA 1022",
      "MM M21",
      "Minibus 400",
      "Tomnaya"
    ],
    "stops": 4
  },
  {
    "name": "Salam Nahda",
    "lines": 16,
    "modes": [
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب"
    ],
    "sample": [],
    "stops": 1
  },
  {
    "name": "Matbaa",
    "lines": 15,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1002",
      "CTA 1034",
      "CTA 1037",
      "CTA 1078",
      "CTA 1132"
    ],
    "stops": 2
  },
  {
    "name": "Kilo 4 & Half Bus Station",
    "lines": 14,
    "modes": [
      "ميني باص مرخّص من الهيئة",
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 1011",
      "Minibus 102",
      "Minibus 113",
      "Minibus 121",
      "Minibus 162"
    ],
    "stops": 2
  },
  {
    "name": "Lebanon Square",
    "lines": 14,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1068",
      "CTA 1097",
      "CTA 16",
      "CTA 173ss",
      "CTA 568"
    ],
    "stops": 4
  },
  {
    "name": "Remaya 28",
    "lines": 14,
    "modes": [
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب",
      "ميكروباص 8 راكب"
    ],
    "sample": [
      "Tomnaya"
    ],
    "stops": 2
  },
  {
    "name": "Helwan Station",
    "lines": 14,
    "modes": [
      "ميكروباص 14 راكب"
    ],
    "sample": [],
    "stops": 2
  },
  {
    "name": "The Egyptian Lawyers Association",
    "lines": 14,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة",
      "ميكروباص 14 راكب"
    ],
    "sample": [
      "CTA 1001",
      "CTA 1042",
      "CTA 1062",
      "CTA 1081",
      "CTA 1083"
    ],
    "stops": 1
  },
  {
    "name": "Awwal Makram Ebeid",
    "lines": 14,
    "modes": [
      "ميكروباص 14 راكب",
      "مواصلات مصر"
    ],
    "sample": [
      "MM M11"
    ],
    "stops": 5
  },
  {
    "name": "Al Zawya Al Hamra",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "CTA 1136",
      "CTA 31s",
      "CTA 831",
      "CTA 931",
      "Minibus 424"
    ],
    "stops": 3
  },
  {
    "name": "East Bulaq Dakrur (Nahya)",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 1003",
      "CTA 91",
      "MM 381",
      "Minibus 121",
      "Minibus 127"
    ],
    "stops": 2
  },
  {
    "name": "Masaken Ain Shams",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة",
      "ميكروباص 8 راكب"
    ],
    "sample": [
      "CTA 990",
      "Minibus 108",
      "Minibus 13",
      "Minibus 215",
      "Minibus 51"
    ],
    "stops": 2
  },
  {
    "name": "Al Warraq Station",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة",
      "نقل جماعي 29 راكب"
    ],
    "sample": [
      "CTA 609",
      "Minibus 102",
      "Minibus 14",
      "Minibus 201",
      "Minibus 85"
    ],
    "stops": 2
  },
  {
    "name": "7th District (Nasr City)",
    "lines": 13,
    "modes": [
      "أتوبيس هيئة النقل العام",
      "ميني باص مرخّص من الهيئة",
      "ميكروباص 14 راكب"
    ],
    "sample": [
      "CTA 1048",
      "CTA 1065",
      "CTA 1097",
      "CTA 1118",
      "CTA 24g"
    ],
    "stops": 2
  },
  {
    "name": "Magra Al Oyoun (Salah Salem)",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "ميني باص مرخّص من الهيئة",
      "أتوبيس هيئة النقل العام"
    ],
    "sample": [
      "CTA 840",
      "CTA 86",
      "CTA 99",
      "Minibus 146",
      "Minibus 421"
    ],
    "stops": 2
  },
  {
    "name": "Ard Khedr Pedestrian Bridge (Shubra Al Kheima)",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب"
    ],
    "sample": [],
    "stops": 2
  },
  {
    "name": "Al Salam",
    "lines": 13,
    "modes": [
      "ميكروباص 14 راكب",
      "نقل جماعي 29 راكب",
      "ميني باص مرخّص من الهيئة"
    ],
    "sample": [
      "Minibus 106",
      "Minibus 219"
    ],
    "stops": 2
  }
]

// How far the governorate's printed terminal list is covered, counted from the coverage file itself.
// Nothing here is typed: every number is a count over CAIRO_TERMINAL_COVERAGE, so the card cannot drift
// from the data it describes. The build date is the coverage file's own; the documents it reads are a
// survey of printed pages, not a live service record, and the file says currentOperationConfirmed false.
export function cairoPrintedCoverage() {
  const statuses = { matched: 0, candidate: 0, unmatched: 0 }
  for (const entry of CAIRO_TERMINAL_COVERAGE) if (statuses[entry.status] !== undefined) statuses[entry.status] += 1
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
