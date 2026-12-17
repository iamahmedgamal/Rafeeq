// Which shadow length starts Asr: an explicit setting, never a silent default change.
//
// The majority (Shafi'i, Maliki, Hanbali) start Asr when an object's shadow equals its
// length (factor 1) — that is what Egypt's published table and this app have always
// shown, and it stays the default. The Hanafi school starts Asr at twice the length
// (factor 2), roughly an hour later in Egypt. A person who follows it picks it here;
// nobody's Asr moves because the app decided for them.
//
// The provider (AlAdhan) names the same choice `school`: 0 = Shafi'i, 1 = Hanafi.
// The stored value is the school's name, so a future reader never has to guess which
// number meant which school.
export const ASR_SCHOOL_KEY = 'rfq_asr_school'

export const ASR_SCHOOLS = [
  { id: 'shafi', label: 'شافعي (الجمهور)', note: 'العصر لما ظل الحاجة يبقى قدّ طولها', factor: 1, providerSchool: 0 },
  { id: 'hanafi', label: 'حنفي', note: 'العصر لما ظل الحاجة يبقى ضعف طولها', factor: 2, providerSchool: 1 },
]

export function asrSchoolById(id) {
  return ASR_SCHOOLS.find(school => school.id === id) || ASR_SCHOOLS[0]
}

export function readAsrSchool() {
  try {
    const stored = localStorage.getItem(ASR_SCHOOL_KEY)
    return ASR_SCHOOLS.some(school => school.id === stored) ? stored : 'shafi'
  } catch {
    return 'shafi'
  }
}

export function saveAsrSchool(id) {
  const school = asrSchoolById(id)
  try { localStorage.setItem(ASR_SCHOOL_KEY, school.id) } catch {}
  return school.id
}

/** Shadow factor for the on-device computation: 1 Shafi'i, 2 Hanafi. */
export function asrShadowFactor(id = readAsrSchool()) {
  return asrSchoolById(id).factor
}
