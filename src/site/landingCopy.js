// The landing page's default copy, in one place. The site shows these lines when settings/app has no stored
// text for a key, and the dashboard editor reads the same map so it can show the live text and say it is
// inherited instead of leaving an empty box with a placeholder that explains nothing.
// A key with no default here (the notice bar, the release badge) is simply not shown by the site until someone
// writes it, so the editor says that rather than pretending there is a fallback.
export const DEFAULT_LANDING_COPY = {
  landingTitle: {
    ar: ['كل مشاويرك ومصالحك', 'في تطبيق واحد'],
    en: ['Every errand and service', 'in one app']
  },
  landingSubtitle: {
    ar: 'ورق المصالح الحكومية ورسومها، المترو والمواصلات، مواقيت الصلاة والمصحف. رفيق بيوفّر عليك اللف والسؤال.',
    en: 'Government papers and fees, metro and transit, prayer times and the Mushaf. Rafeeq saves you the running around.'
  },
  landingCta: {
    ar: 'حمّل التطبيق لأندرويد',
    en: 'Download for Android'
  }
}

// The lines of a default, or an empty list when the key has none.
export function landingCopyLines(key, lang) {
  const entry = DEFAULT_LANDING_COPY[key]
  if (!entry) return []
  const value = entry[lang === 'en' ? 'en' : 'ar']
  return Array.isArray(value) ? value : [value]
}

// The default as one string, for a field that shows text rather than markup.
export function landingCopyDefault(key, lang) {
  return landingCopyLines(key, lang).join(' ')
}
