// The landing page's default copy, in one place. The site shows these lines when settings/app has no stored
// text for a key, and the dashboard editor reads the same map so it can show the live text and say it is
// inherited instead of leaving an empty box with a placeholder that explains nothing.
// A key with no default here (the notice bar, the release badge) is simply not shown by the site until someone
// writes it, so the editor says that rather than pretending there is a fallback.
// The site is an introduction to the app and a door to the download, nothing more: the copy names the app and
// its promise, and the sections below it show what is inside. No service is searched or browsed from here.
export const DEFAULT_LANDING_COPY = {
  landingTitle: {
    ar: ['رفيق', 'معاك في كل خطوة'],
    en: ['Rafeeq', 'with you at every step']
  },
  landingSubtitle: {
    ar: 'صلاتك ومصحفك، خلّص ورقك، مواصلاتك، مصروفاتك، وناس جرّبت قبلك. كل ده في تطبيق مصري واحد بيشتغل من غير حساب.',
    en: 'Your prayer and Mushaf, your papers, your transit, your spending, and people who tried before you. All in one Egyptian app that works without an account.'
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
  const value = lang === 'en' ? entry.en : entry.ar
  if (value == null) return []
  return Array.isArray(value) ? value : [value]
}

// The default as one string, for a field that shows text rather than markup.
export function landingCopyDefault(key, lang) {
  return landingCopyLines(key, lang).join(' ')
}
