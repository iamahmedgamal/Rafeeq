// Which row of the printed Cairo read each curated route row comes from.
//
// What this is: the join key between src/data/cairoCtaRoutes.js, the curated file the app carries, and
// src/data/ctaPrintedRoutes.js, the full read of the same document. One entry per curated row, matched on
// the printed page and the digits of the printed route number, then on the printed text.
//
// matchesPrintedText is true when the curated row now carries the printed text, either in routePrinted or
// in route. wasReconstructed marks the 17 rows whose text had been rebuilt from the text layer rather than
// read; those were replaced with the printed text and their reconstruction flags removed. textSimilarity
// is what the two texts scored before that replacement, so a low number is a row whose old text was wrong
// and a high number is one that was merely spelled with an expanded abbreviation.
//
// Every curated id is unchanged: they are what the picker and anything else reference.
//
// What this is not: not a claim that a curated row and a printed row are the same line in service. The
// printed document carries no date, and no row in either file claims current operation.

export const CAIRO_CURATED_ROUTE_MAP = [
  { curatedId: "cta_59", readId: "cta_route/2/21", page: 2, no: "هيئة النقل العام 59", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_73", readId: "cta_route/2/26", page: 2, no: "هيئة النقل العام 73", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_118", readId: "cta_route/3/38", page: 3, no: "هيئة النقل العام 118", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_122", readId: "cta_route/3/39", page: 3, no: "هيئة النقل العام 122", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_166", readId: "cta_route/4/46", page: 4, no: "هيئة النقل العام 166", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_170", readId: "cta_route/4/48", page: 4, no: "هيئة النقل العام 170", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_200", readId: "cta_route/4/51", page: 4, no: "هيئة النقل العام 200", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_215", readId: "cta_route/5/56", page: 5, no: "هيئة النقل العام 215", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_321", readId: "cta_route/5/65", page: 5, no: "هيئة النقل العام 321", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_323", readId: "cta_route/5/66", page: 5, no: "هيئة النقل العام 323", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_351", readId: "cta_route/6/67", page: 6, no: "هيئة النقل العام 351", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_353", readId: "cta_route/6/68", page: 6, no: "هيئة النقل العام 353", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_401", readId: "cta_route/6/73", page: 6, no: "هيئة النقل العام 401", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_411", readId: "cta_route/7/83", page: 7, no: "هيئة النقل العام 411", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_568", readId: "cta_route/7/88", page: 7, no: "هيئة النقل العام 568", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_828", readId: "cta_route/8/101", page: 8, no: "هيئة النقل العام 828", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_910", readId: "cta_route/8/106", page: 8, no: "هيئة النقل العام 910", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_930", readId: "cta_route/9/113", page: 9, no: "هيئة النقل العام 930", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1003", readId: "cta_route/10/129", page: 10, no: "هيئة النقل العام 1003", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1004", readId: "cta_route/10/130", page: 10, no: "هيئة النقل العام 1004", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1005", readId: "cta_route/10/131", page: 10, no: "هيئة النقل العام 1005", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1006", readId: "cta_route/10/132", page: 10, no: "هيئة النقل العام 1006", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1007", readId: "cta_route/10/133", page: 10, no: "هيئة النقل العام 1007", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1013", readId: "cta_route/11/139", page: 11, no: "هيئة النقل العام 1013", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1020", readId: "cta_route/11/144", page: 11, no: "هيئة النقل العام 1020", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1023", readId: "cta_route/11/145", page: 11, no: "هيئة النقل العام 1023", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1025", readId: "cta_route/11/147", page: 11, no: "هيئة النقل العام 1025", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1029", readId: "cta_route/12/151", page: 12, no: "هيئة النقل العام 1029", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1030", readId: "cta_route/12/152", page: 12, no: "هيئة النقل العام 1030", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1032", readId: "cta_route/12/154", page: 12, no: "هيئة النقل العام 1032", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1034", readId: "cta_route/12/156", page: 12, no: "هيئة النقل العام 1034", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1036", readId: "cta_route/12/158", page: 12, no: "هيئة النقل العام 1036", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1047", readId: "cta_route/13/163", page: 13, no: "هيئة النقل العام 1047", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1050", readId: "cta_route/13/165", page: 13, no: "هيئة النقل العام 1050", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1053", readId: "cta_route/13/168", page: 13, no: "هيئة النقل العام 1053", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1054", readId: "cta_route/13/169", page: 13, no: "هيئة النقل العام 1054", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1056", readId: "cta_route/13/171", page: 13, no: "هيئة النقل العام 1056", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1057", readId: "cta_route/13/172", page: 13, no: "هيئة النقل العام 1057", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1060", readId: "cta_route/13/174", page: 13, no: "هيئة النقل العام 1060", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1073", readId: "cta_route/14/183", page: 14, no: "هيئة النقل العام 1073", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1082", readId: "cta_route/14/185", page: 14, no: "هيئة النقل العام 1082", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1083", readId: "cta_route/14/186", page: 14, no: "هيئة النقل العام 1083", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1089", readId: "cta_route/15/190", page: 15, no: "هيئة النقل العام 1089", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1092", readId: "cta_route/15/192", page: 15, no: "هيئة النقل العام 1092", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1095", readId: "cta_route/15/193", page: 15, no: "هيئة النقل العام 1095", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1100", readId: "cta_route/15/196", page: 15, no: "هيئة النقل العام 1100", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1101", readId: "cta_route/15/197", page: 15, no: "هيئة النقل العام 1101", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1102", readId: "cta_route/15/198", page: 15, no: "هيئة النقل العام 1102", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1106", readId: "cta_route/16/202", page: 16, no: "هيئة النقل العام 1106", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1108", readId: "cta_route/16/204", page: 16, no: "هيئة النقل العام 1108", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1109", readId: "cta_route/16/205", page: 16, no: "هيئة النقل العام 1109", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1117", readId: "cta_route/16/207", page: 16, no: "هيئة النقل العام 1117", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1118", readId: "cta_route/16/208", page: 16, no: "هيئة النقل العام 1118", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1124", readId: "cta_route/16/212", page: 16, no: "هيئة النقل العام 1124", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1134", readId: "cta_route/17/221", page: 17, no: "هيئة النقل العام 1134", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1137", readId: "cta_route/17/222", page: 17, no: "هيئة النقل العام 1137", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1150", readId: "cta_route/18/230", page: 18, no: "هيئة النقل العام 1150", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1160", readId: "cta_route/18/232", page: 18, no: "هيئة النقل العام 1160", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_17_t", readId: "cta_route/1/8", page: 1, no: "هيئة النقل العام 17ط", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_31_slash", readId: "cta_route/2/14", page: 2, no: "هيئة النقل العام /31", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_104_slash", readId: "cta_route/3/33", page: 3, no: "هيئة النقل العام /104", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_105_slash", readId: "cta_route/3/34", page: 3, no: "هيئة النقل العام /105", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_109_slash", readId: "cta_route/3/36", page: 3, no: "هيئة النقل العام /109", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_134_slash", readId: "cta_route/4/43", page: 4, no: "هيئة النقل العام /134", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_500_slash", readId: "cta_route/7/85", page: 7, no: "هيئة النقل العام /500", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_943_slash", readId: "cta_route/9/116", page: 9, no: "هيئة النقل العام /943", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_1032_slash", readId: "cta_route/12/155", page: 12, no: "هيئة النقل العام /1032", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: true },
  { curatedId: "cta_1043_slash", readId: "cta_route/12/160", page: 12, no: "هيئة النقل العام /1043", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
  { curatedId: "cta_173_slash2", readId: "cta_route/4/49", page: 4, no: "هيئة النقل العام //173", textSimilarity: 1, matchesPrintedText: true, wasReconstructed: false },
]

export const CAIRO_CURATED_ROUTE_MAP_STATS = {
  curatedRows: 69,
  resolved: 69,
  unresolved: 0,
  carryingPrintedText: 69,
  replacedReconstructed: 17,
}

export const cairoReadRowForCurated = (curatedId) => CAIRO_CURATED_ROUTE_MAP.find((r) => r.curatedId === curatedId) || null
export const cairoCuratedRowForRead = (readId) => CAIRO_CURATED_ROUTE_MAP.find((r) => r.readId === readId) || null

// Where this file's rows come from, in the three states scripts/audit-provenance.mjs reads (main, 29 Dec 2026):
// external needs a link or a document, internal is something we defined, community came from people. This one:
export const DATA_PROVENANCE = Object.freeze({ provenance: 'internal', reason: 'خريطة ربط بين ملفين بتوعنا: صف المسار المطبوع ↔ صف الكتالوج المنسّق. مفيش جهة برّه نشرت الخريطة، ومصدرها الحقيقي إننا وصلنا الصفين.' })
