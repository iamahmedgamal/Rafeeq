// Search aliases only: the Arabic spelling people type for a brand name that is stored in Latin letters.
// This is transliteration for finding records. It says nothing about who owns a brand or its boycott status.
export const BRAND_ALIASES = {
  'juhayna': ['جهينة'], 'coca cola': ['كوكاكولا', 'كوكا كولا'], 'pepsi': ['بيبسي'],
  'nestle': ['نستله', 'نسلة'], 'nescafe': ['نسكافيه'], 'almarai': ['المراعي'],
  'edita': ['إيديتا', 'ايديتا'], 'lays': ['ليز'], 'chipsy': ['شيبسي'], 'cadbury': ['كادبوري'],
  'heinz': ['هاينز'], 'sunsilk': ['صن سيلك', 'صنسيلك'], 'fanta': ['فانتا'], 'sprite': ['سبرايت'],
  'oreo': ['أوريو', 'اوريو'], 'galaxy': ['جالاكسي'], 'kitkat': ['كيت كات'], 'doritos': ['دوريتوس'],
  'red bull': ['ريد بول'], 'carrefour': ['كارفور'], 'danone': ['دانون'], 'dina farms': ['دينا فارمز'],
  'abu auf': ['أبو عوف', 'ابو عوف'], 'rich bake': ['ريتش بيك'], 'tiger': ['تايجر'],
  'dolphin': ['دولفين'], 'rose garden': ['روز جاردن'], 'lino': ['لينو'], 'v7': ['في سفن']
}
export function brandAliasesFor(searchText) {
  return BRAND_ALIASES[searchText] || []
}
