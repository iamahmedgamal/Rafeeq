// Keep the full catalogue for the direct APK. Play omits medical guide entries as well as the health hub.
// Explicit IDs cover the bundled catalogue; title check covers clearly medical additions from remote data.
import { phraseHash, normalizeTitle } from './playHash.js'
import { MEDICAL_LENGTHS, MEDICAL_HASHES } from './playMedicalHashes.js'
const MEDICAL_SET = new Set(MEDICAL_HASHES)
export const PLAY_MEDICAL_IDS = ['universal-health','state-treatment','marriage-health-cert','poison-centers','dg-986907c4','dg-47fd7d19']
export function isMedicalGuide(row = {}) {
  if (PLAY_MEDICAL_IDS.includes(row.id)) return true
  // Title check by hash: the medical words are not shipped in the Play bundle (see scripts/play-medical-phrases.mjs).
  const text = normalizeTitle(`${row.name || ''} ${row.nameEn || ''}`)
  for (const len of MEDICAL_LENGTHS) {
    for (let i = 0; i + len <= text.length; i++) if (MEDICAL_SET.has(phraseHash(text.slice(i, i + len)))) return true
  }
  return false
}
export function serviceVisible(row, healthFeatures = true) { return healthFeatures || !isMedicalGuide(row) }
