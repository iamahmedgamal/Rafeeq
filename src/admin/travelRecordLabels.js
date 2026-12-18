// The travel reference editor's record picker is a dashboard label, not stored content. The directory word
// follows the screen language; the country, centre name and city stay as the source data wrote them.
// It lives in a plain module so a test can hold both languages without a renderer.
export const directoryWord = (directory, lang = 'ar') =>
  directory === 'medical' ? (lang === 'en' ? 'Inspection' : 'فحص') : (lang === 'en' ? 'Visa' : 'تأشيرة')
