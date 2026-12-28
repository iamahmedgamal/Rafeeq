// The one place that decides which day inside src/data is a day a person reads and which is machine data.
// tests/dataDaysInWords.test.mjs holds the two promises; this module does the reading, so the test and any
// measurement script agree by construction. Written 9 Dec 2026 (Ahmed): the same split the site already uses -
// a day a reader sees is written in words, a day the code compares, sorts or formats stays a machine date.
import fs from 'node:fs'
import path from 'node:path'

// A day, as numbers. Each shape carries a plausible year (19xx or 20xx) and a real month and day, so a filing id
// such as 000-002-1344 or a version such as 0.383.0 is not read as a day.
export const ISO = /(?<![\w-])(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?![\w-])/g
export const DMY = /(?<![\w/])(?:0?[1-9]|[12]\d|3[01])\/(?:0?[1-9]|1[0-2])\/(?:19|20)\d{2}(?![\w/])/g
export const DMYD = /(?<![\w-])(?:0?[1-9]|[12]\d|3[01])-(?:0?[1-9]|1[0-2])-(?:19|20)\d{2}(?![\w-])/g

// A date under one of these keys is data: it is compared, sorted, or formatted at render (arDate), so it is not
// text a person reads. Anything else - a note, a description, a card line - is text, and a day in it is spelled.
export const MACHINE_KEYS = new Set([
  'checkedAt', 'publishedAt', 'updatedAt', 'verifiedAt', 'fareVerifiedAt', 'checked', 'updated', 'verified',
  'source', 'sourceUrl', 'url', 'href', 'id', 'tierSource', 'contentSource',
  'at', 'date', 'from', 'to', 'since', 'until',
  // Provenance dates: a person never reads one of these as a day. Each has a consumer that compares it or
  // formats it, named on its line, so it stays a machine date. Added 9 Dec 2026 (Ahmed: read the consumer
  // before adding a key; a key with no consumer stays out and is still counted as reader text).
  'sourceUpdatedAt',    // src/components/Schools.jsx:487 - arDate(s.sourceUpdatedAt)
  'pageLastUpdated',    // src/utils/schoolFees.js:21 - the date schoolFees formats, falls back to sourceUpdatedAt
  'sourceCheckedAt',    // src/utils/gizaLines.js:40 - copied into checkedAt
  'reviewedAt',         // src/utils/liveControl.js:59 - isDate() and compared with today()
  'sourceDocumentDate', // src/components/BusRowParts.jsx:116 - arDate(row.sourceDocumentDate)
  'readAt',             // src/Admin.jsx:871 - arDateTime(new Date(user360.readAt))
  'sampleDate',         // src/utils/trainSampleRows.js:26 - dates used as map keys
  'readDate',           // src/components/SourcesPage.jsx:96 - isDate(page.readDate)
  'sourceDate',         // src/components/SourcesPage.jsx:46 - isDate(f.sourceDate)
  'feesReadAt',         // scripts/gen-seo.mjs:157 - the date the SEO meta is built from
  'effectiveFrom',      // scripts/gen-seo.mjs:116 - arDate(s.effectiveFrom)
  'ratesAsOf',          // scripts/gen-seo.mjs:117 - arDate(s.ratesAsOf)
  'stepsAsOf',          // scripts/gen-seo.mjs:118 - arDate(s.stepsAsOf)
  'legacyVerifiedAt',   // src/utils/dataValidation.js:126 - read when the service is validated
  'lastVerified',       // src/utils/catalogEvidence.js:8 - the review date the evidence panel formats
  'tripDate',           // src/utils/enrSample.js:42 - carried into the sample row the board formats
  'readOn',             // src/components/EnrDatedSamples.jsx:111 - the read date the panel prints
  'observedOn',         // src/components/Transit.jsx:938 - dmyAge(m.observedOn)
  'travelDate',         // src/components/Transit.jsx:926 - arDate(tp.travelDate)
  'stationsListedReadAt', // src/components/BusLiveTrips.jsx:256 - arDate(BUS_FARE_COVERAGE.stationsListedReadAt)
  'sourcePublishedAt',  // src/utils/gizaLines.js:43 - becomes documentDate, a machine date
  'EMBASSY_CHECKED_AT',  // src/components/Abroad.jsx:177 - arDate(EMBASSY_CHECKED_AT)
  'CTA_TERMINALS_PRINTED', // src/components/CairoTerminalsCard.jsx:34 - arDate(CTA_TERMINALS_PRINTED)
  'addressCheckedAt',   // src/components/VisaGuide.jsx:140 - arDate(m.addressCheckedAt)
  'builtAt',            // src/components/CairoTerminalsCard.jsx:43 - arDate(coverage.builtAt)
  'faresCheckedAt',     // src/components/Transit.jsx:623 - arDate(BRT_ROUTE.faresCheckedAt)
  'scheduleVerifiedAt', // src/components/Transit.jsx:945 - the presence gate for the schedule line
  'VACCINE_EVIDENCE_CHECKED_AT', // src/utils/publishedAreas.js:17 - the review date the vaccine panel prints
  'start',              // src/utils/hijriEgypt.js:44 - utcOf(row.start) and the gap between months
  'retires',            // src/admin/AdminAI.jsx:297 - ASSISTANT_MODEL_NOTES.retires[m], printed on the model row
  'fileMetadataCreatedAt', // src/utils/cairoPrinted.js - read as a machine date (moved here 26 Dec 2026, the test found the reader)
  'verifiedOn',         // src/utils/dailyCardRotation.js:95 - arDate(card.verifiedOn) prints the read date on the card
  'DAILY_CARD_BANK_START', // src/utils/dailyCards.js:72 - ordinal(DAILY_CARD_BANK_START) is the bank's first day
])

