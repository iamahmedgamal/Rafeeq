import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

// Ahmed, 8 Dec: a screen that prints Arabic and takes no `lang` is Arabic-only in the English UI, whatever the
// app's language is set to. Five screens shipped that way (Places, OfficesDirectory, HolidaysCard, ProUpsell and
// the office list beside Places). A new one now fails here instead of reaching a user.
const COMPONENTS = fileURLToPath(new URL('../src/components/', import.meta.url))
const ARABIC = /[\u0600-\u06FF]/
const TAKES_LANG = /lang\s*=\s*'ar'|lang\s*=\s*"ar"|\{[^}]{0,240}\blang\b[^}]{0,240}\}\s*\)\s*\{|props\.lang/
const ROUTES_TEXT = /trEn\(|\btx\(|usePublishedConfig|uiTextMap|\bt\(\s*['"]|\ben\s*\?\s*['"`]|lang\s*===\s*'en'|lang\s*!==\s*'en'/

// The snapshot of what is still Arabic-only. It may only shrink: the second test fails when a name here is fixed
// and not removed.
const LEGACY_AR_ONLY = [
  'AvatarSvg.jsx',
  'BrandMark.jsx',
  'BrandReference.jsx',
  'BusRowParts.jsx',
  'EnrDatedSamples.jsx',
  'FamilyHousehold.jsx',
  'InfantTracker.jsx',
  'MetroRouteSummary.jsx',
  'NileBusCard.jsx',
  'NotificationHealth.jsx',
  'ProGate.jsx',
  'RankInsignia.jsx',
  'RouteAnswerCard.jsx',
  'ShareCardButton.jsx',
  'TariffRow.jsx',
  'TransferTips.jsx',
  'TransitMap.jsx',
  'TransportPrices.jsx',
  'VaccineEvidence.jsx',
  'VitalsLog.jsx',
  'ui/ConfirmModal.jsx',
  'ui/DateInput.jsx',
  'ui/DateTimeInput.jsx',
  'ui/RoleSourceError.jsx',
  'ui/StateViews.jsx',
]

const walk = dir => readdirSync(dir).flatMap(name => {
  const full = join(dir, name)
  return statSync(full).isDirectory() ? walk(full) : name.endsWith('.jsx') ? [full] : []
})
const printsArabicWithoutLang = file => {
  const source = readFileSync(file, 'utf8')
  return ARABIC.test(source) && !TAKES_LANG.test(source) && !ROUTES_TEXT.test(source)
}

test('a component that prints Arabic takes lang or routes its text through trEn', () => {
  const offenders = walk(COMPONENTS).filter(printsArabicWithoutLang).map(file => relative(COMPONENTS, file)).filter(rel => !LEGACY_AR_ONLY.includes(rel))
  assert.deepEqual(offenders, [], 'these print Arabic with no lang and no trEn: ' + offenders.join(', '))
})

test('the Arabic-only baseline only shrinks', () => {
  const fixed = LEGACY_AR_ONLY.filter(rel => !printsArabicWithoutLang(join(COMPONENTS, rel)))
  assert.deepEqual(fixed, [], 'these are translated now; drop them from LEGACY_AR_ONLY: ' + fixed.join(', '))
})