// A provenance date is a day the data keeps and nothing reads: no file under src, api, server or scripts mentions
// the key, so it is neither a day a person reads nor a day the code compares. It stays a number and it gets its own
// register, which may not grow: a key that gains a reader is moved to MACHINE_KEYS with that reader named, and the
// test proves the absence of a reader on every run. Added 9 Dec 2026 (Ahmed: the proof is the test, not the comment).
export const PROVENANCE_KEYS = new Set([
  'citationDate',          // no reader in src/api/server/scripts (checked 9 Dec 2026)
  'retrievedAt',           // no reader
  'withheldAt',            // no reader
  'nextReview',            // no reader
  'govReadAt',             // no reader
  'fareCheckedAt',         // no reader
  'hoursEffectiveFrom',    // no reader
  'lastModified',          // no reader
  'tiersSource',           // no reader
  'lastUpdated',           // no reader
  'queriedAt',             // no reader
  'settledAt',             // no reader
  'QURAN_READ_ON',         // no reader
  'TFC_FEED_UPDATED',      // no reader
  'fareDate',              // no reader in src/api/server/scripts (checked 15 Dec 2026: the microbus screen shows no fare at all)
])

const KEY = /([A-Za-z_][A-Za-z0-9_]*|"[a-zA-Z]+")\s*:/g
// A constant that holds a day owns it the same way a field does: `export const CHECKED_AT = '2026-12-09'` is the
// key CHECKED_AT. Without this the day looked ownerless and counted as reader text, which forced a conversion of a
// value the app formats. Added 9 Dec 2026 (Ahmed).
const CONST_KEY = /\b(?:export\s+)?const\s+([A-Za-z_][A-Za-z0-9_]*)\s*=/g
const URL = /https?:\/\/\S+/g

// One line at a time. A field usually sits on its own line, and the key that owns a day is the nearest one before
// it on that line, so a date inside a note is text even when the same line also carries a checkedAt.
export function scanText(text) {
  const visible = []
  // Where each machine day sits, so a test can check its form (yyyy-mm-dd) and not only count it.
  const machineList = []
  const provenanceList = []
  let machine = 0
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    ISO.lastIndex = 0; DMY.lastIndex = 0; DMYD.lastIndex = 0
    const tokens = [...line.matchAll(ISO), ...line.matchAll(DMY), ...line.matchAll(DMYD)]
    if (!tokens.length) continue
    const keys = [
      // Spread first: matchAll returns an iterator, and Iterator.prototype.map only exists from Node 22 on. The CI
      // runner is Node 20, where calling .map on it throws "line.matchAll(...).map is not a function".
      ...[...line.matchAll(KEY)].map(m => ({ at: m.index, key: m[1].replace(/"/g, '') })),
      ...[...line.matchAll(CONST_KEY)].map(m => ({ at: m.index + m[0].indexOf(m[1]), key: m[1] })),
    ].sort((x, y) => x.at - y.at)
    const urls = [...line.matchAll(URL)].map(m => [m.index, m.index + m[0].length])
    for (const token of tokens) {
      const at = token.index
      if (urls.some(([a, b]) => a <= at && at < b)) { machine += 1; machineList.push({ line: i + 1, token: token[0], key: 'url' }); continue }
      // A day used as an object key ("2026-11-23": ...) is data the code looks up, not a day a person reads, and it
      // cannot be written in words without breaking the lookup. Added 9 Dec 2026 (Ahmed).
      if (line[at - 1] === '"' && /^"\s*:/.test(line.slice(at + token[0].length))) { machine += 1; machineList.push({ line: i + 1, token: token[0], key: '(object key)' }); continue }
      const owner = keys.filter(k => k.at < at).pop()
      if (owner && MACHINE_KEYS.has(owner.key)) { machine += 1; machineList.push({ line: i + 1, token: token[0], key: owner.key }) }
      else if (owner && PROVENANCE_KEYS.has(owner.key)) provenanceList.push({ line: i + 1, token: token[0], key: owner.key })
      else visible.push({ line: i + 1, token: token[0] })
    }
  }
  return { visible, machine, machineList, provenance: provenanceList.length, provenanceList }
}

export function walkDataFiles(root) {
  const out = []
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name).split(path.sep).join('/')
      if (entry.isDirectory()) walk(p)
      else if (/\.js$/.test(entry.name)) out.push(p)
    }
  }
  walk(root)
  return out.sort()
}
